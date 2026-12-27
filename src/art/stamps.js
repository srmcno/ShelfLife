// Studio canvas is a fixed 640x640 square (see art/studio.js). A placed stamp's
// x/y/size are stored in that same pixel space; art/sprite.js converts them to
// percentages of this constant when rendering, so a stamp lands in the same
// relative spot on the shelf (rendered much smaller) as it was drawn in the studio.
export const CANVAS_SIZE = 640;

// How many canvas units wide a stamp's SVG box is, per unit of its `size`.
// Every STAMP_SVG below is generated at 12 SVG units per canvas unit on a
// "-30 -30 60 60" viewBox, so the box spans 60/12 = 5x size. Both the shelf
// renderer (art/sprite.js) and the studio preview (art/studio.js) must use
// this same constant or the studio stops being WYSIWYG.
export const STAMP_SCALE = 5;

export const BASE_STAMPS = ['blob','eyes','glower','wonder','bigeye','deadeyes','ears','horns','grin','snaggle','arms','legs','tail','wing','bow','halo','stitches','spots'];
export const UNLOCK_STAMPS = [
  { at:20, stamps:['thirdeye','antlers'], label:'a third eye and antlers' },
  { at:45, stamps:['tentacles','crown'], label:'tentacles and a crown' }
];
export const STAMP_LABELS = { blob:'Body', glower:'Scowl', wonder:'Curious', snaggle:'Fangs', eyes:'Eyes', bigeye:'One eye', deadeyes:'X eyes', ears:'Ears', horns:'Horns', grin:'Teeth', arms:'Arms', legs:'Legs', tail:'Tail', wing:'Wing', bow:'Bow', halo:'Halo', stitches:'Stitches', spots:'Spots', thirdeye:'Third eye', antlers:'Antlers', tentacles:'Tentacles', crown:'Crown' };
export const DEFAULT_STAMP_SIZE = 40;

