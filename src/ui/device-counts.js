// Explicit device-only opt-in. No account association, timestamps, identifiers or reporting.
const key = 'shelflife.counter.v1';
const labels = ['Quick move-ins tapped','Puzzle moves','Shop taps','Invitations started','Keep taps','Checkout attempts'];
const actions = ['#quickAdopt','[data-cell]','#storeBtn','[data-fr="invite-friend"],[data-sx="recruit-share"]','#postcardKeep','#storeBuy'];
export function initCounts() {
  const panel = document.getElementById('deviceCounts');
  const toggle = panel.querySelector('input'), out = panel.querySelector('output');
  const read = () => {
    try {
      const counts = JSON.parse(localStorage.getItem(key));
      if(Array.isArray(counts)) return labels.map((_,i)=>Number.isSafeInteger(counts[i]) && counts[i]>0 ? counts[i] : 0);
    } catch {}
    return null;
  };
  function render(){
    const counts = read();
    toggle.checked = !!counts;
    out.textContent = counts ? labels.map((label,i)=>label+' '+counts[i]).join(' · ') : '';
  }
  const write = data=>{
    try { if (data) localStorage.setItem(key, JSON.stringify(data)); else localStorage.removeItem(key); }
    catch { out.textContent='Could not change counts on this device.';return; }
    render();
  };
  toggle.addEventListener('change',()=>write(toggle.checked ? labels.map(()=>0) : null));
  document.addEventListener('click',e=>{
    if (!toggle.checked) return;
    const i = actions.findIndex(selector=>e.target.closest?.(selector));
    if(i<0)return;
    const counts=read();
    if(counts){counts[i]++;write(counts);}
  },true);
  window.addEventListener('storage',e=>{if(e.key===key||!e.key)render();});
  render();
}
