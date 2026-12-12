// Pixel master for BL's centered, two-handed deck stance. This sheet only
// supplies aimDown and the brief aimRise into it. Build with tests/browser/deck.mjs.
import {centered,centeredPose} from '../js/data/lotus-poses.js';
import {categories,weaponFor} from '../js/data/weapons.js';

const palette={
  '0':'#0a060d','1':'#180b13','2':'#291420','3':'#432236','4':'#69394c',
  '5':'#97596e','6':'#b98192','7':'#deb6b8','8':'#ffedde','9':'#fff9f9',
  r:'#86182f',s:'#ec3239',t:'#ff9468',v:'#54343c',b:'#362b32',
};
function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const p=c.getContext('2d',{willReadFrequently:true});
  p.imageSmoothingEnabled=false;
  return p;
}
function stamp(p,x,y,...art){
  for(const [j,row] of art.entries())for(const [i,c] of [...row].entries()){
    if(c==='.')continue;
    p.fillStyle=palette[c];p.fillRect(x+i,y+j,1,1);
  }
}

// A 3/4 stance, with a shallower highlight on the far leg. The outer
// contours describe the bend of the knees. Both heel contacts are fixed.
const thigh=[
  '..............01112210',
  '.............035542110',
  '............0675532110',
  '...........06864432110',
  '..........04776432110',
  '.........04564222110',
  '........03364222110',
  '.......02585321100',
  '......034764210',
  '.....024642110',
  '....03353210',
  '....02486210',
  '...03587210',
  '...05352100',
  '..03332110',
  '..0232110',
  '..0211100',
  '..012110',
];
const calf=[
  '..0133210',
  '..0276520',
  '..0532320',
  '..01213210',
  '...0111410',
  '...02115410',
  '...03114610',
  '...04115710',
  '...02113510',
  '....0122310',
  '....0367650',
  '....0213420',
  '....0231210',
  '....0131410',
  '.....021510',
  '.....012310',
  '.....013410',
  '...01266310',
  '....0354110',
  '...01421110',
  '...02211210',
  '..027654210',
  '.0134210120',
  '01211100000',
  '0000000',
];
export function stance(p,rise,wide,left) {
  for(const near of [true,false]){
    p.save();
    if(!near){p.translate(110,0);p.scale(-1,1)}
    // Stagger the knees a few pixels. Only the SMG needs extra clearance
    // on her right side for its swept magazine.
    const extra=wide && near!==left;
    const x=extra?32:near?37:35;
    const material=row=>near?row:row.replace(/[678]/g,c=>String(+c-1));
    for(let i=rise?3:0;i<thigh.length;i++){
      const index=rise?Math.round((i-3)*17/14):i;
      const dx=Math.round((34-x)*Math.max(0,1-index/17));
      stamp(p,x+dx,63+i,material(thigh[index]));
    }
    for(const [j,row] of calf.entries()){
      const shift=Math.round(((near?33:35)-x)*Math.min(1,j/17));
      stamp(p,x+shift,81+j,material(row));
    }
    if(!near)stamp(p,32,99,'.......0210','......03410','.....025510','...002676410','..0244532210','.01111110000','00000000');
    p.restore();
  }
}

// Spinal axis sits directly above the shot. Preserve the suit's plum-black
// shadows, silver seams, raised collar and narrow belt buckle.
function suit(p,dy) {
  stamp(p,44,43+dy,
    '.........00000',
    '........0343210',
    '........0122100',
    '......00110011000',
    '....004231111123410',
    '...15221134543211230',
    '..0342110001000112340',
    '..02110122111222101210',
    '..01112343212354321110',
    '...012587321236864210',
    '...013541111112441210',
    '...012211000001112110',
    '....0111000100011110',
    '....0022101011212100',
    '.....03121001112310',
    '.....05211001111310',
    '.....04211011111210',
    '.....05221121112310',
    '.....06421111111320',
    '....0143110001123310',
    '....0121100000011230',
    '...037654321223456410',
    '...021211007700112210',
    '..03210000033000112210',
    '..06421211111112111420',
    '.055312210000011221340',
    '.021111000....00011110');
}

function head(p,idle,dy,left) {
  p.save();
  if(left){p.translate(110,0);p.scale(-1,1)}
  // A low trailing lock counterbalances the turn of the chin. The face turns
  // with the neck, while the long ends of the hair still hang behind her.
  p.drawImage(idle,30,30,16,23,29,35+dy,16,23);
  stamp(p,39,33+dy,
    '.....1112221111','...11rrr22222110','..0r425rr2222110',
    '.1r55r421111110','1344422rr122110','233221r42122110',
    '22211rr3112110','r211rr2112110','122r3211r110',
    '22r3211rr110','r3211r22100','2211121100','111111111','11..11111','....11r111','....112221');

  p.save();
  p.translate(53,46+dy);
  p.rotate(.72);
  p.drawImage(idle,35,23,28,18,-20,-18,28,18);
  p.drawImage(idle,36,41,10,7,-19,0,10,7);
  p.restore();
  stamp(p,57,38+dy,'..11.','.1110','..71.','..2..');
  p.restore();
}

