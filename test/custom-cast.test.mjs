import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY_IDS, BODIES, SLOT_KEYS, listVariants, generateCreature, selectCreaturePart, renderCreatureSVG, renderBodySVG } from '../src/art/creatures.js';
import { residentSnapshot, readResident } from '../src/cloud/social.js';
import { safeFitting } from '../src/art/wardrobe.js';
import { portraitSVG } from '../src/art/sprite.js';
import { BASE_STAMPS, STAMP_SVG } from '../src/art/stamps.js';
import { illustratedInk } from '../src/art/ink-finish.js';
import { STAMP_PARTS } from '../src/engine/kin.js';
import { silhouettes } from '../src/art/bestiary.js';

test('every body has a distinct painted head, an articulated face and a matching clothing outline', () => {
  const heads = new Set();
  for (const body of BODY_IDS) {
    const c = generateCreature({body, seed:74, palette:'mint', parts:{ears:'none',eyes:'pair',arms:'mitts',mouth:'fangs',legs:'boots'}});
    const original = structuredClone(c);
    const svg = renderCreatureSVG(c);
    assert.equal(BODIES[body].path, silhouettes[body],body);
    for (const key of ['cr-torso','cr-head','cr-skull','cr-eye','cr-mouth','cr-expr','folio-fore','-fur','cr-joint']) {
      assert.ok(svg.includes(key),body+' '+key);
    }
    heads.add(svg.split('class="cr-skull"')[1].split('class="cr-mount"')[0]);
    assert.match(renderBodySVG(body),/cr-skull/);
    const print = portraitSVG({art:{creature:c}},240);
    assert.doesNotMatch(print,/cr-expr|NaN|undefined|Infinity/);
    assert.deepEqual(c,original);
    const visiting = readResident(residentSnapshot({id:'a',name:'A',traits:[],art:{creature:c}}));
    assert.equal(visiting.art.creature.body,body);
    assert.deepEqual(visiting.art.creature.parts,c.parts);
  }
  assert.equal(heads.size,BODY_IDS.length);
});

test('handpicked parts keep their identity across families, including every eye and mouth design', () => {
  for (const body of BODY_IDS) {
    const c = generateCreature({body,seed:'story'});
    for (const slot of SLOT_KEYS) {
      const choices = listVariants(slot).filter(v => v.id !== 'none');
      for (const {id} of (['eyes','mouth'].includes(slot) ? choices : choices.slice(-1))) {
        const changed = selectCreaturePart(c,slot,id);
        const svg = renderCreatureSVG(changed,{still:true});
        assert.ok(svg.includes('data-variant="'+id+'"'),body+' '+slot+' '+id);
        assert.ok(!/NaN|undefined|Infinity/.test(svg),body+' '+id);
      }
    }
  }
});

test('ink is reversible and the new reaction stamps survive a visit and have inheritance mappings', () => {
  const kinds=['glower','wonder','snaggle'];
  const stamps=kinds.map((kind,i)=>({kind,x:260+i*30,y:300,size:80,color:'#CCAABB',rotation:10}));
  const art={stamps,fitting:{ink:'original',motion:'float'}};
  for(const kind of kinds){
    assert.ok(BASE_STAMPS.includes(kind));
    assert.match(STAMP_SVG[kind],/st-base/);
    assert.match(STAMP_SVG[kind],/st-expr-shock/);
    assert.ok(STAMP_PARTS[kind]);
  }
  const visit=readResident(residentSnapshot({id:'draw',name:'Ink',traits:[],art}));
  assert.deepEqual(visit.art.stamps,stamps);
  assert.deepEqual(visit.art.fitting,art.fitting);
  assert.deepEqual(safeFitting({ink:'unrecognized'}),{});
  const image={naturalWidth:52,naturalHeight:48};
  assert.equal(illustratedInk(image,{...art,body:'data:image/png;base64,abc'}),image);
});
