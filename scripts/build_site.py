"""Package only playable assets, with public settings for the target environment."""
import argparse
import base64
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ("index.html", "move.html", "privacy.html", "delete-account.html", "manifest.webmanifest", "service-worker.js", "robots.txt", "css", "src", "icons", "assets")


def public_url(value, label, *, backend=False):
    parsed = urlsplit(value)
    # Accessing port validates malformed and out-of-range port specifications.
    port = parsed.port
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
            or port == 0
            or parsed.query or parsed.fragment or any(c.isspace() for c in value)
            or (backend and parsed.path not in ("", "/"))):
        raise ValueError(f"{label} must be an HTTPS URL without credentials, query or fragment")
    return value.rstrip("/") + ("" if backend else "/")


def deployment_settings(env, require_cloud=False):
    # Only these public values are packaged. Never serialize the environment.
    url = env.get("NEXT_PUBLIC_SUPABASE_URL", "").strip()
    key = (env.get("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") or env.get("NEXT_PUBLIC_SUPABASE_ANON_KEY") or "").strip()
    if bool(url) != bool(key) or (require_cloud and not url):
        raise ValueError("Set NEXT_PUBLIC_SUPABASE_URL and a public Supabase key for this deployment environment")
    config = None
    if url:
        if key.startswith("sb_publishable_"):
            valid = bool(re.fullmatch(r"sb_publishable_[A-Za-z0-9_-]+", key))
        else:
            try:
                parts = key.split(".")
                payload = json.loads(base64.urlsafe_b64decode(parts[1] + "=" * (-len(parts[1]) % 4))) if len(parts) == 3 else {}
                valid = isinstance(payload, dict) and payload.get("role") == "anon"
            except (ValueError, IndexError, UnicodeDecodeError):
                valid = False
        if not valid:
            raise ValueError("Use a Supabase publishable key or legacy anon key; secret and service-role keys must never be packaged")
        config = {"url": public_url(url, "Supabase URL", backend=True), "anonKey": key}
    site = env.get("SHELFLIFE_PUBLIC_URL", "").strip()
    # Preview links should point to this build, never the production website.
    if not site and env.get("VERCEL_ENV") == "preview" and env.get("VERCEL_URL"):
        site = "https://" + env["VERCEL_URL"].strip()
    if require_cloud and not site:
        raise ValueError("Set SHELFLIFE_PUBLIC_URL to this environment's playable website URL")
    return config, public_url(site, "Game URL") if site else None


def build_revision(env):
    revision = (env.get("VERCEL_GIT_COMMIT_SHA") or env.get("COMMIT_REF") or "").strip()
    if revision:
        if not re.fullmatch(r"[a-fA-F0-9]{40}", revision):
            raise ValueError("VERCEL_GIT_COMMIT_SHA or COMMIT_REF must identify the full Git commit")
        return revision.lower()
    return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()


def build_date(env, revision):
    raw = env.get("SHELFLIFE_BUILD_DATE", "").strip()
    if raw:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
            raise ValueError("SHELFLIFE_BUILD_DATE must be formatted as YYYY-MM-DD")
        try:
            date.fromisoformat(raw)
        except ValueError as exc:
            raise ValueError("SHELFLIFE_BUILD_DATE must be a valid calendar date") from exc
        return raw
    if (env.get("VERCEL_GIT_COMMIT_SHA") or env.get("COMMIT_REF") or "").strip():
        return None
    try:
        stamped = subprocess.check_output(["git", "show", "-s", "--format=%cs", revision], cwd=ROOT, text=True).strip()
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", stamped):
            date.fromisoformat(stamped)
            return stamped
    except (OSError, ValueError, subprocess.CalledProcessError):
        return None
    return None


