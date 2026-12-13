import { PickupField, recovery } from '../entities/pickups.js';
import { categories, weaponFor } from '../data/weapons.js';
import { playerColors } from './range-art.js';

const colors = { D:'#d3e2ef', M:'#62c8ff', S:'#5ce7a4', E:'#ff787d', H:'#63ffd0', '1UP':'#ffce56' };

function drawToken(ctx, art, item, time) {
  const { x, category, wait } = item;
  const color = colors[category], floor = Math.round(item.y);
  const isRecovery = recovery.includes(category);
  const sheet = art.images.get(isRecovery ? 'assets/pickups/recovery.png' : 'assets/pickups/tokens.png');
  const col = (isRecovery ? recovery : categories).indexOf(category), phase = time + col*.29;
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
  if (isRecovery && frame>4 && frame<12) {
    const r = 4-Math.abs(8-frame);
    ctx.fillStyle = '#fffde1';
    ctx.fillRect(x+12-r,y+4,2*r+1,1);
    ctx.fillRect(x+12,y+4-r,1,2*r+1);
  }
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

function recoveryFlash(ctx, { actor, category, age }) {
  if (age >= .65) return;
  ctx.save();
  ctx.globalAlpha=Math.min(1,(.65-age)*5);
  ctx.translate(Math.round(actor.x),Math.round(actor.y));
  // Pairs of repair crosses or gold chevrons rise along the silhouette.
  for (let i=0;i<6;i++) {
    const t=age-.071*Math.floor(i/2);
    if (t<0) continue;
    const x=(i%2 ? 1 : -1)*Math.round(15+14*Math.sin(t*5+i*.4));
    const y=-Math.round(9+t*(i%2 ? 140 : 120));
    ctx.fillStyle=colors[category];
    if (category==='H') {
      ctx.fillRect(x-3,y-1,7,3); ctx.fillRect(x-1,y-3,3,7);
    } else {
      for (let j=-4;j<=4;j++) ctx.fillRect(x+j,y+Math.floor(Math.abs(j)*.7),1,3);
    }
    ctx.fillStyle='#fffbea';
    ctx.fillRect(x-1,y-1,3,2);
  }
  ctx.restore();
}

function recoveryText(ctx, { x, y, age, category, actor, amount }, lift, plates) {
  ctx.save();
  const offset = Math.min(1,age*4)*12 + lift;
  const px = Math.round(Math.max(49,Math.min(actor.world.width-49,x)));
  let py = Math.max(80,Math.round(y-170-offset));
  // Stack simultaneous drops without pushing the top plate under the toolbar.
  const step = py<160 ? 25 : -25;
  while (plates.some(p=>Math.abs(p.x-px)<94 && Math.abs(p.y-py)<24)) py+=step;
  plates.push({x:px,y:py});
  ctx.translate(px,py);
  ctx.globalAlpha = Math.min(1,(1.25-age)*5);
  ctx.fillStyle='#0c1521';
  ctx.fillRect(-45,-11,90,22);
  ctx.fillStyle=colors[category];
  ctx.fillRect(-43,-9,24,18);
  ctx.fillRect(40,-9,3,18);
  ctx.font='italic 800 17px "Barlow Arcade", sans-serif';
  ctx.textAlign='center';
  ctx.fillText(category==='H' ? '+'+amount+' HP' : '1UP',10,6);
  ctx.fillStyle='#10141f';
  ctx.fillText('P'+(actor.player+1),-32,6);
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

function playerPanel(parent, controls, art, actor, index, feedback) {
  const tag = actor.player === null ? 'REF' : 'P'+(index+1);
  const hero = art.manifest.heroes[actor.id];
  const panel = document.createElement('div'), kit = document.createElement('div');
  panel.style.setProperty('--player',playerColors[index]);
  kit.style.setProperty('--player',playerColors[index]);
  const id = actor.id==='id-01' ? 'ID' : 'BL';
  panel.dataset.fighter=id;
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label',tag+' · '+hero.name);
  panel.innerHTML = `<div class="fighter-hud">
    <div class="hud-portrait"><canvas width="72" height="72"></canvas><strong>${tag} <span>${id}</span></strong></div>
    <div class="readout">
      <div class="vital-signs">
        <div class="health">HP <strong></strong></div><span class="condition"></span>
        <div class="lives" title="Total lives, including the current life">Total lives <strong></strong></div>
        <div class="streak">Streak <strong></strong></div>
      </div>
      <div class="segments" aria-hidden="true"></div>
      <div class="equipped"><canvas width="52" height="21"></canvas>
        <em></em><span></span><strong></strong></div>
    </div></div>
    <div class="range-metrics"><span>DEV</span>
      <span>Hits <b>0</b></span><span>Damage <b>0</b></span><span>Takedowns <b>0</b></span>
    </div>`;
  const portrait = panel.querySelector('canvas').getContext('2d');
  const crop = id==='ID' ? [68,12,88,88] : [76,50,68,68];
  portrait.imageSmoothingEnabled=false;
  portrait.drawImage(art.images.get(hero.selection.path),...crop,0,0,72,72);
  const hp = panel.querySelector('.health strong'), lives = panel.querySelector('.lives strong');
  const streak = panel.querySelector('.streak strong'), condition = panel.querySelector('.condition');
  const meter = panel.querySelector('.segments');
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
    button.onclick = () => {
      const {category,level}=actor;
      actor.equip(isLevel ? category : option, isLevel ? option : level);
      if (actor.category!==category || actor.level!==level) feedback?.switched(actor);
    };
    kit.append(button);
  }
  controls.append(kit);
  let health, lifeCount, streakCount, previousStatus;
  const buttons = kit.querySelectorAll('button');
  return () => {
    const v = actor.vitals;
    const status = !v.active ? (v.phase==='eliminated' ? 'Eliminated' : v.lives ? 'Respawning' : 'Down')
      : v.hp===1 ? 'Critical' : v.immunity>0 ? 'Guard' : '';
    if (previousStatus!==status) {
      previousStatus=condition.textContent=panel.dataset.status=status;
      for (const button of buttons) button.disabled=!v.active;
    }
    if (meter.childElementCount!==v.maxHP) {
      meter.innerHTML='<i></i>'.repeat(v.maxHP);
      health=undefined;
    }
    if (health!==v.hp) {
      health=v.hp;
      hp.textContent=health+'/'+v.maxHP;
      for (let i=0;i<v.maxHP;i++) meter.children[i].classList.toggle('filled',i<health);
    }
    if (lifeCount!==v.lives) lives.textContent=lifeCount=v.lives;
    if (streakCount!==v.streak) streak.textContent=streakCount=v.streak;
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
    for (const button of buttons) {
      const active = button.dataset.category===category || Number(button.dataset.level)===level;
      button.setAttribute('aria-pressed',String(active));
    }
  };
}

// These repeatable supply points and the developer controls belong only to the range.
export function createArmory(stage,art,actors,arena,feedback) {
  const field = new PickupField(arena);
  for (const [category,x,support] of arena.supplies) {
    field.spawn(category,x,support.y,{ respawn:recovery.includes(category) ? arena.recoveryTime : 2 });
  }
  const stats = stage.querySelector('.range-stats');
  stats.replaceChildren();
  stage.querySelector('.test-kit')?.remove();
  stage.querySelector('.room-head h1').insertAdjacentHTML('afterend',
    '<div class="test-kit"><span title="Developer weapon selector">DEV</span></div>');
  const controls = stage.querySelector('.test-kit');
  const panels = actors.map((a,i) => playerPanel(stats,controls,art,a,i,feedback));
  const notices = new Map();
  let time = 0;
  return {
    field,
    update(dt,live) {
      if (!live) { notices.clear(); return; }
      time += dt;
      for (const [key,event] of notices) {
        const { actor } = event;
        event.age += dt;
        if (event.age>=1.25 || !actor.vitals.active || (event.level &&
          (actor.category!==event.category || actor.level!==event.level))) notices.delete(key);
      }
      for (const event of field.update(dt,actors,art.manifest.heroes)) {
        feedback?.pickup(event);
        const { actor } = event;
        const name = event.level && actor.getWeapon(art.manifest.heroes[actor.id]).name;
        notices.set(actor.player+':'+(event.level ? 'weapon' : event.category),{ ...event, age:0, name });
      }
    },
    drawPickups(ctx) {
      for (const item of field.items) drawToken(ctx,art,item,time);
      for (const notice of notices.values()) {
        if (notice.level) collectFlash(ctx,notice);
        else recoveryFlash(ctx,notice);
      }
    },
    draw(ctx) {
      for (const refresh of panels) refresh();
      const plates=[];
      for (const notice of notices.values()) {
        if (notice.level) confirmation(ctx,notice);
        else {
          const lift = (notice.actor.vitals.crown ? 48 : 0) +
            (notices.has(notice.actor.player+':weapon') ? 36 : 0);
          recoveryText(ctx,notice,lift,plates);
        }
      }
    },
  };
}
