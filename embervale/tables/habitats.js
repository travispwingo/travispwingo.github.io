// Who lives where in made land, one entry for each of the fourteen kinds of land. A place is wood, meadow,
// shore, fen, heights or ruin (life/cells.js says when); one that is missing here is a meadow. Every list
// holds [who, share, fewest, most, hours], and `hours` is 'day' or 'night': without it they are always
// about. foes and elders are keys of foes.js, `calm` are keys of beasts.js or prey of foes.js, `folk` are
// who fights hand to hand, who from afar and who commands in a camp, `tame` the companions one may win, by
// their number, and herb and ore what is picked and dug: often the first, now and then the last.
const hart = ['doe', 3, 5, 8];

export const habitats = {
  hearthvale: {
    foes: {
      meadow: [['boar', 3, 2, 3], ['hawk', 1, 1, 2, 'day'], ['spider', 2, 2, 3, 'night']],
      wood: [['spider', 3, 2, 3], ['boar', 2, 2, 4], ['stag', 1, 2, 3]],
      shore: [['croaker', 3, 2, 3], ['boar', 1, 2, 2]],
      heights: [['hawk', 3, 2, 3, 'day'], ['spider', 1, 2, 3, 'night']],
      ruin: [['spider', 2, 2, 4], ['barrowling', 2, 2, 3, 'night']],
    },
    calm: {
      meadow: [['hare', 3, 1, 3], ['finch', 3, 7, 12, 'day'], ['sheep', 2, 8, 12],
        ['crow', 1, 2, 4, 'day']],
      wood: [hart, ['finch', 2, 6, 10, 'day'], ['hare', 1, 1, 2]],
      shore: [['goose', 3, 6, 9], ['frog', 2, 2, 4]],
    },
    folk: ['redcap', 'redcapper', 'roadreeve'], elders: ['elderboar', 'elderwolf'],
    tame: [1, 1, 2], herb: [0], ore: [0],
  },
  oldwood: {
    foes: {
      meadow: [['mossback', 3, 2, 3], ['stag', 1, 2, 3]],
      wood: [['mossback', 2, 2, 3], ['spider', 2, 2, 4], ['darkbear', 1, 1, 2, 'day'],
        ['owl', 2, 2, 3, 'night']],
      shore: [['croaker', 3, 2, 3], ['mosshulk', 1, 1, 2]],
      heights: [['hawk', 2, 1, 2, 'day'], ['darkbear', 1, 1, 2]],
      ruin: [['mosshulk', 2, 1, 2], ['rootwalker', 2, 1, 2]],
    },
    calm: {
      meadow: [hart, ['hare', 2, 1, 3], ['finch', 2, 6, 10, 'day']],
      wood: [hart, ['finch', 2, 6, 10, 'day'], ['crow', 1, 2, 3, 'day'],
        ['hare', 1, 1, 3, 'night']],
      shore: [['frog', 3, 2, 4], ['goose', 1, 5, 7]],
    },
    folk: ['poacher', 'trapper', 'timberboss'], elders: ['elderbear', 'elderboar'],
    tame: [1, 0, 2], herb: [0, 1], ore: [0, 1],
  },
  amberwood: {
    foes: {
      meadow: [['wolf', 3, 2, 4], ['boar', 2, 2, 3], ['wasp', 1, 2, 4, 'day']],
      wood: [['wolf', 2, 2, 4], ['bear', 2, 1, 2, 'day'], ['rootwalker', 1, 1, 2],
        ['owl', 2, 2, 3, 'night']],
      shore: [['croaker', 1, 2, 3], ['bear', 2, 1, 2]],
      heights: [['wolf', 2, 2, 4], ['hawk', 1, 1, 2, 'day']],
      ruin: [['rootwalker', 2, 1, 3], ['wasp', 1, 3, 4, 'day']],
    },
    calm: {
      meadow: [hart, ['tit', 3, 6, 10, 'day'], ['hare', 2, 1, 3]],
      wood: [hart, ['tit', 3, 6, 11, 'day'], ['crow', 1, 2, 4, 'day'],
        ['hare', 1, 1, 3, 'night']],
      shore: [['goose', 2, 5, 8], ['frog', 1, 2, 3]],
    },
    folk: ['poacher', 'trapper', 'timberboss'], elders: ['elderwolf', 'elderbear'],
    tame: [0, 1, 3], herb: [1], ore: [1],
  },
  blossom: {
    foes: {
      meadow: [['wasp', 2, 2, 4, 'day'], ['petalroot', 1, 1, 2], ['petalmoth', 2, 2, 3, 'night']],
      wood: [['petalweaver', 3, 2, 4], ['petalroot', 2, 1, 2], ['petalmoth', 2, 2, 3, 'night']],
      shore: [['croaker', 3, 2, 4], ['mireling', 1, 2, 3]],
      heights: [['cliffhawk', 2, 1, 3, 'day'], ['petalweaver', 1, 2, 3, 'night']],
      ruin: [['gargoyle', 2, 1, 2], ['petalroot', 2, 1, 2]],
    },
    calm: {
      meadow: [['sheep', 2, 7, 10], ['finch', 3, 7, 12, 'day'], ['hare', 2, 1, 3]],
      wood: [hart, ['finch', 3, 7, 12, 'day'], ['duskhare', 1, 2, 3, 'night']],
      shore: [['goose', 3, 5, 8], ['frog', 2, 2, 4]],
    },
    folk: ['zealot', 'cultist', 'duskprior'], elders: ['eldercat', 'elderbear'],
    tame: [1, 1, 3], herb: [0, 4], ore: [1, 4],
  },
  larkmoor: {
    foes: {
      meadow: [['greyrun', 3, 3, 4], ['weaver', 1, 2, 3, 'night'], ['hawk', 1, 1, 2, 'day']],
      wood: [['weaver', 3, 2, 4], ['greyrun', 1, 2, 3]],
      shore: [['croaker', 2, 2, 3], ['wisp', 2, 1, 3, 'night']],
      fen: [['wisp', 2, 2, 3, 'night'], ['croaker', 2, 2, 3], ['peathulk', 1, 1, 2]],
      heights: [['greyrun', 2, 3, 4], ['hawk', 2, 1, 3, 'day'], ['barrowling', 1, 2, 3, 'night']],
      ruin: [['skeleton', 3, 2, 4, 'night'], ['barrowling', 2, 2, 4, 'night'], ['weaver', 1, 2, 3]],
    },
    calm: {
      meadow: [['sheep', 4, 9, 14], ['hare', 3, 1, 3], ['finch', 2, 6, 10, 'day'],
        ['crow', 2, 2, 5, 'day']],
      wood: [hart],
      fen: [['goose', 3, 6, 9]],
      shore: [['goose', 4, 6, 9]],
      heights: [['sheep', 3, 8, 12], ['crow', 1, 2, 4, 'day'], ['hare', 1, 1, 3, 'night'], hart],
    },
    folk: ['redcap', 'redcapper', 'roadreeve'], elders: ['elderwolf', 'elderboar'],
    tame: [1, 0, 2], herb: [0, 2], ore: [0, 2],
  },
  mistfen: {
    foes: {
      meadow: [['frog', 2, 2, 3], ['mireling', 3, 2, 4]],
      wood: [['peathulk', 2, 1, 2], ['spider', 1, 2, 3], ['mireling', 2, 2, 4]],
      shore: [['snapjaw', 3, 1, 2], ['mireling', 3, 2, 4]],
      fen: [['frog', 2, 2, 3], ['peathulk', 2, 1, 2], ['wisp', 3, 2, 3, 'night'], ['snapjaw', 1, 1, 2]],
      heights: [['frog', 1, 2, 3], ['peathulk', 1, 1, 2]],
      ruin: [['wisp', 3, 2, 4], ['wraith', 1, 1, 2, 'night']],
    },
    calm: {
      meadow: [['frog', 2, 2, 4], ['crow', 2, 2, 4, 'day'], ['goose', 2, 5, 8]],
      wood: [hart, ['crow', 1, 2, 4, 'day'], ['frog', 1, 2, 4, 'night']],
      shore: [['frog', 3, 3, 5], ['goose', 3, 5, 9]],
      fen: [['frog', 3, 3, 5], ['goose', 2, 5, 8]],
    },
    folk: ['fenbrute', 'fenwitch', 'fenmatron'], elders: ['eldersnapjaw', 'eldershade'],
    tame: [1, 4], herb: [2], ore: [2],
  },
  gullmark: {
    foes: {
      meadow: [['cliffhawk', 2, 1, 3, 'day'], ['boar', 2, 2, 3], ['tideling', 1, 2, 3, 'night']],
      wood: [['boar', 2, 2, 3], ['weaver', 2, 2, 3]],
      shore: [['tideling', 3, 2, 4], ['skerryjaw', 2, 1, 2]],
      heights: [['cliffhawk', 3, 2, 3, 'day'], ['weaver', 1, 2, 3, 'night']],
      ruin: [['wraith', 2, 1, 3, 'night'], ['skeleton', 2, 2, 4, 'night'], ['tideling', 1, 2, 3]],
    },
    calm: {
      meadow: [['sheep', 3, 7, 11], ['goose', 2, 6, 9], ['hare', 2, 1, 3],
        ['crow', 1, 2, 4, 'day']],
      wood: [hart, ['finch', 1, 6, 9, 'day'], ['hare', 1, 1, 3, 'night']],
      shore: [['goose', 4, 6, 9], ['frog', 1, 2, 3]],
    },
    folk: ['redcap', 'redcapper', 'roadreeve'], elders: ['eldersnapjaw', 'elderboar'],
    tame: [1, 1, 4], herb: [2, 0], ore: [2, 0],
  },
  tawnyreach: {
    foes: {
      meadow: [['jackal', 3, 3, 4], ['thornback', 2, 2, 4], ['goldcat', 2, 1, 2, 'night'],
        ['bonewheel', 1, 1, 3, 'day']],
      wood: [['goldcat', 2, 1, 2], ['thornback', 2, 2, 3]],
      shore: [['thornback', 2, 2, 4], ['snapjaw', 1, 1, 2]],
      heights: [['goldcat', 2, 1, 2], ['bonewheel', 2, 2, 3, 'day']],
      ruin: [['claysting', 3, 2, 3], ['jackal', 1, 3, 4, 'night']],
    },
    calm: {
      meadow: [['doe', 4, 6, 9], ['hare', 2, 1, 3], ['tit', 1, 6, 10, 'day']],
      wood: [['doe', 2, 4, 6], ['tit', 1, 6, 9, 'day'], ['hare', 1, 1, 3, 'night']],
      shore: [['doe', 2, 4, 7], ['goose', 1, 5, 7]],
      heights: [['skink', 2, 1, 3, 'day'], ['hare', 1, 1, 2, 'night']],
    },
    folk: ['raider', 'trapper', 'ashcaptain'], elders: ['eldercat', 'eldersting'],
    tame: [1, 0], herb: [1, 3], ore: [1],
  },
  painted: {
    foes: {
      meadow: [['claysting', 3, 2, 3], ['jackal', 1, 2, 4, 'night'], ['mesahawk', 1, 1, 3, 'day']],
      wood: [['claysting', 2, 2, 3], ['redcat', 2, 1, 2]],
      shore: [['redcat', 2, 1, 2], ['claysting', 1, 2, 2]],
      heights: [['redcat', 2, 1, 2], ['mesahawk', 2, 2, 3, 'day'], ['bonewheel', 1, 1, 3, 'day']],
      ruin: [['mesagolem', 3, 1, 2], ['claysting', 1, 2, 3]],
    },
    calm: {
      meadow: [['skink', 3, 1, 3, 'day'], ['hare', 2, 1, 2], ['doe', 1, 4, 6]],
      wood: [['tit', 2, 6, 9, 'day'], ['hare', 1, 1, 3, 'night'], ['doe', 1, 4, 6]],
      heights: [['skink', 2, 1, 3, 'day'], ['crow', 1, 2, 3, 'day'], ['hare', 1, 1, 2, 'night']],
      shore: [['doe', 2, 4, 6], ['frog', 1, 2, 3]],
    },
    folk: ['raider', 'pyromancer', 'ashcaptain'], elders: ['eldersting', 'eldercat'],
    tame: [1, 3], herb: [3, 1], ore: [3, 1],
  },
  ash: {
    foes: {
      meadow: [['ashsting', 3, 2, 3], ['hound', 2, 2, 3], ['vulture', 1, 1, 3, 'day']],
      wood: [['hound', 2, 2, 3], ['imp', 2, 2, 4]],
      shore: [['ashsting', 2, 2, 3], ['elemental', 1, 1, 2]],
      heights: [['elemental', 2, 1, 2], ['vulture', 2, 2, 3, 'day'], ['imp', 1, 2, 4]],
      ruin: [['imp', 3, 3, 4], ['elemental', 2, 1, 2]],
    },
    calm: {
      meadow: [['skink', 3, 2, 3], ['crow', 3, 2, 5, 'day']],
      wood: [['crow', 2, 2, 4, 'day'], ['skink', 1, 1, 2]],
      heights: [['skink', 2, 1, 3], ['crow', 1, 2, 4, 'day']],
      shore: [['skink', 1, 1, 3]],
    },
    folk: ['raider', 'pyromancer', 'ashcaptain'], elders: ['eldersting'],
    tame: [3, 1], herb: [3], ore: [3],
  },
  wolfpine: {
    foes: {
      meadow: [['greyrun', 3, 3, 4], ['darkbear', 1, 1, 2]],
      wood: [['greyrun', 3, 2, 4], ['darkbear', 2, 1, 2, 'day'], ['snowowl', 2, 1, 3, 'night'],
        ['rimeroot', 1, 1, 2]],
      shore: [['darkbear', 2, 1, 2], ['croaker', 1, 2, 3]],
      heights: [['leopard', 2, 1, 2], ['greyrun', 1, 2, 4]],
      ruin: [['rimeroot', 2, 1, 3], ['wraith', 1, 1, 2, 'night']],
    },
    calm: {
      meadow: [hart, ['snowhare', 3, 1, 3], ['bunting', 2, 6, 10, 'day']],
      wood: [hart, ['bunting', 2, 6, 10, 'day'], ['snowhare', 1, 1, 2], ['crow', 1, 2, 4, 'day']],
      shore: [['goose', 2, 5, 8]],
      heights: [['snowhare', 2, 1, 2]],
    },
    folk: ['frostbound', 'frostseer', 'frostjarl'], elders: ['elderwolf', 'elderbear'],
    tame: [0, 0, 4], herb: [5, 1], ore: [5, 0],
  },
  cloudsteps: {
    foes: {
      meadow: [['leopard', 2, 1, 2], ['cliffhawk', 2, 1, 3, 'day'], ['shade', 1, 2, 3, 'night']],
      wood: [['leopard', 2, 1, 2], ['petalweaver', 1, 2, 3], ['snowowl', 1, 1, 2, 'night']],
      shore: [['croaker', 2, 2, 3], ['leopard', 1, 1, 2]],
      heights: [['cliffhawk', 3, 2, 3, 'day'], ['gargoyle', 2, 1, 3], ['giant', 1, 1, 1]],
      ruin: [['gargoyle', 3, 1, 3], ['shade', 2, 2, 3, 'night']],
    },
    calm: {
      meadow: [['sheep', 3, 7, 11], ['hare', 2, 1, 3], ['finch', 2, 6, 10, 'day']],
      wood: [hart, ['finch', 2, 6, 10, 'day'], ['duskhare', 1, 2, 3, 'night']],
      shore: [['goose', 2, 5, 8], ['frog', 1, 2, 3]],
      heights: [['sheep', 2, 6, 9], ['crow', 2, 2, 4, 'day'], ['snowhare', 1, 1, 2, 'night']],
    },
    folk: ['zealot', 'cultist', 'duskprior'], elders: ['eldercat', 'eldergiant'],
    tame: [1, 2], herb: [4, 5], ore: [4, 5],
  },
  frost: {
    foes: {
      meadow: [['rimewolf', 3, 2, 4], ['yeti', 2, 1, 2], ['floebear', 1, 1, 1]],
      wood: [['rimewolf', 3, 2, 4], ['leopard', 2, 1, 2], ['rimeroot', 1, 1, 2]],
      shore: [['floebear', 3, 1, 2], ['wraith', 1, 1, 3, 'night']],
      heights: [['giant', 2, 1, 2], ['yeti', 2, 1, 2], ['leopard', 1, 1, 2]],
      ruin: [['wraith', 3, 2, 3], ['skeleton', 1, 2, 3]],
    },
    calm: {
      meadow: [['snowhare', 3, 1, 4], ['bunting', 3, 6, 10, 'day'], ['doe', 1, 4, 6]],
      wood: [['snowhare', 2, 1, 3], ['bunting', 2, 6, 10, 'day'], ['doe', 2, 4, 6]],
      heights: [['snowhare', 2, 1, 3], ['crow', 1, 2, 3, 'day']],
      shore: [['snowhare', 1, 1, 3]],
    },
    folk: ['frostbound', 'frostseer', 'frostjarl'], elders: ['eldergiant', 'eldercat'],
    tame: [0, 4], herb: [5], ore: [5],
  },
  violet: {
    foes: {
      meadow: [['shade', 3, 2, 3], ['moth', 2, 2, 3, 'night'], ['shardback', 2, 2, 3]],
      wood: [['moth', 3, 2, 4, 'night'], ['shardback', 2, 2, 4], ['shade', 1, 2, 3]],
      shore: [['shardback', 2, 2, 3], ['shade', 1, 1, 3]],
      heights: [['gargoyle', 2, 1, 3], ['golem', 2, 1, 2]],
      ruin: [['golem', 2, 1, 2], ['shade', 2, 2, 3], ['gargoyle', 1, 1, 2]],
    },
    calm: {
      meadow: [['duskhare', 3, 1, 3], ['lilac', 3, 6, 10, 'day'], ['doe', 1, 4, 6]],
      wood: [hart, ['lilac', 3, 6, 11, 'day'], ['duskhare', 1, 1, 2]],
      shore: [['goose', 1, 5, 7], ['frog', 1, 2, 3]],
    },
    folk: ['zealot', 'cultist', 'duskprior'], elders: ['eldershade', 'eldercat'],
    tame: [1, 2, 3], herb: [4], ore: [4],
  },
};
// Their names, by the number of the good (`herb0`, `ore0`).
export const herbNames = ['Honeybell', 'Flameleaf', 'Star lily', 'Ember thorn', 'Moon orchid', 'Frost rose'];
export const oreNames = [
  'Copper vein', 'Amber iron vein', 'Bog silver vein', 'Cinder vein', 'Violet steel vein', 'Glacial vein',
];
