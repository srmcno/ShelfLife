// SVG catalogue. The only information received from visiting shelves is an
// allowlisted item name. No SVG, styling or external URLs are imported.
import { paintedSet } from './stage-art.js';
import { BASELINE, BODIES, normalizeCreature, torsoScaleFor } from './creatures.js';
import { drawingFrame } from './drawing.js';
import { CANVAS_SIZE } from './stamps.js';

const hats = {
  southwester: `<path d="M-16 -2Q-16 -17 -2 -18Q12 -18 15 -3L20 4Q12 6 6 2L-20 2Z" fill="#efa42a"/>
    <path d="M-14 -6Q0 -3 14 -6L15 -2Q2 1 -15 -2Z" fill="#204258"/>
    <path d="M-2 -17Q-9 -12 -8 -6M4 -16Q8 -12 9 -6" fill="none" stroke="#a9561d" stroke-width=".9"/>
    <path d="M-20 2Q-12 -4 15 -2Q9 4 -2 4T-20 2Z" fill="#ffda69"/>
    <path d="M-11 -10Q-10 -13 -6 -14M-16 1L-9 0" fill="none" stroke="#fff8c6" stroke-linecap="round"/>
    <circle cx="7" cy="-4" r="3" fill="#fff2bd"/><path d="M7 -6L6 -4Q6 -2 8 -3Z" fill="#359891" stroke="none"/>`,
  aircap: `<path d="M-16 8Q-19 -17 0 -18Q18 -17 16 8L12 9 10 0H-10L-12 9Z" fill="#8d4234"/>
    <path d="M-4 -17L-6 -2H5L4 -17Z" fill="#d17b44"/><path d="M-15 -7H15V-3H-15Z" fill="#f7bb54"/>
    <path d="M-14 6Q0 -2 14 6" fill="none" stroke="#ffedbe" stroke-width="3"/>
    ${[-7,7].map(x=>`<g transform="translate(${x} -6)"><circle r="6.4" fill="#ffc76c"/><circle r="4.7" fill="#26727b"/><path d="M-3 1L1 -3M0 3L3 0" stroke="#9af1e6" stroke-width="1.2"/></g>`).join('')}`,

  stovepipe:
    '<ellipse cy="1" rx="16.8" ry="3.4" fill="#23162D"/>' +
    '<path d="M-16.2.6q16.2 3.1 32.4-.2" fill="none" stroke="#8C6B4B" stroke-width=".75"/>' +
    '<path d="M-10.2.5l-3.6-17.8q13.2-4.6 27-.4L10.5.5Q0 3.2-10.2.5Z" fill="#22172E"/>' +
    '<path d="M-9.6-15.8q11.4-3.3 22.8-.2" fill="none" stroke="#6E5B80" stroke-width=".85"/>' +
    '<path d="M-8.8-15.2l1.4 8.6m3.2-9.4l.6 4.4" stroke="#534163" stroke-width="1.15" fill="none"/>' +
    '<path d="M7.6-14.2l-1.5 7.4" stroke="#150D1E" stroke-width="1.1" fill="none"/>' +
    '<path d="M-11.2-5.6Q0-2.4 11.4-5.8l.7 5Q0 2.4-11.8-.6Z" fill="#7D2B44"/>' +
    '<path d="M-10.6-3.9l1.8.3m2.2.4l1.8.2m2.3.1l1.8 0m2.3-.2l1.8-.3" stroke="#E8C98A" stroke-width=".65" fill="none"/>' +
    '<path d="M2.6-4.5l3.2 3.5-3.2 3.5-3.2-3.5Z" fill="#D9AF5B"/>' +
    '<path d="M2.6-3.2l1.8 2.2-1.8 2.2-1.8-2.2Z" fill="#5B2437" stroke="none"/>' +
    '<circle cx="2.6" cy="-1" r=".9" fill="#F6DF9A" stroke="none"/>' +
    '<path d="M-6.2-11.8l2 1.2-1.4 2.2" fill="none" stroke="#FFE39C" stroke-width=".55" opacity=".6"/>',
  cap:
    '<path d="M-13.8-5.4q1.2-13.8 13.8-12.8 12.6-1 13.8 12.8Q0-1.8-13.8-5.4Z" fill="#1B4B53"/>' +
    '<path d="M-8.8-12.8q4-3.8 11.2-3.6" fill="none" stroke="#3E7C84" stroke-width="1.1"/>' +
    '<path d="M-10.5-10.8l1.6-2.1m17.8 2.1l-1.6-2.1" stroke="#0F2C33" stroke-width=".85" fill="none"/>' +
    '<circle cy="-18" r="2.3" fill="#CFA158"/>' +
    '<circle cx="-.7" cy="-18.6" r=".65" fill="#F5DF9F" stroke="none"/>' +
    '<path d="M-13.4-4.7l1.6-6.3q11.8 3.9 23.6 0l1.6 6.3Q0-1.1-13.4-4.7Z" fill="#E6D6B4"/>' +
    '<path d="M-11.4-9.2l1.2.4m2.1.6l1.3.3m14.8-.6l-1.3.3m-2.1.5l-1.2.2" stroke="#8C6B4B" stroke-width=".65" fill="none"/>' +
    '<path d="M-15.2-4.8q15.2 4.3 30.4 0l-.9 4.4Q0 3.2-14.3-.4Z" fill="#172F38"/>' +
    '<path d="M-13.8-1.5l1.6.4m24.6-.4l-1.6.4" stroke="#C9A25C" stroke-width=".7" fill="none"/>' +
    '<circle cx="-11.4" cy="-2.2" r="1" fill="#D5AE64" stroke="none"/>' +
    '<circle cx="11.4" cy="-2.2" r="1" fill="#D5AE64" stroke="none"/>' +
    '<path d="M0-10.9v7.7m-3.6-2.8q3.6 5.2 7.2 0M-2.2-8.9h4.4" stroke="#E0B866" stroke-width="1.25" fill="none"/>',
  toque:
    '<path d="M-11.4.2l-1.2-7.8q-9.8-6.4-3.3-12.5 3.9-3.5 8.3-1.1 7.6-9.5 15.2-.1 7.8-3.6 10 3.6 2.5 5.9-6.1 9.6l-1.1 8.1Q0 3.1-11.4.2Z" fill="#ECE0C4"/>' +
    '<path d="M-12.8-15.8q3.6-3.2 7.5-1.2m10.8-2.4q3.6 1.4 6.2 4.2" fill="none" stroke="#FFF4D2" stroke-width=".9"/>' +
    '<path stroke="#9E735E" stroke-width="1.15" fill="none" d="M-7.2-13.6l2 7.1m12.4-7.1l-2 7.1m-5.2-8.5v8.5m-10.6-3.8l3.1 4.2"/>' +
    '<path d="M-12.4-5.4Q0-2.5 12.4-5.4l-.6 6.1Q0 3.5-11.8.6Z" fill="#9E3A2F"/>' +
    '<path d="M-11.6-2.9l1.8.4m2.1.3l1.8.2m2.1.1l1.8 0m2.1-.1l1.8-.2m2.1-.3l1.6-.4" stroke="#E9C884" stroke-width=".65" fill="none"/>' +
    '<circle cx="7.4" cy="-2.2" r="1.2" fill="#D5AE64" stroke="none"/>' +
    '<path d="M6.8-2.2h1.2m-.6-.6v1.2" stroke="#4D241E" stroke-width=".55"/>',
  petals:
    '<path d="M-16.5-.8Q-4.5-19 11.5-.8l-3.6-1.4-2.1 1.6-4.2-1.8-5.1 1.9-3.8-1.6Z" fill="#2A5442"/>' +
    '<path d="M3.2-4.6q4.8-18.2 14.5-9.8l-2.6 2.8 1.2 2.4q-4 4.1-13.1 4.6Z" fill="#5D8247"/>' +
    '<path d="M-11.2-8.4q4.4-4.2 10.6-2.4m5.2 2.2l6.2-5.4" fill="none" stroke="#9FC276" stroke-width=".7"/>' +
    '<path d="M-3.5-11.6C-1.4-23.8 12.4-17.8 5.4-8.8 16.5-7.6 12.4 2.4 2-1.6 0 8.1-9.8 4.4-7.9-2.8-19.8 1.3-21.8-10.7-11.9-9.7-17.8-19-5.6-19.8-3.5-11.6Z" fill="#AD4E56"/>' +
    '<path d="M-10.5-13.2q3.2 2.2 4.6 4.8m8.4-5.4q-2.8 2.2-3.4 5m-9.2 4.2q3.2-.6 5-2.1" fill="none" stroke="#611E2B" stroke-width=".85"/>' +
    '<path d="M-2.2-16.2q4.8-1.6 6.4 3.4" fill="none" stroke="#E89CA2" stroke-width=".75" opacity=".75"/>' +
    '<circle cx="-3.5" cy="-7.6" r="4.2" fill="#D5A64D"/>' +
    '<circle cx="-4.7" cy="-8.7" r="1" fill="#FCE7AC" stroke="none"/>' +
    '<circle cx="-2.4" cy="-6.8" r=".75" fill="#4D241E" stroke="none"/>' +
    '<circle cx="-4.4" cy="-6.6" r=".7" fill="#4D241E" stroke="none"/>' +
    '<path d="M-4.3-6.7l1.8-.1" stroke="#4D241E" stroke-width=".55"/>',
  coronet:
    '<path d="M-13.8.5l-2.8-16.1 8.5 7 7.8-12.5L7.8-8.6l8.5-7L13.8.5Q0 3.5-13.8.5Z" fill="#C48C34"/>' +
    '<path d="M-14.2-12.8l2.2 8.2m24-8.2l-2.2 8.2M-4.2-13.5L-1.8-6m6-7.5L1.8-6" stroke="#7A4F17" stroke-width=".8" fill="none"/>' +
    '<path d="M-13.4-4.1Q0-1.1 13.4-4.1l.6 4.9Q0 3.7-14 .8Z" fill="#E3C374"/>' +
    '<path d="M-11.2-1.8l1.6.3m21.2-.3l-1.6.3" stroke="#6E491B" stroke-width=".7" fill="none"/>' +
    '<circle cx="-9.2" cy="-1.6" r=".95" fill="#6D2036" stroke="none"/>' +
    '<circle cx="9.2" cy="-1.6" r=".95" fill="#6D2036" stroke="none"/>' +
    '<path d="M0-11.8l4.1 5.1L0-1.6l-4.1-5.1Z" fill="#8D2542"/>' +
    '<path d="M-1.8-9.2l2.2 3.1.9-1.4" fill="none" stroke="#F4A8BC" stroke-width=".6" opacity=".75"/>' +
    '<circle cx="-12.8" cy="-15.1" r="1.8" fill="#EFE0B7"/>' +
    '<circle cx="12.8" cy="-15.1" r="1.8" fill="#EFE0B7"/>' +
    '<circle cx="0" cy="-20.6" r="2" fill="#FFF0C4"/>' +
    '<path d="M-10.8-9.8l1.1 3.8m20.5 0l1.1-3.8" stroke="#FFE9A8" stroke-width=".95" fill="none"/>',
  beakmask:
    '<path d="M-13.8-2.2q-1.2-14.5 13.8-16.8Q15-16.7 13.8-2.2L15.8.6Q0 3.6-15.8.6Z" fill="#231B20"/>' +
    '<path d="M-12.2-11.8q5.8-5.2 12.2-5.4 6.4.2 12.2 5.4" fill="none" stroke="#5B4649" stroke-width=".95"/>' +
    '<path d="M0-18.8v14.8" stroke="#6E585B" stroke-width="1" stroke-dasharray="1.6 1.5" fill="none"/>' +
    '<path d="M-14.4-.2l1.8.3m25.2-.3l-1.8.3" stroke="#9C7A52" stroke-width=".75" fill="none"/>' +
    '<circle cx="-5.6" cy="-6.2" r="4.1" fill="#3D2B24" stroke="#B68B46" stroke-width="1.35"/>' +
    '<circle cx="5.6" cy="-6.2" r="4.1" fill="#3D2B24" stroke="#B68B46" stroke-width="1.35"/>' +
    '<circle cx="-5.6" cy="-6.2" r="2.6" fill="#5D8768" stroke="none"/>' +
    '<circle cx="5.6" cy="-6.2" r="2.6" fill="#5D8768" stroke="none"/>' +
    '<circle cx="-6.6" cy="-7.2" r=".9" fill="#D5FFBC" stroke="none"/>' +
    '<circle cx="4.6" cy="-7.2" r=".9" fill="#D5FFBC" stroke="none"/>' +
    '<path d="M-1.8-5.8L0-8.6l1.8 2.8q1.2 4.6 4.4 7.8Q1.2 3.2-1.8-.4Z" fill="#463532"/>' +
    '<path d="M-.4-6.4l1.2 4.4m-2.4-.5l.8-.2m2.2-.3l.8-.3" stroke="#8C715D" stroke-width=".6" fill="none"/>' +
    '<path d="M-10.4-14.4l2.4-.8" stroke="#FFE39C" stroke-width=".55" fill="none" opacity=".65"/>',
  hoodwrap:
    '<path d="M-12.5.4q-2.8-9.2 1.8-15.6Q0-20.4 10.6-15.2q4.6 6.4 1.9 15.6Q0 3.2-12.5.4Z" fill="#BFA988"/>' +
    '<path d="M-13.2-4.8Q-.5-1.2 13.4-6.6m-25.8-3.8Q1.8-6.6 12.6-12.2m-21.2-2.6Q2.8-11 10.2-15.8" fill="none" stroke="#6E5740" stroke-width="1.15"/>' +
    '<path d="M-11.8-7.4q11 3.4 23.6-1.8" fill="none" stroke="#EDE0C2" stroke-width="1" opacity=".65"/>' +
    '<path d="M-6.4-13.2l1.2 2.4m-3.6-1.2l1.8 1.8m11.2-4.6l.8 2.5m2.4-1.2l.4 2.2m-7.2 6.8l.4 2.4m2.2-2.6l.4 2.4" stroke="#36241B" stroke-width=".85" fill="none"/>' +
    '<path d="M11.8-2.8l4.8 4.2-2.6 1.4-3.4-3.6" fill="#A68E6C"/>' +
    '<path d="M15.4 1.8l1.6 1.4m-2.4-.4l1.1 1.6" stroke="#6E5740" stroke-width=".7" fill="none"/>' +
    '<path d="M-9.8-5.4l5.4-2.2" stroke="#D5AE64" stroke-width="1.45" fill="none"/>' +
    '<circle cx="-9.8" cy="-5.4" r="1.25" fill="#E3C374" stroke="#36241B" stroke-width=".7"/>' +
    '<path d="M-8.8-11.8q2.2-1.8 4.2-.8" fill="none" stroke="#8C6E4E" stroke-width=".9" opacity=".55"/>',
  veilhat:
    '<path d="M-16.8-.4q16.8 3.6 33.6 0l-1.4-2.6q-15.4 3.4-30.8 0Z" fill="#1A1220"/>' +
    '<path d="M-11.2-2.2l1.4-11.8q9.8-3.8 19.6 0l1.4 11.8Q0 1.4-11.2-2.2Z" fill="#24192C"/>' +
    '<path d="M-9.8-12.4q9.8-2.6 19.6 0" fill="none" stroke="#5A456B" stroke-width=".8"/>' +
    '<path d="M-10.8-5.8Q0-2.6 10.8-5.8l.4 3.8Q0 1.2-11.2-2Z" fill="#3E1A2C"/>' +
    '<path d="M-10.2-3.9l1.4.2m2.2.3l1.4.2m2.2.1l1.4 0m2.2-.1l1.4-.2m2.2-.3l1.4-.2" stroke="#8C526B" stroke-width=".6" fill="none"/>' +
    '<path d="M-15.4-.2l2.4 3.4 2.4-2.2 2.6 3.2 2.6-2.4 2.6 3 2.8-2.6 2.8 3 2.6-2.4 2.6 3.2 2.6-2.2 2.4 3.4 2.4-3.4" fill="none" stroke="#1A1220" stroke-width=".95"/>' +
    '<path d="M-14 .8l1.2 1.1m4.6-.5l1.2 1.1m4.4-.7l1.2 1m4.6-.6l1.2 1m4.4-.7l1.2 1.1m4.4-.5l1.1 1" stroke="#6E5B80" stroke-width=".55" fill="none"/>' +
    '<path d="M-9.6-9.8c-2-5.4 3.4-7.6 5.6-3.2 4.4-2.4 6.2 3.2 2 5.2-1.8 3.6-7.8 2.4-7.6-2Z" fill="#8C1D35"/>' +
    '<path d="M-6.4-9.2q1.8-1.4 3.2.2m-2.6 1.6q1.4.8 2.6-.2" fill="none" stroke="#420B17" stroke-width=".75"/>' +
    '<circle cx="-5" cy="-8.4" r="1.2" fill="#E3B868" stroke="none"/>' +
    '<path d="M4.2-11.8l4.4-1.2" stroke="#FFE39C" stroke-width=".55" fill="none" opacity=".55"/>',
  deerstalker:
    '<path d="M-16.5-1.2Q-9-6 0-2.6Q9-6 16.5-1.2Q10 2.6 0 1.4Q-10 2.6-16.5-1.2Z" fill="#5E4632"/>' +
    '<path d="M-12.6-2.2q1.8-13.2 12.6-13.8q10.8.6 12.6 13.8Q0 1.2-12.6-2.2Z" fill="#856343"/>' +
    '<path d="M-9.2-8.2l18.4-1.2M-10.8-4.4l21.6-1.4M-4-15.6l1.4 15.2M4-15.4l-1.4 15" stroke="#4A3221" stroke-width=".85" fill="none" opacity=".7"/>' +
    '<path d="M-11.4-2.4l-4.2-7.6q1.6-3.2 4.6-1.4l2.8 7.8Z" fill="#705136"/>' +
    '<path d="M11.4-2.4l4.2-7.6q-1.6-3.2-4.6-1.4l-2.8 7.8Z" fill="#705136"/>' +
    '<path d="M-4.6-15.8L0-18.8l4.6 3" fill="none" stroke="#362214" stroke-width="1.4"/>' +
    '<circle cx="0" cy="-16.4" r="1.7" fill="#D5AE64"/>' +
    '<path d="M-7.2-11.6q3.8-3 8.8-2.6" fill="none" stroke="#E5C89B" stroke-width=".7" opacity=".55"/>',
  nightcap:
    '<path d="M-12.8-1.6q.8-11 9.6-15.2q9.6-4.2 17.8 3.2q4.8 4.4 5.8 11.4l-5.6-2q-.6-4.8-5.4-6.4q-4.6 2-5.4 8.6Q0 2.4-12.8-1.6Z" fill="#3B4D75"/>' +
    '<path d="M-11.2-5.4q9-2.8 18.8 1.4M-7.8-11.2q10.8-2.4 17.6 5.2M-1.8-15.4q9.2-.4 14.4 6.2" stroke="#DCE5F2" stroke-width="1.4" fill="none" opacity=".82"/>' +
    '<path d="M-13.4-2.8Q0 .8 13.4-2.8l-.6 4.4Q0 4.6-12.8 1.4Z" fill="#EFE4CC"/>' +
    '<path d="M-11.2-.2l1.6.3m3.2.4l1.6.2m3.2.1l1.6 0m3.2-.1l1.6-.2m3.2-.4l1.6-.3" stroke="#9C846E" stroke-width=".65" fill="none"/>' +
    '<circle cx="18.6" cy="-1.2" r="3.4" fill="#FFF4D8"/>' +
    '<circle cx="17.6" cy="-2.2" r="1.1" fill="#FFFFFF" stroke="none" opacity=".7"/>',
  pillbox:
    '<g transform="rotate(-8)">' +
    '<ellipse cy="-1.2" rx="12.2" ry="3.4" fill="#5E1624"/>' +
    '<path d="M-12.2-1.2l.8-8.8q11.4-2.6 22.8 0l.8 8.8Q0 2.2-12.2-1.2Z" fill="#9E2236"/>' +
    '<ellipse cy="-10" rx="11.4" ry="2.8" fill="#B52D43"/>' +
    '<path d="M-11.8-4.4Q0-1.4 11.8-4.4l.2 2.4Q0 1-12-2Z" fill="#E3B95F"/>' +
    '<path d="M-10.2-10l20.4 0M-5.2-10l5.2 2.4 5.2-2.4" fill="none" stroke="#F4D78C" stroke-width=".75"/>' +
    '<path d="M12.2-6.2q4.8 1.2 4.6 6.4" fill="none" stroke="#E3B95F" stroke-width="1.3"/>' +
    '<circle cx="16.8" cy="1.2" r="1.6" fill="#F4D78C"/>' +
    '<circle cx="0" cy="-3" r="1.3" fill="#FFF0C4" stroke="#5E1624" stroke-width=".6"/>' +
    '</g>',
  sunhat:
    '<ellipse cy="0" rx="20.4" ry="4.4" fill="#C9A263"/>' +
    '<ellipse cy="-.8" rx="18.2" ry="3.1" fill="#DFBE7D"/>' +
    '<path d="M-17.2.4q17.2 3.8 34.4 0" fill="none" stroke="#855E2E" stroke-width=".85" stroke-dasharray="2.2 1.6"/>' +
    '<path d="M-10.4-.8q.8-12 10.4-12.4q9.6.4 10.4 12.4Q0 2-10.4-.8Z" fill="#D9B472"/>' +
    '<path d="M-8.8-5.6Q0-3.2 8.8-5.6M-7.2-9.2Q0-7.2 7.2-9.2" fill="none" stroke="#9C743B" stroke-width=".8" stroke-dasharray="1.8 1.4"/>' +
    '<path d="M-10.6-3.6Q0-.6 10.6-3.6l.4 3.2Q0 2.4-11-.4Z" fill="#3E5E44"/>' +
    '<path d="M6.4-2.8q4.6-4.4 9.2-8.2m-6.4 5.8q1.2-3.8 3.6-5.2" fill="none" stroke="#6E4E8C" stroke-width="1.4"/>' +
    '<circle cx="15.2" cy="-10.6" r="1.4" fill="#A982CC" stroke="none"/>' +
    '<circle cx="12.6" cy="-8.6" r="1.3" fill="#BFA0DB" stroke="none"/>' +
    '<circle cx="10.2" cy="-6.8" r="1.2" fill="#9A70C0" stroke="none"/>',
  witchhat:
    '<ellipse cy=".6" rx="19.8" ry="4.1" fill="#21162B"/>' +
    '<path d="M-18.4.2Q0 4.2 18.4.2" fill="none" stroke="#5A426E" stroke-width=".8"/>' +
    '<path d="M-11.2.2L-4.2-15.4Q-1.4-22 8.6-20.4Q2.6-15.2 4.6-10.6L11.2.2Q0 3.2-11.2.2Z" fill="#2B1C3A"/>' +
    '<path d="M-9.6-4.2Q0-1 9.6-4.2l1.2 4Q0 3-10.8-.2Z" fill="#6E2E68"/>' +
    '<rect x="-3.4" y="-4" width="6.8" height="4.8" rx=".9" fill="#E3B85D" stroke="#21162B" stroke-width=".85"/>' +
    '<rect x="-1.4" y="-2.7" width="2.8" height="2.2" fill="#2B1C3A" stroke="none"/>' +
    '<path d="M-5.4-11.8l1.2 2.4 2.4.6-2 1.8.4 2.4-2-1.2-2 1.2.4-2.4-2-1.8 2.4-.6Z" fill="#F4D27A" stroke="none" opacity=".9"/>' +
    '<path d="M-6.4-13.2q4.8-5.4 12.2-6" fill="none" stroke="#8565A0" stroke-width=".75" opacity=".7"/>',
  mortarboard:
    '<path d="M-10.2.2l.8-8.2q9.4-2.8 18.8 0l.8 8.2Q0 3-10.2.2Z" fill="#261F33"/>' +
    '<path d="M0-17.8L20-10.2L0-3.2L-20-10.2Z" fill="#1E1729"/>' +
    '<path d="M0-16.4L16.8-10.2L0-4.6L-16.8-10.2Z" fill="none" stroke="#C99E4E" stroke-width=".7" opacity=".65"/>' +
    '<circle cy="-10.2" r="1.5" fill="#E3B85D"/>' +
    '<path d="M0-10.2l14.2 3.2l.8 9.2" fill="none" stroke="#E3B85D" stroke-width="1.35"/>' +
    '<path d="M13.6 2.2l2.8 0l.8 4.4l-4.4 0Z" fill="#CFA14D"/>' +
    '<circle cx="-5.6" cy="-1.2" r="3.2" fill="none" stroke="#E3B85D" stroke-width="1"/>' +
    '<circle cx="5.6" cy="-1.2" r="3.2" fill="none" stroke="#E3B85D" stroke-width="1"/>' +
    '<path d="M-2.4-1.2h4.8" stroke="#E3B85D" stroke-width=".9"/>',
  masque:
    '<path d="M-15.6-.4Q-13-14.4 0-12.8Q13-14.4 15.6-.4Q0 3.2-15.6-.4Z" fill="#1E1626"/>' +
    '<path d="M-14.4-2.2Q0-15.8 14.4-2.2" fill="none" stroke="#D5AE64" stroke-width="1.2"/>' +
    '<path d="M-11.2-9.6q-5.8-8.2-2.2-11.4q4.8 1.2 4.2 10.6Z" fill="#F2E9DC"/>' +
    '<path d="M-13.2-19.2q2.4 2.8 3.2 8.2" fill="none" stroke="#B8A99A" stroke-width=".7"/>' +
    '<path d="M1.2-9.6C5-11.2 9.4-9.8 10.6-5.2c1 4-1.8 6.8-6.4 6.2c-3.8-.6-4.8-5.4-3-10.6Z" fill="#F5EEE2"/>' +
    '<ellipse cx="5.6" cy="-4.8" rx="2.4" ry="1.3" fill="#201529" stroke="none"/>' +
    '<path d="M1.8-7.4q4.4-2 7.8.4" fill="none" stroke="#C99D4E" stroke-width=".75"/>' +
    '<circle cx="-7.6" cy="-6.2" r="1.4" fill="#9E2236" stroke="#E3B85D" stroke-width=".65"/>',
  peruke:
    '<path d="M-10.8-13.4Q0-19.2 10.8-13.4Q14.2-9.6 15-3.4Q16.2 1.8 13.6 3.6Q10.8 4.4 9.8.8Q8-6.8 0-8.6Q-8-6.8-9.8.8Q-10.8 4.4-13.6 3.6Q-16.2 1.8-15-3.4Q-14.2-9.6-10.8-13.4Z" fill="#EBE3D5"/>' +
    '<path d="M-13.6-8.4q3.4 1.6 3.6 4.8m-4.2-1.4q3.6 1.6 3.6 4.8M13.6-8.4q-3.4 1.6-3.6 4.8m4.2-1.4q-3.6 1.6-3.6 4.8" fill="none" stroke="#B5A695" stroke-width="1"/>' +
    '<path d="M-8.8-14.6q4.4-2.2 8.8 0q4.4-2.2 8.8 0M-7.2-11.2q3.6-1.8 7.2 0q3.6-1.8 7.2 0" fill="none" stroke="#C4B6A4" stroke-width=".95"/>' +
    '<path d="M-10.2-12.8q4.6-2.4 10.2-2.2" fill="none" stroke="#FFFFFF" stroke-width=".9" opacity=".65"/>' +
    '<path d="M-3.6-9.8l3.6 2.2 3.6-2.2-1 3.6L0-7.2l-2.6 1Z" fill="#231B26"/>',
};
const coats = {
  slicker: `<path d="M-25 0L0 5 25 0 24 23Q0 27 -24 23Z" fill="#ee9a26"/>
    <path d="M-24 0L-14 -2 0 6 14 -2 24 0 14 10 0 6 -14 10Z" fill="#ffda69"/>
    <path d="M-2 6V24M-23 21Q0 24 23 21M-20 12L-9 14M20 12L9 14" fill="none" stroke="#713329"/>
    <path d="M-20 14L-10 16M10 16L20 14" stroke="#fff4c5" stroke-width="2"/>
    <g fill="#175460" stroke-width=".7"><circle cy="11" r="1.4"/><circle cy="16" r="1.4"/><circle cy="21" r="1.4"/></g>`,
  flightjacket: `<path d="M-25 1Q0 6 25 1L22 23Q0 27 -22 23Z" fill="#70322c"/>
    <path d="M-25 0L-14 -3 0 5 14 -3 25 0 15 10 0 6 -15 10Z" fill="#ffe4ae"/>
    <path d="M0 6V24M-24 20Q0 25 24 20" stroke="#f6b763" stroke-width="2" fill="none"/>
    <path d="M-20 12L-8 14 -10 20 -18 18ZM8 13H19L13 18Z" fill="#c26a40"/>
    <path d="M-17 14L-11 15M9 14H17" stroke="#ffd093"/>`,

  tails:
    '<path d="M-25 0Q0 4 25 0L24 23l-4.5-1.2-3 2.4-4.2-1.5-3.3 3.3-9-6-9 6-3.3-3.3-4.2 1.5-3-2.4L-24 23Z" fill="#261830"/>' +
    '<path d="M-21 1.5l1.8 18.8m40.2-18.8l-1.8 18.8" stroke="#533D61" stroke-width=".85" fill="none"/>' +
    '<path d="M-10.8 0L0 15.8 10.8 0Q0 4-10.8 0Z" fill="#E8D1AD"/>' +
    '<path d="M-5.2 2.4L0 11.4 5.2 2.4" fill="none" stroke="#B69974" stroke-width=".8"/>' +
    '<path d="M-19.2.8l8.6-.4L0 16.4l-13.8-5.7 2.8-2.6Zm38.4 0l-8.6-.4L0 16.4l13.8-5.7-2.8-2.6Z" fill="#7D2B44"/>' +
    '<path d="M-16.4 1.8l1.6 1.2m2.2 1.6l1.5 1.1m27.5-3.9l-1.6 1.2m-2.2 1.6l-1.5 1.1" stroke="#E5BE68" stroke-width=".6" fill="none"/>' +
    '<path d="M-23.5 2l1.8.8m45.2-.8l-1.8.8" stroke="#FFE39C" stroke-width=".55" fill="none" opacity=".55"/>' +
    '<circle cx="0" cy="18.2" r="1.45" fill="#E5BE68" stroke="none"/>' +
    '<circle cx="0" cy="22.4" r="1.45" fill="#E5BE68" stroke="none"/>' +
    '<circle cx="-7.5" cy="19.6" r="1.05" fill="#C99D4E" stroke="none"/>' +
    '<circle cx="7.5" cy="19.6" r="1.05" fill="#C99D4E" stroke="none"/>',
  sailor:
    '<path d="M-25 0Q0 3.2 25 0L24.2 21.8l-4.2 1.8-4.5-1.5-5.5 2.4-5-1.6-5 1.6-5-1.6-5.5 2.4-4.5-1.5-4.2-1.8Z" fill="#174250"/>' +
    '<path d="M-22 1L0 14.4 22 1Q0 4.6-22 1Z" fill="#1E5869"/>' +
    '<path d="M-20.5 3.4L0 15.8 20.5 3.4M-21.5 9.2L-7 17.6M21.5 9.2L7 17.6" stroke="#E8DAC0" stroke-width="2" fill="none"/>' +
    '<path d="M-19.6 5.2l1.5.9m37.7-.9l-1.5.9M-19.5 19.6l1.4.4m37.6-.4l-1.4.4" stroke="#8C6B4B" stroke-width=".65" fill="none"/>' +
    '<path d="M-2.6 13.6h5.2l1.9 7.8L0 18.8l-4.5 2.6Z" fill="#9E3545"/>' +
    '<path d="M-1.2 15.2l1.2 1.8 1.2-1.8" fill="none" stroke="#531A23" stroke-width=".75"/>' +
    '<circle cx="-11.5" cy="20.4" r="1.1" fill="#D5AE64" stroke="none"/>' +
    '<circle cx="11.5" cy="20.4" r="1.1" fill="#D5AE64" stroke="none"/>',
  apron:
    '<path d="M-26 4.8Q0 8 26 4.8v6.2l-3.8-.6-3.2 1.4-3.8-.8Q0 14-26 11Z" fill="#9E3A2F"/>' +
    '<path d="M-13 0q13 4.2 26 0l8.2 22.2-4.6-.8-3.8 2-4.8-1-3.8 1.8L0 22.8l-4.2 1.4-3.8-1.8-4.8 1-3.8-2-4.6.8Z" fill="#EAE0BF"/>' +
    '<path d="M-10.5 3.6l1.6 16.4m21-16.4l-1.6 16.4" stroke="#B69974" stroke-width=".8" fill="none"/>' +
    '<path d="M-8.8 11.4H8.8Q6.2 22.2 0 22.2T-8.8 11.4Z" fill="#BA7854"/>' +
    '<path d="M-7.2 13.1h1.5m2.2 0h1.5m2.2 0h1.5m2.2 0h1.5m2.2 0h1.2" stroke="#4D241E" stroke-width=".65" fill="none"/>' +
    '<path d="M-17 17.6h4.2l.4 3.4h-4.8Z" fill="#C9B48B" stroke="#6E4E37" stroke-width=".7"/>' +
    '<path d="M-16.4 18.6l3.2 1.8" stroke="#6E4E37" stroke-width=".55" fill="none"/>' +
    '<circle cx="-11.6" cy="2.6" r="1.15" fill="#D5AE64" stroke="none"/>' +
    '<circle cx="11.6" cy="2.6" r="1.15" fill="#D5AE64" stroke="none"/>' +
    '<path d="M-6 14.4H6" stroke="#7A3C2E" stroke-width="1" fill="none"/>',
  leaves:
    '<path d="M0 3Q-17-6-26.5 8l11.2 3-6.2 9.2q11.2 4.2 21.5-4 10.3 8.2 21.5 4L15.3 11l11.2-3Q17-3 0 3Z" fill="#254A38"/>' +
    '<path d="M0 5q-15-6-22.2 7.2 7 3 12 0l-4 6.2q8 3 14.2-4 6.2 7 14.2 4l-4-6.2q5 3 12 0Q15-1 0 5Z" fill="#3F6E51"/>' +
    '<path d="M-18.5 10q18.5-9 37 0M0 5v10.5M-12 12.2l-3.2 4.4M12 12.2l3.2 4.4" fill="none" stroke="#8CB366" stroke-width="1.15"/>' +
    '<path d="M-2.2 3.8l2.2 2.4 2.2-2.4" fill="none" stroke="#182F24" stroke-width=".85"/>' +
    '<circle cx="0" cy="6.2" r="1.8" fill="#C49A4E" stroke="#241421" stroke-width=".75"/>' +
    '<path d="M-6.4 6.2l1.2 1.2m10.4 0l1.2-1.2" stroke="#D8EDB0" stroke-width=".6" fill="none" opacity=".7"/>',
  ermine:
    '<path d="M-25 1q25 4 50 0l2.2 22.2-4.6-1-4.8 2.2-5.4-1.4-5.2 2.4-7.2-1.8-7.2 1.8-5.2-2.4-5.4 1.4-4.8-2.2-4.6 1Z" fill="#521C4D"/>' +
    '<path d="M-19 10.5q4.2 9.5 6.8 11.5M19 10.5q-4.2 9.5-6.8 11.5" fill="none" stroke="#310E2E" stroke-width="1.1"/>' +
    '<path d="M-25 0C-30.2 6.6-18 10.6-12 8.2Q-6 14.4 0 9.6Q6 14.4 12 8.2C18 10.6 30.2 6.6 25 0Q0 6.6-25 0Z" fill="#E8DABE"/>' +
    '<path d="M-22 2.4l1.5.7m42.5-.7l-1.5.7" stroke="#FFE39C" stroke-width=".6" fill="none" opacity=".6"/>' +
    '<path d="M-16.2 4.4l1.7 2.2m5.5-.4l1.7 2.2m22.6-4l-1.7 2.2m-5.5-.4l-1.7 2.2M0 3.2v2.6" stroke="#241421" stroke-width="1.35"/>' +
    '<circle cx="-11.5" cy="1.9" r=".95" fill="#D5AE64" stroke="none"/>' +
    '<circle cx="11.5" cy="1.9" r=".95" fill="#D5AE64" stroke="none"/>' +
    '<path d="M-22.5 19.8l1.6.4m42.8-.4l-1.6.4m-24 1.8l1.6.2m6 0l1.6-.2" stroke="#D5AE64" stroke-width=".85" fill="none"/>',
  greatcoat:
    '<path d="M-25.5.4Q0 4 25.5.4L26.8 22.8l-4.2-1.4-3.8 2.4-4.8-1.4-4.2 2.2-4.8-1.2-5 1.8-5-1.8-4.8 1.2-4.2-2.2-4.8 1.4-3.8-2.4-4.2 1.4Z" fill="#2A2B26"/>' +
    '<path d="M-13.5 0L-6.5 9.2 0 11.4 6.5 9.2 13.5 0Q0 3.8-13.5 0Z" fill="#3B3A33"/>' +
    '<path d="M-14.5 1.2l7.8 8.4L0 11.8l6.7-2.2 7.8-8.4" fill="none" stroke="#181613" stroke-width="1.15"/>' +
    '<path d="M-18.8 1.2L15.2 15.6" stroke="#53392A" stroke-width="3" fill="none"/>' +
    '<path d="M-24.2 13.4Q0 16.4 24.2 13.4" fill="none" stroke="#4D3426" stroke-width="3.2"/>' +
    '<rect x="-3.4" y="12" width="6.8" height="4.8" rx=".8" fill="#B98E45" stroke="#241421" stroke-width=".9"/>' +
    '<path d="M0 12.8v3.2" stroke="#241421" stroke-width=".8"/>' +
    '<path d="M-17.8 16.6h6.4l-.4 4.2h-5.6Zm29.2 0h6.4l-.4 4.2h-5.6Z" fill="#20211C" stroke="#181613" stroke-width=".85"/>' +
    '<path d="M-16.8 17.5h1.5m2.2 0h1.4m24.2 0h1.4m2.2 0h1.4" stroke="#9E825B" stroke-width=".6" fill="none"/>' +
    '<circle cx="-3.6" cy="18.8" r="1.2" fill="#CFA158" stroke="none"/>' +
    '<circle cx="3.6" cy="18.8" r="1.2" fill="#CFA158" stroke="none"/>' +
    '<circle cx="-3.6" cy="22.1" r="1.1" fill="#CFA158" stroke="none"/>' +
    '<circle cx="3.6" cy="22.1" r="1.1" fill="#CFA158" stroke="none"/>' +
    '<path d="M-23 1.8l4.2.9m41.8-.9l-4.2.9" stroke="#FFE39C" stroke-width=".55" fill="none" opacity=".5"/>',
  straitwrap:
    '<path d="M-25 0Q0 3.6 25 0L24.5 22.6l-3.8-1-4.2 2-4.8-1.2-5 1.8-6.7-1.6-6.7 1.6-5-1.8-4.8 1.2-4.2-2-3.8 1Z" fill="#C9B996"/>' +
    '<path d="M-20.5 2.4l2.2 18.2m38.8-18.2l-2.2 18.2M0 2.6v19.8" stroke="#7A664C" stroke-width=".95" stroke-dasharray="1.8 1.6" fill="none"/>' +
    '<path d="M-25.2 4.8L25.2 17.8M25.2 4.8L-25.2 17.8" stroke="#4D3327" stroke-width="4.2" fill="none"/>' +
    '<path d="M-25.2 4.8L25.2 17.8M25.2 4.8L-25.2 17.8" stroke="#6E4A36" stroke-width="2.1" fill="none"/>' +
    '<path d="M-24 11.4Q0 14.2 24 11.4" stroke="#4D3327" stroke-width="3" fill="none"/>' +
    '<rect x="-4.4" y="8.6" width="8.8" height="5.6" rx="1" fill="#C49A4E" stroke="#241421" stroke-width=".95"/>' +
    '<rect x="-2.1" y="10" width="4.2" height="2.8" fill="#4D3327" stroke="none"/>' +
    '<circle cx="-13.6" cy="7.8" r="1.2" fill="#D5AE64" stroke="#241421" stroke-width=".6"/>' +
    '<circle cx="13.6" cy="7.8" r="1.2" fill="#D5AE64" stroke="#241421" stroke-width=".6"/>' +
    '<circle cx="-13.6" cy="14.9" r="1.2" fill="#D5AE64" stroke="#241421" stroke-width=".6"/>' +
    '<circle cx="13.6" cy="14.9" r="1.2" fill="#D5AE64" stroke="#241421" stroke-width=".6"/>' +
    '<path d="M-23 1.4q10 2.6 22 2.4" fill="none" stroke="#F0E4C4" stroke-width=".6" opacity=".6"/>',
  mourning:
    '<path d="M-25.5.4Q0 4 25.5.4L27.5 18.8l-3.6 2.8-3.8-2.4-3.8 3.2-4-2.8-4.2 3.4-4-2.8-4.1 3.4-4.1-3.4-4 2.8-4.2-3.4-4 2.8-3.8-3.2-3.8 2.4-3.6-2.8Z" fill="#1C1422"/>' +
    '<path d="M-24 2Q0 5.4 24 2l1.8 11.2-3.8 2.2-3.8-2.2-3.8 2.4-4-2.2-4 2.4-4-2.2-2.4 2-2.4-2-4 2.2-4-2.4-4 2.2-3.8-2.4-3.8 2.2-3.8-2.2Z" fill="#2A1E33"/>' +
    '<path d="M-16 3.2L-19 13m8-8.8l-1.5 9.6m25-9.6l1.5 9.6m4.5-10.6L19 13" stroke="#130C17" stroke-width=".95" fill="none"/>' +
    '<path d="M-12.4.2q3.2 2.8 6.2 1.2q3 2.6 6.2.8q3.2 1.8 6.2-.8q3 1.6 6.2-1.2" fill="none" stroke="#7A628C" stroke-width="1"/>' +
    '<path d="M-20.5 10.6l1.6.4m4.2-.4l1.6.4m4.4-.2l1.6.4m4.2-.1h1.6m4.2-.3l1.6.1m4.4-.4l1.6.3m4.2-.4l1.6.4" stroke="#8C739E" stroke-width=".75" fill="none"/>' +
    '<path d="M-14.5 1.8l1.6.4m25.8-.4l-1.6.4" stroke="#FFE39C" stroke-width=".55" fill="none" opacity=".55"/>' +
    '<circle cx="0" cy="4.4" r="1.45" fill="#9E314D" stroke="#D5AE64" stroke-width=".75"/>',
  inverness:
    '<path d="M-25 0Q0 3.6 25 0l1.4 22.8-5.2-1-4.8 2-5.4-1.2-5.6 2-5.4-1.6-5.4 1.6-5.6-2-5.4 1.2-4.8-2-5.2 1Z" fill="#6E4F34"/>' +
    '<path d="M-25.6.4Q0 4 25.6.4l2.2 10.6Q14 14.4 0 11.2Q-14 14.4-27.8 11Z" fill="#8C6643"/>' +
    '<path d="M-18.8 1.6l-2 9.4M-9 2.6l-.8 9.2M9 2.6l.8 9.2M18.8 1.6l2 9.4M-24 6.6Q0 9.6 24 6.6" fill="none" stroke="#4D3421" stroke-width=".9" opacity=".68"/>' +
    '<path d="M-8.8 0L0 11.4 8.8 0Q0 3.6-8.8 0Z" fill="#3B291B"/>' +
    '<path d="M-5 5.4h10" stroke="#D5AE64" stroke-width="1.3"/>' +
    '<circle cx="-5.4" cy="5.4" r="1.4" fill="#E5C172"/><circle cx="5.4" cy="5.4" r="1.4" fill="#E5C172"/>' +
    '<circle cx="0" cy="15.4" r="1.2" fill="#CFA158"/><circle cx="0" cy="20" r="1.2" fill="#CFA158"/>',
  pyjamas:
    '<path d="M-24.5 0Q0 3.4 24.5 0L24 22.6l-4.2-1.2-4.2 1.8-5.2-1-5.2 1.8-5.2-1.6-5.2 1.6-5.2-1.8-5.2 1-4.2-1.8-4.2 1.2Z" fill="#3B4D75"/>' +
    '<path d="M-17 1.4v20.6M-9 2v20.4M0 2.4v19.8M9 2v20.4M17 1.4v20.6" stroke="#DCE5F2" stroke-width="1.5" opacity=".75"/>' +
    '<path d="M-11.2 0L-5.4 6.6L0 4.4L5.4 6.6L11.2 0Q0 3.2-11.2 0Z" fill="#EFE4CC"/>' +
    '<path d="M-11.2 0L-5.4 6.6L0 4.4L5.4 6.6L11.2 0" fill="none" stroke="#9C846E" stroke-width=".9"/>' +
    '<circle cx="0" cy="9.2" r="1.3" fill="#F4D78C"/><circle cx="0" cy="14" r="1.3" fill="#F4D78C"/><circle cx="0" cy="18.8" r="1.3" fill="#F4D78C"/>' +
    '<path d="M7.6 10.6h6.4v6.2l-3.2 1.4-3.2-1.4Z" fill="#2F3D5E" stroke="#EFE4CC" stroke-width=".85"/>',
  bellcoat:
    '<path d="M-24.5 0Q0 3.4 24.5 0L24 22.4Q0 25.4-24 22.4Z" fill="#8C1D32"/>' +
    '<path d="M-25 .4l6.2-1.4.8 4.4-6.4 1.6ZM25 .4l-6.2-1.4-.8 4.4 6.4 1.6Z" fill="#E3B85D"/>' +
    '<path d="M-24 19.6Q0 22.6 24 19.6" fill="none" stroke="#E3B85D" stroke-width="1.6"/>' +
    '<path d="M-9.2 0Q0 3.6 9.2 0l-1 4.2Q0 7-8.2 4.2Z" fill="#681224"/>' +
    '<path d="M-6 6.2l12 0M-6.4 10.6l12.8 0M-6.6 15l13.2 0" stroke="#E3B85D" stroke-width="1.2"/>' +
    '<circle cx="-6" cy="6.2" r="1.35" fill="#F5D78A"/><circle cx="6" cy="6.2" r="1.35" fill="#F5D78A"/>' +
    '<circle cx="-6.4" cy="10.6" r="1.35" fill="#F5D78A"/><circle cx="6.4" cy="10.6" r="1.35" fill="#F5D78A"/>' +
    '<circle cx="-6.6" cy="15" r="1.35" fill="#F5D78A"/><circle cx="6.6" cy="15" r="1.35" fill="#F5D78A"/>' +
    '<path d="M0 4.4v18.6" stroke="#4D0C19" stroke-width="1"/>',
  bibapron:
    '<path d="M-24.5.4Q0 3.8 24.5.4L23.5 22.2Q0 25.2-23.5 22.2Z" fill="#EAE0CA"/>' +
    '<path d="M-12.6 0v8.2M12.6 0v8.2" stroke="#3E6146" stroke-width="3.6"/>' +
    '<path d="M-14.2 6.8H14.2L16.4 22.4Q0 25-16.4 22.4Z" fill="#3E6146"/>' +
    '<path d="M-12.4 8.6H12.4M-14 20.2Q0 22.6 14 20.2" fill="none" stroke="#8FB078" stroke-width=".85" stroke-dasharray="2 1.6"/>' +
    '<path d="M-8.8 12.2H8.8v6.6Q0 20.6-8.8 18.8Z" fill="#2E4A35" stroke="#8FB078" stroke-width=".8"/>' +
    '<path d="M-4.4 12.2l1-4.8 1.6.4-1 4.4M3.4 12.2l1.8-4.2 1.4.6-1.4 3.6" fill="#C9A263" stroke="#241421" stroke-width=".6"/>' +
    '<circle cx="-11.4" cy="7.6" r="1.3" fill="#D5AE64"/><circle cx="11.4" cy="7.6" r="1.3" fill="#D5AE64"/>',
  starcloak:
    '<path d="M-26 0Q0 3.8 26 0l3.2 22.4-4.8-1.4-4.8 2.4-5.2-1.8-5.2 2.6-4.2-2-4.2 2-5.2-2.6-5.2 1.8-4.8-2.4-4.8 1.4Z" fill="#2B1C3D"/>' +
    '<path d="M-24 1.6Q0 5.6 24 1.6l1.4 17.6Q0 22.6-25.4 19.2Z" fill="none" stroke="#C99E4E" stroke-width=".9" stroke-dasharray="2.4 1.8"/>' +
    '<path d="M-15.2 9.4l1.4 2.8 2.8.6-2.2 2 .4 2.8-2.4-1.4-2.4 1.4.4-2.8-2.2-2 2.8-.6ZM14.6 7.8l1.1 2.2 2.2.5-1.7 1.6.3 2.2-1.9-1.1-1.9 1.1.3-2.2-1.7-1.6 2.2-.5Z" fill="#F4D27A" stroke="none"/>' +
    '<circle cx="-6" cy="14.2" r="1" fill="#FFE8A6" stroke="none"/><circle cx="7.4" cy="15.8" r="1.1" fill="#FFE8A6" stroke="none"/>' +
    '<path d="M-6.4 2.8Q0 7.2 6.4 2.8" fill="none" stroke="#E3B85D" stroke-width="1.3"/>' +
    '<path d="M0 3.6a2.8 2.8 0 1 0 2.6 3.6a2 2 0 1 1-2.6-3.6Z" fill="#F4D27A"/>',
  waistcoat:
    '<path d="M-25 0Q0 3.6 25 0l-.6 22.4-6-1.4-6.4 2.2-6-2-6 3-6-3-6 2-6.4-2.2-6 1.4Z" fill="#2E3647"/>' +
    '<path d="M-12.4 0L0 13.6L12.4 0Q0 3.8-12.4 0Z" fill="#7D2F3F"/>' +
    '<path d="M-9.2 1.2L0 11.4L9.2 1.2" fill="#EFE4CC"/>' +
    '<path d="M-12.4 0L-6 14.8L0 13.6L6 14.8L12.4 0" fill="none" stroke="#1E2430" stroke-width="1.2"/>' +
    '<path d="M-8.8 14.8q4.4 5.2 8.8 1.2q4.4 4 8.8-1.2" fill="none" stroke="#E3B85D" stroke-width="1.15"/>' +
    '<circle cx="0" cy="15.8" r="1.3" fill="#F4D27A"/><circle cx="0" cy="20" r="1.3" fill="#F4D27A"/>' +
    '<circle cx="-8.8" cy="14.8" r="1.1" fill="#F4D27A"/><circle cx="8.8" cy="14.8" r="1.1" fill="#F4D27A"/>',
  operacape:
    '<path d="M-25.5 0Q0 3.8 25.5 0l3.2 22.8L19.6 20L10.8 23.6L0 19.8L-10.8 23.6L-19.6 20L-28.7 22.8Z" fill="#1C1422"/>' +
    '<path d="M-21.5 1.4L0 20.2L21.5 1.4Q0 4.6-21.5 1.4Z" fill="#8C1D32"/>' +
    '<path d="M-14.4 0L-20.4-6.4L-8.8-2.4L0 4.2L8.8-2.4L20.4-6.4L14.4 0Z" fill="#2A1D36" stroke="#C99E4E" stroke-width="1"/>' +
    '<path d="M-7.2 3.2Q0 8 7.2 3.2" fill="none" stroke="#D5D0DC" stroke-width="1.5"/>' +
    '<circle cx="-7.2" cy="3.2" r="1.6" fill="#E8E4ED"/><circle cx="7.2" cy="3.2" r="1.6" fill="#E8E4ED"/>' +
    '<path d="M-15.4 6.2L-10.8 18.2M15.4 6.2L10.8 18.2" stroke="#5E1020" stroke-width="1"/>',
  silkrobe:
    '<path d="M-25.5 0Q0 3.6 25.5 0l2.2 23.2-5.4-.8-5.4 1.6-5.6-1-5.6 1.6-5.6-1.4-5.6 1.4-5.6-1.6-5.6 1-5.4-1.6-5.4.8Z" fill="#191621"/>' +
    '<path d="M-18.8 2.4l-1.4 19.6m11-19.2l-.6 20m19-20l.6 20m11-19.6l1.4 19.6" stroke="#363042" stroke-width="1" fill="none"/>' +
    '<path d="M-6.4 0H6.4L0 8.2Z" fill="#F2EDE4"/>' +
    '<path d="M-3.6 3.4l-1.2 10.6 3.8-.6-.4-10ZM3.6 3.4l1.2 10.6-3.8-.6.4-10Z" fill="#F5F0E8" stroke="#231E2E" stroke-width=".75"/>' +
    '<path d="M-24 1.4l9.6 1.6m38.4-1.6l-9.6 1.6" stroke="#8C809E" stroke-width=".9" opacity=".65"/>',
};
const charms = {
  raindrop: `<path d="M0 -7Q-12 7 0 8Q12 7 0 -7Z" fill="#69d8de"/><path d="M-2 1Q-4 4 -1 5" stroke="#eeffff" fill="none"/>`,
  compass: `<circle r="7" fill="#fbbe5b"/><circle r="5" fill="#17445a"/><path d="M3 -4L2 1 -3 4 -2 -1Z" stroke="none" fill="#fff8d5"/><path d="M3 -4L2 1 -2 -1Z" fill="#f66d63" stroke="none"/>`,

  bow:
    '<path d="M0 0Q-14.5-11.2-11.4-.2l1.5 1.8-1.5 2q-2.8 9.2 11.4 0 14.2 9.2 11.4 0l-1.5-2 1.5-1.8Q14.5-11.2 0 0Z" fill="#9E2B44"/>' +
    '<path d="M-7.8-2.6q3.2 1.6 5.2 2.2m10.4-2.2q-3.2 1.6-5.2 2.2" stroke="#4D1320" stroke-width="1.05" fill="none"/>' +
    '<path d="M-9.6-4.2l1.6.6m17.6-.6l-1.6.6" stroke="#E5B974" stroke-width=".6" fill="none"/>' +
    '<circle r="3.2" fill="#D5A64D"/>' +
    '<circle cx="-.8" cy="-.9" r=".9" fill="#F8E2A4" stroke="none"/>',
  shell:
    '<path d="M-9.8 0Q-5.2-11.8 0-6.2 5.5-11.8 9.8 0L1.8 7.2H-1.8Z" fill="#D49266"/>' +
    '<path d="M-5.8-1.9l4.3 6.3L0-8.6l1.5 13 4.2-6.3" stroke="#8A463B" stroke-width="1.1" fill="none"/>' +
    '<path d="M-4.6-4.2l2.1 1.6m1.8 2.8l2-1.8" stroke="#4D2620" stroke-width=".65" fill="none"/>' +
    '<path d="M-6.4-2.6q3-3.4 5.4-2.4" fill="none" stroke="#F8E2B4" stroke-width=".65" opacity=".7"/>' +
    '<circle cx="0" cy="6.8" r="1.4" fill="#D5AE64" stroke="#241421" stroke-width=".6"/>',
  spoon:
    '<path d="M-5.8 8.8l7.8-11.8" stroke="#241421" stroke-width="5.2"/>' +
    '<path d="M-5.8 8.8l7.8-11.8" stroke="#CFA461" stroke-width="2.5"/>' +
    '<ellipse fill="#E8D8B6" rx="4.4" ry="5.5" cy="-6" transform="rotate(32)"/>' +
    '<path d="M1.2-7.8l1.6 1.2-1.1 2.2" fill="none" stroke="#6E5238" stroke-width=".65"/>' +
    '<path d="M-1.1-8.2q-.8 2 .6 3.2" fill="none" stroke="#FFF4D6" stroke-width=".75"/>' +
    '<circle cx="-5.8" cy="8.8" r="1.1" fill="#E8C984" stroke="none"/>',
  beetle:
    '<path d="M-8.8-2.6l3.4 1.6m-4.2 3.2l3.8-.6m-2.6 4l3.2-1.8M8.8-2.6l-3.4 1.6m4.2 3.2l-3.8-.6m2.6 4l-3.2-1.8" stroke="#241421" stroke-width="1.2" fill="none"/>' +
    '<ellipse rx="6.2" ry="8.4" fill="#7D2242"/>' +
    '<path d="M0-6.2V7.6M-6.2-4.8l12.4.8" stroke="#241421" stroke-width="1.2"/>' +
    '<path d="M0-4.6V6.4" stroke="#E0B96B" stroke-width=".55" fill="none"/>' +
    '<circle cx="-2.8" cy="-.4" r="1.15" fill="#E0B96B" stroke="none"/>' +
    '<circle cx="2.8" cy="2" r="1.15" fill="#E0B96B" stroke="none"/>' +
    '<path d="M-3.8-3.8q-.6 2.8.8 4.4" fill="none" stroke="#F4A8BC" stroke-width=".65" opacity=".7"/>',
  star:
    '<path d="M0-11.2l3.1 6.8 7.2 3.2-6.1 3.3L0 10.4l-4.2-8.1-6.1-3.3 7.2-3.2Z" fill="#CFA14D"/>' +
    '<path d="M0-9.6v18M-8.2-.8h16.4" stroke="#6E491B" stroke-width=".65" fill="none"/>' +
    '<path d="M-2.2-3.6L0-8.6l2 4.6" fill="none" stroke="#FCE8AC" stroke-width=".65" opacity=".75"/>' +
    '<circle r="2.9" fill="#6D204C" stroke="#241421" stroke-width=".9"/>' +
    '<path d="M-1.2-1.4l2 2.4-.6.8" fill="none" stroke="#F4A8BC" stroke-width=".55" opacity=".7"/>',
  vial:
    '<g transform="rotate(-14)">' +
    '<rect x="-2.8" y="-10.6" width="5.6" height="3.8" rx=".8" fill="#8C5E3C"/>' +
    '<path d="M-2.8-6.4h5.6v1.8l2.4 3.4V7.2q0 3.2-5.2 3.2T-5.2 7.2v-8.4l2.4-3.4Z" fill="#D5EBE0" fill-opacity=".86"/>' +
    '<path d="M-4.3 1.4q2.2-1.4 4.3-.2t4.3-.2V7q0 2.4-4.3 2.4T-4.3 7Z" fill="#62E06A" stroke="none"/>' +
    '<circle cx="-1.6" cy="4.2" r="1" fill="#D8FFBE" stroke="none"/>' +
    '<circle cx="1.8" cy="2.6" r=".8" fill="#D8FFBE" stroke="none"/>' +
    '<circle cx=".2" cy="6.8" r=".7" fill="#D8FFBE" stroke="none"/>' +
    '<path d="M-3.4-5.2h6.8m-3.6 1.4h7" stroke="#6E4A36" stroke-width="1" fill="none"/>' +
    '<path d="M-2.6 0v6.2" stroke="#FFFFFF" stroke-width=".9" opacity=".8" fill="none"/>' +
    '<circle cx="0" cy="-10.8" r="1.35" fill="#D5AE64" stroke="#241421" stroke-width=".75"/>' +
    '</g>',
  tag:
    '<path d="M0-11.2Q-4.5-10-4-6.4q.6 2.8 4 2.4" fill="none" stroke="#6E5238" stroke-width="1.05"/>' +
    '<path d="M-4.8-5.4L0-9.2l4.8 3.8V8.4q0 1.4-1.4 1.4H-3.4Q-4.8 9.8-4.8 8.4Z" fill="#D8C39A"/>' +
    '<circle cx="0" cy="-5.4" r="1.45" fill="#3A2322" stroke="#C99D4E" stroke-width=".95"/>' +
    '<path d="M-3-1.2h6m-6 2.6h4.6m-4.6 2.6h5.4m-5.4 2.6h3.2" stroke="#4D3426" stroke-width=".85" fill="none"/>' +
    '<path d="M-3.8-4.6l.6-.6m6.4 0l.6.6m-7.4 12.6l.6.6m6.4 0l-.6.6" stroke="#8C6B4B" stroke-width=".65" fill="none"/>',
  locket:
    '<circle cx="0" cy="-10.2" r="1.8" fill="none" stroke="#D5AE64" stroke-width="1.1"/>' +
    '<ellipse rx="7.2" ry="8.8" cy=".2" fill="#B8893D"/>' +
    '<ellipse rx="5.3" ry="6.9" cy=".2" fill="#3A1D2D" stroke="#241421" stroke-width=".9"/>' +
    '<path d="M-1.2-3.8q2.8-.2 2.4 2.6l-.8 1.6.9 1.2q-.6 2.2-2.8 1.8l-.6-1.8-1-1.4q-.4-2.8 1.9-4Z" fill="#EDE0C4" stroke="none"/>' +
    '<path d="M-4.2-4.6l2.4 3.4-.8 2.2 2.8 3.2" fill="none" stroke="#190C14" stroke-width=".75"/>' +
    '<path d="M-4.8-2.4q-.6-2.4 1.2-3.6" fill="none" stroke="#FCE7AC" stroke-width=".7" opacity=".8"/>' +
    '<rect x="6.2" y="-1.4" width="1.8" height="3.2" rx=".5" fill="#E0B663" stroke="#241421" stroke-width=".65"/>',
  lens:
    '<path d="M4.2 4.2L10.4 10.4" stroke="#4D3021" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M4.2 4.2L10.4 10.4" stroke="#9E6E46" stroke-width="1.6" stroke-linecap="round"/>' +
    '<circle cx="-1.6" cy="-1.6" r="7.2" fill="#B7DDE6" fill-opacity=".75" stroke="#D5AE64" stroke-width="2.1"/>' +
    '<path d="M-5.2-4.4q2.4-2.2 5.4-1.2" fill="none" stroke="#FFFFFF" stroke-width="1.3" opacity=".85"/>',
  holder:
    '<ellipse cx="0" cy="6.8" rx="8.2" ry="2.8" fill="#CFA14D"/>' +
    '<path d="M7.6 5.4q4.2-1 3.4 2.4q-.8 2.2-3.4.8" fill="none" stroke="#CFA14D" stroke-width="1.6"/>' +
    '<rect x="-2.8" y="-3.2" width="5.6" height="9.4" rx=".8" fill="#EFE4CC"/>' +
    '<path d="M-2.8-1.4v3.4q1.2 1.6 1.8 0v-2.6" fill="#FAF2DF" stroke="#8C745B" stroke-width=".6"/>' +
    '<path d="M0-3.4v-2.2" stroke="#241421" stroke-width="1.2"/>' +
    '<path d="M0-11.2q3.2 4 0 6.8q-3.2-2.8 0-6.8Z" fill="#FFBE55"/>' +
    '<circle cx="0" cy="-6.8" r="1.2" fill="#FFF7CC" stroke="none"/>',
  roomkey:
    '<circle cx="-4.6" cy="-2.2" r="5" fill="none" stroke="#D5AE64" stroke-width="2.4"/>' +
    '<circle cx="-4.6" cy="-2.2" r="2.2" fill="#7D2238" stroke="#241421" stroke-width=".6"/>' +
    '<path d="M0-2.2h10.8m-2.4 0v4.4m-2.6-4.4v3.2" fill="none" stroke="#E3B85D" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M-7.6 2.6l-2.6 7.8h5.2Z" fill="#9E2236"/>',
  shears:
    '<g transform="rotate(-24)">' +
    '<path d="M-8.8-2.4Q-1.4-4.6 8.2-1.4L0 .8Z" fill="#C4CED4"/>' +
    '<path d="M-8.8 2.4Q-1.4 4.6 8.2 1.4L0-.8Z" fill="#98A5AD"/>' +
    '<circle cx="0" cy="0" r="1.8" fill="#D5AE64"/>' +
    '<ellipse cx="-7.6" cy="-4.6" rx="3.2" ry="2.2" fill="none" stroke="#5E4028" stroke-width="1.8"/>' +
    '<ellipse cx="-7.6" cy="4.6" rx="3.2" ry="2.2" fill="none" stroke="#5E4028" stroke-width="1.8"/>' +
    '</g>',
  pendulum:
    '<path d="M0-11.2V-4.6" stroke="#D5AE64" stroke-width="1.2" stroke-dasharray="1.8 1.2"/>' +
    '<path d="M-4.2-4.6H4.2L6.2-1.2L0 10.6L-6.2-1.2Z" fill="#9B6CC9"/>' +
    '<path d="M0-4.6v15.2M-6.2-1.2h12.4" stroke="#E5C8FF" stroke-width=".7" opacity=".7"/>' +
    '<circle cx="-1.8" cy="-1.4" r="1.1" fill="#FFFFFF" stroke="none" opacity=".75"/>',
  pocketwatch:
    '<path d="M-2.2-9.6q2.2-2.6 4.4 0" fill="none" stroke="#E3B85D" stroke-width="1.4"/>' +
    '<rect x="-1.6" y="-8.4" width="3.2" height="2.4" fill="#CFA14D"/>' +
    '<circle r="7.4" fill="#E3B85D"/>' +
    '<circle r="5.6" fill="#FAF2DF" stroke="#6E4E24" stroke-width=".8"/>' +
    '<path d="M0 0V-3.6M0 0l2.8 1.8" stroke="#241421" stroke-width="1.25" stroke-linecap="round"/>' +
    '<circle r=".9" fill="#9E2236" stroke="none"/>',
  blackrose:
    '<path d="M0 10.2V1.6M0 6.8l-5.2-2.4M0 7.6l5.2-2.4" stroke="#36593C" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M-5.8 0c-1.8-5.4 2.8-8.8 5.8-6.4c3-2.4 7.6 1 5.8 6.4c-1.8 4.4-9.8 4.4-11.6 0Z" fill="#6E1328"/>' +
    '<path d="M-3.4-2.2c-.8-2.8 3.2-4.6 3.4-1.4c1.2-2.2 4-.6 2.8 1.8c-1.4 2.4-5.4 2.2-6.2-.4Z" fill="#9E223C"/>' +
    '<path d="M-1.2-1.8q1.4-1.2 2.4.2" fill="none" stroke="#F0A8B8" stroke-width=".7"/>',
  scroll:
    '<g transform="rotate(-18)">' +
    '<rect x="-8.4" y="-3.6" width="16.8" height="7.2" rx="2.4" fill="#EFE2C4"/>' +
    '<ellipse cx="-7.8" cy="0" rx="1.6" ry="3.6" fill="#D4C096"/>' +
    '<rect x="-1.6" y="-4" width="3.2" height="8" fill="#9E2236"/>' +
    '<circle cx="0" cy="0" r="2.2" fill="#C42B42" stroke="#5E101E" stroke-width=".7"/>' +
    '</g>',
};
const auras = {
  fireflies:
    '<g class="wd-motes" fill="#e1ff8a" stroke="#fffada" stroke-width="1">' +
    '<circle cx="-32" cy="-2" r="5" fill="#e1ff8a" fill-opacity=".18" stroke="none"/>' +
    '<circle cx="34" cy="13" r="5.5" fill="#e1ff8a" fill-opacity=".18" stroke="none"/>' +
    '<path d="M-32-8l2 5 4 2-4 1-2 6-2-6-4-1 4-2ZM34 7l2 5 4 2-4 1-2 6-2-6-4-1 4-2Z"/>' +
    '<circle cx="-28" cy="16" r="2"/><circle cx="30" cy="-15" r="2.2"/>' +
    '<circle cx="-36" cy="9" r="1" fill="#ffe89c" stroke="none"/><circle cx="24" cy="-23" r="1.1" fill="#ffe89c" stroke="none"/></g>',
  lunar:
    '<g class="wd-motes" stroke="#51426a">' +
    '<path d="M23-26a9 9 0 1 0 9 11q-11 3-9-11Z" fill="#fff2b4"/>' +
    '<circle cx="21" cy="-20" r="1.1" fill="#d9c68a" stroke="none"/><circle cx="24" cy="-15" r=".9" fill="#d9c68a" stroke="none"/>' +
    '<path d="M-33 4l4 7 7 3-7 4-4 7-3-7-7-4 7-3Z" fill="#bde6ff"/>' +
    '<path d="M-33-28v10M29 10v-6" stroke="#c9b4e3" stroke-width=".65" fill="none"/>' +
    '<circle cx="-26" cy="-9" r="3" fill="#e6d4ff"/><circle cx="33" cy="13" r="4" fill="#fff4c9"/>' +
    '<circle cx="-33" cy="-18" r="1.5" fill="#fff2b4" stroke="none"/></g>',
  monarch:
    '<g class="wd-motes" fill="#fabd7a" stroke="#4d223c">' +
    '<path d="M-29-14q-23-19-16 1l-2.2 2.4 2.8 1.2q2.6 3.6 11.4 3.4-12 9 0 12 7-5 4-20ZM29 9q23-19 16 1l2.2 2.4-2.8 1.2q-2.6 3.6-11.4 3.4 12 9 0 12-7-5-4-20Z"/>' +
    '<path d="M-33-11l-7-3m4 8l-6 2m65 11l7-3m-4 8l6 2" stroke="#62304f" stroke-width=".85" fill="none"/>' +
    '<circle cx="-38" cy="-13" r="3" fill="#ffeaa9"/><circle cx="38" cy="10" r="3" fill="#ffeaa9"/>' +
    '<circle cx="-38" cy="-13" r="1.1" fill="#4d223c" stroke="none"/><circle cx="38" cy="10" r="1.1" fill="#4d223c" stroke="none"/>' +
    '<circle cx="-22" cy="-21" r="1.1" fill="#ffeaa9" stroke="none"/><circle cx="24" cy="24" r="1.1" fill="#ffeaa9" stroke="none"/></g>',
  embers:
    '<g class="wd-motes">' +
    '<circle cx="-34" cy="10" r="6" fill="#ff944d" fill-opacity=".22" stroke="none"/>' +
    '<circle cx="32" cy="-4" r="7" fill="#ffbd59" fill-opacity=".2" stroke="none"/>' +
    '<path d="M-34 6q4 5 0 9q-4-4 0-9ZM32-10q4 6 0 10q-4-4 0-10ZM-24-18q3 4 0 7q-3-3 0-7Z" fill="#ffad42" stroke="#fff2b8" stroke-width=".8"/>' +
    '<circle cx="26" cy="18" r="2.2" fill="#ffe08a" stroke="none"/>' +
    '<circle cx="-28" cy="-4" r="1.5" fill="#ff7338" stroke="none"/></g>',
  spectral:
    '<g class="wd-motes" fill="none">' +
    '<path d="M-38 14q12-12 4-24q-6-8 6-14M38-12q-10 14-4 24q6 8-6 14" stroke="#b9c9ff" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>' +
    '<circle cx="-32" cy="-6" r="4" fill="#d9e6ff" fill-opacity=".3" stroke="#d9e6ff" stroke-width=".9"/>' +
    '<circle cx="34" cy="4" r="3" fill="#c9b4ff" fill-opacity=".35" stroke="#e4dbff" stroke-width=".8"/>' +
    '<circle cx="-26" cy="18" r="2" fill="#ffffff" opacity=".65"/></g>',
  stardust:
    '<g class="wd-motes">' +
    '<ellipse cx="0" cy="-24" rx="28" ry="6" fill="none" stroke="#f5d27a" stroke-width="1.2" stroke-dasharray="4 3" opacity=".82"/>' +
    '<path d="M-34-18l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM34 6l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8Z" fill="#fff0b8" stroke="#c9963b" stroke-width=".8"/>' +
    '<circle cx="-24" cy="14" r="2" fill="#b7e2ff"/><circle cx="28" cy="-16" r="2.2" fill="#ffe49c"/>' +
    '<circle cx="0" cy="-30" r="1.8" fill="#ffffff"/></g>',
};
const rooms = {
  squall: ['#2d546a','#142738','#70a6a2','#ffe2a2'],
  hangar: ['#a05358','#36283f','#dc935e','#ffe7b8'],
  attic: ['#3c2a4f','#191b37','#d89075','#ffca76'], pier: ['#173448','#275260','#77638d','#b7f4e5'],
  bakery: ['#673944','#372233','#db7559','#ffd392'], glade: ['#22453c','#1d283a','#61a97e','#dcefa2'],
  royal: ['#522056','#251d43','#bc84ac','#ffdf8e'],
  apothecary: ['#233633','#141d21','#6e7556','#f1c67c'],
  vault: ['#2a2334','#13101b','#6f6478','#c9d6e8'],
  parlour: ['#4a2232','#1d0f19','#8a5263','#f2c29b'],
  study: ['#3e2a1e','#1c120d','#8a6342','#f4c87a'],
  nursery: ['#2a3552','#151a2b','#7682a3','#dce6ff'],
  lobby: ['#5c1928','#260b12','#b8883e','#ffe099'],
  greenhouse: ['#26473a','#13241e','#6d966c','#d8f2be'],
  observatory: ['#1b1e42','#0d0e24','#6c73a8','#ffe6a3'],
  library: ['#47281e','#21120e','#9c6f4a','#f2c485'],
  stagebox: ['#5e1424','#240810','#b07c3e','#ffda8a'],
  chambers: ['#282c38','#13151c','#6e7385','#e6d5b8'],
};
const furniture = {
  wellies: `<path d="M3 53Q11 42 29 49T57 53Q28 62 3 53" fill="#488797"/>
    ${[0,18].map(x=>`<g transform="translate(${x} ${x/6})"><path d="M16 16H35L33 48H5Q2 38 16 35Z" fill="#ecac3a"/><path d="M5 46H33V51H5Z M15 16H36V21H15Z" fill="#154359"/><path d="M20 25V35L11 40" fill="none" stroke="#fff1a8" stroke-width="3"/></g>`).join('')}`,
  balloon: `<path d="M18 33L25 45H35L42 33M30 32V45" fill="none"/>
    <path d="M20 37C-11 -4 71 -5 40 37Z" fill="#c34a42"/><path d="M26 37Q10 9 30 6Q50 9 34 37Z" fill="#ffe3a4"/>
    <path d="M11 20Q30 33 49 20M14 26Q30 37 46 26" fill="none" stroke="#743747"/>
    <path d="M22 44H38L36 54H24Z" fill="#ce8a46"/><path d="M24 47H36M25 50H35" stroke="#f7c979"/>`,

  harp:
    '<path d="M11 8L51 15 14 54Z" fill="#321b40"/>' +
    '<path stroke="#f7de9d" stroke-width="1.35" d="M20 10v37m6-38v31m6-29v23m6-22v15m6-14v7"/>' +
    '<path d="M10 54 9 8q9 7 16 2t26 5Q43 41 15 54H9h26" fill="none" stroke="#cf9040" stroke-width="5"/>' +
    '<path d="M10 52 9 10q9 7 16 2t24 5" fill="none" stroke="#f7e09e" stroke-width=".85"/>' +
    '<circle cx="19" cy="11" r="1" fill="#26192c" stroke="none"/><circle cx="25" cy="11" r="1" fill="#26192c" stroke="none"/>' +
    '<circle cx="31" cy="13" r="1" fill="#26192c" stroke="none"/><circle cx="37" cy="14" r="1" fill="#26192c" stroke="none"/>' +
    '<path d="M3 8q6-12 12 0L9 18Z" fill="#e8c36c"/><path d="M12 48l11-1" stroke="#633a1e" stroke-width=".8"/>',
  scope:
    '<path d="M26 29 11 57M26 29l16 28M26 29l-1 28" stroke="#a67342" stroke-width="4.2"/>' +
    '<path d="M13 53l3.2 1.2m20.8-.2l3.2-1.2M24 51h2.4" stroke="#f0cc7f" stroke-width="1.2"/>' +
    '<g transform="rotate(-32 30 23)">' +
    '<path d="M4 20h34v7H4Z" fill="#c48a4a"/>' +
    '<path d="M18 16h34v14H18Z" fill="#3b696d"/>' +
    '<path d="M24 16v14m14-14v14" stroke="#d5a659" stroke-width="1.6"/>' +
    '<path d="M44 13h10v20H44Z" fill="#e6b05c"/>' +
    '<ellipse cx="54" cy="23" rx="4" ry="10" fill="#97dfec"/>' +
    '<path d="M52 17q2.2 2.5 1.4 7" fill="none" stroke="#effcff" stroke-width="1"/>' +
    '</g><circle cx="26" cy="29" r="4.2" fill="#e6cc8a"/><circle cx="26" cy="29" r="1.4" fill="#26192c" stroke="none"/>',
  stove:
    '<path d="M14 2h10v20H14ZM9 52h7v6H9Zm34 0h7v6h-7Z" fill="#6b4e5c"/>' +
    '<path d="M14 8h10m-10 7h10" stroke="#36222c" stroke-width="1.1"/>' +
    '<rect x="7" y="18" width="45" height="36" rx="4" fill="#99423e"/>' +
    '<path d="M11 21h37" stroke="#e8a47b" stroke-width=".9" opacity=".6"/>' +
    '<path d="M12 45V33q18-15 34 0v12Z" fill="#422236"/>' +
    '<path d="M22 44q-4-3 3-9l4 5 4-8q7 5 4 12Z" fill="#fbbc60"/>' +
    '<path d="M26 44q-2-3 2-6l2 3 2-4q3 3 2 7Z" fill="#fff0ad" stroke="none"/>' +
    '<path stroke="#d9b06c" stroke-width="2.6" d="M12 22h12m7 0h14M7 50h45"/>' +
    '<circle cx="10" cy="24" r=".95" fill="#26192c" stroke="none"/><circle cx="49" cy="24" r=".95" fill="#26192c" stroke="none"/>' +
    '<path d="M40 34l3 2.5m-32 4l2.4 2" stroke="#26192c" stroke-width=".9"/>',
  basin:
    '<path d="M17 55 22 40H38l5 15Z" fill="#b07c53"/>' +
    '<path d="M24 44l-1.5 9m13-9l1.5 9" stroke="#69432a" stroke-width=".9"/>' +
    '<path d="M5 28q25-4 50 0Q30 66 5 28Z" fill="#88a6c4"/>' +
    '<path d="M21 38l3 4-1.5 3.5" fill="none" stroke="#3c4c63" stroke-width=".85"/>' +
    '<ellipse cx="30" cy="28" rx="25" ry="7" fill="#8adfd9"/>' +
    '<path d="M46 27V12q-5-10-12-2" stroke="#d9b568" stroke-width="3.8" fill="none"/>' +
    '<circle cx="20" cy="21" r="8" fill="#d4faf3"/><circle cx="17.5" cy="18.2" r="1.8" fill="#ffffff" stroke="none"/>' +
    '<circle cx="30" cy="24" r="5" fill="#b3f6ed"/><circle cx="14" cy="10" r="4" fill="#d4faf3"/>',
  cabinet:
    '<rect x="8" y="7" width="44" height="50" rx="2.5" fill="#78465d"/>' +
    '<path d="M12 11h36v37H12Z" fill="#211129"/>' +
    '<path d="M10 10l4 4m36-4l-4 4M10 49l4-4m36 4l-4-4" stroke="#d5a659" stroke-width="1.2"/>' +
    '<path stroke="#b67a5c" stroke-width="2.8" d="M9 29h42m-21-19v38"/>' +
    '<path fill="#84cdc7" d="M17 15h5v5l4 6H14l3-6zm17 26 7-8 5 9-6 4z"/>' +
    '<path fill="#f1bc6d" d="M18 43q-5-11 7-9l-3 9Zm20-18q-8-5-2-10t9 6l-3 4Z"/>' +
    '<circle cx="26" cy="30" r="1.15" fill="#f7de9d" stroke="none"/><circle cx="34" cy="30" r="1.15" fill="#f7de9d" stroke="none"/>' +
    '<path d="M13 13l6 10m14-8l5 9" stroke="#f2e6ff" stroke-width=".7" opacity=".4"/>',
  alembic:
    '<path d="M10 53h40v4H10Z" fill="#5e3e2d"/>' +
    '<path d="M14 53v-7h10v7m14 0v-9h10v9" fill="#8b663f"/>' +
    '<path d="M12 36a9 9 0 1 0 18 0q0-5-5-9V16h-8v11q-5 4-5 9Z" fill="#3a665f" opacity=".9"/>' +
    '<path d="M13.5 36a7.5 7.5 0 0 0 15 0c-3-2-12-2-15 0Z" fill="#f0aa46" stroke="none"/>' +
    '<path d="M17 16q-1-7 7-7t15 10l4 9" fill="none" stroke="#d5a659" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M16 14h10v3H16Z" fill="#e5bf74"/>' +
    '<path d="M38 35a6 6 0 1 0 12 0q0-4-3-7v-6h-6v6q-3 3-3 7Z" fill="#7ec9b8" opacity=".88"/>' +
    '<path d="M39.5 36a4.5 4.5 0 0 0 9 0Z" fill="#d9f7b5" stroke="none"/>' +
    '<path d="M18 32q-1.8 4 0 8" fill="none" stroke="#effcf8" stroke-width="1.1" opacity=".65"/>' +
    '<circle cx="19" cy="40" r="1.4" fill="#ffe7a6" stroke="none"/><circle cx="24" cy="37" r="1" fill="#ffe7a6" stroke="none"/>',
  jarcase:
    '<path d="M9 56V20a21 21 0 0 1 42 0v36Z" fill="#4f3e52"/>' +
    '<path d="M13 53V21a17 17 0 0 1 34 0v32Z" fill="#171222"/>' +
    '<path d="M13 33h34M13 44h34" stroke="#9e8268" stroke-width="2.4"/>' +
    '<rect x="17" y="18" width="9" height="14" rx="2.5" fill="#7baaa5" opacity=".78"/>' +
    '<path d="M19 16h5v3h-5Z" fill="#c9a165"/>' +
    '<circle cx="21.5" cy="25" r="2.2" fill="#e7e1d1" stroke="none"/>' +
    '<rect x="33" y="21" width="9" height="11" rx="2" fill="#b49ac9" opacity=".72"/>' +
    '<path d="M35 19h5v3h-5Z" fill="#c9a165"/>' +
    '<path d="M35 28q2.5-5 5 0" fill="none" stroke="#fff2c2" stroke-width="1.1"/>' +
    '<rect x="18" y="36" width="8" height="7" rx="1.5" fill="#c9ab6b" opacity=".78"/>' +
    '<rect x="30" y="35" width="11" height="8" rx="2" fill="#6f9c88" opacity=".78"/>' +
    '<path d="M22 47h16v4H22Z" fill="#d9be8c" opacity=".82"/>' +
    '<path d="M16 18q4-7 11-9" fill="none" stroke="#f0e8ff" stroke-width="1" opacity=".4"/>',
  bier:
    '<path d="M7 33h46v5H7Z" fill="#593545"/>' +
    '<path d="M9 38h42l-3 12q-18 4-36 0Z" fill="#3a1929"/>' +
    '<path d="M9 38q10 6 21 0t21 0" fill="none" stroke="#d9b26f" stroke-width="1.6"/>' +
    '<path d="M11 50v6m38-6v6" stroke="#2c1420" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M24 33v-7h12v7" fill="#a88c99"/>' +
    '<path d="M20 26h20" stroke="#e4cfa6" stroke-width="2.2"/>' +
    '<rect x="21" y="15" width="4" height="11" rx="1" fill="#f3e7d1"/>' +
    '<rect x="28" y="11" width="4" height="15" rx="1" fill="#f3e7d1"/>' +
    '<rect x="35" y="16" width="4" height="10" rx="1" fill="#f3e7d1"/>' +
    '<path d="M23 15q-2-4 0-6 2 2 0 6Zm7-4q-2.2-5 0-7 2.2 2 0 7Zm7 5q-2-4 0-6 2 2 0 6Z" fill="#ffc966" stroke="none"/>' +
    '<circle cx="15" cy="30" r="2.2" fill="#b86b82"/><circle cx="45" cy="30" r="2.2" fill="#b86b82"/>',
  desk:
    '<rect x="7" y="26" width="46" height="6" rx="1.5" fill="#784f32"/>' +
    '<path d="M11 32v23m38-23v23M16 32h28v10H16Z" fill="#593822"/>' +
    '<circle cx="30" cy="37" r="1.5" fill="#E3B85D"/>' +
    '<rect x="14" y="20" width="16" height="6" rx="1" fill="#EFE2C4"/>' +
    '<path d="M16 23h10" stroke="#4D3426" stroke-width=".9"/>' +
    '<circle cx="42" cy="18" r="6" fill="#C4E2EB" stroke="#D5AE64" stroke-width="2"/>' +
    '<path d="M46 22l4 4" stroke="#593822" stroke-width="2.6"/>',
  cradle:
    '<path d="M10 18v37m40-37v37M10 18h40" stroke="#5C4432" stroke-width="3.2" fill="none"/>' +
    '<path d="M8 35h44v13H8Z" fill="#3B4D75"/>' +
    '<rect x="11" y="30" width="38" height="8" rx="3" fill="#EFE4CC"/>' +
    '<path d="M22 31q14-2 27 0v14H22Z" fill="#6E82B0"/>' +
    '<path d="M14 28h10v6H14Z" fill="#FFF7E6"/>',
  trolley:
    '<path d="M10 22h40v4H10ZM12 40h36v4H12Z" fill="#C99E4E"/>' +
    '<path d="M14 22v28m32-28v28M10 22v-6h6M50 22v-6h-6" stroke="#E3B85D" stroke-width="2.4" fill="none"/>' +
    '<circle cx="14" cy="53" r="3.4" fill="#4D3426"/><circle cx="46" cy="53" r="3.4" fill="#4D3426"/>' +
    '<path d="M22 22a8 8 0 0 1 16 0Z" fill="#E6ECF0"/><circle cx="30" cy="12" r="2" fill="#E3B85D"/>',
  potting:
    '<rect x="8" y="30" width="44" height="5" rx="1" fill="#7D5A3E"/>' +
    '<path d="M12 35v20m36-20v20M12 46h36" stroke="#5E422C" stroke-width="2.8" fill="none"/>' +
    '<path d="M16 30l2-9h10l2 9Z" fill="#B56042"/>' +
    '<path d="M23 21q-6-10 0-14q6 4 0 14ZM23 21q-8-2-10-8q8 0 10 8Z" fill="#5D9E63"/>' +
    '<path d="M36 30v-8h10v8Z" fill="#78A88C"/><path d="M46 24l5-4" stroke="#78A88C" stroke-width="2"/>',
  orrery:
    '<ellipse cx="30" cy="52" rx="18" ry="4.5" fill="#78522E"/>' +
    '<path d="M30 52V20" stroke="#D5AE64" stroke-width="3"/>' +
    '<circle cx="30" cy="24" r="6" fill="#FFD266"/>' +
    '<ellipse cx="30" cy="24" rx="22" ry="8" fill="none" stroke="#E3B85D" stroke-width="1.3"/>' +
    '<circle cx="11" cy="28" r="3.4" fill="#7EB4C9"/><circle cx="48" cy="20" r="2.8" fill="#C97E9A"/>',
  lectern:
    '<path d="M16 54h28l-4-6H20Z" fill="#4D3221"/>' +
    '<path d="M26 48V24h8v24Z" fill="#63402A"/>' +
    '<path d="M10 18l20-6 20 6-4 10-16-4-16 4Z" fill="#784E32"/>' +
    '<path d="M14 17l16-4 16 4-2 6-14-3-14 3Z" fill="#F2E4C6"/>' +
    '<path d="M30 13v7" stroke="#9E2236" stroke-width="1.6"/>',
  gramophone:
    '<rect x="14" y="38" width="32" height="14" rx="2" fill="#6E442A"/>' +
    '<ellipse cx="30" cy="38" rx="13" ry="3.5" fill="#231926"/>' +
    '<path d="M38 38V26q0-6-8-6" stroke="#C99E4E" stroke-width="2.4" fill="none"/>' +
    '<path d="M30 22L12 8Q8 18 14 26L30 24Z" fill="#E3B85D"/>' +
    '<ellipse cx="12" cy="17" rx="4" ry="9" fill="#B58333"/>',
  gavelstand:
    '<rect x="10" y="34" width="40" height="20" rx="2" fill="#423228"/>' +
    '<path d="M14 34h32v5H14Z" fill="#6E523E"/>' +
    '<path d="M30 34V14M18 18h24" stroke="#E3B85D" stroke-width="2.2"/>' +
    '<path d="M18 18l-4 9h8ZM42 18l-4 9h8Z" fill="#CFA14D"/>',
};
// Small reversible designs follow the blush anchors. Mirror one motif for
// both cheeks so they turn with the face and leave the mouth unobstructed.
const markings = {
  freckles:
    '<g stroke="#6b3222" stroke-width=".7" fill="#ffd970">' +
    '<circle cx="-2.8" cy="1.2" r="1.3"/><circle cx="2.9" cy=".2" r="1.05"/><circle cx="-1" cy="2.6" r=".65" fill="#d48c46" stroke="none"/>' +
    '<path d="M0-3.8.9-1 2.5 0 .9.9 0 3.6-.9.9-2.5 0-.9-1Z" fill="#fff2aa"/></g>',
  vines:
    '<g stroke="#143038" stroke-width=".7" fill="#70d9b5">' +
    '<path d="M-4.2 2.1Q1 2.1 4.2-3.1" fill="none" stroke-width="1.3"/>' +
    '<path d="M-2.2 2Q-5.2-2-2-3.1 1-1-2.2 2M0 1Q4.1 0 4.1 3.1 1 4.1 0 1M2-1Q-1-2 1-4.1 3.1-4.1 2-1"/>' +
    '<path d="M-3.1.8l-.9-.9m5.2-.2l1.1.4" stroke="#143038" stroke-width=".6" fill="none"/></g>',
  constellation:
    '<g stroke="#342369" stroke-width=".6" fill="#bde6ff">' +
    '<path d="M-4.2 2.1 0-1 3.1 1 5-3.1" stroke-width="1.2" fill="none"/>' +
    '<path d="M0-4.1 1-1.8 3.2-1 1 .1 0 2.3-1 .1-3.2-1-1-1.8Z" fill="#fff2ba"/>' +
    '<circle cx="-4.2" cy="2.1" r="1.1"/><circle cx="3.1" cy="1" r="1.2"/><circle cx="5" cy="-3.1" r="1"/></g>',
  stitches:
    '<g stroke="#241421" stroke-width="1.1" stroke-linecap="round" fill="none">' +
    '<path d="M-4.5 1Q0-1 4.5 1"/>' +
    '<path d="M-3-1.4v4M0-2v4.2M3-1.4v4" stroke="#6E2336" stroke-width="1"/></g>',
  teardrops:
    '<g stroke="#241421" stroke-width=".75" fill="#9E2236">' +
    '<path d="M0-4.2L2.4 0L0 4.2L-2.4 0Z"/>' +
    '<circle cx="0" cy="-.4" r=".7" fill="#FFCBD6" stroke="none"/></g>',
  runes:
    '<g stroke="#6E4E1E" stroke-width="1" fill="none" stroke-linecap="round">' +
    '<path d="M-2.2-3.4L2.2 0L-2.2 3.4M0-3.8v7.6" stroke="#F4D27A" stroke-width="1.3"/></g>',
};
export const pieces = { hat: hats, wear: coats, charm: charms, room: rooms, furniture, aura: auras, mark: markings };

