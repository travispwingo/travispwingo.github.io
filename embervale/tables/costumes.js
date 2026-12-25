// What the people of the villages wear: one costume for every calling of tables/people.js, so that one sees from
// across the square who bakes and who digs the graves. The words are explained in workwear.js, and what `her` lists
// is different on women. The first trades, from the innkeeper to the farmer, stand in models.js.
const linen = 0xc9b896,
  cream = 0xd2c6ac;
const rows = [
  // Out in the weather
  [['Shepherd', 'Shepherdess'], {
    body: 'jerkin', cloth: 0x7a6a52, lining: 0x4a4438, sleeves: 'long', shirt: 0xcfc4ae, legs: 0x5c5246, hat: 'felt',
    hatDye: 0x5a4a34, cape: 0x6a7058, hem: 0x8a7a5a, ruff: 0xe8dfcc, things: ['satchel', 'rope'], boots: 0x5a4030,
    her: { body: 'kirtle', cloth: 0x6a7058, lining: linen, shirt: linen, skirt: 'long', skirtDye: 0x7a6a52, hat: 'kerchief',
      hatDye: 0xcfc4ae },
  }],
  [['Drover'], {
    body: 'jerkin', cloth: 0x7c4a2c, lining: 0x4a3426, sleeves: 'long', shirt: 0xb89a68, legs: 0x5a4632, hat: 'felt',
    hatDye: 0x4e3826, hatBand: 0xb08a48, scarf: 0xa8482c, cape: 0x7a5a38, cuffs: 0x5a3a28, things: ['rope', 'pouches'],
    boots: 0x4a3224,
    her: { skirt: 'coat', hem: 0xb08a48 },
  }],
  [['Carter'], {
    body: 'waistcoat', cloth: 0x3e5a6c, lining: linen, shirt: linen, legs: 0x5a4a3a, hat: 'flat', hatDye: 0x4a4a48,
    scarf: 0xb06a2c, gloves: 0x6a4630, things: ['rope', 'pouches'], boots: 0x4e3828,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x4a5058, hem: 0xb06a2c, hat: 'kerchief', hatDye: 0xb06a2c },
  }],
  [['Forester'], {
    body: 'jerkin', cloth: 0x4c6236, lining: 0x3a3424, sleeves: 'long', shirt: 0x8a7a52, legs: 0x4e4230, hat: 'felt',
    hatDye: 0x3e5230, hatBand: 0x8a5a34, feather: 0xc46a34, cape: 0x3e5230, hem: 0x9a8a4c, cuffs: 0x5e4430,
    things: ['rope', 'satchel'], boots: 0x5a3e2a,
    her: { skirt: 'coat' },
  }],
  [['Trapper'], {
    body: 'jerkin', cloth: 0x5e4a3a, lining: 0x3a2e28, sleeves: 'long', shirt: 0x6e5c48, legs: 0x4a3c30, hat: 'hood',
    hatDye: 0x6a5442, cape: 0x6a5442, ruff: 0xa8957c, gloves: 0x5a4030, cuffs: 0x4a3426, things: ['pouches', 'rope'],
    boots: 0x4a3628,
  }],
  [['Charcoal burner'], {
    body: 'shirt', cloth: 0x5c5450, lining: 0x2e2a2a, shirt: 0x5c5450, legs: 0x38343a, apron: 'smithy', apronDye: 0x4a3a32,
    gloves: 0x3a2e2a, hat: 'band', hatDye: 0xa8482c, scarf: 0xa8482c, things: ['pouches'], boots: 0x34282a,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x3e3a3e, hem: 0xa8482c, hat: 'kerchief', hatDye: 0xa8482c },
  }],
  [['Stonecutter'], {
    body: 'shirt', cloth: 0xa89c8a, lining: 0x5a524a, sleeves: 'bare', shirt: 0xa89c8a, legs: 0x5a5a62, apron: 'smithy',
    apronDye: 0x8a6a48, gloves: 0x6a4e38, hat: 'band', hatDye: 0x4a6a7c, things: ['hammer', 'pouches'], boots: 0x5a4a3c,
  }],
  // By the water
  [['Ferryman', 'Ferrywoman'], {
    body: 'greatcoat', cloth: 0x2e5a62, lining: 0xb08a48, skirt: 'coat', hem: 0xb08a48, legs: 0x3e444c, sleeves: 'long',
    shirt: 0x2e5a62, hat: 'felt', hatDye: 0x2a4048, hatBand: 0xb08a48, scarf: 0xc4b592, things: ['rope'], boots: 0x34302e,
  }],
  [['Net mender'], {
    body: 'shirt', cloth: 0x5a7c86, lining: 0x3a3e40, shirt: 0x5a7c86, legs: 0x4e5254, hat: 'flat', hatDye: 0x34505e,
    scarf: 0xb8763c, apron: 'pinafore', apronDye: 0x8a8468, half: true, things: ['rope', 'tackle'], boots: 0x443a34,
    her: { body: 'kirtle', lining: linen, shirt: linen, skirt: 'long', skirtDye: 0x3e5a64, hat: 'kerchief', hatDye: 0xb8763c },
  }],
  // Bread, honey and what else a village lives on
  [['Baker'], {
    body: 'shirt', cloth: 0xd2c6ac, lining: 0x8a6a4a, shirt: 0xd2c6ac, legs: 0x6a5a50, apron: 'pinafore', apronDye: 0xe4dcc8,
    hem: 0xb0603a, hat: 'flat', hatDye: 0xe4dcc8, scarf: 0xb0603a, things: ['towel'], boots: 0x6a4a34,
    her: { body: 'kirtle', cloth: 0xb0603a, lining: cream, shirt: cream, skirt: 'long', skirtDye: 0x9a5434, hat: 'kerchief',
      hatDye: 0xe4dcc8 },
  }],
  [['Beekeeper'], {
    body: 'waistcoat', cloth: 0xc08a2c, lining: cream, sleeves: 'long', shirt: cream, legs: 0x6a5638, hat: 'straw',
    hatBand: 0x4a3626, gloves: 0xc4b592, scarf: cream, things: ['satchel', 'pouches'], boots: 0x6a4a30,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x8a6a34, hem: 0xe0b44c },
  }],
  [['Tea grower'], {
    body: 'jerkin', cloth: 0x5a7a58, lining: 0xc4a86a, shirt: 0xd8c8a4, legs: 0x5c6248, hat: 'straw', hatBand: 0xa84a4c,
    skirt: 'coat', hem: 0xc4a86a, things: ['satchel', 'herbs'], boots: 0x5a4834,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x44624a, hem: 0xc87a7c },
  }],
  [['Storekeeper'], {
    body: 'waistcoat', cloth: 0x7a5a2c, lining: linen, shirt: linen, legs: 0x4a423c, hat: 'flat', hatDye: 0x5e4a34,
    apron: 'pinafore', apronDye: 0x6a7448, half: true, things: ['keys', 'ledger'], boots: 0x50382a,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x7a5a2c, hem: linen, hat: 'kerchief', hatDye: 0x6a7448 },
  }],
  [['Well keeper'], {
    body: 'shirt', cloth: 0x4a7a8c, lining: 0x2e4450, shirt: 0x4a7a8c, legs: 0x6a604e, hat: 'straw', hatBand: 0x2e6a7c,
    scarf: 0xd2c6ac, things: ['rope', 'pouches'], boots: 0x5c4834, cuffs: 0x7a5a3a,
    her: { body: 'kirtle', lining: linen, shirt: linen, skirt: 'long', skirtDye: 0x3c6472, hem: 0xc4b592 },
  }],
  // Work of the hands
  [['Potter'], {
    body: 'shirt', cloth: 0xb87a50, lining: 0x6a4632, sleeves: 'rolled', shirt: 0xb87a50, legs: 0x5e5048, apron: 'smithy',
    apronDye: 0xa88a68, hat: 'band', hatDye: 0x3e6a74, things: ['towel'], boots: 0x6a4a36,
    her: { body: 'kirtle', cloth: 0x3e6a74, lining: linen, shirt: linen, skirt: 'long', skirtDye: 0xa0643e, hat: 'kerchief',
      hatDye: 0xb87a50 },
  }],
  [['Weaver'], {
    body: 'waistcoat', cloth: 0x8a3c5c, lining: cream, shirt: cream, legs: 0x4c4656, hat: 'felt', hatDye: 0x4e5a7c,
    hatBand: 0xd0a04c, hem: 0xd0a04c, scarf: 0x4e7a8a, things: ['pouches'], boots: 0x5a3e34,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x4e5a7c, hem: 0xd0a04c, hat: 'kerchief', hatDye: 0xd0a04c },
  }],
  [['Glassblower'], {
    body: 'shirt', cloth: 0x4c6a8a, lining: 0x2e3444, sleeves: 'rolled', shirt: 0x4c6a8a, legs: 0x44404a, apron: 'smithy',
    apronDye: 0x6a4030, gloves: 0x7a5236, hat: 'goggles', hatDye: 0x5a3a2a, things: ['tongs'], boots: 0x443430,
  }],
  [['Cobbler'], {
    body: 'waistcoat', cloth: 0x4e6248, lining: linen, shirt: linen, legs: 0x5a4a3e, apron: 'smithy', apronDye: 0x8a5a38,
    half: true, hat: 'flat', hatDye: 0x7a4a34, things: ['hammer', 'pouches'], boots: 0x7a3e28,
  }],
  // For everybody
  [['Bell ringer'], {
    body: 'greatcoat', cloth: 0x7a3434, lining: 0xc49a4c, skirt: 'coat', hem: 0xc49a4c, legs: 0x44383a, sleeves: 'long',
    shirt: 0x7a3434, hat: 'flat', hatDye: 0x4c2a2c, scarf: cream, things: ['rope', 'keys'], boots: 0x3c2c2a,
  }],
  [['Lamplighter'], {
    body: 'greatcoat', cloth: 0x3a4468, lining: 0xd8a444, skirt: 'coat', hem: 0xd8a444, legs: 0x3a3a48, sleeves: 'long',
    shirt: 0x3a4468, hat: 'felt', hatDye: 0x2c3452, hatBand: 0xd8a444, scarf: 0xc4743a, gloves: 0x5a4434,
    things: ['satchel'], boots: 0x33303a,
  }],
  [['Gravedigger'], {
    body: 'greatcoat', cloth: 0x4a4a4e, lining: 0x6a7058, skirt: 'coat', hem: 0x6a6a68, legs: 0x3e3c40, sleeves: 'long',
    shirt: 0x4a4a4e, hat: 'felt', hatDye: 0x34343a, hatBand: 0x7a8468, gloves: 0x5a4a3c, cape: 0x4a4a4e, things: ['rope'],
    boots: 0x3a322e,
  }],
  [['Schoolmaster', 'Schoolmistress'], {
    body: 'waistcoat', cloth: 0x34506a, lining: cream, sleeves: 'long', shirt: cream, skirt: 'coat', legs: 0x44424a,
    hat: 'lenses', hatDye: 0x4a3a30, hem: 0xa88a4c, scarf: 0x7c3038, things: ['ledger', 'satchel'], boots: 0x40302a,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x34506a, hem: 0xa88a4c },
  }],
  [['Healer'], {
    body: 'shirt', cloth: 0xc8bca0, lining: 0x5a7a6a, sleeves: 'long', shirt: 0xc8bca0, skirt: 'long', skirtDye: 0x6a8a78,
    hem: 0xe0d4b4, legs: 0x5a5a50, stole: 0x4a7464, belt: 0x7a5a3a, things: ['herbs', 'satchel'], boots: 0x5a4634,
    her: { hat: 'kerchief', hatDye: 0xe0d4b4 },
  }],
  [['Midwife'], {
    body: 'kirtle', cloth: 0x7a5a78, lining: cream, shirt: cream, skirt: 'long', skirtDye: 0x5e4c66, hem: 0xd2c6ac,
    legs: 0x4a4450, apron: 'pinafore', apronDye: 0xe0d8c4, hat: 'kerchief', hatDye: 0xe0d8c4, things: ['towel', 'herbs'],
    boots: 0x4e3c38, woman: true,
  }],
  [['Reeve'], {
    body: 'greatcoat', cloth: 0x4c2e4c, lining: 0xc49a4c, skirt: 'coat', hem: 0xc49a4c, legs: 0x3c343e, sleeves: 'long',
    shirt: 0x4c2e4c, stole: 0xa8782c, hat: 'felt', hatDye: 0x3c243e, hatBand: 0xc49a4c, feather: 0xe0d4b4,
    things: ['keys', 'ledger'], boots: 0x3a2a2c, belt: 0x8a5a34,
  }],
  [['Watchman', 'Watchwoman'], {
    body: 'jerkin', cloth: 0x5e4632, lining: 0x7c2c26, sleeves: 'long', shirt: 0x7c2c26, legs: 0x44403e, hat: 'pot',
    hatDye: 0x8a8a90, cape: 0x7c2c26, hem: 0xc49a4c, gloves: 0x4e3828, cuffs: 0x5a4030, things: ['keys', 'rope'],
    boots: 0x3e2e28,
  }],
  // People of a tale who have no counter and no calling: a runaway, a wanderer, a child
  [['Wanderer'], {
    body: 'jerkin', cloth: 0x6a5c46, lining: 0x7a3a2e, sleeves: 'long', shirt: 0x9a8a6a, legs: 0x54493c, scarf: 0x9c2c26,
    hat: 'band', hatDye: 0x4a3c34, things: ['pouches'], boots: 0x4a3830,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x54493c, hem: 0x7a3a2e },
  }],
  [['Child'], {
    body: 'shirt', cloth: 0x8a9a5c, lining: 0x5a4a34, shirt: 0xd2c6ac, legs: 0x6a5844, scarf: 0xb8763c, boots: 0x6a4c36,
    her: { body: 'kirtle', cloth: 0xa85a3c, lining: cream, shirt: cream, skirt: 'long', skirtDye: 0x7a5a3c, hem: 0xe0b44c },
  }],
];
export const COSTUMES = Object.fromEntries(rows.flatMap(([names, worn]) => names.map((name) => [name, worn])));
