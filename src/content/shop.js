// The licensed catalog is distinct from earned inventory and costs in souls.
import { CHAPTERS } from './almanac.js';
import { CABINET_FRAMES, PORTRAIT_FRAMES } from './collections.js';
import { ARCADE_THEMES } from './arcade.js';
import { NEW_DECOR, DECOR_KINDS, DECOR_CATALOG } from './decor.js';

export const STYLE_COUNT = Object.keys(NEW_DECOR).length +
  [...CABINET_FRAMES, ...PORTRAIT_FRAMES].filter(f => f.id !== 'plain').length +
  ARCADE_THEMES.filter(t => t.need).length;

export const OFFERS = {
  style: { name: 'Style Collection', cents: 499 },
  founder: { name: 'Founder’s Edition', cents: 999 },
  upgrade: { name: 'Founder’s upgrade', cents: 500 }
};

// The shop never switches price on a player, even if a cached catalog is old.
export function quotedOffer(access, edition, quote) {
  if (!quote?.available || quote.processing) return null;
  const sku = access === 'paid' && edition === 'founder' ? 'upgrade'
    : access === 'free' && ['style','founder'].includes(edition) ? edition : null;
  if (!sku) return null;
  const offers = Array.isArray(quote.offers) ? quote.offers : [{ ...quote, sku: 'style' }];
  const match = offers.find(row => row?.sku === sku && row.cents === OFFERS[sku].cents &&
    typeof row.price === 'string' && /^price_[a-zA-Z0-9]+$/.test(row.price));
  return match ? { sku, cents: match.cents, price: match.price } : null;
}

export const cleanLook = (look, fallback) => Object.fromEntries(DECOR_KINDS.map(k =>
  [k, typeof look?.[k] === 'string' && Object.hasOwn(DECOR_CATALOG[k],look[k]) ? look[k] : fallback[k]]));

const set = (room, wood, wall, accent, crown = '') => ({
  name: crown ? CROWNS[crown] : DECOR_CATALOG.room[room].name,
  decor: { room, wood, wall, accent }, crown
});
export const CROWNS = { moth: 'Luna moth', moon: 'Moon clock', eye: 'Eclipse' };
export const activeCrown = state => typeof state.decor?.crown === 'string' && Object.hasOwn(CROWNS,state.decor.crown) ? state.decor.crown : '';
const accents = ['rust','ghostlight','reliquary-gold','lichen','bubblegum','ectoplasm'];
export const SETS = {
  style: [
    set('embalmer-teal','ebony','filigree','reliquary-gold'),
    set('bruise-violet','obsidian-lacquer','lattice','ghostlight'),
    set('tallow-dark','coffin-pine','tally','rust'),
    set('catacomb-chic','ebony','ripple','ectoplasm'),
    set('reliquary-black','gilt','damask','lichen'),
    ...CHAPTERS.map(({decor}, i) => set(decor.room.id, decor.wood.id, decor.wall, accents[i % accents.length]))
  ],
  founder: [
    set('greenhouse-night','moss-trellis','stars','ectoplasm','moth'),
    set('midwinter-vault','ebony','filigree','reliquary-gold','moon'),
    set('rose-cellar','crushed-petal','diamond','rust','eye')
  ]
};
