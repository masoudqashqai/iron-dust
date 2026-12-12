import { Fighter } from '../entities/fighter.js';
import { Range, arena } from '../entities/sandbox.js';
import { drawHero } from '../engine/art.js';
import { buttonList, menuButton } from '../engine/ui.js';
import { hangar, paintTarget, paintCombat, playerColors, slideSparks } from './range-art.js';
import { keyName } from '../input/keyboard.js';

const actions = [null, 'idle', 'run', 'jump', 'fall', 'fire', 'crouch', 'crouchFire', 'slide'];
const other = id => id === 'id-01' ? 'black-lotus' : 'id-01';

function controlsPanel(app, stage, resume) {
  const players = ['Solo','Co-op P1','Co-op P2'];
  const names = { left:'Run left', right:'Run right', up:'Aim up', down:'Duck / aim down', fire:'Fire (hold)', jump:'Jump', alternate:'Alternate jump' };
  stage.insertAdjacentHTML('beforeend', `<div class="overlay range-help" role="dialog" aria-modal="true" aria-label="Controls">
    <h2 class="section-title">Sandbox controls</h2>
    <table class="mapping"><thead><tr><th>Action</th>${players.map(p=>`<th>${p}</th>`).join('')}</tr></thead>
    <tbody>${Object.entries(names).map(([action,name]) => `<tr><td>${name}</td>${players.map((p,i) =>
      `<td><button class="binding" data-player="${i}" data-action="${action}" aria-label="${p} ${name}"></button></td>`).join('')}</tr>`).join('')}</tbody></table>
    <p>Hold Duck and press Jump on the ground to slide. Press F8 to inspect keys.</p>
    <p role="status"></p>
    <div><button class="control defaults">Defaults</button> <button class="control laptop">Laptop · No numpad</button>
      <button class="control resume">Resume</button></div></div>`);
  const overlay = stage.querySelector('.range-help'), keys = overlay.querySelectorAll('.binding');
  const status = overlay.querySelector('[role=status]');
  let pending = null;
  const refresh = (message = 'Select a binding to change it.') => {
    status.textContent = message;
    for (const key of keys) {
      const { player, action } = key.dataset;
      key.setAttribute('aria-pressed',String(key===pending));
      key.textContent = key===pending ? '…' : keyName(app.input.profiles[player][action]);
    }
  };
  for (const key of keys) key.onclick = () => {
    pending = key;
    refresh('Press a new key or Esc to cancel.');
  };
  const preset = laptop => {
    pending = null;
    app.input.preset(laptop);
    refresh(laptop ? 'Laptop layout selected. Co-op P2 uses K and L.' : 'Default bindings restored.');
  };
  overlay.querySelector('.defaults').onclick = () => preset(false);
  overlay.querySelector('.laptop').onclick = () => preset(true);
  overlay.querySelector('.resume').onclick = resume;
  refresh();
  keys[0].focus();
  app.hints([[['Tab'],'Select'],[['Enter'],'Rebind'],[['Esc'],'Cancel / resume']]);
  return {
    get capturing() { return !!pending; },
    key(e) {
      if (!pending) return false;
      if (!e.repeat) {
        const { player, action } = pending.dataset;
        const error = e.code==='Escape' ? null : app.input.bind(Number(player),action,e.code);
        if (!error) pending = null;
        refresh(error || undefined);
      }
      return true;
    },
  };
}

