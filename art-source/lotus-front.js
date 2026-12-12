import {centered} from '../js/data/lotus-poses.js';

// Front elevation. Pixel (0,106) is the world foot anchor. The same master
// faces the viewer after either direction of travel. Never reflect this cel.
const palette={
  '0':'#0b060e','1':'#1c0d1d','2':'#352033','3':'#563048','4':'#844b66',
  '5':'#b2778d','6':'#deafb4','7':'#ffe1d2','8':'#fff4e5',
  h:'#260b1a',j:'#4a0e24',k:'#75112b',l:'#a41b37',m:'#d4314d',n:'#f86a69',
  a:'#8d403f',b:'#d58166',c:'#ffb38b',d:'#ffdbaf',e:'#ffebbe',
  v:'#342b40',w:'#615368',x:'#988799',y:'#cdbfcb',z:'#fff9f5',
  A:'#602915',B:'#a25411',C:'#e98b18',D:'#ffd975',R:'#c20a36',S:'#ff274d',T:'#ff85b9',
};
function stamp(p,x,y,...art){
  for(const [j,row] of art.entries())for(const [i,c] of [...row].entries()){
    if(c==='.')continue;
    if(!palette[c])throw Error('Missing color '+c);
    p.fillStyle=palette[c];p.fillRect(x+i,y+j,1,1);
  }
}

// Burgundy rim light along the far edges of the swept locks.
function hair(p,sway){
  stamp(p,-17,29,
    '...........00hhhhhh00000',
    '.........0hjjkkkjjhjkkjjh0',
    '.......0hkkkjh00hjjjhhjkkh0',
    '......0jkljh0000hhhhh00hklj0',
    '.....0jkjhh0000000000000hkj0',
    '...0jkkhh0hhh00000000000hjj0',
    '..0hh0hjh0jkh0000000000hhjkh0',
    '.....hjh0jkjh0000000000h0jkj0',
    '....0kh0jkjhh000000000jh0hkj0',
    '...hkj0hkjhjh000000000kj0hlh0',
    '..0kjh0jhhklj00000000hkj0jh0',
    '.0kjhjkj0hkjh00000000hkjh0h',
    '.hjhklj0hjhhk00000000hjlkh0',
    '0jhkjhh0jkjh00000000hjhhlk0',
    '0jkjh0hkjhh000000000hhjhkh0',
    '0jhj0jkjhh0000000000hjkh0h',
    '.hh0kjhh000000000000hhj0',
    '..h0jh00000000000000hj0',
    '...hh0000000000000000h',
    '....0hh00000000000000');
  stamp(p,-17+sway,38,
    '...jlkj0jk',
    '..hmlj0klj',
    '.hlkj0jlh0',
    '.mjh0jlh0',
    'klh0hljh0',
    'ljh0kkh0j',
    'kh0jlj0hj',
    'hjhkk00kj',
    '.hkk00jlh',
    '.hlh0jlh0',
    '.kj0hlj0',
    '.hh0kjh',
    '..0jkj0',
    '..0kk0',
    '..hkj',
    '...jh',
    '....k');
  stamp(p,8,35,'hkkl','hjklj','h.jkh','h.hjj','h..kj','.h.jl','...lj','..hj','..h');
  stamp(p,-20+sway,40,'...jkl','..jklj','.hkjh','.hj..','hj..','h...');
}

function head(p,tilt,sway){
  // The low brow cuts across the tops of the eyes. One light pixel at
  // either side of the nose keeps the downcast eyes legible at 1×.
  stamp(p,-15,26+tilt,
    '.............jk..jh',
    '........h....hlkjhmj',
    '........kjhhhjknmlklkjhh',
    '........jkkkkjhklnmkkkljh',
    '.........hhjklllklmjhjkljh',
    '.......hjklmnnmllkjhjkkklh',
    '....h.jkllkkklmnnlkjjhklmj',
    '....kjklkjjhhjkkmlkh00jklkh',
    '....jlkjhjkllmkjklj0...hkkh',
    '.....hhjklmmlkjhhkh.....jlj',
    '...hjklmmllkjjhh.hj.....hkj',
    '.hklmlkkjhhjkjh..hh.....hjh',
    '.hkjhhhjklmmkj....h......h',
    '...hhjklmlkjh............h',
    '..hjklkjhhjh.............j',
    '..hjjhhjklk..............h',
    '.....hjljh');
  stamp(p,-18+sway,31,
    '...h.....hk',
    '...kjhhhjkl',
    '...jkkkklkj',
    '....hhjjhh',
    '.h....hjkl',
    '.kjhhjklkk',
    '.hlmllkjh',
    '..hkjhh',
    '....hjk',
    'h..hkll',
    'hjklmlj',
    '.jkkhj',
    '..hh');
  stamp(p,-6,32+tilt,
    '.......a.....',
    '.....abcdba..',
    '....acddcba..',
    '...bccddccba.',
    '.a0bbcccbb0a.',
    '.aa00bcb00aa.',
    '.aa640a046aa.',
    '..abccdcba0..',
    '...abcbba0...',
    '....a0k0a....',
    '.....aba.....');
  stamp(p,-7,34+tilt,'.klmkh','.jkjjh','..jh','..h');
  stamp(p,-3,31+tilt,'kklmmkl','jjjhklk','..hh...');
}