// Each SVG uses fill/stroke=currentColor for the tinted parts and a fixed off-white
// (#F2E9DC) for eye-whites/teeth, matching the original canvas-drawn stamps. Coordinate
// space is a fixed -30..30 (60x60) box, same convention as PROP_ART.
export const STAMP_SVG = {
  arms: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
  <g transform="translate(-10 -6)"><g data-part="arm" data-index="0" data-side="l" data-pivot-x="-10" data-pivot-y="-6"><path d="M0 0Q-4 1-6 6" stroke="#201529" stroke-width="5.2"/><path d="M0 0Q-4 1-6 6" stroke="currentColor" stroke-width="3.2"/><path d="M-2.2 1.2l-1.5 1.8" stroke="#201529" stroke-width="1"/><g transform="translate(-6 6)"><g class="cr-joint" data-joint="elbow"><circle cx="0" cy="0" r="1.4" fill="currentColor" stroke="#201529" stroke-width="1"/><path d="M0 0Q-3 4-2 8M-2 8l-5.2 1m5.2-1l-1 5.2m1-5.2l4 3.2" stroke="#201529" stroke-width="4.8"/><path d="M0 0Q-3 4-2 8M-2 8l-5.2 1m5.2-1l-1 5.2m1-5.2l4 3.2" stroke="currentColor" stroke-width="2.6"/><path d="M-1.5 5.2l-2-.5" stroke="#201529" stroke-width="1"/></g></g></g></g>
  <g transform="translate(10 -6)"><g data-part="arm" data-index="1" data-side="r" data-pivot-x="10" data-pivot-y="-6"><path d="M0 0Q4 1 6 6" stroke="#201529" stroke-width="5.2"/><path d="M0 0Q4 1 6 6" stroke="currentColor" stroke-width="3.2"/><path d="M2.2 1.2l1.5 1.8" stroke="#201529" stroke-width="1"/><g transform="translate(6 6)"><g class="cr-joint" data-joint="elbow"><circle cx="0" cy="0" r="1.4" fill="currentColor" stroke="#201529" stroke-width="1"/><path d="M0 0Q3 4 2 8M2 8l5.2 1m-5.2-1l1 5.2m-1-5.2l-4 3.2" stroke="#201529" stroke-width="4.8"/><path d="M0 0Q3 4 2 8M2 8l5.2 1m-5.2-1l1 5.2m-1-5.2l-4 3.2" stroke="currentColor" stroke-width="2.6"/><path d="M1.5 5.2l2-.5" stroke="#201529" stroke-width="1"/></g></g></g></g>
</svg>`,
  legs: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
  <g transform="translate(-7 -8)"><g data-part="leg" data-index="0" data-side="l" data-pivot-x="-7" data-pivot-y="-8"><path d="M0 0Q-2 4-1.5 10" stroke="#201529" stroke-width="5.8"/><path d="M0 0Q-2 4-1.5 10" stroke="currentColor" stroke-width="3.6"/><path d="M-2.2 4.5l2.2.4" stroke="#201529" stroke-width="1"/><g transform="translate(-1.5 10)"><g class="cr-joint" data-joint="knee"><circle cx="0" cy="0" r="1.6" fill="currentColor" stroke="#201529" stroke-width="1.1"/><path d="M0 0Q0 5 .5 11l-7.2 1.2" stroke="#201529" stroke-width="5.6"/><path d="M0 0Q0 5 .5 11l-7.2 1.2" stroke="currentColor" stroke-width="3.4"/><path d="M-4.2 11.4l-.4 1.6m-2.1-1.1l-.3 1.4" stroke="#201529" stroke-width="1"/></g></g></g></g>
  <g transform="translate(7 -8)"><g data-part="leg" data-index="1" data-side="r" data-pivot-x="7" data-pivot-y="-8"><path d="M0 0Q2 4 1.5 10" stroke="#201529" stroke-width="5.8"/><path d="M0 0Q2 4 1.5 10" stroke="currentColor" stroke-width="3.6"/><path d="M2.2 4.5l-2.2.4" stroke="#201529" stroke-width="1"/><g transform="translate(1.5 10)"><g class="cr-joint" data-joint="knee"><circle cx="0" cy="0" r="1.6" fill="currentColor" stroke="#201529" stroke-width="1.1"/><path d="M0 0Q0 5-.5 11l7.2 1.2" stroke="#201529" stroke-width="5.6"/><path d="M0 0Q0 5-.5 11l7.2 1.2" stroke="currentColor" stroke-width="3.4"/><path d="M4.2 11.4l.4 1.6m2.1-1.1l.3 1.4" stroke="#201529" stroke-width="1"/></g></g></g></g>
</svg>`,

  blob: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <path d="M 0 -19.5 C 21 -18.5 23.5 -2 21 11.5 C 18.8 19.5 9.5 21 0 20.5 C -11 21 -20 18.8 -21.5 9 C -23.5 -3 -19.5 -18.5 0 -19.5 Z" fill="currentColor" stroke="#201529" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M-21 1C-13 22 13 19 21 4Q22 22 1 20Q-20 22 -21 1Z" fill="#461f37" opacity=".28"/>
  <path d="M-11 12Q-12 3 1 4T13 12Q5 19 -7 17Z" fill="#ffe0ad" opacity=".48"/>
  <path d="M-18 -6Q-12 -21 6 -18Q-11 -15 -18 -6Z" fill="#ffe5b3" opacity=".49"/>
  <path d="M -11 -11.5 Q -5 -16.5 4 -15.5" fill="none" stroke="#F2E9DC" stroke-width="1.8" stroke-linecap="round" opacity=".32"/>
  <path d="M 6 15.5 L 14.5 7.5 M 10 17.5 L 17.5 10.5 M 14.5 16.5 L 19 12.2" fill="none" stroke="#201529" stroke-width="1.1" stroke-linecap="round" opacity=".34"/>
  <path d="M -15 -3 Q -11 -1 -9 2 M -13.5 -4.5 L -12 0 M -10.5 -2.5 L -9.5 1.8" fill="none" stroke="#201529" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>
</svg>`,
  eyes: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <g class="st-base">
  <ellipse cx="-6.8" cy="0.4" rx="5.4" ry="6.2" fill="#F2E9DC" stroke="#201529" stroke-width="1.9"/>
  <ellipse cx="6.8" cy="0" rx="5.1" ry="5.8" fill="#F2E9DC" stroke="#201529" stroke-width="1.9"/>
  <path d="M -12 -1.2 Q -6.8 -5.4 -1.6 -1.4 Z" fill="currentColor" stroke="#201529" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M 1.8 -1.8 Q 6.8 -5.2 11.8 -1.6 Z" fill="currentColor" stroke="#201529" stroke-width="1.4" stroke-linejoin="round"/>
  <circle cx="-6" cy="1.2" r="2.5" fill="currentColor" stroke="#201529" stroke-width=".9"/>
  <circle cx="7.1" cy="0.9" r="2.3" fill="currentColor" stroke="#201529" stroke-width=".9"/>
  <circle cx="-7.1" cy="-0.1" r="1" fill="#F2E9DC"/>
  <circle cx="6" cy="-0.3" r=".95" fill="#F2E9DC"/>
  <path d="M -10.8 8.2 Q -6.8 9.8 -2.8 8.2 M 2.8 7.6 Q 6.8 9.2 10.6 7.4" fill="none" stroke="#201529" stroke-width="1.2" stroke-linecap="round" opacity=".68"/>
  <path d="M -12.6 -3.2 L -14.2 -5.4 M 12.2 -3.2 L 13.8 -5.4" fill="none" stroke="#201529" stroke-width="1.2" stroke-linecap="round"/>
  </g>
  <g class="st-expr st-expr-glee" fill="#fff1c7" stroke="#201529" stroke-width="1.6"><path d="M-13 -3Q-8 -4 -2 0Q-10 8 -13 -3ZM2 -.5Q8 -6 13 -5Q12 6 2 -.5Z"/><circle cx="-7" cy=".4" r="1.6" fill="#201529"/><circle cx="7" cy="-1" r="1.6" fill="#201529"/></g>
  <g class="st-expr st-expr-glare"><path d="M -12.5 -4.2 L -1.8 -0.8 M 12.5 -4.2 L 1.8 -0.8" fill="none" stroke="#201529" stroke-width="2.5" stroke-linecap="round"/></g>
  <g class="st-expr st-expr-shock"><ellipse cx="-6.8" cy="0.4" rx="5.8" ry="6.8" fill="#F2E9DC" stroke="#201529" stroke-width="1.9"/><ellipse cx="6.8" cy="0" rx="5.5" ry="6.4" fill="#F2E9DC" stroke="#201529" stroke-width="1.9"/><circle cx="-6.4" cy="0.8" r="1.2" fill="#201529"/><circle cx="6.6" cy="0.5" r="1.1" fill="#201529"/></g>
</svg>`,
  bigeye: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <g class="st-base">
  <ellipse cx="0" cy="0" rx="11.4" ry="9.6" fill="#F2E9DC" stroke="#201529" stroke-width="2.2"/>
  <path d="M -10.2 -2.2 L -7.6 -1.4 M -9.8 1.6 L -7 1.2 M 10.2 -2 L 7.4 -1.2 M 9.6 2.2 L 6.8 1.4" fill="none" stroke="#A32C3C" stroke-width=".95" stroke-linecap="round" opacity=".75"/>
  <circle cx="0" cy="0.3" r="5" fill="currentColor" stroke="#201529" stroke-width="1.5"/>
  <circle cx="0" cy="0.3" r="2.3" fill="#201529"/>
  <circle cx="2.1" cy="-2" r="1.45" fill="#F2E9DC"/>
  <circle cx="-1.6" cy="2.1" r=".7" fill="#F2E9DC" opacity=".8"/>
  <path d="M -11 -2.8 Q 0 -9.8 11 -2.6" fill="none" stroke="#201529" stroke-width="2.1" stroke-linecap="round"/>
  <path d="M -9.2 11.2 Q 0 14 9.2 11.2 M -5.8 13.6 Q 0 15.2 5.8 13.6" fill="none" stroke="#201529" stroke-width="1.2" stroke-linecap="round" opacity=".62"/>
  </g>
  <g class="st-expr st-expr-glee"><path d="M-11 -3Q-5 -7 10 -1Q-3 11 -11 -3Z" fill="#f9e5ba" stroke="#201529" stroke-width="2"/><circle cy="-.3" r="3.1" fill="#201529"/><circle cx="-1" cy="-1" r=".7" fill="#fff"/></g>
  <g class="st-expr st-expr-glare"><path d="M -11 -6.2 L 0 -2.6 L 11 -6.2" fill="none" stroke="#201529" stroke-width="2.7" stroke-linecap="round"/></g>
  <g class="st-expr st-expr-shock"><ellipse cx="0" cy="0" rx="12" ry="11" fill="#F2E9DC" stroke="#201529" stroke-width="2.2"/><circle cx="0" cy="0.2" r="1.8" fill="#201529"/><circle cx="3" cy="-2.8" r="1.1" fill="#F2E9DC"/></g>
</svg>`,
  deadeyes: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round">
  <circle cx="-7.2" cy="0" r="6.2" fill="#F2E9DC" fill-opacity=".22" stroke="#201529" stroke-width="1.3" stroke-dasharray="2.4 2"/>
  <circle cx="7.2" cy="0" r="6.2" fill="#F2E9DC" fill-opacity=".22" stroke="#201529" stroke-width="1.3" stroke-dasharray="2.4 2"/>
  <path d="M -11.4 -4.2 L -3 4.2 M -3 -4.2 L -11.4 4.2 M 3 -4.2 L 11.4 4.2 M 11.4 -4.2 L 3 4.2" stroke="#201529" stroke-width="4"/>
  <path d="M -11.4 -4.2 L -3 4.2 M -3 -4.2 L -11.4 4.2 M 3 -4.2 L 11.4 4.2 M 11.4 -4.2 L 3 4.2" stroke="currentColor" stroke-width="2"/>
  <path d="M -10.5 8.5 Q -7.2 10 -3.8 8.5 M 3.8 8.5 Q 7.2 10 10.5 8.5" stroke="#201529" stroke-width="1.1" opacity=".55"/>
</svg>`,
  ears: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <path d="M-9 7Q-15 5 -15 -10Q-6 -8 -3 1ZM8 6Q17 4 15 -8Q5 -8 3 1Z" stroke="#351b29" stroke-width="1.2" fill="currentColor" stroke-linejoin="round"/>
  <path d="M-10 3L-13 -7Q-8 -4 -7 1ZM7 2Q9 -4 13 -5Q13 1 7 2Z" fill="#e98273" stroke="#5c2736" stroke-width=".7"/>
  <path d="M-14 -8L-11 -7M8 -4L11 -6" stroke="#ffe3a6" stroke-width=".7" stroke-linecap="round"/>
</svg>`,
  horns: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <path d="M -6.2 7.4 Q -19 -2.8 -9.5 -15 Q -7 -1.5 -.6 7.4 Z" fill="currentColor" stroke="#201529" stroke-width="2" stroke-linejoin="round"/>
  <path d="M -11.5 1.8 L -6.2 1.2 M -12.2 -2.8 L -7.4 -3.2 M -11.2 -7.4 L -8.2 -7.6" fill="none" stroke="#201529" stroke-width="1.2" stroke-linecap="round" opacity=".72"/>
  <path d="M -10 -10.5 Q -12 -5 -8 1" fill="none" stroke="#F2E9DC" stroke-width="1" stroke-linecap="round" opacity=".32"/>
  <path d="M 6.2 7.4 Q 19 -2.8 9.5 -15 Q 7 -1.5 .6 7.4 Z" fill="currentColor" stroke="#201529" stroke-width="2" stroke-linejoin="round"/>
  <path d="M 11.5 1.8 L 6.2 1.2 M 12.2 -2.8 L 7.4 -3.2 M 11.2 -7.4 L 8.2 -7.6" fill="none" stroke="#201529" stroke-width="1.2" stroke-linecap="round" opacity=".72"/>
  <path d="M 10 -10.5 Q 12 -5 8 1" fill="none" stroke="#F2E9DC" stroke-width="1" stroke-linecap="round" opacity=".32"/>
</svg>`,
  grin: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <g class="st-base">
  <path d="M -13.5 1.8 Q 0 11.8 13.5 1.8 Q 10.5 13 0 13.5 Q -10.5 13 -13.5 1.8 Z" fill="#201529" stroke="#201529" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M -11.2 3.2 L -8.2 4.8 L -9.6 10.8 Z" fill="#F2E9DC" stroke="#201529" stroke-width="1" stroke-linejoin="round"/>
  <path d="M -7.4 4.8 L -3.2 5.6 L -5.2 11.8 Z" fill="#F2E9DC" stroke="#201529" stroke-width="1" stroke-linejoin="round"/>
  <path d="M -2.2 5.8 L 2 5.8 L .2 12.4 Z" fill="#F2E9DC" stroke="#201529" stroke-width="1" stroke-linejoin="round"/>
  <path d="M 3 5.6 L 7.4 4.6 L 5.4 11.4 Z" fill="#F2E9DC" stroke="#201529" stroke-width="1" stroke-linejoin="round"/>
  <path d="M 8 4.4 L 11.4 3.2 L 9.8 10 Z" fill="#F2E9DC" stroke="#201529" stroke-width="1" stroke-linejoin="round"/>
  <path d="M -13.2 1.8 Q -15.4 0 -15.2 -2 M 13.2 1.8 Q 15.4 0 15.2 -2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M -14.2 3.4 L -12.8 .4 M 14.2 3.4 L 12.8 .4" fill="none" stroke="#201529" stroke-width="1.3" stroke-linecap="round"/>
  </g>
  <g class="st-expr st-expr-chew"><ellipse cx="0" cy="6.2" rx="9" ry="5" fill="#201529"/><path d="M -4.5 4.2 L -1.5 4.2 L -2 7 Z M 1.5 4.2 L 4.5 4.2 L 4 7 Z" fill="#F2E9DC"/><ellipse cx="0" cy="9" rx="3.8" ry="1.8" fill="#A32C3C"/></g>
  <g class="st-expr st-expr-glee"><path d="M-13 1Q-3 6 13 -3Q2 18 -13 1Z" stroke="#201529" stroke-width="1.8" fill="#401827"/><path d="M-9 3Q-1 5 9 0L7 5L5 2L3 6L1 3L-1 6L-3 4L-5 7L-6 4Z" fill="#ffe7ba"/></g>
  <g class="st-expr st-expr-glare"><path d="M -10 8.5 Q -1 1.6 10 8.5" fill="none" stroke="#201529" stroke-width="2.4" stroke-linecap="round"/><path d="M 4 5.4 L 6 10 L 7.8 6.4 Z" fill="#F2E9DC" stroke="#201529" stroke-width=".9"/></g>
  <g class="st-expr st-expr-yawn"><ellipse cx="0" cy="6.8" rx="7.6" ry="9.4" fill="#201529" stroke="#201529" stroke-width="1.4"/><ellipse cx="0" cy="12" rx="4.2" ry="2.6" fill="#A32C3C"/></g>
  <g class="st-expr st-expr-snore"><ellipse cx="0" cy="6.6" rx="3.6" ry="4.2" fill="#201529"/></g>
  <g class="st-expr st-expr-shock"><ellipse cx="0" cy="6.8" rx="7" ry="9.6" fill="#201529" stroke="#201529" stroke-width="1.4"/><path d="M -4 -0.4 L 4 -0.4 L 3.2 2.4 L -3.2 2.4 Z" fill="#F2E9DC"/></g>
</svg>`,
  tail: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M 0 0 C 17 -2.4 13.5 -19.5 -1 -15.6" stroke="#201529" stroke-width="6.8"/>
  <path d="M 0 0 C 17 -2.4 13.5 -19.5 -1 -15.6" stroke="currentColor" stroke-width="4.2"/>
  <path d="M -1 -15.6 L -6.8 -19.8 L -4.2 -14.8 L -7.4 -11.2 Z" fill="currentColor" stroke="#201529" stroke-width="1.6"/>
  <path d="M 7.5 -2.8 L 8.2 -5.8 M 11.2 -8.2 L 8.5 -9.5" stroke="#201529" stroke-width="1.1"/>
</svg>`,
  wing: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <path d="M 0 0 Q -19 -17.5 -25.8 2.6 Q -18 .8 -16.8 11.2 Q -10.5 5.2 -7.4 8.8 Q -3.5 3.6 0 0 Z" fill="currentColor" stroke="#201529" stroke-width="2" stroke-linejoin="round"/>
  <path d="M -1 -.5 Q -12 -6.8 -24.6 2 M -1.2 -.2 Q -11.8 1.4 -16.6 10.6 M -.8 0 Q -6.8 2.2 -7.6 8.2" fill="none" stroke="#201529" stroke-width="1.25" stroke-linecap="round"/>
  <path d="M -14 -4.5 Q -17.5 -1 -19.2 3.2" fill="none" stroke="#F2E9DC" stroke-width=".95" stroke-linecap="round" opacity=".32"/>
</svg>`,
  bow: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="-9.2" cy=".4" rx="8.8" ry="6.2" transform="rotate(-17.2 -9.2 .4)" fill="currentColor" stroke="#201529" stroke-width="2"/>
  <ellipse cx="9.2" cy="-.2" rx="8.6" ry="6" transform="rotate(17.2 9.2 -.2)" fill="currentColor" stroke="#201529" stroke-width="2"/>
  <path d="M -3.5 0 L -11 -2.2 M -3.5 1 L -10.5 3.2 M 3.5 0 L 11 -2.2 M 3.5 1 L 10.5 3" fill="none" stroke="#201529" stroke-width="1.2" stroke-linecap="round" opacity=".68"/>
  <path d="M -15.5 -2.2 L -13.2 -4 M 14.5 -2 L 16.5 -.2" fill="none" stroke="#201529" stroke-width="1.1" stroke-linecap="round"/>
  <circle cx="0" cy="0" r="3.9" fill="currentColor" stroke="#201529" stroke-width="1.9"/>
  <path d="M -1.4 -1.4 L 1.4 1.4 M -1.4 1.4 L 1.4 -1.4" fill="none" stroke="#F2E9DC" stroke-width="1" stroke-linecap="round" opacity=".65"/>
</svg>`,
  halo: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" fill="none">
  <ellipse cx="0" cy="0" rx="14.8" ry="5.2" transform="rotate(-6)" stroke="#201529" stroke-width="4.4"/>
  <ellipse cx="0" cy="0" rx="14.8" ry="5.2" transform="rotate(-6)" stroke="currentColor" stroke-width="2.4"/>
  <ellipse cx="0" cy="0" rx="14.8" ry="5.2" transform="rotate(-6)" stroke="#F2E9DC" stroke-width=".9" stroke-dasharray="6 14" opacity=".65"/>
  <path d="M -12 -6.8 L -11 -9.6 M 13 -5.4 L 14.6 -8 M 0 -8.2 L .2 -11.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".75"/>
</svg>`,
  stitches: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round">
  <path d="M -15 .4 Q -5 -1.4 4 1 Q 10 1.2 15 -.4" fill="none" stroke="#201529" stroke-width="2.6"/>
  <path d="M -15 .4 Q -5 -1.4 4 1 Q 10 1.2 15 -.4" fill="none" stroke="currentColor" stroke-width="1.3"/>
  <path d="M -12 -5 L -11.6 5.2 M -7.6 -4.6 L -4 4.8 M -4 -4.6 L -7.6 4.8 M 0 -5 L .6 5.4 M 4.4 -4.4 L 7.8 5 M 7.8 -4.4 L 4.4 5 M 12 -5.2 L 11.4 5" fill="none" stroke="#201529" stroke-width="2.6"/>
  <path d="M -12 -5 L -11.6 5.2 M -7.6 -4.6 L -4 4.8 M -4 -4.6 L -7.6 4.8 M 0 -5 L .6 5.4 M 4.4 -4.4 L 7.8 5 M 7.8 -4.4 L 4.4 5 M 12 -5.2 L 11.4 5" fill="none" stroke="currentColor" stroke-width="1.2"/>
</svg>`,
  spots: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <path d="M -7.2 -1.2 C -7.8 -6.6 1 -9.4 5.8 -4.8 C 9.2 -1.2 7.4 6.6 1.2 7.6 C -4.6 8.4 -6.8 3.8 -7.2 -1.2 Z" fill="currentColor" stroke="#201529" stroke-width="1.5"/>
  <circle cx="13.2" cy="6" r="5.8" fill="currentColor" stroke="#201529" stroke-width="1.5"/>
  <circle cx="-10.8" cy="7.2" r="5.1" fill="currentColor" stroke="#201529" stroke-width="1.4"/>
  <circle cx="4.8" cy="-10.8" r="4.8" fill="currentColor" stroke="#201529" stroke-width="1.4"/>
  <circle cx="-9.5" cy="-9" r="1.8" fill="currentColor" stroke="#201529" stroke-width="1"/>
  <circle cx="14.5" cy="-6" r="1.4" fill="currentColor" stroke="#201529" stroke-width=".9"/>
</svg>`,
  thirdeye: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <g stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
  <line x1="12.5" y1="0" x2="19" y2="0"/>
  <line x1="8.8" y1="11.2" x2="13.4" y2="16.8"/>
  <line x1="0" y1="15.8" x2="0" y2="23.2"/>
  <line x1="-8.8" y1="11.2" x2="-13.4" y2="16.8"/>
  <line x1="-12.5" y1="0" x2="-19" y2="0"/>
  <line x1="-8.8" y1="-11.2" x2="-13.4" y2="-16.8"/>
  <line x1="0" y1="-15.8" x2="0" y2="-23.2"/>
  <line x1="8.8" y1="-11.2" x2="13.4" y2="-16.8"/>
  </g>
  <path d="M 0 -14.2 Q 10.6 -7.4 10.6 0 Q 10.6 7.4 0 14.2 Q -10.6 7.4 -10.6 0 Q -10.6 -7.4 0 -14.2 Z" fill="#F2E9DC" stroke="#201529" stroke-width="2.1" stroke-linejoin="round"/>
  <ellipse cx="0" cy="0" rx="3.8" ry="9.4" fill="currentColor" stroke="#201529" stroke-width="1.3"/>
  <ellipse cx="0" cy="0" rx="1.4" ry="6.6" fill="#201529"/>
  <circle cx="1.6" cy="-3.2" r="1.25" fill="#F2E9DC"/>
  <path d="M -8.2 -10.2 L -6 -8.4 M 8.2 -10.2 L 6 -8.4" fill="none" stroke="#201529" stroke-width="1.1" stroke-linecap="round"/>
</svg>`,
  antlers: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M -3.6 9.8 L -6.2 -3.6 L -8.6 -17.2 M -6.2 -3.6 L -16.8 -10.6 L -20.2 -8.2 M -7.5 -10.8 L -15.6 -20.4 M -12.6 -16.8 L -11 -21.2" stroke="#201529" stroke-width="4.4"/>
  <path d="M 3.6 9.8 L 6.2 -3.6 L 8.6 -17.2 M 6.2 -3.6 L 16.8 -10.6 L 20.2 -8.2 M 7.5 -10.8 L 15.6 -20.4 M 12.6 -16.8 L 11 -21.2" stroke="#201529" stroke-width="4.4"/>
  <path d="M -3.6 9.8 L -6.2 -3.6 L -8.6 -17.2 M -6.2 -3.6 L -16.8 -10.6 L -20.2 -8.2 M -7.5 -10.8 L -15.6 -20.4 M -12.6 -16.8 L -11 -21.2" stroke="currentColor" stroke-width="2.1"/>
  <path d="M 3.6 9.8 L 6.2 -3.6 L 8.6 -17.2 M 6.2 -3.6 L 16.8 -10.6 L 20.2 -8.2 M 7.5 -10.8 L 15.6 -20.4 M 12.6 -16.8 L 11 -21.2" stroke="currentColor" stroke-width="2.1"/>
  <path d="M -5.8 3.2 L -3.2 2.4 M 5.8 3.2 L 3.2 2.4" stroke="#201529" stroke-width="1"/>
</svg>`,
  tentacles: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round">
  <path d="M -13.2 0 C -21.6 10.8 -6 18 -16.8 25.2" stroke="#201529" stroke-width="5"/>
  <path d="M -4.8 0 C 3.6 10.8 -12 18 -1.2 25.2" stroke="#201529" stroke-width="5"/>
  <path d="M 4.8 0 C -3.6 10.8 12 18 1.2 25.2" stroke="#201529" stroke-width="5"/>
  <path d="M 13.2 0 C 21.6 10.8 6 18 16.8 25.2" stroke="#201529" stroke-width="5"/>
  <path d="M -13.2 0 C -21.6 10.8 -6 18 -16.8 25.2" stroke="currentColor" stroke-width="2.7"/>
  <path d="M -4.8 0 C 3.6 10.8 -12 18 -1.2 25.2" stroke="currentColor" stroke-width="2.7"/>
  <path d="M 4.8 0 C -3.6 10.8 12 18 1.2 25.2" stroke="currentColor" stroke-width="2.7"/>
  <path d="M 13.2 0 C 21.6 10.8 6 18 16.8 25.2" stroke="currentColor" stroke-width="2.7"/>
  <g fill="#F2E9DC" stroke="#201529" stroke-width=".8">
    <circle cx="-15.2" cy="7.2" r="1.2"/>
    <circle cx="-13" cy="14.2" r="1.1"/>
    <circle cx="-3.6" cy="8.2" r="1.2"/>
    <circle cx="-6" cy="16.5" r="1"/>
    <circle cx="3.8" cy="8.2" r="1.2"/>
    <circle cx="6.2" cy="16.5" r="1"/>
    <circle cx="15.2" cy="7.2" r="1.2"/>
    <circle cx="13" cy="14.2" r="1.1"/>
  </g>
</svg>`,
  crown: `<svg viewBox="-30 -30 60 60" xmlns="http://www.w3.org/2000/svg">
  <path d="M -16 8 L -16.8 -8.8 L -7.8 .6 L 0 -14.2 L 7.8 .6 L 16.8 -8.8 L 16 8 Z" fill="currentColor" stroke="#201529" stroke-width="2.1" stroke-linejoin="round"/>
  <path d="M -15.4 3.4 H 15.4" fill="none" stroke="#201529" stroke-width="1.6"/>
  <path d="M 0 -9.5 L 2.8 -3 L 0 -1 L -2.8 -3 Z" fill="#F2E9DC" stroke="#201529" stroke-width="1" stroke-linejoin="round"/>
  <circle cx="-10.2" cy="5.6" r="1.1" fill="#201529"/>
  <circle cx="0" cy="5.6" r="1.2" fill="#F2E9DC" stroke="#201529" stroke-width=".7"/>
  <circle cx="10.2" cy="5.6" r="1.1" fill="#201529"/>
  <circle cx="-16.8" cy="-9.2" r="1.6" fill="currentColor" stroke="#201529" stroke-width="1.2"/>
  <circle cx="0" cy="-14.6" r="1.8" fill="currentColor" stroke="#201529" stroke-width="1.2"/>
  <circle cx="16.8" cy="-9.2" r="1.6" fill="currentColor" stroke="#201529" stroke-width="1.2"/>
  <path d="M -13.5 -3 L -11 1.5" fill="none" stroke="#F2E9DC" stroke-width="1" stroke-linecap="round" opacity=".36"/>
</svg>`,
};

