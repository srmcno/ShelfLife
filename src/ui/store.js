import { setAccess, hasStyles, isTester } from '../access.js';
import { isNative } from '../native.js';
import { applyDecor, buildDecor } from './decorUI.js';
import { openExchange } from './collections.js';
import { glyph } from '../art/mayhem-glyphs.js';
import { save } from '../state.js';

export function initStore({cloud,state,sync}) {
  const $ = id => document.getElementById(id);
  const veil = $('storeVeil'), buy = $('storeBuy'), status = $('storeStatus');
  const web = !isNative() && location.origin === 'https://shelflife-game.vercel.app';
  const url = new URL(location.href);
  const outcome = url.searchParams.get('store');
  let returning = outcome === 'return';
  if (outcome) {
    url.searchParams.delete('store');
    history.replaceState(history.state, '', url);
  }
  let generation = 0, owner = undefined, quote = null, access = '', timer, retries = 0, busy = false;
  const opened = () => veil.classList.contains('open');
  const active = () => owner && owner === cloud.userId();
  const owned = () => active() && hasStyles(state);
  const label = () => isTester(state) ? 'Tester · All items' : 'Style collection · Owned';
  const samples = [['moth','Bruise Violet'],['candle','Tallow'],['key','Embalmer’s Teal']];
  veil.querySelector('.store-samples').innerHTML = samples.map(([icon,title]) =>
    '<span>' + glyph(icon) + '<b>' + title + '</b></span>').join('');

  function render(message = '') {
    const unlocked = owned();
    $('storeBtn').hidden = !active() || !(web || unlocked);
    $('storeLink').hidden = $('storeBtn').hidden;
    $('storeSummary').textContent = unlocked ? label() : 'Styles and purchases';
    $('storeLink').textContent = unlocked ? label() : 'My items';
    $('storeTitle').textContent = isTester(state) ? 'Tester collection' : 'Style collection';
    $('storeDetails').textContent = isTester(state) ?
      'All styles, furniture, studio tools and curios are available. Only copies you earn can be traded or counted toward prizes.' :
      'Unlock all room sets, shelf woods, wall patterns, accents, cabinet and portrait frames, and arcade themes.';
    $('storeUse').hidden = !unlocked;
    $('storeRefresh').disabled = busy;
    $('storeTerms').hidden = buy.hidden = !quote || !web || !active() || !!unlocked || returning || access !== 'free';
    buy.disabled = busy;
    if (!buy.hidden) buy.textContent = 'Buy once · $' + (quote.cents / 100).toFixed(2) + ' USD';
    status.textContent = message || (unlocked ? 'Included with your account.' :
      access === 'processing' || returning ? 'Checking payment. You can close this and restore purchases later.' :
      cloud.isAnonymous() ? 'Add an email to your account to keep your purchases across devices.' :
      quote ? 'One-time unlock for the current collection.' : 'You can earn items in the game. Purchases are currently unavailable.');
  }

  function apply(accessLevel) {
    const changed = access !== accessLevel;
    access = accessLevel;
    setAccess(state, access);
    if (changed) {
      applyDecor(state);
      if ($('decorVeil').classList.contains('open')) buildDecor(state);
    }
  }
  async function refresh() {
    const ticket = ++generation;
    clearTimeout(timer);
    quote = null;
    if (!active()) return;
    busy = true;
    render('Checking your items…');
    try {
      const result = await cloud.rpc('shelf_access');
      if (!active() || ticket !== generation) return;
      apply(result);
      if (owned()) returning = false;
      if (web && opened() && !returning && result === 'free' && !cloud.isAnonymous()) {
        const offer = await cloud.store();
        if (!active() || ticket !== generation) return;
        if (offer?.available && Number.isSafeInteger(offer.cents) && offer.cents > 0 && /^price_[A-Za-z0-9]+$/.test(offer.price)) quote = offer;
      }
      if (returning && opened() && retries++ < 5) timer = setTimeout(refresh, 2800);
      busy = false;
      render();
    } catch {
      if (ticket !== generation || !active()) return;
      busy = false;
      render('Could not check your account. Reconnect and try Restore purchases.');
    }
  }
  function changeOwner() {
    const uid = cloud.userId();
    if (owner === uid) return;
    if (owner) { veil.classList.remove('open'); returning = false; }
    clearTimeout(timer);
    owner = uid; generation++; quote = null; busy = false;
    apply('');
    render();
    if (uid) refresh();
  }
  function open() {
    if (!active() || document.querySelector('.veil.open')) return;
    veil.classList.add('open');
    refresh();
  }
  function close() {
    veil.classList.remove('open');
    clearTimeout(timer);
    generation++;
    quote = null; busy = false;
  }
  buy.addEventListener('click', async () => {
    if (!web || !active() || !quote || owned() || busy || !opened()) return;
    const ticket = ++generation;
    busy = true;
    render('Saving your shelf before checkout…');
    try {
      if (!save()) throw new Error();
      const info = await sync.syncNow();
      if (!active() || ticket !== generation) return;
      if (info.status !== 'idle' || info.conflict || info.repairable || !info.lastSyncedAt) throw new Error();
      const checkout = await cloud.store(quote);
      if (!active() || ticket !== generation) return;
      const target = new URL(checkout.url);
      if (target.origin !== 'https://checkout.stripe.com') throw new Error();
      location.assign(target.href);
    } catch {
      if (!active() || ticket !== generation) return;
      busy = false; quote = null;
      render('Checkout could not open. Check your cloud save and restore purchases before trying again.');
    }
  });
  $('storeBtn').addEventListener('click', open);
  $('storeLink').addEventListener('click', () => { $('cloudClose').click(); open(); });
  $('storeClose').addEventListener('click', close);
  $('storeRefresh').addEventListener('click', () => { returning = false; refresh(); });
  $('storeUse').querySelector('[data-proxy]').addEventListener('click', close);
  $('storeFrames').addEventListener('click', () => { close(); openExchange('frames',state); });
  veil.addEventListener('click', e => { if (e.target === veil) close(); });
  cloud.subscribe(changeOwner);
  window.addEventListener('storage', changeOwner);
  window.addEventListener('online', refresh);
  window.addEventListener('pageshow', e => { if (e.persisted) { changeOwner(); refresh(); } });
  window.addEventListener('shelflife:state-replaced', () => { applyDecor(state); });
  changeOwner();
  if (outcome && active()) open();
}
