import {centered} from '../js/data/lotus-poses.js';

// Three-quarter deck aim. Use the approved idle cel at its original resolution.
// Positions are relative to the foot line at column 55. Screen y is the source
// sheet's y so the native head, belt, knees, boot buckles and heels stay registered.
const palette={
  '0':'000000','1':'100912','2':'210f1a','3':'342331','4':'552c3f','5':'805168',
  '6':'957b7f','7':'c697a6','8':'e2d5d0','9':'fffdff',
  h:'210018',j:'410423',k:'6c0a2d',l:'91233a',m:'ca4a45',n:'e06851',
  a:'732937',b:'ba6868',c:'ed9a93',d:'f7af94',e:'ffd8bf',f:'fef6c8',
  X:'201517',T:'4f2335', // Cheek edge and temple shadow from the firing cel.
  v:'402d30',w:'564346',x:'8e8f88',y:'b4b1aa',z:'f9c1bb',r:'a4081f',s:'ca2d34',
};
function stamp(p,x,y,...art){
  for(const [j,row] of art.entries())for(const [i,c] of [...row].entries()){
    if(c==='.')continue;
    if(!palette[c])throw Error('Missing pigment '+c);
    p.fillStyle='#'+palette[c];p.fillRect(x+i,y+j,1,1);
  }
}
function copy(p,idle,x,y,w,h,dx=0,dy=0){
  p.drawImage(idle,x,y,w,h,x-55+dx,y+dy,w,h);
}

// The boots and calves retain the standing cel's precise footprint. In the
// upper thighs, open a channel around the weapon under the chain and belt.
export function stance(p,idle){
  copy(p,idle,40,59,25,9);
  copy(p,idle,28,68,23,7,-1);
  copy(p,idle,61,68,20,7);
  copy(p,idle,28,75,23,3);
  copy(p,idle,60,75,21,3);
  copy(p,idle,28,78,53,28);
}

// Local to the foot anchor. Idle and horizontal fire share the same face.
// Keep the forehead one row lower and drop the short brow and lid one more
// row. A light cheek breaks the shadow below the eye. Tuck the chin inward.
export function paintFace(p,idle){
  copy(p,idle,56,32,4,2,0,1);
  copy(p,idle,55,34,5,2,0,2);
  stamp(p,-2,35,
    '..nbcdd',
    'bn',
    'nde',
    'dcddddX',
    'addcnnT',
    'aadenr');
  copy(p,idle,56,40,3,1,-1,1);
}

function head(p,idle,sway){
  const dx=-1;
  // Keep the entire swept crown, negative spaces between the locks and the
  // tapered curls below her pauldron. Only the temple, eye line and chin turn.
  copy(p,idle,29,25,36,12,dx);
  copy(p,idle,29,37,12-sway,18,dx+sway);
  copy(p,idle,41,37,24,4,dx);
  copy(p,idle,41,41,5,14,dx);
  stamp(p,dx-11,41,'jjhhhhh','jhhhhhh','hjjhhhh','hjhhhhh','hhhhhh','hhhhh','hhhh','hjh','jh');
  stamp(p,dx-4,32,
    '...kjh0aa10hj',
    '...kh0....0hj',
    '..jkh0....0kj',
    '..jh0.....0kh',
    '.k0.......0kj',
    'lbl.......0jk',
    '0xn.......0jl',
    '00s.......0jk',
    '.hl......0hh',
    '..h0a...0hh',
    '...hh0000h');
  paintFace(p,idle);
}
function torso(p,idle){
  // Keep the waist reflection, zipper and chain. Fill the space originally
  // hidden beneath the outstretched gun arm with the suit's plum highlights.
  stamp(p,-5,68,'43211111124','32110.01123','2110...0112','210.....012',
    '10.......01','0.........0','0.........0','0.........0');
  copy(p,idle,46,53,16,11);
  stamp(p,-8,41,
    '.....00000000....',
    '....075h0aa030...',
    '...031530ha0530..',
    '..02111350bd0150.',
    '.021142111acb1110',
    '.0135724111ab3200',
    '.0358824411046730',
    '.0169738311139820',
    '.0124385105023420',
    '..011100017011110',
    '...0124211501210.',
    '....02131160120..',
    '....0213105010...');
}