def build(output=None, *, require_cloud=False, env=None):
    env = os.environ if env is None else env
    config, site = deployment_settings(env, require_cloud)
    vapid = env.get("SHELFLIFE_VAPID_PUBLIC_KEY", "").strip() or None
    if vapid:
        try:
            decoded = base64.urlsafe_b64decode(vapid + "=" * (-len(vapid) % 4))
            if not re.fullmatch(r"[A-Za-z0-9_-]{87}", vapid) or len(decoded) != 65 or decoded[0] != 4:
                raise ValueError("invalid public key")
        except (ValueError, IndexError) as exc:
            raise ValueError("SHELFLIFE_VAPID_PUBLIC_KEY must be an uncompressed P-256 public key") from exc
    revision = build_revision(env)
    channel = env.get("VERCEL_TARGET_ENV") or env.get("VERCEL_ENV") or "production"
    output = Path(output) if output else ROOT / "dist"
    if output.exists():
        shutil.rmtree(output)
    output.mkdir(parents=True)
    for name in PUBLIC:
        source, target = ROOT / name, output / name
        if source.is_dir():
            shutil.copytree(source, target)
        else:
            shutil.copy2(source, target)
    deployed = output / "src" / "cloud" / "deployment-config.js"
    deployed.write_text("// Public deployment settings; contains no server credentials.\n"
                        + "export const DEPLOYED_CLOUD_CONFIG = " + json.dumps(config) + ";\n"
                        + "export const DEPLOYED_PUBLIC_URL = " + json.dumps(site) + ";\n"
                        + "export const DEPLOYED_VAPID_PUBLIC_KEY = " + json.dumps(vapid) + ";\n")
    # Same code with changed environment settings must replace an old PWA cache.
    suffix = "-" + hashlib.sha256(json.dumps([config, site, vapid], sort_keys=True).encode()).hexdigest()[:8] if config or site or vapid else ""
    worker = output / "service-worker.js"
    worker.write_text(re.sub(r"const CACHE_VERSION = '[^']+';", f"const CACHE_VERSION = 'shelflife-{revision[:12]}{suffix}';", worker.read_text()))
    # The packaged copy says which commit and build date it is, for feedback reports.
    version = output / "src" / "version.js"
    version_text = re.sub(r"export const COMMIT = '[^']*';", f"export const COMMIT = '{revision[:7]}';", version.read_text())
    stamped_date = build_date(env, revision)
    if stamped_date:
        version_text = re.sub(r"export const BUILD = '[^']*';", f"export const BUILD = '{stamped_date}';", version_text)
    version.write_text(version_text)
    # Moving house (src/move.js): the old address's build names the new home,
    # the new address's build names the old ones it takes shelves from.
    move_to = env.get("SHELFLIFE_MOVE_TO", "").strip()
    move_from = [u.strip() for u in env.get("SHELFLIFE_MOVE_FROM", "").split(",") if u.strip()]
    for url in [move_to, *move_from]:
        if url and not re.fullmatch(r"https://[^\s/?#@]+(/[^\s?#@]*)?/", url) and not re.fullmatch(r"http://(localhost|127\.0\.0\.1)(:\d+)?(/[^\s?#@]*)?/", url):
            raise ValueError(f"Move address must be an https base URL ending in /: {url}")
    (output / "src" / "move-config.js").write_text(
        (ROOT / "src" / "move-config.js").read_text()
        .replace("export const MOVE_TO = '';", "export const MOVE_TO = " + json.dumps(move_to) + ";")
        .replace("export const MOVE_FROM = [];", "export const MOVE_FROM = " + json.dumps(move_from) + ";"))
    (output / ".nojekyll").touch()
    (output / "release.json").write_text(json.dumps({"revision": revision, "channel": channel}) + "\n")
    bundle_dist_assets(output)
    version_game_assets(output, revision[:12] + suffix)
    return output


_STATIC_IMPORT_RE = re.compile(
    r"""(?:^|[;\n])\s*(?:import|export)\s+(?:[^'"\n;]*?\bfrom\s+)?['"](\.[^'"]+\.js)['"]"""
)


def _strip_js_comments(source):
    # Remove block and line comments without disturbing strings or regex literals.
    return re.sub(r"/\*[\s\S]*?\*/|(^|[^:\\])//[^\n]*", r"\1", source)


def _collect_static_modules(output, entry_paths):
    seen = set()
    ordered = []
    root_resolved = output.resolve()

    def visit(rel_path):
        full = (output / rel_path).resolve()
        try:
            rel = full.relative_to(root_resolved).as_posix()
        except ValueError:
            return
        if rel in seen or not full.is_file():
            return
        seen.add(rel)
        text = _strip_js_comments(full.read_text(encoding="utf-8"))
        for match in _STATIC_IMPORT_RE.finditer(text):
            spec = match.group(1)
            target = (full.parent / spec).resolve()
            try:
                target_rel = target.relative_to(root_resolved).as_posix()
            except ValueError:
                continue
            visit(target_rel)
        ordered.append(rel)

    for entry in entry_paths:
        visit(entry)
    return ordered


