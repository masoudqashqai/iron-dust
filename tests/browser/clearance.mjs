import {boot,ev,stop} from './browser.mjs';
import assert from 'node:assert/strict';
async function scan(){
 const {loadArt,drawHero}=await import('./js/engine/art.js'),art=await loadArt(),h=art.manifest.heroes['black-lotus'];
 const {weaponFor}=await import('./js/data/weapons.js');
 const {twoHanded}=await import('./js/engine/lotus.js');
 const overlaps={},dots=[];
 let samples=0;
 const W=148,H=112;
 const raw=document.createElement('canvas');raw.width=W;raw.height=H;
 const ctx=raw.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
 const orig=ctx.drawImage.bind(ctx);
 for(const side of ['right','left'])for(const [action,clip] of Object.entries(h.facings[side].animations)){
  if(action.startsWith('air')||clip.aim===2)continue;
  const dir=h.facings[side];
  for(let f=0;f<clip.count;f++){
   const left=side==='left',x=left?147-clip.grips[f][0]-34:clip.grips[f][0]-29,y=clip.grips[f][1]+(left?2:-1);
   const {body}=twoHanded(art,dir,action,f,side,clip.aim||0,weaponFor(h,'E'),0);
   ctx.clearRect(0,0,W,H);orig(body,0,0);
   const buf=new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer);
   const visited=new Set()
   for(let i=0;i<buf.length;i++){
    if(!buf[i]||visited.has(i))continue;
    const q=[i];visited.add(i);
    for(let n of q)for(let k of [-1,1,-W,W,-W-1,-W+1,W-1,W+1])if(buf[n+k]&&!visited.has(n+k)){visited.add(n+k);q.push(n+k)}
    if(q.length<18)dots.push([side,action,f,q.length,(left?147-i%W:i%W)-x,Math.floor(i/W)-y])
   }
   for(let aim of (clip.aim?[clip.aim]:['jump','fall'].includes(action)?[-2,-1,0,1,2]:['run','fire','idle'].includes(action)?[-2,-1,0]:[0]))for(const g of 'MSE')for(const level of [1,2])for(const flash of [0,1,-1]){
    samples++;
    const w=weaponFor(h,g,level);
    ctx.drawImage=function(img,...a){if(img.src?.includes('/weapons/'))orig(img,...a)};
    ctx.clearRect(0,0,W,H);drawHero(ctx,art,h.id,left?92:55,106,action,f,flash,side,0,aim,w);
    const gun=new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer);
    let count=0;
    for(let i=0;i<gun.length;i++) if(gun[i]&&buf[i]){
     const row=Math.floor(i/W);
     if(aim<0 && row<y-4 || aim>0 && (clip.aim?row>=(aim===2?68:63):row>=y+13))count++
    }
    const label=[side,action,aim,g].join(' ');
    if(count>(overlaps[label]?.[0]||0))overlaps[label]=[count,f,flash,level]
   }
  }
 }
 return {samples,overlaps,dots}
}
await boot()
try{
 const results=await ev('('+scan.toString()+')()');
 console.log(results);
 assert.deepEqual(results.overlaps,{});
 assert.deepEqual(results.dots,[]);
}finally{await stop()}
