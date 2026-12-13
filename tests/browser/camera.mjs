// Observe the actual canvas transform and DOM panels in the local game.
import assert from 'node:assert/strict';
import {boot,call,ev,stop,room,keys,key,frame} from './browser.mjs';

async function observe() {
  const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage;
  proto.drawImage=function(image,...rest) {
    if(this.canvas.id==='room-canvas' && image.width===2304) {
      const {a,d,e,f}=this.getTransform();
      if(a!==1 || d!==1 || f!==0 || !Number.isInteger(e) || e>0 || e< -1152)throw Error('World transform');
      window.leftEdge=-e;
      window.slidePath?.push(leftEdge);
      for (const p of ps) {
        const status=document.querySelectorAll('.range-stats>div')[p.k].dataset.status;
        if(!['Down','Eliminated','Respawning'].includes(status) &&
          (p.x-leftEdge<47 || p.x-leftEdge>1105))throw Error('Offscreen player');
      }
    }
    return draw.call(this,image,...rest);
  };
  window.hudRect=()=>['.range-stats','.room-tools','.test-kit'].map(selector=>{
    const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();
    return [x,y,width,height];
  });
}
const step=n=>frame(n,1000/30);
async function slide(chord,sign) {
  await ev('window.slidePath=[leftEdge]');
  await keys(chord);
  await step(1);
  await keys(chord,false);
  assert.equal(await ev('ps[0].s'),'slide');
  await step(29);
  const path=await ev('slidePath');
  await ev('delete window.slidePath');
  assert.ok(path.length>20 && sign*(path.at(-1)-path[0])>0);
  assert.ok(path.slice(1).every((x,i)=>sign*(x-path[i])>=0),'slide camera reversed');
}
async function click(selector) {
  const point=await ev(`(()=>{const r=document.querySelector('${selector}').getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  for(const type of ['mousePressed','mouseReleased']) {
    await call('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});
  }
}

await boot();
try {
  await ev('('+observe+')()');
  for(const bl of [false,true]) {
    await room(false,bl);
    const hud=await ev('hudRect()');
    assert.deepEqual(await ev('Array.from(document.querySelectorAll("#room-canvas"),c=>[c.width,c.height,leftEdge])'),[[1152,648,0]]);
    await keys(['ArrowRight','KeyW']);
    await step(120);
    await keys(['ArrowRight','KeyW'],false);
    const right=await ev('Math.round(ps[0].x)-leftEdge');
    assert.equal(right,380);
    assert.ok(await ev('impacts.length>0 && fired.some(s=>s.x>1152)'));
    await slide(['ArrowDown','KeyE'],1);
    assert.equal(await ev('Math.round(ps[0].x)-leftEdge'),right);
    const idle=await ev('leftEdge');
    await keys(['ArrowUp','KeyW']);
    await step(16);
    await keys(['ArrowUp','KeyW'],false);
    assert.equal(await ev('leftEdge'),idle);
    await key('ArrowRight');
    await step(bl?140:205);
    await key('ArrowRight',false);
    assert.deepEqual(await ev('[ps[0].x,leftEdge]'),[2256,1152]);
    assert.deepEqual(await ev('hudRect()'),hud);
    await key('ArrowLeft');
    await step(bl?150:190);
    const left=await ev('Math.round(ps[0].x)-leftEdge');
    assert.equal(left,772);
    await slide(['ArrowDown','KeyE'],-1);
    assert.equal(await ev('Math.round(ps[0].x)-leftEdge'),left);
    await step(bl?170:220);
    await key('ArrowLeft',false);
    assert.deepEqual(await ev('[ps[0].x,leftEdge]'),[48,0]);
    console.log(bl?'BL':'ID',right,left,'px, both ends, slides into aim and running, hits and HUD passed');
  }
  await room(true);
  await keys(['KeyD','ArrowRight']);
  await step(70);
  await slide(['KeyS','KeyJ'],1);
  assert.equal(await ev('Math.round((ps[0].x+ps[1].x)/2)-leftEdge'),380);
  await key('KeyD',false);
  await key('KeyA');
  await step(100);
  await key('KeyA',false);
  assert.ok(await ev('Math.abs(ps[1].x-ps[0].x-896)<.01'));
  await click('.survival-toggle');
  await click('[data-test=death]');
  const before=await ev('leftEdge');
  await step(36);
  assert.ok(await ev('leftEdge')>before);
  await step(22);
  await key('ArrowRight',false);
  assert.ok(await ev('document.querySelector(".lives strong").textContent==="2" && Math.abs(ps[1].x-ps[0].x)<450'));
  console.log('Co-op tracking, separation, pointer controls, P2 travel and P1 return passed');
} finally {
  await stop();
}
