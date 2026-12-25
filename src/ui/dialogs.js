import { playDrawerLatch } from '../audio/sound.js';

// One focus boundary for every sheet, including the responsive More drawer.
export function initDialogs({ onOpen } = {}) {
  const panels = [...document.querySelectorAll('.veil'), document.getElementById('moreTray')].filter(Boolean);
  let active = null, returnTo = null, returnPet = null, returnId = null, pendingTrigger = null;
  let triggerGeneration = 0, keyClosing = false;
  let locked = [];
  // The Back button (a phone's hardware key, a browser's arrow) closes the open
  // sheet instead of leaving the game. One history entry stands for "a sheet is
  // open"; closing by any other route removes it again.
  let pushed = false, ignorePops = 0;
  const closeControl = panel => panel.id === 'moreTray' ? document.getElementById('moreClose') :
    panel.id === 'restoreVeil' ? document.getElementById('restoreCancel') : panel.querySelector('.sheet-head button');
  function trackHistory(next) {
    try {
      if (next && !pushed) { history.pushState({ shelflifeDialog: true }, ''); pushed = true; }
      else if (!next && pushed) {
        pushed = false;
        if (history.state?.shelflifeDialog) { ignorePops++; history.back(); }
      }
    } catch { /* history can be unavailable in embedded views */ }
  }
  try { if (history.state?.shelflifeDialog) history.replaceState(null, ''); } catch { /* as above */ }
  globalThis.window?.addEventListener('popstate', () => {
    if (ignorePops) { ignorePops--; return; }
    if (!pushed || !active) return;
    pushed = false; // the browser has already taken our entry away
    const close = closeControl(active);
    if (close && !close.disabled) close.click();
    else trackHistory(active); // nothing to close with: keep the sheet and the entry
  });
  const controls = 'button, input, select, textarea, summary, a[href], [tabindex]';
  function usable(el) {
    if (!el?.isConnected || el.disabled || el.closest('[hidden],[inert]') || !el.getClientRects().length) return false;
    // Some browsers retain layout rectangles for collapsed details content.
    // Only the first summary (and controls inside it) survives that boundary.
    for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.tagName !== 'DETAILS' || ancestor.open) continue;
      const summary = [...ancestor.children].find(child => child.tagName === 'SUMMARY');
      if (!summary?.contains(el)) return false;
    }
    return true;
  }
  const focusable = panel => [...panel.querySelectorAll(controls)].filter(el => usable(el) && el.tabIndex >= 0);
  // A pointer click need not focus a button (notably in Safari). Remember the
  // real opener before a proxy calls a hidden More action programmatically.
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;
    pendingTrigger = e.target.closest?.(controls) || null;
    const generation = ++triggerGeneration;
    // WebKit can drain microtasks between capture and target listeners. Keep
    // the trusted opener until this event task finishes, after the target has
    // opened the dialog and its MutationObserver has captured the return path.
    setTimeout(() => {
      if (generation === triggerGeneration) pendingTrigger = null;
    }, 0);
  }, true);
  const release = () => { locked.forEach(el => { el.inert = false; }); locked = []; };
  function restoreFocus() {
    const resident = returnPet && [...document.querySelectorAll('#cabinet .piece')].find(el => el.dataset.id === returnPet);
    const replacement = returnId && document.getElementById(returnId);
    const more = returnId === 'moreBtn' || returnId === 'tabMore';
    const candidates = [resident, replacement, returnTo,
      ...(more ? [document.getElementById('tabMore'), document.getElementById('moreBtn')] : []),
      document.getElementById('newPetBtn'), document.querySelector('.tab[aria-current="page"]')];
    const target = candidates.find(el => usable(el) && el !== document.body && !el.closest('.veil,#moreTray'));
    target?.focus({ preventScroll: true });
    returnTo = returnPet = returnId = null;
  }
  function sync() {
    const next = panels.find(el => el.classList.contains('open') && el.id !== 'moreTray') ||
      panels.find(el => el.classList.contains('open')) || null;
    if (next === active) return;
    trackHistory(next);
    if (pendingTrigger || keyClosing) {
      keyClosing = false;
      try { playDrawerLatch(!!next); } catch { /* audio is optional */ }
    }
    // Shelf remarks belong to the previous screen. Fresh messages produced
    // inside the active sheet remain visible through its ordinary redraws.
    if (next) onOpen?.();
    release();
    document.body.classList.toggle('dialog-open', !!next);
    document.body.dataset.activeDialog = next?.id || '';
    if (!next) {
      active = null;
      document.body.style.overflow = '';
      restoreFocus();
      return;
    }
    if (!active) {
      // A close control can reopen a chooser in the same event task. Its
      // trusted click is still pending, but focus has returned to the launcher.
      const closedSheetTrigger = pendingTrigger?.closest('.veil:not(.open)');
      returnTo = closedSheetTrigger ? document.activeElement : pendingTrigger || document.activeElement;
      returnPet = returnTo?.closest('.piece')?.dataset.id;
      if (returnTo?.closest('#moreTray')) returnTo = [document.getElementById('tabMore'), document.getElementById('moreBtn')].find(usable);
      returnId = returnTo?.id || null;
    }
    active = next;
    let branch = next;
    while (branch.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (sibling !== branch && sibling.id !== 'toast' && sibling.id !== 'trayScrim' && !sibling.inert && !['SCRIPT', 'STYLE'].includes(sibling.tagName)) {
          sibling.inert = true;
          locked.push(sibling);
        }
      }
      if (branch.parentElement === document.body) break;
      branch = branch.parentElement;
    }
    document.body.style.overflow = 'hidden';
    const title = next.querySelector('h2');
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    else focusable(next)[0]?.focus();
  }
  const DIALOG_LABELS = { escapadeVeil: 'Little adventures', playroomVeil: 'The Playroom', lifeVeil: 'Your small world', museumVeil: 'Memory museum', studioVeil: 'Make a pet', cardVeil: 'Resident details', guestVeil: 'Visiting guest', almanacVeil: 'Almanac', exchangeVeil: 'Collector’s Exchange', decorVeil: 'Decorate', voiceVeil: 'Narrator voice', incidentsVeil: 'Incidents', mayhemVeil: 'Emergencies and curios', arcadeVeil: 'The arcade', courtVeil: 'Shelf Court', livePlayVeil: 'Live with friends', helpVeil: 'Help and field guide', restoreVeil: 'Restore a shelf', transferVeil: 'Email or share your shelf', cloudVeil: 'Cloud save', friendsVeil: 'Friends', postcardVeil: 'A postcard', feedbackVeil: 'Report a problem', whatsNewVeil: 'What’s new', testerVeil: 'Tester panel', moreTray: 'Everything else' };
  panels.forEach(panel => {
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    if (!panel.hasAttribute('aria-labelledby')) {
      panel.setAttribute('aria-label', DIALOG_LABELS[panel.id] || 'Dialog');
    }
    new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['class'] });
  });
  document.addEventListener('keydown', e => {
    if (!active) return;
    if (e.key === 'Escape') {
      // Target-level controls (such as inline renaming) handle Escape first.
      // Native selects and IME composition keep their own dismissal behaviour.
      // Only this active sheet's owner may run cleanup; hidden game listeners
      // must not reset games when Escape closes a different dialog.
      e.stopImmediatePropagation();
      if (e.defaultPrevented || e.isComposing || e.repeat || e.target.closest?.('select,[aria-expanded="true"][role="combobox"]')) return;
      const close = closeControl(active);
      if (close && !close.disabled) { e.preventDefault(); keyClosing = true; close.click(); }
      return;
    }
    if (e.key !== 'Tab' || e.defaultPrevented || e.isComposing) return;
    const items = focusable(active), first = items[0], last = items.at(-1);
    if (!first) { e.preventDefault(); return; }
    if (!items.includes(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  // The app's hardware Back key, by the same route as the browser's: true when
  // a sheet was open (closed, or kept because it cannot close just now).
  return {
    closeActive() {
      sync();
      if (!active) return false;
      const close = closeControl(active);
      if (close && !close.disabled) close.click();
      return true;
    }
  };
}
