// Small touches in the original facing's body cel. Keep the hair, crest,
// ear, neck and outline animated by the game. A dot leaves the cel alone
// and a dash clears one pixel. Only the local drawing changes facing.
const metal = {
  0:'000000',1:'0c0e2e',2:'181c43',3:'222750',4:'36448b',5:'4050af',
  6:'5664b8',7:'5b70d1',8:'8b81b2',9:'a7a6c8',
  A:'261c22',B:'353e7a',C:'0c1c68',D:'133ab2',E:'2846b3',F:'242e62',
  H:'c7a3a3',L:'d9cacf',M:'747cca',P:'797294',W:'faf4fb',
  t:'614f53',n:'4a476f',u:'77667c',v:'9d91ac',
  r:'9c0101',R:'f3261e',a:'6b392e',b:'c57c3f',y:'fef8bf',o:'ebad54',
};
const face = {
  0:'000000',1:'19000d',7:'ca4a45',8:'e06851',9:'ed9a93',
  c:'9a4a55',d:'f7af94',e:'ffd8bf',f:'fef6c8',h:'330213',
  t:'4f2335',s:'201517',r:'a4081f',q:'564346',
};

// The whole raised helmet follows the standing cel's bearing and crest.
const mechHigh = [
  '...0000000000000.',
  '.18M9L9v9H9WL670.',
  '.nB3545E3F6E5CB0.',
  '.C1F6B5B20111110.',
  '.......4u0Ryyyro.',
  '.......58taaboo0.',
  '.......FMF69M750.',
  '.......4nF35E5B0.',
  '......FnCt395F20.',
  '......1nB2385C20.',
  '.......2nB875550.',
  '........1FB43320.',
  '.........000000-.',
  '............---..',
];
export function helmet(p) {
  paint(p,metal,52,19,mechHigh);
}
const mechDiagonal = [
  'HvC0....',
  'nDWE7uuA',
  '.101C.E5',
  '.RyyyrbA',
  'uaabooo-',
  '.C1nB51.',
];

// Reuse the original two dark eye pixels one row higher. Keep the
// outer cheek, hairline and collar from the current animation frame.
const lotusHigh = [
  '.tdcs',
  '0dfed',
  '7ccdd',
  'dq08s',
  'edd8.',
  '9ddd1',
  'd9880',
  'de8r0',
  'h8dq.',
  'h00..',
];
const lotusDiagonal = [
  'dfed',
  'ccdd',
  'q08s',
  'dd8s',
  'dddc',
  '98c0',
  'e8r0',
  '8dq0',
  'h0..',
];

// In the air the helmet is already pitched and the collar sits higher.
// Use only the lens area for ID and tuck BL's chin into the existing shadow.
const mechAirHigh = ['F7WE7uu','3010CCE','0Ryyyro','uaabooo','E1unB5n','.5BM5n1'];
const mechAirDiagonal = mechDiagonal.map(row=>row.slice(0,7));
const lotusAirHigh = [...lotusHigh.slice(0,-2),'.ch0.','..0..'];
const lotusAirDiagonal = [...lotusDiagonal.slice(0,-2),'dh0.','.0..'];

const steel = {
  0:'090610',1:'17121d',2:'302237',3:'544052',4:'8b6a65',5:'c7a3a3',
  v:'0f132e',u:'192352',i:'22347e',b:'4050af',c:'5b70d1',d:'8b92ce',e:'d9cacf',w:'faf4fb',
  h:'250808',j:'450102',k:'6f0102',l:'9c0101',m:'cb0203',r:'f60407',s:'f3261e',
  a:'c57c3f',o:'ff9b38',y:'fef8bf'
};

// Keep the existing pitched comb and rear casing on the down poses.
// Only the brow, optics and lower plate tuck in toward the breastplate.
const mechLow = [
  '...ide50....',
  '...ubu5d40..',
  '.0304bcwd30.',
  'vub00uuwbci0',
  '3bb3s000v340',
  'v3dbyyr0v2u0',
  'i334aoyyru0-',
  '3uidcb4oo0--',
  '0v3dbbu20---',
  '.00dbbu0----',
  '...0iu0-----',
];
const mechLowDiagonal = [
  '....de50....',
  '....u5d440..',
  '..03ibcwb310',
  '.vu000vwbbi0',
  '3ib3s3000v30',
  'vi3byyyo03u0',
  '343u4aooyo0-',
  '3uidcb4b00--',
  '0v3dbbu10---',
  '.00dbbu10---',
  '...00110----',
];

function paint(p,inks,x,y,rows) {
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) {
      const key=row[i];
      if(key==='.')continue;
      if(key==='-')p.clearRect(x+i,y+j,1,1);
      else {
        p.fillStyle='#'+inks[key];
        p.fillRect(x+i,y+j,1,1);
      }
    }
  });
}

// Airborne grips move separately from the face. The visor sits one row
// higher at the apex. All offsets are relative to the idle drawing.
const airOffsets = {
  'black-lotus':{jump:[[7,0],[4,0]],fall:[[4,1],[4,0]]},
  'id-01':{jump:[[1,1],[-3,-1]],fall:[[-3,0],[1,1]]},
};

export function lookUp(p,id,dir,action,frame,left,aim) {
  const [x,y]=dir.animations[action].grips[frame];
  const [u,v]=dir.animations.idle.grips[0];
  const mech=id==='id-01', high=aim===-2;
  const air=airOffsets[id][action];
  // Register the run to the visor. The crest leans one pixel farther.
  const lean=mech && action==='run' ? 2 : 0;
  const [dx,dy]=air?.[frame] || [(left?u-x:x-u)+lean,y-v];
  p.save();
  if(left){p.translate(p.canvas.width,0);p.scale(-1,1)}
  p.translate(dx,dy);
  if(mech) {
    if(air)paint(p,metal,61,21,high?mechAirHigh:mechAirDiagonal);
    else if(high)helmet(p);
    else paint(p,metal,61,21,mechDiagonal);
  } else if(high) {
    paint(p,face,55,31,air?lotusAirHigh:lotusHigh);
  } else {
    paint(p,face,56,32,air?lotusAirDiagonal:lotusDiagonal);
  }
  p.restore();
}

// ID's wider grip shares the same head. In the air the shoulder covers
// the bottom two rows of the chin. The 40 ms release eases to diagonal.
const downPoses = {
  aimDown:[58,30,mechLow],
  aimRise:[58,36,mechLow],
  aimDiagonal:[57,22,mechLowDiagonal],
  aimReturn:[57,29,mechLowDiagonal],
  airDown:[69,26,mechLow.slice(0,9)],
  airDiagonal:[64,25,mechLowDiagonal.slice(0,9)],
};

export function lookDown(p,left,action,frame,lift=0) {
  const pose=action==='airHeavy'?'airDown':action.replace(/Wide$/,'');
  const [x,y,plate]=downPoses[pose];
  p.save();
  if(left){p.translate(p.canvas.width,0);p.scale(-1,1)}
  paint(p,steel,x,y+lift-(frame===0?1:0),plate);
  p.restore();
}
