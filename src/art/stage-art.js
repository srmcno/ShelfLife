// Two contact sheets. The narrow inset keeps the neighbouring scenes out
// of view even when a fractional phone scale filters across a cell boundary.
const sets = ['crumb-observatory','small-haunting','button-republic','drawer-rain',
  'unbirthday','midnight-post','spoon-opera','drawer-dragon'];
const rooms = ['drawer','fridge','cupboard','attic','apothecary','nursery','library','parlour'];

export function paintedSet(key,width,height) {
  const theatre=sets.includes(key);
  const slot=(theatre ? sets : rooms).indexOf(key);
  if (slot < 0) return '';
  const x=627*(slot%2)+4, y=Math.round(313.5*Math.floor(slot/2))+4;
  return `<svg class="stage-paint" width="${width}" height="${height}" viewBox="${x} ${y} 619 305" overflow="hidden" preserveAspectRatio="xMidYMid slice"><image href="assets/stages/${theatre?'theatre':'house'}.webp" width="1254" height="1254"/></svg>`;
}

// Spots are in the 360 x 168 stage. The actor's reactions, glints and dust
// stay separate from the painted set, including in the low-motion version.
const marks = {
  'crumb-observatory':[[305,30],[226,46],[176,39]],
  'small-haunting':[[147,64],[180,110],[296,93]],
  'button-republic':[[322,17],[269,138],[304,68]],
  'drawer-rain':[[263,32],[124,83],[234,111]],
  unbirthday:[[178,23],[300,14],[334,129]],
  'midnight-post':[[248,123],[300,53],[248,124]],
  'spoon-opera':[[90,12],[293,49],[184,111]],
  'drawer-dragon':[[173,104],[305,71],[235,105]]
};
export function cue(key, beat, uid) {
  const [x,y]=marks[key][beat]||marks[key][0];
  const motes=[[108,57],[126,88],[177,24],[307,89],[236,39],[156,101],[75,28]];
  let effect='';
  if(key==='drawer-rain') {
    effect='<g stroke="#cdf9f3" stroke-linecap="round" opacity=".6">'+
      Array.from({length:14},(_,i)=>`<path class="theatre-rain" style="animation-delay:-${i*.13}s" d="M${194+i*8} ${50+(13*i)%45}l-1 7"/>`).join('')+'</g>';
  } else if(key==='small-haunting') {
    effect='<g class="esg-float" opacity=".84" fill="#d2faeb"><path d="M206 70q0-17 11-15q8 2 7 12q-2 13 6 11q-8 8-15 1l-4 3q-7-5-5-12"/><circle cx="210" cy="65" r="2" fill="#422837"/><circle cx="217" cy="64" r="2" fill="#422837"/></g>';
  } else if(key==='spoon-opera' && beat===1) {
    effect='<path class="esg-float" fill="#fbd588" d="M269 45v20q-8 0-7 5q3 5 10-1V50l11-3v12q-9 0-8 6q4 5 11-1V40Z"/>';
  } else if(key==='drawer-dragon' && beat===1) {
    effect='<path class="esg-float" d="M292 78q-16 -6 -27 5t-27 3q4 -17 -11 -13t-24 16" stroke="#d9b4eb" opacity=".72" stroke-width="2.2" fill="none"/>';
  }
  return `<g pointer-events="none">${effect}<circle cx="${x}" cy="${y}" r="28" fill="url(#${uid}cue)"/>
    <g transform="translate(${x} ${y})"><path class="theatre-glint" fill="#fff9cd" d="M0 -7L1 -1L6 0L1 1L0 7L-1 1L-6 0L-1 -1Z"/></g>
    ${motes.map(([mx,my],i)=>`<circle class="theatre-dust" style="animation-delay:-${i*1.4}s" cx="${mx}" cy="${my}" r="${i%2?.65:1.15}" fill="#ffe8b7" opacity=".61"/>`).join('')}</g>`;
}
