// The plans of the outposts, camps, strongholds and beast haunts of made land, and the names of those who
// rule there. Pure numbers, read by the rules, which put people and walls there (life/camps.js), and by the
// stage, which draws the things (stage/camps.js). A plan is measured from its middle, +z is the way in, in
// metres, and every thing in it is [kind, x, z, yaw, detail].
const { sin, cos, PI, hypot, max } = Math;
// `r` metres out at angle `a` from the way in, turned towards the middle.
const at = (kind, r, a, yaw = 0, detail) => [kind, r * sin(a), r * cos(a), a + PI + yaw, detail];
const pair = (kind, x, z, yaw = 0, detail) => [-1, 1].map((s) => [kind, s * x, z, s * yaw, detail]);

// Who lives there, by the first of the `folk` of a land (habitats.js): how they build and what they burn.
export const STYLE = { redcap: 0, poacher: 1, fenbrute: 2, raider: 3, zealot: 4, frostbound: 5 };

// How the holds of each people look, in the order of STYLE: timber and wall, the roof and what it is laid
// with, the trim, cloth, and what shines after dark (null: common fire).
export const HOLDS = [
  { post: 0x6a4228, wall: 0x94633c, roof: 0x9c4a30, cloth: 0xb02420, trim: 0xd8a84a, dark: 0x2c1a18,
    light: 0xffa23c },
  { post: 0x7a4c2a, wall: 0x93582e, roof: 0x7a5a2e, cloth: 0xb0641e, trim: 0xe0a848, dark: 0x2a1a12,
    light: 0xffae48 },
  { post: 0x53463a, wall: 0x7d6b44, roof: 0x8a7c42, cloth: 0x1f6b5a, trim: 0xc8d08a, dark: 0x18201c,
    light: 0x7dff9a },
  { post: 0x4b343c, wall: 0x5e3b36, roof: 0x6e2a24, cloth: 0xb3231b, trim: 0xd2703a, dark: 0x1e1216,
    light: 0xff7a2a },
  { post: 0x5d5078, wall: 0x8d7fae, roof: 0x4c3a86, cloth: 0x6d35b8, trim: 0xe4c070, dark: 0x181226,
    light: 0xd07cff },
  { post: 0x5a4a48, wall: 0x7a6250, roof: 0x55687e, cloth: 0x1f5c94, trim: 0xd8c08a, dark: 0x161c2a,
    light: 0xffb45c },
];
// What shows on the mark of a chief, on wood that is dyed and in the eye of the zealots.
export const HOLD_INKS = {
  board: 0x7a5135, steel: 0xc8d0dc, edge: 0xb9c4d4, ball: 0xf3e4ff, rope: 0xc0a878, cord: 0xb38557,
    snow: 0xffffff,
  autumn: [0xb0641e, 0xf0962a, 0x8a7a32], herbs: [0x7f9a4a, 0x4e7f4a],
};

// How wide and how high each thing is for a walker, or nothing for what one may step over or through.
const bulk = {
  chief: [2.6, 4.5], tent: [1.9, 3], hut: [2.1, 3.6], totem: [0.7, 4.5], brazier: [0.55, 1.3],
  bonfire: [1.1, 1], lookout: [1.5, 6], loot: [0.8, 1], rack: [0.5, 1], cage: [1, 1.6], cauldron: [0.9, 1.6],
  cart: [1.2, 1.6], timber: [1.6, 1.6], sawbuck: [1.1, 1.2], stump: [0.5, 0.6], altar: [1.5, 1.4],
  shard: [0.8, 3.5], ram: [1.7, 2.4], spikes: [0.7, 1.2], gallows: [0.4, 4], tooth: [0.9, 4], ice: [1, 3],
  gatetower: [1.5, 7], mast: [0.7, 13], boulder: [1.4, 1.6], slab: [1.7, 4], deadtree: [0.6, 7],
  cave: [3, 5], skull: [0.7, 1.4],
};

