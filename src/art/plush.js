// Cloth cut on the same local pivots as the rest of the cast. The socket,
// hanging thread and button are separate so a loose eye stays tethered.
export function buttonLens(right,pen) {
  const {group,dot,line,path,flat,shade,ink,sun}=pen;
  const socket=dot(.15,.6,6.48,shade)+dot(0,0,5.92,'#402334')+
    line('M-3 -1.2Q-.6 -3 2 -2M-2 3L2 2.2',.47,'#99596a')+
    line('M-5 3Q-1 8 4 4M-4 -4Q0 -8 4 -4',.48,ink);
  const disk=dot(0,.6,5.98,'#1b101e')+dot(0,-.2,5.67,'#845c54')+dot(0,0,5.26,'#251a27')+
    line('M-5 0Q-4 -6 2 -4.9',.61,'#ecce9e')+dot(0,0,4.1,'#503640')+dot(0,-.28,3.76,'#30202e')+
    [-1,1].map(s=>dot(1.67*s,-1.65,.96,'#110c16')+dot(1.67*s,1.5,.94,'#110c16')).join('')+
    line('M-1.7 -1.5L1.7 1.5M1.7 -1.7L-1.65 1.6',1.37,'#a87755')+
    line('M-1.7 -1.75L1.5 1.33M1.6 -1.8L-1.7 1.42',.77,'#ffe2a4')+
    line('M2 3.6L3.3 2.3',.53,'#b18673')+dot(-3.03,-2.67,.56,sun);
  const brow=right ? path('M-5 -8Q-1 -14 4 -9Q0 -11 -3 -7Z',ink,.22)
    : flat('M-7 -8Q-6 -10 -1 -8Q4 -6 5 -9Q6 -4 0 -6Q-5 -8 -7 -8Z',ink);
  const cord=line('M0 0Q1.9 6 -1 14M.3 -.5Q-1.6 8 1 13',.56,'#3f1626')+
    line('M0 .1Q1.9 6 -1 14',.4,'#f2b16f');
  return group('plush-socket',socket+group(right?'plush-lift':'plush-scowl',brow))+
    (right ? group('plush-pendulum', group('plush-thread',cord)+group('plush-button',disk)) : disk);
}

