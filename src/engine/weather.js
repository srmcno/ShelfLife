// Eight local forecasts per day. Never advances the household simulation.
export const WEATHER = {
  clear:['Clear moonlight','Every shadow is exactly where we left it. Almost.'],
  rain:['Steady rain','The drops on the glass are racing. Number seven is cheating.'],
  storm:['Thunderstorm','A rumble outside. Someone moves a little closer to the lamp.'],
  fog:['Thick fog','The window has misplaced the entire street.'],
  frost:['Hard frost','Tiny ferns are growing on the wrong side of the glass.'],
  bloodmoon:['Blood moon','The moon blushes. Someone has read its diary.']
};
export function weatherAt(now=Date.now()){
  const d=new Date(now), m=d.getMonth(), period=Math.floor(d.getHours()/3);
  let h=2166136261;
  for(const c of [d.getFullYear(),m,d.getDate(),period].join('/')) h=Math.imul(h^c.charCodeAt(0),16777619);
  const n=((h^(h>>>16))>>>0)%100;
  if((period<2||period>=6) && n<(m===9?22:5))return 'bloodmoon';
  if(n<13)return 'storm';
  if(n<33)return 'rain';
  if(n<(m===9?73:48))return 'fog';
  if(n<78 && (m<=1||m===11))return 'frost';
  return 'clear';
}
export function seenWeather(ids){
  return [...new Set((Array.isArray(ids)?ids:[]).filter(x=>typeof x==='string'&&Object.hasOwn(WEATHER,x)))];
}
