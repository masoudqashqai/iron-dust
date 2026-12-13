import {overhead,overheadGrip} from '../js/data/lotus-poses.js';

// Native overhead master. X is relative to the foot anchor, Y is the row
// in the 112 px cel. Only the head and the planted base follow the turn.
const inks = {
  0:'000000',1:'110409',2:'210f1a',3:'3e1c2e',4:'552c3f',5:'805168',
  6:'9c6b80',7:'c697a6',8:'e2d5d0',9:'fffdff',
  h:'19000d',j:'360820',k:'5b0528',l:'761a33',m:'a22a3e',n:'ca4a45',
  a:'732937',b:'ba6868',c:'ed9a93',d:'f7af94',e:'ffd8bf',f:'fef6c8',
  t:'e06851',v:'402d30',w:'564346',x:'957b7f',y:'b4b1aa',z:'f9c1bb',
  r:'a4081f',s:'ca2d34',
};

function stamp(p,x,y,...art) {
  for(const [j,row] of art.entries())for(const [i,c] of [...row].entries()){
    if(c==='.')continue;
    if(!inks[c])throw Error('Missing pigment '+c);
    p.fillStyle='#'+inks[c];
    p.fillRect(x+i,y+j,1,1);
  }
}

function turn(p,left) {
  if(left){p.translate(1,0);p.scale(-1,1)}
}

function legs(p,idle,left) {
  p.save();
  turn(p,left);
  // Keep the original boot straps, knees and foot contacts. Bring the
  // trailing heel under the hip and turn the toes out at the front.
  for(let y=72;y<106;y++){
    const inset=Math.min(4,Math.round((y-72)/5));
    p.drawImage(idle,28,y,25,1,-27+inset,y,25,1);
    p.drawImage(idle,57,y,24,1,2-Math.min(2,inset),y,24,1);
  }
  stamp(p,-10,57,
    '.....00000000000.....',
    '....0532211235530....',
    '...047432112235741...',
    '...154311111123680...',
    '..04543211111225630..',
    '..03862111111124530..',
    '.0269721101111125610.',
    '.0257210012111124630.',
    '.0143100122211122540.',
    '013420012111111123510',
    '035321112100211112570',
    '0574211110.0211112458',
    '068642110...021111276',
    '024557630...014477652',
    '014211451....01333321');
  stamp(p,-12,66,'..042','..05','..04','..06','.004','.0x6','0x8w45','0w4v87','012245');
  stamp(p,9,67,'60','510','7410','6x80','3w40','4240','750','5');
  p.restore();
  // Chain hangs on her anatomical right, regardless of the leading foot.
  stamp(p,2,57,
    '.0x10','..870','..1x0110','...864x8','...1y8x1x',
    '....x121x','.....x.x0','......8');
  stamp(p,-6,55,
    '0124311112530','0371184221180','02131w4111120','..011211100..');
}

function back(p) {
  // High collar, two folded shoulder blades and a line of reflected light
  // narrowing into the belt. Leave the far side in plum shadow.
  stamp(p,-9,36,
    '.......000000......',
    '....00112452100....',
    '....01111215310....',
    '...0001121154000...',
    '..045321211234670..',
    '.03764211111245310.',
    '0157532111113245510',
    '0143211211123113540',
    '0131111311132112630',
    '.01224214132112470.',
    '..0135723121125740.',
    '..0112542121247310.',
    '...01113211358310..',
    '...0123411246210...',
    '....01452114210....',
    '....01135222520....',
    '....01321215930....',
    '....02542112520....',
    '...0142221113110...',
    '...0111111222210...');
}

