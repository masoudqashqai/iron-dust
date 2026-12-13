import assert from 'node:assert/strict';
import {boot,call,ev,stop,frame,tap,keys,room,wait} from './browser.mjs';

// Observe successful voice starts inside this isolated Chrome tab only.
async function observe() {
  const {AudioManager}=await import('./js/engine/audio.js');
  const proto=AudioManager.prototype, unlock=proto.unlock, play=proto.play;
  window.logSfx=[];
  window.peakVoices=0;
  proto.unlock=function(){
    window.mix=this;
    unlock.call(this);
  };
  proto.play=function(name,options){
    const voice=play.call(this,name,options);
    if (voice) logSfx.push([name,voice.player]);
    window.peakVoices=Math.max(peakVoices,this.voices.size);
    return voice;
  };
  window.countSfx=name=>logSfx.filter(([key])=>key===name).length;
  window.worldVoices=()=>[...mix.voices].filter(v=>!v.ui).map(v=>v.name);
  window.chooseSlot=(player,category)=>document.querySelector(
    '.test-kit [data-player="'+player+'"][data-category="'+category+'"]').click();
}
const press=async (...codes)=>{for(const code of codes)await tap(code);};
const fire=['KeyH','Numpad4'];
const settings='[...document.querySelectorAll(".settings input")].map(s=>s.valueAsNumber)';
await boot();
try {
  await ev('('+observe+')()');
  assert.equal(await ev('window.mix===undefined'),true);
  await tap('ArrowDown');
  await ev('mix.ready');
  for(let i=0;i<30 && !await ev('mix.context.state==="running"');i++)await wait(30);
  assert.deepEqual(await ev('[mix.context.state,mix.bank.size]'),['running',53]);
  await press('ArrowDown','Enter','ArrowDown','ArrowDown','ArrowDown','ArrowLeft','ArrowDown','ArrowLeft');
  assert.deepEqual(await ev(settings),[75,80]);
  await press('ArrowDown','Enter');
  assert.deepEqual(await ev('[mix.prefs.mute,mix.voices.size]'),[true,0]);
  await tap('Enter');
  await wait(90);
  assert.deepEqual(await ev('[mix.master.gain.value,mix.effects.gain.value].map(n=>Math.round(n*100))'),[75,80]);
  await tap('Escape');
  console.log('Gesture unlock, sound bank, volume buses and mute passed');

  await room(true);
  await ev('chooseSlot(1,"M");window.meter=mix.context.createAnalyser();meter.fftSize=16384;mix.master.connect(meter);logSfx.length=0');
  await keys(fire);
  await frame(30);
  await wait(55);
  assert.ok(await ev('countSfx("rotor")===1 && countSfx("gatling")>=5 && countSfx("smg")>=6'));
  assert.ok(await ev('countSfx("gatling")+countSfx("smg")===fired.length'));
  assert.ok(await ev('(()=>{const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return a.some(n=>Math.abs(n)>.01)})()'));
  await keys(fire,false);
  await frame(2);
  assert.equal(await ev('countSfx("spin-down")'),1);
  await wait(380);
  assert.deepEqual(await ev('worldVoices()'),[]);
  await keys(fire);
  await frame(7);
  await tap('Escape');
  assert.deepEqual(await ev('worldVoices()'),[]);
  await keys(fire,false);
  await tap('Escape');
  await frame(4);
  assert.ok(await ev('countSfx("pause")===1 && countSfx("resume")===1 && worldVoices().length===0'));
  await keys(fire);
  await frame(7);
  assert.ok(await ev('worldVoices().includes("rotor")'));
  await ev('window.dispatchEvent(new Event("blur"))');
  assert.ok(await ev('mix.inactive && !mix.voices.size && !!document.querySelector(".overlay")'));
  await keys(fire,false);
  await tap('Escape');
  for(let i=0;i<30 && !await ev('mix.context.state==="running"');i++)await wait(30);
  await frame(7);
  assert.ok(await ev('!mix.inactive && mix.context.state==="running" && !worldVoices().includes("rotor")'));
  await ev('chooseSlot(0,"S");chooseSlot(1,"S")');
  // The new loadout retains the last shot's age until its cooldown expires.
  await frame(30);
  await keys(fire);
  await frame(5);
  await keys(fire,false);
  assert.deepEqual(await ev('[countSfx("heavy-shotgun"),countSfx("sawed-off"),peakVoices<=20]'),[1,1,true]);
  console.log('Co-op output signal, held fire, release, pause, blur, resume and both shotguns passed');

  // Hold a single target still so both players can fire at the same time.
  await ev(`rng.targets=[{...rng.targets[0],x:870,home:870,hp:100}];
    chooseSlot(0,'E');chooseSlot(1,'M');
    document.querySelectorAll('.test-kit [data-level="2"]').forEach(button=>button.click())`);
  await frame(42);
  const shots=await ev('fired.length'),smg=await ev('countSfx("smg")');
  await keys(fire);
  await frame(12);
  await keys(fire,false);
  assert.deepEqual(await ev('[countSfx("rocket"),countSfx("explosion"),rng.shots.find(s=>s.weapon.id==="rocket")?.speed]'),[1,0,630]);
  const rounds=await ev('fired.length')-shots;
  assert.ok(rounds>1);
  assert.equal(await ev('countSfx("smg")')-smg,rounds-1);
  await frame(27);
  assert.deepEqual(await ev('[countSfx("explosion"),rng.blasts.length,rng.blasts[0]?.weapon.level]'),[1,1,2]);
  console.log('Co-op rocket launch, SMG burst and one detonation on contact passed');

  await ev('chooseSlot(0,"D")');
  await keys(['KeyH']);
  await frame(7);
  assert.ok(await ev('worldVoices().includes("rotor")'));
  await ev('document.querySelector(".survival-toggle").click();window.dev=id=>document.querySelector("[data-test="+id+"]").click();dev("tier");dev("hit");dev("death")');
  assert.ok(await ev('!worldVoices().includes("rotor")'));
  await frame(48,1000/30);
  await keys(['KeyH'],false);
  assert.ok(await ev('!worldVoices().includes("rotor")'));
  assert.ok(await ev('["golden","id-hurt","id-death","id-respawn"].every(k=>countSfx(k)===1)'));
  await ev('dev("over")');
  await frame(36,1000/30);
  assert.equal(await ev('countSfx("game-over")'),1);
  assert.deepEqual(await ev('worldVoices()'),['game-over']);
  await press('ArrowDown','Enter','ArrowDown','ArrowDown','Enter');
  await ev('document.querySelector("[data-pref=mute]").click()');
  await call('Page.reload',{ignoreCache:true});
  for(let i=0;i<80 && !await ev('document.querySelector("#screen")?.dataset.scene==="menu"');i++)await wait(50);
  await press('ArrowDown','ArrowDown','Enter');
  assert.deepEqual(await ev(settings),[75,80]);
  assert.equal(await ev('document.querySelector("[data-pref=mute]").getAttribute("aria-pressed")'),'true');
  console.log('Crown, damage, death, respawn, game over and settings after reload passed');
} finally {
  await stop();
}