// Matching leg lengths, shin guards, garters and separate boot highlights.
// Each row starts at its outer edge and runs in towards the inseam.
const legs=[
  [7,'023532111'],[8,'013643211'],[8,'035332211'],[9,'014322110'],
  [9,'026422110'],[9,'037421110'],[10,'013632110'],[10,'025322110'],
  [10,'037422110'],[10,'02532110'],[11,'013631110'],[11,'02432110'],
  [12,'0356785430'],[12,'0107212110'],[12,'0317544320'],[12,'011001110'],
  [12,'021432110'],[12,'021632110'],[12,'01152110'],[12,'0124210'],
  [12,'0133210'],[12,'0344320'],[12,'0563210'],[12,'0312110'],
  [12,'0121120'],[12,'0210010'],[12,'0132110'],[12,'0253210'],
  [13,'04632110'],[13,'02532110'],[13,'01421110'],[13,'01421110'],
  [14,'01232110'],[14,'01321110'],[14,'02421110'],[14,'03532110'],
  [15,'0467654320'],[15,'0121111110'],[14,'01252110'],[14,'01342110'],
  [15,'0356554320'],[15,'0110111110'],[14,'01232110'],[14,'01342110'],
  [14,'013521110'],[15,'0126632110'],[15,'0376532110'],[16,'02432211110'],
  [16,'01110012110'],[16,'00000000000'],
];
export function stance(p){
  for(const [i,[outer,row]] of legs.entries()){
    const shift=i>=6 && i<=20?1:0;
    const cut=i>=9 && i<=17?1:0;
    const leg=i>=12 && i<=14?row.slice(0,-3)+'0':cut?row.slice(0,-2)+'0':row;
    const x=outer+shift;
    stamp(p,-x,56+i,leg);
    const far=[...leg].reverse().join('').replace(/[567]/g,d=>String(+d-1));
    stamp(p,x-far.length+1,56+i,far);
  }
}
function suit(p){
  stamp(p,-9,40,
    '.......0aba0.......',
    '......011b110......',
    '.....053111350.....',
    '...0134a010a3410...',
    '..02321ba1ab12230..',
    '..02211bcacb11120..',
    '.011232abcba232110.',
    '.0356742aba2564310.',
    '.03753221a12245620.',
    '.02421111011112310.',
    '..011110171011110..',
    '...0232115111230...',
    '...0352115111240...',
    '...0542115111230...',
    '...0211100011120...',
    '..012457777752210..',
    '..021111717411120..',
    '..013220765422310..',
    '.02432111011122320.',
    '.03632111011112430.',
    '.02321111011112210.',
    '..021111101111110..',
    '.....011101110.....',
    '.......00000.......');
}

function sleeve(p,[ax,ay],[bx,by],metal,upper){
  const count=by-ay;
  for(let i=0;i<=count;i++){
    const t=i/count, x=Math.round(ax+(bx-ax)*t);
    const row=metal ? (upper?(t<.65?'0547410':'0366410'):(t<.2?'0323210':t<.8?'0387520':'027520'))
      :upper?(t<.38?'0bccba0':t<.62?'0123540':'0112430'):(t<.28?'0112310':t<.78?'0124630':'013540');
    stamp(p,x-Math.floor(row.length/2),ay+i,row);
  }
}

// Each layout puts the mechanical wrist on screen left. The glove sits
// further down on the long weapons. Moving a wrist also moves its forearm.
const layouts={
  D:{elbow:[-6,51],brace:[6,51],wrist:-2,glove:[2,1]},
  M:{elbow:[-7,51],brace:[7,52],wrist:-3,glove:[3,4]},
  S:{elbow:[-6,50],brace:[7,52],wrist:-3,glove:[4,5]},
  E:{elbow:[-7,50],brace:[7,52],wrist:-3,glove:[3,7]},
};
export function drawFront(p,front,key,frame){
  const grip=centered.grips[key],lift=grip.lift[frame];
  const {elbow,brace,wrist,glove}=layouts[key],hy=grip.y+lift;
  const tilt=Number(frame===3),sway=frame===3?1:lift<=-2?-1:0;
  hair(p,sway);
  stance(p);
  suit(p);
  head(p,tilt,sway);
  const flex=Number(lift<=-2);
  const a=[elbow[0]-flex,elbow[1]-flex],b=[brace[0]+flex,brace[1]-flex];
  const hand=[wrist,hy],support=[glove[0],hy+glove[1]];
  sleeve(p,[-8,44],a,true,true);
  sleeve(p,a,hand,true,false);
  sleeve(p,[8,44],b,false,true);
  sleeve(p,b,support,false,false);
  stamp(p,-12,40,
    '.........','...0788750','..07633540','.075111135','.051RSR124','.051S8S134','.031RSR150','..04111530','...0345410');
  stamp(p,5,41,'..0000..','.0bcdc0.','0adcdbb0','0adccca0','0bccbba0','02122a0.','0156550.','0121110.');
  stamp(p,a[0]-3,a[1]-2,'.035430','0632140','041S320','0356410');
  stamp(p,b[0]-2,b[1]-1,'0112430','0123320','0112310');
  stamp(p,hand[0]-4,hy-4,'..03560','.0368740','..021130');
  stamp(front,hand[0]-3,hy-2,
    '..03420','.076530','0574230','0431510','0241310','.01010.');
  stamp(front,support[0]-2,support[1]-3,
    '.00210.','0136530','0344210','0154310','0312310','023110.','.0010..');
}