function crown(p) {
  // The head tips back. Show only the foreshortened brow, nose, jaw,
  // earring and neck above the high collar. The curls fall over her back.
  stamp(p,-5,26,
    '....h0000.....',
    '..hkmtbde0e0..',
    '.kljhmnt0dec0.',
    'hmnljhkc0bdr0.',
    'jlklnmjkbcddt0',
    'kjjkkmkhacddd0',
    'jjkkjljhhctee0',
    'kjjhjkkjhtddt0',
    'lkhhjklkhttt0.',
    'kkjjklkk0yba0.',
    'hjkklkjh09ba0.',
    'jkllkjhh00at0.',
    'llkjhh.h00aa0.',
    'kjh.......00..');
  stamp(p,-12,26,
    '.......jklmmmh',
    '......klmncctlj',
    '....hkmmtmkkmmkh',
    '...jlnbmkhjjhlmkh',
    '...kmmkhjklmjjlmkh',
    '..jlkkjkmntljkjkmj',
    '..kjhjlmnmkjhlklkh',
    '.hlkklmkjjjhjlkljh',
    '.hklmmkjjkljkmkjh',
    'jklmkjhjklkmmlkh',
    'klkjhhjklmcnljh',
    'jhjhklmnntmkjh',
    'hhjlmmlkkkjjh',
    'jklmkjjhhjjkh',
    'llkjhhjkkklj',
    'kjhjklmmmlkh',
    'hhjlmmlkjhh',
    'hlmmkjhhhh',
    'llkjhhjkjh',
    'kjhhjjlkj',
    'hhjkklkjh',
    'jklmlkjh',
    'llkjhh',
    'kjhh',
    'jh');
}

function curls(p) {
  stamp(p,-23,30,
    '.......hkklh..hlm',
    '......kmnmkkhklmk',
    '.....jn..hjklmkjh',
    '..........klmkjh',
    '....h..hklmntkjh',
    '....khklmttmjjhh',
    '.....lmmmkjjhjkl',
    '.....hhhhhjklmnh',
    '.......hjklmblkh',
    '..hklmmntnmkjhh',
    '.hlmkjjjjhhhhh',
    '.kjh...hjklmnh',
    'h....hklmnmkh',
    '...hlmnmlkjh',
    '..hkmkjjhh',
    '..kjhh..hklj',
    '..jh...jlkjh',
    '...h..hkjh',
    '......hjh.jjh',
    '.......jh.jh',
    '........h.hj',
    '...........h');
}

function limb(p,[x,y],[u,v],shades) {
  for(let j=y;j<=v;j++){
    const t=(j-y)/(v-y);
    const line=shades[Math.round((shades.length-1)*t)];
    stamp(p,x+Math.round(t*(u-x))-Math.floor(line.length/2),j,line);
  }
}

function sleeve(p,hand,elbow,shoulder) {
  limb(p,elbow,shoulder,['043210','057210','047310','0275210','0157210','0135210','0144210','0243210']);
  limb(p,hand,elbow,['056210','0245210','0116310','0137210','0148310','0147310','0135310','0143210','035320']);
  const [x,y]=elbow;
  stamp(p,x-3,y-1,'.056430','0253110','0146730','0233210');
  stamp(p,shoulder[0]-3,shoulder[1]-3,'.046420','0574310','0123320','0136520','0112310','.01210.','..000..');
}

function alloy(p,hand,elbow,shoulder) {
  limb(p,elbow,shoulder,['0xvw610','08wv410','06vsrw0','0yvsrw0','0xvznw0','0xvsrv0','0wvrv60','068y6w0']);
  limb(p,hand,elbow,['0145610','0125310','0136310','0147310','0138710','0127610','0125410','0243510','0413110']);
  stamp(p,elbow[0]-3,elbow[1]-2,'.078w0.','0xw0160','06vsr40','03vrv60','018yx40');
  stamp(p,shoulder[0]-4,shoulder[1]-4,
    '..00000..','.0x898x0.','0x9w1w8x0','08wrsrw60','0y1szr1w0',
    '06wsrrww0','03yw1w640','.046x640.','..01110..');
}

