// Rebuild the shared rear cels from the approved drawings. Run with the
// local server on port 8073. The game and old atlas aren't needed.
import {writeFileSync} from 'node:fs';
import {boot,ev,stop} from './browser.mjs';
import {overhead} from '../../js/data/lotus-poses.js';

async function build() {
  const {overheadPose}=await import('./art-source/lotus-overhead.js');
  const {centered,overhead}=await import('./js/data/lotus-poses.js');
  const {frameSize:[w,h],footAnchor:[ax]}=await (await fetch('./js/data/assets.json')).json();
  const atlas=document.createElement('canvas');
  atlas.width=w*overhead.columns;
  atlas.height=h*overhead.rows;
  const p=atlas.getContext('2d');
  p.imageSmoothingEnabled=false;
  const layer=()=>{
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.canvas.width=w;
    ctx.canvas.height=h;
    ctx.imageSmoothingEnabled=false;
    return ctx;
  };
  const pixels=ctx=>ctx.getImageData(0,0,w,h).data;
  async function reference(name){
    const img=new Image();
    img.src='art-source/phase-265/lotus-A-'+name+'.png';
    await img.decode();
    const ctx=layer();
    ctx.drawImage(img,0,0);
    return pixels(ctx);
  }
  const names={D:'swept',M:'smg',S:'swept',E:'rail'};
  for(const [key,{index}] of Object.entries(centered.grips)){
    const name=names[key];
    const master=await reference(name);
    const mask=await reference(name==='swept'?'hands':name+'-hands');
    for(let i=0;i<overhead.columns;i++){
      const body=layer(),hands=layer();
      overheadPose(body,hands,key,i,ax);
      const base=pixels(body);
      if(i===overhead.rest && (base.some((v,n)=>v!==master[n]) ||
          pixels(hands).some((v,n)=>v!==mask[n])))throw Error(key+' differs from revision 03');
      // The longest curl can overlap the top of the belt through row 57.
      const hips=58*w*4;
      if(base.subarray(hips).some((v,n)=>v!==master[hips+n]))
        throw Error(key+' moved below the belt in frame '+i);
      const row=index*2;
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
  console.log('Rebuilt four rear poses. Rest layers match revision 03, hips and feet stay fixed.');
} finally {await stop()}
