// Run from the local game in a browser. The returned canvases use the live
// manifest and drawing code, including hand masks and per-pose rotations.
import {loadArt,drawHero} from '../js/engine/art.js';
import {categories,weaponFor} from '../js/data/weapons.js';

const steel='#1a2532', gold='#ffaf50', ice='#86e4ee', paper='#fff2dd';
function sheet(width,height,title,subtitle) {
  const c=document.createElement('canvas'), p=c.getContext('2d');
  c.width=width; c.height=height;
  p.fillStyle='#0c121c';
  p.fillRect(0,0,width,height);
  p.fillStyle=gold; p.fillRect(16,16,5,25);
  label(p,26,37,'IRON DUST',paper,26);
  label(p,145,37,title,gold,26);
  p.textAlign='right';
  label(p,width-16,35,subtitle,ice);
  p.textAlign='left';
  p.imageSmoothingEnabled=false;
  return p;
}
function label(p,x,y,text,color=paper,size=14) {
  p.font=size>15?'italic 800 '+size+'px "Barlow Arcade", sans-serif':'bold '+size+'px Consolas, monospace';
  p.fillStyle=color;
  p.fillText(text,x,y);
}
function tile(p,x,y,w,h,light=false) {
  p.fillStyle=light?'#485668':steel;
  p.fillRect(x,y,w,h);
}

export async function master(scale) {
  const art=await loadArt(), {heroes}=art.manifest;
  const w=Math.max(160,scale*81), h=Math.max(47,scale*32);
  const p=sheet(264+w*2,106+h*8,'ARSENAL',scale+'×   /   2.5');
  for(const [i,t] of ['UNIT     CLASS','LEVEL 1','LEVEL 2'].entries())
    label(p,i?240+(i-1)*w:24,79,t,i?gold:ice);
  let y=90;
  for(const hero of Object.values(heroes)) for(const category of categories) {
    const id=hero.id==='id-01'?'ID':'BL';
    tile(p,16,y,212,h-4);
    label(p,26,y+h/2-5,id+'   /   '+category,id==='ID'?ice:gold);
    label(p,26,y+h/2+15,weaponFor(hero,category).name.toUpperCase(),paper,19);
    for(const level of [1,2]) {
      const weapon=weaponFor(hero,category,level), [sw,sh]=weapon.size;
      const x=232+(level-1)*w;
      tile(p,x,y,w-4,h-4,true);
      for(const path of [weapon.path,weapon.trim]) if(path) {
        const img=art.images.get(path);
        p.drawImage(img,x+Math.floor((w-4-sw*scale)/2),y+Math.floor((h-4-sh*scale)/2),sw*scale,sh*scale);
      }
    }
    y+=h;
  }
  return p.canvas;
}

const poses = [
  ['HORIZONTAL','fire',2,0],['UP','fire',2,-2],['UP 45°','run',1,-1],
  ['AIR ↓','fall',1,2],['AIR 45°','jump',1,1],
  ['DECK ↓','aimDown',2,2],['DECK 45°','aimDiagonal',2,1],
  ['CROUCH','crouchFire',2,0],['SLIDE','slide',2,0],
];

function sample(p,art,weapon,pose,facing,x,y,w,h,scale,flash=-1) {
  const [,action,frame,aim]=pose;
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#414e60';ctx.fillRect(0,0,w,h);
  const air=action==='jump'||action==='fall';
  const base=h-(air?26:9);
  if (!air) {
    ctx.fillStyle='#a5b3b7';ctx.fillRect(0,base,w,2);
    ctx.fillStyle='#293341';ctx.fillRect(0,base+2,w,7);
    ctx.fillStyle='#161c29';
    for(let i=0;i<w;i+=10)ctx.fillRect(i,base+4,7,3);
  }
  drawHero(ctx,art,weapon.character,Math.floor(w/2)+(facing==='right'?-9:9),
    base,action,frame,flash,facing,0,aim,weapon);
  p.drawImage(c,x,y,w*scale,h*scale);
}

export async function handling(scale=3) {
  const art=await loadArt(), w=136, h=112, step=w*scale+4, row=h*scale+35;
  const p=sheet(28+4*step,70+4*row,'GRIP STUDY',scale+'×   /   2.5');
  for(const [i,hero] of Object.values(art.manifest.heroes).entries()) for(const level of [1,2]){
    const y=58+(i*2+level-1)*row;
    for(const [j,key] of categories.entries()) {
      const x=16+j*step, weapon=weaponFor(hero,key,level);
      tile(p,x,y,w*scale,29);
      label(p,x+7,y+20,(i?'BL':'ID')+'   /   '+key+'   /   L'+level,i?ice:gold);
      label(p,x+128,y+21,weapon.name.toUpperCase(),paper,19);
      sample(p,art,weapon,['','idle',0,0],'right',x,y+30,w,h,scale);
    }
  }
  return p.canvas;
}

export async function angles(id,facing,level=1,scale=2,flash=-1) {
  const art=await loadArt(), hero=art.manifest.heroes[id];
  const w=124,h=132,step=w*scale+4,row=h*scale+32;
  const p=sheet(28+step*poses.length,92+4*row,'AIM   /   '+hero.name+'   /   LEVEL '+level,
    facing.toUpperCase()+'   /   '+scale+'×');
  for(const [j,pose] of poses.entries()) label(p,21+j*step,73,pose[0],ice);
  for(const [i,key] of categories.entries()) {
    const y=82+i*row, weapon=weaponFor(hero,key,level);
    tile(p,16,y,step*poses.length-4,26);
    label(p,23,y+19,key+'    /    '+weapon.name.toUpperCase(),gold,18);
    for(const [j,pose] of poses.entries()) sample(p,art,weapon,pose,facing,16+j*step,y+28,w,h,scale,flash);
  }
  return p.canvas;
}
