import { Fighter } from '../entities/fighter.js';
import { Range, arena, viewport, rangeSpawn } from '../entities/sandbox.js';
import { HorizontalCamera } from '../engine/camera.js';
import { CombatAudio } from '../engine/combat-audio.js';
import { ScoreRun } from '../engine/scoring.js';
import { drawHero } from '../engine/art.js';
import { buttonList, menuButton } from '../engine/ui.js';
import { hangar, paintTarget, paintCombat, playerColors, slideSparks } from './range-art.js';
import { keyName } from '../input/keyboard.js';
import { createArmory } from './armory.js';
import { Training } from '../entities/training.js';
import { paintTraining } from './training-art.js';
import { survival, Vitals } from '../engine/survival.js';
import { testPanel, gameOver } from './survival-controls.js';
import { drawDefeat, defeatTime, poseDuration } from '../engine/defeat.js';
import { flinch } from '../engine/hurt.js';
import { liveEffects, collapseEffects, reward } from './survival-fx.js';
import { scoreDisplay } from './score.js';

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
    <p>Duck + Jump slides on ground or drops through a deck. Duck + Fire aims below a deck. F8 shows keys.</p>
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
    app.audio?.ui('select');
    pending = key;
    refresh('Press a new key or Esc to cancel.');
  };
  const preset = laptop => {
    app.audio?.ui('confirm');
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
        app.audio?.ui(e.code==='Escape' ? 'back' : error ? 'notice' : 'confirm');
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
    <canvas id="room-canvas" width="${viewport.width}" height="${viewport.height}" aria-label="Combat Sandbox"></canvas>
    <header class="room-head"><h1 class="section-title">Combat Sandbox</h1>
      <div><button class="control keys-help">Controls</button><button class="control pause">Ⅱ  Pause</button></div></header>
    <div class="key-check" hidden></div><div class="range-stats"></div>
    <aside class="survival-dev" aria-label="Survival tests" hidden></aside>
    <div class="room-tools"><button class="control survival-toggle">Survival</button>
      <button class="control compare"></button><button class="control cycle"></button>
      <button class="control guides">Guides</button><button class="control reset">Reset</button></div></section>`;
  const stage = screen.querySelector('.room'), canvas = screen.querySelector('canvas'), ctx = canvas.getContext('2d');
  const environment = hangar();
  const camera = new HorizontalCamera(arena,viewport);
  const feedback = app.audio && new CombatAudio(app.audio,camera);
  const compareButton = screen.querySelector('.compare'), cycleButton = screen.querySelector('.cycle');
  const guidesButton = screen.querySelector('.guides');
  let compared = picks.length === 2, action = 0, actors = [], range, armory, pauseList = null;
  let players,training,dev,score,display,over=false;
  const tools=stage.querySelectorAll('.room-tools,.room-head,.survival-dev');
  const diagnostic = stage.querySelector('.key-check');
  const labels = () => {
    compareButton.textContent = picks.length === 2 ? 'Line up' : 'Compare both';
    if (picks.length === 1) compareButton.setAttribute('aria-pressed',String(compared));
    const label = actions[action] === 'crouchFire' ? 'crouch fire' : actions[action] || 'Live';
    cycleButton.textContent = `Animation · ${label} ›`;
    stage.querySelector('.survival-toggle').disabled=!!action;
    guidesButton.setAttribute('aria-pressed',String(app.prefs.guides));
  };
  const arrange = (lineup = []) => {
    camera.reset();
    const roster = compared && picks.length === 1 ? [...picks, other(picks[0])] : picks;
    actors = roster.map((id,i) => {
      const player = i < picks.length ? i : null;
      const x = roster.length === 1 ? 451 : [448,581][i];
      // Comparing poses or lining up must not restart a life or revive a partner.
      const actor = lineup[i] ?? new Fighter(id,player,x,arena,new Vitals(id,player,picks.length===2));
      if (actor.vitals.active) {
        actor.x = x;
        actor.setPreview(actions[action]);
      }
      return actor;
    });
    players = actors.filter(a=>a.player!==null);
    if (!lineup.length) score = new ScoreRun(players,{practice:true});
    feedback?.bind(players);
    range = new Range(score,feedback);
    training = new Training();
    for (const actor of players) {
      const partner = players[1-actor.player];
      if (partner) actor.limitTravel = dx => partner.vitals.active
        ? camera.limitTravel(actor.x,dx,partner.x) : dx;
      actor.findSpawn = () => rangeSpawn(actor,manifest.heroes[actor.id],camera,training,partner);
    }
    armory = createArmory(stage,art,actors,arena,feedback);
    display = scoreDisplay(stage,score,camera);
    dev = testPanel(stage,players,training,range,armory.field,app.audio);
    labels();
  };
  const compare = () => {
    score.developerUsed=true;
    if (picks.length === 1) compared = !compared;
    arrange(players);
  };
  const cycle = (step = 1) => {
    if(players.some(a=>!a.vitals.active))return;
    feedback?.silence();
    feedback?.motion.clear();
    score.developerUsed=true;
    dev.close();
    training.reset();
    action = (action + step + actions.length) % actions.length;
    actors.forEach(actor => actor.setPreview(actions[action]));
    range.shots = []; range.hits = []; range.blasts = []; range.discharges = [];
    labels();
  };
  const guides = () => { score.developerUsed=true; app.prefs.guides = !app.prefs.guides; app.save(); labels(); };
  const reset = () => { action = 0; arrange(); };
  // Return Space to the jump binding after a control has been clicked.
  stage.addEventListener('click', e => {
    if (e.target.closest('.test-kit button')) score.developerUsed=true;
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
    if (picks.length===1) hints.push([[solo.down,solo.jump].map(keyName),'Slide / drop'],[['Esc'],'Pause']);
    app.hints(hints);
  };
  const resume = () => {
    app.audio?.ui('resume');
    screen.querySelector('.overlay')?.remove(); pauseList = null; app.input.clear(); roomHints();
    tools.forEach(el => { el.inert = false; });
  };
  const pause = (controls = false) => {
    if (pauseList) return;
    feedback?.silence();
    app.audio?.ui('pause');
    app.input.clear();
    actors.forEach(actor => actor.clearInput());
    tools.forEach(el => { el.inert = true; });
    if (controls) {
      pauseList = controlsPanel(app,stage,resume);
      return;
    }
    stage.insertAdjacentHTML('beforeend', `<div class="overlay" role="dialog" aria-modal="true" aria-label="Paused"><h2 class="section-title">Paused</h2><div class="pause-list">${['Resume','Character select','Main menu'].map(s=>menuButton(s)).join('')}</div></div>`);
    const overlay = stage.querySelector('.overlay');
    pauseList = buttonList(overlay,'.menu-item', i => {
      if (i!==0) app.audio?.ui('back');
      if (i === 0) resume();
      else if (i === 1) app.go('select',picks.length);
      else app.go('menu');
    },0,()=>app.audio?.ui('nav'));
    overlay.querySelector('button').focus({preventScroll:true});
    app.hints([[['↑','↓'],'Select'],[['Enter'],'Confirm'],[['Esc'],'Resume']]);
  };
  const finish = () => {
    over=true;
    app.input.clear();
    dev.close();
    tools.forEach(el=>{el.inert=true});
    feedback?.silence();
    app.audio?.play('game-over');
    pauseList=gameOver(stage,players,score,()=>app.go('room',picks),()=>app.go('menu'),app.audio);
    app.hints([[['↑','↓'],'Select'],[['Enter'],'Confirm']]);
  };
  screen.querySelector('.pause').onclick = () => pause();
  screen.querySelector('.keys-help').onclick = () => pause(true);
  arrange(); roomHints();
  return {
    dispose:()=>feedback?.dispose(),
    blur:() => pause(),
    get capturing() { return pauseList?.capturing; },
    key(e) {
      if (e.code === 'F8') { if (!e.repeat) diagnostic.hidden = !diagnostic.hidden; return true; }
      if (over) return pauseList.key(e);
      if (pauseList?.capturing) return pauseList.key(e);
      if (e.code === 'Escape') { if (!e.repeat) { if (pauseList) resume(); else pause(); } return true; }
      if (pauseList) return pauseList.key(e);
      const commands = { KeyC:compare, KeyG:guides, BracketRight:() => cycle(1), BracketLeft:() => cycle(-1), KeyR:reset };
      if (commands[e.code]) { if (!e.repeat) commands[e.code](); return true; }
      for (const actor of actors) {
        if (actor.player === null || !actor.vitals.active) continue;
        const map = app.input.maps[actor.player];
        if (e.code === map.jump || e.code === map.alternate) {
          if (!e.repeat && !actor.preview) {
            actor.jumpPressed = app.input.down(actor.player,'down');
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
      if (!action) range.update(dt);
      armory.update(dt,!action);
      const launches=actors.map(actor=>actor.update(dt,app.input,manifest.heroes[actor.id]));
      if (!action) training.update(dt,actors,manifest.heroes);
      camera.follow(dt,players.filter(a=>a.vitals.active));
      if (!action) for (const actor of players) {
        feedback?.movement(actor,manifest.heroes[actor.id],app.input.down(actor.player,'fire'));
      }

      // One native-pixel transform for the entire world. drawHero still
      // returns a world-space muzzle, independent of the canvas transform.
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.translate(-camera.x,0);
      ctx.drawImage(environment,0,0);
      for (const target of range.targets) paintTarget(ctx,target);
      if (!action) {
        armory.drawPickups(ctx);
        paintTraining(ctx,training);
      }
      for (const [index,actor] of actors.entries()) {
        const hero = manifest.heroes[actor.id];
        const v=actor.vitals;
        if(v.phase==='eliminated')continue;
        const x = Math.round(actor.x), y = Math.round(actor.y);
        if (actor.grounded) {
          ctx.fillStyle='#0c101a7d'; ctx.fillRect(x-19,y-1,39,2);
        }
        const weapon = actor.getWeapon(hero);
        if(!v.active) {
          const age=(v.phase==='waiting'?1:v.elapsed/survival.deathDuration)*poseDuration;
          const pose=defeatTime(actor,age);
          if (pose<.18) {
            const {frame,footShift,action:cel=actor.state}=actor.sample(hero,effects);
            drawHero(ctx,art,actor.id,x,y,cel,frame,-1,actor.direction,footShift,actor.aim,weapon,
              flinch(actor.id,age<.09 ? .3 : .59,actor.direction));
          } else drawDefeat(ctx,art,actor.id,x,y,actor.direction,weapon,pose);
          collapseEffects(ctx,actor,pose,age);
          continue;
        }
        const { frame, flash, footShift, action:cel = actor.state, drawAim = actor.aim } = actor.sample(hero,effects);
        const reboot=v.reboot && !action && actor.state==='idle';
        const reaction=v.hurt && !action ? flinch(actor.id,1-v.hurt/survival.hurtDuration,actor.direction)
          : reboot ? flinch(actor.id,1-.6*v.reboot/survival.rebootDuration,actor.direction) : null;
        if (v.immunity && !action)ctx.globalAlpha=.91+.06*Math.cos(v.immunity*10);
        const muzzle = drawHero(ctx,art,actor.id,x,y,cel,frame,flash,actor.direction,footShift,drawAim,weapon,reaction);
        ctx.globalAlpha=1;
        if (actor.id === 'id-01' && actor.state === 'slide') slideSparks(ctx,x,y,actor);
        if (launches[index]) range.launch(actor,muzzle,weapon);
        const box = actor.hitbox(hero);
        if (!action) liveEffects(ctx,actor,box,range.time);
        if (app.prefs.guides) {
          ctx.strokeStyle='#78cbd0'; ctx.lineWidth=1;
          ctx.strokeRect(Math.round(box.x)+.5,Math.round(box.y)+.5,box.width,box.height);
          ctx.fillStyle='#f7b467';ctx.fillRect(x-3,y,7,1);ctx.fillRect(x,y-3,1,7);
        }
        if (actor.player !== null && (!v.crown || action)) {
          const labelY = Math.max(75,Math.round(box.y)-27);
          const labelX = actor.aim === -2 || labelY === 75 ? x + (actor.direction === 'right' ? -32 : 32) : x;
          ctx.fillStyle='#111924';ctx.fillRect(labelX-12,labelY-14,24,16);
          ctx.font='bold 12px Consolas, monospace';ctx.textAlign='center';
          ctx.fillStyle=playerColors[actor.player];ctx.fillText('P'+(actor.player+1),labelX,labelY-2);
          ctx.fillRect(labelX-3,labelY+2,6,2);ctx.fillRect(labelX-1,labelY+4,2,2);
        }
      }
      paintCombat(ctx,range,art);
      display.draw(ctx,dt,!action);
      if (!action) for (const actor of players) {
        if (actor.vitals.crown) reward(ctx,art,actor,players[1-actor.player],camera,score.multiplier(actor.player));
      }
      armory.draw(ctx);
      ctx.restore();
      display.refresh();
      dev.refresh();
      if(players.every(a=>a.vitals.phase==='eliminated'))finish();
    },
  };
}
