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
  const p=sheet(264+w*2,106+h*8,'ARSENAL',scale+'×   /   2.5.1');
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

function sample(p,art,weapon,pose,facing,x,y,w,h,scale,flash=-1,render=drawHero) {
  const [,action,index,aim]=pose;
  const frame=action==='aimDown'?art.manifest.heroes[weapon.character].facings[facing].animations.aimDown.count-1:index;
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
  render(ctx,art,weapon.character,Math.floor(w/2)+(action==='aimDown'&&weapon.character==='black-lotus'?0:facing==='right'?-9:9),
    base,action,frame,flash,facing,0,aim,weapon);
  p.drawImage(c,x,y,w*scale,h*scale);
}

export async function handling(scale=3) {
  const art=await loadArt(), w=136, h=112, step=w*scale+4, row=h*scale+35;
  const p=sheet(28+4*step,70+4*row,'GRIP STUDY',scale+'×   /   2.5.1');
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


import {Range} from '../js/entities/sandbox.js';
import {paintCombat} from '../js/scenes/range-art.js';

function board(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const p=c.getContext('2d');
  p.imageSmoothingEnabled=false;
  p.fillStyle='#334153';p.fillRect(0,0,w,h);
  return p;
}

export async function lineup() {
  const art=await loadArt(), hero=art.manifest.heroes['black-lotus'];
  const p=sheet(776,850,'BLACK LOTUS','NATIVE   /   1×');
  for(const [j,key] of categories.entries()){
    const x=95+j*168;
    label(p,x+2,74,weaponFor(hero,key).name.toUpperCase(),gold,17);
    for(const [i,face] of ['right','left'].entries())for(const level of [1,2]){
      const y=85+(2*i+level-1)*119;
      if(!j)label(p,22,y+63,'L'+level+'  '+(i?'←':'→'),ice);
      sample(p,art,weaponFor(hero,key,level),poses[0],face,x,y,163,114,1);
      if(level===2)sample(p,art,weaponFor(hero,key,level),poses[5],face,x,597+i*119,163,114,1);
    }
  }
  label(p,95,585,'LEVEL 2    /    THREE-QUARTER TURN BY ENTRY DIRECTION',gold,17);
  label(p,22,661,'L2  →',ice);
  label(p,22,780,'L2  ←',ice);
  return p.canvas;
}

// One world pixel per pixel on the small row. Enlarge finished game frames
// by an integer factor, using the same contact line and foot anchor in each cell.
export async function identity(prior){
  const current={art:await loadArt(),drawHero,weaponFor};
  const p=sheet(1712,960,'BLACK LOTUS   /   CHARACTER CONTINUITY','MAGNUM    /    LEVEL 1');
  const cells=[
    ['STANDING','idle',0,current],['HORIZONTAL','fire',1,current],
    ['RUN','run',0,current],['2.5.2   /   PREVIOUS','aimDown',2,prior],
    ['2.5.4   /   PROPOSED','aimDown',4,current],
  ];
  for(const [i,face] of ['right','left'].entries()){
    const top=55+i*450;
    tile(p,16,top,1680,26);
    label(p,26,top+18,face==='right'?'RIGHT ENTRY   →':'LEFT ENTRY   ←',ice);
    label(p,1422,top+18,'NATIVE   1×     /     DETAIL   3×',paper);
    for(const [j,[name,action,frame,view]] of cells.entries()){
      const x=16+j*336;
      const w=view.weaponFor(view.art.manifest.heroes['black-lotus'],'D');
      label(p,x+10,top+50,name,j===4?ice:j===3?paper:gold,19);
      const c=board(112,95),axis=i?72:40;
      c.fillStyle='#414e60';c.fillRect(0,0,112,95);
      c.fillStyle='#a5b3b7';c.fillRect(0,88,112,1);
      c.fillStyle='#1a2532';c.fillRect(0,89,112,6);
      c.fillStyle='#85bbc7';c.fillRect(axis,89,1,4);
      view.drawHero(c,view.art,w.character,axis,88,action,frame,action==='fire'?1:-1,face,0,action==='aimDown'?2:0,w);
      tile(p,x,top+58,336,95,true);
      p.fillStyle='#414e60';p.fillRect(x,top+58,336,88);
      p.fillStyle='#a5b3b7';p.fillRect(x,top+146,336,1);
      p.fillStyle=steel;p.fillRect(x,top+147,336,6);
      p.drawImage(c.canvas,x+2*axis,top+58);
      p.drawImage(c.canvas,x,top+156,336,285);
    }
  }
  return p.canvas;
}

// Compare the same Magnum frames in both directions. The enlarged detail is
// a nearest-neighbour crop from the adjacent native render, including its hair.
export function faces(art,previous) {
  const hero=art.manifest.heroes['black-lotus'],gun=weaponFor(hero,'D',1);
  const p=sheet(1200,690,'BLACK LOTUS   /   FACIAL STUDY','CUSTOM .44 MAGNUM    /    LEVEL 1');
  const views=[
    ['HORIZONTAL   /   REFERENCE',art,'fire',1,gold],
    ['DOWN   /   2.5.3',previous,'aimDown',2,paper],
    ['DOWN   /   2.5.4',art,'aimDown',4,ice],
  ];
  for(const [i,side] of ['right','left'].entries()){
    const y=54+i*315;
    tile(p,16,y,1168,28);
    label(p,28,y+19,i?'LEFT ENTRY   ←':'RIGHT ENTRY   →',ice);
    label(p,927,y+19,'NATIVE   1×     /     FACE   8×');
    for(const [j,[title,view,action,frame,color]] of views.entries()){
      const x=16+j*392;
      label(p,x+10,y+53,title,color,21);
      const c=board(112,106),axis=i?69:43;
      c.clearRect(0,0,112,106);
      drawHero(c,view,hero.id,axis,94,action,frame,-1,side,0,j?2:0,gun);
      tile(p,x,y+62,112,244,true);
      p.fillStyle='#334153';p.fillRect(x+112,y+62,272,244);
      p.drawImage(c.canvas,x,y+126);
      label(p,x+48,y+112,'1×');
      p.fillStyle='#a5b3b7';p.fillRect(x+8,y+220,95,1);
      p.drawImage(c.canvas,axis-(i?9:24),12,34,28,x+112,y+72,272,224);
    }
  }
  return p.canvas;
}

export async function frontPoses() {
  const art=await loadArt(), hero=art.manifest.heroes['black-lotus'];
  const p=sheet(1244,1240,'BLACK LOTUS    /    DECK AIM','2.5.4    /    1× + 5×');
  for(const [j,key] of categories.entries()){
    const x=16+j*304;
    tile(p,x,58,300,30);
    label(p,x+10,79,key+'    /    '+weaponFor(hero,key).name.toUpperCase(),gold,19);
    for(const level of [1,2]){
      const y=92+(level-1)*568,weapon=weaponFor(hero,key,level);
      tile(p,x,y,300,563);
      label(p,x+14,y+35,'LEVEL '+level,ice);
      label(p,x+14,y+58,'1×',paper);
      label(p,x+14,y+96,'5× ↓',gold);
      sample(p,art,weapon,poses[5],'right',x+120,y+7,60,94,1);
      sample(p,art,weapon,poses[5],'right',x,y+103,60,92,5);
    }
  }
  return p.canvas;
}

export async function compareGrips(old,down,front=false) {
  const current={art:await loadArt(),drawHero,weaponFor};
  const p=sheet(1376,1352,front?'BLACK LOTUS   /   DECK AIM':down?'DECK   /   VERTICAL':'BLACK LOTUS   /   GRIPS','LEVEL 1    /    3×');
  for(const [i,key] of categories.entries()) {
    const y=88+313*i, hero=current.art.manifest.heroes['black-lotus'];
    tile(p,16,y,1344,27);
    label(p,24,y+20,key+'   /   '+weaponFor(hero,key).name.toUpperCase()+(!front&&key==='E'?'     ·     PREVIOUS E SLOT AT LEFT OF EACH PAIR':''),gold,18);
    for(const [j,face] of ['right','left'].entries())for(const [k,view] of [old,current].entries()){
      const x=16+(j*2+k)*337;
      if(!i)label(p,x+8,73,face.toUpperCase()+'     /     '+(k?(down?'2.5.4   AFTER':'2.5.1   AFTER'):(front?'2.5.2   BEFORE':'2.5   BEFORE')),k?ice:paper);
      const gun=view.weaponFor(view.art.manifest.heroes[hero.id],key);
      sample(p,view.art,gun,down?poses[5]:poses[0],face,x,y+29,111,93,3,-1,view.drawHero);
    }
  }
  return p.canvas;
}

// Use a fixed test lane and the real Range to keep fan angles, impact events,
// launch distance and expiration identical to the sandbox. Each tile is one
// exposure, rendered in world pixels before integer enlargement.
function lane(view,w,when,width,height) {
  const p=board(width,height), range=new Range();
  const id=w.character, actor={player:0,hits:0,kills:0,damage:0};
  const muzzleY=Math.floor(height/2);
  const flash=when==='launch'?0:-1;
  const origin=view.drawHero(p,view.art,id,44,height-8,'fire',flash===0?0:2,flash,'right',0,0,w);
  const target=when==='impact';
  const x=target?14:when==='launch'?origin.x:12;
  const y=when==='launch'?origin.y:muzzleY;
  if(when!=='launch'){
    p.fillStyle='#334153';p.fillRect(0,0,width,height);
  }
  range.targets=target?[{...range.targets[0],home:100,x:100,y:y+42,hp:100}]:[];
  range.launch(actor,{x,y,dx:1,dy:0},w);
  if(target) {
    range.update(69/w.projectileSpeed);
    range.update(.033);
    p.fillStyle='#202a3a';p.fillRect(79,y-36,4,72);
  } else if(when==='end')range.update(w.lifetime-1e-7);
  else if(when==='flight')range.update((width-25)/w.projectileSpeed);
  else range.update(.017);
  view.paintCombat(p,range,view.art);
  return p.canvas;
}

export async function rail(){
  const view={art:await loadArt(),paintCombat,drawHero},hero=view.art.manifest.heroes['black-lotus'];
  const p=sheet(1304,1136,'CRIMSON RAIL','BL    /    E · EXPERIMENTAL');
  for(const level of [1,2]){
    const x=16+(level-1)*640, w=weaponFor(hero,'E',level);
    tile(p,x,64,632,44);
    label(p,x+15,95,'LEVEL '+level,gold,26);
    label(p,x+147,92,w.damage+' HP    /    3.5 PER SECOND    /    '+(level===1?'ONE TARGET':'TWO TARGETS'),ice);
    tile(p,x,112,632,222,true);
    p.drawImage(view.art.images.get(w.path),x+58,127,516,192);
    label(p,x+8,363,'EMITTER    /    4×',paper);
    p.drawImage(lane(view,w,'launch',158,110),x,374,632,440);
    // Two separate snapshots, one traveling, one at the instant of contact.
    label(p,x+8,845,'1,400 PX/S    /    STRAIGHT FLIGHT',ice);
  }
  for(const level of [1,2]){
    const x=16+(level-1)*640, w=weaponFor(hero,'E',level);
    p.drawImage(lane(view,w,'flight',158,40),x,860,632,160);
    label(p,x+6,1072,'IMPACT   /   2×',gold);
    p.drawImage(lane(view,w,'impact',126,52),x+204,1026,252,104);
  }
  return p.canvas;
}

export async function shotguns(old){
  const current={art:await loadArt(),paintCombat,drawHero,weaponFor};
  const p=sheet(1516,1174,'SHOTGUNS','LAUNCH    /    FLIGHT    /    IMPACT      ·      2×');
  for(const [j,view] of [old,current].entries()){
    const x=16+j*746;
    label(p,x+6,77,j?'2.5.1   AFTER':'2.5   BEFORE',j?ice:paper,21);
    for(const [i,id] of ['id-01','black-lotus'].entries())for(const level of [1,2]){
      const w=view.weaponFor(view.art.manifest.heroes[id],'S',level);
      const y=90+266*(2*i+level-1);
      tile(p,x,y,738,30);
      label(p,x+9,y+22,w.name.toUpperCase()+'   /   L'+level,gold,19);
      label(p,x+466,y+20,w.pellets+' PELLETS   ·   '+w.spread+'°   ·   '+w.projectileSpeed+' PX/S',ice);
      let dx=x;
      for(const [state,width] of [['launch',158],['flight',109],['impact',98]]){
        p.drawImage(lane(view,w,state,width,112),dx,y+34,width*2,224);
        dx+=2*width+4;
      }
    }
  }
  return p.canvas;
}

export async function reach(old) {
  const current={art:await loadArt(),paintCombat,drawHero,weaponFor};
  const p=sheet(1360,1526,'SHOTGUN RANGE','LAST IN-FLIGHT FRAME   /   2×');
  for(const [j,view] of [old,current].entries()){
    const x=16+j*668;
    label(p,x+6,76,j?'2.5.1    /    +10%':'2.5    /    ORIGINAL',j?ice:paper,21);
    for(const [i,id] of ['id-01','black-lotus'].entries())for(const level of [1,2]){
      const w=view.weaponFor(view.art.manifest.heroes[id],'S',level);
      const y=88+i*888+(level-1)*(i?250:444),h=i?76:111;
      tile(p,x,y,660,29);
      label(p,x+8,y+21,(i?'BL':'ID')+'   /   S'+level+'    ·    '+w.range+' PX',gold,19);
      label(p,x+380,y+20,w.projectileSpeed+' PX/S    ·    '+(w.lifetime*1000).toFixed(2)+' MS',ice);
      const ctx=board(330,h*2);
      ctx.drawImage(lane(view,w,'end',330,h*2),0,0);
      // Crop only empty top/bottom margins. Scale both axes equally.
      const display=i?106:202;
      const cy=h;
      for(let d=0;d<=300;d+=50){
        ctx.fillStyle='#bad9ec42';
        for(let r=-display/2;r<display/2;r+=4)ctx.fillRect(d+12,Math.round(cy+r),1,1);
      }
      const previous=old.weaponFor(view.art.manifest.heroes[id],'S',level).range;
      for(const [r,color] of [[previous,'#ffb045'],[w.range,j?'#8aeaf4':'#ffb045']]){
        ctx.fillStyle=color;
        for(let k=-w.spread;k<=w.spread;k++){
          const a=k*Math.PI/360;
          ctx.fillRect(Math.round(12+r*Math.cos(a)),Math.round(cy+r*Math.sin(a)),1,1);
        }
      }
      p.drawImage(ctx.canvas,0,Math.floor(cy-display/2),330,display,x,y+32,660,display*2);
    }
  }
  label(p,21,1507,'DOTTED GRID   /   50 PX      ·      AMBER   /   OLD LIMIT      ·      CYAN   /   NEW LIMIT      ·      DISTANCES FOLLOW EACH PELLET FROM THE MUZZLE',ice);
  return p.canvas;
}
