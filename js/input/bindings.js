const storage = 'irondust.bindings.v2.7.5';
const legacyStorage = 'irondust.bindings.v2.2';
export const coopPresets = { classic:'Classic Keyboard', hybrid:'Hybrid Keyboard + Mouse' };
const arrows = { left:'ArrowLeft', right:'ArrowRight', up:'ArrowUp', down:'ArrowDown' };
const solo = { ...arrows, fire:'KeyW', jump:'KeyE', alternate:'Space', slide:'KeyQ' };
const p1 = { left:'KeyA', right:'KeyD', up:'KeyW', down:'KeyS', fire:'KeyH', jump:'KeyJ', alternate:null, slide:'Space' };
const p2 = { ...arrows, fire:'Numpad4', jump:'Numpad5', alternate:'ShiftRight', slide:'Numpad0' };
const mouse = { fire:'MouseLeft', jump:'MouseRight', slide:'WheelDown' };
const laptop = { fire:'KeyK', jump:'KeyL', slide:'KeyI' };
const actions = Object.keys(solo);
// More candidates than the maximum number of keys in a legacy two-player layout.
const slideFallbacks = ['ShiftLeft','KeyQ','KeyI','KeyU','KeyZ','KeyX',...Array.from({length:10},(_,i)=>'Digit'+i)];
const reserved = ['KeyC','KeyG','KeyR','KeyF','BracketLeft','BracketRight','Tab','Escape','F8'];
const labels = { ArrowLeft:'←', ArrowRight:'→', ArrowUp:'↑', ArrowDown:'↓', ShiftRight:'Right Shift', ShiftLeft:'Left Shift',
  MouseLeft:'Left mouse', MouseRight:'Right mouse', WheelDown:'Wheel down' };
export const keyName = code => !code ? '—' : labels[code] || code.replace(/^(Key|Digit)/,'').replace('Numpad','Num ');

export function defaults(preset, useLaptop = false) {
  return [{...solo},{...p1},{...p2,...(preset==='hybrid' ? mouse : useLaptop ? laptop : {})}];
}

export function bindable(code, action, mouseAllowed) {
  if (!actions.includes(action)) return false;
  if (code===null) return action==='alternate';
  if (code==='WheelDown') return mouseAllowed && action==='slide';
  if (code==='MouseLeft' || code==='MouseRight') return mouseAllowed && ['fire','jump','alternate','slide'].includes(action);
  return typeof code === 'string' && /^[A-Za-z][A-Za-z0-9]{0,24}$/.test(code) && !(code in Object.prototype)
    && !reserved.includes(code) && !/^(Control|Alt|Meta|Unidentified|F\d|Mouse|Wheel)/.test(code);
}

// Validate Solo and each co-op pair independently. Keep only the known actions.
function readGroup(group, count, hybrid = false, legacy = false) {
  if (!Array.isArray(group) || group.length!==count) return;
  const used = new Set(), maps = [];
  for (const saved of group) {
    const map = {};
    for (const action of actions) {
      if (legacy && action==='slide') continue;
      const code = saved?.[action];
      if (!bindable(code,action,hybrid && maps.length===1) || (code && used.has(code))) return;
      map[action] = code;
      used.add(code);
    }
    maps.push(map);
  }
  if (legacy) {
    // Free only the obsolete P1 alternate. Never steal a custom binding for Slide.
    if (count===2 && maps[0].alternate==='Space') {
      maps[0].alternate = null;
      used.delete('Space');
    }
    const isLaptop = maps[1]?.fire===laptop.fire && maps[1].jump===laptop.jump;
    const preferred = count===1 ? [solo] : defaults('classic',isLaptop).slice(1);
    for (const [i,map] of maps.entries()) {
      map.slide = [preferred[i].slide,...slideFallbacks].find(code=>!used.has(code));
      used.add(map.slide);
    }
  }
  return maps;
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

export function loadBindings() {
  const saved = read(storage);
  const old = read(legacyStorage);
  const legacy = Array.isArray(old) && old.length===3 ? old : [];
  const single = readGroup([saved?.solo],1) ?? readGroup(legacy.slice(0,1),1,false,true);
  const classic = readGroup(saved?.classic,2) ?? readGroup(legacy.slice(1),2,false,true) ?? defaults('classic').slice(1);
  return {
    coopPreset: saved?.coopPreset==='hybrid' ? 'hybrid' : 'classic',
    solo: single?.[0] ?? {...solo},
    classic,
    hybrid: readGroup(saved?.hybrid,2,true) ?? [{...classic[0]},{...classic[1],...mouse}],
  };
}

export function saveBindings(settings) {
  try { localStorage.setItem(storage, JSON.stringify(settings)); } catch { /* Session only. */ }
}
