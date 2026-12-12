// Rebuild the front-only deck sprites with node tests/browser/deck.mjs.
import {centered} from '../js/data/lotus-poses.js';
import {drawFront,faceWeapon} from './lotus-front.js';

function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const p=c.getContext('2d');
  p.imageSmoothingEnabled=false;
  return p;
}

export async function buildCenter(){
  const manifest=await (await fetch('./js/data/assets.json')).json();
  const [w,h]=manifest.frameSize,[ax]=manifest.footAnchor;
  const {cell:[cw,ch],pivot:[px,py],grips}=centered;
  const body=canvas(w*4,h*8),guns=canvas(cw*2,ch*4);
  for(const [key,{index}] of Object.entries(grips)){
    for(let frame=0;frame<4;frame++){
      const rear=canvas(w,h),hands=canvas(w,h);
      for(const p of [rear,hands])p.translate(ax,0);
      drawFront(rear,hands,key,frame);
      body.drawImage(rear.canvas,frame*w,index*2*h);
      body.drawImage(hands.canvas,frame*w,(index*2+1)*h);
    }
    for(const level of [1,2]){
      guns.save();
      guns.translate((level-1)*cw+px,index*ch+py);
      faceWeapon(guns,key,level);
      guns.restore();
    }
  }
  const encode=p=>p.canvas.toDataURL().split(',')[1];
  return {[centered.path]:encode(body),[centered.weapons]:encode(guns)};
}
