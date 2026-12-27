// Bespoke wide storybook diorama backdrops for the Adventures theatre sheet.
// Every render scopes its gradient IDs so a hub banner and open sheet never
// collide inside the same document.
import { paintedSet, cue } from './stage-art.js';
let stageSerial = 0;

const STAGE_PALETTES = {
  'crumb-observatory': { sky: ['#141838', '#2a224d'], floor: '#442b23', glow: '#f8d284' },
  'small-haunting': { sky: ['#1b2338', '#33243f'], floor: '#472a28', glow: '#b6ebd9' },
  'button-republic': { sky: ['#263a3d', '#1c2836'], floor: '#4c342b', glow: '#f5ce82' },
  'drawer-rain': { sky: ['#192f3d', '#24304a'], floor: '#3d2a24', glow: '#9cd8e8' },
  unbirthday: { sky: ['#3d1d34', '#211428'], floor: '#4d2f23', glow: '#ffd98f' },
  'midnight-post': { sky: ['#2b1e30', '#181429'], floor: '#442b21', glow: '#f2bc7c' },
  'spoon-opera': { sky: ['#4d1323', '#1c0b16'], floor: '#3e231c', glow: '#ffe1a3' },
  'drawer-dragon': { sky: ['#301c2d', '#1a111f'], floor: '#4a2e22', glow: '#ffb873' }
};

