import {drawHero} from './art.js';
import {flinch} from './hurt.js';
import {survival} from './survival.js';

// Seconds on the 1.15 s defeat clock. The first two beats use the hit
// masters. Thereafter the body hinges independently of the face and grip.
export const phases=[0,.09,.18,.26,.33,.39,.45,.52,.60,.69,.79,.92];
export const poseDuration=1.15;
const cache=new WeakMap();

function cell() {
  const c=document.createElement('canvas');
  c.width=148;c.height=112;
  const p=c.getContext('2d');p.imageSmoothingEnabled=false;
  return p;
}

function source(art,id,side,action,frame) {
  const dir=art.manifest.heroes[id].facings[side], a=dir.animations[action];
  const p=cell();
  if(side==='left'){p.translate(148,0);p.scale(-1,1)}
  p.drawImage(art.images.get(a.sheet||dir.body),148*frame,a.row*112,148,112,0,0,148,112);
  return p.canvas;
}

function pivot(p,x,y,angle,u,v,paint) {
  p.save();
  p.translate(x,y);p.rotate(angle);p.translate(-u,-v);
  paint();
  p.restore();
}
function copy(p,src,x,y,w,h,dx=0,dy=0) {
  p.drawImage(src,x,y,w,h,x+dx,y+dy,w,h);
}

function equipment(p,art,weapon,x,y,angle) {
  const [u,v]=weapon.grip;
  pivot(p,x,y,angle,u,v,()=>{
    p.drawImage(art.images.get(weapon.path),0,0);
    if(weapon.trim)p.drawImage(art.images.get(weapon.trim),0,0);
  });
}

const palette={
  k:'0c0811',d:'1c101e',s:'372236',b:'563249',m:'835169',p:'b77f91',a:'dcc0ba',
  l:'fff2d6',r:'851934',c:'e73746',g:'ffa578',h:'28061b',j:'51092c',e:'9e1d3d',
  u:'191a31',v:'323a62',w:'566da2',t:'abc1ee',o:'ff993c',
};
function stamp(p,x,y,...art){
  for(const [j,row] of art.entries())for(const [i,key] of [...row].entries()){
    if(key==='.')continue;
    p.fillStyle='#'+palette[key];p.fillRect(x+i,y+j,1,1);
  }
}

// Bent legs inherit the game's exact contact points. The back boot rolls
// onto its instep on the last beat and stays locked through the hold.
function base(p,art,id,left,i) {
  const low=i>=4,action=low?'slide':i===3?'crouch':'duck';
  const legs=source(art,id,left?'left':'right',action,i<3?i:0);
  const mech=id==='id-01';
  const seam=(mech?[64,69,74,78,79]:[64,72,78,80,80])[Math.min(i,4)];
  if(!mech && (i===1 || i===2)) {
    // Let the knee travel forward while the toes stay against the floor.
    // The usual duck anticipates a kick and lifts the back sole too early.
    copy(p,legs,55,seam,48,106-seam);
    const [kx,ky]=i===1?[46,89]:[51,97];
    const y=i===1?73:79;
    for(let n=0;n<ky-y;n++) {
      const t=n/(ky-y),x=Math.round(51+(kx-51)*t);
      if(t<.5)stamp(p,x-5,y+n,'ksbmapbsddk');
      else if(t<.76)stamp(p,x-4,y+n,'kdbmpsddk');
      else stamp(p,x-3,y+n,'ksbdsdk');
    }
    for(let n=0;n<kx-31;n++) {
      const t=n/(kx-31),h=Math.round(ky+t*(99-ky));
      const row=t<.18?'ksmpsdk':t<.67?'kmmbddk':'kbddsk';
      for(let j=0;j<row.length;j++)stamp(p,kx-n,h+j-3,row[j]);
    }
    stamp(p,kx-3,ky-3,'.ksbsk.','ksmbsdk','kdssddk','ksbmsdk','.kdbdk.','..kkk..');
    stamp(p,25,95,'..kkkkk..','.kdbbbsk.','ksmsssdk.','kbdkddmk.','kdkkdpbk.',
      '..kdpmk..','...kmbk..','...kbsk..','...kddk..','...kddsk.','...kkkkk.');
    copy(p,legs,44,seam,12,8);
  } else copy(p,legs,0,seam,148,106-seam);
  if(low && mech){
    // Fill the dark recess between the shin and the folded thigh.
    stamp(p,45,79,'kuuvvkkkkkkkkkk','kwvtwvvuwttwvuk','kwvwvuuuuuvwvuk','kuuuuukkkkkkkk');
  }
}

