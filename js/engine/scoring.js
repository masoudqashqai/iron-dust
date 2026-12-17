import {scoreRules} from '../data/scoring.js';

// Plain HTTP development hosts may expose getRandomValues without randomUUID.
const localId=()=>crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');

// Keep this instance across chapters and stages. Only a new run gets fresh
// totals and a new set of eligible encounters. The sandbox defaults to practice.
export class ScoreRun {
  constructor(fighters,{practice=true,rules=scoreRules,runId=localId()}={}) {
    this.runId=runId;
    this.rules=rules;
    this.practice=practice;
    this.developerUsed=false;
    this.mode=fighters.length===2 ? 'coop' : 'solo';
    this.players=fighters.map((fighter,i)=>{
      if (fighter.player!==i) throw new Error('Expected participants in player order');
      fighter.vitals.subscribe(({type})=>{
        if (type==='death') this.recordDeath(i);
        if (type==='streak') this.recordStreak(i);
      });
      return { fighter, score:0, takedowns:0, bosses:0, deaths:0, bestStreak:0 };
    });
    this.sharedBonus=0;
    this.rewards=new Set();
    this.completed=[];
    this.campaignComplete=false;
    this.beginStage(1);
  }
  get teamScore() {
    return this.players.reduce((sum,p)=>sum+p.score,this.sharedBonus);
  }
  // A new body receives the same Vitals in its constructor, then the loadout.
  replaceFighter(fighter) {
    const p=this.players[fighter.player];
    if (p.fighter.vitals!==fighter.vitals) throw new Error('Preserve run vitals');
    fighter.equip(p.fighter.category,p.fighter.level);
    p.fighter=fighter;
  }
  beginStage(number) {
    if (this.stage || number!==this.completed.length+1 || number>this.rules.stages) return false;
    this.stage={number,start:this.teamScore,players:this.players.map(({fighter,score,takedowns})=>({
      start:score, initialKills:takedowns, deaths:0, bossReward:0, bestStreak:fighter.vitals.streak,
    }))};
    return true;
  }
  recordDeath(player) {
    if (!this.stage) return;
    this.players[player].deaths++;
    this.stage.players[player].deaths++;
  }
  recordStreak(player) {
    if (!this.stage) return;
    const p=this.players[player], stage=this.stage.players[player];
    const streak=p.fighter.vitals.streak;
    p.bestStreak=Math.max(p.bestStreak,streak);
    stage.bestStreak=Math.max(stage.bestStreak,streak);
  }
  tier(player) {
    return this.players[player].fighter.vitals.tier;
  }
  multiplier(player) {
    return this.rules.multipliers[this.tier(player)];
  }
  // One event for the final defeat, never a hit. Campaign IDs must be stable
  // across retries of the same encounter within a run, including respawns.
  defeat({player,life,id,source,eligible,archetype,phase=1,countStreak=true,at}) {
    if (source==='developer') this.developerUsed=true;
    const p=this.players[player], rules=this.rules;
    const sources=rules.sources[this.practice?'practice':'campaign'];
    if (!this.stage || !p || eligible!==true || !sources.includes(source) ||
        typeof id!=='string' || !id) return null;
    const boss=rules.bosses[archetype];
    const base=boss ? boss.points : rules.enemies[archetype];
    if (!Number.isSafeInteger(base) || base<=0 || (boss && phase!==boss.finalPhase)) return null;
    const key=boss ? 'boss/'+archetype : 'enemy/'+this.stage.number+'/'+id;
    if (this.rewards.has(key)) return null;
    this.rewards.add(key);

    // Late shots retain ownership. They cannot borrow a new life's bonuses
    // or build its streak. The milestone defeat uses the previous tier.
    const v=p.fighter.vitals;
    const current=v.active && life===v.life;
    const tier=current ? this.tier(player) : 0;
    const multiplier=rules.multipliers[tier];
    const points=rules.round(base*multiplier);
    if (boss) {
      p.bosses++;
      this.stage.players[player].bossReward+=points;
    } else p.takedowns++;
    p.score+=points;
    if (current && countStreak) v.takedown();
    this.recordStreak(player);
    const event={type:boss?'boss':'enemy',player,archetype,points,tier,multiplier,at};
    this.onAward?.(event);
    return event;
  }
  // Solo owns the fixed award. In co-op it enters the team total once,
  // while each remaining life belongs to its individual player.
  #bonus(key,points,player=this.mode==='solo'?0:null) {
    if (this.rewards.has(key) || !points) return 0;
    this.rewards.add(key);
    if (player===null) this.sharedBonus+=points;
    else this.players[player].score+=points;
    this.onAward?.({type:'bonus',key,player,points,tier:0});
    return points;
  }
  #deathless() {
    if (this.stage.players.some(p=>p.deaths)) return 0;
    return this.#bonus('deathless/'+this.stage.number,this.rules.bonuses.deathless);
  }
  #finishAwards() {
    const {campaign,life}=this.rules.bonuses;
    let total=this.#bonus('campaign',campaign);
    for (const [i,p] of this.players.entries()) {
      total+=this.#bonus('life/'+i,p.fighter.vitals.lives*life,i);
    }
    return total;
  }
  completeStage(number) {
    if (!this.stage || number!==this.stage.number) return null;
    const deathless=this.#deathless();
    const summary={number,deathless,earned:this.teamScore-this.stage.start,total:this.teamScore,
      players:this.players.map(({fighter,score,takedowns},i)=>{
        const s=this.stage.players[i];
        return {player:i,character:fighter.id,earned:score-s.start,total:score,
          takedowns:takedowns-s.initialKills,bossReward:s.bossReward,bestStreak:s.bestStreak,
          deaths:s.deaths,remainingLives:fighter.vitals.lives};
      })};
    this.completed.push(summary);
    this.stage=null;
    return summary;
  }
  completeCampaign() {
    if (this.campaignComplete || this.completed.length!==this.rules.stages) return 0;
    this.campaignComplete=true;
    return this.#finishAwards();
  }
  // Exercise each award once without ending the practice session.
  canPractice(kind) {
    if (!this.practice || !this.stage) return false;
    if (kind==='deathless') return !this.rewards.has('deathless/'+this.stage.number) &&
      !this.stage.players.some(p=>p.deaths);
    if (kind==='finish') return !this.rewards.has('campaign');
    return Object.hasOwn(this.rules.bosses,kind) && !this.rewards.has('boss/'+kind);
  }
  practiceBonus(kind,player=0) {
    if (!this.canPractice(kind)) return 0;
    this.developerUsed=true;
    if (kind==='deathless') return this.#deathless();
    if (kind==='finish') return this.#finishAwards();
    const v=this.players[player].fighter.vitals;
    if (!v.active) return 0;
    return this.defeat({source:'developer',id:kind,eligible:true,archetype:kind,
      phase:this.rules.bosses[kind].finalPhase,player,life:v.life}).points;
  }
  // Local metadata for a future verifier. Authentication and the score must
  // both be validated outside the browser before accepting any record.
  result({authenticated=false}={}) {
    const ended=this.campaignComplete || this.players.every(p=>p.fighter.vitals.phase==='eliminated');
    return {
      runId:this.runId, rulesVersion:this.rules.version, mode:this.mode, practice:this.practice,
      developerUsed:this.developerUsed,
      rankedEligible:authenticated===true && ended && !this.practice && !this.developerUsed &&
        !this.players.some(p=>p.fighter.cpu),
      teamScore:this.teamScore,sharedBonus:this.sharedBonus,stagesCompleted:this.completed.length,
      campaignComplete:this.campaignComplete,stages:structuredClone(this.completed),
      players:this.players.map(({fighter,...stats},i)=>{
        const v=fighter.vitals;
        const deathsPerStage=this.completed.map(s=>s.players[i].deaths);
        if (this.stage) deathsPerStage.push(this.stage.players[i].deaths);
        return {...stats,player:i,...(fighter.cpu ? {cpu:true} : {}),character:fighter.id,weapon:fighter.category,level:fighter.level,
          streak:v.streak,multiplier:this.multiplier(i),remainingLives:v.lives,maxHP:v.maxHP,deathsPerStage};
      }),
    };
  }
}
