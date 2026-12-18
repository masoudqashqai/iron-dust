import {url} from '../engine/art.js';
import {ready,SteelButton} from '../engine/forged.js';
import {controlsPanel} from './room.js';
import {coverMotion} from './cover.js';

export const menuReady=ready;
const lists={
  main:['START GAME','OPTIONS','CREDITS'],
  modes:['SOLO','LOCAL CO-OP','CPU CO-OP','BACK'],
  options:['CONTROLS','AUDIO','SETUP','BACK'],
  audio:['MUSIC','MUSIC VOLUME','SFX VOLUME','BACK'],
  credits:['BACK'], setup:['BACK'], controls:['BACK'],
};
const headings={modes:'Select mode',options:'Options',audio:'Audio'};
const routes={'START GAME':'modes',OPTIONS:'options',CREDITS:'credits',
  CONTROLS:'controls',AUDIO:'audio',SETUP:'setup'};
const mainRows=[[746,325,374,80],[789,408,323,63],[789,475,323,63]];
const [startX,startY,startW,startH]=mainRows[0];
function layout(level) {
  if(level==='main')return mainRows;
  if(level==='controls'||level==='credits'||level==='setup')return [[659,550,323,63]];
  const rows=lists[level].length;
  const w=level==='audio'?379:350,h=mainRows[1][3];
  const top=startY+(startH-h)/2;
  const pitch=Math.min(66,Math.round((648-60-top-h)/Math.max(1,rows-1)));
  return Array.from({length:rows},(_,i)=>[startX+startW-w,top+i*pitch,w,h]);
}
const audioKeys=['music','musicVolume','sfxVolume'];
const setupRows=[
  ['integer','Showcase scaling',['Fit','Integer']],
  ['motion','Interface motion',['Reduced','Full']],
  ['guides','Alignment guides',['Off','On']],
  ['masterVolume','Master volume'],
  ['mute','Mute',['Off','On']]
];
const credits=`<section class="sheet part"><div class="eyebrow">Iron Dust</div><h2>Credits</h2>
  <dl>
    <dt>Art direction</dt><dd>Original IRON DUST character designs and supplied menu artwork.</dd>
    <dt>Sprites &amp; animation</dt><dd>Original pixel-art adaptations of ID-01 and Black Lotus, created with OpenAI image generation and a custom raster pipeline.</dd>
    <dt>Typography</dt><dd>Barlow Condensed by Jeremy Tribby.</dd>
    <dt>Original music</dt><dd>Rust &amp; Roses · Main Menu<br>Red Horizon · Combat Sandbox</dd>
  </dl></section>`;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export const title=app=>menu(app,true);