// ID's shoulder shells bunch as the hydraulic post sinks into the pelvic
// socket. The two gauntlets follow the grips down until the housing lands.
//      hip x/y, spine inclination, helmet bow, palm x/y, equipment pitch
const shutdown=[
  [55,64,-.08,-.06,49,61,.03],
  [54,68, .01, .06,51,66,.08],
  [54,74, .10, .10,53,71,.10],
  [54,81, .21, .16,56,79,.04],
  [55,79, .13, .12,55,76,.08],
  [54,81, .22, .21,56,79,.04],
  [53,84, .35, .29,59,82,0],
  [53,86, .48, .42,60,82,0],
  [53,86, .48, .49,60,82,0],
  [53,86, .48, .51,60,82,0],
];
function mech(p,art,left,i,weapon) {
  const [x,y,angle,bow,gx,hand,pitch]=shutdown[i];
  const gy=Math.min(hand,106-weapon.size[1]+weapon.grip[1]);
  const idle=source(art,'id-01',left?'left':'right','idle',0);
  const shell=cell();
  copy(shell,idle,20,29,60,19);
  copy(shell,idle,38,48,29,10);
  // Exposed coupler below the moving pauldron.
  stamp(shell,32,44,'..kuvwvuk','..kwtvuk','..kvwukk','..kutwuk','..kkvvuk','...kuuk');
  copy(shell,idle,44,58,18,4);
  const head=cell();
  copy(head,idle,39,7,33,22);
  copy(head,idle,53,29,16,5);
  if(i>=7){
    const glow=i===7?'#ffc44c':i===8?'#994024':'#201d30';
    head.fillStyle=glow;head.fillRect(61,25,7,2);
    head.fillStyle=i===7?'#ffeb99':i===8?'#df7234':'#494563';
    head.fillRect(63,25,4,1);
  }
  pivot(p,x,y,angle,55,60,()=>{
    p.drawImage(shell.canvas,0,0);
    pivot(p,58,30,bow,58,30,()=>p.drawImage(head.canvas,0,0));
  });
  const arm=source(art,'id-01','right','idle',0);
  const forearm=cell();
  copy(forearm,arm,25,45,17,11);
  copy(forearm,arm,33,51,21,9);
  copy(forearm,arm,41,60,13,3);
  const elbowX=Math.round(x-21*Math.cos(angle)+12*Math.sin(angle));
  const elbowY=Math.round(y-21*Math.sin(angle)-12*Math.cos(angle));
  const bend=Math.atan2(gy-elbowY,gx-elbowX)-.46;
  // Hide the rear wrist behind the receiver before closing both fists.
  const fx=gx+30,fy=gy+Math.round(30*pitch);
  stamp(p,elbowX-4,elbowY-5,'...kuvvuuk..','..kwttwvvuk.','.ktwwvuuuvuk',
    'kwvvuukkkvuk','kvvuuuvwwuuk','kuuukuvvvuuk','.kuuvwwvuuk.','..kuuuvvuk..');
  stamp(p,fx-21,fy-13,'kkkuuk..','uvwwvvk.','uuvvwwuk','kuuvvwtvk','.kuuvvwwuk','..kuuvvvuuk','...kuuuukkk');
  copy(p,arm,64,49,22,12,fx-80,fy-56);
  pivot(p,gx,gy,bend,50,57,()=>p.drawImage(forearm.canvas,0,0));
  equipment(p,art,weapon,gx,gy,pitch);
  copy(p,arm,43,52,10,10,gx-50,gy-57);
  copy(p,arm,77,50,9,10,fx-80,fy-56);
}

