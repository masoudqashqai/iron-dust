import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ScoreRun} from '../js/engine/scoring.js';
import {scoreRules} from '../js/data/scoring.js';
import {Fighter} from '../js/entities/fighter.js';
import {arena, Range} from '../js/entities/sandbox.js';

const {heroes}=JSON.parse(readFileSync(new URL('../js/data/assets.json',import.meta.url)));

function session({coop=false,practice=false,rules=scoreRules}={}) {
  const actors=[new Fighter('id-01',0,448,arena)];
  if (coop) actors.push(new Fighter('black-lotus',1,581,arena));
  const run=new ScoreRun(actors,{practice,rules});
  let serial=0;
  const kill=(archetype,player=0,extra={})=>run.defeat({
    archetype,player,life:actors[player].vitals.life,id:'unit'+ ++serial,
    source:practice?'training':'campaign',eligible:true,...extra,
  });
  return {run,actors,kill};
}

test('archetypes retain value, duplicate encounters and partial bosses never pay twice',()=>{
  const {run,kill}=session();
  assert.deepEqual([...'ABCDEF'].map(k=>kill(k).points),[100,200,300,400,500,600]);
  assert.equal(kill('F',0,{id:'unit1'}),null);
  assert.equal(kill('crusher').points,2000);
  assert.equal(run.completeStage(1).players[0].bossReward,2000);
  assert.equal(run.completeStage(1),null);
  assert.equal(run.beginStage(1),false);
  assert.ok(run.beginStage(2));
  assert.equal(kill('A').points,100);
  assert.equal(kill('behemoth').points,3500);
  run.completeStage(2);
  run.beginStage(3);
  assert.equal(kill('doomsday'),null);
  assert.equal(kill('doomsday',0,{phase:2}).points,5000);
  assert.equal(kill('doomsday',0,{phase:2}),null);
  assert.equal(run.players[0].bosses,3);
  assert.equal(run.completeCampaign(),0);
  run.completeStage(3);
  assert.equal(run.completeCampaign(),8000);
  assert.equal(run.completeCampaign(),0);
  const result=JSON.parse(JSON.stringify(run.result({authenticated:true})));
  assert.equal(result.teamScore,2100+100+10500+6000+8000);
  assert.ok(result.campaignComplete && result.rankedEligible);
  assert.equal(result.stagesCompleted,3);
  assert.equal(run.result().rankedEligible,false);
});

test('practice and developer actions cannot produce ranked records, even with authentication',()=>{
  const rules={...scoreRules,stages:1};
  for(const practice of [true,false]) {
    const {run,kill}=session({practice,rules});
    assert.equal(kill('A',0,{source:'environment'}),null);
    assert.equal(kill('A',0,{eligible:false}),null);
    assert.equal(kill('A',0,{source:practice?'campaign':'training'}),null);
    assert.equal(kill('A',0,{source:'developer'})?.points,practice?100:undefined);
    run.completeStage(1);
    run.completeCampaign();
    assert.equal(run.result({authenticated:true}).rankedEligible,false);
    assert.equal(run.result().developerUsed,true);
  }
  const {run}=session({practice:true,rules});
  run.completeStage(1);
  run.completeCampaign();
  assert.equal(run.result({authenticated:true}).rankedEligible,false);
  const fresh=new ScoreRun([new Fighter('id-01',0,448,arena)]);
  assert.ok(fresh.practice && fresh.runId!==run.runId && fresh.teamScore===0);
  assert.throws(()=>new Range(session().run),/practice/);
});

test('milestones pay the old multiplier, health and the next defeat use the new tier',()=>{
  const {run,actors:[id,bl],kill}=session({coop:true});
  for (const [milestone,before,after,hp] of [[15,1,1.5,14],[30,1.5,2,16],[50,2,3,19]]) {
    for (const fighter of [id,bl]) {
      const {player,vitals:v}=fighter;
      while (v.streak<milestone-1) kill('A',player);
      assert.equal(kill('F',player).points,600*before);
      assert.deepEqual([v.hp,v.maxHP,run.multiplier(player)],[hp-2*player,hp-2*player,after]);
      assert.equal(kill('F',player).points,600*after);
    }
  }
  assert.equal(kill('doomsday',1,{phase:2}).points,15000);
  assert.equal(kill('doomsday',0,{phase:2}),null);
  const total=run.teamScore;
  assert.ok(id.vitals.damage());
  assert.equal(run.teamScore,total);
  id.vitals.damage({amount:100,bypass:true});
  assert.deepEqual([run.teamScore,run.multiplier(0),run.multiplier(1)],[total,1,3]);
  assert.deepEqual([id.vitals.streak,id.vitals.maxHP,bl.vitals.streak,bl.vitals.maxHP],[0,12,52,17]);
  assert.equal(run.players[0].bestStreak,51);
  assert.equal(run.completeStage(1).deathless,0);
});