function segment(p,a,b,material){
  const [x,y]=a,dx=b[0]-x,dy=b[1]-y;
  const rows={
    upper:['0168w20','01wsr60','01wsrw0','01ysrw0','01xsr30','01xvm30','016w610','01w6610'],
    lower:['0136430','0248520','0128520','0127520','0116520','0115410','0134510','0123410'],
    glove:['0123520','0114530','0114530','0112430','0112420','0112510','0113510','0112310'],
  }[material];
  for(let i=0;i<=dy;i++){
    const t=i/dy,xx=x+Math.round(t*dx);
    stamp(p,xx-3,y+i,rows[Math.round(t*7)]);
  }
}

// Anchors relative to the foot line. Right shoulder, left shoulder, right and
// left elbows, then palm offsets relative to the unchanged vertical gun pivot.
const holds={
  D:{metal:-7,glove:7,elbow:[-7,53],brace:[7,54],hand:[-2,2],support:[2,3]},
  M:{metal:-7,glove:8,elbow:[-8,53],brace:[8,54],hand:[-3,2],support:[3,5]},
  S:{metal:-8,glove:8,elbow:[-7,52],brace:[9,54],hand:[-3,2],support:[4,6]},
  E:{metal:-8,glove:7,elbow:[-7,52],brace:[8,55],hand:[-3,2],support:[3,8]},
};
function fingers(f,key,[x,y],[u,v]){
  // The thumb hooks over the near edge of the housing. Keep the central
  // engraving, both shotgun tubes and the rail's illuminated channel clear.
  if(key==='D'){
    stamp(f,x-4,y-3,'...0210','..068640','.0376520','.0254210','..161310','..03100');
    stamp(f,u-2,v-3,'.0000..','0268420','0156320','0326410','0124510','..0100.');
  }else if(key==='M'){
    stamp(f,x-3,y-3,'..0350.','.078650','0153310','037620.','013520.','.0110..');
    stamp(f,u-2,v-2,'.014420','0176520','0343210','0121310','.01210.','..000..');
  }else if(key==='S'){
    stamp(f,x-3,y-2,'.053410','0187620','0356410','013220.','.0110..');
    stamp(f,u-3,v-3,'..01300','.025641','0137520','0421410','.132310','..0110.');
  }else{
    stamp(f,x-3,y-2,'.015620','0278410','0155210','0531310','012110.','.010...');
    stamp(f,u-2,v-3,'...010.','..04530','.026541','0156320','0412310','012110.','.000...');
  }
}
function arms(p,f,idle,key,left,lift){
  const pose=holds[key];
  const y=centered.grips[key].y+lift;
  const [mx,my]=pose.hand,[gx,gy]=pose.support;
  const hand=[mx,y+my],support=[gx,y+gy];
  const flex=Number(lift<=-2);
  const shoulder=pose.metal+Number(left),far=pose.glove+Number(left);
  const elbow=pose.elbow[0]-flex+Number(left),ey=pose.elbow[1]-flex;
  const brace=pose.brace[0]+flex,by=pose.brace[1]-flex;
  const joint=[elbow,ey],other=[brace,by];
  // For a leftward turn the mechanical arm recedes slightly. It stays on
  // the viewer's left, with the original alloy cap and recessed red joint.
  segment(p,[far,45],other,'glove');
  segment(p,other,support,'glove');
  stamp(p,far-3,42-Number(left),'..000..','.047520','0167520','0135410','0112310','0113420','0012310');
  stamp(p,far-3,46,'.121530','.114650','.012341');
  stamp(p,brace-3,by-2,'0121610','0124310','0112510','0113510');
  segment(p,[shoulder,44],joint,'upper');
  segment(p,joint,hand,'lower');
  // Mask out the original neck and raised arm from the circular shoulder rim.
  for(const [j,pad] of [3,2,1,0,0,0,0,1,2,3].entries()){
    copy(p,idle,45+pad,40+j,9-2*pad,1,shoulder+6,Number(left)-flex);
  }
  stamp(p,elbow-3,ey-3,'.07s60.','0x1v170','061sr60','04wrv30','.02420.');
  stamp(p,elbow-3,ey-5,'.x6sr6.','.46sr6.');
  stamp(p,elbow-3,ey+2,'..1751','...186','....17');
  fingers(f,key,hand,support);
}

export function paintTurn(p,f,idle,key,left,frame){
  const lift=centered.grips[key].lift[frame];
  p.save();
  // Only the directional base follows the facing. Re-articulate the
  // asymmetrical arms above it in screen coordinates for each direction.
  if(left){p.translate(1,0);p.scale(-1,1)}
  stance(p,idle);
  torso(p,idle);
  head(p,idle,frame===3||lift<=-2?-1:0);
  p.restore();
  arms(p,f,idle,key,left,lift);
}
