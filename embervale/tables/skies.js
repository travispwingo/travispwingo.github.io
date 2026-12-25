// The sky over each kind of land, as plain colours on the finished picture. `noon` holds six: overhead, half way
// up, the horizon, a cloud in the light, a cloud in its own shade, and what glows at its edge before the sun.
// Morning and late afternoon follow from them (see stage/sky.js), so by day a sky is blue and its clouds white
// and cream; rose, orange and violet wait for the hour before sunrise and for sunset. Only the violet land
// wears them all day. `dusk` dyes the painted evening: its blue strokes, its warm ones, the top, the fire below.
//
// `much` says how much there is of [towers, heaps, banks on the horizon, long bars, feathers, rows of small
// puffs], from 0 to 1. Every day draws its own share of each, up to that.
export const SKIES = {
  hearthvale: { noon: [0x2a62d2, 0x5b9aec, 0xb4dcf4, 0xfffaee, 0x8fa8dc, 0xfff2cc],
    dusk: [0x5470dc, 0xffb482, 0x7482dc, 0x8a4414], much: [0.55, 0.85, 0.8, 0.15, 0.6, 0.3] },
  // Between the crowns one sees small bright pieces of it.
  oldwood: { noon: [0x2c6cc4, 0x66a8e0, 0xc0e0e0, 0xfff8e4, 0x88a6c4, 0xfff0c0],
    dusk: [0x4c6cc0, 0xffbc78, 0x6c84cc, 0x8c4c10], much: [0.1, 0.9, 0.5, 0.3, 0.5, 0.5] },
  // Clear air of October, combed white high up.
  amberwood: { noon: [0x2452bc, 0x5f92e2, 0xd2e0ec, 0xfff4dc, 0x9aa2cc, 0xffe8b0],
    dusk: [0x5c7cd0, 0xffb060, 0x8494dc, 0x8c4c10], much: [0.1, 0.4, 0.5, 0.15, 1, 0.9] },
  // Hundreds of little puffs, like petals.
  blossom: { noon: [0x3c78d8, 0x7cb2f0, 0xd8e8f6, 0xfffaf6, 0xaeb6e4, 0xfff0e0],
    dusk: [0x6478d8, 0xffb4a4, 0x8c90e0, 0x9c4c2c], much: [0.15, 0.5, 0.5, 0.1, 0.4, 1] },
  // A low wide sky of silver bars, with light falling through between them.
  larkmoor: { noon: [0x3e6cae, 0x7ea4cc, 0xd4dedc, 0xfbf7ea, 0x7c8cac, 0xfff6d8],
    dusk: [0x5c74b4, 0xffc090, 0x7c8cc4, 0x905420], much: [0.1, 0.6, 0.7, 1, 0.3, 0.4] },
  // Mother of pearl: mist below, a veil above, the sun a soft lamp behind it.
  mistfen: { noon: [0x5a9cb4, 0x92c4c8, 0xdcead8, 0xfcf8e6, 0x92b0b8, 0xfff4d0],
    dusk: [0x3c86a8, 0xffbe92, 0x5c9cc0, 0x8c4c28], much: [0, 0.35, 0.9, 0.9, 0.8, 0.1], pearl: 0.55 },
  // Great white towers stand out over the sea, and above them it is clear.
  gullmark: { noon: [0x1a6ac8, 0x46a8e4, 0xb8ecea, 0xffffff, 0x86b0d4, 0xfff8e0],
    dusk: [0x3c80cc, 0xffc094, 0x64a0d8, 0x94502c], much: [1, 0.35, 1, 0.1, 0.5, 0] },
  // Heat: almost nothing in it, and dust along the ground.
  tawnyreach: { noon: [0x2468c4, 0x6cb0e4, 0xf4e4bc, 0xfffaea, 0xb4b8cc, 0xfff0c0],
    dusk: [0x647cc0, 0xffb458, 0x8c94cc, 0xa05010], much: [0.05, 0.3, 0.3, 0.1, 0.5, 0] },
  painted: { noon: [0x1f62b4, 0x5ca4d4, 0xf2dcbc, 0xfff8ec, 0xc0a8b4, 0xffe8c0],
    dusk: [0x5c70c0, 0xff9c58, 0x8c84c8, 0xb04c10], much: [0.15, 0.15, 0.2, 0.7, 0.6, 0] },
  // Smoke in long banners under a slate blue sky, lit from below.
  ash: { noon: [0x35487c, 0x5f6c94, 0xc8967c, 0xe0c0a8, 0x5a4c60, 0xffa050],
    dusk: [0x46587c, 0xff8648, 0x4c5c88, 0xa03408], much: [0.35, 0.9, 1, 1, 0.2, 0], smoke: 1 },
  wolfpine: { noon: [0x2a5cac, 0x6a9cd0, 0xcce0e4, 0xfaf8f0, 0x8298c0, 0xfff4d8],
    dusk: [0x4478d0, 0xffc4a0, 0x7090dc, 0x88481c], much: [0.1, 0.55, 1, 0.8, 0.5, 0.1] },
  // Clouds all round, as high as the eye and lower.
  cloudsteps: { noon: [0x1c58c4, 0x4c94e6, 0xcdeaf6, 0xffffff, 0x94b0e0, 0xfff8e0],
    dusk: [0x4c78dc, 0xffbc98, 0x7490e4, 0x8c4c20], much: [1, 0.8, 1, 0.7, 0.2, 0] },
  // Thin cold air with needles of ice in it: a ring round the sun, and feathers from rim to rim.
  frost: { noon: [0x1c56c0, 0x5ca8ec, 0xdcf2fa, 0xffffff, 0x98bcea, 0xffffff],
    dusk: [0x4478e0, 0xffc8ac, 0x7498e4, 0x84441c], much: [0.1, 0.2, 0.6, 0.3, 1, 0], halo: 1 },
  // The one land where it is evening at noon, with a pale moon that never sets.
  violet: { noon: [0x4c40ac, 0x8f78d0, 0xf0c8dc, 0xffeaf0, 0x9478c4, 0xffd0e4],
    dusk: [0x5c48d4, 0xffa0a4, 0x7c74d4, 0x8c3c40], much: [0.6, 0.7, 0.7, 0.5, 0.7, 0.4], moon: 1 },
};

// What the hours make of the six colours of noon: which colour each goes to, and how much of the way.
export const HOURS = {
  morning: [[0x4f8edc, 0.4], [0x9cc8ee, 0.5], [0xfbeed4, 0.62], [0xfff1d6, 0.75], [0x9db0dc, 0.5], [0xffe6b0, 0.8]],
  late: [[0x2f5cb8, 0.45], [0x7ea6dc, 0.45], [0xffe2a8, 0.68], [0xffe6b2, 0.9], [0x98929c, 0.42], [0xffd488, 0.9]],
  dusk: [[0x3a3f96, 1], [0x8e6cb8, 1], [0xffb27a, 1], [0xffba86, 1], [0x7c5c98, 1], [0xffd27a, 1]],
  night: [[0x060c24, 1], [0x0a1838, 1], [0x16345c, 1], [0x7496cc, 1], [0x263c78, 1], [0xd0e2ff, 1]],
};
