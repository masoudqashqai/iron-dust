import { PickupField } from '../entities/pickups.js';
import { categories, weaponFor } from '../data/weapons.js';
import { playerColors } from './range-art.js';

const colors = { D:'#d3e2ef', M:'#62c8ff', S:'#5ce7a4', E:'#ff787d' };

function drawToken(ctx, sheet, item, time) {
  const { x, category, wait } = item;
  const color = colors[category], floor = Math.round(item.y);
  const col = categories.indexOf(category), phase = time + col*.29;
  ctx.fillStyle = '#0a101d';
  ctx.fillRect(x-13,floor-3,26,3);
  ctx.fillStyle = color;
  if (wait > 0) {
    ctx.fillRect(x-11,floor-2,Math.round(22*(1-wait/item.respawn)),2);
    return;
  }
  const wave = Math.sin(phase*4), y = floor-33 + Math.round(1.5*wave);
  ctx.fillRect(x-10,floor-2,20,2);
  ctx.save();
  ctx.globalAlpha = .1 + .045*wave;
  ctx.fillRect(x-20,y+6,40,16);
  ctx.fillRect(x-15,y-2,30,32);
  ctx.restore();
  const frame = Math.floor((phase%2)*18);
  ctx.drawImage(sheet,col*36,(frame<=8 ? frame : 0)*28,36,28,x-18,y,36,28);
}

// The two lit end caps burst outward behind the fighter.
function collectFlash(ctx, { type, x, y, age, category }) {
  if (age >= .4) return;
  const count = type === 'upgraded' ? 16 : 9, color = colors[category];
  ctx.save();
  ctx.translate(x,y-15);
  for (let i=0;i<count;i++) {
    const angle = Math.PI*(i+.5)/count;
    const radius = 10+age*(i%3===0 ? 136 : 90);
    const u = Math.round(Math.cos(angle)*radius) + (i<count/2 ? 10 : -10);
    const v = Math.round(-Math.sin(angle)*radius + 90*age*age);
    ctx.fillStyle = i%2 ? '#fffbdc' : color;
    ctx.fillRect(u,v,age<.2 ? 3 : 2,age<.2 ? 3 : 1);
  }
  if (age < .15) for (const dir of [-1,1]) {
    const r = Math.round(14*(1-age/.15)), u = dir*Math.round(15+age*73);
    ctx.fillStyle = color;
    ctx.fillRect(u-r,-2,r*2,4);
    ctx.fillRect(u-2,-r,4,r*2);
    ctx.fillStyle = '#fffce1';
    ctx.fillRect(u-r,-1,r*2,2);
    ctx.fillRect(u-1,-r,2,r*2);
    ctx.fillRect(u-3,-3,6,6);
  }
  ctx.restore();
}

function confirmation(ctx, { type, x, y, age, category, actor, name, level }) {
  const upgrade = type === 'upgraded', color = colors[category];
  ctx.save();
  // Keep the text separate from the character, deck edge and player tag.
  ctx.translate(x,y-163-Math.round(Math.min(.22,age)*45)-actor.player*34);
  ctx.globalAlpha = Math.min(1,(1.25-age)*6);
  ctx.font = 'italic 800 16px "Barlow Arcade", sans-serif';
  ctx.textAlign = 'center';
  const text = name.toUpperCase();
  const half = Math.ceil(ctx.measureText(text).width/2);
  ctx.fillStyle = '#10141f';
  ctx.fillRect(-half-36,-15,half*2+(upgrade ? 106 : 86),21);
  ctx.fillStyle = playerColors[actor.player];
  ctx.fillText('P'+(actor.player+1),-half-20,1);
  ctx.fillStyle = '#fff6db';
  ctx.fillText(text,0,1);
  ctx.fillStyle = upgrade ? '#ffc35d' : color;
  ctx.fillRect(half+7,-14,42,19);
  ctx.fillStyle = '#10141f';
  ctx.fillText(type==='max' ? 'MAX' : 'LV '+level,half+28,1);
  if (upgrade) {
    const rise = Math.round(2*Math.sin(age*12));
    for (let i=-6;i<=6;i++) {
      const top = -9-rise+Math.floor(Math.abs(i)/2);
      ctx.fillStyle = '#fff8c0';
      ctx.fillRect(half+59+i,top,1,3);
      ctx.fillStyle = '#ffbc55';
      ctx.fillRect(half+59+i,top+5,1,3);
    }
  }
  ctx.restore();
}

