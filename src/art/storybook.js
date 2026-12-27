import { illustrateSpecies, silhouettes } from './bestiary.js';
import { plushDrawing } from './plush.js';
import { paintFace, paintedLimbs } from './ink-parts.js';

// Art in the same 100-unit space as the skeleton. Keep a single set of
// editable parts. Each drawing can also be worn by a different resident.
export function storybook(c, species, col, id, rimId, mix, mount, face, generic) {
  const imp = c.body === 'urn', mouse = c.body === 'pear', moth = c.body === 'tuft';
  const P = c.parts, t = c.tune;
  const ink = mix(col.line, '#3b1426', .78);
  const sun = '#fff1bd', gold = '#ffbf48', coral = mix(col.accent, '#ff9b7e', .84);
  const warm = imp && col.body === '#F2B441';
  const base = warm ? '#ffdbab' : mix(col.body, '#ffca8b', mouse ? .28 : .12);
  const shade = warm ? '#cb8265' : mix(col.bodyDark, '#9b4642', .4);
  const light = mix(base,sun,.6), rose = mix(col.accent,'#c85653',.7);
  const url = key => `url(#${id}-${key})`;
  const fur = url('fur'), ear = url('ear'), iris = url('iris'), claw = url('claw');
  const grad = (key, a, b, d) => `<linearGradient id="${id}-${key}" x2=".32" y2="1"><stop stop-color="${a}"/><stop offset=".66" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></linearGradient>`;
  const defs = '<defs>'+grad('fur',light,base,mix(shade,base,.46))+grad('ear',coral,mix(rose,coral,.61),rose)+grad('iris', '#ff9229',gold,'#ffed8b')+grad('claw','#ffcc89','#cd7c43','#914732')+'</defs>';
  const path = (d,f=fur,w=.86,s=ink,more='') => `<path d="${d}" fill="${f}" stroke="${w?s:'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${more}/>`;
  const flat = (d,f) => path(d,f,0);
  const line = (d,w=.48,s=ink) => path(d,'none',w,s);
  const shadow = d => path(d,shade,0,ink,' opacity=".7"');
  const glint = d => line(d,.53,sun);
  const dot = (x,y,r,f=ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const group = (name,art,transform='') => `<g${name?' class="'+name+'"':''}${transform?' transform="'+transform+'"':''}>${art}</g>`;
  const at = (x,y,art,scale=1) => group('',art,`translate(${x} ${y}) scale(${scale})`);
  const set = (part,v,x,y,art,i,scale=1) => mount({part,variant:v,x,y,index:i,side:i===0?'left':i===1?'right':undefined,scale},art);
  const pair = (key,paint,reverse=false) => (reverse ? [...c.rig[key+'s']].reverse() : c.rig[key+'s']).map(({x,y,index,side,style})=>
    set(key,style,x,y,at(-x,-y,paint(side==='left'?-1:1)),index)).join('');
  const hinge = (x,y,art,k='elbow') => at(x,y,`<g class="cr-joint" data-joint="${k}">${at(-x,-y,art)}</g>`);
  const rim = d => path(d,'none',.77,'url(#'+rimId+')',' class="cr-rim"');
  const mirror = (side, art) => group('',art,`scale(${side} 1)`);
  const pupil = (x,y,r) => group('cr-pupil',dot(x,y,r)+dot(x-.36*r,y-.33*r,.21*r,sun)+dot(x+.3*r,y+.45*r,.11*r,coral));
  const pen={path,flat,line,shadow,glint,dot,group,at,mirror,rim,set,pupil,hinge,
    base,shade,light,rose,ink,ear,claw,fur,iris,sun,gold,accent:col.accent,deep:mix(col.detail,ink,.37),cream:mix(sun,'#fff7ec',.43)};
  let {arms,legs,tail,wings,top,ears,detail}=generic;
  let {eyes,mouth}=paintFace(c,species.anchors,pen,face);
  let torso='',skull='',under='',front='',features='';
  const limbs=paintedLimbs(c,pen);
  if(limbs.legs) legs=limbs.legs;
  if(limbs.arms) {
    arms='';
    front=group('an-paws',limbs.arms);
  }
  // Painted paw, with a separately hinged ankle and the sole on y=42.
  function paws(talons) {
    return pair('leg',side=>mirror(side,
      path('M4 29Q5 22 14 24Q20 27 16 34L15 37L9 39L5 34',fur,.92)
      +shadow('M4.6 29Q10 33 16 29Q16 34 11 36L8 37Z')
      +hinge(12,35,path('M8 34Q10 36 6.6 39Q5 41.8 9 41.8L23 41.8C22 36 16 36 14.6 36.4L16 33',fur,.86)
        + (talons ? [0,1,2].map(i=>at(i*4,-i*.28,path('M11 41.8Q10.5 37 14 38C15.7 38.3 16.9 40.4 17.2 42Q14.4 41 13 41.8Z',claw,.65))).reverse().join('')
          :line('M15 41.5Q15 38 12.8 37.8M19.3 41.6Q19 38 17 37.7',.66))
        +glint('M15.8 36.9Q19 36.5 20 37.8'),'knee')));
  }
  const frown = flat('M-6 1.5Q-.6 -3 5.5 1.2Q.3 -1.1 -6 1.5',ink)
    +path('M1 -.2Q2.4 -3 3.6 .2L3.9 2Q2.7 .8 1.6 1.2Z','#fff9d5',.47);
  const nose = path('M-2 -.3C-1 -2.4 2.5 -1.2 2 .05L.3 1.24Q-.6 1.43 -.94 .4Q-2.1 .65 -2 -.3Z',ear,.48)+glint('M-1.2 -.55L-.3 -.8');
  const mitten = (x,y,a=0) => group('',path('M-3.4 -.8C-5 4 -1 6 .2 4Q2 5 2.7 3Q5.4 2.6 3.7 .4C2 -3 -2.3 -4 -3.4 -.8Z',fur,.79)+line('M.2 4L-.5 2.4M2.7 3L1.8 1.6'),`translate(${x} ${y}) rotate(${a})`);
  if (imp) {
    // A high, listening ear and a bitten, folded ear have different hinges.
    if (P.ears==='none') ears =
      at(-15,-15,group('folio-high',
        path('M-1 6C-17 -3 -8 -19 -10 -33C-2 -30 8 -15 8 -5Z')
        +path('M-2 3Q-13 -6 -10 -19Q-9 -24 -10 -32C-4 -29 3 -17 2 -12C1 -3 -3 -7 -2 3Z',ear,.52)
        +flat('M-2 1Q-3 -9 -7 -7Q-5 -11 -2 -9Q0 -16 -6 -24Q7 -12 -2 1',mix(ink,rose,.68))
        +glint('M-9 -32Q-1 -25 1 -19')))
      +at(16,-14,group('folio-low',
        path('M-8 -6C1 -24 17 -19 21 -4L18 -6Q17 -2 12 -2C11 3 3 7 -4 3Z')
        +path('M-5 -7Q5 -21 11 -10Q15 -12 19 -5Q16 -5 13 -2Q8 5 1 3Z',ear,.6)
        +flat('M-4 -6Q4 -18 8 -13Q1 -13 3 -4Q2 -7 0 -6L1 1Z',rose)
        +glint('M0 -14Q9 -20 16 -12')));
    const head='M-19 -13Q-17 -24 -5 -27Q2 -29 6 -27C14 -26 21 -19 21 -9C21 .3 11 1 4 4Q1 6 -3 3C-10 .8 -18 0 -19 -8L-23 -7L-20 -10L-24 -12Z';
    skull=path(head)
      +shadow('M-18 -10Q-16 -1 -4 -1L-7 .3Q2 5 15 -1Q9 .5 3 4Q1 5 -3 2.5Q-18 0 -18 -10')
      +flat('M-17 -16Q-14 -24 -6 -25Q-11 -23 -13 -19L-13 -21Z',light)
      +rim(head)
      + (P.top==='none'? at(3,-26,group('folio-lock',path('M-3 .1Q-2 -6 -6 -9Q-2 -9 -1 -5Q0 -11 6 -8Q1 -8 .3 -4Q3 -7 7 -5Q1 -5 0 .6',fur,.62))):'')
      +glint('M-15 -20Q-12 -24 -6 -25');
    if (P.eyes==='sleepy') {
      eyes=[-1,1].map((side,i)=>set('eye',P.eyes,1.6+side*9*t.eyeSpread,-14+i*.9,mirror(-side,
        shadow('M-6.8 -1Q-1 -12 6.2 -1Q4.7 6 -2 5.8Q-6 5 -6.8 -1')
        +path('M-6.4 -1Q-3 -9 4 -2Q6 -1 6.7 -.5Q1.4 6.7 -3.7 3.6Q-6.5 2.3 -6.4 -1Z',iris,.7)
        +group('folio-glance',pupil(side===-1?-1:1.7,-.5,2.26))
        +path('M-7.2 -1.4Q-2.6 -10.7 5.8 -1.9L7 -.3Q1 -1.9 -7.2 -1.4Z',fur,.49)
        +flat('M-8.5 -2.4Q-6 -2.1 -5.3 -2.4Q.9 -2.8 7 -.3Q.8 -1.4 -6.5 -.9Z',ink)
        +group('folio-brow',flat('M-6 -5.4Q-2 -9.7 3 -5.7Q6 -3.5 6.5 -7.6Q7.6 -.7 3 -4.2Q-1 -8.5 -6 -5.4',ink))
        +line('M-4 4Q-1 6.5 3 4.1',.37,mix(shade,ink,.28)))
        +face.eye(i?'right':'left'),i,t.eyeScale)).join('');
      if(!['gape','drool','tusks','chatter'].includes(P.mouth)) features+=at(2.1,-11.6,nose);
    }
    if (P.mouth==='frown') mouth=set('mouth',P.mouth,2.7,-7.5,frown+face.mouth,undefined,t.mouthScale);
    if (['freckles','cracks'].includes(P.detail)) {
      features+=set('detail',P.detail,-13,-8,
        line('M-5 -3L-3 .6L-.7 1.2L.1 3.4L3 6.6M-1 1L2 -.5',1.05,'#a55927')
        +line('M-5 -3L-3 .6L-.7 1.2L.1 3.4L3 6.6M-1 1L2 -.5',.63,gold)
        +(P.detail==='freckles'?dot(4,1,.45,shade)+dot(6,0,.44,shade)+dot(5,2.4,.34,shade):''));
      detail='';
    }
    if(P.tail==='curl') tail=set('tail',P.tail,c.rig.tail.x,c.rig.tail.y,group('folio-tail',
      path('M1 -2C-6 6 -7 -13 -15 1C-6 -6 -11 11 1 4Z')+shadow('M-13 .1Q-8 -3 -7 1Q-4 5 0 2L0 4Q-6 7 -8 2Q-10 -1 -13 .1')));
    if (P.wings==='none' && c.seed==='9034') under=group('folio-pack',
      path('M-22 -1L-24 -4Q-21 -7 -19 -6L-18 -3',iris,.67)
      +path('M-24 5Q-30 15 -18 22Q-12 24 -8 15L-12 1Z','#28404a')
      +line('M-21 4Q-23 9 -20 11T-17 21',1.2,gold)
      +path('M-27 7Q-25 -2 -17 -3Q-11 -3 -10 1L-12 3Q-22 4 -27 7Z',claw)
      +line('M-25 3Q-21 -.6 -16 -.8',.86,sun)
      +path('M-26 6Q-19 1 -11 1L-11 3Q-21 4 -26 8Z',iris,.57));
    const trunk=silhouettes[c.body];
    torso=path(trunk)+shadow('M-14 31Q-7 31 -5 26Q-4 30 4 30Q12 29 15 25Q12 36 -4 35L-9 34Z')
      +shadow('M-10 2L7 3Q10 7 11 11Q-2 8 -4 13L-7 11L-12 12Z')+rim(trunk);
    if(under) torso+=path('M-14 18L-6 10L-3 13L-13 22Z','#79382d',.65)+path('M-12 17L-9 14.5L-7 16.6L-10 19Z',iris,.49)+line('M-10 17.2L-9 16',.89);
    if(P.legs==='stubby') legs=paws(true);
    if (P.top==='crown') top=set('crest',P.top,0,-26,
      path('M-10 0L-11 -11L-5 -6L0 -14L5 -6L10 -10L9 0Q1 -2 -10 0Z',claw,.7)
      +path('M-10 0L-10 -3Q0 -5 9 -3L9 0Q0 -1 -10 0Z',iris,.6)
      +path('M-2 -6L0 -10L2 -6L0 -4Z',ear,.5)+dot(-11,-11,1.25,gold)+dot(0,-14,1.34,gold)+dot(10,-10,1.25,gold));
    // Keep the original bendy limbs and boots for early Oswald saves.
    if(P.arms==='noodle'){
      front=pair('arm',side=>mirror(side, path('M9 7Q19 8 21 15L18 17Q16 11 9 11',col.accent,.9)
        +hinge(19,15,path('M20.7 14Q23 18 16 20L14 17Q19 16 17.5 14',col.accent,.86)+mitten(15.6,18.5,40))));
      arms='';
    }
    if(P.legs==='boots'){
      legs=pair('leg',side=>mirror(side,path('M6 28L7 37L14 36L14 28Z',fur)
        +hinge(11,35,path('M6 34L15 34L16 37Q23 35 23 41L7 41Z','#612e38')+path('M6 40L23 40L23 42L6 42Z',claw,.58)
          +path('M6 34L16 33L16 35L6 36Z',claw,.55)+line('M17 37L18 38M15 37L16 38',.5,gold)+glint('M19 37Q21 37 22 38'),'knee')));
    }
    if(P.arms==='mitts'){
      front=pair('arm',side=>side>0?
        path('M5 7Q9 4 13 10C18 19 9 18 4 15L2 11',fur)
          +hinge(11,14,path('M12 13Q9 9 1 7Q-6 6.3 -3 10Q3 16 9 16',fur,.81)+shadow('M-2 10Q6 15 12 14Q8 18 -2 10')) :
        path('M-11 13Q-14 3 -8 2Q-4 1 -2 7L1 9L-3 15Z',fur)
          +hinge(-8,12,path('M-11 12C-6 20 4 14 7 11L10 10Q7 6 2 7L-3 9L-5 7',fur)
          +shadow('M-10 12Q-7 16 4 12Q-6 19 -10 12')+line('M-3 9L-1 9.4M4.6 7.6Q7 7.7 8 9',.41)), true);
      front=group('folio-fold',front);
      // A second drawing, splayed fingers and lifted elbows, on the
      // startled beat. Printed portraits only contain the resting pose.
      if (face.mouth) front+='<g class="folio-startle" opacity="0">'+[-1,1].map(side=>mirror(side,
        at(9,8,group('folio-reach',
          path('M-2 -2Q1 -5 5 1L10 -1C12 -5 13 -4 13 -2Q18 -6 17 -2Q21 -3 19 0Q22 2 18 3Q17 6 13 3L7 7Q1 9 -2 4',fur)
          +shadow('M-1 3Q4 6 10 2L13 1L8 6Q3 9 -1 3')+line('M13 -2L12 -.4M17 -2L15 -1M19 0L16 1',.46)))
      )).join('')+'</g>';
      arms='';
    }
  }
  if(mouse) {
    if(P.ears==='round') ears=[-1,1].map((side,i)=>set('ear',P.ears,side*16,-19,mirror(side,
      path('M-3 -6C6 -29 30 -16 25 0C22 10 10 12 0 5Z')
      +path('M0 -4C6 -22 27 -15 23 0C20 8 12 9 4 6Z',ear,.5)
      +flat('M1 -4Q9 -14 14 -7Q9 -9 9 -4Q14 -6 17 1Q8 -4 7 6Z',rose)
      +glint('M2 -11Q11 -22 21 -11')
      +line('M9 -15L8 -17M13 -15L13 -17M16 -14L17 -16M22 -9L24 -10M23 -6L25 -7',.46)),i)).join('');
    const head='M-19 -12Q-20 -30 -4 -32Q11 -35 18 -18C20 -15 24 -16 24 -10Q24 -2 14 .5Q7 6 -6 4Q-19 3 -21 -5Q-23 -9 -19 -12Z';
    skull=path(head)+shadow('M-20 -10Q-17 0 -4 -1L-7 1Q1 4 15 -.3Q10 4 -3 4Q-22 3 -20 -10')+rim(head)
      +glint('M-18 -18Q-16 -28 -6 -30');
    if(P.eyes==='lashes'){
      eyes=[-1,1].map((side,i)=>set('eye',P.eyes,1+side*10*t.eyeSpread,-13-side*1.3,
        mirror(-side,path('M-6.5 .7C-6 -9 7 -9 6 1Q2 2 -5.3 5.7Z',iris,.68)
        +group('folio-glance',pupil(i?-2.2:2.8,-1.2,2.74))
        +flat('M-6 6Q-10 -6 1 -6Q7 -6 6.7 1C5.4 -6 -4 -6 -5 2L-4 5Z',ink)
        +flat('M-6 1Q-9 1 -11 -3Q-8 -1 -6 -2Q-8 -3 -8 -6Q-6 -3 -4 -4Z',ink)
        +group('folio-brow',flat('M-6 -7Q-1 -8 2 -12Q3 -8 -6 -7',ink)))
        +face.eye(i?'right':'left'),i,t.eyeScale)).join('');
      if(!['gape','drool','tusks','chatter'].includes(P.mouth)) features+=at(4,-10,nose,1.15);
    }
    if(P.mouth==='smirk')mouth=set('mouth',P.mouth,4,-5,
      path('M-6 0Q-1 2 5 -2Q0 5 -6 0Z',ink,.35)+path('M.3 1L1.2 3L2.7 .3Z',sun,.43)+face.mouth,undefined,t.mouthScale);
    if(P.legs==='stubby') legs=paws(false);
    const body=silhouettes[c.body];
    torso=path(body)+shadow('M-11 3L10 3L9 7L-.4 11Q-3 16 -6 20L-8 18Q-14 27 -8 31Q1 36 15 31C9 40 -20 41 -17 24Q-12 13 -11 3')+rim(body);
    if(P.detail==='stitches') {
      skull+=line('M-4 -31Q0 -24 3 -15M-5 -29L-1 -30M-2.5 -25L1 -26M-1 -21L2 -22M-13 -5L-21 -4M-17 -6L-16 -3M-14 -6L-13 -4',.6);
      detail=set('detail',P.detail,0,0,line('M1 5C6 13 11 31 .4 37M3 13L7 12M4 17L8 16M5 21L9 20M5 26L9 25M4 31L8 31M2 34L5 35',.55)
        +path('M-5 29Q-17 22 -11 19Q-8 17 -6 21C-2 15 5 21 -5 29Z',ear,.63)
        +line('M-12 19L-11 20M-13 22L-11 22M-10 26L-9 24M-6 29L-5 27M-3 27L-4 26M-1 24L-2 23M-.3 20L-2 21',.42));
    }
    if(P.arms==='mitts'){
      front=pair('arm',side=>mirror(side, path('M10 6Q14 4 18 9Q24 15 19 18Q13 18 10 12',fur,.8)
        +hinge(18,14,side>0?path('M16 16Q20 20 25 11L27 10Q32 8 28 7Q30 3 26 5Q26 1 23 6L20 10Q17 12 16 11',fur,.74)+line('M24 7L26 5M25 9L28 7')
         :mitten(17,16,12))));
      arms='';
    }
    if(c.seed==='1203') front+=group('folio-collar',
      path('M0 7Q-9 0 -10 6L-9 11Q-8 13 -1 9L-4 16L1 14L4 17L3 9Q14 15 11 7Q11 .1 1 7Z',rose)
      +line('M-8 6L-3 8L-7 9M9 6L4 8L8 9',.67,'#672439')+dot(1,8,3.4,ink)+dot(1,8,2.6,gold)+dot(1,8,1.8,'#78253a')+dot(.6,7.5,.7,sun));
  }
  if(moth) {
    const olive=mix(col.bodyDark,'#603719',.44), chartreuse=mix(col.bodyLight,'#ffe86a',.54);
    if(P.wings==='moth')wings=pair('wing',side=>mirror(side,
      path('M11 7C16 5 54 6 44 18Q42 24 34 23Q27 33 20 24Q15 21 11 7',chartreuse)
      +path('M14 8Q44 6 42 16Q41 22 32 20Q26 29 21 20Z',olive,.52)
      +flat('M16 9Q35 8 37 16Q27 10 27 16Q31 20 33 16C32 25 21 20 16 9',chartreuse)
      +path('M11 6C15 -24 45 -46 48 -30Q50 -24 45 -18Q48 -10 38 -5Q37 7 11 9Z',chartreuse,.92)
      +path('M15 6C20 -21 45 -40 46 -29Q47 -25 42 -18Q45 -12 35 -7Q36 .1 15 6Z',olive,.5)
      +flat('M18 4Q23 -15 38 -18Q45 -16 35 -9Q36 -14 29 -10Q22 -5 29 -4Q24 -4 18 4 M22 -12Q36 -34 43 -30Q45 -27 40 -22Q31 -22 22 -12',chartreuse)
      +dot(31,-7,4.2,ink)+dot(32,-7,2.8,gold)+dot(33,-8,1,sun)
      +glint('M18 -14Q34 -37 44 -34')+dot(40,-3,.9,sun)));
    if(P.top==='antennae') top=[-1,1].map((side,i)=>set('horn',P.top,side*5,-22,mirror(side,
      path('M0 2C-5 -19 15 -31 19 -14C10 -29 -1 -14 2 2Z',gold,.56)+dot(18,-15,3.18,ink)+dot(18,-15,2.65,ear)+dot(17.4,-16,.95,sun)),i)).join('');
    const head='M-20 -6Q-21 -17 -12 -21L-15 -25L-6 -23Q-7 -28 -13 -31Q-3 -31 0 -25Q0 -31 6 -32Q3 -29 4 -25L12 -29L10 -23Q22 -19 21 -7L26 -1L22 -1L24 5L19 3L17 9L11 7L8 12L2 10L-2 14L-8 9L-13 11L-17 7L-22 8L-21 3L-26 4L-23 -1L-27 -2Z';
    skull=path(head,chartreuse)+shadow('M-25 -2Q-15 -.1 -12 -5L-11 4Q-4 -4 2 2L11 -5L10 1L21 -6L25 -2L21 -2L23 4L18 2L16 8L12 6L7 11L2 9L-2 13L-8 8L-13 10L-17 6L-21 7L-20 2L-25 3L-22 -1Z')+rim(head)
      +flat('M-19 -2C-14 -3 -7 -10 0 -6Q12 -11 20 -2L16 -2L19 3L12 0L10 6L2 8L0 10L-5 6L-9 7L-12 2L-17 4L-16 1Z',mix(chartreuse,sun,.68));
    if(P.eyes==='pair') eyes=[-1,1].map((side,i)=>set('eye',P.eyes,side*8.8*t.eyeSpread,-10-side*1.35,
      group('',path('M-6.9 .9C-7 -12 6 -12 7 -.4C8 10 -6 11 -6.9 .9Z',sun,1.02)
      +group('folio-glance',pupil(-side*2.4-1,2.4,4.4))+flat('M-7 -2Q-5 -13 3 -8Q-4 -10 -7 -2',ink),`rotate(${side*14})`)+face.eye(i?'right':'left'),i,t.eyeScale)).join('');
    if(P.mouth==='oh')mouth=set('mouth',P.mouth,-.7,.6,path('M-4 -2Q.7 -.6 3 -4Q5 -2 2 4Q0 6 -4 -2Z','#642332',.66)+flat('M-1 2Q3 0 2 3Q1.2 6 -1 2',coral)+face.mouth,undefined,t.mouthScale);
    const belly=silhouettes[c.body];
    torso=path(belly,fur)+shadow('M-18 9Q-1 16 19 9L16 16L10 15L6 20L1 18L-3 21L-7 16L-12 19Z')+rim(belly)
      +flat('M-12 23L-8 24L-8 20L-1 25L5 22L5 25L12 21L8 28L6 26L1 32L-4 27L-6 29Z',chartreuse);
    if(P.legs==='bird') legs=pair('leg',side=>mirror(side,path('M7 25L11 34L14 33L11 24Z',claw,.7)
      +hinge(12,33,path('M10 33L14 32L15 36Q23 37 20 40L16 39Q19 43 15 41L12 39Q9 43 9 39L12 36Z',claw,.75)+glint('M15 37L18 38'),'knee')));
    if(P.arms==='stubby'){
      front=pair('arm',side=>mirror(side,path('M15 8Q21 13 14 17L9 14L11 9',fur,.73)+hinge(14,13,mitten(11,14,26))));
      arms='';
    }
  }
  const plush=species.tags.includes('plush');
  if(plush) {
    const cloth=plushDrawing(c,pen,pair,silhouettes[c.body]);
    torso=cloth.torso;
    skull=cloth.skull;
    ears=cloth.ears ?? ears;
    detail=cloth.seamArt ?? detail;
    legs=cloth.feet ?? legs;
    front=(cloth.arms ?? front)+cloth.collar;
    features=cloth.nose;
  } else if(!imp && !mouse && !moth) {
    const drawing=illustrateSpecies(c,pen);
    torso=drawing.torso;
    skull=drawing.skull;
    front=drawing.collar+front;
  }
  // Keep a muzzle under small mouths, leave space for oversized ones.
  if(!plush && !['gape','beak','drool','moustache','tusks','chatter'].includes(P.mouth)
    && !['cluster','cyclops'].includes(P.eyes) && !['owlet','shard','spindle','grub','stack','sprout','slug','carapace','gown','bulb'].includes(c.body)
    && !(imp&&P.eyes==='sleepy') && !(mouse&&P.eyes==='lashes') && !moth) {
    const m=species.anchors.mouth;
    features+=at(m.x,m.y-3.3,nose,.77);
  }
  return { legs, torso: defs + group('cr-torso', wings+tail+under+arms+set('body',undefined,0,0,torso)+detail+group('folio-fore',front)+
      group('cr-head', ears+group('cr-skull',skull)+top+features+eyes+mouth),`rotate(${t.lean} 0 42)`) };
}