def bundle_dist_assets(output):
    """Concatenate index.html stylesheets into css/app.bundle.css and preload the static ES module graph."""
    index_path = output / "index.html"
    if not index_path.is_file():
        return
    html = index_path.read_text(encoding="utf-8")

    # 1. Concatenate contiguous <link rel="stylesheet" href="css/..."> tags into one bundle.
    css_link_re = re.compile(r'<link\s+rel="stylesheet"\s+href="(css/[^"]+)">')
    css_paths = css_link_re.findall(html)
    if css_paths:
        chunks = []
        for rel in css_paths:
            css_file = output / rel
            if not css_file.is_file():
                raise ValueError(f"Missing stylesheet referenced by index.html: {rel}")
            chunks.append(f"/* === {rel} === */\n" + css_file.read_text(encoding="utf-8"))
        bundle_path = output / "css" / "app.bundle.css"
        bundle_path.parent.mkdir(parents=True, exist_ok=True)
        bundle_path.write_text("\n".join(chunks) + "\n", encoding="utf-8")

        replaced = False

        def _replace_css(m):
            nonlocal replaced
            if not replaced:
                replaced = True
                return '<link rel="stylesheet" href="css/app.bundle.css">'
            return ""

        html = css_link_re.sub(_replace_css, html)
        html = re.sub(r"\n[ \t]*\n(?=[ \t]*(?:</head>|<link\b))", "\n", html)

        # Ensure the packaged Service Worker caches css/app.bundle.css offline.
        worker_path = output / "service-worker.js"
        if worker_path.is_file():
            worker = worker_path.read_text(encoding="utf-8")
            # Keep pages.css and any stylesheet still loaded independently.
            refs = html + "\n".join(
                file.read_text(encoding="utf-8")
                for file in [*output.glob("*.html"), *(output / "src").rglob("*.js")]
                if file != index_path
            )
            for rel in css_paths:
                if any(quote + rel in refs or quote + "./" + rel in refs for quote in ('"', "'", "`")) or rel == "css/pages.css":
                    continue
                worker = re.sub(r'(?m)^\s*"\./' + re.escape(rel) + r'",?\s*$', '', worker)
                (output / rel).unlink(missing_ok=True)
            worker = worker.replace('const SHELL = [', 'const SHELL = [\n  "./css/app.bundle.css",', 1)
            worker_path.write_text(worker, encoding="utf-8")

    # 2. Emit <link rel="modulepreload"> for the static boot module graph so HTTP/2 fetches in parallel.
    entry_scripts = re.findall(r'<script\s+type="module"\s+src="(src/[^"]+\.js)"></script>', html)
    if entry_scripts and "</head>" in html:
        modules = _collect_static_modules(output, entry_scripts)
        preload_tags = "\n".join(
            f'<link rel="modulepreload" href="{rel}">' for rel in modules
        )
        html = html.replace("</head>", preload_tags + "\n</head>", 1)

    index_path.write_text(html, encoding="utf-8")


# The 1.5 worker looks up unqualified module URLs in its previous cache,
# even when the HTML came from the new deployment. Every dependency must
# use the new key too. Browsers drop a parent module's query on resolution.
_MODULE_URL = re.compile(r"""(\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])(\.\.?/[\w./-]+\.js)\2""")
_ENTRY_URL = re.compile(r"""((?:src|href)=["'])(src/[\w./-]+\.js|css/app\.bundle\.css)(["'])""")


def version_game_assets(output, key):
    suffix = '?sl=' + key
    for file in (output / "src").rglob("*.js"):
        text = file.read_text(encoding="utf-8")
        stamped = _MODULE_URL.sub(lambda m: m[1] + m[2] + m[3] + suffix + m[2], text)
        if text != stamped:
            file.write_text(stamped, encoding="utf-8")
    for file in output.glob("*.html"):
        html = file.read_text(encoding="utf-8")
        html = _ENTRY_URL.sub(lambda m: m[1] + m[2] + suffix + m[3], html)
        file.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--require-cloud", action="store_true", help="refuse missing environment-specific cloud and website settings")
    args = parser.parse_args()
    print(f"Packaged game: {build(require_cloud=args.require_cloud)}")
