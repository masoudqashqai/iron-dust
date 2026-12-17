import {survival} from '../engine/survival.js';
import {buttonList,menuButton} from '../engine/ui.js';

// Pointer controls belong to the development room only. No gameplay key
// is reserved for damage, recovery, or advancing the streak.
export function testPanel(stage,players,training,range,field,audio) {
  const toggle=stage.querySelector('.survival-toggle');
  const panel=stage.querySelector('.survival-dev');
  const score=range.score;
  let selected=0;
  const rows=[
    [['hit','−1 HP'],['heavy','−2 HP'],['critical','Set 1 HP'],['heal','Full HP']],
    [['less','− Life'],['more','+ Life'],['lives','Lives ×'+survival.startLives],['death','Death']],
    [['health','Drop H'],['life','Drop 1UP'],['tier','Next crown'],['reset','Reset P1']],
    [['training','Live fire'],['streak','Dummy streak'],['over','Game over']],
  ];
  const practice=[
    [['crusher','Boss 1'],['behemoth','Boss 2'],['doomsday','DD final']],
    [['deathless','Deathless stage'],['finish','Finish + lives']],
  ];
  const bonuses=new Set(practice.flat().map(([key])=>key));
  const btn=([id,text])=>'<button type="button" data-test="'+id+'">'+text+'</button>';
  const buttons=list=>list.map(row=>'<div>'+row.map(btn).join('')+'</div>').join('');
  panel.innerHTML='<header><strong>Survival test</strong>'+
    players.map((a,i)=>btn(['p'+(i+1),a.tag+' · '+(a.id==='id-01'?'ID':'BL')])).join('')+
    btn(['close','×'])+'</header>'+buttons(rows)+
    '<h3>Practice score <small>Once per run</small></h3>'+buttons(practice)+
    '<output></output>';
  const items=Object.fromEntries([...panel.querySelectorAll('button')].map(b=>[b.dataset.test,b]));
  const show=open=>{
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-pressed',String(open));
  };
  const refresh=()=>{
    if(panel.hidden)return;
    for(const [id,value] of [['training',training.enabled],['streak',range.countStreak],
      ['p1',selected===0],['p2',selected===1]]) {
      const button=items[id];
      if(button && button.getAttribute('aria-pressed')!==String(value))button.setAttribute('aria-pressed',String(value));
    }
    const v=players[selected].vitals;
    const label='Reset '+players[selected].tag;
    if(items.reset.textContent!==label)items.reset.textContent=label;
    const next=v.nextTier;
    const text=players[selected].tag+'  /  '+(!v.active ? v.phase : v.immunity ?
      'Guard '+v.immunity.toFixed(1)+' s' : 'Ready')+(v.active?'  ·  '+(next?'Next at '+next.at:'All crowns earned'):'');
    const status=panel.querySelector('output');
    if(status.textContent!==text)status.textContent=text;
    for(const [id,button] of Object.entries(items)) {
      const disabled=!(id==='close'||id==='reset'||id==='over'||id==='training'||id==='streak'||id==='p1'||id==='p2') &&
        (!v.active || (id==='tier'&&!next) || (bonuses.has(id)&&!score.canPractice(id)));
      if(button.disabled!==disabled)button.disabled=disabled;
    }
  };
  const reset=a=>{
    if(!a.vitals.active){
      const point=a.findSpawn();
      if(!point)return;
      a.x=point.x;
      a.resetPose(point.support);
      a.blockHeldFire=true;
    }
    a.vitals.reset();
  };
  const lethal=a=>a.vitals.damage({category:'hazard',amount:a.vitals.hp,bypass:true});
  panel.onclick=e=>{
    const id=e.target.dataset.test;
    if(!id)return;
    const a=players[selected],v=a.vitals;
    if (!['p1','p2','close'].includes(id)) score.developerUsed=true;
    const direction=a.direction==='right'?-1:1;
    switch(id){
      case 'p1': selected=0;break;
      case 'p2': selected=1;break;
      case 'close': show(false);break;
      case 'hit': case 'heavy': v.damage({category:id==='hit'?'projectile':'heavy',direction});break;
      case 'critical': v.damage({category:'hazard',amount:v.hp-1,bypass:true,direction});break;
      case 'heal': v.heal(v.maxHP);break;
      case 'death': lethal(a);break;
      case 'less': v.setLives(v.lives-1);break;
      case 'more': v.extraLife();break;
      case 'lives': v.setLives(survival.startLives);break;
      case 'health': case 'life': field.spawn(id==='health'?'H':'1UP',a.x,a.y-94);break;
      case 'tier': {
        const next=v.nextTier;
        if(next && v.active)while(v.streak<next.at)v.takedown();
        break;
      }
      case 'training': training.enabled=!training.enabled;break;
      case 'streak': range.countStreak=!range.countStreak;break;
      case 'reset': reset(a);break;
      case 'crusher': case 'behemoth': case 'doomsday': case 'deathless': case 'finish':
        if (score.practiceBonus(id,selected)) audio?.ui('notice');
        break;
      case 'over':
        show(false);
        for(const actor of players){
          if(actor.vitals.phase==='eliminated')continue;
          if(!actor.vitals.active)reset(actor);
          actor.vitals.setLives(1);
          lethal(actor);
        }
        break;
    }
    refresh();
  };
  show(false);
  toggle.onclick=()=>{show(panel.hidden);refresh()};
  return {refresh,close:()=>show(false)};
}

export function gameOver(stage,players,score,retry,menu,audio) {
  const scores=players.map((a,i)=>'<div><strong>'+a.tag+' · '+(a.id==='id-01'?'ID':'BL')+
    '</strong><span>'+a.kills+' TAKEDOWNS</span><span>'+a.damage+' DAMAGE</span><span>'+
    score.players[i].score+' PTS</span></div>').join('');
  stage.insertAdjacentHTML('beforeend',`<div class="overlay game-over" role="dialog" aria-modal="true" aria-labelledby="outcome">
    <article><div class="terminal-mark">Iron Dust &nbsp; / &nbsp; End of run</div>
    <h2 id="outcome">Game <span>Over</span></h2>
    <div class="run-totals">${scores}</div>
    <p class="final-score">Practice score · ${score.mode==='coop'?'Team ':''}${score.teamScore}</p>
    <div class="pause-list">${menuButton('Retry')}${menuButton('Main menu')}</div></article></div>`);
  const overlay=stage.querySelector('.game-over');
  const list=buttonList(overlay,'.menu-item',i=>{
    audio?.ui(i===0?'confirm':'back');
    if (i===0) retry();
    else menu();
  },0,()=>audio?.ui('nav'));
  overlay.querySelector('button').focus({preventScroll:true});
  return list;
}
