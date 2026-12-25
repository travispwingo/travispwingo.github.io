// Names. Parts are written by hand and joined by rule, one table for each kind of land and one for each
// people. Within a continent no part is used twice as long as fresh ones are left.
import { SALT } from './salts.js';
import { hash, saltOf } from './numbers.js';

const words = (text) => text.split(' ');
// First and second halves for the lands of each kind, by the key of the kind.
const LANDS = {
  hearthvale: ['Fallow Clover Barley Hay Larks Orchard Honey Meadow Sunder Apple',
    'mere combe garth lea dale fields'],
  oldwood: ['Elder Hollow Moss Bram Under Rook Hallow Fern Owl Green', 'shaw holt weald hurst bough frith'],
  amberwood: ['Copper Russet Maple Emberleaf Tawny Rust Burnish Candle Acorn Marten',
    'wood brake grove spinney hanger vale'],
  blossom: ['Petal Cherry Tea Mirror Lantern Silk Jade Willow Morrow Crane',
    'steps terraces stairs garden rise water'],
  larkmoor: ['Lark Heather Curlew Bent Wether Thistle Plover Whin Long Drum',
    'moor fell heath edge downs law'],
  mistfen: ['Bell Lily Heron Sallow Eel Dim Rush Lantern Slow Bittern', 'marsh fen mire carr water sedge'],
  gullmark: ['Gull Spindrift Kittiwake Tern Salt Wrack Fulmar Anchor Breaker Cormorant',
    'ness strand cliffs haven coast bight'],
  tawnyreach: ['Lion Thorn Noon Amber Dust Grass Drover Acacia Wide Hoof',
    'reach veld plain run steppe march'],
  painted: ['Ochre Needle Rust Vermilion Swift Echo Swallow Clay Madder Umber',
    'mesas canyon stacks gulch walls tables'],
  ash: ['Cinder Kiln Soot Slag Char Bellows Clinker Smoulder Vent Brand',
    'march waste scar barrens crags hearth'],
  wolfpine: ['Larch Pine Lynx Resin Horn Timber Hoar Elk Shingle Axe', 'rime ridge firth pines hold scarth'],
  cloudsteps: ['Cloud Prayer Eagle Wind Skylark Pillar Heaven Rope Bell Thin',
    'steps spires stair crown reach tors'],
  frost: ['Rime Glacier Pale White Hoarfrost Sleet Still Icicle North Ermine',
    'crown field fell hollow wold tarn'],
  violet: ['Glass Lilac Moth Iris Damson Orchid Star Amethyst Silver Evening',
    'wold gloam reach glade hallow veil'],
};
export const FIRST_NAMES = ['Fallowmere', 'Larch Rime', 'Glasswold', 'Bellmarsh'];
const open = new Set(words('terraces garden cliffs coast fields walls tables crags spires stairs tors pines ' +
  'hold field'));

// Six peoples, each with its own way to build and to speak. `house` is the style of the heart that stands
// nearest.
export const PEOPLES = [
  { key: 'dale', name: 'Dalefolk', plan: 'ring', house: 0,
    first: 'Aldern Bram Hob Tansy Wend Corn Mallow Pippin Sorrel Dunnock Hather Linnet Oat Withy',
    last: 'wick ton stead ham thorpe cote', crown: 'Shire Hold Marches',
    royal: 'Aldermark Wendmoor Hobham Tansyvale' },
  { key: 'mill', name: 'Millwrights', plan: 'street', house: 1,
    first: 'Cooper Sluice Tenter Harrow Cogs Tallow Saffron Fuller Alder Quern Loom Barrel Dyer Rowan',
    last: ' Mill ford bridge weir gate market', crown: 'League Guildlands Crossing',
    royal: 'Quernland Saffronmark Tenterey Fullering' },
  { key: 'reed', name: 'Reedfolk', plan: 'stilts', house: 2,
    first: 'Osier Coot Teal Punt Wicker Grebe Sedge Mudlark Otter Netter Tide Moor Pike Swan',
    last: 'hythe watch staithe landing eye pool', crown: 'Waters Isles Reaches',
    royal: 'Osiermere Tealand Grebewater Swaneth' },
  { key: 'forge', name: 'Forgeborn', plan: 'palisade', house: 3,
    first: 'Anvil Tongs Garnet Basalt Hammer Flint Ferrous Brazen Coal Adze Rivet Copper Sledge Grit',
    last: 'keep hold garth delve wall stoke', crown: 'Holds Seat Forges',
    royal: 'Garneth Basaltine Brazenreach Flinthold' },
  { key: 'star', name: 'Lampkeepers', plan: 'terraces', house: 4,
    first: 'Vesper Halcyon Lumen Orrery Selen Astral Vigil Candela Merid Argent Celest Umbra Nocturn Aurel',
    last: 'spire ward hall stair cross mount', crown: 'Conclave Veil Lamplands',
    royal: 'Vesperine Halcyond Lumenar Aurelune' },
  { key: 'hall', name: 'Hallfolk', plan: 'harbour', house: 5,
    first: 'Skarn Bjarn Hald Ulfra Torrin Eydis Rann Sigrun Torv Yrsa Gunnel Hest Skeld Varg',
    last: 'rest by haug fast vik stad', crown: 'Jarldom High Halls Crown',
    royal: 'Haldmark Skeldar Sigrunheim Torrinmoor' },
];
const RIVERS =
  words('Linnet Sallow Merle Tarrow Wend Isk Brindle Harrow Oriel Calder Fennel Silverrun Lowan Teasel ' +
    'Mirrin Wharl Ambler Siskin Eddle Yarrow Corrie Quill Marl Dapple Ousel Teign Lark Withy Rill Sorrow');
