// Shared HTML/XML escaping helper for UI and SVG rendering.
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ESC_MAP[c]);
export const escapeHtml = esc;
