import { buttonLens } from './plush.js';

// Shared portrait parts. All variants fit the same face space, including
// the five-eye cluster. The skeleton and the SVG use the same eye centres.
export function portraitEyes(c, a) {
  const kind=c.parts.eyes, scale=a.scale, size=c.tune.eyeScale;
  const spread=a.spread*c.tune.eyeSpread;
  const rounded=v=>Math.round(v*100)/100;
  function eye(i,x,y,r){
    return {id:'eye-'+i,x:rounded(a.x+x),y:rounded(a.y+y*scale),r:rounded(r*scale)};
  }
  if(kind==='cyclops') return [eye(0,0,-2,Math.min(10,9.1*size))];
  if(kind==='triple')return [eye(0,-spread,1,5.45*size),eye(1,spread,1,5.45*size),eye(2,0,-7.7,4.2*size)];
  if(kind==='cluster'){
    const r=Math.min(3.85*size,spread/scale*.44,4.23);
    return [[-1,-2.8],[0,-4.2],[1,-2.4],[-.51,4],[.52,4]].map(([x,y],i)=>eye(i,x*spread,y,r));
  }
  const radius=Math.min(6.9*size,spread/scale-.44,8.4);
  return [eye(0,-spread,-.55,radius),eye(1,spread,.34,kind==='manic'?radius*.79:radius)];
}