test('stage carryover keeps the loadout and streak, fixed co-op awards are shared once',()=>{
  const {run,actors:[id,bl],kill}=session({coop:true,rules:{...scoreRules,stages:2}});
  id.equip('M',2);
  for(let i=0;i<50;i++)kill('B');
  bl.vitals.setLives(4);
  const first=run.completeStage(1);
  assert.equal(first.deathless,2000);
  assert.equal(first.total,first.players[0].earned+2000);
  assert.equal(run.completeStage(1),null);
  const body=new Fighter(id.id,0,500,arena,id.vitals);
  run.replaceFighter(body);
  run.beginStage(2);
  assert.deepEqual([body.category,body.level,body.vitals.maxHP,run.multiplier(0)],['M',2,19,3]);
  assert.equal(kill('A').points,300);
  bl.vitals.damage({amount:10});
  const second=run.completeStage(2);
  assert.deepEqual([second.earned,second.deathless],[300,0]);
  assert.equal(run.completeCampaign(),11000);
  const result=run.result();
  assert.deepEqual(result.players[1].deathsPerStage,[0,1]);
  assert.equal(result.sharedBonus,7000);
  assert.equal(result.teamScore,result.players[0].score+result.players[1].score+7000);
  assert.equal(result.teamScore,first.total+300+11000);
});

test('final hit owns the points, a new target life can pay again, pellets cannot double pay',()=>{
  const {run,actors:[id,bl]}=session({coop:true,practice:true});
  const r=new Range(run), target=r.targets[3];
  const fire=(p,x,dx)=>r.launch(p,{x,y:480,dx,dy:0},p.getWeapon(heroes[p.id]));
  id.equip('E',2);
  bl.equip('E');
  fire(id,285,1); fire(bl,388,-1); r.update(.12);
  assert.deepEqual(run.players.map(p=>p.score),[100,0]);
  assert.deepEqual([id.damage,bl.damage],[6,4]);
  r.update(1.8);
  bl.equip('S',2);
  fire(bl,388,-1); r.update(.15);
  assert.equal(target.hp,0);
  assert.deepEqual(run.players.map(p=>p.takedowns),[1,1]);
  assert.equal(run.teamScore,200);
});

test('piercing rail and rocket splash each credit distinct victims exactly once',()=>{
  for(const player of [0,1]) {
    const {run,actors}=session({coop:true,practice:true});
    const r=new Range(run), actor=actors[player];
    for(const t of r.targets)if(t.cluster)t.hp=1;
    actor.equip('E',2);
    r.launch(actor,{x:1600,y:240,dx:1,dy:0},actor.getWeapon(heroes[actor.id]));
    r.update(.2);
    assert.equal(run.teamScore,900);
    assert.equal(run.players[player].score,900);
    assert.equal(actor.vitals.streak,2);
  }
});

test('an old rocket retains ownership but cannot borrow a new life’s multiplier or add streak',()=>{
  const {run,actors:[id],kill}=session({practice:true});
  const r=new Range(run);
  r.targets[7].hp=1;
  id.equip('E');
  r.launch(id,{x:1360,y:480,dx:1,dy:0},id.getWeapon(heroes[id.id]));
  id.vitals.damage({amount:12});
  id.vitals.advance(1.5);
  id.vitals.respawn();
  for(let i=0;i<15;i++)kill('A');
  r.update(2.1);
  assert.deepEqual([run.teamScore,id.vitals.streak,run.players[0].deaths],[2100,15,1]);
  assert.equal(run.practiceBonus('deathless'),0);
  assert.equal(run.practiceBonus('finish'),7000);
  assert.equal(run.practiceBonus('finish'),0);
});
