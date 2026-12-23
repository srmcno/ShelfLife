// Access comes from the account, never from importable save data.
const grants = new WeakMap();
export function setAccess(state, access) {
  if (access === 'tester' || access === 'paid' || access === 'founder') grants.set(state, access);
  else grants.delete(state);
}
export function hasStyles(state) { return grants.has(state); }
export function isTester(state) { return grants.get(state) === 'tester'; }
export function hasFounder(state) { return isTester(state) || grants.get(state) === 'founder'; }
