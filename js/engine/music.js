// The score shares the existing unlocked device and master guard. Combat voice
// limits and sound-effect volume only apply to the other branch of the mixer.
export const tracks = {
  menu: {
    title:'Rust & Roses', url:new URL('../../assets/audio/music/rust-and-roses.oga?v=4-extended-2',import.meta.url),
    seconds:165,
  },
  stage01_dust_outpost: {
    title:'Red Horizon', url:new URL('../../assets/audio/music/dust-outpost-red-horizon.oga',import.meta.url),
    seconds:64*4*60/144,
  },
};

export class MissionMusic {
  constructor(prefs) {
    this.prefs=prefs;
    this.track=null;
    this.offset=0;
    this.paused=false;
    this.voice=null;
    this.buffers=new Map();
  }
  connect(context,master) {
    this.context=context;
    this.bus=context.createGain();
    this.bus.gain.value=this.volume;
    this.bus.connect(master);
    this.sync();
  }
  get volume() { return this.prefs.music ? this.prefs.musicVolume/100 : 0; }
  applySettings() {
    if (this.bus) this.bus.gain.setTargetAtTime(this.volume,this.context.currentTime,.018);
    this.sync();
  }
  play(id) {
    if (!Object.hasOwn(tracks,id)) return;
    if (this.track!==id) {
      this.stop();
      this.track=id;
    }
    this.resume();
  }
  sync() {
    const id=this.track, ctx=this.context;
    if (!id || !ctx || this.paused || this.voice || !this.volume || this.error) return;
    if (!this.buffers.has(id)) {
      if (this.loading) return;
      this.loading=this.load(id);
      return;
    }
    try {
      const source=ctx.createBufferSource(), gain=ctx.createGain(), now=ctx.currentTime;
      source.buffer=this.buffers.get(id);
      source.loop=true;
      source.loopEnd=Math.min(source.buffer.duration,tracks[id].seconds);
      gain.gain.setValueAtTime(0,now).linearRampToValueAtTime(1,now+(this.offset ? .15 : .65));
      source.connect(gain).connect(this.bus);
      const voice={source,gain,start:now-this.offset};
      source.onended=()=>this.release(voice);
      source.start(now,this.offset);
      this.voice=voice;
    } catch (error) { this.error=error; }
  }
  async load(id) {
    try {
      const response=await fetch(tracks[id].url);
      if (!response.ok || response.status===204) throw Error('Music unavailable ('+response.status+')');
      const buffer=await this.context.decodeAudioData(await response.arrayBuffer());
      this.buffers.set(id,buffer);
      this.buffer=buffer;
      this.loaded=id;
    } catch (error) {
      if (this.track===id) this.error=error;
    } finally {
      this.loading=null;
      // The room may have changed, paused or closed while decoding.
      this.sync();
    }
  }
  release(voice) {
    voice.source.onended=null;
    voice.source.disconnect();
    voice.gain.disconnect();
    if (voice===this.voice) {
      this.voice=null;
      this.sync();
    }
  }
  fade(seconds) {
    const voice=this.voice;
    if (!voice || voice.ending && seconds) return;
    const now=this.context.currentTime;
    if (this.context.state!=='running') seconds=0;
    const end=now+seconds;
    const level=voice.gain.gain;
    if (level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(now);
    else {
      const value=level.value;
      level.cancelScheduledValues(now);
      level.setValueAtTime(value,now);
    }
    level.linearRampToValueAtTime(0,end);
    voice.ending=true;
    this.offset=(end-voice.start)%voice.source.loopEnd;
    voice.source.stop(end);
    // A suspended device cannot deliver onended until it resumes.
    if (!seconds) this.release(voice);
  }
  pause(immediate=false) {
    this.paused=true;
    this.fade(immediate ? 0 : .09);
  }
  resume() {
    this.paused=false;
    this.sync();
  }
  stop() {
    this.track=null;
    this.fade(.26);
    this.offset=0;
    this.error=null;
  }
}