// BL's hip, rib angle, head pitch, hair drag, right wrist and barrel.
// The left forearm catches her weight as the right hand settles on the deck.
const collapse=[
  [54,65,-.08,-.04, 2,76,51,.10],
  [53,73, .04, .10, 0,74,61,.23],
  [52,79, .14, .21,-2,74,71,.36],
  [51,84, .25, .31,-4,76,79,.45],
  [51,82, .22, .28, 1,76,77,.51],
  [51,84, .43, .49, 3,77,83,.52],
  [50,85, .72, .66,-1,79,90,.33],
  [50,86, .96, .85,-3,82,96,.18],
  [50,86,1.15,1.02, 2,84,98,.07],
  [50,86,1.18,1.07, 4,84,98,.07],
];

function link(p,x,y,u,v,metal) {
  const length=Math.hypot(u-x,v-y);
  const dx=(u-x)/length,dy=(v-y)/length;
  for(let b=Math.min(y,v)-4;b<=Math.max(y,v)+4;b++){
    for(let a=Math.min(x,u)-4;a<=Math.max(x,u)+4;a++){
      const along=(a-x)*dx+(b-y)*dy;
      const t=Math.max(0,Math.min(1,along/length));
      const across=(b-y)*dx-(a-x)*dy;
      const dist=Math.hypot(along-t*length,across);
      const width=3.65-t*.9;
      if(dist>width)continue;
      let key=dist>width-1?'k':across<-.7?'m':across>.3?'d':'s';
      if(metal && key!=='k'){
        key=across<-.6?'p':across>.5?'s':'b';
        if(t>.3 && t<.69)key=across<-.6?'a':across>.5?'s':'c';
      }
      p.fillStyle='#'+palette[key];p.fillRect(a,b,1,1);
    }
  }
}

