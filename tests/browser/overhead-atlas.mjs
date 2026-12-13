// Rebuild the overhead cels from the standing master, even if the output
// atlas is absent. Run with the local server on port 8073.
import {writeFileSync} from 'node:fs';
import {boot,ev,stop} from './browser.mjs';
import {overhead} from '../../js/data/lotus-poses.js';

async function build() {
  const {overheadPose}=await import('./art-source/lotus-overhead.js');
  const {centered,overhead}=await import('./js/data/lotus-poses.js');
  const {heroes,frameSize:[w,h],footAnchor:[ax]}=await (await fetch('./js/data/assets.json')).json();
  const idle=new Image();
  idle.src=heroes['black-lotus'].facings.right.body;
  await idle.decode();
  const atlas=document.createElement('canvas');
  atlas.width=w*overhead.columns;
  atlas.height=h*16;
  const p=atlas.getContext('2d');
  p.imageSmoothingEnabled=false;
  const layer=y=>{
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.canvas.width=w;
    ctx.canvas.height=h;
    ctx.imageSmoothingEnabled=false;
    ctx.translate(ax,y);
    return ctx;
  };
  for(const [key,{index}] of Object.entries(centered.grips)){
    for(const left of [false,true])for(let i=0;i<overhead.columns;i++){
      const body=layer(0),hands=layer(0);
      overheadPose(body,hands,idle,left,key,i);
      const row=index*2+(left?8:0);
      p.drawImage(body.canvas,i*w,row*h);
      p.drawImage(hands.canvas,i*w,(row+1)*h);
    }
  }
  return atlas.toDataURL().split(',')[1];
}

await boot(false,true);
try {
  const png=await ev('('+build+')()');
  writeFileSync(overhead.path,Buffer.from(png,'base64'));
} finally {await stop()}
