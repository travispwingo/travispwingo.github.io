// The one giant that every land has, by the kind of the land. Of several plans the first is taken that finds
// its ground. The plans themselves are drawn by works/giants.js.
export const GIANT_OF = {
  hearthvale: ['sweep'],
  oldwood: ['elder'],
  amberwood: ['elder'],
  blossom: ['elder'],
  larkmoor: ['candle'],
  mistfen: ['bell', 'elder'],
  gullmark: ['bell', 'king'],
  tawnyreach: ['ring'],
  painted: ['span'],
  ash: ['ribs'],
  wolfpine: ['king'],
  cloudsteps: ['viaduct'],
  frost: ['wave'],
  violet: ['spire'],
};
// How each of them stands. `r` metres round its middle are kept free of trees, and levelled when there is a
// `far`: from there on the land lies as it did. `wet` stands in open water, that far from every shore.
export const STANDS = {
  sweep: { r: 32, far: 80 },
  candle: { r: 30, far: 72 },
  elder: { r: 34, far: 84 },
  king: { r: 34, far: 84 },
  ring: { r: 34, far: 86 },
  span: { r: 40, far: 96 },
  ribs: { r: 44, far: 100 },
  viaduct: { r: 40, far: 96 },
  spire: { r: 34, far: 84 },
  // The sea that froze round it is level ground as well.
  wave: { r: 130, far: 240 },
  bell: { r: 48, wet: 45 },
};