export function menu(app,onTitle=false){
  const {screen,prefs,audio}=app;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const motion=()=>prefs.motion && !reduced.matches;
  const tune={reflectionMs:220,intensity:1,stripeMs:46,lamp:1,distance:4,selectionMs:120,confirmMs:80,transitionMs:200,stagger:35,
    reflection:true,stripes:true,get move(){return motion()}};
  const stack=[];
  let level='main',cursor=0,buttons=[],motors=[],controls=null,dead=false,busy=false,entering=false,pointer;
  screen.innerHTML=`<section class="forged" aria-label="Iron Dust">
    <img class="cover" src="${url('assets/ui/menu-keyart.png?v=2.10.2')}" alt="IRON DUST" draggable="false">
    <canvas class="weather" width="1152" height="648" aria-hidden="true"></canvas>
    <div class="shade"></div><div class="deck"></div>
    <span class="announcement" role="status"></span></section>`;
  const root=screen.firstElementChild,deck=root.querySelector('.deck'),live=root.querySelector('.announcement');
  const weather=coverMotion(root.querySelector('.weather'),root.querySelector('.cover'));
  function resize(){root.style.transform='scale('+screen.getBoundingClientRect().width/1152+')'}
  function hints(){
    const items=[[['↑','↓'],'Select']];
    if(level==='audio'||level==='setup')items.push([['←','→'],'Adjust']);
    items.push([['Enter'],'Confirm']);
    if(stack.length)items.push([['Esc'],'Back']);
    app.hints(items);
  }
  function value(key){
    const v=prefs[key];
    return typeof v==='boolean'?(v?'ON':'OFF'):v+'%';
  }
  function sync(){
    if(level==='audio')audioKeys.forEach((key,i)=>{
      const v=value(key);
      buttons[i].querySelector('output').value=v;
      buttons[i].setAttribute('aria-label',lists.audio[i]+' '+v);
    });
    if(level==='setup')setupRows.forEach(([key,,choices],i)=>{
      const row=buttons[i];
      row.querySelector('strong').textContent=choices?choices[+prefs[key]]:value(key);
      if(choices)row.setAttribute('aria-pressed',String(prefs[key]));
      else row.querySelector('input').value=prefs[key];
    });
  }
  function adjust(i,delta){
    const key=level==='audio'?audioKeys[i]:setupRows[i][0];
    const old=prefs[key];
    if(typeof old==='boolean')prefs[key]=!old;
    else prefs[key]=Math.max(0,Math.min(100,old+5*(delta||(old===100?-20:1))));
    if(old===prefs[key])return;
    app.save();sync();audio.ui('adjust');
    live.textContent=(level==='audio'?lists.audio[i]:setupRows[i][1])+' '+value(key);
  }
  function setupPanel(){
    return `<section class="sheet part"><div class="eyebrow">Arcade setup</div><h2>Display &amp; mixer</h2>
    <div class="settings">${setupRows.map(([key,label,values],i)=>values?
      `<button class="setting" data-item="${i}">${label}<strong></strong></button>`:
      `<label class="setting" data-item="${i}">${label}<input type="range" min="0" max="100" step="5" name="${key}"><strong></strong></label>`
    ).join('')}</div></section>`;
  }
  function build(){
    motors.forEach(m=>m?.remove());motors=[];controls=null;
    const page=document.createElement('div');
    page.className='page';
    const positions=layout(level),deep=!headings[level]&&level!=='main';
    root.querySelector('.shade').classList.toggle('on',deep);
    if(level==='credits')page.innerHTML=credits;
    if(level==='setup')page.innerHTML=setupPanel();
    const bank=document.createElement('div');
    bank.className='bank';
    if(headings[level]){
      const [x,y,w]=positions[0];
      const heading=document.createElement('div');
      heading.className='section eyebrow part';
      heading.style.left=(x+w/2)+'px';heading.style.top=(y-30)+'px';
      heading.textContent=headings[level];bank.append(heading);
    }
    if(!deep){
      const y=positions[0][1]+34;
      for(const x of [846,1065]){
        const img=document.createElement('img');
        img.className='rail';img.alt='';img.src=url('assets/ui/forged/rail.png');
        img.style.cssText='left:'+(x-10)+'px;top:'+y+'px;height:'+(positions.at(-1)[1]+32-y)+'px';
        bank.append(img);
      }
    }
    positions.forEach(([x,y,w,h],j)=>{
      const b=document.createElement('button');
      b.type='button';b.tabIndex=-1;b.dataset.item=level==='setup'?setupRows.length:j;
      b.setAttribute('aria-label',lists[level][j]);
      b.className='forged-key part';
      b.dataset.home=!deep&&j===0;
      b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
      if(level==='audio'&&j<3)b.innerHTML='<span class="value"><b data-delta="-1">‹</b><output></output><b data-delta="1">›</b></span>';
      bank.append(b);
    });
    page.append(bank);deck.replaceChildren(page);
    buttons=[...page.querySelectorAll('[data-item]')];
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-current',String(i===cursor));
      if(b.classList.contains('forged-key'))motors[i]=new SteelButton(b,b.getAttribute('aria-label'),i,tune,i===cursor,b.querySelector('.value'));
    });
    if(level==='setup'){
      const slider=page.querySelector('input');
      slider.oninput=()=>{prefs.masterVolume=slider.valueAsNumber;app.save();sync()};
      slider.onchange=()=>audio.ui('adjust');
    }
    sync();hints();
    if(level==='controls'){
      controls=controlsPanel(app,page,()=>activate(true));
      const panel=page.querySelector('.range-help');
      // Share the live binding editor and move its return action onto the V4 key.
      panel.classList.add('sheet','part');
      panel.querySelector('h2').textContent='Controls';
      panel.querySelector('.resume').remove();
      panel.removeAttribute('aria-modal');
      panel.setAttribute('role','group');
      page.append(bank);
      buttons[0].tabIndex=0;
      app.hints([[['Tab'],'Select'],[['Enter'],'Rebind'],[['Esc'],'Cancel / back']]);
    }
    live.textContent=(headings[level]||level)+' '+(buttons[cursor]?.getAttribute('aria-label')||'');
  }
  function select(index,withSound=true){
    if(cursor===index)return;
    buttons[cursor].setAttribute('aria-current','false');
    motors[cursor]?.set(false);
    cursor=index;
    buttons[cursor].setAttribute('aria-current','true');
    motors[cursor]?.set(true);
    if(withSound)audio.ui('nav');
    live.textContent=buttons[cursor].getAttribute('aria-label')||buttons[cursor].textContent;
  }

  function transition(enter,reverse){
    if(!motion())return Promise.resolve();
    const duration=tune.transitionMs*(enter?1:.75);
    const x=(reverse?-1:1)*(enter?172:134);
    const parts=[...deck.querySelectorAll('.part')];
    let order=0;
    const animations=parts.map(node=>{
      const d=node.classList.contains('forged-key')?order++:0;
      const start={opacity:1,transform:'translateX(0px)'};
      const end={opacity:0,transform:'translateX('+x+'px)'};
      return node.animate(enter?[end,start]:[start,end],{
        duration,delay:enter?d*tune.stagger:0,fill:enter?'backwards':'forwards',
        easing:enter?'cubic-bezier(.15,.79,.24,1)':'cubic-bezier(.55,0,.94,.52)'
      });
    });
    for(const node of deck.querySelectorAll('.rail')){
      animations.push(node.animate(enter?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{duration,fill:enter?'backwards':'forwards'}));
    }
    // Start the whole bank on the same timeline tick, even on a slow first paint.
    const tick=document.timeline.currentTime;
    if(tick!==null)for(const a of animations)a.startTime=tick;
    const deadline=duration+(enter?Math.max(0,order-1)*tune.stagger:0);
    return Promise.race([Promise.all(animations.map(a=>a.finished.catch(()=>{}))),sleep(deadline+20)])
      .then(()=>{for(const a of animations)if(a.playState==='running')a.finish()});
  }
  async function arrival(reverse=false){
    entering=true;
    const selected=motors[cursor];
    if(selected&&motion())setTimeout(()=>{
      if(!dead&&selected===motors[cursor]&&selected.active)selected.replay();
    },cursor*tune.stagger);
    await transition(true,reverse);
    entering=false;busy=false;
  }
  function adjustable(){
    return level==='audio'&&cursor<audioKeys.length || level==='setup'&&cursor<setupRows.length;
  }
  async function activate(back=false,delta=0){
    if(busy||dead)return;
    const label=level==='setup'?(adjustable()?null:'BACK'):lists[level][cursor];
    back=back||label==='BACK';
    if(back&&!stack.length)return;
    busy=true;
    if(back&&buttons.length)select(buttons.length-1,false);
    motors[cursor]?.confirm();
    if(!back&&adjustable()){
      adjust(cursor,delta);
      await sleep(tune.confirmMs);
      busy=false;return;
    }
    audio.ui(back?'back':'confirm');
    await sleep(tune.confirmMs);
    if(dead)return;
    await transition(false,back);
    if(dead)return;
    if(back){
      ({level,cursor}=stack.pop());
    }else if(level==='modes'){
      app.go('select',label==='SOLO'?1:2,label==='CPU CO-OP');
      return;
    }else{
      stack.push({level,cursor});
      level=routes[label];cursor=0;
    }
    build();
    await arrival(back);
  }
  async function start(){
    if(!onTitle||busy||dead)return;
    busy=true;onTitle=false;
    screen.dataset.scene='menu';
    audio.unlock();
    audio.ui('final');
    audio.music.play('menu');
    const prompt=deck.querySelector('.press-start');
    if(motion())await prompt.animate([{opacity:1},{opacity:0,transform:'translateY(-8px)'}],
      {duration:160,fill:'forwards',easing:'ease-in'}).finished.catch(()=>{});
    if(dead)return;
    build();
    await arrival();
  }
  root.addEventListener('pointerdown',e=>{pointer=[e.clientX,e.clientY]});
  root.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||pointer?.[0]===e.clientX&&pointer[1]===e.clientY)return;
    pointer=[e.clientX,e.clientY];
    if(busy||onTitle||e.buttons)return;
    const b=e.target.closest('[data-item]');
    if(b)select(+b.dataset.item);
  });
  root.addEventListener('focusin',e=>{
    const row=e.target.closest('.setting');
    if(row&&!busy)select(+row.dataset.item);
  });
  root.addEventListener('click',e=>{
    if(busy||e.button!==0)return;
    if(onTitle){
      if(e.isTrusted&&!e.ctrlKey&&!e.metaKey&&!e.altKey)start();
      return;
    }
    const b=e.target.closest('[data-item]');
    if(!b||b.matches('label')||e.detail>1&&level!=='audio')return;
    select(+b.dataset.item,false);
    activate(false,Number(e.target.dataset.delta||0));
  });
  function key(e){
    if(onTitle){
      if(!e.isTrusted||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return false;
      if(e.key.length!==1&&!['Enter','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.key))return false;
      if(!e.repeat)start();
      return true;
    }
    if(controls?.capturing)return controls.key(e);
    const k=e.key;
    if(controls&&k!=='Escape'&&e.target!==buttons[0])return false;
    if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Escape','Enter',' '].includes(k))return false;
    const vertical=k==='ArrowUp'||k==='ArrowDown';
    if(busy&&!(entering&&vertical))return true;
    if(vertical){
      select((cursor+(k==='ArrowDown'?1:-1)+buttons.length)%buttons.length);
      return true;
    }
    if(k==='ArrowLeft'||k==='ArrowRight'){
      if(adjustable()){
        const name=level==='audio'?audioKeys[cursor]:setupRows[cursor][0];
        if(!e.repeat||typeof prefs[name]!=='boolean'){
          adjust(cursor,k==='ArrowRight'?1:-1);motors[cursor]?.confirm();
        }
      }
      return true;
    }
    if(!e.repeat)activate(k==='Escape');
    return true;
  }
  if(onTitle){
    app.hints([]);
    root.classList.add('opening');
    deck.innerHTML='<button class="press-start"><img src="'+url('assets/ui/forged/press-start.svg')+
      '" alt="PRESS START"><span>ANY KEY OR CLICK</span></button>';
  }else{
    busy=true;build();arrival();
  }
  return {
    get onTitle(){return onTitle},
    get capturing(){return !!controls?.capturing},
    resize,key,
    update(dt){if(!document.hidden)weather(dt,motion())},
    dispose(){
      dead=true;
      motors.forEach(m=>m?.remove());
      root.getAnimations({subtree:true}).forEach(a=>a.cancel());
    }
  };
}
