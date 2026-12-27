// Costume masks and visible torsos share one outline. Coordinates are the
// game's pen units. Preserve all saved species IDs and every optional part.
export const silhouettes = {
  teddy:'M-9 0Q-18 6 -17 17C-22 31 -14 37 -3 37Q14 39 17 29Q21 19 14 8L9 0Z',
  hare:'M-9 -1C-12 5 -12 10 -15 18C-21 34 -9 38 1 38Q16 38 16 27Q16 13 9 0Z',
  pear:'M-11 0Q-10 9 -17 19Q-23 36 -1 38Q21 37 17 23Q16 19 11 8L10 1Z',
  tuft:'M-14 2Q-22 9 -18 18L-20 22L-16 21L-15 29L-11 27L-6 33L-3 31L1 36L6 30L9 32L12 26L15 27L15 22L20 22L18 17L21 18L19 6Z',
  urn:'M-9 0Q-13 6 -12 13Q-12 19 -16 24Q-19 31 -13 34C-7 36 10 37 14 29C20 21 13 14 11 9Q10 4 6 2Z',
  tower:'M-10 -16C-6 -5 -20 -1 -14 9L-17 13L-12 12Q-8 17 -13 25C-20 39 16 40 15 28C14 20 8 16 13 8L16 10L15 5C20 -4 8 -6 11 -15Z',
  lump:'M-5 -23C22 -23 33 1 29 11L33 9L29 17Q32 36 -3 34Q-34 34 -29 14L-34 13L-30 7L-33 6Q-30 -21 -5 -23Z',
  bulb:'M-10 -9Q-16 2 -10 16C-8 21 -16 34 -.4 36C17 36 10 21 12 17Q17 5 10 -9Z',
  bean:'M-7 -20Q-33 -13 -28 15C-25 43 6 41 10 25C12 14 2 15 10 8Q24 1 18 -13Z',
  slug:'M-27 9Q-17 -3 1 1C30 -1 22 31 41 23Q45 32 31 37Q-9 45 -31 39Q-43 34 -27 9Z',
  spindle:'M-8 -18L-14 -5L-10 4Q-4 9 -12 19C-25 39 24 40 13 20Q4 10 10 3L14 -5L8 -18Z',
  gown:'M-14 -17C-19 -5 -38 6 -42 -2Q-42 12 -29 18L-36 18Q-31 25 -24 24Q-22 36 -13 31Q-6 41 1 41Q10 41 16 30Q27 34 26 21Q38 17 40 7Q34 13 30 8Q19 -1 14 -17Z',
  stack:'M-13 -19Q-28 -11 -25 8Q-39 18 -26 30Q-19 36 0 36Q26 36 29 28Q37 15 25 9Q27 -8 14 -19Z',
  carapace:'M-35 10Q-35 -27 0 -26Q37 -26 35 11L32 19Q27 34 1 33Q-32 34 -35 10Z',
  grub:'M-14 -19Q-23 -12 -17 1Q-25 10 -15 19Q-27 40 3 39C26 39 22 22 16 19Q24 9 16 1Q25 -11 14 -19Z',
  shard:'M-15 -14L-22 -4L-18 4L-21 16L-17 14L-14 27L-10 25L0 34L11 26L15 28L18 14L22 16L19 3L22 -3L13 -15Z',
  sprout:'M-15 1Q-27 10 -23 24C-23 34 -16 39 -8 40Q0 42 11 39Q25 34 24 19Q25 8 18 3Z',
  owlet:'M-25 -15Q-32 -2 -27 10L-30 18L-25 17Q-22 30 -12 31L-13 27L-6 33L-3 31L0 34L8 30L13 32L13 29Q24 28 26 15L30 18L27 7Q32 -7 25 -17Z'
};

