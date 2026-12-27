// Authored miniature sets. The route chooses the material, light and scale;
// the actual saved crew and recovered objects are mounted by the view.
import { paintedSet } from './stage-art.js';
const DRAWER = `
 <path fill="#261820" d="M0 0h1000v500H0z"/>
 <path fill="#5a3730" stroke="#201529" stroke-width="6" d="M22 20h956v356H22z"/>
 <path fill="#75493a" d="M36 34h928v328H36z"/>
 <path fill="#472824" opacity=".4" d="M36 34h928v38H36zM36 34h36v328H36zM928 34h36v328h-36z"/>
 <path fill="#8e5a42" stroke="#201529" stroke-width="6" d="M0 376 82 318h838l80 58v124H0z"/>
 <g fill="none" stroke="#b07a54" stroke-width="3" opacity=".48"><path d="M40 89q260-21 468 0t455-4M36 151q230 20 489-1t439 3M36 270q240-20 477 0t448-4M0 435q315-34 530-2t470-5M80 350q323-24 835 1"/></g>
 <g fill="none" stroke="#201529" stroke-width="2" opacity=".3"><path d="M62 110l32-16m-22 24 38-18M890 120l26-14m10 18 24-12M120 410l44-8m540 12 52-6"/></g>
 <ellipse cx="182" cy="306" rx="110" ry="18" fill="#170e27" opacity=".36"/>
 <path fill="#412a31" stroke="#201529" stroke-width="6" d="m74 33 210-5 15 271-229 7z"/>
 <path fill="#b19baa" stroke="#201529" stroke-width="5" d="m104 43 109-7 14 134c2 25-34 62-77 61-59-2-42-39-17-64z"/>
 <path fill="#6d5669" opacity=".38" d="m182 39 31-3 14 134c2 22-24 52-58 60 28-14 38-46 28-86z"/>
 <path fill="none" stroke="#edd4d6" stroke-width="8" stroke-linecap="round" d="m108 69 102-7m-99 26 101-7m-86 97 39 28"/>
 <ellipse cx="430" cy="218" rx="88" ry="15" fill="#170e27" opacity=".3"/>
 <path fill="#bd9c7e" stroke="#201529" stroke-width="6" stroke-linejoin="round" d="m343 80 164-9 9 131-163 13z"/>
 <path fill="#614b46" stroke="#201529" stroke-width="4" d="m358 94 134-6 6 43-133 8z"/>
 <path fill="none" stroke="#f0d9b8" stroke-width="3" opacity=".45" d="m354 88 142-8"/>
 <path fill="none" stroke="#8e725e" stroke-width="4" stroke-linecap="round" d="m367 161 116-8m-112 24 73-5"/>
 <circle cx="422" cy="80" r="8" fill="#d7b474" stroke="#201529" stroke-width="3"/>
 <path fill="none" stroke="#201529" stroke-width="9" d="M293 0q7 41 113 36t173 18 210-26"/>
 <path fill="none" stroke="#d1ab7b" stroke-width="5" d="M293 0q7 41 113 36t173 18 210-26"/>
 <ellipse cx="595" cy="322" rx="72" ry="16" fill="#170e27" opacity=".36"/>
 <g stroke="#201529" stroke-width="6" stroke-linejoin="round"><path fill="#75606c" d="m540 168 97-6 5 149-101 4z"/><ellipse cx="590" cy="165" rx="66" ry="19" fill="#b98e60"/><ellipse cx="593" cy="312" rx="66" ry="19" fill="#9c7248"/></g>
 <path fill="#201529" opacity=".28" d="m608 166 29-3 5 148-34 2z"/>
 <g stroke="#e3b6c6" stroke-width="4" stroke-linecap="round" opacity=".82"><path d="m551 198 77-6m-76 22 77-6m-76 22 77-6m-76 22 77-6m-76 22 77-6"/></g>
 <ellipse cx="806" cy="304" rx="58" ry="12" fill="#170e27" opacity=".38"/>
 <path fill="#3d3030" stroke="#201529" stroke-width="6" d="M756 85h99v210h-99z"/>
 <path fill="#dbb985" stroke="#201529" stroke-width="4" d="M768 96h76v188h-76z"/>
 <path fill="#9d7460" stroke="#201529" stroke-width="4" d="M777 107h58v128h-58z"/>
 <ellipse cx="806" cy="164" rx="19" ry="27" fill="#695464" stroke="#201529" stroke-width="4"/>
 <path fill="none" stroke="#fff0d4" stroke-width="3" opacity=".45" d="M775 104h60M793 148q6-8 14-8"/>
 <path fill="#625049" stroke="#201529" stroke-width="6" d="m927 0 24 0v341h-24z"/>
 <path fill="url(#expedition-drawer-light)" d="M896 26 520 387h480V23z"/>
 <path fill="#452a28" stroke="#201529" stroke-width="6" d="M0 462h1000v38H0z"/>
 <path stroke="#c08d59" stroke-width="5" d="M0 465h1000"/>
 <ellipse cx="480" cy="405" rx="310" ry="32" fill="#170e27" opacity=".28"/>
 <g fill="#d9b884" stroke="#201529" stroke-width="1.5"><circle cx="63" cy="395" r="4"/><circle cx="887" cy="415" r="3.5"/><circle cx="451" cy="367" r="2.8"/></g>`;

