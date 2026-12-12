// Export the rear arm and foreground hand cels. The pose table uses the same
// shoulder origin and grip coordinates as the in-game sprite compositor.
import {writeFileSync} from 'node:fs';
import {png} from './png.mjs';
import {holds,armAtlas,armCell} from '../js/data/lotus-poses.js';

const {cell,columns,phases,origin:[ox,oy]}=armAtlas;
const w=columns*cell,h=Object.keys(holds).length*2*phases*2*cell;
const pixels=Buffer.alloc(w*h*4);
const colors={
  k:'0c0710',a:'1c101e',b:'372236',c:'563249',d:'835169',e:'b77f91',
  l:'dcc0ba',w:'fff2d6',r:'851934',s:'e73746',g:'ffa578',v:'36202a',
};
const ink=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,parseInt(v+'ff',16)]));
function paint(id,left,pose,kick) {
  const [col,row]=armCell(id,left,pose,kick);
  const {poses,support}=holds[id];
  const [gx,gy,ex,ey,bx,by]=poses[pose];
  const aim=[-2,-1,0,1,2,2,0,1,2][pose], theta=aim*Math.PI/4;
  const c=Math.cos(theta),s=Math.sin(theta);
  const onGun=(u,v)=>[gx+Math.round((u-kick)*c-v*s),gy+Math.round((u-kick)*s+v*c)];
  const wrist=onGun(0,0),glove=onGun(...support);
  const shoulder=[0,0],far=[9,1];
  const joint=[ex+(left?7:0)-Math.round(kick*c/2),ey-(left?3:0)-Math.round(kick*s/2)];
  const brace=[bx-(left?5:0)-Math.round(kick*c/2),by+(left?1:0)-Math.round(kick*s/2)];
  let front=false;
  function dot(x,y,color) {
    const u=ox+x,v=oy+y;
    if(u<0||u>=cell||v<0||v>=cell||!ink[color]) throw Error([id,pose,u,v,color]);
    pixels.writeUInt32BE(ink[color],4*(col+u+w*(row+v+(front?cell:0))));
  }
  function detail([x,y],...lines) {
    lines.forEach((line,j)=>[...line].forEach((key,i)=>{
      if(key!=='.')dot(x+i-Math.floor(line.length/2),y+j-Math.floor(lines.length/2),key);
    }));
  }
  // Sample onto the destination grid. A bright upper bevel runs down each
  // segment, with the shadow on the underside even when the wrist turns.
  function segment([x,y],[u,v],metal,arm) {
    const length=Math.hypot(u-x,v-y)||1,dx=(u-x)/length,dy=(v-y)/length;
    for(let j=Math.min(y,v)-4;j<=Math.max(y,v)+4;j++)for(let i=Math.min(x,u)-4;i<=Math.max(x,u)+4;i++){
      const along=(i-x)*dx+(j-y)*dy;
      const t=Math.max(0,Math.min(1,along/length));
      const across=((j-y)*dx-(i-x)*dy)*(dx<-.2?-1:1);
      const r=Math.hypot(along-t*length,across);
      const width=(arm?3.5:3.1)-t*.75;
      if(r>width)continue;
      let key=r>width-1?'k':across<-.7?'d':across>.2?'a':'b';
      if(key!=='k' && metal){
        if(t<.28||t>.8) key=across<-.5?'e':across>.4?'v':'c';
        else if(across<-.8)key=t<.55?'l':'e';
        else if(across<.4)key=arm?'s':'c';
        if(!arm && t>.52 && t<.69)key=across<0?'s':'a';
      }
      dot(i,j,key);
    }
  }
  function cyber() {
    segment(left?far:shoulder,joint,true,true);
    segment(joint,wrist,true,false);
    detail(joint,'..kkk..','.klledk','kedccbk','kdagsak','kcrrbak','.kbbak.','..kkk..');
    if(!left)detail(shoulder,
      '...kkkkk...','..kllwlek..','.kwedcbdlk.','klebkkkcdlk','kldkgrrkbck',
      'kecsgsrkack','kcbkrrkbadk','.kdbkkbadk.','.kbdddcak..','..kkaakk...','....kkk....');
  }
  function sleeve() {
    segment(left?shoulder:far,brace,false,true);
    segment(brace,glove,false,false);
    detail(brace,'..dd.','.ccb.','bbaa.','.aak.','..k..');
    if(left)detail(shoulder,'..kkk..','.kdedck','kdbbbbk','kcbbbaa','kbaaaaa','.kaaaa.','..kaa..');
  }
  if(left){cyber();sleeve()}else{sleeve();cyber()}
  // Fingers cross the receiver, leaving both its top rim and emitter visible.
  front=true;
  if(left && aim===0)segment(brace,glove,false,false);
  const hand=(p,lines)=>{
    for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
      const i=Math.round(x*c+y*s)+3,j=Math.round(-x*s+y*c)+3;
      const key=lines[j]?.[i];
      if(key && key!=='.')dot(p[0]+x,p[1]+y,key);
    }
  };
  hand(wrist,['.kkk...','keldck.','klbcddk','kesbaak','kcdedck','.kaabbk','..kkkk.']);
  hand(glove,['..k..k.','.kedcdk','kcbcbak','kbaabak','kabdcak','.kaabk.','..kkk..']);
}
for(const id of Object.keys(holds))for(const left of [false,true]){
  for(let i=0;i<columns;i++)for(let k=0;k<phases;k++)paint(id,left,i,k);
}
writeFileSync(new URL('../'+armAtlas.path,import.meta.url),png(w,h,pixels));