function lotus(p,art,left,i,weapon) {
  const [x,y,tilt,bow,lag,u,v,pitch]=collapse[i];
  const idle=source(art,'black-lotus','right','idle',0);
  const torso=cell();
  copy(torso,idle,46,54,17,10);
  stamp(torso,46,40,
    '.....kkkkkkk....','....khhhddhsk...','...kssbddgssk...','..ksdsmbdkmpdk..',
    '..ksddddbdbddsk.','.kdssbsdddddsmk.','.kdbpmbsddkssdmk','.kdmapsbdddsmadk',
    '.kdsmpbdsdddmpsk','..kdddddkpddsdk.','...kdsdddsdddk..','....ksddsdsdk...',
    '....kdsdddmdk...','.....ksdddpdk...','.....kdsdsadk...','.....kdsddmdk...');
  // Screen-right master. Back locks flex from the roots, the highlight
  // on the brow and the chin retain the approved face scale.
  const hair=cell();
  for(let j=25;j<=53;j++){
    const end=j<40?65:j<42?62:46;
    const fall=Math.max(0,j-34);
    copy(hair,idle,29,j,end-29,1,Math.round(fall*tilt*.23),0);
  }
  if(i>=2)stamp(hair,55,34,'bsgg','gddg','ggga');
  const at=(a,b)=>[Math.round(x+a*Math.cos(tilt)-b*Math.sin(tilt)),
    Math.round(y+a*Math.sin(tilt)+b*Math.cos(tilt))];
  const [neckX,neckY]=at(-2,-20);
  const [sx,sy]=at(-6,-18),[bx,by]=at(3,-18);
  const gx=u-(weapon.category==='D'?0:5),gy=Math.min(v,106-(weapon.size[1]-weapon.grip[1]));
  const close=weapon.category==='D'?-4:weapon.category==='M'?9:12;
  const gloveX=gx+Math.round(close*Math.cos(pitch));
  const gloveY=gy+Math.round(close*Math.sin(pitch))+2;
  const fore=(metal,near)=>{
    const a=near?sx:bx,b=near?sy:by;
    const px=metal?gx:gloveX,py=metal?gy:gloveY;
    const ex=Math.round((a+px)/2)-(near?5:-1);
    const ey=Math.round((b+py)/2)+(near?7:3);
    link(p,a,b,ex,ey,metal);
    link(p,ex,ey,px,py,metal);
    if(metal) {
      stamp(p,ex-3,ey-3,'..kkk..','.kpamdk','kpsbssk','kbgcrsk','ksrrddk','.ksbdk.','..kkk..');
      if(near)copy(p,idle,45,40,9,10,a-49,b-45);
    }else if(near)stamp(p,a-4,b-4,'...kkk..','..kmpmsk','.kbsssdk','kbsddddd','ksdddddd','kddddddk','.kddsdk.','..kkk...');
  };
  fore(left,false);
  pivot(p,x,y,tilt,55,62,()=>p.drawImage(torso.canvas,0,0));
  // The head dips before the shoulders. Loose locks settle afterwards.
  pivot(p,neckX,neckY,bow,53,42,()=>{
    for(let j=29;j<65;j++) {
      const fall=Math.max(0,48-j)/19;
      copy(p,hair.canvas,j,25,1,30,Math.round(Math.max(0,i-5)*2*fall*fall),Math.round(lag*fall));
    }
  });
  fore(!left,true);
  if(i>=6) {
    const depth=[6,10,14,17][i-6];
    // Wine-coloured side locks fall between the chin and shoulder socket.
    const locks=['..jhhej','..jehrj','.jrejh.','.jerhh.','jrehhj.','jrehhj.','jhjhj..','jhjjh..',
      '.jjhj..','.jhjj..','..jrhj.','..hejh.','..hjjh.','.hhjj..','.h.j...','h.h....','..h....'];
    stamp(p,neckX-4,neckY-6,...locks.slice(0,depth));
    stamp(p,neckX-13,neckY-6,...locks.slice(0,depth-2).map(s=>s.slice(1,5)));
  }
  equipment(p,art,weapon,gx,gy,pitch);
  stamp(p,gx-3,gy-3,'.kkk...','kpmmsk.','kasbmmk','kpcdddk','kbmpmsk','.kddssk','..kkkk.');
  stamp(p,gloveX-2,gloveY-2,'.kmmsk','ksbsdk','kddsdk','kdsbdk','.kkk..');
}

function keyPose(art,id,side,weapon,i) {
  const left=side==='left',p=cell();
  if(left){p.translate(148,0);p.scale(-1,1)}
  base(p,art,id,left,i);
  if(id==='id-01')mech(p,art,left,i,weapon);
  else lotus(p,art,left,i,weapon);
  return p.canvas;
}

// Use the struck cel through the initial impulse, then join the knee bend.
// Finish any airborne descent before committing weight to the folded leg.
export function defeatTime(actor,age) {
  if(!actor.grounded)return Math.min(.17,age);
  const start=Math.max(.18,(actor.landedAt||0)*poseDuration/survival.deathDuration);
  const join=actor.duckDepth>.6 ? .39 : .18;
  return age<start ? age : join+(age-start)*(poseDuration-join)/Math.max(.001,poseDuration-start);
}

export function drawDefeat(ctx,art,id,x,y,facing,weapon,seconds) {
  const index=phases.findLastIndex(time=>time<=seconds);
  if(index<2) {
    drawHero(ctx,art,id,x,y,'idle',0,-1,facing,0,0,weapon,flinch(id,index ? .59 : .3,facing));
    return;
  }
  if(!cache.has(weapon))cache.set(weapon,new Map());
  const frames=cache.get(weapon),key=facing+index;
  if(!frames.has(key))frames.set(key,keyPose(art,id,facing,weapon,index-2));
  ctx.drawImage(frames.get(key),x-(facing==='left'?92:55),y-106);
}
