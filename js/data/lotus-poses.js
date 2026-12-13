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

// Right turn, then left turn. Each weapon has paired body and glove rows.
// The first five columns are impulse, crest, return, follow-through and rest.
// The last column keeps the distinct hand position on a shot from crouch.
// Times are the ends of the moving poses in ms from a real shot.
export const centered = {
  path:'assets/characters/black-lotus/center-down.png',
  weapons:'assets/weapons/lotus-down.png',
  columns:6, rest:4, rise:5,
  cell:[16,48], pivot:[8,12],
  grips:{
    D:{index:0,y:59,lift:[-1,-1, 0,0,0,1], ends:[32, 57, 91,118]},
    M:{index:1,y:58,lift:[-1,-1, 0,0,0,1], ends:[14, 24, 32, 40]},
    S:{index:2,y:57,lift:[-3,-3,-1,0,0,0], ends:[35, 83,149,218]},
    E:{index:3,y:56,lift:[-2,-2,-1,0,0,0], ends:[42, 94,126,168]},
  },
};

export function deckFrame(category,age){
  const index=centered.grips[category].ends.findIndex(end=>age*1000<end);
  return index<0?centered.rest:index;
}

// Overhead shares the approved vertical weapon views. Both the atlas
// builder and the game register the hands to the same point in the cel.
export const overhead = {
  path:'assets/characters/black-lotus/overhead.png',
  columns:7, rest:4, turn:5, turnShot:6,
  // Four poses in ms from a launch. The turn has a relaxed and a loaded
  // version, so even the first shot can drive the body on the input frame.
  grips:{
    D:{x:2,y:16,kick:[2,1,0,0],ends:[28,54, 84,120]},
    M:{x:1,y:18,kick:[1,1,0,0],ends:[13,23, 32, 41]},
    S:{x:3,y:19,kick:[3,4,2,1],ends:[40,88,150,220]},
    E:{x:1,y:17,kick:[2,3,2,0],ends:[36,90,132,174]},
  },
};

export function overheadGrip(category,left,frame) {
  const {x,y,kick}=overhead.grips[category];
  const travel=kick[frame===overhead.turnShot?0:frame]??0;
  return [left?-x:x,y+travel];
}

export function overheadFrame(category,age,elapsed) {
  const i=overhead.grips[category].ends.findIndex(end=>age*1000<end);
  if(i<0)return elapsed<.04?overhead.turn:overhead.rest;
  return i===0 && elapsed<.026?overhead.turnShot:i;
}
