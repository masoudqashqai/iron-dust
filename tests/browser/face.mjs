// Compare the entire deck atlas against the approved 2.5.3 pose, including
// the transparent space and every foreground finger layer.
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
  if(old.width!==live.width||old.height!==live.height)throw Error('Atlas size changed');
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
    for(const [key,{index}] of Object.entries(centered.grips))for(let col=0;col<4;col++){
      const row=index*2+(left?8:0);
      for(const r of [row,row+1]){
        const before=cell(old,col,r),after=cell(live,col,r);
        let changed=0;
        for(let i=0;i<before.length;i++){
          const expected=r===row&&master[i]?master[i]:before[i];
          if(after[i]!==expected || (after[i]>>>24)!==(before[i]>>>24))
            throw Error('Unexpected change at '+[col,r,i%w,Math.floor(i/w)]);
          if(after[i]!==before[i])changed++;
        }
        if(changed!==(r===row?35:0))throw Error('Unexpected pixel count '+changed);
      }
      bodies++;
      for(const level of [1,2]){
        p.clearRect(0,0,w,h);
        drawHero(p,art,hero.id,ax,ay,col===3?'aimRise':'aimDown',col%3,-1,side,0,2,weaponFor(hero,key,level));
        const image=read();
        if(mask.some(i=>image[i]!==master[i]))throw Error('Face mismatch '+[side,key,col,level]);
        renders++;
      }
    }
  }
  if(sheet){
    const previous={...art,images:new Map(art.images).set(centered.path,old)};
    const {faces}=await import('./art-source/arsenal-review.js');
    sheet=faces(art,previous).toDataURL().split(',')[1];
  }
  return {bodies,renders,sheet};
}

const png=execFileSync('git',['show','9f74206:assets/characters/black-lotus/center-down.png']).toString('base64');
await boot();
try{
  const {bodies,renders,sheet}=await ev('('+check+')("'+png+'",'+process.argv.includes('--sheet')+')');
  assert.equal(bodies,32);
  assert.equal(renders,64);
  console.log(bodies,'body frames with 35 changed face pixels each, intact hand layers,',renders,'matching renders');
  if(sheet)writeFileSync('previews/arsenal-face.png',Buffer.from(sheet,'base64'));
}finally{await stop()}
