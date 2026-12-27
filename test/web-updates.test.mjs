import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initWebUpdates} from '../src/ui/updates.js';

test('a restored Safari tab checks again and never discards an interaction or failed save',async()=>{
  const listeners={},banner={hidden:true},button={querySelector:()=>({})};
  let reloads=0,open=false,writable=false,rev='a'.repeat(40),checks=0;
  const win={navigator:{},setTimeout,clearTimeout,setInterval(){},
    addEventListener:(k,f)=>listeners[k]=f,location:{reload:()=>reloads++},
    fetch:async(url,opts)=>{
      checks++;
      assert.equal(opts.cache,'no-store');
      return {ok:true,json:async()=>({revision:rev})};
    }};
  const doc={readyState:'complete',getElementById:id=>id==='refreshGame'?{addEventListener:(_,f)=>listeners.refresh=f}:id==='updateBanner'?banner:button,
    addEventListener:win.addEventListener,querySelector:()=>open};
  initWebUpdates({window:win,document:doc,commit:'aaaaaaa',save:()=>writable,toast:()=>{}});
  const settle=()=>new Promise(r=>setImmediate(r));
  await settle();
  assert.equal(banner.hidden,true);
  rev='portal';listeners.online();await settle();assert.equal(banner.hidden,true);
  rev='b'.repeat(40);
  listeners.pageshow({persisted:true});await settle();
  assert.equal(checks,3);assert.equal(banner.hidden,false);assert.equal(reloads,0);
  listeners.refresh();assert.equal(reloads,0);
  open=true;writable=true;listeners.refresh();assert.equal(reloads,0);
  open=false;listeners.refresh();assert.equal(reloads,1);
});
