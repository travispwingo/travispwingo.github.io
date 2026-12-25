// The paints of the made lands, one row for each kind of land/kinds.js: sunlit meadow, cool hollow and a
// drier accent, as in the heart, then the rock that shows on its slopes. `bare` is how much soil lies open,
// `char` how much of it is burnt, `snow` how many metres above the sea the snow begins.
export const SOILS = {
  hearthvale: { tones: [0xa8c858, 0x78a052, 0xccc060], rock: 0xb7a88e, bare: 0.05, char: 0, snow: 250 },
  oldwood: { tones: [0x8cb84e, 0x4f8c50, 0xb4b858], rock: 0xa3a684, bare: 0.04, char: 0, snow: 250 },
  amberwood: { tones: [0xb8a850, 0x8e9450, 0xd49c48], rock: 0xc08d5c, bare: 0.12, char: 0, snow: 240 },
  blossom: { tones: [0xb4c870, 0x84b07a, 0xe0b48e], rock: 0xc4a08e, bare: 0.08, char: 0, snow: 240 },
  larkmoor: { tones: [0xb8ae54, 0x7e9450, 0xdcb05a], rock: 0x9c98a4, bare: 0.12, char: 0, snow: 210 },
  mistfen: { tones: [0x80b488, 0x4e9088, 0xb2bc6e], rock: 0x76877c, bare: 0.1, char: 0, snow: 250 },
  gullmark: { tones: [0x9cc47e, 0x68a48e, 0xd6cc88], rock: 0xccc2a4, bare: 0.12, char: 0, snow: 240 },
  tawnyreach: { tones: [0xdeb050, 0xae924a, 0xeec87c], rock: 0xca9264, bare: 0.22, char: 0, snow: 260 },
  painted: { tones: [0xd08e56, 0xa87650, 0xe4a86a], rock: 0xd27a48, bare: 0.5, char: 0, snow: 270 },
  ash: { tones: [0xa8503a, 0x54344a, 0xd88444], rock: 0x614a62, bare: 0.36, char: 1, snow: 300 },
  wolfpine: { tones: [0x8cb074, 0x5a9484, 0xb8b874], rock: 0x8c9cb0, bare: 0.08, char: 0, snow: 120 },
  cloudsteps: { tones: [0xa4cc84, 0x72ac94, 0xd4d08c], rock: 0xb0b2ba, bare: 0.06, char: 0, snow: 150 },
  frost: { tones: [0xc4d8e4, 0x9abccc, 0xd8dcd8], rock: 0x92a5c2, bare: 0.04, char: 0, snow: -9 },
  violet: { tones: [0xacaac4, 0x84a0b0, 0xc8a4cc], rock: 0x9484b4, bare: 0.08, char: 0, snow: 230 },
};