export function safeLook(raw) {
  return Object.fromEntries(Object.entries(pieces).map(([slot, catalogue]) => {
    const id = raw?.[slot];
    return [slot, typeof id === 'string' && Object.hasOwn(catalogue, id) ? id : ''];
  }));
}

let roomSeq = 0;
export function roomScene(raw) {
  const { room, furniture: item } = safeLook(raw);
  const [top, bottom, trim, light] = rooms[room || 'attic'];
  const uid = 'wdr' + (++roomSeq) + '-';
  const backdrop = paintedSet(room || 'attic',320,160);
  const ornament = room === 'squall'
    ? `<path d="M90 117V48Q160 -31 230 48V117Z" stroke="#9acfcb" stroke-width="4" fill="#22566c"/>
       <path d="M90 69H230M160 9V117" stroke="#9acfcb" stroke-width="3"/>
       <path d="M110 44l-5 15m35 18l-8 19m75 -48l-7 16m-13 21l-5 12m-53 -56l-4 9" stroke="#b9edf5" stroke-width="2" stroke-linecap="round"/>`
    : room === 'hangar'
    ? `<circle cx="221" cy="51" r="30" fill="#ffcf8d"/><path d="M0 83Q40 74 57 79Q64 54 98 67T160 86H0M182 74Q202 63 234 67Q240 45 275 56L320 69V76Z" fill="#ffe8c0" opacity=".52"/>
      <path d="M32 135V0L114 0 32 57M288 135V0H206L288 57" fill="none" stroke="#432837" stroke-width="6"/>`
    : room === 'glade'
    ? '<path d="M0 0h320Q250 31 172 9T0 46" fill="#467850"/><path d="M50 5q-2 48 18 47Q34 12 50 5" fill="#9bc775"/><path d="M12 18q28 6 42-4m206-2q-18 22 24 24" fill="none" stroke="#223b2c" stroke-width="1.6"/>'
    : room === 'pier'
    ? '<path d="M0 22q40 34 80 0t80 0 80 0 80 0" stroke="#869ea5" stroke-width="2" fill="none"/><path d="M0 58h320M0 94h320" stroke="#183847" stroke-width="1.2" opacity=".55"/>'
    : room === 'bakery'
    ? '<path d="M5 0v34M15 0v21M25 0v34M35 0v21M45 0v34M55 0v21M65 0v34M75 0v21" stroke="#cf8467" stroke-width="7"/><path d="M5 34l3 3m17-3l-2 4m22-4l2 3m18-3l-2 4" stroke="#361c28" stroke-width="1.5"/>'
    : room === 'royal'
    ? '<path d="M0 0h320v120Q267 82 270 16 160 65 50 16 51 91 0 120Z" fill="#7c3a6a" stroke="#fbd286" stroke-width="2"/><path d="M12 110l4 8m36-30l3 7m212-7l-3 7m38 23l-4 8" stroke="#fbd286" stroke-width="1.5"/>'
    : room === 'apothecary'
    ? '<path d="M112 34h110M112 64h110M112 94h110" stroke="#826045" stroke-width="4"/><g stroke="#1b2624" stroke-width=".9"><rect x="122" y="20" width="9" height="14" rx="2" fill="#e5a957"/><rect x="136" y="23" width="8" height="11" rx="2" fill="#7ebcb0"/><rect x="152" y="18" width="10" height="16" rx="2" fill="#b77fa3"/><rect x="186" y="22" width="10" height="12" rx="2" fill="#d9c679"/><rect x="128" y="48" width="11" height="16" rx="2" fill="#78b89c"/><rect x="148" y="51" width="9" height="13" rx="2" fill="#e09c5a"/><rect x="192" y="49" width="12" height="15" rx="2" fill="#89a8c4"/><rect x="122" y="79" width="10" height="15" rx="2" fill="#c78d6b"/><rect x="176" y="78" width="11" height="16" rx="2" fill="#9bc775"/></g><path d="M236 62h24m-12-8v22" stroke="#d9b26a" stroke-width="1.5"/><path d="M232 68l4-6 4 6Zm16 0l4-6 4 6Z" fill="#e5c17d"/>'
    : room === 'vault'
    ? '<path d="M110 135V62a34 34 0 0 1 68 0v73M194 135V62a34 34 0 0 1 68 0v73" fill="#0d0a14" fill-opacity=".42" stroke="#6f6478" stroke-width="3"/><path d="M124 72v58m18-62v62m18-58v58M208 72v58m18-62v62m18-58v58" stroke="#474052" stroke-width="1.5"/><path d="M114 96h60m24 0h60" stroke="#857891" stroke-width="2"/><circle cx="144" cy="48" r="3" fill="#c9d6e8" opacity=".45"/><circle cx="228" cy="48" r="3" fill="#c9d6e8" opacity=".45"/>'
    : room === 'parlour'
    ? '<path d="M0 0h78Q54 58 24 126L0 135ZM320 0h-78Q266 58 296 126l24 9Z" fill="#5e2038" stroke="#d6a57c" stroke-width="1.5"/><path d="M120 42h80v64h-80Z" fill="#2d1725" stroke="#c99c72" stroke-width="2.5"/><path d="M132 54h56v40h-56Z" fill="#4f3344" opacity=".45"/><path d="M140 62l16-8m-12 20l26-14" stroke="#f5d9c6" stroke-width="1" opacity=".28"/><path d="M18 112q20 6 38-2m208 2q20 6 38-2" stroke="#e6c08a" stroke-width="2" fill="none"/>'
    : room === 'study'
    ? '<rect x="112" y="24" width="118" height="90" fill="#2a1a12" stroke="#7d5938" stroke-width="3"/><path d="M112 52h118M112 82h118" stroke="#6E4D31" stroke-width="3"/><g fill="#8c303a" stroke="#1c110b" stroke-width=".8"><rect x="120" y="30" width="9" height="22"/><rect x="132" y="34" width="8" height="18" fill="#3a6354"/><rect x="144" y="28" width="10" height="24" fill="#c9a25c"/><rect x="168" y="32" width="12" height="20" fill="#5e4066"/><rect x="124" y="58" width="10" height="24" fill="#4f6678"/><rect x="140" y="62" width="9" height="20"/><rect x="184" y="60" width="12" height="22" fill="#b88842"/></g>'
    : room === 'nursery'
    ? '<path d="M0 0h320v120H0Z" fill="#222d4a" opacity=".25"/><g fill="#ffe8a3" opacity=".55"><circle cx="130" cy="30" r="2"/><circle cx="170" cy="24" r="1.6"/><circle cx="210" cy="38" r="2.2"/><circle cx="152" cy="54" r="1.5"/><circle cx="236" cy="26" r="1.8"/></g><path d="M132 18q28 24 56 0t56 0" fill="none" stroke="#9aa8cc" stroke-width="1.5" stroke-dasharray="4 3"/>'
    : room === 'lobby'
    ? '<path d="M118 0h84v135h-84Z" fill="#3d0f1a" stroke="#c99e4e" stroke-width="2"/><path d="M128 18h64v98h-64Z" fill="#521626" stroke="#e3b85d" stroke-width="1.2"/><path d="M112 135l48-18 48 18" fill="#7d1f34" stroke="#e3b85d" stroke-width="1.5"/><path d="M160 0v22M148 22h24" stroke="#e3b85d" stroke-width="2"/>'
    : room === 'greenhouse'
    ? '<path d="M98 135V46a62 46 0 0 1 124 0v89" fill="#9bc7b4" fill-opacity=".14" stroke="#6d966c" stroke-width="2.6"/><path d="M160 0v135M128 14v121M192 14v121M98 58h124M98 92h124" stroke="#517854" stroke-width="1.6"/><path d="M118 135q6-28 22-36q-10 22-10 36ZM202 135q-6-26-24-32q12 20 12 32Z" fill="#4f8252"/>'
    : room === 'observatory'
    ? '<path d="M0 100Q160-10 320 100" fill="none" stroke="#6c73a8" stroke-width="3"/><circle cx="160" cy="48" r="38" fill="none" stroke="#ffe6a3" stroke-width="1" stroke-dasharray="4 4" opacity=".45"/><g fill="#fff1bd"><circle cx="136" cy="36" r="2"/><circle cx="182" cy="30" r="1.8"/><circle cx="168" cy="60" r="1.4"/><circle cx="198" cy="54" r="2.2"/><circle cx="122" cy="66" r="1.5"/></g><path d="M136 36L182 30L198 54L168 60Z" fill="none" stroke="#c9d6ff" stroke-width=".9" opacity=".5"/>'
    : room === 'library'
    ? '<path d="M110 18h120M110 52h120M110 86h120M110 120h120" stroke="#7d5336" stroke-width="3.5"/><path d="M198 16l22 124M212 16l22 124" stroke="#c99e4e" stroke-width="2.4"/><path d="M202 38h14M206 60h14M210 82h14M214 104h14" stroke="#c99e4e" stroke-width="1.6"/>'
    : room === 'stagebox'
    ? '<path d="M0 0h96Q64 62 0 116ZM320 0h-96Q256 62 320 116Z" fill="#7d1428" stroke="#e3b85d" stroke-width="2"/><path d="M0 10q80 34 160 0q80 34 160 0" fill="none" stroke="#e3b85d" stroke-width="2.2"/><path d="M118 46h84v56h-84Z" fill="#300a14" stroke="#c99e4e" stroke-width="1.8"/>'
    : room === 'chambers'
    ? '<rect x="116" y="28" width="42" height="72" fill="#1e212b" stroke="#6e7385" stroke-width="2"/><rect x="166" y="28" width="42" height="72" fill="#1e212b" stroke="#6e7385" stroke-width="2"/><rect x="216" y="28" width="42" height="72" fill="#1e212b" stroke="#6e7385" stroke-width="2"/><path d="M126 42h22m-22 12h16m28-12h22m-22 12h18" stroke="#c4b59d" stroke-width="1" opacity=".45"/>'
    : '<path d="M0 10h320M0 13l40 25M320 13l-40 25" stroke="#754f56" stroke-width="10"/><path d="M12 10h44m140 0h72M3 14l28 18" stroke="#472d36" stroke-width="1.4" opacity=".6"/><path d="M278 15q22 18 42 4m-32-4q12 24 32 18" fill="none" stroke="#c8b8d6" stroke-width=".9" opacity=".35"/>';
  return '<div class="wd-scene" aria-hidden="true"><svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice">' +
    '<defs>' +
    '<linearGradient id="'+uid+'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+top+'"/><stop offset="1" stop-color="'+bottom+'"/></linearGradient>' +
    '<radialGradient id="'+uid+'glow" cx="80%" cy="30%" r="48%"><stop offset="0" stop-color="'+light+'" stop-opacity=".36"/><stop offset=".5" stop-color="'+light+'" stop-opacity=".1"/><stop offset="1" stop-color="'+light+'" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="'+uid+'vig" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#090611" stop-opacity=".46"/><stop offset=".5" stop-color="#090611" stop-opacity="0"/><stop offset="1" stop-color="#090611" stop-opacity=".46"/></linearGradient>' +
    '</defs>' +
    '<path fill="url(#'+uid+'bg)" d="M0 0h320v160H0Z"/>' +
    '<path fill="'+bottom+'" opacity=".48" d="M0 37h320v123H0Z"/>' +
    '<path d="M0 104h320v35H0Z" fill="#0d0814" opacity=".28"/>' +
    '<path d="M0 104h320M0 108h320" stroke="'+trim+'" stroke-width="1.2" opacity=".42"/>' +
    '<path d="M125 37v102m70-102v102M40 108v30m45-30v30m150-30v30m45-30v30" stroke="#160f1e" stroke-width="1.2" opacity=".28"/>' +
    '<path d="M35 109V66a26 26 0 1 1 52 0v43Z" fill="'+trim+'" stroke="'+light+'" stroke-width="3"/>' +
    '<path d="M55 52a14 14 0 1 0 18 18q-18 0-18-18Z" fill="'+light+'"/>' +
    '<path d="M61 41v68M39 75h44M26 111h69M0 135h320" stroke="'+bottom+'" stroke-width="4"/>' +
    '<path d="M38 66l8 9m22 18l9 7" stroke="'+bottom+'" stroke-width="1.2" opacity=".55"/>' +
    '<circle cx="257" cy="48" r="24" fill="'+light+'" opacity=".14"/>' +
    '<path fill="'+light+'" d="M257 0v30l6 5v17h-12V35l6-5V0ZM101 43l2 6 4 2-4 1-2 6-2-6-4-1 4-2Z"/>' +
    '<path d="M251 35h12m-12 17h12" stroke="#26192c" stroke-width="1.6"/>'+
    ornament+backdrop+
    '<path fill="url(#'+uid+'glow)" d="M0 0h320v160H0Z"/>' +
    '<path fill="url(#'+uid+'vig)" d="M0 0h320v160H0Z"/>' +
    (backdrop ? '' : '<path d="M0 139h320v21H0Z" fill="'+trim+'"/>' +
    '<path d="M0 142h320M110 142l-12 18m112-18 12 18" stroke="'+light+'" stroke-width="2"/>' +
    '<path d="M22 151h64m58 4h52m64-7h42" stroke="#26192c" stroke-width="1.1" opacity=".28"/>')+'</svg>'+
    (item ? furnitureIcon(item) : '')+'</div>';
}
function furnitureIcon(id) {
  return '<svg class="wd-furniture" aria-hidden="true" viewBox="0 0 60 60" stroke="#26192c" stroke-width="1.6" stroke-linejoin="round">'+furniture[id]+'</svg>';
}

