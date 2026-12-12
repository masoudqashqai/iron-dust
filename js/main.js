import { loadArt } from './engine/art.js';
import { Keyboard } from './input/keyboard.js';
import { menu, options, credits } from './scenes/menu.js';
import { select } from './scenes/select.js';
import { room } from './scenes/room.js';

const screens = { menu, options, credits, select, room };
const screen = document.querySelector('#screen');
const cabinet = document.querySelector('#cabinet');
const fullscreen = document.querySelector('#fullscreen');
const prefs = { integer:true, motion:!matchMedia('(prefers-reduced-motion: reduce)').matches, guides:false };
try {
  const saved = JSON.parse(localStorage.getItem('irondust.display.v1'));
  for (const key of Object.keys(prefs)) if (typeof saved?.[key] === 'boolean') prefs[key] = saved[key];
} catch { /* Browser storage is optional. */ }

let scene;
const app = {
  screen, prefs,
  save() {
    document.body.classList.toggle('calm',!prefs.motion);
    try { localStorage.setItem('irondust.display.v1',JSON.stringify(prefs)); } catch { /* Private session. */ }
  },
  go(name, ...args) {
    app.input.clear();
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
fullscreen.onclick = toggleFullscreen;
if (!document.fullscreenEnabled) fullscreen.hidden = true;
document.addEventListener('fullscreenchange', () => {
  const on = Boolean(document.fullscreenElement);
  document.querySelector('#full-label').textContent = on ? 'Windowed' : 'Fullscreen';
  fullscreen.title = on ? 'Windowed (F)' : 'Fullscreen (F)';
  fullscreen.setAttribute('aria-label',on ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)');
});
app.input = new Keyboard(e => {
  if (scene?.capturing) return scene.key(e);
  if (e.code === 'KeyF') { if (!e.repeat) toggleFullscreen(); return true; }
  // Arcade lists activate the highlighted entry. Other focused buttons use native activation.
  if (e.target.closest?.('button') && ['Enter','Space'].includes(e.code)) {
    if (e.target.matches('.fighter, .menu-item, .setting')) return scene?.key?.(e) || false;
    return e.repeat;
  }
  return scene?.key?.(e) || false;
}, () => scene?.blur?.());

new ResizeObserver(() => scene?.resize?.()).observe(screen);
document.body.classList.toggle('calm',!prefs.motion);
try {
  app.art = await loadArt();
  app.go('menu');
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
