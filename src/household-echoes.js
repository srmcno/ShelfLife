const KINDS = ['opening','welcome','miss','fumble','recover','catch','bath','chase','court','market','expedition'];
const validVariant = event => event.kind==='welcome' ? ['share','keep','sleep-share','sleep-keep'].includes(event.variant) : event.kind==='court' && ['convicted','witness'].includes(event.variant);
export function normalizeEchoes(raw, pets=[], now=Date.now()) {
 const ids=new Set(pets.map(p=>p.id));
 const events=(Array.isArray(raw?.events)?raw.events:[]).filter(e=>e&&KINDS.includes(e.kind)&&ids.has(e.petId)&&Number.isFinite(e.at)&&e.at>=0&&e.at<=now&&typeof e.id==='string').slice(-24).map(e=>({id:e.id.slice(0,120),kind:e.kind,petId:e.petId,at:e.at,...(validVariant(e)?{variant:e.variant}:{})}));
 return {version:1,events,openingDone:raw?.openingDone===true};
}
export function rememberEcho(state,kind,petId,id,now=Date.now(),variant=null) {
 if(!KINDS.includes(kind)||!state.pets.some(p=>p.id===petId)||!Number.isFinite(now)||now<0)return false;
 const journal=state.householdEchoes=normalizeEchoes(state.householdEchoes,state.pets,now);
 if(journal.events.some(e=>e.id===id))return false;
 const last=journal.events.findLast(e=>e.kind===kind&&e.petId===petId);
 if(last&&now-last.at<30000)return false;
 journal.events.push({id,kind,petId,at:now,...(validVariant({kind,variant})?{variant}:{})});journal.events=journal.events.slice(-24);
 if(kind==='opening'||kind==='welcome')journal.openingDone=true;
 return true;
}
export function householdAftermath(state,petId=null) {
 const journal=normalizeEchoes(state.householdEchoes,state.pets);
 const event=journal.events.filter(e=>!petId||e.petId===petId).at(-1);
 if(!event)return null;
 const pet=state.pets.find(p=>p.id===event.petId);if(!pet)return null;
 const lines={opening:['Crumb funeral','buried one crumb in a matchbox coffin. A woodlouse has already taped a quote for the next size up to the lid.'],
 miss:['Premature arrangements','is disputing a coffin invoice. The woodlouse insists being alive is only a temporary setback.'],
 fumble:['Loose wrist','reattached its loose wrist with sewing thread and tested the knot with its teeth. It trusts the stitches more than the arm.'],
 recover:['Funeral cancelled','rescued the ball before the burial. The woodlouse is eating the condolence sandwiches anyway, citing catering fees.'],
 catch:['Something rattles','keeps turning the ball over, listening to the rattle. It suspects a rival tooth has escaped.'],
 bath:['Uninvited bathwater','trapped the bathwater under an upturned teacup. It checks the rim every ten minutes to make sure the water has not escaped.'],
 chase:['After the chase','is picking lint out of a burst seam. The woodlouse left a thimble underneath to collect anything worth reselling.'],
 court:['Back from court','is practising the judge’s voice into an empty teacup. So far, it has found the teacup guilty of looking suspicious.'],
 market:['The market bag','turned the shopping bag inside out to count the pockets. It still suspects the bag kept the best crumb for itself.'],
 expedition:['Back through the crack','is knocking dust from its soles and counting its toes. It will not let the crack keep a souvenir.']};
 const welcomeLines={
  share:['No mourners left','is looking for the crumb’s mourners. Madam Moth ate them first, then offered a discount on the eulogy.'],
  keep:['A bowl-sized coffin','kept the serving for itself. Madam Moth doubled her coffin quote and taped it straight to the rim of the bowl.'],
  'sleep-share':['A sleepy funeral','slept through Madam Moth’s funeral march for the spoonful. The spoon is clean; she left a bill for the humming.'],
  'sleep-keep':['One sleeve shorter','slept while Madam Moth chewed off her own sleeve-thread in protest. She left the bare sleeve beside the bowl, daring anyone to comment.']
 };
 const courtLines={convicted:['The mourning hat','wore a tiny mourning hat home after the conviction. It pulls the brim over its eyes whenever anyone clears a throat.'],witness:['A witness comes home','kept its borrowed court hat on the walk home. It now answers every question with “I was looking at the ceiling.”']};
 const [title,line]=event.kind==='welcome'?(welcomeLines[event.variant]||['Madam Moth was here','still has Madam Moth’s polished spoon beside the bowl, billed as a rental.']):event.kind==='court'?(courtLines[event.variant]||lines.court):lines[event.kind];return {...event,title,text:pet.name+' '+line};
}
