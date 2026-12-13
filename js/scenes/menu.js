import { buttonList, menuButton, header } from '../engine/ui.js';
import { url } from '../engine/art.js';
import { keyName } from '../input/keyboard.js';

const menuEntries = [['1 PLAYER','solo'],['2 PLAYERS','coop'],['OPTIONS','options'],['CREDITS','credits']];
const menuHints = [[['↑','↓'],'Select'],[['Enter'],'Confirm']];

export function menu(app, initial = 0) {
  app.screen.innerHTML = `<section class="scene" aria-label="Main menu"><img class="art" src="${url('assets/ui/menu-keyart.png')}" alt="Iron Dust. ID-01 and Black Lotus at a desert outpost."><div class="menu-light"></div><nav class="menu-stack" aria-label="Main menu"><h1 class="eyebrow menu-caption">Main menu</h1><div class="menu-list">${menuEntries.map(([name, icon]) => menuButton(name, icon)).join('')}</div></nav></section>`;
  app.hints(menuHints);
  return buttonList(app.screen, '.menu-item', i => {
    app.audio?.ui('confirm');
    if (i < 2) app.go('select', i + 1);
    else app.go(i === 2 ? 'options' : 'credits');
  }, initial, () => app.audio?.ui('nav'));
}

export function options(app) {
  const prefs = app.prefs;
  const settings = [
    ['integer','Showcase scaling',['Fit','Integer']],
    ['motion','Interface motion',['Reduced','Full']],
    ['guides','Alignment guides',['Off','On']],
    ['masterVolume','Master Volume'],
    ['sfxVolume','Sound Effects Volume'],
    ['mute','Mute',['Off','On']],
  ];
  app.screen.innerHTML = `<section class="scene interior"><div class="panel">${header('Arcade setup','Options')}<div class="settings">
      ${settings.map(([key,label,values]) => values
        ? `<button class="setting" data-pref="${key}">${label}<strong></strong></button>`
        : `<label class="setting">${label}<input type="range" name="${key}" min="0" max="100" step="5" value="${prefs[key]}"><strong aria-hidden="true"></strong></label>`
      ).join('')}</div>
      <table class="mapping"><thead><tr><th>Controls</th><th>Solo</th><th>Co-op P1</th><th>Co-op P2</th></tr></thead><tbody>
      ${[['Move / aim','up','left','down','right'],['Fire','fire'],['Jump','jump']].map(([label,...keys]) =>
        `<tr><td>${label}</td>${app.input.profiles.map(map=>`<td>${keys.map(k=>keyName(map[k])).join(' ')}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div></section>`;
  const rows = app.screen.querySelectorAll('.setting');
  const refresh = i => {
    const [key,,values] = settings[i];
    rows[i].querySelector('strong').textContent = values ? values[Number(prefs[key])] : prefs[key]+'%';
    if (values) rows[i].setAttribute('aria-pressed',String(prefs[key]));
  };
  const preview = () => app.audio?.ui('nav');
  rows.forEach((row,i) => {
    refresh(i);
    const slider = row.control;
    if (!slider) return;
    slider.oninput = () => {
      prefs[slider.name] = slider.valueAsNumber;
      app.save();
      refresh(i);
    };
    // Let dragging change the mix continuously. Preview once on release.
    slider.onchange = preview;
  });
  const list = buttonList(app.screen, '.setting', i => {
    const [key] = settings[i];
    prefs[key] = !prefs[key];
    app.save();
    refresh(i);
    app.audio?.ui('confirm');
  },0,preview);
  const back = () => { app.audio?.ui('back'); app.go('menu',2); };
  app.screen.querySelector('.back').onclick = back;
  app.hints([[['↑','↓'],'Select'],[['←','→'],'Volume'],[['Enter'],'Toggle'],[['Esc'],'Back']]);
  return { key(e) {
    if (e.code === 'Escape') { back(); return true; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      const slider = app.screen.querySelector('.setting.active').control;
      if (e.target === slider) return false;
      // The pointer can highlight a different row from the focused control.
      if (slider) {
        slider.focus({preventScroll:true});
        const before = slider.value;
        if (e.code === 'ArrowLeft') slider.stepDown();
        else slider.stepUp();
        if (slider.value !== before) { slider.oninput(); preview(); }
      }
      return true;
    }
    return list.key(e);
  } };
}

export function credits(app) {
  app.screen.innerHTML = `<section class="scene interior"><div class="panel">${header('Iron Dust','Credits')}<dl class="credit-lines">
      <dt>Art direction</dt><dd>Original IRON DUST character designs and supplied menu artwork.</dd>
      <dt>Character sprites &amp; animation</dt><dd>Original pixel-art adaptations of ID-01 and Black Lotus, created with OpenAI image generation and a custom raster pipeline.</dd>
      <dt>Typography</dt><dd>Barlow Condensed by Jeremy Tribby.</dd>
      <dt>Build</dt><dd>Phase 1 · Character showcase</dd></dl></div></section>`;
  const back = () => { app.audio?.ui('back'); app.go('menu',3); };
  app.screen.querySelector('.back').onclick = back;
  app.hints([[['Esc'],'Back']]);
  return { key(e) { if (['Escape','Enter','KeyJ','Space'].includes(e.code)) { if (!e.repeat) back(); return true; } return false; } };
}