// Skull art turns separately from the chest. A moving feature has a local
// pivot so the rest of the outline stays still while it listens or breathes.
export function illustrateSpecies(c, pen) {
  const {path,flat,line,shadow,glint,dot,group,at,mirror,rim,base,shade,light,rose,ink,ear,claw,fur,sun,gold,accent,deep,cream}=pen;
  const both = art=>art+mirror(-1,art);
  const moving=(name,x,y,art)=>at(x,y,group('an-'+name,at(-x,-y,art)));
  const spots=(points,color)=>points.map(([x,y,r])=>dot(x,y,r,color)).join('');
  const whiskers=both(line('M14 0Q23 -4 29 -2M14 2Q22 2 28 5M15 4L24 9',.55));
  const plumes=flat('M-8 0L-4 2L0 1L-4 5ZM2 3L6 4L9 2L6 7Z',light);
  const body=silhouettes[c.body], natural=c.parts.ears==='none';
  let chest='',head='',mask='',behind='',collar='',extra='';
  switch(c.body) {
  case 'tower': // Reed stalker — long neck, flared hearing fans, ermine bib.
    chest=shadow('M-10 -12Q-8 -3 -13 3L-10 2Q-7 13 -10 25Q-7 34 12 31Q10 37 -8 35Q-17 32 -13 25Q-7 15 -12 11L-16 12L-13 8L-15 5Z')
      +flat('M-5 -12Q-9 1 -6 7L-3 4L-2 11L2 9Q7 17 2 28Q14 14 8 4L10 5L7 -10Z',cream)
      +both(line('M12 20L10 23M13 23L11 26',.53,deep))+at(0,2,plumes,.58);
    head='M-17 -24C-18 -35 -4 -41 8 -37Q19 -35 19 -22L23 -23L19 -19L22 -17L16 -16C9 -7 -5 -3 -14 -16L-20 -15L-18 -19L-22 -20Z';
    if(natural)behind=both(moving('fan',13,-28,path('M10 -31Q13 -42 25 -46L22 -40L26 -41Q27 -23 13 -22Z')+path('M14 -31L22 -41Q23 -30 14 -26Z',ear,.6)));
    mask=both(flat('M3 -31Q11 -38 17 -30Q11 -32 14 -25L10 -20L9 -23Z',deep))
      +flat('M-14 -18Q-10 -23 0 -20Q11 -23 15 -18Q4 -5 -9 -13Z',cream)+at(0,-17,whiskers,.86)
      +glint('M-14 -30Q-10 -36 -1 -37');
    extra=at(0,-18,spots([[10,0,.68],[12,1,.46],[-9,1,.63],[-11,-1,.5]],shade));
    break;
  case 'lump': // Burrow beast — a digging badger, not a round pillow.
    chest=both(shadow('M5 29Q25 28 27 13L30 12L27 19Q28 30 7 33Z')
      +flat('M14 7Q25 5 25 2L23 8L28 6L23 14L24 11L20 16Z',deep)
      +line('M22 20L20 23M25 19L22 24',.6,shade))
      +flat('M-15 11Q0 7 16 12L12 19L14 18Q14 31 -2 30Q-15 28 -16 16L-12 18Z',light);
    head='M-25 -10Q-25 -28 -8 -28L-12 -33Q-3 -33 0 -29L9 -31L8 -27Q27 -26 25 -7L30 -9L27 -3L31 -3Q26 9 17 10L19 13Q0 21 -18 12L-16 10Q-27 10 -31 -2L-26 -1L-31 -8Z';
    if(natural)behind=both(moving('fan',19,-18,path('M11 -22Q18 -36 26 -29Q32 -20 21 -13Z')+path('M16 -21Q23 -30 25 -23L21 -17Z',ear,.55)));
    mask=both(flat('M3 -26Q25 -22 23 -7L27 -6L21 0L23 2Q12 5 6 -3L9 -3L4 -11Q11 -17 3 -26',deep))
      +flat('M-17 4Q-10 1 -5 2Q-1 -4 4 1Q12 0 16 5L9 11Q-1 20 -15 8Z',cream)
      +at(0,5,whiskers,1.12)+glint('M-24 -14Q-24 -23 -14 -26');
    extra=both(spots([[10,6,.8],[12,4,.55],[14,6,.4]],shade));
    break;
  case 'bulb': // Moon mite — translucent forehead, hinged palps, tiny thorax.
    chest=shadow('M-11 0Q-16 5 -9 21Q-11 34 -2 35Q-6 30 -5 15L6 11L12 5Z')
      +path('M-8 11Q2 14 9 10Q13 26 1 31Q-11 24 -8 11Z',cream,.53,shade)
      +line('M-8 17Q0 21 9 17M-6 22Q1 26 7 22',.57,shade);
    head='M-24 -18C-23 -44 20 -46 24 -20Q29 1 9 5L6 4Q0 7 -8 4C-21 3 -27 -5 -24 -18Z';
    collar=both(moving('palp',9,0,path('M9 -2Q24 5 10 14Q16 7 6 4Z',claw,.76)+glint('M13 2Q18 6 14 10')));
    mask=both(flat('M21 -22Q25 -12 20 -5Q12 3 2 -3Q16 -3 21 -22Z',shade)
      +spots([[16,-29,1.3],[20,-25,.74],[14,-32,.51]],cream))
      +moving('shine',0,-30,path('M0 -37Q-3 -29 6 -32Q4 -27 -1 -28Q-9 -31 0 -37Z',sun,.4,shade))
      +glint('M-21 -24Q-19 -32 -11 -34');
    break;
  case 'bean': // Crooktail — curved spine, cheek tufts and contrasting belly.
    chest=flat('M-8 -8C-27 3 -24 26 -9 31Q-2 33 4 26Q-4 28 -5 23L-2 24Q-9 6 13 -3Z',cream)
      +shadow('M-21 -5Q-29 15 -22 25Q-14 39 6 28Q-2 42 -20 32Q-35 18 -21 -5Z')
      +flat('M-18 -1L-26 2L-27 5ZM-19 6L-28 9L-27 13ZM-20 17L-27 19L-26 23Z',deep);
    head='M-16 -24L-21 -26L-15 -30Q-14 -38 -4 -37L-6 -41Q0 -41 3 -37Q18 -40 22 -25Q24 -20 29 -19L24 -16L27 -13L21 -12Q10 -1 0 -4Q-19 -6 -19 -20L-23 -21Z';
    if(natural)behind=at(3,0,both(moving('fan',13,-26,path('M8 -29Q15 -44 26 -43L25 -34L22 -36Q22 -25 12 -23Z')+flat('M13 -29L23 -40Q20 -30 13 -27',rose))));
    mask=at(3,-21,both(flat('M4 -10Q20 -13 15 4Q11 4 9 8L8 4L5 6Z',deep)))
      +flat('M-13 -14Q2 -13 2 -18Q5 -13 20 -14Q12 -2 -3 -6Z',cream)+at(3,-13,whiskers,.89)+glint('M-12 -31Q-9 -36 -5 -35');
    break;
  case 'slug': // A hooded swamp slug with an undulating foot.
    chest=flat('M9 6Q22 6 27 23Q20 19 15 27Z',deep)+spots([[22,22,2.1],[26,27,1.5],[29,24,.84],[19,16,.9]],light)
      +moving('fringe',1,35,path('M-34 31Q-15 36 2 32Q17 31 21 33Q37 34 41 25Q44 35 33 38Q9 42 -28 40Q-38 40 -34 31Z',cream,.77)
        +line('M-30 35Q-24 39 -20 35T-9 36T1 35T11 36T22 35T32 35',.7,shade));
    head='M-31 9Q-34 -9 -17 -13Q-2 -17 8 -6Q13 0 12 11L17 17Q21 28 7 28L-4 26Q-22 34 -33 24Q-38 19 -31 9Z';
    if(natural&&c.parts.eyes!=='stalks')behind=at(-10,0,both(moving('feel',13,-4,path('M11 -2Q21 -15 20 -22C15 -26 21 -34 25 -29Q30 -24 23 -21L17 3Z',fur)
      +dot(22.7,-26,2.7,rose)+dot(21.8,-27,.91,sun))));
    mask=shadow('M-34 17Q-31 25 -7 24Q7 28 17 20Q17 30 -5 25Q-30 34 -34 17')
      +glint('M-28 1Q-27 -7 -19 -9')+spots([[-16,-10,.93],[6,15,1.8],[10,17,.95],[9,12,.61],[-29,13,1.2]],sun)
      +flat('M-26 15Q-18 11 -10 14Q-6 11 3 15Q-6 28 -18 23Z',light);
    break;
  case 'spindle': // Night runner — mantis, with a folding breastplate.
    chest=path('M-7 -10Q0 -6 8 -10L5 9L0 13L-5 9Z',deep,.81)
      +both(flat('M3 9L13 -4L13 -9L6 -5Z',shade)
      +path('M2 12Q13 18 14 26L6 32L0 28Z',base,.64))
      +line('M-10 20Q0 26 11 20M-10 25Q0 31 11 25',.56,shade);
    head='M-17 -33Q-15 -43 0 -41Q15 -44 17 -33L20 -36Q20 -24 11 -21Q9 -12 0 -12Q-7 -13 -11 -21Q-20 -23 -20 -35Z';
    mask=both(flat('M1 -39Q13 -41 16 -34L13 -27L12 -29L9 -22L4 -25Z',deep)
      +path('M8 -23Q15 -16 4 -11Q10 -16 5 -20Z',claw,.64)
      +glint('M14 -37L10 -38'))+flat('M-3 -38L0 -40L4 -38L0 -28Z',light);
    if(natural)behind=both(moving('feel',13,-31,path('M12 -30Q12 -41 25 -44Q20 -40 21 -36Z',fur,.74)+line('M16 -35L21 -40',.62,shade)));
    break;
  case 'gown': // Veil ray — broad fins, a keel and paired sensory lobes.
    chest=both(moving('fin',15,1,path('M14 -11C21 1 32 10 41 0Q43 11 30 16L35 19Q28 25 21 20Q26 27 19 31L9 23',fur)
      +flat('M17 2Q29 18 39 7Q34 17 23 15L28 19L20 17L20 23L14 17Z',deep)
      +line('M23 12L26 13M19 10L21 12M22 17L22 18',.76,light)))
      +path('M-12 -7Q0 0 13 -7L16 11Q10 30 0 38Q-12 26 -16 11Z',cream,.64,shade)
      +both(line('M5 7Q9 6 12 3M5 12Q9 11 12 8M5 17Q9 16 11 13',.89,shade));
    head='M-19 -22Q-19 -37 -2 -34Q10 -36 20 -26L26 -28L22 -21Q23 -13 17 -10L16 -4L11 -6L5 -2L0 -4L-5 -2L-13 -6L-16 -3L-17 -9Q-26 -14 -25 -29Z';
    mask=both(flat('M2 -29Q14 -36 20 -23L23 -25Q19 -14 10 -15L11 -11L4 -14Z',deep)
      +spots([[15,-13,.87],[17,-14,.6],[14,-11,.45]],sun))
      +flat('M-9 -11L0 -15L10 -11Q0 0 -9 -11Z',cream)+glint('M-16 -27Q-13 -32 -7 -32');
    break;
  case 'stack': // Puff toad — heavy haunches and an inflatable throat.
    chest=both(path('M20 10Q31 5 33 19Q34 32 16 31L14 27Q20 24 19 17',fur,.85)
      +flat('M30 18Q30 31 16 29Q19 23 22 23Z',shade)
      +spots([[27,14,1.2],[30,17,.71],[28,18,.5]],deep))
      +moving('throat',0,-9,path('M-16 -10C-23 0 -25 30 0 32C25 32 24 0 16 -10Z',cream,.74,shade)
      +line('M-13 4Q0 11 14 4M-16 9Q0 16 16 9',.57,shade)+glint('M-14 16Q-14 22 -9 24'));
    head='M-24 -17Q-19 -20 -18 -28Q-16 -42 -6 -40Q0 -36 5 -39Q17 -44 20 -27Q20 -23 25 -18C29 -2 -27 .2 -24 -17Z';
    mask=both(flat('M3 -32Q6 -42 15 -36Q19 -32 16 -21L11 -19L6 -19Z',deep)
      +spots([[17,-18,.91],[19,-15,.74],[21,-17,.59]],shade))
      +flat('M-21 -14Q-10 -19 0 -18Q12 -19 22 -14Q19 -7 2 -6Q-16 -6 -21 -14Z',cream)
      +glint('M-15 -29Q-14 -38 -7 -38M10 -37Q14 -37 16 -32');
    break;
  case 'carapace': // Shellback — shield plates behind the low face.
    chest=both(path('M1 -25Q18 -23 25 -15L19 -7L5 -6Z',deep,.76)
      +path('M24 -15Q35 -7 34 10L28 13L20 1L19 -7Z',shade,.76)
      +line('M31 10L33 16M29 17L30 22M23 -12L28 -8',1,cream)
      +glint('M9 -21Q17 -19 21 -14'))
      +path('M-10 -24Q0 -29 10 -24L5 -10L-4 -10Z',fur,.69)
      +flat('M-21 19Q0 24 22 18Q16 32 0 32Q-14 31 -21 19Z',cream);
    head='M-23 6Q-26 -12 -10 -13Q0 -10 11 -13Q27 -12 24 5L27 11L22 10Q19 24 0 24Q-21 23 -23 11L-27 13Z';
    mask=both(flat('M18 1Q21 11 17 15L18 13Q15 19 8 20Q19 22 23 8Z',shade)
      +spots([[16,11,.73],[19,10,.7],[17,8,.43]],sun))
      +glint('M-21 -5Q-19 -10 -12 -11');
    collar=both(moving('palp',16,17,path('M16 13Q28 21 11 27Q17 21 12 19Z',claw,.81)+glint('M18 17Q20 20 17 22')));
    break;
  case 'grub': // Gloom grub — three soft rings and sensitive mouth bristles.
    chest=shadow('M-18 -8Q-18 1 12 1L17 5Q-11 8 -17 3Q-11 20 17 16Q-1 24 -17 16Q-20 7 -16 0Z')
      +moving('ring',0,22,path('M-16 18Q0 24 16 18C37 48 -35 44 -16 18Z',fur,.83)+shadow('M-18 26Q-8 39 18 29Q17 39 -1 38Q-16 37 -18 26'))
      +both(spots([[13,9,2.1],[14,25,1.7],[12,31,.79]],deep)+spots([[12,8,.69],[13.5,24,.6]],sun))
      +line('M-15 2Q1 8 16 1',.71)+glint('M-15 9L-14 12M-14 24L-15 26');
    head='M-20 -23C-22 -41 -8 -45 1 -40Q18 -44 20 -26Q24 -8 0 -6Q-24 -8 -20 -23Z';
    mask=flat('M-18 -16Q-14 -24 -4 -22Q6 -24 15 -21L18 -16Q5 -1 -13 -11Z',cream)
      +both(flat('M2 -37L7 -31L12 -38Q8 -40 2 -37',shade)+spots([[13,-17,.8],[15,-16,.7],[14,-15,.46]],rose))
      +at(0,-17,whiskers,.83)+glint('M-17 -29Q-14 -40 -8 -39');
    break;
  case 'shard': // Ruffwing — sharp cheek fans and interlocking scapulars.
    chest=both(path('M9 -8L22 -6L17 6L21 13L16 11L14 23L9 20L5 25L1 16Z',deep,.76)
      +flat('M19 0L14 3L10 12L16 7L12 9ZM16 9L10 15L10 18Z',light))
      +flat('M-12 -9L0 -6L12 -9L9 5L6 3L3 15L0 22L-6 12L-7 6L-10 8Z',cream)
      +at(0,19,plumes,.78);
    head='M-20 -22L-23 -38L-11 -34Q-6 -39 2 -37L3 -41L7 -36L13 -34L23 -37L20 -24L26 -20L19 -19L22 -14L16 -14L15 -9L9 -9L0 -3L-9 -8L-16 -9L-15 -14L-22 -13L-20 -18L-26 -20Z';
    mask=both(moving('ruff',14,-19,flat('M3 -26L18 -33L16 -25L21 -21L16 -21L18 -16L14 -17L12 -11L7 -12Z',deep)
      +line('M14 -17L17 -14M17 -20L20 -19',.65,light)))
      +flat('M-12 -18Q0 -15 12 -18L9 -12L0 -6L-9 -11Z',cream)+glint('M-18 -34L-13 -32M-8 -34L-4 -35');
    break;
  case 'sprout': // Fen newt — paired branching gills.
    chest=both(shadow('M21 13Q29 32 6 39Q14 27 15 14Z')+spots([[18,24,1.36],[20,21,.76],[19,28,.6]],sun))
      +moving('throat',0,14,path('M-15 5Q1 11 16 6Q20 33 0 39Q-20 35 -15 5Z',cream,.61,shade)
        +line('M-10 27Q0 31 10 27M-8 32Q0 35 7 32',.5,shade));
    behind=both(moving('gill',18,-3,path(natural?'M18 -2C20 -12 31 -25 37 -22L29 -9Q42 -17 43 -10L32 -1Q45 -5 42 3Q35 12 19 8Z':'M17 -2L33 -6L29 1Q43 -4 39 4Q30 12 20 9Z',ear,.87)
      +line(natural?'M21 5L37 2M18 1L37 -9M22 -2L32 -16':'M20 5L35 3M21 2L30 -3',.76,cream)));
    head='M-24 -6Q-23 -23 -11 -21Q-3 -18 7 -20Q22 -25 25 -7C34 24 -36 23 -24 -6Z';
    mask=flat('M-22 4Q-18 -1 -8 3Q0 0 9 3Q20 -1 23 3Q20 14 0 15Q-18 14 -22 4Z',light)
      +both(spots([[18,4,1.28],[16,7,.74],[14,4,.53]],rose))
      +glint('M-21 -9Q-17 -21 -10 -19M10 -19L14 -19');
    break;
  case 'owlet':
    chest=both(moving('ruff',19,7,path('M17 -4Q32 4 29 23L24 18L24 26L18 22L12 18Z',deep,.73)
      +flat('M20 13L25 16L21 9L24 10L19 3Z',light)))
      +flat('M-18 7Q0 14 17 7L14 16L16 16L11 25L9 23L1 31L-4 26L-6 28L-15 18L-12 17Z',cream)
      +both(line('M2 20L5 22L9 18M8 15L11 16L13 14M1 26L4 25',.97,shade));
    head='M-26 -7Q-28 -18 -27 -32L-14 -24Q0 -29 14 -24L27 -32L26 -10L30 -3L26 -2L28 4L23 3Q17 14 4 13L0 17L-4 13Q-19 14 -23 3L-28 5L-26 -2L-30 -4Z';
    mask=both(flat('M0 -15Q19 -31 24 -8Q25 9 5 10L0 13Z',cream)
      +flat('M0 -14Q17 -24 25 -29L21 -19L17 -20L14 -16L11 -17Z',deep)
      +flat('M2 -12Q9 -23 19 -13L20 -14Q26 2 9 3L3 0Z',shade)
      +line('M19 4L22 1M15 7L17 5',.77,shade))
      +glint('M-23 -26L-15 -21M-9 -23L-5 -24');
    break;
  default: throw new Error('Missing creature illustration');
  }
  const torso=path(body)+chest+rim(body);
  const skull=behind+path(head)+mask+rim(head)+extra;
  return {torso,skull,collar};
}