const SCENES = {
  'crumb-observatory': (uid, g) => `
    <g stroke="#d8c3a5" stroke-width=".7" opacity=".32" fill="none">
      <path d="M0 0L84 62M0 32L76 64M38 0L80 62M16 0Q32 24 62 18M4 18Q28 40 68 38"/>
    </g>
    <g fill="#fff1c4" opacity=".82">
      <circle cx="52" cy="24" r="1.5"/><circle cx="118" cy="18" r="1.2"/><circle cx="204" cy="28" r="1.8"/>
      <circle cx="268" cy="20" r="1.3"/><circle cx="316" cy="36" r="1.6"/><circle cx="242" cy="54" r="1.1"/>
      <circle cx="88" cy="48" r="1.2"/><circle cx="152" cy="44" r="1.4"/>
    </g>
    <ellipse cx="222" cy="56" rx="84" ry="22" transform="rotate(-14 222 56)" fill="none" stroke="${g}" stroke-width="1.2" stroke-dasharray="4 4" opacity=".68"/>
    <ellipse cx="222" cy="56" rx="54" ry="14" transform="rotate(18 222 56)" fill="none" stroke="#a6c4d4" stroke-width=".9" stroke-dasharray="2 4" opacity=".48"/>
    <g class="esg-float">
      <path d="M214 48l12-4 10 9-3 13-13 6-12-9Z" fill="#e6b665" stroke="#201529" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="220" cy="55" r="1.8" fill="#9c6c2d"/><circle cx="228" cy="60" r="1.5" fill="#9c6c2d"/>
      <path d="M236 52l22-8M238 59l16-3" stroke="${g}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
    </g>
    <g transform="translate(274 74)">
      <path d="M18 32L4 66M18 32L20 68M18 32L36 66" stroke="#201529" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M18 32L4 66M18 32L20 68M18 32L36 66" stroke="#9e7448" stroke-width="2" stroke-linecap="round"/>
      <g transform="rotate(-32 18 26)">
        <rect x="-12" y="18" width="44" height="14" rx="2" fill="#cfa056" stroke="#201529" stroke-width="1.8"/>
        <rect x="26" y="15" width="10" height="20" rx="2" fill="#f0d088" stroke="#201529" stroke-width="1.6"/>
        <ellipse cx="36" cy="25" rx="4" ry="9" fill="#96d6de" stroke="#201529" stroke-width="1.4"/>
      </g>
    </g>
    <path d="M0 128Q180 118 360 128V168H0Z" fill="url(#${uid}fl)"/>
    <path d="M0 132H360M82 132L40 168M278 132L320 168" stroke="#1c0e0a" stroke-width="1.4" opacity=".4"/>
    <ellipse cx="294" cy="140" rx="26" ry="5" fill="#12090c" opacity=".36"/>
  `,
  'small-haunting': (uid, g) => `
    <path d="M242 20h66v108h-66Z" fill="#2a1d32" stroke="#856548" stroke-width="3"/>
    <path d="M250 28h50v92h-50Z" fill="#191326" stroke="#c99e5b" stroke-width="1"/>
    <path d="M275 68a8 8 0 1 0-4 14v12h8V82a8 8 0 0 0-4-14Z" fill="${g}" opacity=".85"/>
    <path d="M275 68v26" stroke="#191326" stroke-width="1" opacity=".2"/>
    <g class="esg-float">
      <path d="M214 58c-3-22 28-28 30-9l5 16-7-2-6 5-7-3-7 5Z" fill="#d7f5e8" stroke="#201529" stroke-width="1.6" stroke-linejoin="round" opacity=".92"/>
      <circle cx="222" cy="54" r="1.8" fill="#201529"/><circle cx="232" cy="53" r="1.8" fill="#201529"/>
      <path d="M214 70l24-2" stroke="#ffffff" stroke-width="1.2" opacity=".5"/>
    </g>
    <g transform="translate(36 0)">
      <path d="M12 0V42" stroke="#c99e5b" stroke-width="2"/>
      <path d="M-2 58c4-10 4-19 14-20s10 10 14 20l4 5H-6Z" fill="#e6be6c" stroke="#201529" stroke-width="1.7"/>
      <circle cx="12" cy="65" r="3.4" fill="#a83b4e" stroke="#201529" stroke-width="1.4"/>
    </g>
    <path d="M0 126H360V168H0Z" fill="url(#${uid}fl)"/>
    <g transform="translate(188 106)">
      <path d="M0 14l64-12 42 16-66 16Z" fill="#ebd7b4" stroke="#201529" stroke-width="1.8"/>
      <path d="M0 14l40 20v16L0 29Z" fill="#9c4254" stroke="#201529" stroke-width="1.8"/>
      <path d="M40 34l66-16v15l-66 17Z" fill="#702c3d" stroke="#201529" stroke-width="1.8"/>
      <path d="M18 14q12-12 24-4l8 6-20 6Z" fill="#fff4e0" stroke="#201529" stroke-width="1.4"/>
      <path d="M36 20l30-8 26 8-36 12Z" fill="#6b4b75" stroke="#201529" stroke-width="1.5"/>
    </g>
  `,
  'button-republic': (uid, g) => `
    <path d="M0 90Q180 76 360 90V128H0Z" fill="#2c4447"/>
    <g fill="#f5e9cf" opacity=".2">
      <circle cx="54" cy="34" r="14"/><circle cx="308" cy="40" r="18"/><circle cx="182" cy="24" r="8"/>
    </g>
    <path d="M18 118Q120 82 198 112T344 106" fill="none" stroke="#c43b4e" stroke-width="2.6" stroke-dasharray="6 4"/>
    <g transform="translate(188 80)">
      <ellipse cx="52" cy="54" rx="68" ry="22" fill="#201529" opacity=".32"/>
      <ellipse cx="52" cy="48" rx="64" ry="20" fill="#e8dec6" stroke="#201529" stroke-width="2.2"/>
      <ellipse cx="52" cy="46" rx="48" ry="13" fill="none" stroke="#9e8c72" stroke-width="1.8"/>
      <circle cx="36" cy="44" r="4.5" fill="#261829"/><circle cx="68" cy="44" r="4.5" fill="#261829"/>
      <circle cx="44" cy="52" r="4.2" fill="#261829"/><circle cx="60" cy="52" r="4.2" fill="#261829"/>
      <path d="M52 44V-12" stroke="#5e3e29" stroke-width="3"/>
      <path d="M52 -12L86 0L52 12Z" fill="#c43b4e" stroke="#201529" stroke-width="1.6"/>
      <circle cx="66" cy="0" r="4" fill="${g}"/>
    </g>
    <g transform="translate(22 36)">
      <rect x="0" y="0" width="38" height="48" rx="4" fill="#3a6b68" stroke="#201529" stroke-width="1.7"/>
      <circle cx="19" cy="21" r="9" fill="none" stroke="#f0d998" stroke-width="1.2"/>
      <path d="M12 37h14" stroke="#f0d998" stroke-width="2"/>
    </g>
    <path d="M0 128H360V168H0Z" fill="url(#${uid}fl)"/>
    <path d="M0 134H360" stroke="#7d5943" stroke-width="1.2" opacity=".45"/>
  `,
  'drawer-rain': (uid, g) => `
    <rect x="16" y="14" width="328" height="122" rx="4" fill="#2e211b" stroke="#6b4a36" stroke-width="4"/>
    <rect x="28" y="24" width="304" height="102" fill="#1b2c3b" stroke="#150d0c" stroke-width="2"/>
    <g class="esg-float">
      <path d="M188 52c-16 0-22-18-6-26 6-18 32-18 38-4 18-4 28 16 14 26 6 10-8 14-20 12-10 4-22 2-26-8Z" fill="#d8e6ed" stroke="#201529" stroke-width="1.8"/>
    </g>
    <g stroke="${g}" stroke-width="1.5" stroke-linecap="round" opacity=".78">
      <line x1="186" y1="68" x2="180" y2="86"/><line x1="202" y1="70" x2="196" y2="90"/>
      <line x1="218" y1="68" x2="212" y2="88"/><line x1="234" y1="72" x2="228" y2="92"/>
      <line x1="194" y1="92" x2="188" y2="108"/><line x1="222" y1="94" x2="216" y2="112"/>
    </g>
    <path d="M28 116Q96 108 168 116T332 114V126H28Z" fill="#4f7e91" opacity=".72"/>
    <g transform="translate(262 92)">
      <path d="M0 18l24-22 24 22-24 10Z" fill="#f2e4c9" stroke="#201529" stroke-width="1.5"/>
      <path d="M0 18h48l-8 10H8Z" fill="#d9be94" stroke="#201529" stroke-width="1.5"/>
    </g>
    <g transform="translate(158 96) rotate(-8)">
      <rect x="0" y="0" width="24" height="32" fill="#f2e4c9" stroke="#201529" stroke-width="1.4"/>
      <path d="M5 8h14M5 14h10M5 20h12" stroke="#5e4632" stroke-width="1.1"/>
      <path d="M12 32q-6 12-10 18M12 32q8 10 12 18" fill="none" stroke="#4f8252" stroke-width="1.5"/>
    </g>
    <path d="M0 128H360V168H0Z" fill="url(#${uid}fl)"/>
    <circle cx="180" cy="148" r="7" fill="#d9ab62" stroke="#201529" stroke-width="1.6"/>
  `,
  unbirthday: (uid, g) => `
    <path d="M0 18Q64 56 120 20Q180 58 240 20Q300 56 360 18" fill="none" stroke="#e3b85d" stroke-width="1.8"/>
    <g stroke="#201529" stroke-width="1.4">
      <polygon points="36,34 52,38 42,56" fill="#c43b5e"/><polygon points="84,38 100,32 94,54" fill="#6d9c8c"/>
      <polygon points="150,38 168,40 158,60" fill="#e6be6c"/><polygon points="214,34 230,36 222,56" fill="#9c6ca8"/>
      <polygon points="274,36 292,38 282,58" fill="#c43b5e"/><polygon points="318,32 334,26 330,48" fill="#e6be6c"/>
    </g>
    <path d="M0 128H360V168H0Z" fill="url(#${uid}fl)"/>
    <g transform="translate(198 68)">
      <ellipse cx="48" cy="60" rx="54" ry="12" fill="#201529" opacity=".35"/>
      <rect x="10" y="34" width="76" height="26" rx="4" fill="#d994a4" stroke="#201529" stroke-width="2"/>
      <path d="M10 42q10 8 19 0t19 0 19 0 19 0" fill="#fff2df" stroke="#201529" stroke-width="1.5"/>
      <rect x="42" y="8" width="12" height="28" rx="2" fill="#faeed2" stroke="#201529" stroke-width="1.6"/>
      <g class="esg-flame">
        <path d="M48 -14c4 10 10 14 6 22-3 5-9 5-12 0-4-8 4-14 6-22Z" fill="${g}" stroke="#201529" stroke-width="1.5"/>
        <circle cx="48" cy="2" r="2.8" fill="#fffbe0"/>
      </g>
      <circle cx="64" cy="40" r="3" fill="#fff4e0" stroke="#201529" stroke-width="1"/>
    </g>
  `,
  'midnight-post': (uid, g) => `
    <g fill="#2b1e2e" stroke="#6e503c" stroke-width="2.2">
      <rect x="180" y="18" width="48" height="44"/><rect x="232" y="18" width="48" height="44"/>
      <rect x="284" y="18" width="48" height="44"/><rect x="180" y="66" width="48" height="44"/>
      <rect x="232" y="66" width="48" height="44"/><rect x="284" y="66" width="48" height="44"/>
    </g>
    <g fill="#e8d6b4" stroke="#201529" stroke-width="1.2">
      <rect x="190" y="34" width="28" height="18" transform="rotate(-6 204 43)"/>
      <rect x="242" y="32" width="28" height="20" transform="rotate(8 256 42)"/>
      <rect x="294" y="80" width="28" height="18" transform="rotate(-5 308 89)"/>
    </g>
    <g transform="translate(216 74) rotate(-8)" class="esg-float">
      <rect x="0" y="0" width="76" height="44" rx="2" fill="#f2e2c4" stroke="#201529" stroke-width="2"/>
      <path d="M0 0L38 26L76 0" fill="none" stroke="#6e4a36" stroke-width="1.6"/>
      <circle cx="38" cy="24" r="8" fill="#a82c42" stroke="#201529" stroke-width="1.4"/>
      <circle cx="38" cy="24" r="3" fill="${g}"/>
    </g>
    <path d="M0 128H360V168H0Z" fill="url(#${uid}fl)"/>
    <path d="M22 140q44-16 88 0" fill="none" stroke="${g}" stroke-width="2" stroke-dasharray="4 3" opacity=".6"/>
  `,
  'spoon-opera': (uid, g) => `
    <path d="M0 0h96Q62 72 0 128ZM360 0h-96Q298 72 360 128Z" fill="#7d182b" stroke="#201529" stroke-width="2"/>
    <path d="M0 10q90 36 180 0q90 36 180 0" fill="none" stroke="#e3b85d" stroke-width="3"/>
    <path d="M0 128H360V168H0Z" fill="url(#${uid}fl)"/>
    <ellipse cx="242" cy="134" rx="48" ry="11" fill="#e8e2d8" stroke="#201529" stroke-width="1.8"/>
    <g transform="translate(242 84)">
      <path d="M0 46V-6" stroke="#c4cfd4" stroke-width="5" stroke-linecap="round"/>
      <path d="M0 46V-6" stroke="#eef4f7" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="0" cy="-18" rx="14" ry="20" fill="#d8e2e8" stroke="#201529" stroke-width="2"/>
      <ellipse cx="-4" cy="-22" rx="4" ry="9" fill="#ffffff" opacity=".7"/>
    </g>
    <g class="esg-float" fill="${g}" stroke="#201529" stroke-width="1.2">
      <path d="M192 42v18q-8-3-8 3t9 0V46l12-4v14q-8-3-8 3t9 0V36Z"/>
      <path d="M276 34v14q-7-2-7 3t8 0V31l9 3v5l-9-3"/>
    </g>
    <g transform="translate(294 96)">
      <path d="M0 30c0-20 34-20 34 0Z" fill="#b86a42" stroke="#201529" stroke-width="1.8"/>
      <path d="M30 16l10-10" stroke="#b86a42" stroke-width="4" stroke-linecap="round"/>
      <circle cx="17" cy="12" r="4" fill="#d99062" stroke="#201529" stroke-width="1.4"/>
    </g>
  `,
  'drawer-dragon': (uid, g) => `
    <rect x="14" y="16" width="332" height="114" rx="4" fill="#2b1b1c" stroke="#754c38" stroke-width="4"/>
    <g stroke="#201529" stroke-width="1.5">
      <rect x="284" y="80" width="22" height="44" rx="2" fill="#9e3148"/>
      <ellipse cx="295" cy="80" rx="14" ry="4" fill="#c9a25c"/>
      <rect x="312" y="92" width="18" height="32" rx="2" fill="#3a6e66"/>
      <ellipse cx="321" cy="92" rx="12" ry="3.5" fill="#c9a25c"/>
    </g>
    <g transform="translate(184 52)" class="esg-float">
      <ellipse cx="44" cy="48" rx="40" ry="26" fill="#7d7280" stroke="#201529" stroke-width="2"/>
      <circle cx="24" cy="30" r="14" fill="#8f8394" stroke="#201529" stroke-width="2"/>
      <circle cx="20" cy="28" r="3" fill="${g}" stroke="#201529" stroke-width="1"/>
      <path d="M10 34L-18 42M16 40L-14 54M56 26L84 8" stroke="#dce4e8" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="-18" cy="42" r="3.4" fill="#e6be6c" stroke="#201529" stroke-width="1.1"/>
      <circle cx="84" cy="8" r="3.4" fill="#c43b4e" stroke="#201529" stroke-width="1.1"/>
      <path d="M40 24L48 6L56 24Z" fill="#a82c42" stroke="#201529" stroke-width="1.4"/>
    </g>
    <path d="M0 128H360V168H0Z" fill="url(#${uid}fl)"/>
    <circle cx="176" cy="146" r="10" fill="#e6d2a8" stroke="#201529" stroke-width="1.5"/>
    <circle cx="173" cy="144" r="1.4" fill="#201529"/><circle cx="179" cy="144" r="1.4" fill="#201529"/>
  `
};

