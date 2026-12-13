import {decodeBank} from '../js/engine/audio.js?v=2.7.2';
import {sounds} from '../js/data/sounds.js?v=2.7.2';
import {weaponFor} from '../js/data/weapons.js?v=2.7.2';

const $=id=>document.getElementById(id);
const status=$('status'), level=$('level'), volume=$('volume');
const players=['id-01','black-lotus'];
const bursts=new Set(['gatling','hmg','smg']);
const sources=new Set();
let context,master,banks,heroes,session=0,timer;

async function json(url) {
  const response=await fetch(url,{cache:'no-cache'});
  if(!response.ok) throw Error(url);
  return response.json();
}

function stop() {
  session++;
  clearTimeout(timer);
  for(const node of sources) node.stop();
  sources.clear();
  document.querySelector('.playing')?.classList.remove('playing');
  status.textContent='Ready';
}

function voice(bank,key,t,hold=0) {
  const clips=bank.samples.get(key), index=bank.next[key] ?? 0;
  bank.next[key]=(index+1)%clips.length;
  const src=context.createBufferSource(), gain=context.createGain();
  src.buffer=clips[index];
  // Center pan uses the same equal-power gain as the game.
  const amplitude=bank.gains[key]*Math.SQRT1_2;
  gain.gain.value=amplitude;
  src.connect(gain).connect(master);
  if(hold) {
    src.loop=true;
    const rate=level.value==='2'?1.12:1;
    src.playbackRate.setValueAtTime(rate*.45,t).linearRampToValueAtTime(rate,t+.15);
    gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(amplitude,t+.085)
      .setValueAtTime(amplitude,t+hold).linearRampToValueAtTime(0,t+hold+.045);
  }
  sources.add(src);
  src.onended=()=>{ sources.delete(src); src.disconnect(); gain.disconnect(); };
  src.start(t);
  if(hold) src.stop(t+hold+.045);
  return hold ? hold+.045 : src.buffer.duration;
}

function schedule(bank,weapon,t) {
  const {id,roundsPerSecond:hz}=weapon;
  const count=bursts.has(id)?Math.ceil(.58*hz):1;
  let length=0;
  for(let i=0;i<count;i++) {
    const dt=i/hz;
    length=dt+voice(bank,id,t+dt);
    if(weapon.level===2) length=Math.max(length,dt+voice(bank,id==='rail'?'charge':'boost',t+dt));
  }
  if(id==='gatling') {
    voice(bank,'rotor',t,count/hz);
    length=count/hz+voice(bank,'spin-down',t+count/hz);
  }
  return length;
}

async function listen(button,sequence) {
  stop();
  const token=session;
  try {
    if(!context) {
      context=new AudioContext();
      master=context.createGain();
      master.connect(context.destination);
    }
    await context.resume();
    if(token!==session) return;
    master.gain.value=volume.value/100;
    button.classList.add('playing');
    function next(i) {
      const [version,weapon]=sequence[i];
      status.textContent=version+' · '+weapon.name;
      const duration=schedule(banks[version],weapon,context.currentTime+.015);
      timer=setTimeout(()=>i+1<sequence.length?next(i+1):stop(),duration*1000+260);
    }
    next(0);
  } catch(error) {
    stop();
    status.textContent='Audio unavailable';
    console.warn(error);
  }
}

function render() {
  const roster=$('roster');
  roster.replaceChildren();
  for(const id of players) {
    const section=document.createElement('section');
    section.innerHTML='<h2>'+heroes[id].name+'</h2>';
    for(const slot of ['S','M','D','E']) {
      const w=weaponFor(heroes[id],slot,Number(level.value));
      const card=document.createElement('article');
      const detail=bursts.has(w.id)?w.roundsPerSecond+' shots/s · burst':w.id==='rocket'?'Launch only':'Single report';
      card.innerHTML='<img alt="" src="../'+w.path+'" width="'+w.size[0]*2+'">'+
        '<div><h3>'+w.name+'</h3><small>'+detail+'</small></div><div class="actions"></div>';
      for(const [key,label] of [['A','▷ A'],['B','▶ B'],['AB','A → B']]) {
        const button=document.createElement('button');
        button.textContent=label;
        button.setAttribute('aria-label',w.name+' '+label);
        if(key==='B') button.className='current';
        button.onclick=()=>listen(button,[...key].map(v=>[v,w]));
        card.lastElementChild.append(button);
      }
      section.append(card);
    }
    roster.append(section);
  }
}

try {
  const [old,now,art]=await Promise.all([json('audio-271.json'),json('../assets/audio/effects.json'),json('../js/data/assets.json')]);
  heroes=art.heroes;
  banks={
    A:{samples:await decodeBank(old),gains:old.gains,next:{}},
    B:{samples:await decodeBank(now),gains:Object.fromEntries(Object.entries(sounds).map(([k,v])=>[k,v.gain])),next:{}},
  };
  render();
  $('duet').disabled=$('blast').disabled=false;
  $('duet').onclick=()=>listen($('duet'),players.map(id=>['B',weaponFor(heroes[id],'S',Number(level.value))]));
  $('blast').onclick=()=>listen($('blast'),['A','B'].map(v=>[v,{id:'explosion',name:'Rocket impact'}]));
  $('stop').onclick=stop;
  volume.oninput=()=>master?.gain.setTargetAtTime(volume.value/100,context.currentTime,.008);
  level.onchange=()=>{stop(); render();};
  window.addEventListener('blur',stop);
  window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();stop();}});
  status.textContent='Ready';
} catch(error) {
  status.textContent='Could not load comparison';
  console.error(error);
}
