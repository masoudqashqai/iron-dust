// Keyboard-driven deck entries and exits in one continuous session per loadout.
import {boot,ev,stop,room,keys,tap,frame,reset} from './browser.mjs';
import assert from 'node:assert/strict';

const down='ArrowDown',fire='KeyW';
let held=[],sessions=0;
async function act(next,ticks=1){
  await keys(held.filter(k=>!next.includes(k)),false);
  await keys(next.filter(k=>!held.includes(k)));
  held=next;
  await frame(ticks);
  return ev('ps[0]');
}

await boot();
try{
  await room(false,true);
  for(const key of 'DMSE')for(const level of [1,2])for(const side of ['left','right']){
    await reset();
    const dir=side==='left'?'ArrowLeft':'ArrowRight';
    for(let i=0;i<2;i++){await tap('KeyE');await frame(45)}
    await ev(`(()=>{
      const choose=x=>document.querySelector('.test-kit [data-player="0"][data-'+x+']').click();
      choose('category="${key}"');choose('level="${level}"');
    })()`);
    await act(['ArrowRight'],18);
    assert.equal((await act([dir],4)).s,'run');
    const first=await act([down,fire]);
    const vertical=row=>{
      assert.deepEqual([row.s,row.dir,row.a,row.x,row.y,row.height],
        ['aimDown',side,2,first.x,288,71]);
    };
    vertical(first);
    assert.equal(first.shot,true);
    vertical(await act([down,fire],34));
    const release=await act([]);
    assert.deepEqual([release.action,release.flash,release.dir],['aimReturn',-1,side]);
    assert.equal((await act([],35)).s,'idle');
    assert.equal((await act([fire])).s,'fire');
    vertical(await act([down,fire]));
    const running=await act([dir,fire]);
    assert.equal(running.s,'run');
    assert.ok(side==='left'?running.x<first.x:running.x>first.x);
    assert.equal((await act([down],40)).s,'crouch');
    const rise=await act([down,fire]);
    assert.deepEqual([rise.s,rise.action,rise.shot,rise.height],['aimDown','aimRise',true,71]);
    assert.equal((await act([down,fire,dir],6)).s,'aimDiagonal');
    assert.equal((await act([down,fire],9)).s,'aimDown');
    await tap('KeyE');
    const drop=await act([down,fire]);
    assert.deepEqual([drop.s,drop.ground,drop.a,drop.dir],['fall',false,2,side]);
    assert.equal((await act([down,fire,dir],3)).a,1);
    const land=await act([down,fire],33);
    assert.deepEqual([land.s,land.y,land.height],['aimDown',407,71]);
    assert.ok(await ev("fired.filter(v=>v.s==='aimDown').every(s=>s.dx===0 && s.dy===1)"));
    await act([]);
    sessions++;
  }
  console.log(sessions,'complete entry, release, re-entry, drop and landing sequences');
}finally{await stop()}