// ——— What each people brings along ———
// The yard beside the fire, the corner behind the tents and what stands before the gate, for every style.
const yards = [
  { left: ['cage', 0.4], right: ['cart', 1.9], back: ['rack', 0.2], front: ['spikes', 0.3] },
  { left: ['timber', 1.4], right: ['sawbuck', 0.4], back: ['timber', 0.2], front: ['stump', 0] },
  { left: ['cauldron', 0, 1.35], right: ['gallows', 0.8], back: ['cage', 0.2], front: ['rack', 0.2] },
  { left: ['ram', 0.5], right: ['cage', -0.5], back: ['tooth', 0], front: ['spikes', 0.35] },
  { left: ['altar', 0.6], right: ['shard', 0.4], back: ['shard', 0], front: ['brazier', 0] },
  { left: ['rack', 0.5], right: ['ice', 0, 2.8], back: ['ice', 0, 3.6], front: ['spikes', 0.25] },
];
// In the fen people live in huts on legs.
const homes = ['tent', 'tent', 'hut', 'tent', 'tent', 'tent'];

// ——— Three sizes ———
// Each answers { things, fences: [[from, to], ...] as bearings on a ring of `ring` metres, posts }. A post
// is [x, z, who, band]: `who` is 0 for hand to hand, 1 for afar, 2 for the chief, and those of a band fight
// together.
function outpost(style) {
  const { left, front } = yards[style],
    home = homes[style];
  return {
    ring: 13.2,
    things: [
      ['lookout', -6.4, -6.2, 0.7], [home, 4.6, -7.6, -0.45], [home, 9, -1.4, -PI / 2 + 0.1],
      ['bonfire', 0.4, -0.8, 0], ['seat', 0.4, 1.7, 0.1], ['seat', -2, -1.6, 1.4],
      ['loot', -0.4, -9, 0.3], ...pair('standard', 3.4, 11.6), ...pair(front[0], 7.2, 10, front[1]),
      [left[0], -9, 2.4, PI / 2 - left[1], left[2]],
    ],
    fences: [[0.95, 1.5], [2.0, 2.75], [3.5, 4.3], [4.75, 5.35]],
    posts: [
      [-2.6, 8.4, 0, 1], [2.4, 8.8, 1, 1], [6, 2.6, 0, 2], [3.4, -3.8, 1, 2], [-3, -5, 2, 0],
    ],
    chest: [1.2, -10.4],
  };
}
function camp(style, turn) {
  const { left, right, back, front } = yards[style],
    home = homes[style],
    rows = turn
      // Two rows along a street, or a ring round the fire.
      ? [[home, -9.6, 7.4, PI / 2 - 0.1], [home, 9.6, 6.6, -PI / 2 + 0.12], [home, -10.4, 0.6, PI / 2 + 0.1],
        [home, 10.4, -0.4, -PI / 2 - 0.05]]
      : [at(home, 11.6, 2.25, 0.1), at(home, 11.6, -2.2, -0.1), at(home, 12, 1.45), at(home, 12, -1.35)];
  return {
    ring: 17.4,
    things: [
      ['chief', 0, -13, 0], ...pair('standard', 3.9, -10.8), ...pair('brazier', 3.3, -7.8), ...rows,
      ['bonfire', 2.8, 1.6, 0], ['seat', 2.8, 4.2, 0.1], ['seat', 5.4, 1.2, 1.5], ['seat', 0.6, 0, 2.5],
      ['loot', -4.6, -8.6, 0.6], ['lookout', turn ? 6.4 : -7.4, 13, PI],
      [left[0], turn ? -6 : -5.8, turn ? -6.4 : 6.4, left[1], left[2]],
      [right[0], 7, -7.6, right[1], right[2]],
      [back[0], -13.6, -6.6, back[1], back[2]], ...pair('totem', 3.8, 17),
      ...pair(front[0], 10.6, 14.2, front[1]),
    ],
    fences: [[0.4, 1.05], [1.5, 2.45], [2.75, 3.52], [3.85, 4.75], [5.2, 2 * PI - 0.4]],
    posts: [
      [-2.6, 14, 0, 1], [2.4, 13.6, 1, 1], [-4.4, 3.4, 0, 2], [-9, -2.6, 1, 5], [6.4, 4.4, 0, 3],
      [8, 2.4, 0, 3], [6.6, -4.4, 1, 4], [-0.6, -8.6, 2, 4],
    ],
    walk: true,
    chest: [2.4, -10.2],
  };
}
function stronghold(style) {
  const { left, right, back, front } = yards[style],
    home = homes[style];
  return {
    ring: 24,
    things: [
      ['hall', 0, -15.5, 0], ...pair('mast', 7.2, -8.6), ...pair('brazier', 3.9, -7.2, 0, 1.3),
      ...pair('gatetower', 5.2, 22.6, 0), ['gate', 0, 22.6, 0], ['bonfire', 0, 5, 0, 1.5],
      ['seat', 0, 8.6, 0], ['seat', -3.5, 5.6, 1.5], ['seat', 3.5, 4.6, 1.6],
      [home, -14.5, 9.6, PI / 2 + 0.25], [home, 14.5, 9.6, -PI / 2 - 0.25], [home, -17, 2.4, PI / 2],
      [home, 17, 2.4, -PI / 2], [home, 16.2, -5, -PI / 2 + 0.25],
      [left[0], -10, 15, left[1], left[2]], [right[0], 10.4, 15.4, right[1], right[2]],
      [left[0], -9.6, -2.6, 1.2 + left[1], left[2]], [back[0], 10, -14, back[1], back[2]],
      [back[0], -11.4, -15.6, back[1], back[2]], ['lookout', -17.4, -8, PI / 2 + 0.4],
      ['loot', 5.6, -10.4, -0.4], ['loot', -5.8, -11.4, 0.5], ...pair('totem', 3.9, 16.4),
      ...pair(front[0], 9.6, 27, front[1]), ...pair('standard', 4.6, -2.4),
    ],
    fences: [[0.3, 1.18], [1.42, 2.62], [2.62, 3.66], [3.66, 4.7], [4.94, 2 * PI - 0.3]],
    walls: true,
    posts: [
      [-2.4, 19, 0, 1], [2.4, 19, 1, 1], [-7.4, 10, 0, 2], [-8.6, 8, 0, 2], [6.4, 10.6, 0, 3], [12.4, 5.4, 1, 7],
      [-12.4, -3.4, 0, 4], [-9.4, -10.4, 1, 8], [10.8, -1.6, 0, 5], [10.4, -9, 0, 9], [-5.6, -2.6, 0, 6],
      [5, -4.8, 1, 6], [0, -10, 2, 6],
    ],
    walk: true,
    chest: [0, -17.6],
  };
}
// Where one of the rare beasts lies: bones, a few great stones round a bare floor, and whatever it dragged
// in.
function haunt(style, turn) {
  const s = turn ? -1 : 1,
    rough = ['boulder', 'slab', 'boulder', 'slab', 'slab', 'boulder'][style];
  return {
    ring: 0,
    things: [
      at('cave', 10.4, PI), at(rough, 10.8, 2.2 * s, 0, 2), at(rough, 11, -2.3 * s, 0, 1),
        at('boulder', 11.4, 1.5 * s),
      at('boulder', 11.8, -1.35 * s), at('deadtree', 12.6, 1.9 * s, 0, 6), ['bones', 2.6, 1.8],
        ['bones', -3.2, -2],
      ['skull', 3.8 * s, 3.4, -0.6 * s], at('ribs', 7.6, 2.6 * s),
    ],
    fences: [],
    posts: [[0, 0, 2, 0]],
    chest: [4.6 * s, -5.4],
  };
}
const sizes = { outpost, camp, stronghold, haunt };