function playerPanel(parent, controls, art, actor, index) {
  const tag = actor.player === null ? 'REF' : 'P'+(index+1);
  const hero = art.manifest.heroes[actor.id];
  const panel = document.createElement('div'), kit = document.createElement('div');
  panel.style.setProperty('--player',playerColors[index]);
  kit.style.setProperty('--player',playerColors[index]);
  panel.innerHTML = `<canvas width="36" height="36"></canvas><div class="readout">
    <div><strong>${tag} <span>${actor.id==='id-01' ? 'ID' : 'BL'}</span></strong>
      <div><b>0</b> Hits &nbsp; <b>0</b> DMG &nbsp; <b>0</b> KOs</div></div>
    <div class="equipped"><canvas width="52" height="21"></canvas>
      <em></em><span></span><strong></strong></div></div>`;
  const portrait = panel.querySelector('canvas').getContext('2d');
  const crop = actor.id==='id-01' ? [39,9,34,34] : [32,25,32,32];
  portrait.imageSmoothingEnabled=false;
  portrait.drawImage(art.images.get(hero.facings.right.body),...crop,0,0,36,36);
  const counters = panel.querySelectorAll('b'), row = panel.querySelector('.equipped');
  const icon = row.querySelector('canvas').getContext('2d');
  icon.imageSmoothingEnabled = false;
  parent.append(panel);

  kit.setAttribute('role','group');
  kit.setAttribute('aria-label',tag+' test loadout');
  kit.innerHTML = '<strong>'+tag+'</strong>';
  for (const option of [...categories,1,2]) {
    const button = document.createElement('button');
    const isLevel = typeof option==='number';
    button.dataset.player = index;
    button.dataset[isLevel?'level':'category'] = option;
    button.style.setProperty('--ink',isLevel ? (option === 1 ? '#c1c8cc' : '#ffbc71') : colors[option]);
    button.textContent = isLevel ? 'L'+option : option;
    button.title = tag+' · '+(isLevel ? 'Level '+option : (option==='E' ? 'Experimental · ' : '')+weaponFor(hero,option).name);
    button.setAttribute('aria-label',button.title);
    button.onclick = () => actor.equip(isLevel ? actor.category : option, isLevel ? option : actor.level);
    kit.append(button);
  }
  controls.append(kit);
  return () => {
    if (panel.dataset.hits !== String(actor.hits)) {
      panel.dataset.hits=actor.hits;
      counters[0].textContent=actor.hits;
      counters[1].textContent=actor.damage;
      counters[2].textContent=actor.kills;
    }
    const { category, level } = actor;
    if (panel.dataset.weapon === category+level) return;
    panel.dataset.weapon = category+level;
    const weapon = actor.getWeapon(hero);
    row.style.setProperty('--ink',colors[category]);
    row.querySelector('em').textContent=category==='E' ? 'E · Experimental' : category;
    row.querySelector('span').textContent=weapon.name;
    row.querySelector('strong').textContent='LV '+level;
    row.classList.toggle('upgraded',level === 2);
    const [w,h] = weapon.size;
    const scale = Math.min(52/w,21/h), iw=Math.round(w*scale), ih=Math.round(h*scale);
    icon.clearRect(0,0,52,21);
    for (const path of [weapon.path,weapon.trim]) {
      if (path) icon.drawImage(art.images.get(path),Math.floor((52-iw)/2),Math.floor((21-ih)/2),iw,ih);
    }
    for (const button of kit.querySelectorAll('button')) {
      const active = button.dataset.category===category || Number(button.dataset.level)===level;
      button.setAttribute('aria-pressed',String(active));
    }
  };
}

// These repeatable supply points and the developer controls belong only to the range.
export function createArmory(stage,art,actors,arena) {
  const field = new PickupField(arena);
  for (const [category,x,y] of [['D',170,arena.floor],['M',270,arena.floor],
    ['S',260,arena.platforms[0].y],['E',365,arena.platforms[0].y]]) {
    field.spawn(category,x,y,{ respawn:2 });
  }
  const stats = stage.querySelector('.range-stats');
  stats.replaceChildren();
  stage.querySelector('.test-kit')?.remove();
  stage.querySelector('.room-head h1').insertAdjacentHTML('afterend',
    '<div class="test-kit"><span title="Developer weapon selector">DEV</span></div>');
  const controls = stage.querySelector('.test-kit');
  const panels = actors.map((a,i) => playerPanel(stats,controls,art,a,i));
  const sheet = art.images.get('assets/pickups/tokens.png');
  const notices = new Map();
  let time = 0;
  return {
    update(ctx,dt,live) {
      if (!live) { notices.clear(); return; }
      time += dt;
      for (const [actor,event] of notices) {
        event.age += dt;
        if (event.age>=1.25 || actor.category!==event.category || actor.level!==event.level) {
          notices.delete(actor);
        }
      }
      for (const event of field.update(dt,actors,art.manifest.heroes)) {
        const { actor } = event;
        const weapon = actor.getWeapon(art.manifest.heroes[actor.id]);
        notices.set(actor,{ ...event, age:0, name:weapon.name });
      }
      for (const item of field.items) drawToken(ctx,sheet,item,time);
      for (const notice of notices.values()) collectFlash(ctx,notice);
    },
    draw(ctx) {
      for (const refresh of panels) refresh();
      for (const notice of notices.values()) confirmation(ctx,notice);
    },
  };
}