export function paintFace(c, a, pen, expressions) {
  const {path,flat,line,glint,dot,at,group,mirror,set,pupil,base,ink,cream,light,shade,fur,ear,iris,rose,accent,deep,sun,gold}=pen;
  const P=c.parts;
  const e=P.eyes;
  const lens=(i,x,y,r)=>{
    const heavy=c.body==='lump'||c.body==='owlet'||c.body==='spindle'||c.body==='shard';
    const timid=c.body==='slug'||c.body==='grub'||c.body==='tower';
    const right=i===1||i===4;
    if(e==='buttons') return set('eye',e,x,y,buttonLens(right,pen)+expressions.eye(right?'right':'left'),i,r/6.8);
    const shut=e==='shut'||(e==='wink'&&right);
    const socket='M-6 1C-7 -8 4 -10 6 -1C8 8 -5 10 -6 1Z';
    let art=flat('M-7 -.6C-7 -10 6 -11 7 0C7 9 -5 10 -7 -.6Z',shade);
    let pupilArt=pupil(.7,.7,3.87);
    if (e==='slit') pupilArt=flat('M0 -5Q-3.6 .3 .5 6Q3.7 0 0 -5',ink)+dot(-1.2,-2,.74,sun);
    if (e==='beady') pupilArt=pupil(0,0,3.64);
    if (e==='hollow') pupilArt=dot(.6,.8,1.7,rose)+dot(.85,.5,.73,sun);
    if (e==='manic') pupilArt=pupil(.4,.35,1.58);
    if (e==='sleepy') pupilArt=pupil(1,.3,2.85);
    if (e==='weepy') pupilArt=pupil(.9,1,4.2)+dot(-1,-1.2,1.21,sun);
    if (e==='lashes') pupilArt=pupil(1,-.3,4.56);
    let brow=flat('M-6 -6Q-4 -10 2 -8Q-2 -8 -6 -6',ink);
    if (e==='manic'||e==='weepy'||e==='lashes'||timid) brow=flat('M-6 -6Q-1 -7 3 -11Q3 -7 -6 -6',ink);
    if (shut) art=flat('M-7 2Q-.8 -6 6 1Q-1 -2 -7 4Z',ink)+line('M-5 4L-6 5M-3 3L-3 4.5',.75);
    else if (e==='dead')art=flat('M-6 -3Q-6 -6 -4 -5L0 -2L4 -6Q7 -5 6 -4L2 .1L5 5L4 6L0 2L-4 5Q-7 4 -5 2L-2 0Z',ink)+line('M-6 6Q0 8 6 5',.5,deep);
    else if (e==='beady')art=path('M-4.6 1C-5 -6 5 -6 4.8 .3C5 7 -5 6 -4.6 1Z',iris,.67)+group('folio-glance',pupilArt);
    else {
      if(e==='stalks')art=path('M-2 4Q1 -4 -4 -10L-1 -11Q3 -5 2 5Z',fur,.84)+at(-2,-8,path(socket,cream,1.14)+group('folio-glance',pupilArt),.78);
      else {
        const fill=e==='hollow'?ink:['slit','sleepy','cyclops','triple'].includes(e)?iris:cream;
        art+=path(socket,fill,1)+group('folio-glance',pupilArt);
        if(e!=='hollow')art+=flat('M-6 0Q-6 -6 1 -6Q5 -5 6 -1C1 -8 -3 -3 -6 0',ink);
        if(e==='pair'&&heavy){
          art+=path('M-6.5 -2Q-2 -10 5 -4L6 -.1L-6 -2Z',fur,.69)+flat('M-8 -3L6 .3L-5 -1Z',ink);
          brow=flat('M-7 -7Q-1 -9 5 -4Q5 -3.2 7 -6Q6 -1 3 -4L-1 -6L-7 -7',ink);
        }
        if(e==='sleepy') {
          art+=path('M-6.3 .1Q-5 -10 4 -5L6 -.35Q0 -1 -6.3 .1',fur,.7)+flat('M-7 -1Q0 -1.9 6 -.4Q-1 -.8 -6 1Z',ink);
          brow=flat('M-6 -7C2 -12 4 -2 6 -8Q6 -1 2 -5Q-2 -9 -6 -7',ink);
        }
        if(e==='lashes')art+=flat('M-5 4Q-11 3 -11 0Q-9 2 -7 .5Q-11 -2 -10 -5Q-8 -3 -6 -4Q-5 -7 -2 -7Q-6 -4 -5 4',ink);
        if(e==='weepy')art+=path('M-5 4Q-7 7 -6 10Q-4 12 -3 10L-4 7Q2 9 4 5Z','#92d9d6',.58)+dot(-5,9,.64,sun);
        if(e==='goggle')art+=path('M-7 1C-8 -11 8 -10 7 0C8 10 -6 11 -7 1Z','none',1.75,ink)+line('M-6 -2Q-4 -7 2 -6',.86,gold)+line('M-3 3L2 -2M-3 .2L-1 -2',.64,sun);
      }
    }
    const noBrows=['cluster','triple','cyclops','stalks','goggle','dead'].includes(e);
    if(!noBrows)art+=group('an-brow',brow);
    return set('eye',e,x,y,(right ? group('ink-reflected',art,'scale(-1 1)') : art)+expressions.eye(right?'right':'left'),i,r/6.8);
  };
  const eyes=c.rig.eyes.map(({x,y,r},i)=>lens(i,x,y,r)).join('');
  const teeth=path('M-5 -.8L-4 2.7L-2.6 -.37M3 -.6L4.5 2.4L5.3 -1.4Z',sun,.53);
  const lip=flat('M-6 2Q.6 -3 6 1.5Q0 -.6 -6 2Z',ink);
  const mouthArt=()=>{
    switch(P.mouth){
      case 'grin':return path('M-9 -2Q-1 1 9 -3Q6 4 -1 4Q-6 4 -9 -2Z',cream,.9)+line('M-5 -.8L-4 3M-1 .1L-.5 3.9M3 -.5L2.5 3.5M6 -1L5.5 2',.75);
      case 'frown':return lip+line('M-2 3L1 2.5',.53,shade);
      case 'gape':case 'drool':return path('M-7 -3Q1 -5 7 -3Q8 5 1 6Q-7 5 -7 -3Z',ink,.69)
        +flat('M-4 3Q0 1 5 3Q0 8 -4 3',rose)+at(0,-2,teeth,.9)
        +(P.mouth==='drool'?path('M3 4Q6 3 6 1Q8 5 7 9Q5 11 4.5 8Z','#a2e6ce',.6)+dot(5.8,7,.56,sun):'');
      case 'stitched':
        if(c.body==='teddy'||c.body==='hare')return line('M-9 -1Q-5 4 .6 -.3Q5 3 10 -3M-10 0L-8 -2M-6 -.3L-7 2M-3 0L-3 2M5 -.7L6 1M8 -2.7L10 -.8',.96);
        return line('M-9 -1Q0 3 9 -2M-6 -2L-5 2M-1 -1L0 3M4 -1L5 2',1.19);
      case 'beak':return path('M-6 -1Q0 -5 6 -1Q4 4 -.6 6Q-2 5 -6 -1Z',iris,.86)+line('M-5 0L.4 1L5 -.3',.69)+glint('M-3 -1L0 -2');
      case 'smirk':return flat('M-8 0Q0 2 7 -3Q1 5 -8 0',ink)+path('M1 1L2 3L3 .1Z',sun,.44)+line('M5 -3L8 -2',.77);
      case 'fangs':return flat('M-8 -1.5Q0 1 8 -2Q.4 4 -8 -1.5',ink)+teeth;
      case 'wavy':return line('M-8 1Q-6 -3 -3 0Q-.3 3 2 -1Q4 -4 8 0',1.17);
      case 'tusks':return lip+path('M-6 2Q-10 -1 -7 -6L-3 1ZM4 1L7 -6Q10 -1 6 2Z',cream,.75);
      case 'zip':return line('M-8 -1L-6 1H7',1.86)+line('M-5 0L-5 2M-2 0L-2 2M1 0L1 2M4 0L4 2',.67,gold)+path('M6 1L8 1L10 5L7 6Z',iris,.7);
      case 'moustache':return flat('M0 -1C-4 -6 -7 5 -11 -1Q-9 6 0 1Q10 6 11 -1C8 5 4 -6 0 -1',ink)+line('M-2 3Q1 5 3 3',.81);
      case 'pout':return path('M-5 0Q-3 -3 0 -1Q2 -4 5 0Q1 5 -5 0Z',ear,.72)+line('M-3 0L2 0',.5);
      case 'chatter':return path('M-7 -3Q-1 -1 6 -3L7 3Q1 5 -7 3Z',cream,.95)+line('M-7 .2L7 .2M-4 -2L-4 3M-.3 -2L-.5 4M3 -2L3 3',.67);
      default:return path('M-3 -1Q0 -4 3 -1Q4 5 0 5Q-3 4 -3 -1Z',ink,.58)+flat('M-2 2Q0 1 2 2Q0 6 -2 2',rose);
    }
  };
  const m=a.mouth;
  const mouth=set('mouth',P.mouth,m.x,m.y,mouthArt()+expressions.mouth,undefined,m.scale*c.tune.mouthScale);
  return {eyes,mouth};
}