const FRIDGE = `
 <path fill="#13292d" d="M0 0h1000v500H0z"/>
 <path fill="#26484a" stroke="#142329" stroke-width="6" d="M21 25h958v340H21z"/>
 <path fill="#4c7a78" d="M39 38h924v304H39z"/>
 <path fill="#1e3c40" opacity=".42" d="M39 38h924v34H39zM920 38h43v304h-43z"/>
 <path fill="#6c918e" stroke="#142329" stroke-width="6" d="m0 372 73-63h854l73 63v128H0z"/>
 <path fill="#93b9ae" stroke="#142329" stroke-width="5" d="M85 0h39v311H85z"/>
 <g stroke="#cce3d8" stroke-width="2" opacity=".36"><path d="m143 37 66 77m-50-67 238 276M377 40l146 173M838 40l116 141M504 50l77 89M0 397h1000M18 437h960"/></g>
 <ellipse cx="776" cy="328" rx="102" ry="18" fill="#132328" opacity=".42"/>
 <path fill="#afc7b6" stroke="#1a2c32" stroke-width="7" stroke-linejoin="round" d="M704 58h143v24q20 21 20 63v173H683V145q0-41 21-63z"/>
 <path fill="#5d7d76" opacity=".32" d="M812 84h35q20 21 20 63v170h-55z"/>
 <rect x="692" y="31" width="166" height="38" rx="8" fill="#799897" stroke="#1a2c32" stroke-width="6"/>
 <path fill="#decb9b" stroke="#1a2c32" stroke-width="4" d="M704 151h142v93H704z"/>
 <path fill="#5c8d78" stroke="#1a2c32" stroke-width="3" d="M756 178q42-19 44 23 0 25-40 26-39-4-27-31z"/>
 <path stroke="#f2f8e4" stroke-width="9" opacity=".72" stroke-linecap="round" d="M710 92q-13 17-13 42v112"/>
 <ellipse cx="310" cy="346" rx="126" ry="18" fill="#132328" opacity=".38"/>
 <path fill="#d7d0ad" stroke="#1a2c32" stroke-width="6" stroke-linejoin="round" d="M217 268h178l35 68H190z"/>
 <path fill="#e8dfbd" stroke="#1a2c32" stroke-width="5" stroke-linejoin="round" d="m217 268 30-125h123l25 125z"/>
 <path fill="#728974" stroke="#1a2c32" stroke-width="4" d="M254 155h109l15 78H237z"/>
 <g fill="#baae70" stroke="#1a2c32" stroke-width="2"><circle cx="260" cy="191" r="11"/><circle cx="329" cy="178" r="8"/><circle cx="343" cy="219" r="7"/></g>
 <ellipse cx="514" cy="344" rx="84" ry="15" fill="#132328" opacity=".38"/>
 <path fill="#7caaaa" stroke="#1a2c32" stroke-width="7" stroke-linejoin="round" d="M441 203h145l-16 130H458z"/>
 <path fill="#3a666b" opacity=".35" d="M538 205h46l-15 126h-34z"/>
 <ellipse cx="514" cy="202" rx="78" ry="13" fill="#bacbc0" stroke="#1a2c32" stroke-width="5"/>
 <path fill="#d2b580" stroke="#1a2c32" stroke-width="3" d="m498 223 34-3 2 63-34 4z"/>
 <path fill="#1a3438" stroke="#142329" stroke-width="5" d="M16 365h968v20H16z"/>
 <path fill="#c1d2be" opacity=".24" d="m143 0 58 0 440 413-252 4z"/>
 <path fill="#e5ebc5" stroke="#1a2c32" stroke-width="5" d="M82 0h48v49q-24 20-48 0z"/>
 <path fill="url(#expedition-fridge-light)" d="M40 0h525v480H40z"/>
 <ellipse cx="496" cy="425" rx="362" ry="25" fill="#12282d" opacity=".28"/>
 <g fill="#b9d4c2" stroke="#1a2c32" stroke-width="2.5" stroke-linejoin="round"><path d="m64 430 23-25 28 23zM824 448l31-24 18 25zM932 380l12-17 21 19z"/></g>
 <path fill="#204044" stroke="#142329" stroke-width="6" d="M0 467h1000v33H0z"/>
 <path stroke="#9ebdae" stroke-width="6" d="M0 470h1000"/>`;

