import assert from 'node:assert/strict';
import {boot,ev,stop,room,keys,tap,frame,capture} from './browser.mjs';

function observe() {
  const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage, text=proto.fillText;
  const $=s=>document.querySelector(s);
  window.hud=()=>[...document.querySelectorAll('.practice-score')].map(el=>[
    Number(el.querySelector('strong').textContent),el.querySelector('em').textContent,
  ]);
  window.position=()=>[...document.querySelectorAll('.practice-score,.team-score')].map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect();
    return [x,y,width,height];
  });
  window.click=s=>$(s).click();
  window.points=[];
  proto.drawImage=function(image,...rest) {
    if(this.canvas.id==='room-canvas' && image.width===2304) window.scrollXWorld=-this.getTransform().e;
    return draw.call(this,image,...rest);
  };
  proto.fillText=function(value,...rest) {
    if(this.canvas.id==='room-canvas' && /^\+\d+$/.test(value)) {
      const {e,f}=this.getTransform();
      points.push({value,x:e+scrollXWorld,y:f,left:scrollXWorld});
    }
    return text.call(this,value,...rest);
  };
}
const step=n=>frame(n,1000/30);
const dev=k=>ev('click(\'[data-test="'+k+'"]\')');
const toggle=()=>ev("click('.survival-toggle')");

await boot();
try {
  await ev('('+observe+')()');
  await room(false,true);
  const solo=await ev('position()');
  await keys(['ArrowRight','KeyW']);
  await step(60);
  await tap('KeyE');
  await step(18);
  await keys(['ArrowRight','KeyW'],false);
  await step(5);
  assert.deepEqual(await ev('position()'),solo);
  assert.deepEqual(await ev('hud()'),[[300,'×1']]);
  assert.equal(await ev('document.querySelector(".range-stats>div").dataset.weapon'),'E1');
  const plates=await ev('points.filter(p=>p.value==="+300")');
  assert.ok(plates.length>2 && plates[0].left<plates.at(-1).left && plates[0].y>plates.at(-1).y);
  assert.ok(plates.every(p=>p.x===plates[0].x));
  assert.equal(plates[0].x,await ev('Math.round(rng.targets.find(t=>t.travel).x)'));
  console.log('BL moving takedown, anchored +300, fixed score and transfer pickup passed');

  await room(true);
  const coop=await ev('position()');
  await toggle();
  for (const id of ['tier','crusher','p2','tier','tier','tier','doomsday','deathless','finish']) await dev(id);
  await toggle();
  await step(32);
  assert.deepEqual(await ev('hud()'),[[6000,'×1.5'],[18000,'×3']]);
  assert.equal(await ev('Number(document.querySelector(".team-score strong").textContent)'),31000);
  assert.deepEqual(await ev('position()'),coop);
  if(process.argv.includes('--inspect'))await capture('practice');
  await toggle();
  await dev('death');
  await step(48);
  assert.deepEqual(await ev('hud()'),[[6000,'×1.5'],[18000,'×1']]);
  await tap('KeyC');
  await step(2);
  assert.deepEqual(await ev('hud()'),[[6000,'×1.5'],[18000,'×1']]);
  assert.equal(await ev('rng.score.result({authenticated:true}).rankedEligible'),false);
  await toggle();
  await dev('over');
  await step(36);
  assert.ok(await ev('document.querySelector(".final-score").textContent.includes("31000")'));
  await tap('Enter');
  await step(2);
  assert.deepEqual(await ev('hud()'),[[0,'×1'],[0,'×1']]);
  console.log('Co-op scores, tiers, bonuses, return, lineup, practice isolation and retry passed');
} finally {
  await stop();
}
