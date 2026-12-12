// Coordinates are offsets from the near shoulder in facing-local pixels.
// Each pose places the primary palm, its elbow, then the support elbow.
// The second palm rotates with the receiver about the first.
export const holds = {
  // Order: up, up 45°, forward, deck 45°, air down,
  // crouch/slide, air 45°. Centered deck aim has a separate body sheet.
  smg: {
    support:[10,1],
    poses:[
      [25,-8, 14,3, 24,-4], [21,2, 8,9, 22,4],
      [16,5, 5,11, 18,13], [17,11, 6,12, 21,12],
      [31,6, 14,9, 24,11],
      [16,4, 5,10, 19,10], [23,7, 9,10, 22,9],
    ],
  },
  'sawed-off': {
    support:[13,1],
    poses:[
      [25,-7, 14,4, 23,-6], [20,1, 7,10, 22,4],
      [15,6, 3,12, 19,14], [16,10, 5,13, 21,11],
      [28,8, 12,11, 24,12],
      [16,4, 4,10, 19,10], [19,6, 7,10, 21,9],
    ],
  },
  rail: {
    support:[14,0],
    poses:[
      [27,-9, 15,3, 24,-7], [22,4, 8,12, 22,5],
      [15,7, 3,13, 18,13], [17,10, 5,13, 21,12],
      [27,8, 12,11, 24,13],
      [15,6, 4,11, 18,10], [19,7, 6,11, 21,10],
    ],
  },
};

export const armAtlas = {
  path:'assets/characters/black-lotus/holds.png',
  cell:64, origin:[12,29], columns:7, phases:3,
};

export function armCell(id,left,pose,kick) {
  const {cell,phases}=armAtlas;
  const row=Object.keys(holds).indexOf(id)*2+Number(left);
  return [pose*cell,(row*phases+kick)*2*cell];
}
// Dedicated centered deck cells. Both facings keep the luminous right arm
// on her anatomical right. The weapon's axis lies on the world foot anchor.
export const centered = {
  path:'assets/characters/black-lotus/center-down.png',
  magnum:     {row:0, y:64, support:[58,66], elbow:[40,62], brace:[69,61]},
  smg:        {row:2, y:69, support:[57,74], elbow:[39,63], brace:[68,63]},
  'sawed-off':{row:4, y:65, support:[57,73], elbow:[40,61], brace:[69,62]},
  rail:       {row:6, y:63, support:[56,74], elbow:[39,60], brace:[68,63]},
};

export function centeredPose(weapon,side,frame) {
  const {row,y}=centered[weapon.id];
  const left=side==='left', axis=left?92:55;
  const offset=weapon.grip[1]-weapon.muzzle[1];
  const lift=[-2,-1,0,3][frame];
  return {sheet:centered.path, row:row+(left?8:0), inboard:left, aim:2,
    grip:[axis-offset-Number(left),y+lift], lift};
}