export function itemIcon(slot, id) {
  if (!id || !Object.hasOwn(pieces,slot) || !Object.hasOwn(pieces[slot],id)) return '';
  if (slot === 'room') return roomScene({ room: id });
  if (slot === 'furniture') return furnitureIcon(id);
  const views = { hat:'-24 -23 48 41', wear:'-27 -9 54 36', charm:'-17 -14 34 28', aura:'-48 -35 96 70', mark:'-8 -6 16 12' };
  return '<svg aria-hidden="true" viewBox="'+views[slot]+'" stroke="#361e33" stroke-width="1.5" stroke-linejoin="round">'+pieces[slot][id]+'</svg>';
}

// Explicit per-body tailoring table so every hat, coat, and charm conforms to
// the silhouette of each creature body plan.
export const BODY_FIT = {
  teddy:    { hat:{x:0,y:-33,s:.94}, wear:{x:0,y:9,w:.91,h:1.04}, charm:{x:0,y:18,s:.65} },
  hare:     { hat:{x:0,y:-28,s:.76}, wear:{x:0,y:9,w:.79,h:1.12}, charm:{x:0,y:18,s:.59} },
  pear:     { hat:{x:0,y:-31,s:0.95},   wear:{x:0,y:6,w:.88,h:1.12},   charm:{x:0,y:17,s:.68} },
  tower:    { hat:{x:1,y:-37,s:.74},   wear:{x:.5,y:-8,w:.88,h:1.45},     charm:{x:.5,y:-3,s:.62} },
  lump:     { hat:{x:3,y:-31,s:.86,r:5}, wear:{x:-2,y:14.5,w:1.30,h:1.02}, charm:{x:-1,y:18.5,s:.66} },
  bulb:     { hat:{x:0,y:-38,s:.94},   wear:{x:0,y:11,w:.62,h:1.18},      charm:{x:0,y:15.5,s:.54} },
  bean:     { hat:{x:4,y:-35,s:.82,r:8}, wear:{x:-7,y:2,w:1.15,h:1.45,r:8}, charm:{x:-5,y:8.5,s:.62} },
  slug:     { hat:{x:-6,y:-6.5,s:.82,r:-6}, wear:{x:-6,y:25,w:1.24,h:.72}, charm:{x:-8,y:28.5,s:.58} },
  spindle:  { hat:{x:0,y:-41,s:0.65}, wear:{x:0,y:-12,w:.84,h:1.52},     charm:{x:0,y:-5,s:.56} },
  gown:     { hat:{x:0,y:-33.5,s:.86}, wear:{x:0,y:1,w:1.24,h:1.62},      charm:{x:0,y:6.5,s:.68} },
  tuft:     { hat:{x:0,y:-27,s:0.98}, wear:{x:0,y:11,w:.91,h:.92},   charm:{x:0,y:20,s:.64} },
  stack:    { hat:{x:0,y:-39,s:0.8}, wear:{x:0,y:-6,w:1.32,h:1.62},    charm:{x:0,y:2,s:.68} },
  carapace: { hat:{x:0,y:-25,s:.78},   wear:{x:0,y:23,w:1.38,h:.53},    charm:{x:0,y:28,s:.48} },
  grub:     { hat:{x:0,y:-40,s:0.75}, wear:{x:0,y:-8,w:.96,h:1.39},     charm:{x:0,y:1,s:.58} },
  shard:    { hat:{x:0,y:-34,s:0.75},   wear:{x:0,y:-5,w:1.12,h:1.33},     charm:{x:0,y:3,s:.62} },
  urn:      { hat:{x:0,y:-26,s:0.84}, wear:{x:0,y:5,w:.79,h:1.04},        charm:{x:0,y:18,s:.54} },
  sprout:   { hat:{x:0,y:-21,s:0.92},   wear:{x:0,y:19,w:.95,h:0.77},      charm:{x:0,y:24,s:.43} },
  owlet:    { hat:{x:0,y:-21.5,s:.76}, wear:{x:0,y:14,w:1.32,h:1.04},     charm:{x:0,y:18,s:.66} },
};

