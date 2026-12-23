import { test } from 'node:test';
import assert from 'node:assert/strict';
import { invitationCode, residentCard } from '../src/ui/friends.js';
import { readResident } from '../src/cloud/social.js';

test('only a single invite on the game or its exact former home is treated as a referral', () => {
  const site = 'https://shelflife-game.netlify.app/', previous = 'https://shelflife-game.vercel.app/';
  for (const url of [site,previous]) {
    assert.equal(invitationCode(url+'?invite=ABCDEFGH'),'ABCDEFGH');
    assert.equal(invitationCode(url+'?invite=abcd2345'),'ABCD2345');
    for (const tail of ['other?invite=ABCDEFGH','?invite=ABCDEFGH&invite=QQQQQQQQ','?invite=A!BCDEFGH','?invite=BAD','?invite=ABCDEFGH#other']) {
      assert.equal(invitationCode(url+tail),'');
    }
  }
  assert.equal(invitationCode('http://shelflife-game.vercel.app/?invite=ABCDEFGH'),'');
  assert.equal(invitationCode('https://user@shelflife-game.vercel.app/?invite=ABCDEFGH'),'');
  assert.equal(invitationCode('https://shelflife-game.netlify.app.example.org/?invite=ABCDEFGH'),'');
  assert.equal(invitationCode('ABCD EFGH'),null);
});

test('a visiting friend sees furniture without an explicit room, with no room forced on a bare shelf', () => {
  const r=readResident({id:'test',name:'Mabel',traits:[],mood:'fine',look:{furniture:'harp'}});
  const html = residentCard(r);
  assert.match(html,/fr-res-art dressed/);
  assert.match(html,/wd-furniture/);
  assert.doesNotMatch(residentCard({...r,look:{}}),/wd-scene|wd-furniture/);
});