// Wrist positions are relative to the weapon pivot. Elbows are drawn
// separately for each direction, leaving sky around the lifted chin.
const reach={
  D:{glove:[-3,3], metal:[4,3], far:[-12,-14,29], near:[14,11,28]},
  M:{glove:[-4,-1],metal:[3,3], far:[-11,-13,28], near:[14,13,31]},
  S:{glove:[-4,-4],metal:[4,2], far:[-10,-13,26], near:[15,13,30]},
  E:{glove:[-3,-5],metal:[4,3], far:[-9,-12,25],  near:[15,12,29]},
};

function fingers(f,key,x,y) {
  if(key==='D'){
    stamp(f,x-6,y-3,
      '...010..','..06540.','.0731610','01623140','02454210','0111310.','.015410.','..0110..');
    stamp(f,x,y-3,
      '...00..','..0650.','.048660','0863410','0465310','0122210','.015630','..0110.');
  }else if(key==='M'){
    stamp(f,x-7,y-7,
      '..01540','.047873','0153310','0136530','0214310','.012560','.00110.');
    stamp(f,x,y-2,
      '...010.','..05640','058yx20','0146430','0465210','..01350','...010.');
  }else if(key==='S'){
    stamp(f,x-7,y-10,
      '...0110','..058741','.043563','0156410','0122310','.014560','..0110.');
    stamp(f,x,y-3,
      '...010..','..05460.','018x4630','0245210.','0145310.','.0136410','...0010.');
  }else{
    stamp(f,x-6,y-11,
      '..0110.','.047530','0156720','0314510','0145210','0123210','.02540.','..010..');
    stamp(f,x+1,y-3,
      '...010.','..05610','.087650','0464310','0125410','0133210','.014570','..0010.');
  }
}

// Displacements at impact, compression, recovery and follow-through.
// The chest compresses toward the belt. The heavy shot pushes the two
// shoulders down in sequence and the curls catch up after the head.
function pose(chest,metal,glove,flex,bend,head,trail,twist=0) {
  return {chest,metal,glove,flex,bend,head,trail,twist};
}
const still=pose(0,0,0,0,0,0,0);
const reactions={
  D:[pose(1,2,1,1,2,1,-1),pose(1,1,1,1,1,1,0,1),pose(0,1,0,0,0,0,1),pose(0,0,0,0,0,0,1)],
  M:[pose(1,1,1,0,1,0,0),pose(1,1,0,0,1,0,0),pose(0,1,0,0,0,0,0),still],
  S:[pose(1,3,2,2,2,1,-1,1),pose(2,3,3,2,3,3,-2,1),pose(1,2,1,1,2,2,1),pose(0,1,0,0,1,1,1)],
  E:[pose(1,2,2,1,2,1,-1),pose(2,2,2,1,2,2,-1),pose(1,2,1,1,1,2,0),pose(1,1,0,0,0,1,1)],
};

export function overheadPose(p,f,idle,left,key,frame) {
  const entry=frame===overhead.turn || frame===overhead.turnShot;
  const r=reactions[key][frame===overhead.turnShot?0:frame]??still;
  const side=Number(left),dir=left?-1:1;
  const shift=dir*(entry?1:-r.twist);
  p.save();
  p.translate(shift,r.chest);
  back(p);
  p.restore();
  legs(p,idle,left);
  const [x,y]=overheadGrip(key,left,frame);
  const {glove,metal,far,near}=reach[key];
  const wrist=([u,v])=>[x+u,y+v];
  const elbow=(joint,sign)=>[joint[side]+sign*(r.flex+Number(entry)),joint[2]+r.bend];
  sleeve(p,wrist(glove),elbow(far,-1),[-8+shift,41+r.glove]);
  p.save();
  turn(p,left);
  p.translate(-r.twist,r.head);
  crown(p);
  p.translate(entry?-2:0,entry?-2:r.trail);
  curls(p);
  p.restore();
  alloy(p,wrist(metal),elbow(near,1),[9+shift,40+r.metal]);
  fingers(f,key,x,y);
}