const CUPBOARD = `
 <path fill="#202426" d="M0 0h1000v500H0z"/>
 <path fill="#4a463c" stroke="#1a1820" stroke-width="6" d="M23 20h954v335H23z"/>
 <path fill="#6c6953" d="M42 36h916v310H42z"/>
 <path fill="#2e2d26" opacity=".4" d="M42 36h916v32H42zM42 36h38v310H42z"/>
 <path fill="#8e8870" stroke="#1a1820" stroke-width="6" d="M0 375 73 315h854l73 60v125H0z"/>
 <g fill="none" stroke="#aea588" stroke-width="3" opacity=".35"><path d="M150 40v307M344 39v307M540 38v308M738 38v307M934 38v308M0 426q289-31 517 0t482-8"/></g>
 <g fill="none" stroke="#201529" stroke-width="2" opacity=".28"><path d="M84 120l18-10m640 16 20-12M200 410l42-6m480 8 48-6"/></g>
 <ellipse cx="168" cy="346" rx="68" ry="12" fill="#170e27" opacity=".38"/>
 <path fill="#393e36" stroke="#201529" stroke-width="6" d="M107 157h121v184H107z"/>
 <path fill="#b19c70" stroke="#201529" stroke-width="6" d="M115 117h104v211H115z"/>
 <path fill="#7c6c4a" opacity=".36" d="M192 120h25v206h-25z"/>
 <path fill="#e0cf9f" stroke="#201529" stroke-width="5" d="M112 115h110v25H112z"/>
 <path fill="#63736a" stroke="#201529" stroke-width="4" d="m125 184 84-7v96l-85 5z"/>
 <path fill="#baac7d" stroke="#201529" stroke-width="3" d="m157 202 25 0v53h-25z"/>
 <ellipse cx="581" cy="356" rx="108" ry="18" fill="#170e27" opacity=".4"/>
 <path fill="none" stroke="#201529" stroke-width="15" d="M639 204q100-37 88 73-4 34-51 39"/>
 <path fill="none" stroke="#bfb291" stroke-width="9" d="M639 204q100-37 88 73-4 34-51 39"/>
 <path fill="#a47d58" stroke="#201529" stroke-width="7" stroke-linejoin="round" d="M497 202q-18 21-18 57 0 95 101 96 103-1 103-93 0-38-20-60z"/>
 <path fill="#5d3f2b" opacity=".34" d="M620 206q24 22 24 58 0 64-58 88 94-2 94-90 0-36-20-58z"/>
 <ellipse cx="581" cy="201" rx="90" ry="18" fill="#d4b47b" stroke="#201529" stroke-width="6"/>
 <path fill="#5c6856" stroke="#201529" stroke-width="7" d="M533 200q-15-54 46-55 57 0 51 54z"/>
 <path fill="#cfab76" stroke="#201529" stroke-width="5" stroke-linejoin="round" d="m489 265-81-44-17 15 93 84z"/>
 <path stroke="#f0cd96" stroke-width="11" stroke-linecap="round" opacity=".72" d="M504 243q-6 63 34 85"/>
 <ellipse cx="860" cy="328" rx="50" ry="12" fill="#170e27" opacity=".36"/>
 <path fill="#a7b4a0" stroke="#201529" stroke-width="6" d="M815 157h94l-9 164h-77z"/>
 <path fill="#6d7a69" opacity=".32" d="M880 160h26l-8 158h-20z"/>
 <path fill="none" stroke="#c9ceae" stroke-width="8" stroke-linecap="round" d="M849 62q-24 37 9 79m22-67q22 34-7 78"/>
 <path fill="#384039" stroke="#201529" stroke-width="5" d="M295 294h89v54h-89z"/>
 <path fill="#baa66f" stroke="#201529" stroke-width="6" stroke-linejoin="round" d="m289 292 54-79 50 82z"/>
 <path fill="#d6c18c" stroke="#201529" stroke-width="5" d="M283 298h110v14H283z"/>
 <path fill="#23332f" stroke="#1a1820" stroke-width="5" d="M28 351h944v20H28z"/>
 <path fill="url(#expedition-cupboard-light)" d="M0 0h550v480H0z"/>
 <path stroke="#201529" stroke-width="5" opacity=".55" d="M32 87q358 31 944-22"/>
 <path stroke="#b4b68c" stroke-width="2.5" opacity=".6" d="M32 87q358 31 944-22"/>
 <g fill="#d6c997" stroke="#201529" stroke-width="3"><path d="m198 84 12 24 12-24M294 87l12 24 12-24M386 85l12 24 12-24"/></g>
 <ellipse cx="507" cy="418" rx="332" ry="24" fill="#170e27" opacity=".28"/>
 <path fill="#3b4036" stroke="#1a1820" stroke-width="6" d="M0 466h1000v34H0z"/>
 <path stroke="#c0ab7d" stroke-width="6" d="M0 468h1000"/>`;

