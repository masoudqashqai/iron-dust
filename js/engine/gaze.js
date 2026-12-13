// Pixel masters in right-facing body coordinates. The facing transform is
// local to the head, so the two distinct arm and chest layers stay intact.
// A dot preserves the original pixel. A dash cuts back the old outline.
// The exposed cheek, socket and rim lights use the level firing palette.
const metal = {
  0:'000000',1:'0c0e2e',2:'181c43',3:'222750',4:'36448b',5:'4050af',
  6:'5664b8',7:'5b70d1',8:'8b81b2',9:'a7a6c8',
  A:'261c22',B:'353e7a',C:'0c1c68',D:'133ab2',E:'2846b3',F:'242e62',
  H:'c7a3a3',L:'d9cacf',M:'747cca',P:'797294',W:'faf4fb',
  t:'614f53',n:'4a476f',u:'77667c',v:'9d91ac',s:'422729',
  r:'9c0101',R:'f3261e',a:'6b392e',b:'c57c3f',c:'d0975b',
  y:'fef8bf',o:'ebad54',
};
const face = {
  0:'000000',1:'19000d',2:'210018',3:'410423',4:'6c0a2d',5:'91233a',
  6:'a22a3e',7:'ca4a45',8:'e06851',9:'ed9a93',
  a:'732937',b:'ba6868',c:'9a4a55',d:'f7af94',e:'ffd8bf',f:'fef6c8',
  h:'330213',j:'5b0528',k:'761a33',m:'ca2d34',n:'541a2d',
  t:'4f2335',s:'201517',r:'a4081f',g:'8e8f88',p:'d27f80',q:'564346',
};

// The firing cel keeps the animated crest tips, rear fins and the collar.
// Both views pivot at the side bearing. The steeper one shows more of
// the underside of the jaw and the blue linkage just above the collar.
const mechHigh = [
  '.......rArArR0-----',
  '.....rA00v9WP0-----',
  '...rA00MLH57EC0----',
  '..r0M8Lv3B0C0yo0---',
  '.sME5354F10yyo50---',
  '.tC1354B0RyoaM50---',
  '.3tvnC1n6au3M750---',
  'As00A0104Bt3C750---',
  'A1aRbWt0DBu51850---',
  '0AR1rcP0DntFCv50---',
  '.0b2bb1Ft6P1C750---',
  '.0Aba20A3430u30----',
  '..0000A0100000-----',
  '......0sB6Pt0------',
  '......0uAnB4A0-----',
  '.......00As230-----',
  '.........00000-----',
];
const mechDiagonal = [
  '...........ArAr0---',
  '.........000vP4A0--',
  '..1M8MLv9LHW97u0---',
  '..tE335nB4D7WE7uA--',
  '.stC1354DF10ryyo0--',
  'A23tvnCFntRyyobB0--',
  'A1aRbWt0106uab7650-',
  '0AR1rcP0468uBC8750-',
  '.0b2bb10EnutC875t0-',
  '.0Aba20Ft3D5185F0--',
  '..0000AEnu4nCv540--',
  '......0Ft610u560---',
  '......0000A00000---',
  '.......00A4130-----',
  '.........0000------',
];

// The roots and curls belong to the moving body. Redraw only the part,
// temple, eye, lit cheek, chin and short shadow down to the neckline.
const lotusHigh = [
  '..3j533-----',
  '.c93jk9h3---',
  '.p51001n13--',
  'm20tdcs026j-',
  'h07def810b--',
  'h08cq08d043-',
  'h08dedd904--',
  '958ddd8a04--',
  'g8d998r015--',
  '0mdd8edsh5--',
  '068ab810m---',
  '.ba82034----',
  '..ab013-----',
];
const lotusDiagonal = [
  '............',
  '....jk9h----',
  '...951jn13--',
  '..dp000026j-',
  '.j50tdcs01b-',
  '7m20dfed0063',
  'kh07cq08s14-',
  'h08deddd04--',
  '958edddc03--',
  'g8d9dd9815--',
  '0mdd98r01m--',
  '68ab8ds0h4--',
  '..at82013---',
];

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

// Offsets from the level idle head. Jump and fall have their own painted
// foreshortening. Everywhere else the grip follows the head through recoil.
const airOffsets = {
  'black-lotus':{jump:[[7,0],[4,0]],fall:[[4,1],[4,0]]},
  'id-01':{jump:[[1,1],[-3,0]],fall:[[-3,1],[1,1]]},
};

// Move each cel's own crest tips, including the movement in jump and
// recoil. Copy the transparent gaps too, leaving the rear roots fixed.
function sweepCrest(p,dx,dy,left,high) {
  const x=left?p.canvas.width-72-dx:34+dx;
  const amount=(left?1:-1)*(high?2:1);
  p.save();
  p.beginPath();
  p.rect(x,dy+7,38,12);
  p.clip();
  p.globalCompositeOperation='copy';
  p.drawImage(p.canvas,amount,0);
  p.restore();
}

export function lookUp(p,id,dir,action,frame,left,aim) {
  const [x,y]=dir.animations[action].grips[frame];
  const [u,v]=dir.animations.idle.grips[0];
  const mech=id==='id-01', high=aim===-2;
  const lean=mech && action==='run' ? 3 : 0;
  const [dx,dy]=airOffsets[id][action]?.[frame] || [(left?u-x:x-u)+lean,y-v];
  if(mech)sweepCrest(p,dx,dy,left,high);
  p.save();
  if(left){p.translate(p.canvas.width,0);p.scale(-1,1)}
  p.translate(dx,dy);
  if(mech) {
    // At the apex the raised collar occupies the last row of the jaw.
    const tucked=(action==='jump' && frame===1) || (action==='fall' && frame===0);
    const plate=high?mechHigh:mechDiagonal;
    paint(p,metal,51,high?16:18,tucked?plate.slice(0,-1):plate);
  } else {
    paint(p,face,52,28,high?lotusHigh:lotusDiagonal);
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
