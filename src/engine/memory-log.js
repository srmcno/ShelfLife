// Leaf memory-archive helper shared by stories.js and achievements.js to break circular imports.
export function remember(state, title, text, now = Date.now(), kind = 'event') {
  if (!state || typeof state !== 'object') return;
  const s = state.stories && typeof state.stories === 'object' ? state.stories : (state.stories = {});
  if (!Array.isArray(s.archive)) s.archive = [];
  s.archive.unshift({ title, text, at: now, kind });
  s.archive = s.archive.slice(0, 100);
  s.highlight = { title, text, at: now };
}