// Front/top views are specific to this one elevation. The barrel lengths
// below the grip use the original side profiles' anchor-to-muzzle distances.
export function faceWeapon(p,key,level){
  const up=level===2;
  const rows=(y,...lines)=>lines.forEach((s,i)=>stamp(p,-Math.floor(s.length/2),y+i,s));
  if(key==='D'){
    rows(-3,'0x0','0y0','0w0','0zxw0','0ywv0','0zyx0','0wxv0',
      '0DxyxC0','0Cyvxb0','0BxvxA0','0AwvwA0','0xxw0','0yzv0',
      '0xyv0','0xyv0','0wxv0','0xyv0','0xyv0','0yxv0','0xxw0','0ABb0','00000');
    if(up)rows(8,'0DzyxC0','0zTSRv0','0yTv0','0xSv0','0xRv0','0wRv0','0wkv0','0xxw0','0zww0','0R1R0');
  }else if(key==='M'){
    rows(-6,'00000','0yxw0','0vvv0','0wwv0','0yxv0','0xyv0',
      '0vwxvv0','0wzxwv0','0w111v0','0xvvvw0','0xR1Rv0','0yS1Sw0','0xR1Rv0',
      '0w11vv0','0xvvvw0','0xvvvw0','0x111v0','0x11vv0','0w111v0','0wvwvv0',
      '0vvvvv0','0xxw0','0vvv0','0xwv0','0ywv0','0xvv0','0wvv0','0vvv0','00000');
    stamp(p,-5,6,'..0v0','..0w0','.0vv0','.0Rv0','0Sv0','0Rv0','0Av0','000');
    if(up)rows(5,'0zSxSy0','0xR1Rv0','0xR1Rv0','0wR1Rv0','0wR1Rv0','0wk1kv0','0wk1kv0','0xvvvw0','0yxxxw0','0zSRRw0','0vvvvv0','0zww0');
  }else if(key==='S'){
    rows(-5,'0A0','0B0','0C0','0D0','0BB0A','0DCC0','0BAA0','0DCB0','.0DB0CB0.',
      '0zDB0CDx0','0CD0A0CB0','0BC0B0BA0','0Dxw0yxB0','0zww0yxv0','0yvv0xwv0',
      '0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0',
      '0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0wvv0wvv0','0yww0xww0','0wvv0vvv0','000000000');
    if(up){
      rows(7,'0zDC0zDC0','0BCB0BCB0','0TSR0TSR0','0SRk0SRk0','0Rkv0Rkv0');
      rows(19,'0DCC0DCC0','0CBA0CBA0','0BAA0BAA0','0zyw0zyw0');
    }
  }else{
    rows(-7,'00000','0yxx0','0w1v0','0xkv0','0wRv0','0yxw0','0x1v0','0w111v0','0vkwkv0','0xkSkv0',
      '0vRzRw0','0wR1Rv0','0v111v0','0wvxvw0','0xyzyx0','0wkRkw0','0wRzRw0','0wkRkw0',
      '0vv1vv0','0zyxyx0','0wR1Rw0','0vS1Sv0','0vS1Sv0','0vS1Sv0','0vS1Sv0','0vS1Sv0',
      '0vR1Rv0','0vR0Rv0','0vR0Rv0','0vk0kv0','0vk0kv0','0vv.vv0','0vv.vv0','0xv.vx0',
      '0wv.vw0','0v0.0v0','0v0.0v0','00...00');
    if(up){
      rows(-5,'0xSv0','0wRv0','0wkv0');
      rows(7,'0zTTTz0','0TSzST0','0Sz8zS0','0TSzST0','0vRSRv0','0yyxyy0');
      for(let y=13;y<=22;y++)rows(y,y<20?'0STzTS0':'0RSzSR0');
      rows(23,'0RS.SR0','0vR.Rv0','0vk.kv0','0vv.vv0','0zx.xz0');
    }
  }
}

