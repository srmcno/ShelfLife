import { MOMENTS,albumCast } from '../album-state.js';
import { ROOMS } from '../content/decor.js';
import { renderPetSprite } from '../art/sprite.js';
import { roomScene } from '../art/wardrobe.js';
import { save } from '../state.js';
import { toast } from './toast.js';

const el=(tag,cls,label)=>{
  const node=document.createElement(tag);
  node.className=cls;
  if(label!=null)node.textContent=label;
  return node;
};
export function initAlbum(state,cloud,social,sync) {
  const root=document.getElementById('familyAlbum');
  let index=0;
  function display(focus) {
    const list=state.album||[];
    const active=social.active() && cloud.userId();
    root.hidden=!list.length;
    root.replaceChildren();
    if(root.hidden)return;
    index=Math.max(0,Math.min(index,list.length-1));
    const item=list[index];
    const control=(name,text,fn)=>{
      const button=el('button','btn btn-sm',text);
      button.type='button';button.dataset.album=name;
      button.addEventListener('click',fn);return button;
    };
    const header=el('div','album-bar');
    const heading=el('h3','','Family album');
    const prev=control('prev','‹',()=>{index=(index-1+list.length)%list.length;display('prev');});
    const next=control('next','›',()=>{index=(index+1)%list.length;display('next');});
    prev.setAttribute('aria-label','Newer memory');next.setAttribute('aria-label','Older memory');
    prev.disabled=next.disabled=list.length<2;
    header.append(heading,prev,el('span','',String(index+1)+' / '+list.length),next);
    const print=el('article','album-print');
    print.setAttribute('aria-live','polite');
    const scene=el('div','album-stage');
    scene.style.setProperty('--photo-wall', ROOMS[item.room]?.swatch || '#34203c');
    scene.setAttribute('aria-hidden','true');
    const residents=albumCast(state,item);
    if(residents.length===1 && residents[0].look?.room)scene.innerHTML=roomScene(residents[0].look);
    for(const pet of residents){
      const space=el('div','album-sitter');
      space.append(pet.art?renderPetSprite({...pet,id:'memory-'+pet.id}):el('i','',pet.name[0]));
      scene.append(space);
    }
    const date=new Date(item.at).toLocaleDateString(undefined,{month:'short',year:'numeric',day:'numeric'});
    print.append(scene,el('small','',residents.map(p=>p.name).join(' · ')+'  /  '+date),
      el('h4','',item.title),el('p','',item.text));
    const tools=el('div','album-tools');
    const pin=control('pin',item.pinned?'Unpin':'Pin',()=>{
      if (!item.pinned && list.filter(x=>x.pinned).length>=4) return toast('Unpin one of your four favourites first.');
      if(item.pinned)delete item.pinned;else item.pinned=true;
      if(!save())toast('The album could not be saved. Back up your household.');
      display('pin');
    });
    pin.setAttribute('aria-pressed', String(!!item.pinned));
    tools.append(pin,control('postcard','Make postcard',()=>{
      document.getElementById('museumClose').click();
      window.dispatchEvent(new CustomEvent('shelflife:memory',{detail:{id:item.id}}));
    }));
    root.append(header,print,tools);
    const pins=list.filter(x=>x.pinned);
    if(pins.length){
      const row=el('div','album-tools');
      for(const fav of pins)row.append(control('fav','★ '+fav.title,()=>{index=list.indexOf(fav);display('pin');}));
      root.append(row);
    }
    if(active){
      const selected=state.albumShow?.owner===active && state.albumShow.id===item.id;
      const canShow=item.cast.every(id=>state.pets.some(p=>p.id===id));
      const share=control('show',selected?'Remove from Friends':state.albumShow?.owner===active?'Replace on Friends':'Show to Friends',async()=>{
        if(!social.active() || active!==cloud.userId() || !state.album?.includes(item))return;
        const cloudState=sync.info();
        if(cloudState.status!=='idle' || cloudState.conflict || cloudState.repairable)
          return toast('Finish syncing in Cloud save before changing your shared shelf.');
        const prior=state.albumShow;
        if(selected)delete state.albumShow;
        else state.albumShow={owner:active,id:item.id};
        if(!save()){
          if(prior)state.albumShow=prior;
          else delete state.albumShow;
          return toast('Could not save your change. Check device storage.');
        }
        share.disabled=true;
        try {
          if(!await social.publish({force:true,explicit:true}))throw new Error('Not published');
          if(active===cloud.userId())toast(selected?'Removed from your shelf on show.':'Your friends can see this moment.');
        } catch {if(active===cloud.userId())toast('Saved here. Open Friends online to update your shelf.');}
        if(active===cloud.userId())display('show');
      });
      share.disabled=!selected&&!canShow;
      share.setAttribute('aria-pressed',String(selected));tools.append(share);
      root.append(el('p','hint', canShow ? 'Friends see “'+MOMENTS[item.kind]+'”, the residents and their current bond. The diary text stays private.' : 'Only current residents can be shown to friends.'));
    }
    if(focus)root.querySelector('[data-album="'+focus+'"]')?.focus({preventScroll:true});
  }
  document.getElementById('museumBtn').addEventListener('click',()=>{index=0;display();});
  if(document.getElementById('museumVeil')?.classList.contains('open'))display();
  window.addEventListener('shelflife:state-replacing',()=>root.replaceChildren());
}
