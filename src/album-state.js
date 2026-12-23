// A bounded illustrated record, independent of the short activity feed. Generated
// bodies are frozen as recipes. Reuse large freehand drawings by resident id.
import { normalizeCreature } from './art/creatures.js';
import { safeLook } from './art/wardrobe.js';
import { RELICS } from './content/life.js';
import { ROOMS } from './content/decor.js';

export const MOMENTS = Object.freeze({
  mystery:'On the case', household:'Household business', residency:'An anniversary',
  celebration:'A celebration', outing:'Beyond the shelf', housewarming:'Moving in',
  care:'A little care', visitor:'Company', portrait:'A new look', friendship:'Friends came by'
});
const limit=16;
const plain = (s,n)=>typeof s==='string' ? s.trim().slice(0,n) : '';
const roomOf = value=> typeof value==='string' && Object.hasOwn(ROOMS,value) ? value : 'aubergine';
function portrait(pet) {
  if (!pet || !plain(pet.id,100)) return null;
  const raw=pet.art?.creature;
  const image={id:plain(pet.id,100),name:plain(pet.name,36)||'Someone',look:safeLook(pet.look)};
  if (raw && typeof raw==='object') {
    const id=k=>typeof k==='string' && /^[a-zA-Z0-9_-]{1,52}$/.test(k) && !Object.hasOwn(Object.prototype,k) ? k : '';
    const parts=Object.fromEntries(Object.entries(raw.parts||{}).slice(0,16).map(([k,v])=>[k,id(v)]));
    const c=normalizeCreature({seed:plain(raw.seed,80),body:id(raw.body),palette:id(raw.palette),tune:raw.tune,parts,colors:raw.colors});
    image.art={creature:{v:1,seed:c.seed,body:c.body,palette:c.palette,parts:c.parts,tune:c.tune,...(c.colors ? {colors:c.colors} : {})}};
  }
  return image;
}

export function albumCast(state, photo) {
  return (photo?.portraits||[]).map(p=>({
    ...p,art:p.art||state.pets.find(r=>r.id===p.id)?.art||null
  }));
}
// A visiting co-op partner belongs in the private report, never a shared caption.
export function momentCaption(scene) {
  if (scene.kind!=='outing') return plain(scene.text,450);
  const find=RELICS.find(r=>r.id===scene.stage?.object);
  return find ? find.name+'. '+find.line : 'Back from beyond the shelf.';
}
function capture(state,scene) {
  if (!scene || !Object.hasOwn(MOMENTS, scene.kind) || !Number.isFinite(scene.at) ||
      !Number.isSafeInteger(scene.id) || !Array.isArray(scene.cast) || !plain(scene.title,90)) return null;
  const portraits = scene.cast.slice(0,3).map(id=>portrait(state.pets.find(p=>p.id===id))).filter(Boolean);
  if (!portraits.length) return null;
  return {id:scene.id,at:scene.at,kind:scene.kind,room:roomOf(state.decor?.room),
    title:plain(scene.title,90),text:momentCaption(scene),portraits,cast:portraits.map(p=>p.id)};
}

export function photograph(state,scene) {
  const photo=capture(state,scene);
  if (!photo) return;
  const list=state.album ||= [];
  // Routine repeats should not bury a birthday or the end of a case.
  const recent=list.findIndex(x=>!x.pinned && x.id!==state.albumShow?.id && x.kind===photo.kind &&
    x.title===photo.title && x.cast.join()===photo.cast.join() && Math.abs(photo.at-x.at)<86400000);
  if (recent!==-1) list.splice(recent,1);
  list.unshift(photo);
  if(list.length>limit) {
    let index=list.length-1;
    while(index>0 && (list[index].pinned || list[index].id===state.albumShow?.id))index--;
    list.splice(index,1);
  }
}

export function normalizeAlbum(state) {
  const migrated=!Array.isArray(state.album), seen=new Set();
  const old=migrated?[]:state.album.slice(0,limit);
  state.album=[];
  let pins=0;
  for (const p of old) {
    if(!p || !Number.isSafeInteger(p.id) || p.id<0 || seen.has(p.id) ||
      !Number.isFinite(p.at) || p.at<1 || p.at>1e14 || typeof p.kind!=='string' ||
      !Object.hasOwn(MOMENTS,p.kind) || !Array.isArray(p.portraits))continue;
    const portraits=p.portraits.slice(0,3).map(portrait).filter(Boolean);
    if (!portraits.length) continue;
    const photo={id:p.id,at:p.at,kind:p.kind,title:plain(p.title,90)||MOMENTS[p.kind],text:plain(p.text,450),
      room:roomOf(p.room),portraits,cast:portraits.map(r=>r.id)};
    if (p.pinned===true && pins<4) {photo.pinned=true;pins++;}
    state.album.push(photo);seen.add(p.id);
  }
  if (migrated) for(const scene of [...state.life.scenes].reverse())photograph(state,scene);
  state.life.serial=Math.max(state.life.serial||0,...state.album.map(p=>p.id));
  const show=state.albumShow;
  if (show && seen.has(show.id) && typeof show.owner==='string' && /^[\w-]{1,80}$/.test(show.owner))
    state.albumShow={owner:show.owner,id:show.id};
  else delete state.albumShow;
}
