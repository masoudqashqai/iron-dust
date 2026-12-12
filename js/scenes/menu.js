import { buttonList, menuButton, header } from '../engine/ui.js';
import { url } from '../engine/art.js';
import { keyName } from '../input/keyboard.js';

const menuEntries = [['1 PLAYER','solo'],['2 PLAYERS','coop'],['OPTIONS','options'],['CREDITS','credits']];
const menuHints = [[['↑','↓'],'Select'],[['Enter'],'Confirm']];

export function menu(app, initial = 0) {
  app.screen.innerHTML = `<section class="scene" aria-label="Main menu"><img class="art" src="${url('assets/ui/menu-keyart.png')}" alt="Iron Dust. ID-01 and Black Lotus at a desert outpost."><div class="menu-light"></div><nav class="menu-stack" aria-label="Main menu"><h1 class="eyebrow menu-caption">Main menu</h1><div class="menu-list">${menuEntries.map(([name, icon]) => menuButton(name, icon)).join('')}</div></nav></section>`;
  app.hints(menuHints);
  return buttonList(app.screen, '.menu-item', i => {
    if (i < 2) app.go('select', i + 1);
    else app.go(i === 2 ? 'options' : 'credits');
  }, initial);
}

export function options(app) {
  const prefs = app.prefs;
  app.screen.innerHTML = `<section class="scene interior"><div class="panel">${header('Arcade setup','Options')}<div class="settings">
      <button class="setting">Showcase scaling<strong></strong></button>
      <button class="setting">Interface motion<strong></strong></button>
      <button class="setting">Alignment guides<strong></strong></button></div>
      <table class="mapping"><thead><tr><th>Controls</th><th>Solo</th><th>Co-op P1</th><th>Co-op P2</th></tr></thead><tbody>
      ${[['Move / aim','up','left','down','right'],['Fire','fire'],['Jump','jump']].map(([label,...keys]) =>
        `<tr><td>${label}</td>${app.input.profiles.map(map=>`<td>${keys.map(k=>keyName(map[k])).join(' ')}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div></section>`;
  const keys = ['integer','motion','guides'];
  const values = [['Fit','Integer'],['Reduced','Full'],['Off','On']];
  const refresh = () => app.screen.querySelectorAll('.setting strong').forEach((el,i) => {
    el.textContent = values[i][Number(prefs[keys[i]])];
  });
  const list = buttonList(app.screen, '.setting', i => {
    prefs[keys[i]] = !prefs[keys[i]]; app.save(); refresh();
  });
  refresh();
  const back = () => app.go('menu',2);
  app.screen.querySelector('.back').onclick = back;
  app.hints([[['↑','↓'],'Select'],[['Enter'],'Change'],[['Esc'],'Back']]);
  return { key(e) {
    if (e.code === 'Escape') { back(); return true; }
    return list.key(e);
  } };
}

export function credits(app) {
  app.screen.innerHTML = `<section class="scene interior"><div class="panel">${header('Iron Dust','Credits')}<dl class="credit-lines">
      <dt>Art direction</dt><dd>Original IRON DUST character designs and supplied menu artwork.</dd>
      <dt>Character sprites &amp; animation</dt><dd>Original pixel-art adaptations of ID-01 and Black Lotus, created with OpenAI image generation and a custom raster pipeline.</dd>
      <dt>Typography</dt><dd>Barlow Condensed by Jeremy Tribby.</dd>
      <dt>Build</dt><dd>Phase 1 · Character showcase</dd></dl></div></section>`;
  const back = () => app.go('menu',3);
  app.screen.querySelector('.back').onclick = back;
  app.hints([[['Esc'],'Back']]);
  return { key(e) { if (['Escape','Enter','KeyJ','Space'].includes(e.code)) { if (!e.repeat) back(); return true; } return false; } };
}
