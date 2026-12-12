// Check the face at its actual position throughout recoil. The new atlas
// must preserve every resting pixel and all four existing grip offsets.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {boot,ev,stop} from './browser.mjs';

async function check(png,sheet){
  const {loadArt,drawHero}=await import('./js/engine/art.js');
  const {centered}=await import('./js/data/lotus-poses.js');
  const {weaponFor}=await import('./js/data/weapons.js');
  const {paintFace}=await import('./art-source/lotus-turn.js');
  const art=await loadArt(),hero=art.manifest.heroes['black-lotus'];
  const {frameSize:[w,h],footAnchor:[ax,ay]}=art.manifest;
  const old=new Image(),live=art.images.get(centered.path);
  old.src='data:image/png;base64,'+png;
  await old.decode();
  if(live.width!==w*centered.columns||old.height!==live.height)throw Error('Atlas dimensions');
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const p=c.getContext('2d',{willReadFrequently:true});
  const read=()=>new Uint32Array(p.getImageData(0,0,w,h).data.buffer);
  function cell(img,col,row){
    p.clearRect(0,0,w,h);
    p.drawImage(img,col*w,row*h,w,h,0,0,w,h);
    return read();
  }
  // Inclusive bounds of the exposed face at each scanline from y=33.
  const limits=[[56,59],[56,59],[55,59],[53,59],[53,59],[53,59],[53,59],[53,58],[55,57]];
  let bodies=0,renders=0;
  for(const side of ['right','left']){
    const left=side==='left';
    p.clearRect(0,0,w,h);
    p.save();p.translate(ax+Number(left),0);p.scale(left?-1:1,1);
    paintFace(p,art.images.get(hero.facings.right.body));
    p.restore();
    const master=read(),mask=[];
    for(let i=0;i<master.length;i++){
      const x=left?2*ax-i%w:i%w,range=limits[Math.floor(i/w)-33];
      if(Boolean(master[i])!==Boolean(range&&x>=range[0]&&x<=range[1]))throw Error('Face bounds '+i);
      if(master[i])mask.push(i);
    }
    for(const [key,{index}] of Object.entries(centered.grips))for(let col=0;col<centered.columns;col++){
      const row=index*2+(left?8:0);
      const base=cell(old,2,row),body=cell(live,col,row);
      const oldCol=[0,0,1,2,2,3][col];
      const hands=cell(old,oldCol,row+1),grip=cell(live,col,row+1);
      // The supporting wrist reaches below the belt. Compare it at the
      // matching grip height, and compare the legs directly with rest.
      const aligned=cell(old,oldCol,row);
      if(col===centered.rest&&body.some((v,i)=>v!==base[i]))throw Error('Rest changed '+[key,side]);
      if(body.some((v,i)=>i>=64*w&&v!==(i>=68*w?base[i]:aligned[i])))
        throw Error('Lower body changed '+[key,col]);
      if(hands.some((v,i)=>v!==grip[i]))throw Error('Grip changed '+[key,col]);
      if(col===0){
        const changes=(x,y,n,m)=>body.reduce((sum,v,i)=>sum+Number(i%w>=x&&i%w<x+n&&
          i>=w*y&&i<w*(y+m)&&base[i]!==v),0);
        if(changes(52,44,7,7)<15||changes(44,40,9,10)<20)throw Error('Static chest or shoulder '+key);
      }
      const offsets=[];
      for(let up=0;up<=3;up++)for(let back=0;back<=1;back++)
        offsets.push((left?back:-back)-up*w);
      const shift=offsets.find(d=>mask.every(i=>body[i+d]===master[i]));
      if(shift===undefined)throw Error('Facial pixels changed '+[side,key,col]);
      bodies++;
      for(const level of [1,2]){
        p.clearRect(0,0,w,h);
        const rise=col===centered.rise;
        drawHero(p,art,hero.id,ax,ay,rise?'aimRise':'aimDown',rise?0:col,-1,side,0,2,weaponFor(hero,key,level));
        const image=read();
        if(mask.some(i=>image[i+shift]!==master[i]))throw Error('Face mismatch '+[side,key,col,level]);
        renders++;
      }
    }
  }
  if(sheet){
    const original=new Image();
    original.src='data:image/png;base64,'+sheet;
    await original.decode();
    const previous={...art,images:new Map(art.images).set(centered.path,original)};
    const {faces}=await import('./art-source/arsenal-review.js');
    sheet=faces(art,previous).toDataURL().split(',')[1];
  }
  return {bodies,renders,sheet};
}

const atlas=rev=>execFileSync('git',['show',rev+':assets/characters/black-lotus/center-down.png']).toString('base64');
const images=[atlas('29bc443'),process.argv.includes('--sheet')&&atlas('9f74206')];
await boot();
try{
  const {bodies,renders,sheet}=await ev('('+check+')(...'+JSON.stringify(images)+')');
  assert.equal(bodies,48);
  assert.equal(renders,96);
  console.log(bodies,'body frames with unchanged faces, legs and grips,',renders,'matching renders');
  if(sheet)writeFileSync('previews/arsenal-face.png',Buffer.from(sheet,'base64'));
}finally{await stop()}
