import test from 'node:test';
import assert from 'node:assert/strict';
import {ScoreRun} from '../js/engine/scoring.js';
import {scoreRules} from '../js/data/scoring.js';
import {Fighter} from '../js/entities/fighter.js';
import {arena} from '../js/entities/sandbox.js';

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
});
