import {sounds,voiceLimit} from '../data/sounds.js';
import {MissionMusic} from './music.js';
import menuWaves from '../../assets/audio/menu-cues.js';

// V4 one-shots are packed stereo PCM16 WAVs with a 44-byte header.
// Prepare before activation without opening a device or depending on media autoplay.
const menuCues={nav:['navigation',.78],confirm:['confirm',.87],select:['confirm',.87],
  back:['back',.84],final:['final-start',1],adjust:['adjust',.75]};
function menuBuffers() {
  const bank=new Map();
  for (const [name,encoded] of Object.entries(menuWaves)) {
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const pcm=new DataView(bytes.buffer,44);
    const buffer=new AudioBuffer({length:pcm.byteLength/4,sampleRate:48000,numberOfChannels:2});
    for(let i=0;i<2;i++){
      const channel=buffer.getChannelData(i);
      for(let j=0;j<channel.length;j++)channel[j]=pcm.getInt16(4*j+i*2,true)/32768;
    }
    bank.set(name,buffer);
  }
  return bank;
}

async function loadBank() {
  const url=new URL('../../assets/audio/effects.json?v=2.10',import.meta.url);
  const response=await fetch(url,{cache:'no-cache'});
  if (!response.ok) throw new Error('Missing audio bank '+url);
  return decodeBank(await response.json());
}

export async function decodeBank({rate,index}) {
  // Signed 16-bit little-endian PCM. Prepare each take once, before the
  // first gesture, without a media codec or opening an output device.
  const bank=new Map();
  let slice=performance.now();
  for (const [name,takes] of Object.entries(index)) {
    bank.set(name,takes.map(encoded=>{
      const pcm=atob(encoded), length=pcm.length/2;
      const buffer=new AudioBuffer({length,sampleRate:rate,numberOfChannels:1});
      const out=buffer.getChannelData(0);
      for (let i=0;i<length;i++) {
        const sample=pcm.charCodeAt(2*i) | (pcm.charCodeAt(2*i+1)<<8);
        out[i]=(sample>=32768 ? sample-65536 : sample)/32768;
      }
      return buffer;
    }));
    if (performance.now()-slice>3) {
      await new Promise(resolve=>setTimeout(resolve,0));
      slice=performance.now();
    }
  }
  return bank;
}