// Body-local shoulder and ankle hinges let a short paw have a knuckle,
// a long arm bend and fingers move independently of the coat.
export function paintedLimbs(c, pen) {
  const {path,flat,line,glint,dot,group,mirror,hinge,set,fur,ink,claw,shade,light,deep,rose,cream,gold,accent}=pen;
  const P=c.parts;
  // Left and right resting angles are authored per family. Travel and
  // reactions can still rotate the parent mount without losing the pose.
  const angles={
    tower:[19,-34],lump:[-16,-12],bulb:[37,21],bean:[-19,13],
    slug:[33,47],spindle:[-65,-49],gown:[12,21],stack:[32,37],
    carapace:[6,-22],grub:[34,23],shard:[-27,3],sprout:[23,-49],owlet:[41,36]
  }[c.body] || [12,-12];
  const arm=s=>{
    const short=P.arms==='stubby';
    const digging=c.body==='lump'||P.arms==='claw';
    const sleeve=P.arms==='sleeves';
    const long=P.arms==='noodle';
    const bend=short?4:long?10:7;
    const upper=long?path('M-1 -1C9 -2 13 6 12 11L9 12Q9 4 0 3Z',accent,.85)
      :path('M-3 2Q-3 -5 3 -3Q10 -1 10 6Q9 11 5 10Q1 10 2 5L0 4',sleeve?deep:fur)
       +flat('M-1 4Q4 4 6 8L9 5Q9 11 4 9L1 6Z',sleeve?ink:shade)+glint('M2 -2Q6 -.5 7 2');
    const paw=path('M-3 1Q-6 1 -5 4Q-5 8 -1 8Q1 11 4 8Q7 9 7 5C8 -.3 3 -3 0 -2',fur,.88)
      +flat('M-4 5Q-1 7 1 6L2 7Q6 7 6 4Q7 9 4 7Q2 10 -1 7Q-4 7 -4 5',shade)
      +line('M-1 8L-1.6 5M4 8L3.4 4.5',.6)
      +glint('M-2 1Q1 -1 3 0')
      +(digging?path('M-3 6L-1 7L-1 11ZM1 7L4 7L3 12ZM5 7L7 6L7 10Z',claw,.55):'')
      +(sleeve?path('M-4 0L-4 -2L6 -3L6 0Z',cream,.64):'');
    const swing=angles[s<0?0:1];
    const start=short?'scale(.84 .8)':long?'scale(.9)':'';
    return mirror(s,group('',upper+hinge(long?10:6,bend,group('',paw,`translate(${long?9:5} ${bend}) rotate(${s<0?24:-12})`)),`rotate(${swing}) ${start}`));
  };
  const leg=(s,l)=>{
    const boot=P.legs==='boots',hoof=P.legs==='hoof';
    const foot=boot?path('M-4 -11L5 -11L5 -6Q14 -6 14 -1L-4 -1Z',deep)
      +path('M-4 -1L14 -1L14 0L-4 0Z',claw,.62)+path('M-5 -11H6V-8H-5Z',claw,.58)
      +line('M4 -6L6 -4M7 -6L9 -4',.65,gold)+glint('M8 -5Q11 -5 12 -3')
      :hoof?path('M-4 -7L4 -8L8 -.6Q4 .5 -5 0Z',deep)+line('M1 -1L2 -5M-3 -5L-2 -5',.8,light)
      :path('M-4 -7Q0 -6 5 -6Q10 -6 11 -.6Q5 .2 -4 0Q-7 -2 -4 -7',fur)
        +line('M1 -.4Q1 -4 -.5 -4M6 -.5Q6 -4 4 -4',.7)+glint('M6 -5L8 -4')
        +(['shard','owlet','spindle','lump'].includes(c.body)?path('M-3 -2Q-2 -4 0 0ZM2 -2Q3 -4 6 0ZM7 -2Q8 -4 11 -.2Z',claw,.52):'');
    return mirror(s,group('',path('M-9 -18C-2 -20 6 -16 6 -9Q5 -7 4 -4L-4 -5Q-7 -6 -7 -15Z',fur)
      +flat('M-6 -13Q-3 -9 5 -10L4 -5L-4 -5Z',shade)
      +hinge(0,-6,foot,'knee'),`translate(0 ${l})`));
  };
  const arms=['mitts','sleeves','noodle','claw','stubby'].includes(P.arms)?c.rig.arms.map(({x,y,index,side})=>
    set('arm',P.arms,x,y,arm(side==='left'?-1:1),index)).join(''):'';
  const legs=['stubby','boots','hoof'].includes(P.legs)?c.rig.legs.map(({x,y,index,side,length})=>
    set('leg',P.legs,x,y,leg(side==='left'?-1:1,length),index)).join(''):'';
  return {arms,legs};
}
