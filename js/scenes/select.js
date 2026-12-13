import { fitCanvas, frameAt, url } from '../engine/art.js';
import { header } from '../engine/ui.js';

const ids = ['id-01', 'black-lotus'];
const bios = [
  'A steel bruiser with a short fuse and a very long ammo belt.',
  'A cool-headed cyborg gunslinger. She makes every shot count.',
];

export function select(app, count = 1) {
  const { art, screen } = app;
  const picks = [];
  let cursor = 0;
  let time = 0;
  screen.innerHTML = `<section class="scene interior">${header(count === 1 ? '1 player' : 'Local co-op','Character select')}
    <div class="roster">${ids.map((id, i) => {
      const { name, weapon } = art.manifest.heroes[id];
      const [width,height] = art.manifest.heroes[id].selection.frameSize;
      return `<button class="fighter" type="button" aria-label="Select ${name}"><span class="bay"><span class="pick-state"></span><canvas width="${width}" height="${height}" aria-hidden="true"></canvas></span>
      <span class="bio"><span class="name">${name}</span><span class="desc">${bios[i]}</span><span class="weapon"><img src="${url(weapon.path)}" alt="">${weapon.name}</span></span></button>`;
    }).join('')}</div><div class="selection-bar"><p class="notice" role="status"></p><button class="primary confirm" type="button"></button></div></section>`;
  const cards = [...screen.querySelectorAll('.fighter')];
  const canvases = cards.map(card => card.querySelector('canvas'));
  const contexts = canvases.map(canvas => canvas.getContext('2d'));
  const confirmButton = screen.querySelector('.confirm');
  const refresh = () => {
    cards.forEach((card, i) => {
      const locked = picks.indexOf(ids[i]);
      card.classList.toggle('active', i === cursor);
      card.classList.toggle('locked', locked !== -1);
      card.setAttribute('aria-pressed', String(i === cursor || locked !== -1));
      card.setAttribute('aria-disabled', String(locked !== -1));
      card.querySelector('.pick-state').textContent = locked !== -1 ? `P${locked+1} · Locked` : i === cursor ? `P${picks.length+1} · Selected` : '';
    });
    screen.querySelector('.notice').textContent = `Player ${picks.length+1}, choose your fighter.`;
    confirmButton.textContent = picks.length + 1 === count ? 'Enter showcase ›' : 'Confirm fighter ›';
  };
  const choose = index => {
    if (index === cursor || picks.includes(ids[index])) return;
    app.audio?.ui('nav');
    cursor = index; refresh();
  };
  const confirm = () => {
    if (picks.includes(ids[cursor])) return;
    app.audio?.ui('select');
    picks.push(ids[cursor]);
    if (picks.length === count) app.go('room', [...picks]);
    else { cursor = 1 - cursor; refresh(); }
  };
  const back = () => {
    app.audio?.ui('back');
    if (!picks.length) { app.go('menu',count - 1); return; }
    cursor = ids.indexOf(picks.pop()); refresh();
  };
  cards.forEach((card, i) => {
    card.onclick = () => choose(i);
    card.onfocus = () => choose(i);
  });
  confirmButton.onclick = confirm;
  screen.querySelector('.back').onclick = back;
  app.hints([[['←','→'],'Fighter'],[['Enter'],'Confirm'],[['Esc'],'Back']]);
  refresh();
  return {
    resize() { canvases.forEach(canvas => fitCanvas(canvas, canvas.parentElement)); },
    update(dt) {
      time += dt;
      contexts.forEach((ctx, i) => {
        const clip = art.manifest.heroes[ids[i]].selection;
        const [width,height] = clip.frameSize;
        ctx.clearRect(0,0,width,height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(art.images.get(clip.path), frameAt(clip,time)*width,0,width,height, 0,0,width,height);
      });
    },
    key(e) {
      if (['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)) {
        if (!e.repeat) choose(1 - cursor);
        return true;
      }
      if (['Enter','NumpadEnter','KeyJ','Numpad4','Space'].includes(e.code)) {
        if (!e.repeat) confirm();
        return true;
      }
      if (e.code === 'Escape') { if (!e.repeat) back(); return true; }
      return false;
    },
  };
}
