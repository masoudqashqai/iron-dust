import {spawn} from 'node:child_process';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import {join,sep} from 'node:path';
import assert from 'node:assert/strict';
export const tmp=fs.mkdtempSync(join(tmpdir(),'iron-dust-'))+sep;
console.log('Browser captures and diagnostics',tmp);
const binary=process.env.CHROME_PATH || (process.platform==='win32'
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'google-chrome');
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
let seq=0,ws,chromeProcess,profilePath;
const errors=[], pending=new Map();
export async function call(method,params={}) {
  const id=++seq;
  return new Promise((ok,no)=>{
    pending.set(id,[ok,no]);ws.send(JSON.stringify({id,method,params}));
  });
}
export async function ev(expression) {
  const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
  return r.result.value;
}
export async function boot(live=false,sourceOnly=false,overrides=null) {
  const profile=profilePath=tmp+'chrome';
  const chrome=chromeProcess=spawn(binary,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-extensions','--disable-accelerated-2d-canvas','--disable-sync','--disable-component-update','--disable-default-apps','--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'});
  chrome.on('error',error=>{throw error});
  process.on('exit',()=>{if(chrome.exitCode===null)chrome.kill()});
  for(let i=0;i<100 && !fs.existsSync(join(profile,'DevToolsActivePort'));i++)await wait(100);
  const port=fs.readFileSync(join(profile,'DevToolsActivePort'),'utf8').split('\n')[0].trim();
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
  const requests=new Map();
  ws.onmessage=e=>{
    const j=JSON.parse(e.data);
    if(j.method==='Network.requestWillBeSent')requests.set(j.params.requestId,j.params.request.url);
    if(j.method==='Fetch.requestPaused'){
      const {requestId,request}=j.params,path=new URL(request.url).pathname.slice(1);
      const mime=path.endsWith('.png')?'image/png':path.endsWith('.json')?'application/json':'text/javascript';
      call('Fetch.fulfillRequest',{requestId,responseCode:200,body:overrides[path],
        responseHeaders:[{name:'Content-Type',value:mime}]}).catch(err=>errors.push(err.message));
    }
    if(j.id){const [ok,no]=pending.get(j.id);pending.delete(j.id); j.error?no(Error(JSON.stringify(j.error))):ok(j.result)}
    if(j.method==='Runtime.exceptionThrown'||(j.method==='Network.responseReceived'&&j.params.response.status>=400)||j.method==='Network.loadingFailed')errors.push(j.params.exceptionDetails?.exception?.description||j.params.response?.url||j.params.errorText+' '+requests.get(j.params.requestId));
  };
  for(const d of ['Runtime','Page','Network'])await call(d+'.enable');
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  // Only the isolated capture tab receives the historical files.
  if(overrides)await call('Fetch.enable',{patterns:Object.keys(overrides).map(path=>({
    urlPattern:'http://127.0.0.1:8073/'+path+'*'
  }))});
  await call('Emulation.setDeviceMetricsOverride',{width:1280,height:764,deviceScaleFactor:1,mobile:false});
  if(!live) await call('Page.addScriptToEvaluateOnNewDocument',{source:"window.raf=[];window.requestAnimationFrame=cb=>raf.push(cb);window.step=(n=1,ms=1000/60)=>{for(let i=0;i<n;i++){window.now=(window.now??performance.now())+ms;for(const cb of raf.splice(0))cb(now)}};"});
  if(sourceOnly){
    // Load the HTML origin without booting the game. A missing output atlas
    // must not prevent a clean rebuild from committed sources.
    await call('Page.addScriptToEvaluateOnNewDocument',{source:"addEventListener('DOMContentLoaded',()=>{const link=document.createElement('link');link.rel='icon';link.href='data:,';document.head.append(link)})"});
    await call('Page.navigate',{url:'http://127.0.0.1:8073/README.md'});
    for(let i=0;i<100;i++){
      if(await ev("location.pathname==='/README.md' && document.readyState==='complete'"))return;
      await wait(50);
    }
    throw Error('Could not load local project origin');
  }
  await call('Page.navigate',{url:'http://127.0.0.1:8073/'});
  for(let i=0;i<100;i++){if(await ev("document.querySelector('#screen')?.dataset.scene==='menu'"))break;await wait(80)}
  assert(await ev("document.querySelector('#screen')?.dataset.scene==='menu'"),errors.join('\n'));
  await ev('document.fonts.ready.then(()=>true)');
  if(!live)await ev("step(2)");
  await ev('('+instrument.toString()+')()');
}
async function instrument(){
  const {Fighter}=await import('./js/entities/fighter.js'),{Range}=await import('./js/entities/sandbox.js');
  const update=Fighter.prototype.update, sample=Fighter.prototype.sample, launch=Range.prototype.launch, advance=Range.prototype.update;
  window.clearLog=()=>{window.rows=[];window.events=[];window.fired=[];window.impacts=[];window.ps=[];window.elapsed=0};
  clearLog();
  for(const type of ['keydown','keyup']) window.addEventListener(type,e=>events.push({type,code:e.code,key:e.key,repeat:e.repeat,location:e.location,prevented:e.defaultPrevented}));
  Fighter.prototype.update=function(dt,input,hero){
    const x0=this.x,queued=this.jumpBuffer>0,ground=this.grounded;
    const shot=update.call(this,dt,input,hero);
    if(this.player===null)return shot;
    const row={dist:this.runDistance,height:this.hitbox(hero).height,time:elapsed,k:this.player,id:this.id,s:this.state,dir:this.direction,a:this.aim,x:this.x,y:this.y,vx:dt?(this.x-x0)/dt:0,vy:this.vy,ground:this.grounded,wasGrounded:ground,queued,held:[...input.held],shot};
    rows.push(row);ps[this.player]=row;
    return shot;
  };
  Fighter.prototype.sample=function(...args){
    const r=sample.apply(this,args);if(this.player!==null)Object.assign(ps[this.player],r);return r;
  };
  Range.prototype.launch=function(a,m){
    const result=launch.apply(this,arguments);const s=this.shots.at(-1);
    fired.push({...ps[a.player],...m,speed:Math.hypot(s.vx,s.vy),damage:s.damage});return result;
  };
  Range.prototype.update=function(dt){
    window.rng=this;elapsed+=dt;
    const hp=this.targets.map(t=>t.hp);
    const r=advance.call(this,dt);
    this.targets.forEach((v,i)=>{if(v.hp!==hp[i])impacts.push([i,hp[i],v.hp,v.x,v.y,elapsed])});
    return r;
  };

}
export async function stop(){
  try{await Promise.race([call('Browser.close'),wait(350)])}catch{}
  ws.close();
  for(let n=0;n<40 && chromeProcess.exitCode===null;n++) await wait(50);
  // Only the disposable browser profile belongs to this run. Keep diagnostics.
  if(chromeProcess?.exitCode!=null)fs.rmSync(profilePath,{recursive:true,force:true,maxRetries:3});
  assert.deepEqual(errors,[]);console.log('No JS/network errors');
}
export async function frame(n=1,ms=1000/60){await ev('step('+n+','+ms+')')}
export async function room(coop,bl=false){
  await ev("(()=>{const click=s=>document.querySelector(s).click();if(document.querySelector('.pause')){click('.pause');click('.pause-list button:last-child')};click('.menu-list button:nth-child("+(coop?2:1)+")');if("+bl+")click('.fighter:nth-child(2)');click('.confirm');if("+coop+")click('.confirm');clearLog();if(window.step)step(2)})()");
}
export async function reset(){await ev("document.querySelector('.reset').click();clearLog();if(window.step)step(2)")}
export async function key(code,down=true,repeat=false){
  const special={ArrowLeft:37,ArrowRight:39,ArrowUp:38,ArrowDown:40,Space:32,Escape:27,ShiftRight:16,Enter:13,Tab:9,BracketRight:221,BracketLeft:219,F8:119};
  const pad=code.startsWith('Numpad');
  const key=pad?code[6]:code.startsWith('Key')?code[3].toLowerCase():({Space:' ',ShiftRight:'Shift',BracketLeft:'[',BracketRight:']'}[code]||code);
  const vk=pad?96+Number(key):special[code]??code.charCodeAt(3);
  await call('Input.dispatchKeyEvent',{type:down?'rawKeyDown':'keyUp',code,key,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk,isKeypad:pad,location:pad?3:code==='ShiftRight'?2:0,autoRepeat:repeat});
}
export async function keys(arr,down=true){for(const k of arr) await key(k,down)}
export async function tap(code){await key(code);await key(code,false)}
export async function capture(name,canvas=false){
  const b64=canvas?await ev('document.querySelector("#room-canvas").toDataURL().split(",")[1]'):(await call('Page.captureScreenshot',{format:'png'})).data;
  fs.writeFileSync(tmp+name+'.png',Buffer.from(b64,'base64'));
}
