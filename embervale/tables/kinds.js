// The kinds of land of the first continent, one row each. `at` is the climate a kind likes: warmth, wetness,
// height and strangeness, each 0 to 1. `like` names the region of the heart (0 to 5) whose trees, ground and
// light stand in for it until it is dressed on its own. `forms` are the landforms it may draw; a land has
// exactly one of them, strongly. `wood`, `rock` and `wet` say how much forest, bare stone and water the
// ground carries.
const rows = [
  // key, name, like, at, forms, wood, rock, wet, colour of its ground and of its woods on a map
  ['hearthvale', 'Hearthvale', 0, [0.52, 0.5, 0.3, 0.2], ['downs', 'terraces', 'scarp'], 0.42, 0.12, 0.4,
    0xa8b45c, 0x5d8438],
  ['oldwood', 'Oldwood', 0, [0.5, 0.72, 0.35, 0.35], ['downs', 'tors', 'scarp'], 0.92, 0.2, 0.55, 0x8a9a55,
    0x3f6a3a],
  ['amberwood', 'Amberwood', 1, [0.4, 0.5, 0.42, 0.25], ['downs', 'scarp', 'terraces'], 0.74, 0.2, 0.4,
    0xc9a558, 0xc06a2c],
  ['blossom', 'Blossom Terraces', 1, [0.58, 0.62, 0.55, 0.45], ['terraces'], 0.5, 0.25, 0.5, 0xb7bd7a,
    0xd98a96],
  ['larkmoor', 'Larkmoor', 0, [0.36, 0.62, 0.55, 0.3], ['barrows', 'tors', 'downs'], 0.1, 0.3, 0.55, 0xa9a06c,
    0x7d6b86],
  ['mistfen', 'Mistfen', 2, [0.48, 0.88, 0.2, 0.35], ['fen'], 0.5, 0.06, 0.95, 0x7f9a78, 0x3f7467],
  ['gullmark', 'Gullmark Coast', 2, [0.4, 0.55, 0.1, 0.2], ['scarp', 'tors'], 0.22, 0.42, 0.45, 0x9fab7d,
    0x5a8067],
  ['tawnyreach', 'Tawnyreach', 1, [0.78, 0.36, 0.32, 0.2], ['downs', 'mesas'], 0.14, 0.2, 0.18, 0xd8b45f,
    0x93933c],
  ['painted', 'Painted Steps', 3, [0.72, 0.2, 0.58, 0.35], ['mesas'], 0.12, 0.62, 0.1, 0xc98a58, 0x86804a],
  ['ash', 'The Ash March', 3, [0.72, 0.22, 0.6, 0.72], ['crater', 'mesas'], 0.16, 0.7, 0.08, 0x8f6a58,
    0x74403a],
  ['wolfpine', 'Wolfpine', 5, [0.25, 0.52, 0.45, 0.25], ['crags', 'tors', 'scarp'], 0.8, 0.42, 0.4, 0x8ea58a,
    0x2f5f58],
  ['cloudsteps', 'Cloudsteps', 4, [0.3, 0.5, 0.75, 0.3], ['towers', 'crags'], 0.3, 0.55, 0.35, 0xa9b89a,
    0x4f7f6c],
  ['frost', 'Frostcrown', 5, [0.1, 0.4, 0.72, 0.35], ['crags', 'towers'], 0.3, 0.5, 0.3, 0xdfe6ea, 0x5d8590],
  ['violet', 'Violet Reach', 4, [0.45, 0.58, 0.45, 0.88], ['towers', 'terraces', 'barrows'], 0.48, 0.36, 0.4,
    0xa08cb4, 0x76519a],
];
export const KINDS = rows.map(([key, name, like, at, forms, wood, rock, wet, ground, leaf], id) => ({
  id, key, name, like, at, forms, wood, rock, wet, ground, leaf,
}));
