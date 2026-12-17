import { bindable, coopPresets, defaults, keyName, loadBindings, saveBindings } from './bindings.js';
export { coopPresets, keyName };

const buttons = { 0:'MouseLeft', 2:'MouseRight' };
const wheelQuietMs = 220;

export class Keyboard {
  constructor(onPress, onBlur) {
    this.settings = loadBindings();
    this.onPress = onPress;
    this.mouseLog = [];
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
    // Buttons can be released over the HUD, outside the canvas or outside the window.
    window.addEventListener('mouseup', event => {
      const code = buttons[event.button];
      if (this.held.has(code)) this.mouseEdge(code,false,event);
    },true);
    window.addEventListener('mousemove', event => {
      if (this.held.has('MouseLeft') && !(event.buttons & 1)) this.mouseEdge('MouseLeft',false,event);
      if (this.held.has('MouseRight') && !(event.buttons & 2)) this.mouseEdge('MouseRight',false,event);
    },true);
    window.addEventListener('pointercancel', e => { if (e.pointerType==='mouse') this.clearMouse(); });
    window.addEventListener('mouseout', e => { if (!e.relatedTarget) this.clearMouse(); });
    const release = () => { this.physical.clear(); this.lastPress = ''; this.clear(); onBlur(); };
    window.addEventListener('blur', release);
    window.addEventListener('pagehide', release);
    document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  }
  get coopPreset() { return this.settings.coopPreset; }
  setPlayers(count) {
    if (this.maps && count!==this.maps.length) this.clearMouse();
    this.profiles = [this.settings.solo,...this.settings[this.coopPreset]];
    this.maps = count === 1 ? this.profiles.slice(0,1) : this.profiles.slice(1);
  }
  selectPreset(name) {
    if (!Object.hasOwn(coopPresets,name)) return;
    this.clear();
    this.settings.coopPreset = name;
    this.setPlayers(this.maps.length);
    saveBindings(this.settings);
  }
  preset(laptop) {
    const name = laptop ? 'classic' : this.coopPreset;
    const [solo,...pair] = defaults(name,laptop);
    if (!laptop) this.settings.solo = solo;
    this.settings[name] = pair;
    this.selectPreset(name);
  }
  bind(profile, action, code) {
    if (!bindable(code,action,this.coopPreset==='hybrid' && profile===2)) return 'Reserved key. Try another key.';
    const map = this.profiles[profile];
    const group = profile === 0 ? [map] : this.profiles.slice(1);
    if (code && map[action] !== code && group.some(m => Object.values(m).includes(code))) return 'Key already in use in this mode. Try another key.';
    map[action] = code;
    saveBindings(this.settings);
  }
  attachMouse(canvas, live) {
    const active = () => this.maps.length===2 && this.coopPreset==='hybrid' && live();
    canvas.addEventListener('contextmenu', event => { if (active()) event.preventDefault(); });
    // Mouse events report each button even when another button is already held.
    canvas.addEventListener('mousedown', event => {
      const code = buttons[event.button];
      if (!active() || !code || !Object.values(this.maps[1]).includes(code)) return;
      event.preventDefault();
      if (!this.held.has(code)) this.mouseEdge(code,true,event);
    });
    canvas.addEventListener('wheel', event => {
      if (!active() || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (this.maps[1].slide!=='WheelDown' || event.deltaY<=Math.abs(event.deltaX)) return;
      // Extend the quiet period on every downward sample, including a trackpad flick's tail.
      const fresh = this.wheelAt == null || event.timeStamp-this.wheelAt >= wheelQuietMs;
      this.wheelAt = event.timeStamp;
      if (fresh) this.mouseEdge('WheelDown',true,event);
    },{passive:false});
  }
  mouseEdge(code,pressed,event) {
    const wheel = code==='WheelDown';
    if (!wheel) {
      if (pressed) this.held.add(code);
      else this.held.delete(code);
    }
    this.mouseLog.push(wheel ? 'Wheel ↓ Slide' : keyName(code)+(pressed ? ' down' : ' up'));
    if (this.mouseLog.length>3) this.mouseLog.shift();
    if (pressed) this.onPress({code,repeat:false,target:event.target});
  }
  clearMouse() {
    for (const code of Object.values(buttons)) if (this.held.has(code)) this.mouseEdge(code,false);
  }
  down(player, action) { return this.held.has(this.maps[player][action]); }
  clear() { this.held.clear(); this.mouseLog.length=0; this.wheelAt=null; }
}
