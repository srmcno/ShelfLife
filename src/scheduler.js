// Shared 1-second and 1-minute tick scheduler that pauses while the tab is hidden.
const secondHandlers = new Set();
const minuteHandlers = new Set();
let secTimer = null;
let minTimer = null;

function ensureSecond() {
  if (secTimer != null || typeof setInterval !== 'function') return;
  secTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    for (const fn of secondHandlers) {
      try { fn(); } catch { /* one subscriber must not halt the clock */ }
    }
  }, 1000);
}

function ensureMinute() {
  if (minTimer != null || typeof setInterval !== 'function') return;
  minTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    for (const fn of minuteHandlers) {
      try { fn(); } catch { /* one subscriber must not halt the clock */ }
    }
  }, 60000);
}

export function everySecond(fn) {
  if (typeof fn !== 'function') return () => {};
  secondHandlers.add(fn);
  ensureSecond();
  return () => {
    secondHandlers.delete(fn);
    if (!secondHandlers.size && secTimer != null) { clearInterval(secTimer); secTimer = null; }
  };
}

export function everyMinute(fn) {
  if (typeof fn !== 'function') return () => {};
  minuteHandlers.add(fn);
  ensureMinute();
  return () => {
    minuteHandlers.delete(fn);
    if (!minuteHandlers.size && minTimer != null) { clearInterval(minTimer); minTimer = null; }
  };
}
