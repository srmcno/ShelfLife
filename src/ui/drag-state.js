// Leaf drag flag shared between ui/drag.js and ui/render.js to prevent circular imports.
let dragging = false;
export function isDragging() { return dragging; }
export function setDragging(next) { dragging = !!next; }