export function plushDrawing(c, pen, pair, outline) {
  const {path,flat,line,glint,dot,group,at,mirror,rim,set,hinge,base,ink,shade,light,fur,sun,deep,cream}=pen;
  const hare=c.body==='hare', P=c.parts;
  const both=art=>art+mirror(-1,art);
  const pink=hare?'#ba839c':'#dc958a', lining=hare?'#916279':'#ac605a';
  const thread=hare?'#3f2338':'#684036';
  const sew=d=>line(d,.49,thread);
  const hatch=d=>line(d,.34,shade);
  const skullPath=hare
    ?'M-20 -8Q-20 -25 -7 -27L-10 -30L-3 -28L2 -32L2 -29Q19 -30 20 -9L23 -6L21 -6Q23 1 14 5L16 6Q3 11 -11 7L-9 6Q-21 4 -21 -4L-24 -5Z'
    :'M-25 -12Q-23 -30 -8 -33Q-4 -34 -2 -38L-2 -35L4 -37L2 -34C17 -34 24 -22 25 -12L27 -8L25 -9Q26 -3 22 1L22 -1Q19 6 10 7Q1 10 -11 7Q-21 5 -24 -1L-23 2Q-27 -2 -25 -8L-27 -6Z';
  const earFuzz='M-8 2Q-10 -6 -4 -9L-5 -10Q4 -11 7 -5L7 -7Q13 3 5 8Q-2 12 -8 6L-7 6Z';
  const round=path(earFuzz)+path('M-5 4Q-8 -3 -2 -5Q5 -7 6 1Q6 6 1 6Q-3 6 -5 4Z',pink,.65)+
    flat('M-5 3Q-7 -3 -2 -5Q4 -6 5 0Q-2 -6 -5 3',lining)+
    sew('M-4 2Q-2 -3 2 -3M-3 3Q-1 -2 2 -2')+glint('M-6 -6Q-1 -11 4 -6')+rim(earFuzz);
  const tall=path('M-6 3C-7 -6 -5 -25 4 -24Q13 -23 8 -10L4 2Z')+
    path('M-2 0Q-2 -19 4 -20Q10 -19 2 1Z',pink,.57)+sew('M-.6 -4L5 -17M4 -15L6 -14M2 -10L4 -9')+glint('M-4 -8Q-2 -22 4 -22');
  const fallen=path('M-6 3Q-6 -15 11 -8C23 -5 25 16 16 16Q10 16 11 6Q12 -3 3 5Z')+
    path('M6 -5C21 -5 21 12 16 13Q13 12 14 6Q14 -2 6 -5Z',pink,.48)+sew('M13 -5Q20 -1 19 9M16 1L20 0M17 5L20 5');
  const ears=P.ears===(hare?'droopy':'round') ? [-1,1].map((s,i)=>set('ear',P.ears,s*(hare?11:21),hare?-24:-26,
    mirror(s,group(i?'plush-ear-high':'plush-ear-low',hare?(i?tall:fallen):round)),i)).join('') : null;
  const seam=hare?'M-5 -27Q0 -19 -1 -9M-6 -24L-2 -25M-4 -20L0 -21M-3 -16L0 -16M-2 -12L.5 -12':
    'M-5 -33Q-1 -24 0 -9M-6 -31L-2 -32M-5 -28L-1 -29M-4 -25L-1 -26M-3 -22L0 -23M-3 -18L.6 -19M-2 -14L1 -14M-2 -11L1 -11M10 -31L11 -26M9 -29L12 -30M10 -27L12 -28';
  const cheeks=both(flat('M12 -5Q15 -10 20 -6Q21 -3 16 -2Q12 -2 12 -5Z',pink)
    +line('M14 -4L16 -7M16 -4L18 -7M18 -4L19 -6',.34,lining));
  const skull=path(skullPath)+rim(skullPath)+
    flat('M-14 -1Q-11 -5 -8 -4Q-4 -9 0 -7Q5 -7 9 -4Q16 -3 14 0Q12 5 1 6Q-10 6 -14 -1Z',hare?light:cream)+
    sew(seam)+cheeks+hatch('M-16 1L-14 3M-14 1L-11 4M-11 3L-8 5M8 5L10 3M10 5L14 2M13 4L16 1')+
    (hare ? both(sew('M14 -2L26 -3M14 0L25 3'))+glint('M-15 -19Q-12 -25 -7 -25') :
      glint('M-18 -24Q-13 -30 -8 -30M3 -31Q14 -31 18 -23')+
      both(hatch('M19 1L22 -4M21 0L23 -5M22 -4L24 -9M18 -24L20 -20M19 -24L21 -20')));
  const nose=['gape','beak','drool','moustache','tusks','chatter'].includes(P.mouth)?'':
    path('M-3 -5Q-2 -7 2.7 -6Q4 -4.7 .3 -3Q-3 -3.4 -3 -5Z','#41202c',.65)+
    line('M.2 -3L.7 -.6',.61)+glint('M-.4 -5.5L1.5 -5.3');
  const torso=path(outline)+rim(outline)+
    flat('M-9 12Q4 8 9 17Q16 29 3 34Q-13 35 -11 22Z',light)+
    both(hatch('M9 31L12 27M10 32L13 28M11 33L15 28M5 35L8 31M2 36L5 32'));
  const seamArt=P.detail==='stitches'?set('detail','stitches',0,22,sew('M1 -9Q5 0 1 14M0 -5L4 -6M1 -2L5 -2M1 2L5 1M1 5L5 5M1 8L4 9M0 12L4 12')):null;
  const collar=group('folio-collar',path('M-14 4Q-5 7 13 3Q14 8 19 10L16 14L13 13L10 17L7 15L5 17L2 10L1 17L-4 16L-7 13L-9 15L-13 13L-17 10Z',hare?'#274244':'#662139',.83)+
    both(path('M4 7L9 15L7 10L10 7Z',hare?'#163038':'#38142b',.24))+
    line('M-14 11L-10 14L-7 11L-4 15L0 16M6 15L8 14L10 15L13 12L16 13',.45,'#edb17a')+
    dot(1,9,1.42,ink)+dot(1,8.85,1.03,'#edc372')+dot(.6,8.6,.37,sun));
  const feet=P.legs==='stubby'?pair('leg',s=>mirror(s,
    path('M5 28Q8 25 16 29L17 39Q12 42 5 37Z')+
    hinge(13,33,group('',path('M10 32Q11 25 19 26C28 28 26 41 18 42Q9 43 10 32Z')+
      path('M14 33Q15 27 21 29Q26 32 22 38Q18 43 15 38Z',pink,.65)+
      flat('M15 37Q21 41 23 32Q24 38 20 40Q16 41 15 37',lining)+
      sew('M16 26L17 30M19 26L19 29M22 27L21 30M10 36L14 35M11 38L14 37')+
      glint('M12 31L14 28'),hare?'translate(-2 -5) scale(.92 1.12)':''),'knee'))):null;
  const arms=P.arms==='mitts'?pair('arm',s=>mirror(s,
    path('M11 9C18 5 22 14 21 21L14 21L11 12Z')+sew('M14 10L19 19M15 14L18 12M16 17L20 16')+
    hinge(18,18,group('plush-paw',path('M13 17Q12 27 17 29Q24 33 25 26Q26 23 21 17')+
      sew('M18 28Q16 26 18 24M21 29Q19 27 21 25M20 18L23 23M20 21L23 20')+glint('M22 20Q26 26 22 28'))))):null;
  return {torso,skull,nose,ears,arms,feet,collar,seamArt};
}
