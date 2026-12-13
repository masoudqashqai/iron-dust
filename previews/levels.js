import {loadArt,drawHero} from '../js/engine/art.js';
import {volley} from '../js/engine/projectiles.js';
import {weaponFor} from '../js/data/weapons.js';
import {Fighter} from '../js/entities/fighter.js';
import {Range,arena} from '../js/entities/sandbox.js';
import {hangar,paintCombat,paintTarget} from '../js/scenes/range-art.js';

const $=id=>document.getElementById(id);
const art=await loadArt(), environment=hangar(), {heroes,effects}=art.manifest;
const step=1/60;
let lanes,selection,reverse=false,paused=false,frame=0,carry=0;

// Both lanes use real firing intervals, muzzle positions, volleys and swept
// contacts. The only preview fixtures are the stationary target and start mark.
function lane(level) {
  const {id,slot}=selection, hero=heroes[id], gun=weaponFor(hero,slot,level);
  const gap=slot==='S' ? (id==='id-01'?320:239) : 798;
  const dir=reverse?-1:1, x=576-dir*gap/2, home=576+dir*gap/2;
  const fighter=new Fighter(id,0,Math.round(x),arena), range=new Range();
  fighter.direction=reverse?'left':'right';
  fighter.equip(slot,level);
  range.targets=[{...range.targets.at(-1),x:home,home}];
  const ctx=$('l'+level).getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.setTransform(1,0,0,1,0,-361);
  const input={down:(_,action)=>action==='fire' && frame<60};
  return ()=>{
    range.update(step);
    const fire=fighter.update(step,input,hero);
    const {action=fighter.state,frame:cel,flash,footShift}=fighter.sample(hero,effects.muzzle);
    ctx.drawImage(environment,Number($('scene').value),361,1152,196,0,361,1152,196);
    paintTarget(ctx,range.targets[0]);
    const muzzle=drawHero(ctx,art,id,fighter.x,fighter.y,action,cel,flash,fighter.direction,footShift,0,gun);
    if(fire) range.launch(fighter,muzzle,gun);
    paintCombat(ctx,range,art);
  };
}

function advance() {
  if(frame>=156) restart();
  else {
    lanes.forEach(tick=>tick());
    frame++;
  }
}
function restart() {
  frame=carry=0;
  lanes=[lane(1),lane(2)];
  advance();
}
function pause(value) {
  paused=value;
  $('pause').textContent=paused?'▶ Play':'Ⅱ Pause';
}

// Select one actual round per tier for each still, including one pellet
// from the center of the fan. The live lanes show the complete volleys.
function detail(id,slot) {
  const canvas=document.createElement('canvas');
  canvas.width=68;
  canvas.height=36;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  for(const level of [1,2]) {
    const w=weaponFor(heroes[id],slot,level);
    const shots=volley({},{x:0,y:0,dx:1,dy:0},w,0,1);
    const s=shots[Math.floor(shots.length/2)];
    s.distance=108;
    s.age=s.distance/s.speed;
    s.x=61;
    s.y=8+(level-1)*18;
    paintCombat(ctx,{shots:[s],hits:[],discharges:[],blasts:[]},art);
  }
  return canvas;
}

for(const [id,names] of [['id-01',['Gatling','HMG','Heavy SG','Rocket']],['black-lotus',['Magnum','SMG','Sawed-off','Rail']]]) {
  const section=document.createElement('section');
  section.innerHTML='<h2>'+heroes[id].name+'</h2><div class="picks"></div>';
  $('roster').append(section);
  names.forEach((name,i)=>{
    const slot='DMSE'[i], button=document.createElement('button');
    button.dataset.weapon=weaponFor(heroes[id],slot).id;
    button.textContent=name;
    button.append(detail(id,slot));
    button.onclick=()=>{
      selection={id,slot};
      for(const b of document.querySelectorAll('.picks button')) b.setAttribute('aria-pressed',String(b===button));
      $('choice').textContent=heroes[id].name+'  /  '+weaponFor(heroes[id],slot).name;
      restart();
    };
    section.lastElementChild.append(button);
  });
}
$('scene').onchange=restart;
$('flip').onclick=()=>{
  reverse=!reverse;
  $('flip').textContent=reverse?'← Fire left':'Fire right →';
  restart();
};
$('pause').onclick=()=>pause(!paused);
$('step').onclick=()=>{ pause(true); advance(); };
$('reset').onclick=restart;
new ResizeObserver(()=>{
  const scale=$('l1').clientWidth/1152;
  $('scale').textContent=scale===1?'1× native pixels':Math.round(scale*100)+'% · 1152 px native';
}).observe($('l1'));
document.querySelector('[data-weapon="magnum"]').click();

let last=performance.now();
function animate(now) {
  if(!paused) {
    carry+=Math.min(.08,(now-last)/1000)*Number($('rate').value);
    while(carry>=step) { carry-=step; advance(); }
  }
  last=now;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
