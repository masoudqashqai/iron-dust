// Offline mono synthesis. All time arguments are in seconds. No browser DSP
// or third-party samples are required to rebuild the sound bank.
export const rate = 32000;
export const tau = 2*Math.PI;

const waves = {
  sine: Math.sin,
  tri: p => 2/Math.PI*Math.asin(Math.sin(p)),
  saw: p => 2*(p/tau-Math.floor(p/tau+.5)),
  square: p => Math.sign(Math.sin(p)),
};

// Two-pole Butterworth filters for shaped turbulence, grit and metal attacks.
function filter(samples,hz,highPass) {
  if (hz<=0 || hz>=rate/2) return;
  const k=Math.tan(Math.PI*hz/rate);
  const norm=1/(1+Math.SQRT2*k+k*k);
  const b0=highPass ? norm : k*k*norm;
  const b1=(highPass ? -2 : 2)*b0;
  const a1=2*(k*k-1)*norm, a2=(1-Math.SQRT2*k+k*k)*norm;
  let z1=0, z2=0;
  for (let i=0;i<samples.length;i++) {
    const x=samples[i], y=b0*x+z1;
    z1=b1*x-a1*y+z2;
    z2=b0*x-a2*y;
    samples[i]=y;
  }
}

export function sound(seconds,seed=1) {
  const data=new Float32Array(Math.round(rate*seconds));
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function layer(start,duration,gain,fn,{attack=.001,decay=5}={}) {
    const at=Math.round(start*rate);
    const n=Math.min(data.length-at,Math.round(duration*rate));
    const release=Math.min(.005*rate,n/4);
    for (let i=0;i<n;i++) {
      const t=i/rate, u=i/n;
      const edge=Math.min(1,attack>0 ? t/attack : 1,(n-1-i)/release);
      data[at+i]+=fn(t,u)*gain*Math.exp(-decay*u)*edge;
    }
    return api;
  }
  function tone(start,duration,gain,from,to=from,options={}) {
    const {wave='sine',bend=4,phase=0}=options;
    const oscillator=typeof wave==='function' ? wave : waves[wave];
    let angle=phase;
    const span=1-Math.exp(-bend);
    return layer(start,duration,gain,(t,u)=>{
      const sample=oscillator(angle,t,u);
      const position=bend ? (1-Math.exp(-bend*u))/span : u;
      angle+=tau*(from+(to-from)*position)/rate;
      return sample;
    },options);
  }
  function noise(start,duration,gain,low=40,high=9000,options) {
    const samples=Float32Array.from({length:Math.round(duration*rate)},()=>random()*2-1);
    filter(samples,low,true);
    filter(samples,high,false);
    let power=0;
    for (const x of samples) power+=x*x;
    const scale=.32/Math.sqrt(power/samples.length || 1);
    return layer(start,duration,gain*scale,t=>samples[Math.round(t*rate)],options);
  }
  const api={data,random,layer,tone,noise};
  return api;
}
