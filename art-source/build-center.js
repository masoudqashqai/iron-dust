// Rebuild the deck stance only with node tests/browser/deck.mjs.
import {centered} from '../js/data/lotus-poses.js';
import {paintTurn} from './lotus-turn.js';
import {faceWeapon} from './lotus-front.js';

function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const p=c.getContext('2d');
  p.imageSmoothingEnabled=false;
  return p;
}

const encode=p=>p.canvas.toDataURL().split(',')[1];

export async function buildCenter(){
  const manifest=await (await fetch('./js/data/assets.json')).json();
  const [w,h]=manifest.frameSize,[ax]=manifest.footAnchor;
  const idle=new Image();
  idle.src=manifest.heroes['black-lotus'].facings.right.body;
  await idle.decode();
  const body=canvas(w*centered.columns,h*16);
  for(const [key,{index}] of Object.entries(centered.grips)){
    for(const left of [false,true])for(let frame=0;frame<centered.columns;frame++){
      const rear=canvas(w,h),hands=canvas(w,h);
      for(const p of [rear,hands])p.translate(ax,0);
      paintTurn(rear,hands,idle,key,left,frame);
      const row=index*2+(left?8:0);
      body.drawImage(rear.canvas,frame*w,row*h);
      body.drawImage(hands.canvas,frame*w,(row+1)*h);
    }
  }
  return {[centered.path]:encode(body)};
}

// The independent weapon master is only needed if the weapon designs change.
export function buildFrontWeapons(){
  const {cell:[cw,ch],pivot:[px,py],grips}=centered;
  const guns=canvas(cw*2,ch*4);
  for(const [key,{index}] of Object.entries(grips)){
    for(const level of [1,2]){
      guns.save();
      guns.translate((level-1)*cw+px,index*ch+py);
      faceWeapon(guns,key,level);
      guns.restore();
    }
  }
  return {[centered.weapons]:encode(guns)};
}
