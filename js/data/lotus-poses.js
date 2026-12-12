// Coordinates are offsets from the near shoulder in facing-local pixels.
// Each pose places the primary palm, its elbow, then the support elbow.
// The second palm rotates with the receiver about the first.
export const holds = {
  // Order: up, up 45°, forward, deck 45°, deck down, air down,
  // crouch/slide, air 45°, rising out of a crouch on the deck.
  smg: {
    support:[10,1],
    poses:[
      [25,-8, 14,3, 24,-4], [21,2, 8,9, 22,4],
      [16,5, 5,11, 18,13], [17,11, 6,12, 21,12],
      [23,7, 10,12, 23,10], [31,6, 14,9, 24,11],
      [16,4, 5,10, 19,10], [23,7, 9,10, 22,9], [24,5, 10,10, 23,9],
    ],
  },
  'sawed-off': {
    support:[13,1],
    poses:[
      [25,-7, 14,4, 23,-6], [20,1, 7,10, 22,4],
      [15,6, 3,12, 19,14], [16,10, 5,13, 21,11],
      [22,9, 8,13, 24,12], [28,8, 12,11, 24,12],
      [16,4, 4,10, 19,10], [19,6, 7,10, 21,9], [25,8, 10,11, 24,11],
    ],
  },
  rail: {
    support:[14,0],
    poses:[
      [27,-9, 15,3, 24,-7], [22,4, 8,12, 22,5],
      [15,7, 3,13, 18,13], [17,10, 5,13, 21,12],
      [22,9, 8,14, 24,12], [27,8, 12,11, 24,13],
      [15,6, 4,11, 18,10], [19,7, 6,11, 21,10], [24,8, 9,12, 24,11],
    ],
  },
};

export const armAtlas = {
  path:'assets/characters/black-lotus/holds.png',
  cell:64, origin:[12,29], columns:9, phases:3,
};

export function armCell(id,left,pose,kick) {
  const {cell,phases}=armAtlas;
  const row=Object.keys(holds).indexOf(id)*2+Number(left);
  return [pose*cell,(row*phases+kick)*2*cell];
}