// On low and round bodies the garment rises at the shoulders and opens
// around the cheeks. Keep the centre clear for even the largest mouth pose.
const shortCuts = {
  teddy: [16, 5, 8], hare: [13, 5, 7],
  sprout: [23, 9, 10], carapace: [34, 15, 13], slug: [25, 15, 8],
  urn: [13, 4, 7], tuft: [18, 6, 8], pear: [15, 4, 7],
  lump: [31, 10, 11], owlet: [29, 10, 12],
};

function fittedCoat(body, fit, id) {
  const cloth = coats[id];
  const front = group('wear', fit.x, fit.y, fit.w, fit.h, cloth, fit.r || 0);
  if (!shortCuts[body]) return front;
  const [radius, rise, inset] = shortCuts[body];
  const [base, lining] = cloth.match(/#[0-9a-f]{6}/ig) || [];
  const side = `<path d="M-4 5 Q-${radius - 5} 4 -${radius} -${rise} L-${radius + 4} 12 -4 14Z" fill="${base || '#392842'}"/>
    <path d="M-${radius} -${rise} Q-${inset + 5} 1 -3 3 L-${inset} 9 -${radius - 4} 2 -${radius - 8} 0Z" fill="${lining || '#d7ad8b'}"/>
    <path d="M-${radius-2} -${rise-5} Q-${inset+5} 3 -6 4" fill="none" stroke="#ffeece" stroke-width="1" stroke-dasharray="1 2"/>`;
  return `<g class="wd-lapels" transform="translate(${fit.x} ${fit.y})" stroke-width="1.1">${side}<g transform="scale(-1 1)">${side}</g></g>` + front;
}

let clipSeq = 0;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const group = (name, x, y, sx, sy, part, rot = 0) =>
  '<g class="wd-' + name + '" transform="translate(' + x + ' ' + y + ')' + (rot ? ' rotate(' + rot + ')' : '') + ' scale(' + sx + ' ' + sy + ')">' + part + '</g>';

// Small, local corrections for individual sketches and generated residents.
export function safeFitting(raw) {
  const result = {};
  for (const key of ['hatX','hatY','coatX','coatY','width']) {
    if (Number.isFinite(raw?.[key])) result[key] = clamp(Math.round(raw[key]), -20, 20);
  }
  if (['bounce','float','snoop'].includes(raw?.motion)) result.motion = raw.motion;
  if (raw?.ink==='original') result.ink='original';
  return result;
}
function tailored(base, raw) {
  const {hatX=0,hatY=0,coatX=0,coatY=0,width=0} = safeFitting(raw);
  return {
    ...base,
    hat: {...base.hat,x:base.hat.x+hatX,y:base.hat.y+hatY},
    wear: {...base.wear,x:base.wear.x+coatX,y:base.wear.y+coatY,w:base.wear.w*(1+width/50)},
    charm: {...base.charm,x:base.charm.x+coatX,y:base.charm.y+coatY},
  };
}

function handDrawnFit(art) {
  const frame = drawingFrame(art?.bounds);
  const height = frame ? art.bounds.height * frame.scale * 100 : 84;
  const width = frame ? art.bounds.width * frame.scale * 100 : 70;
  const hatS = clamp(width / 58, 0.55, 0.95);
  const wearY = 47 - height * 0.34;
  const wearW = clamp(width / 48, 0.55, 1.15);
  const wearH = clamp(height / 76, 0.65, 1.15);
  let markX = 0;
  let cheekY = 47 - height * 0.52;
  let markEdge = width * 0.22;
  const eyeStamp = frame && Array.isArray(art?.stamps)
    ? art.stamps.find(s => s && (s.kind === 'eyes' || s.kind === 'bigeye' || s.kind === 'deadeyes' || s.kind === 'glower' || s.kind === 'wonder') && Number.isFinite(s.x) && Number.isFinite(s.y))
    : null;
  if (eyeStamp) {
    const sx = (frame.left + (eyeStamp.x / CANVAS_SIZE) * frame.scale) * 100 - 50;
    const sy = (frame.top + (eyeStamp.y / CANVAS_SIZE) * frame.scale) * 100 - 50;
    markX = clamp(sx, -22, 22);
    cheekY = clamp(sy + Math.max(5, (eyeStamp.size || 24) * frame.scale * 0.22), 47 - height + 10, 40);
    markEdge = clamp((eyeStamp.size || 24) * frame.scale * 0.26, 7, width * 0.3);
  }
  if (eyeStamp) {
    const drop = clamp(cheekY + 4 - wearY, 0, height * .22);
    return { hat:{x:markX*.55,y:47-height+4,s:hatS},
      wear:{x:markX*.4,y:wearY+drop,w:wearW,h:Math.min(wearH, (47-wearY-drop)/25)},
      charm:{x:markX*.4,y:wearY+drop+4*wearH,s:Math.min(wearW,wearH)*.7},
      mark:{x:markX,y:cheekY,edge:markEdge,size:clamp(width/46,.7,1.35)} };
  }
  return {
    hat: { x: 0, y: 47 - height + 4, s: hatS },
    wear: { x: 0, y: wearY, w: wearW, h: wearH },
    charm: { x: 0, y: wearY + 5.5 * wearH, s: Math.min(wearW, wearH) * 0.78 },
    mark: { x: markX, y: cheekY, edge: markEdge, size: clamp(Math.min(width / 46, height / 40), 0.7, 1.35) },
  };
}

// Match the creature renderer's hip, torso, and lean transforms so clothes
// breathe and walk in lockstep with .cr-torso. Hand drawings use the measured
// visible ink box (and placed eye stamps when present).
export function wardrobeSVG(raw, art, standalone = false) {
  const look = safeLook(raw);
  if (!look.hat && !look.wear && !look.charm && !look.aura && !look.mark) return '';
  const c = art?.creature && normalizeCreature(art.creature);
  const body = c && BODIES[c.body];
  const auraLayer = look.aura ? auras[look.aura] : '';
  if (body) {
    const fit = tailored(BODY_FIT[body.id] || BODY_FIT.pear, art.fitting);
    const eyes = body.anchors.eyes;
    const small = body.tags.includes('smallFace');
    const markSize = eyes.scale * (small ? 0.76 : 0.96);
    const markEdge = eyes.spread * c.tune.eyeSpread * (small ? 1.02 : 1.28);
    const markY = eyes.y + (small ? 6.4 : 7.0) * eyes.scale;
    const markingsLayer = look.mark
      ? [-1, 1].map(side => group('mark', eyes.x + side * markEdge, markY, side * markSize, markSize, markings[look.mark])).join('')
      : '';
    const wearLayer = look.wear ? fittedCoat(body.id, fit.wear, look.wear) : '';
    const hatLayer = look.hat ? group('hat', fit.hat.x, fit.hat.y, fit.hat.s, fit.hat.s, hats[look.hat], fit.hat.r || 0) : '';
    const charmLayer = look.charm ? group('charm', fit.charm.x, fit.charm.y, fit.charm.s, fit.charm.s, charms[look.charm]) : '';
    const stretch = torsoScaleFor(c);
    const clipId = standalone ? 'wdprint' : 'wdc' + (++clipSeq);
    return '<svg xmlns="http://www.w3.org/2000/svg" class="wd-overlay" aria-hidden="true" viewBox="-72 -72 144 144" width="480" height="480">' +
      '<defs><clipPath id="' + clipId + '"><path d="' + body.path + '"/></clipPath></defs>' +
      '<g transform="translate(0 -40) scale(1 ' + stretch + ') translate(0 40)">' +
      auraLayer +
      '<g class="cr-torso" transform="rotate(' + c.tune.lean + ' 0 ' + BASELINE + ')">' +
      '<g class="wd-attire" stroke="#241421" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">' +
      (markingsLayer || wearLayer ? '<g clip-path="url(#' + clipId + ')">' + markingsLayer + wearLayer + '</g>' : '') +
      hatLayer + charmLayer +
      '</g></g></g></svg>';
  }
  const fit = tailored(handDrawnFit(art), art?.fitting);
  const markingsLayer = look.mark
    ? [-1, 1].map(side => group('mark', fit.mark.x + side * fit.mark.edge, fit.mark.y, side * fit.mark.size, fit.mark.size, markings[look.mark])).join('')
    : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" class="wd-overlay" aria-hidden="true" viewBox="-50 -50 100 100" width="480" height="480">' +
    '<g class="wd-attire" stroke="#241421" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">' +
    auraLayer + markingsLayer +
    (look.hat ? group('hat', fit.hat.x, fit.hat.y, fit.hat.s, fit.hat.s, hats[look.hat]) : '') +
    (look.wear ? group('wear', fit.wear.x, fit.wear.y, fit.wear.w, fit.wear.h, coats[look.wear]) : '') +
    (look.charm ? group('charm', fit.charm.x, fit.charm.y, fit.charm.s, fit.charm.s, charms[look.charm]) : '') +
    '</g></svg>';
}