export const STAMP_ANIM_CLASS = {
  glower:'anim-blink', wonder:'anim-blink', snaggle:'', blob:'', arms:'', legs:'', eyes:'anim-blink', bigeye:'anim-blink', deadeyes:'anim-blink-slow', thirdeye:'anim-blink-slow',
  ears:'anim-sway', wing:'anim-sway', tail:'anim-sway', antlers:'anim-sway-slow', tentacles:'anim-undulate',
  horns:'anim-twitch', stitches:'anim-twitch', halo:'anim-halo', crown:'anim-bob', bow:'anim-bob',
  grin:'', spots:''
};

// A different expression at rest keeps the familiar care reactions.
function alternateStamp(source,art) {
  const i=source.indexOf('<g class="st-base">');
  const j=source.indexOf('<g class="st-expr ',i);
  return source.slice(0,i)+'<g class="st-base">'+art+'</g>'+source.slice(j);
}
const twoEyes = (eye) => [-1,1].map(sign=>`<g transform="translate(${sign*7} 0) scale(${-sign} 1)">${eye}</g>`).join('');
STAMP_SVG.glower=alternateStamp(STAMP_SVG.eyes,twoEyes(`
  <path d="M-6 -1Q-4 9 6 0Q-1 -8 -6 -1Z" fill="#ffc459" stroke="#311522" stroke-width="1"/>
  <g class="folio-glance"><circle cy=".1" r="2.6" fill="#331428"/><circle cx="-1" r=".64" fill="#fff3cd"/></g>
  <path d="M-7 -2Q0 -10 6 0Q0 -2 -7 -2Z" fill="#ffddb3" stroke="#351821" stroke-width=".85"/>
  <path d="M-7 -6Q-2 -10 3 -6Q6 -4 6 -8Q8 -2 3 -4Q-1 -9 -7 -6Z" fill="#341824"/>
  <path d="M-4 4Q0 6 3 4" fill="none" stroke="currentColor" stroke-width=".83"/>`));