// One output graph for the lifetime of the app. No simulation clock, sound
// timers or buffered combat events. A disabled device leaves gameplay live.
export class AudioManager {
  constructor(prefs) {
    this.prefs=prefs;
    this.music=new MissionMusic(prefs);
    this.menuActive=false;
    if(typeof AudioBuffer!=='undefined')this.menuBank=menuBuffers();
    this.voices=new Set();
    this.variants=new Map();
    this.inactive=false;
    this.ready=loadBank().then(bank=>{
      this.bank=bank;
      this.flushUI();
    }).catch(error=>console.warn('Sound effects unavailable',error));
  }
  get silent() {
    const {mute,masterVolume,sfxVolume}=this.prefs;
    return mute || !masterVolume || !sfxVolume || this.inactive;
  }
  connect() {
    const ctx=this.context=new AudioContext({latencyHint:'interactive'});
    this.master=ctx.createGain();
    this.effects=ctx.createGain();
    this.effects.gain.value=this.prefs.sfxVolume/100;
    this.master.gain.value=this.prefs.mute ? 0 : this.prefs.masterVolume/100;
    // Leave ordinary peaks untouched. Round only the loudest overlapping
    // transients, with no look-ahead delay on a shot or button press.
    const guard=ctx.createWaveShaper();
    guard.curve=Float32Array.from({length:2049},(_,i)=>{
      const x=i/1024-1;
      return Math.abs(x)<.76 ? x : Math.sign(x)*(.76+.22*Math.tanh((Math.abs(x)-.76)/.22));
    });
    this.effects.connect(this.master);
    this.master.connect(guard).connect(ctx.destination);
    this.music.connect(ctx,this.master);
    ctx.onstatechange=()=>{
      if (ctx.state==='running') this.flushUI();
      else this.stopAll();
    };
  }
  unlock() {
    if (document.hidden || this.disabled) return;
    this.inactive=false;
    try {
      if (!this.context) this.connect();
      if (this.context.state!=='running') this.context.resume().catch(()=>{});
    } catch {
      this.disabled=true;
      this.context=null;
    }
  }
  sleep() {
    this.inactive=true;
    this.music.pause(true);
    this.stopAll();
    this.context?.suspend().catch(()=>{});
  }
  applySettings() {
    this.music.applySettings();
    if (!this.context) return;
    const {mute,masterVolume,sfxVolume}=this.prefs;
    const t=this.context.currentTime;
    this.master.gain.setTargetAtTime(mute ? 0 : masterVolume/100,t,.008);
    this.effects.gain.setTargetAtTime(sfxVolume/100,t,.008);
    if (this.silent) this.stopAll();
  }
  ui(name) {
    if (this.silent || !this.context) return;
    if(this.menuActive && this.menuBank && Object.hasOwn(menuCues,name)){
      this.playMenu(name);
      return;
    }
    // The activating gesture itself may be a menu selection. Retain only
    // that recent click while the device starts, never a backlog of shots.
    if (!this.bank || this.context.state!=='running') {
      this.pending={name,time:performance.now()};
      return;
    }
    this.play(name,{ui:true});
  }
  playMenu(name) {
    const ctx=this.context, now=ctx.currentTime;
    const [file,volume]=menuCues[name];
    const prev=this.menuVoice;
    if(this.voices.has(prev)){
      if(name==='nav' && prev.name===name && now-prev.start<.044)return;
      this.stop(prev,.016);
    }
    const source=ctx.createBufferSource(), level=ctx.createGain();
    source.buffer=this.menuBank.get(file);
    // Same V4 UI master and cue balance, routed through the saved SFX and master buses.
    level.gain.value=.70*volume;
    source.connect(level).connect(this.effects);
    const voice={name,source,level,ui:true,priority:10,start:now};
    this.menuVoice=voice;
    this.voices.add(voice);
    source.onended=()=>this.release(voice);
    source.start(now);
  }
  flushUI() {
    if (!this.bank || this.context?.state!=='running') return;
    const pending=this.pending;
    this.pending=null;
    if (pending && performance.now()-pending.time<250) this.ui(pending.name);
  }
  play(name,options) {
    try {
      return this.startVoice(name,options);
    } catch (error) {
      // A device can fail after unlock, including on the selection click.
      this.disabled=true;
      this.sleep();
      console.warn('Sound playback unavailable',error);
    }
  }
  startVoice(name,{player=null,pan=0,ui=false,scale=1,rate=1}={}) {
    const ctx=this.context, takes=this.bank?.get(name);
    if (this.silent || ctx?.state!=='running' || !takes) return;
    const {gain,priority,limit}=sounds[name];
    let count=0, oldest, weakest;
    for (const voice of this.voices) {
      if (voice.name===name && voice.player===player) {
        oldest??=voice;
        count++;
      }
      if (!weakest || voice.priority<weakest.priority) weakest=voice;
    }
    if (count>=limit) this.stop(oldest);
    else if (this.voices.size>=voiceLimit) {
      if (weakest.priority>priority) return;
      this.stop(weakest);
    }
    const source=ctx.createBufferSource(), level=ctx.createGain();
    const panner=!ui && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const take=this.variants.get(name) || 0;
    source.buffer=takes[take];
    this.variants.set(name,(take+1)%takes.length);
    source.playbackRate.value=rate;
    level.gain.value=gain*scale;
    if (name==='rotor') {
      source.loop=true;
      const t=ctx.currentTime;
      source.playbackRate.setValueAtTime(rate*.45,t).linearRampToValueAtTime(rate,t+.15);
      level.gain.setValueAtTime(0,t).linearRampToValueAtTime(gain*scale,t+.085);
    }
    source.connect(level);
    if (panner) {
      panner.pan.value=pan;
      level.connect(panner).connect(this.effects);
    } else level.connect(this.effects);
    const voice={name,player,priority,source,level,panner,ui};
    source.onended=()=>this.release(voice);
    source.start();
    this.voices.add(voice);
    return voice;
  }
  release(voice) {
    this.voices.delete(voice);
    voice.source.onended=null;
    voice.source.disconnect();
    voice.level.disconnect();
    voice.panner?.disconnect();
  }
  stop(voice,fade=.005) {
    if (!this.voices.delete(voice)) return;
    const t=this.context.currentTime;
    if (fade && this.context.state==='running') {
      const gain=voice.level.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t);
      else gain.cancelScheduledValues(t);
      gain.linearRampToValueAtTime(0,t+fade);
      voice.source.stop(t+fade);
    } else {
      voice.source.stop();
      this.release(voice);
    }
  }
  stopAll(worldOnly=false) {
    if (!worldOnly) this.pending=null;
    for (const voice of this.voices) {
      if (!worldOnly || !voice.ui) this.stop(voice,worldOnly ? .005 : 0);
    }
  }
}
