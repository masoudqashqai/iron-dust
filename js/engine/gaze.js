// Pixel masters in right-facing body coordinates. The facing transform is
// local to the head, so the two distinct arm and chest layers stay intact.
// A dot preserves the original pixel. A dash cuts back the old outline.
const lotus = {
  0:'09000b',1:'19000d',2:'210018',3:'410423',4:'6c0a2d',5:'91233a',
  6:'a22a3e',7:'ca4a45',8:'e06851',9:'ed9a93',
  a:'732937',b:'ba6868',d:'f7af94',e:'ffd8bf',f:'fef6c8',
  t:'4f2335',s:'201517',r:'a4081f',g:'8e8f88',
};

// Keep the swept crown and trailing hair from the firing / movement cel.
// Lift the bridge, short dark lid and lip together. On the high pose, the
// underside of the jaw leads back to the collar instead of the shoulder.
const lotusHigh = [
  '..543----------',
  '.b5443554------',
  'b7973334654----',
  '748b31101353---',
  '46520bdet014---',
  '6b30tfd8sd023--',
  '47308bt0ed024--',
  '523079edd8r0---',
  '43208ddd9bs0---',
  '23178d9dde0----',
  '1g79998b10-----',
  '107a8da10------',
  '018a8db30------',
  '013ab8320------',
  '....1aa20------',
];
const lotusDiagonal = [
  '..543----------',
  '.b544355-------',
  'b7533334653----',
  '7b8953141934---',
  '49b8b31s00123--',
  '7831a0td650234-',
  '411530dfed0134-',
  '66320b69dd134--',
  '32318dt08de24--',
  '21958edddd033--',
  '10g8d9ddd8134--',
  '1079dd988r04---',
  '0168a8ded02----',
  '013ab81000-----',
  '....1aa20------',
];

const steel = {
  0:'090610',1:'17121d',2:'302237',3:'544052',4:'8b6a65',5:'c7a3a3',
  v:'0f132e',u:'192352',i:'22347e',b:'4050af',c:'5b70d1',d:'8b92ce',e:'d9cacf',w:'faf4fb',
  h:'250808',j:'450102',k:'6f0102',l:'9c0101',m:'cb0203',r:'f60407',s:'f3261e',
  a:'c57c3f',o:'ff9b38',y:'fef8bf'
};

// The red comb fans back as the casing hinges up at the round side
// bearing. The sight, white brow reflection and jaw have separate planes.
const mechHigh = [
  '...........llmmrrml..lr.........',
  '.............jkklrrmk.krm.......',
  '......lllmmmmllhjklrrljm.00.....',
  '........kkklmrrrmlhjmrlj2b40....',
  '...........jjkmlrrmlhmj0dbior0..',
  '......lllmmmmlkjklmrrj0dciyo30..',
  '....lmmmmllklmrrrlhkl0wb0vyo430.',
  '...lkjj......jkmmrrj0ewb0yocbb0.',
  '..........lllmlkjml045ci0rodcbu0',
  '.......lmmmmrrrmlk04eub0304dcbv0',
  '.....lmmklhhjkkmj0cdb30ubdcdbu0.',
  '....kkj....lmljk0db3i3vbcbi3b0..',
  '.........lmmmlk0cubu00bc34cbu0..',
  '.......lmmkklj0duv34442uu34u0...',
  '......lkj..jkj0uv3saw53v1ub0....',
  '..........jkk10v3slka40v000.....',
  '.........jk..j10a2va4100........',
  '........j.....01aaa310..........',
  '...............0100v30..........',
];
const mechDiagonal = [
  '............llmmrrll..m.......',
  '...............hklrrmk.r......',
  '......lmmrrrml...jkrrrmjmr....',
  '........kkmmrrrl...jmrrlmrl.r.',
  '...........jkrrrmkjkmrrlmrlmr.',
  '.....llmmmmmljklmrlhklmklmkrr.',
  '...lmmrrmmrrrmkjlmmjhjkkljlm..',
  '..kkj.....jkmrrrmljj00u00440..',
  '.........lmmmlkkjh0u054wbci30.',
  '.....lmmmmrrrrml00dde45wwvui30',
  '...mmmlkkkhkmmkhce3db4b00syyo0',
  '..kkj.....jkljkduubi340ryyoa30',
  '........lmmlhvvbuuui0vu344db20',
  '......lmmkkkj3uud330cibiidcbu0',
  '.....kkj..jkj233awa4vi23vdbi0.',
  '.........jkkjuu3slav0u344vbu0.',
  '.........jj..0vsvva41b331u00..',
  '.............00aa3300uu000....',
  '..............000uv20000......',
];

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

export function lookUp(p,id,dir,action,frame,left,aim) {
  const [x,y]=dir.animations[action].grips[frame];
  const [u,v]=dir.animations.idle.grips[0];
  const mech=id==='id-01', high=aim===-2;
  const lean=mech && action==='run' ? 3 : 0;
  const [dx,dy]=airOffsets[id][action]?.[frame] || [(left?u-x:x-u)+lean,y-v];
  p.save();
  if(left){p.translate(p.canvas.width,0);p.scale(-1,1)}
  p.translate(dx,dy);
  if(mech) {
    // Clear the old helmet above the shoulder. The jaw swings away to
    // expose two segments of the neck above the existing collar.
    p.clearRect(34,7,40,20);
    p.clearRect(51,27,23,2);
    p.clearRect(57,29,17,3);
    // At the apex the collar already occupies the last row of the jaw.
    const tucked=(action==='jump' && frame===1) || (action==='fall' && frame===0);
    if(!tucked)p.clearRect(61,32,12,1);
    paint(p,steel,52,25,[
      '...0vvu0','..013dbu0','.0143vvu0','014u03140',
      '..0vu3200','.....04u0','......0100',
    ]);
    paint(p,steel,high?36:37,10,high?mechHigh:mechDiagonal);
  } else {
    paint(p,lotus,50,26,high?lotusHigh:lotusDiagonal);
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
