import { loadArt } from './engine/art.js';
import { AudioManager } from './engine/audio.js';
import { Keyboard } from './input/keyboard.js';
import { menu, title, menuReady } from './scenes/menu.js';
import { select } from './scenes/select.js';
import { room } from './scenes/room.js';

const screens = { title, menu, select, room };
const screen = document.querySelector('#screen');
const cabinet = document.querySelector('#cabinet');
const fullscreen = document.querySelector('#fullscreen');
const prefs = { integer:true, motion:!matchMedia('(prefers-reduced-motion: reduce)').matches, guides:false,
  masterVolume:80, sfxVolume:85, mute:false, music:true, musicVolume:40 };
try {
  const saved = JSON.parse(localStorage.getItem('irondust.display.v1'));
  for (const [key,value] of Object.entries(prefs)) {
    const stored=saved?.[key];
    if (typeof stored!==typeof value) continue;
    if (typeof value==='boolean' || (Number.isInteger(stored) && stored>=0 && stored<=100)) prefs[key]=stored;
  }
} catch { /* Browser storage is optional. */ }

const audio=new AudioManager(prefs);
for (const type of ['keydown','pointerdown','touchend','click']) {
  window.addEventListener(type,event=>{
    if (!scene || scene.onTitle || !event.isTrusted || event.repeat) return;
    audio.unlock();
    if(audio.menuActive && audio.music.paused)audio.music.resume();
  },{capture:true,passive:true});
}
window.addEventListener('blur',()=>audio.sleep());
window.addEventListener('focus',()=>{
  if (!document.hidden && audio.menuActive && audio.context && !scene?.onTitle) {
    audio.unlock();
    audio.music.resume();
  }
});
window.addEventListener('pagehide',()=>audio.sleep());
document.addEventListener('visibilitychange',()=>{ if (document.hidden) audio.sleep(); });

let scene;
const app = {
  screen, prefs, audio,
  save() {
    audio.applySettings();
    document.body.classList.toggle('calm',!prefs.motion);
    try { localStorage.setItem('irondust.display.v1',JSON.stringify(prefs)); } catch { /* Private session. */ }
  },
  go(name, ...args) {
    scene?.dispose?.();
    app.input.clear();
    audio.menuActive=name!=='room';
    if(name==='menu'||name==='select')audio.music.play('menu');
    scene = screens[name](app,...args);
    screen.dataset.scene = name;
    scene.resize?.();
  },
  hints(items) {
    const hints = document.querySelector('#hints');
    hints.replaceChildren(...items.map(([keys,label]) => {
      const item = document.createElement('span'), group = document.createElement('span');
      item.className='hint'; group.className='keys';
      for (const key of keys) {
        const kbd = document.createElement('kbd'); kbd.textContent=key; group.append(kbd);
      }
      item.append(group,document.createTextNode(label)); return item;
    }));
  },
};

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await cabinet.requestFullscreen();
  } catch {
    fullscreen.title = 'Fullscreen is unavailable in this browser window.';
  }
}
fullscreen.onclick = event => {
  // Return Space to the room after a pointer click. Keep native keyboard activation.
  if (event.detail > 0 && screen.dataset.scene === 'room') fullscreen.blur();
  toggleFullscreen();
};
if (!document.fullscreenEnabled) fullscreen.hidden = true;
document.addEventListener('fullscreenchange', () => {
  const on = Boolean(document.fullscreenElement);
  document.querySelector('#full-label').textContent = on ? 'Windowed' : 'Fullscreen';
  fullscreen.title = on ? 'Windowed (F)' : 'Fullscreen (F)';
  fullscreen.setAttribute('aria-label',on ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)');
});
app.input = new Keyboard(e => {
  if(scene?.onTitle && e.target!==fullscreen)return scene.key(e);
  if (scene?.capturing) return scene.key(e);
  if (e.code === 'KeyF') { if (!e.repeat) toggleFullscreen(); return true; }
  // Arcade lists activate the highlighted entry. Other focused buttons use native activation.
  if (e.target.closest?.('button') && ['Enter','Space'].includes(e.code)) {
    if (e.target.matches('.fighter, .menu-item, .setting, .forged-key')) return scene?.key?.(e) || false;
    return e.repeat;
  }
  return scene?.key?.(e) || false;
}, () => scene?.blur?.());

new ResizeObserver(() => scene?.resize?.()).observe(screen);
document.body.classList.toggle('calm',!prefs.motion);
try {
  [app.art] = await Promise.all([loadArt(),menuReady]);
  app.go('title');
  let previous = performance.now();
  function tick(now) {
    const dt = Math.min((now-previous)/1000, .04);
    previous=now;
    scene.update?.(dt);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
} catch (error) {
  console.error(error);
  screen.innerHTML = '<section class="loading" role="alert">The arcade assets could not load. Serve the project folder over HTTP, then reload.</section>';
}
