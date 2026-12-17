import {playerColors} from './range-art.js';

// The score panels live in the DOM. Only the short-lived award plates are
// painted in the translated world, at the coordinates of the defeat.
export const tierInk=['#e0eaf3','#ffcf59','#ff667e','#ff963c'];

function readout(host,tag) {
  const team=tag===null;
  const strip=document.createElement('div');
  strip.className=team?'team-score':'practice-score';
  strip.innerHTML='<span>'+(team?'Team score':tag+' · Practice score')+'</span>'+
    '<strong><i></i><span></span></strong>'+(team?'':'<em></em>');
  if (team) host.querySelector('.test-kit').after(strip);
  else host.prepend(strip);
  const zeroes=strip.querySelector('i'), digits=strip.querySelector('strong span');
  const factor=strip.querySelector('em');
  let previous,previousTier;
  return (value,tier,multiplier)=>{
    if (previous!==value) {
      previous=value;
      const text=String(value);
      digits.textContent=text;
      zeroes.textContent='0'.repeat(Math.max(0,7-text.length));
    }
    if (!team && previousTier!==tier) {
      previousTier=tier;
      strip.dataset.tier=tier;
      strip.style.setProperty('--tier',tierInk[tier]);
      factor.textContent='×'+multiplier;
    }
  };
}

function paintPoints(ctx,{points,x,y,age,tier,player}) {
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y-38*age));
  ctx.globalAlpha=Math.min(1,(.82-age)*4);
  ctx.font='italic 800 18px "Barlow Arcade", sans-serif';
  ctx.textAlign='center';
  const text='+'+points, half=Math.ceil(ctx.measureText(text).width/2)+7;
  ctx.fillStyle=tier===2?'#480f25':'#0a111d';
  ctx.fillRect(-half,-12,2*half,21);
  ctx.fillStyle=playerColors[player] || '#eee6cc';
  ctx.fillRect(-half,-12,3,21);
  ctx.fillStyle=tierInk[tier];
  ctx.fillText(text,1,5);
  ctx.restore();
}

export function scoreDisplay(stage,run,view) {
  const panels=stage.querySelectorAll('.range-stats>[data-fighter]');
  const update=run.players.map(({fighter},i)=>readout(panels[i],fighter.tag));
  stage.querySelector('.team-score')?.remove();
  const team=run.mode==='coop' && readout(stage,null);
  let awards=[];
  run.onAward=({points,player,tier,at})=>{
    // Simulated awards have no victim. Put them beside a visible participant
    // so the live crown can still be read, then keep the resulting world point.
    const owner=run.players[player] ?? run.players.find(p=>p.fighter.vitals.active) ?? run.players[0];
    const actor=owner.fighter;
    const offset=actor.x<view.x+view.width/2 ? 110 : -110;
    const {x,y}=at || {x:actor.x+offset,y:Math.max(106,actor.y-(player===null?139:88))};
    // Merge tightly grouped awards without conflating co-op ownership.
    const recent=awards.find(a=>a.player===player && a.tier===tier && a.age<.14 &&
      Math.abs(a.x-x)<52 && Math.abs(a.y-y)<30);
    if (recent) recent.points+=points;
    else awards.push({points,player,tier,x,y,age:0});
    if (awards.length>6) awards.shift();
  };
  return {
    draw(ctx,dt,live) {
      awards=live ? awards.filter(a=>(a.age+=dt)<.82) : [];
      for (const award of awards) paintPoints(ctx,award);
    },
    refresh() {
      update.forEach((show,i)=>show(run.players[i].score,run.tier(i),run.multiplier(i)));
      if (team) team(run.teamScore);
    },
  };
}
