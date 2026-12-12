const storage = 'irondust.bindings.v2.2';
const arrows = { left:'ArrowLeft', right:'ArrowRight', up:'ArrowUp', down:'ArrowDown' };
const defaults = [
  { ...arrows, fire:'KeyW', jump:'KeyE', alternate:'Space' },
  { left:'KeyA', right:'KeyD', up:'KeyW', down:'KeyS', fire:'KeyH', jump:'KeyJ', alternate:'Space' },
  { ...arrows, fire:'Numpad4', jump:'Numpad5', alternate:'ShiftRight' },
];
const reserved = ['KeyC','KeyG','KeyR','KeyF','BracketLeft','BracketRight','Tab','Escape','F8'];
const bindable = code => typeof code === 'string' && /^[A-Za-z][A-Za-z0-9]{0,24}$/.test(code)
  && !reserved.includes(code) && !/^(Control|Alt|Meta|Unidentified|F\d)/.test(code);
const labels = { ArrowLeft:'←', ArrowRight:'→', ArrowUp:'↑', ArrowDown:'↓', ShiftRight:'Right Shift', ShiftLeft:'Left Shift' };
export const keyName = code => labels[code] || code.replace(/^(Key|Digit)/,'').replace('Numpad','Num ');

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    const keys = Object.keys(defaults[0]);
    const valid = group => {
      const codes = group.flatMap(map => keys.map(k => map[k]));
      return codes.every(bindable) && new Set(codes).size === codes.length;
    };
    if (Array.isArray(saved) && saved.length === 3 && valid(saved.slice(0,1)) && valid(saved.slice(1))) return saved;
  } catch { /* Storage is optional. Older jump settings do not apply to these layouts. */ }
  return defaults.map(map => ({...map}));
}

export class Keyboard {
  constructor(onPress, onBlur) {
    this.profiles = load();
    this.setPlayers(1);
    this.held = new Set();
    this.physical = new Set();
    window.addEventListener('keydown', event => {
      // Observe all browser-reported keys, including shortcuts that gameplay ignores.
      this.physical.add(event.code || event.key);
      if (!event.repeat) this.lastPress = [...this.physical].join(' + ');
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      // A repeat after pause or focus loss must not restore a cleared action.
      if (!event.repeat) this.held.add(event.code);
      if (onPress(event)) event.preventDefault();
    });
    window.addEventListener('keyup', event => {
      this.physical.delete(event.code || event.key);
      this.held.delete(event.code);
    });
    const release = () => { this.physical.clear(); this.lastPress = ''; this.clear(); onBlur(); };
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  }
  setPlayers(count) { this.maps = count === 1 ? this.profiles.slice(0,1) : this.profiles.slice(1); }
  save() {
    try { localStorage.setItem(storage, JSON.stringify(this.profiles)); } catch { /* Session only. */ }
  }
  preset(laptop) {
    this.profiles.forEach((map,i) => Object.assign(map,defaults[i]));
    if (laptop) Object.assign(this.profiles[2], { fire:'KeyK', jump:'KeyL' });
    this.save();
  }
  bind(profile, action, code) {
    if (!bindable(code)) return 'Reserved key. Try another key.';
    const map = this.profiles[profile];
    const group = profile === 0 ? [map] : this.profiles.slice(1);
    if (map[action] !== code && group.some(m => Object.values(m).includes(code))) return 'Key already in use in this mode. Try another key.';
    map[action] = code;
    this.save();
  }
  down(player, action) { return this.held.has(this.maps[player][action]); }
  clear() { this.held.clear(); }
}