function limb(p,a,b,mechanical,upper){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const x=dx/len,y=dy/len;
  for(let j=Math.min(a[1],b[1])-4;j<=Math.max(a[1],b[1])+4;j++){
    for(let i=Math.min(a[0],b[0])-4;i<=Math.max(a[0],b[0])+4;i++){
      const along=(i-a[0])*x+(j-a[1])*y;
      const t=Math.min(1,Math.max(0,along/len));
      const d=((j-a[1])*x-(i-a[0])*y)*(dx<0?-1:1);
      const r=Math.hypot(along-t*len,d), width=(upper?3.7:3.3)-.8*t;
      if(r>width)continue;
      let c='0';
      if(r<width-1){
        c=d<-1?'5':d<0?'3':d<1?'2':'1';
        if(mechanical){
          c=d<-1?'7':d<-.25?'4':d<.5?'s':'2';
          if(!upper&&t>.22&&t<.75)c=d<-1?'8':d<0?'6':d<1?'4':'1';
          if(t>.75)c=d<-.5?'6':'b';
        }
      }
      p.fillStyle=palette[c];p.fillRect(i,j,1,1);
    }
  }
}

function pose(p,front,idle,w,side,frame) {
  const left=side==='left',rise=frame===3;
  const {lift,grip}=centeredPose(w,side,frame);
  const {elbow,brace,support}=centered[w.id];
  const dy=rise?3:frame===0?-1:0;
  const hand=[grip[0]-(left?36:0),grip[1]];
  const glove=[...support];glove[1]+=lift;
  const arm=[47,50+dy],shoulder=[63,50+dy];
  const pivot=[elbow[0],elbow[1]+dy],joint=[brace[0],brace[1]+dy];
  // Only the stance and hairstyle mirror. Her right arm stays mechanical
  // even when her gaze turns across the shoulder.
  p.save();
  if(left){p.translate(110,0);p.scale(-1,1)}
  stance(p,rise,w.id==='smg',left);
  p.restore();
  suit(p,dy);
  head(p,idle,dy,left);
  limb(p,arm,pivot,true,true);
  limb(p,pivot,hand,true,false);
  limb(p,shoulder,joint,false,true);
  limb(p,joint,glove,false,false);
  stamp(p,arm[0]-5,arm[1]-5,
    '...00000...','..0788870..','.086445760.','07531113570','0641rsr1240',
    '0531sts1130','0431rsr1240','.043111340.','.02454430..','..012210...','...0000....');
  stamp(p,shoulder[0]-3,shoulder[1]-4,
    '..0000..','.057650.','06433430','04222110','02111110','01111210','.011221.','..0121..');
  stamp(p,pivot[0]-3,pivot[1]-3,
    '..000..','.076540','0641120','041ts10','031r210','.02310.','..000..');
  stamp(p,joint[0]-2,joint[1]-2,'..300','23420','23110','1210.','000..');
  stamp(front,hand[0]-4,hand[1]-3,
    '..00000.','.0766540','06321220','05s67430','04111210','.034520.','..0000..');
  stamp(front,glove[0]-3,glove[1]-3,
    '...000..','.0765320','05323320','03452110','01312410','.021100.','..000...');
}

export async function buildCenter(){
  const manifest=await (await fetch('./js/data/assets.json')).json();
  const hero=manifest.heroes['black-lotus'];
  const [w,h]=manifest.frameSize;
  const sheet=canvas(w*4,h*16), source=new Image();
  source.src=hero.facings.right.body;await source.decode();
  const part=action=>{
    const p=canvas(w,h);
    p.drawImage(source,0,hero.facings.right.animations[action].row*h,w,h,0,0,w,h);
    return p.canvas;
  };
  const idle=part('idle');
  for(const key of categories)for(const side of ['right','left'])for(let frame=0;frame<4;frame++){
    const weapon=weaponFor(hero,key);
    const {row}=centeredPose(weapon,side,frame);
    const body=canvas(w,h),front=canvas(w,h);
    if(side==='left')for(const p of [body,front])p.translate(37,0);
    pose(body,front,idle,weapon,side,frame);
    sheet.drawImage(body.canvas,frame*w,row*h);
    sheet.drawImage(front.canvas,frame*w,(row+1)*h);
  }
  return sheet.canvas.toDataURL().split(',')[1];
}