export function escapadeStageSVG(episodeId, { beatIndex = 0 } = {}) {
  const key = Object.hasOwn(SCENES, episodeId) ? episodeId : 'crumb-observatory';
  const pal = STAGE_PALETTES[key];
  const uid = 'esg' + (++stageSerial) + '-';
  const spotX = beatIndex === 1 ? '62%' : beatIndex === 2 ? '50%' : '30%';
  const spotOpacity = beatIndex === 2 ? '.16' : '.09';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 168" class="esg-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
    '<defs>' +
    '<linearGradient id="' + uid + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + pal.sky[0] + '"/><stop offset="1" stop-color="' + pal.sky[1] + '"/></linearGradient>' +
    '<linearGradient id="' + uid + 'fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + pal.floor + '"/><stop offset="1" stop-color="#170e12"/></linearGradient>' +
    '<radialGradient id="' + uid + 'sp" cx="' + spotX + '" cy="58%" r="48%"><stop offset="0" stop-color="' + pal.glow + '" stop-opacity="' + spotOpacity + '"/><stop offset="1" stop-color="' + pal.glow + '" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="' + uid + 'vg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07040b" stop-opacity=".55"/><stop offset=".18" stop-color="#07040b" stop-opacity="0"/><stop offset=".82" stop-color="#07040b" stop-opacity="0"/><stop offset="1" stop-color="#07040b" stop-opacity=".55"/></linearGradient>' +
    '<radialGradient id="' + uid + 'cue"><stop stop-color="#fff6ae" stop-opacity=".46"/><stop offset="1" stop-color="#ffd162" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="360" height="168" fill="url(#' + uid + 'bg)"/>' +
    SCENES[key](uid, pal.glow) + paintedSet(key,360,168) + cue(key,beatIndex,uid) +
    '<rect width="360" height="168" fill="url(#' + uid + 'sp)"/>' +
    '<rect width="360" height="168" fill="url(#' + uid + 'vg)"/>' +
    '</svg>';
}