STAMP_SVG.wonder=alternateStamp(STAMP_SVG.eyes,twoEyes(`
  <path d="M-6 0C-6 -10 5 -11 6 -1Q7 7 1 7Q-6 7 -6 0Z" fill="#ffefc7" stroke="#301421" stroke-width="1"/>
  <g class="folio-glance"><circle cx="1.8" cy="1" r="4" fill="currentColor" stroke="#32172a" stroke-width=".86"/><circle cx="2" cy=".7" r="3" fill="#341628"/>
  <circle cx="1" cy="-.7" r=".97" fill="#fff4ca"/><circle cx="3" cy="1.7" r=".55" fill="#ffb876"/></g>
  <path d="M-9 -5Q-6 -3 -3 -6Q-8 -3 -5 4Q-8 3 -9 1L-7 1Q-10 -2 -9 -5Z" fill="#34172a"/>`));
STAMP_SVG.snaggle=alternateStamp(STAMP_SVG.grin,`
  <path d="M-10 3Q-1 7 10 1Q0 12 -10 3" fill="#321621"/>
  <path d="M-7 5L-4 6L-5 10ZM4 5L7 4L6 10Z" fill="#fff2cf" stroke="#321621" stroke-width=".78"/>
  <path d="M-3 -1Q0 -5 3 -1Q1 3 0 1Q-3 0 -3 -1Z" fill="currentColor" stroke="#321621" stroke-width=".71"/>
  <path d="M-2 -1L0 -2" stroke="#ffe4bc" stroke-width=".71"/>`);
