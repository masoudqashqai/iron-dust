// Capture the live range, then add a separate idle reference on a copy
// of the native game canvas. No actors or overlay elements enter the game.
import {boot,ev,stop,call,room,tap,keys,frame,wait} from './browser.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function besideIdle(){
  const {loadArt,drawHero}=await import('./js/engine/art.js');
  const art=await loadArt(),src=document.querySelector('#room-canvas');
  const c=document.createElement('canvas');
  c.width=src.width;c.height=src.height;
  const p=c.getContext('2d');
  p.imageSmoothingEnabled=false;
  p.drawImage(src,0,0);
  const x=Math.round(ps[0].x)-115,y=Math.round(ps[0].y);
  p.fillStyle='#0c101a7d';p.fillRect(x-19,y-1,39,2);
  drawHero(p,art,'black-lotus',x,y,'idle',0,-1,'right');
  p.fillStyle='#111924';p.fillRect(x-21,y-112,42,16);
  p.fillStyle='#ffb55a';p.textAlign='center';p.font='bold 12px Consolas, monospace';
  p.fillText('IDLE',x,y-100);p.fillRect(x-3,y-95,6,2);p.fillRect(x-1,y-93,2,2);
  return c.toDataURL().split(',')[1];
}
await boot();
try{
  await call('Emulation.setDeviceMetricsOverride',{width:1610,height:946,deviceScaleFactor:1,mobile:false});
  await room(false,true);
  for(let n=0;n<2;n++){await tap('KeyE');await frame(45)}
  await keys(['ArrowRight']);await frame(57);await keys(['ArrowRight'],false);
  await keys(['ArrowDown','KeyW']);await frame(7);
  assert.deepEqual(await ev('[ps[0].s,ps[0].height,ps[0].y]'),['aimDown',71,288]);
  await wait(120);
  const shot=await call('Page.captureScreenshot',{format:'png'});
  writeFileSync('previews/arsenal-live.png',Buffer.from(shot.data,'base64'));
  const proof=await ev('('+besideIdle.toString()+')()');
  writeFileSync('previews/arsenal-sandbox.png',Buffer.from(proof,'base64'));
}finally{await stop()}