const LAKES =
  words('Moon Heron Mirror Lantern Silent Hollow Swan Silver Widow Bell Star Otter Evening Glass Drowned ' +
    'Pearl');
const HEIGHTS = ['The Greatwatch', 'The Broken Crown', 'The Hammer Hills', 'The Sleeping King',
  'The Long Teeth', 'The Grey Sisters', 'The Eaglewall', 'The Anvils', 'The Old Men', 'The Thunderback',
  'The Harp', 'The Shepherds', 'The Candle Peaks', 'The Wyvern Spine'];
const SEAS = ['The Gannet Deep', 'The Amber Sea', 'The Sea of Lamps', 'The Quiet Water', 'The Whale Road',
  'The Bight of Bells', 'The Cold Main', 'The Unwritten Sea'];

// Deals the entries of a list in an order that belongs to one world.
export function dealer(list, salt) {
  const order = list.map((_, i) => i).sort((a, b) => hash(a, 0, salt) - hash(b, 0, salt) || a - b);
  let at = 0;
  return (fits = () => true) => {
    for (let k = 0; k < order.length; k++) {
      const i = order[(at + k) % order.length];
      if (!fits(list[i])) continue;
      order.splice((at + k) % order.length, 1);
      order.push(i);
      return list[i];
    }
    return list[order[at++ % order.length]];
  };
}
export function namer(root) {
  const salt = saltOf(root, SALT.name),
    decks = new Map(),
    used = new Set(FIRST_NAMES),
    deck = (key, list) => {
      if (!decks.has(key)) decks.set(key, dealer(list, hash(decks.size, 7, salt)));
      return decks.get(key);
    };
  const joined = (key, firsts, lasts) => {
    for (let tries = 0; ; tries++) {
      const a = deck(key + '1', words(firsts))(),
        b = deck(key + '2', lasts.split(' ').filter(Boolean))(),
        apart = open.has(b) || a[a.length - 1] === b[0] || b[0] === b[0].toUpperCase(),
        name = apart ? a + ' ' + b[0].toUpperCase() + b.slice(1) : a + b;
      // Not the same name again, and not the same word twice in one: Pine Pines.
      if ((used.has(name) || a.slice(0, 4).toLowerCase() === b.slice(0, 4)) && tries < 40) continue;
      used.add(name);
      return name;
    }
  };
  return {
    land: (key) => joined(key, ...LANDS[key]),
    town: (people) => joined('town' + people, PEOPLES[people].first, PEOPLES[people].last),
    realm: (people) => {
      const p = PEOPLES[people];
      return deck('royal' + people, words(p.royal))();
    },
    river: () => 'The ' + deck('river', RIVERS)(),
    lake: () => {
      const w = deck('lake', LAKES)();
      return hash(w.length, 3, salt) & 1 ? w + ' Mere' : w + ' Water';
    },
    height: () => deck('height', HEIGHTS)(),
    sea: () => deck('sea', SEAS)(),
  };
}
