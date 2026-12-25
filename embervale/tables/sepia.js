// The colours of the maps on parchment: ink, paper and thin washes of watercolour.
export const sepia = {
  ink: 0x3a2414,
  paper: 0xeedcb2,
  pale: 0xfbeecb, // laid over the painted parchment, which is darker than paper
  halo: 0xf7e8c4, // the pale rim round a word
  sun: 0xfff2c8, // what light does to a wash
  cream: 0xf3e3bd, // walls
  dark: 0x4a3426, // what shadow does to it
  night: 0x20180c,
  soil: 0xa08a72, // the bare rock of mountains
  snow: 0xfffcf4,
  chill: 0x7e8caa, // snow in the shade
  smoke: 0x604c44,
  lava: [0xb23a14, 0xf3a33a],
  brass: 0xe2ac3e,
  glow: 0xffd66e,
  wine: 0x9c3323,
  title: 0x6b1f12,
  word: 0x3a1f10,
  faint: 0x8a6c46, // what one has only heard of
  range: 0x4a2c18,
  route: 0xb02a1c, // the way he is led
  road: 0x7a3f1d,
  verge: 0xf6e6be, // the light band under a road
  river: 0x5c93a3,
  bank: 0x283e46,
  lake: [0x9cc3c6, 0x4f8797],
  flow: 0x28535f, // names of rivers
  mere: 0x1f4650, // names of lakes
  deep: 0x2c5a68, // names of seas
  brine: 0xd2e6e6, // the paper under the sea
  wave: 0x2c4a54,
  swell: 0x305660,
  wind: 0x3c5a58,
  hide: [0x8fb096, 0x41655c], // the serpent
  hull: [0xb27a3f, 0x6d4423],
  sail: [0xf7ead0, 0xefd9ae],
  wood: 0x7a5a3a,
  stone: 0xb7ab98,
  grain: 0xd9b25e,
  crystal: 0x9a6cc4,
  silver: 0xd3dce4,
  ice: 0xa9d2e2,
  bronze: 0x6f9484,
  bone: 0xe9dcc0,
  slate: 0x5f86a8,
  star: [0xf7e6b8, 0x8a5a26, 0xe9cf96, 0xa47a3c, 0xf2dba6, 0x3e6a78, 0xd6a43c],
  scale: [0xe9cd92, 0x6d4326],
  scroll: [0xb98f55, 0xf4e0b0, 0xa87c44, 0xf8e9c4, 0xe6cb93, 0xa4702a],
  gold: 0xd9a441,
  petal: 0xc4872f,
};
// The colour of each kingdom: its border, its roofs and its shield.
export const realms = [0x9c3323, 0x2f5f8a, 0x5b7a2e, 0x7a4a8c, 0x9a7a1e, 0x2f7a72];
// The band of level of a land, from gentle to deadly: from which level on, and its colour.
export const dangers = [[0, 0x6f9440], [14, 0xc9a13a], [28, 0xb9542a], [42, 0x7a2f56], [60, 0x3b2350]];
// What is written on a map in the land's own shape of tree.
export const shapes = { wolfpine: 'pine', frost: 'pine', cloudsteps: 'pine', ash: 'bare' };
