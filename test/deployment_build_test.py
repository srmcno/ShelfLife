import base64
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).parents[1]
spec = importlib.util.spec_from_file_location("site_build", ROOT / "scripts/build_site.py")
site_build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(site_build)


def legacy_key(role):
    payload = base64.urlsafe_b64encode(json.dumps({"role": role}).encode()).decode().rstrip("=")
    return "e30." + payload + ".fake-test-signature"


class DeploymentBuildTests(unittest.TestCase):
    def env(self, project="staging", key="sb_publishable_test_fixture"):
        return {"NEXT_PUBLIC_SUPABASE_URL": f"https://{project}.supabase.co/",
                "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": key,
                "SHELFLIFE_PUBLIC_URL": f"https://{project}.example.test/game/",
                "VERCEL_TARGET_ENV": project,
                "SUPABASE_SERVICE_ROLE_KEY": "private-test-fixture-not-for-browser"}

    def test_managed_build_refuses_missing_or_partial_settings_before_removing_output(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "dist"
            output.mkdir()
            marker = output / "previous-release"
            marker.write_text("keep")
            for env in ({}, {"NEXT_PUBLIC_SUPABASE_URL": "https://stage.supabase.co"},
                        {"NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "sb_publishable_test"},
                        {"NEXT_PUBLIC_SUPABASE_URL": "https://stage.supabase.co", "NEXT_PUBLIC_SUPABASE_ANON_KEY": legacy_key("anon")}):
                with self.subTest(keys=list(env)):
                    with self.assertRaises(ValueError):
                        site_build.build(output, env=env, require_cloud=True)
                    self.assertEqual(marker.read_text(), "keep")

    def test_privileged_and_malformed_keys_are_never_packaged(self):
        for key in ("sb_secret_test_fixture", legacy_key("service_role"), legacy_key("authenticated"), "not-a-key", "a.!.c"):
            with self.subTest(kind=key.split("_")[0]):
                with self.assertRaisesRegex(ValueError, "secret and service-role"):
                    site_build.deployment_settings(self.env(key=key), True)

    def test_legacy_anon_key_is_supported(self):
        env = self.env()
        del env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]
        env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] = legacy_key("anon")
        config, url = site_build.deployment_settings(env, True)
        self.assertEqual(config["anonKey"], env["NEXT_PUBLIC_SUPABASE_ANON_KEY"])
        self.assertEqual(config["url"], "https://staging.supabase.co")
        self.assertEqual(url, "https://staging.example.test/game/")

    def test_preview_share_links_use_the_actual_preview_origin(self):
        env = self.env()
        del env["SHELFLIFE_PUBLIC_URL"]
        env.update(VERCEL_ENV="preview", VERCEL_URL="shelflife-preview.example.test")
        _, url = site_build.deployment_settings(env, True)
        self.assertEqual(url, "https://shelflife-preview.example.test/")
        env["VERCEL_ENV"] = "production"
        with self.assertRaisesRegex(ValueError, "SHELFLIFE_PUBLIC_URL"):
            site_build.deployment_settings(env, True)

    def test_unsafe_backend_or_site_urls_are_refused(self):
        for key, values in {
            "NEXT_PUBLIC_SUPABASE_URL": ["http://stage.supabase.co", "https://user:password@stage.supabase.co", "https://stage.supabase.co/api", "https://stage.supabase.co?secret=x"],
            "SHELFLIFE_PUBLIC_URL": ["javascript:alert(1)", "https://user:password@game.test/", "https://game.test/#token", "https://game.test/?token=x", "https://game.test:wrong/", "https://game.test:65536/", "https://game.test:0/"],
        }.items():
            for value in values:
                with self.subTest(setting=key, value=value):
                    env = self.env(); env[key] = value
                    with self.assertRaises(ValueError):
                        site_build.deployment_settings(env, True)

    def test_hosted_revision_does_not_require_a_git_checkout(self):
        env = self.env()
        env["VERCEL_GIT_COMMIT_SHA"] = "abcdef0123" * 4
        with tempfile.TemporaryDirectory() as directory, patch.object(site_build.subprocess, "check_output", side_effect=AssertionError("no Git checkout")):
            output = site_build.build(Path(directory) / "dist", env=env, require_cloud=True)
            self.assertEqual(json.loads((output / "release.json").read_text())["revision"], env["VERCEL_GIT_COMMIT_SHA"])
            self.assertIn("shelflife-abcdef0123ab", (output / "service-worker.js").read_text())

    def test_netlify_revision_and_protective_headers(self):
        self.assertEqual(site_build.build_revision({"COMMIT_REF": "d"*40}), "d"*40)
        netlify = (ROOT / 'netlify.toml').read_text()
        for rule in json.loads((ROOT / 'vercel.json').read_text())["headers"]:
            for header in rule["headers"]:
                self.assertIn(header["key"] + ' = ' + json.dumps(header["value"]), netlify)

    def test_invalid_hosted_revision_preserves_previous_output(self):
        env = self.env()
        env["VERCEL_GIT_COMMIT_SHA"] = "unverified-revision"
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "dist"
            output.mkdir()
            marker = output / "previous-release"
            marker.write_text("keep")
            with self.assertRaises(ValueError):
                site_build.build(output, env=env, require_cloud=True)
            self.assertEqual(marker.read_text(), "keep")

    def test_packaged_runtime_uses_its_backend_and_share_url_without_server_secrets(self):
        with tempfile.TemporaryDirectory() as directory:
            output = site_build.build(Path(directory) / "dist", env=self.env(), require_cloud=True)
            # Load the actual generated modules, including both downstream callers.
            result = subprocess.check_output(["node", "--input-type=module", "-e",
                "const root=process.argv[1]; const c=await import(root+'/src/cloud/config.js'); "
                "const b=await import(root+'/src/backup.js'); console.log(JSON.stringify({cloud:c.cloudConfig(),share:b.transferInstructions('saved.json')}));",
                output.as_uri()], text=True)
            loaded = json.loads(result)
            self.assertEqual(loaded["cloud"], {"url": "https://staging.supabase.co", "anonKey": "sb_publishable_test_fixture"})
            self.assertIn("https://staging.example.test/game/", loaded["share"])
            self.assertNotIn("srmcno.github.io", loaded["share"])
            deployment = (output / "src/cloud/deployment-config.js").read_text()
            self.assertNotIn("private-test-fixture-not-for-browser", deployment)
            self.assertEqual(json.loads((output / "release.json").read_text())["channel"], "staging")
            self.assertIn('"./src/cloud/deployment-config.js"', (output / "service-worker.js").read_text())

    def test_environment_changes_invalidate_the_cache_even_for_the_same_commit(self):
        with tempfile.TemporaryDirectory() as directory:
            names = []
            for project in ("staging", "production", "staging"):
                output = site_build.build(Path(directory) / "dist", env=self.env(project), require_cloud=True)
                names.append(re.search(r"const CACHE_VERSION = '([^']+)'", (output / "service-worker.js").read_text()).group(1))
            self.assertNotEqual(names[0], names[1])
            self.assertEqual(names[0], names[2])

    def test_default_build_preserves_existing_distribution_configuration(self):
        with tempfile.TemporaryDirectory() as directory:
            output = site_build.build(Path(directory) / "dist", env={})
            deployed = (output / "src/cloud/deployment-config.js").read_text()
            self.assertIn("DEPLOYED_CLOUD_CONFIG = null", deployed)
            self.assertIn("DEPLOYED_PUBLIC_URL = null", deployed)
            self.assertEqual(json.loads((output / "release.json").read_text())["channel"], "production")

    def test_vapid_public_key_is_packaged_and_changes_the_cache(self):
        key = base64.urlsafe_b64encode(bytes([4]) + bytes(range(64))).decode().rstrip('=')
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / 'dist'
            env = self.env()
            site_build.build(output, env=env)
            old_worker = (output / 'service-worker.js').read_text()
            env['SHELFLIFE_VAPID_PUBLIC_KEY'] = key
            site_build.build(output, env=env)
            self.assertIn(json.dumps(key), (output / 'src/cloud/deployment-config.js').read_text())
            self.assertNotEqual(old_worker, (output / 'service-worker.js').read_text())
            for invalid in ('invalid', 'A' * 87):
                env['SHELFLIFE_VAPID_PUBLIC_KEY'] = invalid
                with self.assertRaisesRegex(ValueError, 'P-256 public key'):
                    site_build.build(output, env=env)


    def test_build_date_stamping_and_validation(self):
        repo_build = re.search(r"export const BUILD = '([^']+)';", (ROOT / "src/version.js").read_text()).group(1)
        self.assertEqual(repo_build, "2026-12-26")
        env = self.env()
        env["VERCEL_GIT_COMMIT_SHA"] = "abcdef0123" * 4
        with tempfile.TemporaryDirectory() as directory:
            # Explicit SHELFLIFE_BUILD_DATE stamps dist/src/version.js
            env["SHELFLIFE_BUILD_DATE"] = "2026-12-31"
            out = site_build.build(Path(directory) / "dist", env=env, require_cloud=True)
            self.assertIn("export const BUILD = '2026-12-31';", (out / "src/version.js").read_text())
            # Invalid dates are refused before removing output
            for bad in ("2026/12/31", "2026-13-01", "not-a-date"):
                env["SHELFLIFE_BUILD_DATE"] = bad
                with self.assertRaisesRegex(ValueError, "SHELFLIFE_BUILD_DATE"):
                    site_build.build(Path(directory) / "dist", env=env, require_cloud=True)
            # Without SHELFLIFE_BUILD_DATE and with hosted SHA, repo BUILD stays untouched without calling git
            del env["SHELFLIFE_BUILD_DATE"]
            with patch.object(site_build.subprocess, "check_output", side_effect=AssertionError("no Git checkout")):
                out2 = site_build.build(Path(directory) / "dist2", env=env, require_cloud=True)
                self.assertIn(f"export const BUILD = '{repo_build}';", (out2 / "src/version.js").read_text())
            # Without hosted SHA, git commit date is stamped when available, and repo BUILD is used when git fails
            env_git = self.env()
            with patch.object(site_build.subprocess, "check_output", side_effect=["a" * 40, "2026-12-29"]):
                out3 = site_build.build(Path(directory) / "dist3", env=env_git, require_cloud=True)
                self.assertIn("export const BUILD = '2026-12-29';", (out3 / "src/version.js").read_text())
            with patch.object(site_build.subprocess, "check_output", side_effect=["a" * 40, subprocess.CalledProcessError(1, "git")]):
                out4 = site_build.build(Path(directory) / "dist4", env=env_git, require_cloud=True)
                self.assertIn(f"export const BUILD = '{repo_build}';", (out4 / "src/version.js").read_text())


    def test_dist_bundles_stylesheets_and_preloads_entry_modules(self):
        with tempfile.TemporaryDirectory() as directory:
            output = site_build.build(Path(directory) / "dist", env=self.env(), require_cloud=True)
            html = (output / "index.html").read_text(encoding="utf-8")
            css_links = re.findall(r'<link\s+rel="stylesheet"\s+href="([^"]+)">', html)
            worker = (output / 'service-worker.js').read_text()
            key = re.search(r"const CACHE_VERSION = 'shelflife-([^']+)'", worker)[1]
            tag = '?sl=' + key
            self.assertEqual(css_links, ["css/app.bundle.css" + tag])
            entries = re.findall(r'<script type="module" src="([^"]+)"', html)
            self.assertIn('src/main.js' + tag, entries)
            self.assertTrue(all(url.endswith(tag) for url in entries))
            for file in (output / 'src').rglob('*.js'):
                # Include dynamic imports, re-exports and multiline imports.
                for url in re.findall(r"""['"](\.\.?/[\w./-]+\.js(?:\?[^'"]*)?)['"]""", file.read_text()):
                    self.assertTrue(url.endswith(tag), (file.name, url))
                    self.assertTrue((file.parent / url.split('?')[0]).exists(), url)

            bundle = (output / "css/app.bundle.css").read_text(encoding="utf-8")
            self.assertIn("/* === css/fonts.css === */", bundle)
            self.assertIn("/* === css/polish.css === */", bundle)
            self.assertTrue((output / "css/fonts.css").exists())
            self.assertFalse((output / "css/polish.css").exists())
            self.assertIn('"./css/pages.css"', (output / "service-worker.js").read_text(encoding="utf-8"))
            self.assertNotIn('"./css/polish.css"', (output / "service-worker.js").read_text(encoding="utf-8"))
            self.assertIn('"./css/app.bundle.css"', (output / "service-worker.js").read_text(encoding="utf-8"))
            preloads = re.findall(r'<link\s+rel="modulepreload"\s+href="([^"]+)">', html)
            self.assertTrue(all(url.endswith(tag) for url in preloads))
            preloads = [url.split('?')[0] for url in preloads]
            self.assertIn("src/main.js", preloads)
            self.assertIn("src/state.js", preloads)
            self.assertIn("src/engine/shelf-combos.js", preloads)
            # Dynamic-only lazy modules must stay lazy rather than being preloaded at boot.
            self.assertNotIn("src/ui/testers.js", preloads)
            self.assertNotIn("src/ui/album.js", preloads)


if __name__ == "__main__":
    unittest.main()