// The plan of one place. No two look quite alike: some are mirrored, and there are two ways to lay out a
// camp.
const flip = ([kind, x, z, yaw = 0, detail]) => [kind, -x, z, -yaw, detail];
export function planOf({ kind, number }, style) {
  const plan = sizes[kind](style, (number >>> 9) & 1);
  if (!((number >>> 8) & 1)) return plan;
  return {
    ...plan,
    things: plan.things.map(flip),
    fences: plan.fences.map(([a, b]) => [2 * PI - b, 2 * PI - a]),
    posts: plan.posts.map(([x, ...rest]) => [-x, ...rest]),
    chest: [-plan.chest[0], plan.chest[1]],
  };
}
// The circles that stop a walker, as [x, z, radius, height], in the frame of the plan.
export function hurdles(plan) {
  const list = plan.things.filter(([kind]) => bulk[kind]).map(([kind, x, z]) => [x, z, ...bulk[kind]]);
  // The hall is open to the front: two long sides and a back.
  for (const [kind, x, z] of plan.things)
    if (kind === 'hall') {
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) list.push([x + s * 4.1, z - 5 + k * 1.6, 0.8, 4]);
      for (let k = -2; k <= 2; k++) list.push([x + k * 1.5, z - 5.6, 0.8, 4]);
    }
  if (plan.walls)
    for (const [from, to] of plan.fences) {
      const n = Math.ceil(((to - from) * plan.ring) / 1.05);
      for (let k = 0; k <= n; k++) {
        const a = from + ((to - from) * k) / n;
        list.push([plan.ring * sin(a), plan.ring * cos(a), 0.6, 2.6]);
      }
    }
  return list;
}
// How much room a being needs beside the things of a plan: is a place free?
export const clear = (list, x, z, room) => list.every(([a, b, r]) =>
  hypot(a - x, b - z) > max(r, 0.3) + room);