export function room(app, picks) {
  const { screen, art } = app;
  app.input.setPlayers(picks.length);
  const { manifest } = art;
  const effects = manifest.effects.muzzle;
  screen.innerHTML = `<section class="scene room">
    <canvas id="room-canvas" width="${arena.width}" height="${arena.height}" aria-label="Combat Sandbox"></canvas>
    <header class="room-head"><h1 class="section-title">Combat Sandbox</h1>
      <div><button class="control keys-help">Controls</button><button class="control pause">Ⅱ  Pause</button></div></header>
    <div class="key-check" hidden></div><div class="range-stats"></div>
    <div class="room-tools"><button class="control compare"></button><button class="control cycle"></button>
      <button class="control guides">Guides</button><button class="control reset">Reset</button></div></section>`;
  const stage = screen.querySelector('.room'), canvas = screen.querySelector('canvas'), ctx = canvas.getContext('2d');
  const environment = hangar();
  const compareButton = screen.querySelector('.compare'), cycleButton = screen.querySelector('.cycle');
  const guidesButton = screen.querySelector('.guides'), stats = screen.querySelector('.range-stats');
  let compared = picks.length === 2, action = 0, actors = [], range, pauseList = null;
  const diagnostic = stage.querySelector('.key-check');
  const labels = () => {
    compareButton.textContent = picks.length === 2 ? 'Line up' : 'Compare both';
    if (picks.length === 1) compareButton.setAttribute('aria-pressed',String(compared));
    const label = actions[action] === 'crouchFire' ? 'crouch fire' : actions[action] || 'Live';
    cycleButton.textContent = `Animation · ${label} ›`;
    guidesButton.setAttribute('aria-pressed',String(app.prefs.guides));
  };
  const arrange = () => {
    const roster = compared && picks.length === 1 ? [...picks, other(picks[0])] : picks;
    actors = roster.map((id,i) => new Fighter(id,i < picks.length ? i : null,roster.length === 1 ? 451 : [448,581][i],arena.floor));
    actors.forEach(actor => actor.setPreview(actions[action]));
    range = new Range();
    stats.replaceChildren();
    for (const actor of actors) {
      if (actor.player === null) continue;
      const panel = document.createElement('div'), id = actor.id;
      panel.style.setProperty('--player',playerColors[actor.player]);
      panel.innerHTML = `<canvas width="36" height="36"></canvas><div>
        <strong>P${actor.player+1} <span>${manifest.heroes[id].name}</span></strong>
        <div><b>0</b> Hits &nbsp; <b>0</b> DMG &nbsp; <b>0</b> KOs</div></div>`;
      const face=manifest.heroes[id].facings.right, portrait=panel.querySelector('canvas').getContext('2d');
      const crop=id==='id-01'?[39,9,34,34]:[32,25,32,32];
      portrait.imageSmoothingEnabled=false;
      portrait.drawImage(art.images.get(face.body),...crop,0,0,36,36);
      stats.append(panel);
    }
    labels();
  };
  const compare = () => { if (picks.length === 1) compared = !compared; arrange(); };
  const cycle = (step = 1) => {
    action = (action + step + actions.length) % actions.length;
    actors.forEach(actor => actor.setPreview(actions[action])); range.shots = []; range.hits = []; labels();
  };
  const guides = () => { app.prefs.guides = !app.prefs.guides; app.save(); labels(); };
  const reset = () => { action = 0; arrange(); };
  // Return Space to the jump binding after a control has been clicked.
  stage.addEventListener('click', () => {
    if (!pauseList && stage.contains(document.activeElement)) document.activeElement.blur();
  });
  compareButton.onclick = compare; cycleButton.onclick = () => cycle(); guidesButton.onclick = guides;
  screen.querySelector('.reset').onclick = reset;
  const roomHints = () => {
    const [solo] = app.input.maps;
    const hints = app.input.maps.flatMap((map,i) => [
      [[map.up,map.left,map.down,map.right].map(keyName),picks.length===1 ? 'Move / aim' : 'P'+(i+1)],
      [[map.fire,map.jump].map(keyName),'Fire / jump'],
    ]);
    if (picks.length===1) hints.push([[solo.down,solo.jump].map(keyName),'Slide'],[['Esc'],'Pause']);
    app.hints(hints);
  };
  const resume = () => {
    screen.querySelector('.overlay')?.remove(); pauseList = null; app.input.clear(); roomHints();
    stage.querySelectorAll('.room-tools,.room-head').forEach(el => { el.inert = false; });
  };
  const pause = (controls = false) => {
    if (pauseList) return;
    app.input.clear();
    actors.forEach(actor => { actor.firePressed = false; actor.jumpBuffer = 0; });
    stage.querySelectorAll('.room-tools,.room-head').forEach(el => { el.inert = true; });
    if (controls) {
      pauseList = controlsPanel(app,stage,resume);
      return;
    }
    stage.insertAdjacentHTML('beforeend', `<div class="overlay" role="dialog" aria-modal="true" aria-label="Paused"><h2 class="section-title">Paused</h2><div class="pause-list">${['Resume','Character select','Main menu'].map(s=>menuButton(s)).join('')}</div></div>`);
    const overlay = stage.querySelector('.overlay');
    pauseList = buttonList(overlay,'.menu-item', i => {
      if (i === 0) resume();
      else if (i === 1) app.go('select',picks.length);
      else app.go('menu');
    });
    overlay.querySelector('button').focus({preventScroll:true});
    app.hints([[['↑','↓'],'Select'],[['Enter'],'Confirm'],[['Esc'],'Resume']]);
  };
  screen.querySelector('.pause').onclick = () => pause();
  screen.querySelector('.keys-help').onclick = () => pause(true);
  arrange(); roomHints();
  return {
    blur:() => pause(),
    get capturing() { return pauseList?.capturing; },
    key(e) {
      if (e.code === 'F8') { if (!e.repeat) diagnostic.hidden = !diagnostic.hidden; return true; }
      if (pauseList?.capturing) return pauseList.key(e);
      if (e.code === 'Escape') { if (!e.repeat) { if (pauseList) resume(); else pause(); } return true; }
      if (pauseList) return pauseList.key(e);
      const commands = { KeyC:compare, KeyG:guides, BracketRight:() => cycle(1), BracketLeft:() => cycle(-1), KeyR:reset };
      if (commands[e.code]) { if (!e.repeat) commands[e.code](); return true; }
      for (const actor of actors) {
        if (actor.player === null) continue;
        const map = app.input.maps[actor.player];
        if (e.code === map.jump || e.code === map.alternate) {
          if (!e.repeat && !actor.preview) {
            const duck = app.input.down(actor.player,'down');
            const status = !actor.grounded ? 'air' : duck && actor.slideCooldown ? 'cooldown' : 'ground';
            actor.lastJump = 'P'+(actor.player+1)+(duck ? ' slide · ' : ' jump · ')+status;
            actor.jump(duck);
          }
          return true;
        }
        if (e.code === map.fire && !e.repeat && !actor.preview) actor.firePressed = true;
        if (['fire','up','down','left','right'].some(k => map[k] === e.code)) return true;
      }
      return false;
    },
    update(dt) {
      if (!diagnostic.hidden) {
        const held = [...app.input.physical].join(' + ') || '—';
        const jumps = actors.map(a=>a.lastJump).filter(Boolean).join('   ');
        const readout = `Held  ${held}\nLast  ${app.input.lastPress || '—'}   ${jumps}`;
        if (diagnostic.textContent !== readout) diagnostic.textContent = readout;
      }
      if (pauseList) return;
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(environment,0,0);
      if (!action) range.update(dt);
      for (const target of range.targets) paintTarget(ctx,target);
      for (const actor of actors) {
        const hero = manifest.heroes[actor.id];
        const fired = actor.update(dt,app.input,hero);
        const { frame, flash, footShift } = actor.sample(hero,effects);
        const x = Math.round(actor.x), y = Math.round(actor.y);
        if (actor.grounded) {
          ctx.fillStyle='#0c101a7d'; ctx.fillRect(x-19,y-1,39,2);
        }
        const muzzle = drawHero(ctx,art,actor.id,x,y,actor.state,frame,flash,actor.direction,footShift,actor.aim);
        if (actor.id === 'id-01' && actor.state === 'slide') slideSparks(ctx,x,y,actor);
        if (fired) range.launch(actor,muzzle,hero.weapon);
        const box = actor.hitbox(hero);
        if (app.prefs.guides) {
          ctx.strokeStyle='#78cbd0'; ctx.lineWidth=1;
          ctx.strokeRect(Math.round(box.x)+.5,Math.round(box.y)+.5,box.width,box.height);
          ctx.fillStyle='#f7b467';ctx.fillRect(x-3,y,7,1);ctx.fillRect(x,y-3,1,7);
        }
        if (actor.player !== null) {
          const labelY = Math.max(75,Math.round(box.y)-27);
          const labelX = actor.aim === -2 || labelY === 75 ? x + (actor.direction === 'right' ? -32 : 32) : x;
          ctx.fillStyle='#111924';ctx.fillRect(labelX-12,labelY-14,24,16);
          ctx.font='bold 12px Consolas, monospace';ctx.textAlign='center';
          ctx.fillStyle=playerColors[actor.player];ctx.fillText('P'+(actor.player+1),labelX,labelY-2);
          ctx.fillRect(labelX-3,labelY+2,6,2);ctx.fillRect(labelX-1,labelY+4,2,2);
          const panel=stats.children[actor.player];
          if (panel.dataset.hits !== String(actor.hits)) {
            panel.dataset.hits=actor.hits;
            const counters = panel.querySelectorAll('b');
            counters[0].textContent=actor.hits; counters[1].textContent=actor.damage; counters[2].textContent=actor.kills;
          }
        }
      }
      paintCombat(ctx,range);
    },
  };
}
