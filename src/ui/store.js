import { cloudConfig } from '../cloud/config.js';
import { setAccess, hasStyles, hasFounder, isTester } from '../access.js';
import { refreshWardrobe } from './wardrobe.js';
import { isNative } from '../native.js';
import { hasNativeBilling, queryNativeOffers, purchaseNativeSku, restoreNativePurchases } from '../native-billing.js';
import { applyDecor, buildDecor } from './decorUI.js';
import { openExchange } from './collections.js';
import { createShowroom } from './showroom.js';
import { OFFERS, STYLE_COUNT, quotedOffer } from '../content/shop.js';
import { save } from '../state.js';

const price = sku => '$' + (OFFERS[sku].cents / 100).toFixed(2);
export function initStore({cloud,state,sync}) {
  const $ = id => document.getElementById(id);
  const veil = $('storeVeil'), buy = $('storeBuy'), status = $('storeStatus');
  const native = isNative();
  const billing = () => native && hasNativeBilling();
  const showroomOnly = () => native && !hasNativeBilling();
  if (showroomOnly()) {
    $('storeTitle').textContent = 'Style showroom';
    const btnLabel = $('storeBtn').querySelector('span');
    if (btnLabel) btnLabel.textContent = 'Room styles';
    $('storeRefresh').textContent = 'Check account styles';
  }
  const sandbox = location.origin === 'http://localhost:4175' &&
    /^https:\/\/(?!wsddmmsddghqxymwsgwt\.)[a-z0-9]{20}\.supabase\.co$/.test(cloudConfig()?.url);
  const web = !native && (location.origin === 'https://shelflife-game.netlify.app' || sandbox);
  const url = new URL(location.href);
  const outcome = url.searchParams.get('store');
  let returning = outcome === 'return', cancelled = outcome === 'cancel';
  if (outcome) {
    url.searchParams.delete('store');
    history.replaceState(history.state, '', url);
  }
  let generation = 0, owner, quote, access = '', timer, retries = 0, busy = false, checkingOut = false, edition = 'style';
  const opened = () => veil.classList.contains('open');
  const active = () => owner && owner === cloud.userId();
  const owned = id => !!active() && (id === 'style' ? hasStyles(state) : hasFounder(state));
  const skuFor = id => id === 'founder' && access === 'paid' ? 'upgrade' : id;
  const selected = () => {
    const offer = quotedOffer(access, edition, quote);
    if (offer) return offer;
    if (billing() && quote?.native && !quote.processing) {
      const sku = skuFor(edition);
      if (access === 'paid' && edition === 'style') return null;
      if (['free', 'paid'].includes(access) && OFFERS[sku]) return { sku, cents: OFFERS[sku].cents, native: true };
    }
    return null;
  };
  const studio = createShowroom(state,applyDecor,id=>{ edition = id; render(); });

  function render(message = '') {
    const onlyShowroom = showroomOnly();
    const label = isTester(state) ? 'Tester · All items' : owned('founder') ? 'Founder’s Edition · Owned' :
      owned('style') ? 'Style Collection · Owned' : 'Preview room styles';
    $('storeSummary').textContent = label;
    $('storeLink').hidden = !active();
    $('storeLink').textContent = owned('style') ? label : onlyShowroom ? 'Room styles' : 'Shop';
    if (!opened()) return;
    const unlocked = owned(edition), sku = skuFor(edition);
    const needsAccount = !active() || cloud.isAnonymous();
    const pending = access === 'processing' || quote?.processing;
    for (const button of veil.querySelectorAll('[data-edition]')) {
      button.disabled = checkingOut;
      const id = button.dataset.edition, offer = skuFor(id);
      button.querySelector('small').textContent = owned(id) ? 'Owned' : onlyShowroom ? 'Preview' :
        (offer === 'upgrade' ? 'Upgrade · ' : '') + price(offer) + ' USD';
    }
    $('showHeading').textContent = OFFERS[sku].name;
    $('storeDetails').textContent = edition === 'style' ?
      STYLE_COUNT + ' styles in one purchase. Decorate rooms and cabinets, frame portraits and change arcade themes. You can also earn these styles by playing.' :
      (sku === 'upgrade' ? 'Your Style Collection is credited in full. Add ' : 'Includes the Style Collection plus ') +
      'six-up printable sheets of your residents, a permanent Founder badge and three animated ornaments. Choose the Luna moth, Moon clock or Eclipse.';
    $('storeUse').hidden = !owned('style');
    $('storeRefresh').hidden = !active() || (needsAccount && !owned('style'));
    $('storeRefresh').disabled = busy;
    $('storeSignIn').hidden = !cloud.configured || !needsAccount || unlocked || onlyShowroom || busy;
    $('storeSignIn').textContent = active() ? 'Add an email to your shelf' : 'Sign in or create a free account';
    buy.hidden = (!web && !billing()) || !selected() || unlocked || needsAccount || returning || pending;
    $('storeTerms').hidden = buy.hidden;
    buy.disabled = busy;
    if (!buy.hidden) buy.textContent = (sandbox ? 'Test only · ' : '') + (sku === 'upgrade' ? 'Upgrade once' : 'Buy once') + ' · ' + price(sku) + ' USD';
    status.textContent = (cancelled ? 'Checkout cancelled. ' : '') + (message ||
      (busy ? 'Checking your items…' :
        pending || returning ? 'Checking payment. You can close this and restore purchases later.' :
        isTester(state) ? 'Tester access includes both collections, furniture, studio tools and display curios. Only earned copies count for trades or prizes.' :
        unlocked ? 'Included with your account.' :
        onlyShowroom ? 'Preview styles here. Check the Exchange and Almanac for rewards.' :
        !cloud.configured ? 'Offline preview. Your shelf stays on this device.' :
        needsAccount ? 'Preview freely. A verified account keeps purchases available across devices.' :
        !buy.hidden ? 'One payment. This collection stays with your account.' :
        'Purchases are currently unavailable. You can still try every room.'));
  }

  function apply(accessLevel) {
    const changed = access !== accessLevel;
    access = accessLevel;
    setAccess(state, access);
    if (changed) {
      applyDecor(state);
      if ($('decorVeil').classList.contains('open')) buildDecor(state);
      refreshWardrobe(state);
      if (opened()) studio.refresh();
    }
  }
  async function refresh() {
    if (checkingOut) return;
    const ticket = ++generation;
    clearTimeout(timer);
    quote = null;
    if (!active()) { busy = false; render(); return; }
    busy = true;
    render();
    try {
      const result = await cloud.rpc('shelf_access');
      if (!active() || ticket !== generation) return;
      apply(result);
      if (result === 'founder' || result === 'tester' || result === 'paid' && edition === 'style') returning = false;
      if (web && opened() && ['paid','free'].includes(result) && !cloud.isAnonymous()) {
        const data = await cloud.store();
        if (!active() || ticket !== generation) return;
        quote = data;
      } else if (billing() && opened() && ['paid','free'].includes(result) && !cloud.isAnonymous()) {
        const nativeOffers = await queryNativeOffers();
        if (!active() || ticket !== generation) return;
        quote = nativeOffers ? { native: true, offers: nativeOffers } : { native: true };
      }
      if (returning && opened() && retries++ < 5) timer = setTimeout(refresh, 2800);
      busy = false;
      render();
    } catch {
      if (ticket !== generation || !active()) return;
      busy = false;
      render(showroomOnly() ? 'Could not check your account. Reconnect and try again.' : 'Could not check your account. Reconnect and try Restore purchases.');
    }
  }
  const previewKey = 'shelf.shop.preview';
  function takePreview() {
    try {
      const raw = sessionStorage.getItem(previewKey);
      sessionStorage.removeItem(previewKey);
      if (!raw || raw.length > 1024) return null;
      const draft = JSON.parse(raw);
      const age = Date.now() - draft?.at;
      if (Number.isFinite(draft?.at) && age >= 0 && age < 20 * 60 * 1000) return draft;
    } catch { /* private browsing or invalid data */ }
    return null;
  }
  function changeOwner(initial = false) {
    const uid = cloud.userId();
    if (owner === uid) return;
    if (owner) { takePreview(); close(); }
    clearTimeout(timer);
    owner = uid; generation++; quote = null; busy = false;
    apply('');
    render();
    if (uid && !(initial === true && (returning || cancelled) && !document.querySelector('.veil.open'))) refresh();
  }
  function open(friend, first = 'style') {
    if (document.querySelector('.veil.open')) return;
    veil.classList.add('open');
    veil.scrollTop = veil.querySelector('.sheet').scrollTop = 0;
    const draft = takePreview();
    studio.open(friend,first,friend || returning || cancelled ? null : draft);
    refresh();
  }
  function close() {
    veil.classList.remove('open');
    clearTimeout(timer);
    generation++;
    quote = null; checkingOut = busy = returning = cancelled = false;
    studio.close();
  }
  buy.addEventListener('click', async () => {
    const offer = selected();
    if ((!web && !billing()) || !active() || !offer || owned(edition) || busy || !opened() || cloud.isAnonymous() || returning || buy.hidden) return;
    const ticket = ++generation;
    checkingOut = busy = true;
    cancelled = false;
    if (billing()) {
      render('Opening store purchase…');
      try {
        const result = await purchaseNativeSku(offer.sku);
        if (!active() || ticket !== generation) return;
        if (!result.ok) {
          checkingOut = busy = false;
          render(result.error || 'Purchase could not be completed.');
          return;
        }
        checkingOut = false;
        returning = true;
        retries = 0;
        await sync.syncNow?.();
        if (!active() || ticket !== generation) return;
        refresh();
      } catch {
        if (ticket !== generation || !active()) return;
        checkingOut = busy = false;
        render('Purchase could not be completed. Check your connection and try Restore purchases.');
      }
      return;
    }
    render('Saving your shelf before checkout…');
    try {
      if (!save()) throw new Error();
      const info = await sync.syncNow();
      if (!active() || ticket !== generation) return;
      if (info.status !== 'idle' || info.conflict || info.repairable || !info.lastSyncedAt) throw new Error();
      const checkout = await cloud.store(offer);
      if (!active() || ticket !== generation) return;
      const target = new URL(checkout.url);
      if (target.origin !== 'https://checkout.stripe.com') throw new Error();
      try { sessionStorage.setItem('shelf.checkout.edition',offer.sku === 'style' ? 'style' : 'founder'); } catch { /* return still checks server ownership */ }
      location.assign(target.href);
    } catch (error) {
      if (ticket !== generation || !active()) return;
      checkingOut = busy = false; quote = null;
      render(error.status === 409 ? 'Price or checkout changed. Restore purchases and finish any open checkout before switching editions.' :
        'Checkout could not open. Check your cloud save and restore purchases before trying again.');
    }
  });
  $('storeBtn').addEventListener('click', () => open());
  $('storeLink').addEventListener('click', () => { $('cloudClose').click(); open(); });
  $('storeClose').addEventListener('click', close);
  $('storeSignIn').addEventListener('click', () => {
    if (!opened() || active() && !cloud.isAnonymous()) return;
    try {
      sessionStorage.setItem(previewKey, JSON.stringify({ ...studio.draft(), at: Date.now() }));
    } catch { /* sign-in works without session storage */ }
    close();
    $('cloudBtn').click();
  });
  $('storeRefresh').addEventListener('click', async () => {
    returning = cancelled = false;
    if (billing()) {
      busy = true;
      render('Restoring purchases…');
      const restored = await restoreNativePurchases();
      if (!restored.ok) {
        busy = false;
        render(restored.error || 'Could not restore purchases. Reconnect and try again.');
        return;
      }
      await sync.syncNow?.();
    }
    refresh();
  });
  $('storeUse').querySelector('[data-proxy]').addEventListener('click', close);
  $('storeFrames').addEventListener('click', () => { close(); openExchange('frames',state); });
  veil.addEventListener('click', e => { if (e.target === veil) close(); });
  window.addEventListener('shelflife:try-look', e=>{ if (e.detail?.decor) open(e.detail.decor); });
  cloud.subscribe(changeOwner);
  window.addEventListener('storage', changeOwner);
  window.addEventListener('online', refresh);
  window.addEventListener('pageshow', e => { if (e.persisted) { checkingOut = false; changeOwner(); refresh(); } });
  window.addEventListener('shelflife:state-replaced', () => { applyDecor(state); if (opened()) close(); });
  changeOwner(true);
  if ((returning || cancelled) && active()) {
    try {
      if (sessionStorage.getItem('shelf.checkout.edition') === 'founder') edition = 'founder';
      sessionStorage.removeItem('shelf.checkout.edition');
    } catch { /* optional UI preference */ }
    open(null,edition);
  }
}