// ——— Names ———
// The first names and by-names of those who command, one list for every style. No name comes twice in a world
// before all have been used.
const words = (text) => text.split(' ');
const names = (text) => text.split(', ');
export const CHIEFS = [
  { first: words('Hob Maddock Cutler Jessa Rook Tamsel Varley Silk Nettle Corbet Dunn Wynn Hask'),
    by: names('Halfpenny, the Magpie, Quickpurse, of the Toll, Two-Coats, Crookfinger, the Polite, ' +
      'Lackland, ' +
      'Nine-Lives, the Smiler, Redcuff') },
  { first: words('Burl Ashka Hewitt Splinter Old-Tom Garnet Rusk Maple Thane Cobb Birgit Knock Larch'),
    by: names('Bark-Eater, Wedge, the Feller, Longsaw, Hollowtree, Stumpfoot, of the Ninth Axe, ' +
      'Resinbeard, ' +
      'the Splitter, Cordwood, Greenbane') },
  { first: words('Mother Auntie Widow Old Granny Sister Dame Nan Mistress Lady Goody'),
    by: names('Marrow, Leechwife, Sallowtooth, Bogbutter, Eelskin, Drowse, Candlefen, Murk, Rushlight, ' +
      'Newtwort, Quagmire, Slipknot, Reedbone') },
  { first: words('Korrag Vessa Drumm Ashgar Threx Hargul Moska Brakka Zhorn Tarrok Ulmak Skirra Vraka'),
    by: names('Ember-Eater, the Bellows, Ironlung, Skullhammer, of the Black Drum, Cinderhand, Half-Helm, ' +
      'the Unburnt, Gatecracker, Smokewalker, Slagtooth') },
  { first: names('Father, Mother, Brother, Sister, Prior, Prioress, Elder, Canon, Vicar, Abbess, Deacon'),
    by: names('Vesperal, Lidless, Afterlight, Nocturne, Hollowpsalm, Dimlantern, Umbrance, Longshadow, ' +
      'Violetta, Tenebrel, Watchful, Whisperlow, Eclipsis') },
  { first: words('Sigvard Hroda Ulfgar Brynna Kettil Asvard Runa Styrkar Hild Thorgest Eirny Vebjorn Skadi'),
    by: names('Frostbeard, Whalebone, the Unthanked, Icebreaker, of the Long Night, Coldhearth, ' +
      'Wolfsister, ' +
      'Sealskin, Shieldbiter, the Late, Hailhand') },
];
// What such a place is called: 'Halfpenny’s Rest' or 'The Broken Axe'.
export const PLACES = [
  { outpost: names('Toll Bend, The Loose Plank, Magpie Rise, The Second Purse, Cutpurse Knoll'),
    camp: names('The Counting Yard, Thieves’ Supper, The Merry Noose, Borrowed Acre, The Nightmarket'),
    stronghold: names('Castle Crooked, The Den of Forty, Red Palisade, The King’s Other Tollhouse, ' +
      'Robbers’ Moot') },
  { outpost: names('The First Stump, Wedge Hill, Sawpit Corner, The Bare Patch, Splinter Post'),
    camp: names('The Felling, Chopper’s Row, The Long Woodpile, Resin Yard, Hundred Stumps'),
    stronghold: names('Timberfast, The Iron Sawmill, Fort Heartwood, The Lumber Throne, Axehold') },
  { outpost: names('The Leaning Hut, Newt Landing, The Warm Kettle, Toadstep, Rushlight Point'),
    camp: names('The Crooked Coven, Simmer Yard, Leech Garden, The Thirteen Lids, Hexwater'),
    stronghold: names('The Drowned Parliament, Kettle Keep, The House of Reeds, Marrow Hall, The Black ' +
      'Ladle') },
  { outpost: names('Smoke Post, The Notched Shield, Cinder Watch, Dog-Tooth Rise, The Hot Stone'),
    camp: names('The War Drum, Brandiron Yard, Ember Row, The Broken Bellows, Tuskyard'),
    stronghold: names('Skullgate, The Iron Jaw, Slaghold, Fort Firebreath, The Red Anvil') },
  { outpost: names('The Low Candle, Whisper Post, The Third Eye, Dusk Shrine, The Hushed Step'),
    camp: names('Vigil Yard, The Open Lid, Nightprayer, The Violet Choir, Evenfast'),
    stronghold: names('The Unsleeping Abbey, Lidless Keep, The Long Evening, Gloam Cathedral, The Last ' +
      'Vesper') },
  { outpost: names('Cold Hearth, The Frozen Oar, Sealwatch, Hail Post, The Blue Tent'),
    camp: names('The Whale’s Ribs, Rime Yard, Winter Moot, The Mead Queue, Icewright Row'),
    stronghold: names('Jarl’s Teeth, The Hall That Would Not Thaw, Frostgard, The Long Ship Aground, ' +
      'Hoarhold') },
];
// Rare beasts, by the body they wear: what they are called, and where they lie.
export const ELDERS = {
  elderboar: names('Old Splitoak, Grumblehide, The Bristle Baron, Truffle King, Hammerham, Mudmarshal, ' +
    'Furrowmaker, The Orchard Tyrant, Gnashwick, Sir Tusk'),
  elderwolf: names('Greymuzzle, The Fourth Howl, Lanternjaw, Quiet Morrow, Hearthstalker, Longwinter, ' +
    'The Shepherd’s Regret, Ashen Mother, Threepaw, Moonbiter'),
  eldersnapjaw: names('Ferryman’s Bane, Old Patience, The Log, Grandfather Jaws, Slow Murder, Reedwarden, ' +
    'The Sunken Smile, Bellytide, Mossback Magistrate'),
  eldersting: names('Glasswidow, The Red Needle, Kilnmother, Sixth Hour, Scuttlequeen, Emberhook, Old ' +
    'Tickle, ' +
    'The Potter’s Curse, Hotfoot'),
  eldershade: names('The Uninvited, Mistress Hollow, Eveningbride, Nobody’s Shadow, The Last Guest, ' +
    'Candlesnuffer, ' +
    'Paleveil, The Lost Hour, Whisperwing'),
  eldergiant: names('Grandfather Avalanche, Old Doorstep, The Hill That Walks, Boulderbrow, Snowdrift ' +
    'Hodge, ' +
    'The Lonely Quarry, Uncle Thunder, Stonepillow'),
  elderbear: names('Honeythief, The Miller’s Trouble, Old Barrowback, Queen Bramble, Sleepless, Great ' +
    'Aunt Ursel, ' +
    'Stumpbreaker, The Brown Bishop, Hivebane, Dozer'),
  eldercat: names('Silk, The Velvet Hour, Seven Whiskers, Ghostfoot, The Purring Dark, Lady Longtail, ' +
    'Dewclaw, ' +
    'The Queen of Ledges, Softly, Nightpurse'),
};