export function expeditionSet(route, scope = '') {
 const key=['drawer','fridge','cupboard'].includes(route)?route:'drawer';
 const baseId='expedition-'+key+'-light';
 const lightId=scope?baseId+'-'+scope:baseId;
 const glow=key==='drawer'?'#edcb8e':key==='fridge'?'#f0f4c6':'#f3dba3';
 const body=scope?(key==='drawer'?DRAWER:key==='fridge'?FRIDGE:CUPBOARD).replaceAll('url(#'+baseId+')','url(#'+lightId+')'):(key==='drawer'?DRAWER:key==='fridge'?FRIDGE:CUPBOARD);
 return '<svg class="expedition-set" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="'+lightId+'"><stop stop-color="'+glow+'" stop-opacity=".22"/><stop offset="1" stop-color="'+glow+'" stop-opacity="0"/></radialGradient></defs>'+body+paintedSet(key,1000,500)+
  '<g class="trail-air" fill="'+glow+'" opacity=".68"><circle cx="327" cy="182" r="3"/><circle cx="460" cy="232" r="2"/><circle cx="596" cy="124" r="3"/><circle cx="742" cy="232" r="2"/><circle cx="228" cy="308" r="2"/></g></svg>';
}

export function expeditionTool(gear) {
 const drawing=gear==='biscuit'
  ?'<ellipse cx="40" cy="70" rx="22" ry="4" fill="#170e27" opacity=".32"/><path fill="#bd9356" stroke="#201529" stroke-width="2.6" stroke-linejoin="round" d="m22 15 30-3 15 20-6 30-31 7-20-22z"/><path fill="#e3b674" stroke="#201529" stroke-width="1.8" d="m27 21 24-3 10 17-5 22-24 6-16-17z"/><path fill="none" stroke="#fff0d0" stroke-width="2" stroke-linecap="round" opacity=".55" d="m22 25 18-3"/><g fill="#6b4228" stroke="#201529" stroke-width="1"><circle cx="29" cy="35" r="3"/><circle cx="47" cy="30" r="3"/><circle cx="39" cy="48" r="3"/><circle cx="52" cy="50" r="2.2"/><circle cx="26" cy="51" r="2.2"/></g>'
  :gear==='lantern'
  ?'<ellipse cx="40" cy="72" rx="21" ry="3.8" fill="#170e27" opacity=".34"/><path fill="none" stroke="#201529" stroke-width="7.6" stroke-linecap="round" d="M29 22V16q11-16 22 0v6"/><path fill="none" stroke="#d6b88a" stroke-width="3.6" stroke-linecap="round" d="M29 22V16q11-16 22 0v6"/><path fill="#726151" stroke="#201529" stroke-width="2.4" stroke-linejoin="round" d="M22 22h36l-4 10 7 32H19l7-32z"/><path fill="#f0d696" stroke="#201529" stroke-width="2" d="m30 34-5 24h30l-5-24z"/><path fill="#aa926b" stroke="#201529" stroke-width="2.2" d="M18 64h44v7H18zM22 23h36v7H22z"/><path fill="#fff3c1" stroke="#c98d36" stroke-width="1" d="M37 39h6l3 16H34z"/><path fill="none" stroke="#fff8dc" stroke-width="1.6" stroke-linecap="round" opacity=".65" d="m32 38-3 15"/>'
  :'<ellipse cx="32" cy="70" rx="20" ry="3.8" fill="#170e27" opacity=".32"/><path fill="#aa746e" stroke="#201529" stroke-width="2.4" d="M13 28h27v35H13z"/><path fill="#7a4c47" opacity=".35" d="M30 28h10v35H30z"/><ellipse cx="26" cy="27" rx="20" ry="7" fill="#bd9e70" stroke="#201529" stroke-width="2.2"/><ellipse cx="26" cy="27" rx="6" ry="2.2" fill="#201529"/><ellipse cx="26" cy="63" rx="20" ry="7" fill="#9c7e52" stroke="#201529" stroke-width="2.2"/><path fill="none" stroke="#f0cbc4" stroke-width="2.6" stroke-linecap="round" d="M15 36h23M15 43h23M15 50h23"/><path fill="none" stroke="#201529" stroke-width="5.2" stroke-linecap="round" d="M36 49q19-35 30-27t-6 42q-3 5-6 0l-5-15"/><path fill="none" stroke="#dcb6ae" stroke-width="2.6" stroke-linecap="round" d="M36 49q19-35 30-27t-6 42q-3 5-6 0l-5-15"/><path fill="none" stroke="#201529" stroke-width="6.4" stroke-linecap="round" d="m54 65 15-43q1-8-6-6-7 1-4 8l9 32q2 8-6 9z"/><path fill="none" stroke="#e4e5d6" stroke-width="2.8" stroke-linecap="round" d="m54 65 15-43q1-8-6-6-7 1-4 8l9 32q2 8-6 9z"/>';
 return '<svg viewBox="0 0 80 80" class="expedition-tool-art" aria-hidden="true">'+drawing+'</svg>';
}
