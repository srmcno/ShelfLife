// A tab restored from Safari's page cache can stay open across several
// deployments. Check the server's release record, not just worker events.
// A running game never reloads itself during a drawing, visit or match.
export function initWebUpdates({ window: win, document: doc, commit, save, toast }) {
  const worker = win.navigator.serviceWorker;
  const banner = doc.getElementById('updateBanner');
  const button = () => doc.getElementById('checkGameUpdate');
  let controlled = !!worker?.controller;
  let ready = false, pending, checkedAt = 0, registration;
  let status = 'Keep your saved shelf';

  function display(message) {
    status = message;
    const control = button();
    if (!control) return;
    control.querySelector('span').textContent = ready ? 'Save & refresh' : 'Check for updates';
    control.querySelector('small').textContent = message;
    control.disabled = !!pending && !ready;
  }
  function offer() {
    ready = true;
    banner.hidden = false;
    display('A new edition is ready');
  }
  function refresh() {
    if (doc.querySelector('.veil.open')) {
      toast('Finish this interaction before refreshing.');
      return;
    }
    if (!save()) {
      toast('This browser could not save. Back up your shelf before refreshing.');
      return;
    }
    win.location.reload();
  }
  // Network-only JSON. A captive portal or offline response is never proof
  // that a new build exists. Leave the current game and offline cache intact.
  async function readRelease() {
    const controller = new AbortController();
    const timeout = win.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await win.fetch('./release.json', { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw Error('unavailable');
      const { revision } = await response.json();
      if (typeof revision !== 'string' || !/^[a-f0-9]{40}$/.test(revision)) throw Error('invalid');
      if (!revision.startsWith(commit)) {
        offer();
        registration?.update?.().catch(() => {});
      } else {
        ready = false;
        banner.hidden = true;
        status = 'You have the latest edition';
      }
    } catch {
      checkedAt = 0;
      if (!ready) status = 'Could not check. Try again online.';
    } finally {
      win.clearTimeout(timeout);
    }
  }
  function check(force = false) {
    if (!commit) { display('Local development build'); return; }
    if (pending) return pending;
    if (!force && (doc.hidden || (checkedAt && Date.now() - checkedAt < 60000))) return;
    checkedAt = Date.now();
    pending = readRelease().finally(() => {
      pending = null;
      display(status);
    });
    if (!ready) display('Checking…');
    return pending;
  }
  doc.getElementById('refreshGame').addEventListener('click', refresh);
  // The feedback section is mounted lazily after the shelf becomes usable.
  doc.addEventListener('click', event => {
    if (event.target.closest?.('#checkGameUpdate')) {
      if (ready) refresh();
      else check(true);
    } else if (event.target.closest?.('#tabMore,#moreBtn')) {
      display(status);
      check();
    }
  });
  doc.addEventListener('visibilitychange', () => { if (!doc.hidden) check(); });
  win.addEventListener('pageshow', event => { if (event.persisted) check(true); });
  win.addEventListener('online', () => check(true));
  worker?.addEventListener('controllerchange', () => {
    if (!worker.controller) return;
    if (controlled) {
      if (commit) check(true);
      else offer(); // Unpackaged development server has no release record.
    }
    controlled = true;
  });
  function start() {
    worker?.register('service-worker.js', { updateViaCache:'none' })
      .then(reg => { registration = reg; })
      .catch(() => { /* The game also runs without an offline installation. */ });
    if (commit) {
      check();
      win.setInterval(check, 5 * 60 * 1000);
    }
  }
  if (doc.readyState === 'complete') start();
  else win.addEventListener('load', start, { once:true });
}
