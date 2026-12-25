/* Small illustrations for empty states. Procedural SVG, inked gothic storybook
   vignettes with warm cream/amber accents so they stay crisp on dark and light
   sheets alike. Colours come from css/fx.css.

   120 x 84 units. Each is a little scene that explains why it is empty. */
const WEB = '<path class="ea-line faint" d="M4 4h28M4 4l22 14M4 4l10 24M10 4q2 6-2 11M18 4q1 9-7 16M25 4q0 11-10 19"/>';
const SHADOW = (cx, cy, rx, ry = 4) => '<ellipse class="ea-shadow" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"/>';

const ART = {
  // The note board, with nothing pinned to it and a spider who is being blamed.
  notes: WEB + SHADOW(62, 74, 34) +
    '<g transform="rotate(-3.5 62 46)"><rect class="ea-paper" x="35" y="16" width="54" height="55" rx="3"/><rect class="ea-line ea-fill" x="35" y="16" width="54" height="55" rx="3"/>' +
    '<path class="ea-line faint" d="M39 20h46v47H39z"/><path class="ea-line dotted" d="M45 36h34M45 45h34M45 54h20"/><circle class="ea-pin" cx="62" cy="22" r="3.8"/></g>' +
    '<g class="ea-dangle"><path class="ea-line" d="M102 4v24"/><ellipse class="ea-ink-fill" cx="102" cy="33" rx="4.6" ry="3.8"/>' +
    '<path class="ea-line" d="M97.4 32l-5-3.4M97.4 34l-5.4 1.4M106.6 32l5-3.4M106.6 34l5.4 1.4M99 36l-3 4M105 36l3 4"/></g>',

  // An empty display case. The velvet has a dent in it. Somebody was here.
  cabinet: SHADOW(60, 74, 38) +
    '<path class="ea-warm-soft" d="M34 70V32a26 26 0 0 1 52 0v38z"/>' +
    '<path class="ea-line ea-fill" d="M31 70V32a29 29 0 0 1 58 0v38z"/><path class="ea-line" d="M24 70h72M31 62h58"/>' +
    '<path class="ea-line ea-acc" d="M43 62c4-7 30-7 34 0"/><path class="ea-line faint" d="M40 30a21 21 0 0 1 12-17M74 22l-3 6"/>' +
    '<g class="ea-tag"><path class="ea-line" d="M60 12v8"/><rect class="ea-paper" x="49" y="20" width="22" height="13" rx="1.8" transform="rotate(5 60 26)"/>' +
    '<path class="ea-line" d="M57 27.5c0-3 6-3 6 0 0 2-3 2-3 4.2"/><circle class="ea-dot" cx="60" cy="33.4" r=".1"/></g>' +
    '<g class="ea-bunny"><circle class="ea-line ea-fill" cx="83" cy="66" r="3.4"/><circle class="ea-line ea-fill" cx="87.5" cy="67.4" r="2.4"/><circle class="ea-line ea-fill" cx="79.6" cy="67.6" r="2.2"/></g>' +
    '<path class="ea-warm ea-twinkle" d="M101 14l1.6 4.2 4.2 1.6-4.2 1.6L101 25.6l-1.6-4.2-4.2-1.6 4.2-1.6z"/>',

  // A closed book, a ribbon and a moth that has come to read over its shoulder.
  stories: WEB + SHADOW(58, 74, 34) +
    '<path class="ea-paper" d="M30 66V26c0-3 2-5 5-5h46c3 0 5 2 5 5v40z"/><path class="ea-line ea-fill" d="M30 66V26c0-3 2-5 5-5h46c3 0 5 2 5 5v40z"/><path class="ea-line" d="M30 66c0 3 2 5 5 5h51"/>' +
    '<path class="ea-line" d="M38 21v50"/><path class="ea-line faint" d="M46 34h28M46 43h22M46 52h16"/>' +
    '<path class="ea-pin" d="M66 21v34l5-4.5 5 4.5V21z"/>' +
    '<g class="ea-moth"><path class="ea-paper" d="M92 24c-5-6-14-5-14 0 0 5 7 6 14 5-5 2-8 6-5 10 3 3 6-1 7-6 1 5 4 9 7 6 3-4 0-8-5-10 7 1 14 0 14-5 0-5-9-6-14 0z" transform="scale(.82) translate(16 3)"/></g>' +
    '<g class="ea-flame"><circle class="ea-warm-soft" cx="20" cy="39" r="9"/><path class="ea-warm" d="M20 33c2.4 3.4 3.4 4.6 3.4 6.8a3.4 3.4 0 0 1-6.8 0c0-2.2 1-3.4 3.4-6.8z"/></g><path class="ea-line" d="M20 43v11M16 54h8"/>',

  // A front door with a lit window, a mat and a knocker. Nobody has knocked.
  friends: SHADOW(60, 79, 34) +
    '<path class="ea-line ea-fill" d="M38 72V28a22 22 0 0 1 44 0v44z"/><path class="ea-line faint" d="M43 70V30a17 17 0 0 1 34 0v40"/><path class="ea-line" d="M28 72h64"/>' +
    '<circle class="ea-warm-soft" cx="60" cy="30" r="11"/><circle class="ea-line ea-acc" cx="60" cy="30" r="7.2"/><path class="ea-warm ea-win" d="M60 24.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z" opacity=".82"/>' +
    '<circle class="ea-line ea-knock" cx="60" cy="50" r="3.4"/><path class="ea-line" d="M60 46.6v-3.2"/>' +
    '<rect class="ea-paper" x="46" y="74" width="28" height="6" rx="2"/><path class="ea-line faint" d="M51 77h18"/>' +
    '<circle class="ea-warm" cx="76" cy="58" r="1.8"/>',

  // A chalkboard of scores nobody has written, and a lonely candle.
  board: SHADOW(58, 76, 38) +
    '<rect class="ea-paper" x="22" y="12" width="66" height="50" rx="3.2"/><rect class="ea-line ea-fill" x="22" y="12" width="66" height="50" rx="3.2"/><path class="ea-line" d="M26 62l-4 12M84 62l4 12"/>' +
    '<path class="ea-line faint" d="M26 16h58v42H26z"/><path class="ea-line dotted" d="M34 26h8M34 37h8M34 48h8M50 26h28M50 37h24M50 48h18"/>' +
    '<g class="ea-flame"><circle class="ea-warm-soft" cx="102" cy="40" r="9"/><path class="ea-warm" d="M102 35c2.2 3.2 3.2 4.2 3.2 6.2a3.2 3.2 0 0 1-6.4 0c0-2 1-3 3.2-6.2z"/></g><path class="ea-paper" d="M98 46h8v26h-8z"/>',

  // Two tin cans and a string that does not reach.
  offline: SHADOW(24, 66, 14) + SHADOW(96, 66, 14) +
    '<g class="ea-paper"><path d="M12 34h22v26a11 5 0 0 1-22 0z"/><ellipse cx="23" cy="34" rx="11" ry="5"/></g>' +
    '<g class="ea-paper"><path d="M86 34h22v26a11 5 0 0 1-22 0z"/><ellipse cx="97" cy="34" rx="11" ry="5"/></g>' +
    '<path class="ea-line ea-acc" d="M34 40c8 2 12 8 17 12"/><path class="ea-line ea-acc" d="M86 40c-7 3-11 6-15 12"/>' +
    '<path class="ea-line faint" d="M54 54l3 3M66 54l-3 3M57 51l3 3 3-3"/>' +
    '<path class="ea-warm ea-twinkle" d="M60 20l1.6 3.8 3.8 1.6-3.8 1.6L60 30.8l-1.6-3.8-3.8-1.6 3.8-1.6z"/>'
};

export const EMPTY_KINDS = Object.keys(ART);

export function emptyArt(kind) {
  const body = ART[kind] || ART.notes;
  return '<svg class="empty-art" viewBox="0 0 120 84" focusable="false" aria-hidden="true">' + body + '</svg>';
}
