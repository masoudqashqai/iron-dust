// Front weapon masters from Phase 2.5.2. The three-quarter pose uses
// the same finished weapon atlas at the same scale, grip and muzzle.
const palette={
  '0':'#0b060e','1':'#1c0d1d','2':'#352033','3':'#563048','4':'#844b66',
  '5':'#b2778d','6':'#deafb4','7':'#ffe1d2','8':'#fff4e5',
  h:'#260b1a',j:'#4a0e24',k:'#75112b',l:'#a41b37',m:'#d4314d',n:'#f86a69',
  a:'#8d403f',b:'#d58166',c:'#ffb38b',d:'#ffdbaf',e:'#ffebbe',
  v:'#342b40',w:'#615368',x:'#988799',y:'#cdbfcb',z:'#fff9f5',
  A:'#602915',B:'#a25411',C:'#e98b18',D:'#ffd975',R:'#c20a36',S:'#ff274d',T:'#ff85b9',
};
function stamp(p,x,y,...art){
  for(const [j,row] of art.entries())for(const [i,c] of [...row].entries()){
    if(c==='.')continue;
    if(!palette[c])throw Error('Missing color '+c);
    p.fillStyle=palette[c];p.fillRect(x+i,y+j,1,1);
  }
}

// Front/top views are specific to this one elevation. The barrel lengths
// below the grip use the original side profiles' anchor-to-muzzle distances.
export function faceWeapon(p,key,level){
  const up=level===2;
  const rows=(y,...lines)=>lines.forEach((s,i)=>stamp(p,-Math.floor(s.length/2),y+i,s));
  if(key==='D'){
    rows(-3,'0x0','0y0','0w0','0zxw0','0ywv0','0zyx0','0wxv0',
      '0DxyxC0','0Cyvxb0','0BxvxA0','0AwvwA0','0xxw0','0yzv0',
      '0xyv0','0xyv0','0wxv0','0xyv0','0xyv0','0yxv0','0xxw0','0ABb0','00000');
    if(up)rows(8,'0DzyxC0','0zTSRv0','0yTv0','0xSv0','0xRv0','0wRv0','0wkv0','0xxw0','0zww0','0R1R0');
  }else if(key==='M'){
    rows(-6,'00000','0yxw0','0vvv0','0wwv0','0yxv0','0xyv0',
      '0vwxvv0','0wzxwv0','0w111v0','0xvvvw0','0xR1Rv0','0yS1Sw0','0xR1Rv0',
      '0w11vv0','0xvvvw0','0xvvvw0','0x111v0','0x11vv0','0w111v0','0wvwvv0',
      '0vvvvv0','0xxw0','0vvv0','0xwv0','0ywv0','0xvv0','0wvv0','0vvv0','00000');
    stamp(p,-5,6,'..0v0','..0w0','.0vv0','.0Rv0','0Sv0','0Rv0','0Av0','000');
    if(up)rows(5,'0zSxSy0','0xR1Rv0','0xR1Rv0','0wR1Rv0','0wR1Rv0','0wk1kv0','0wk1kv0','0xvvvw0','0yxxxw0','0zSRRw0','0vvvvv0','0zww0');
  }else if(key==='S'){
    rows(-5,'0A0','0B0','0C0','0D0','0BB0A','0DCC0','0BAA0','0DCB0','.0DB0CB0.',
      '0zDB0CDx0','0CD0A0CB0','0BC0B0BA0','0Dxw0yxB0','0zww0yxv0','0yvv0xwv0',
      '0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0',
      '0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0xvv0xwv0','0wvv0wvv0','0yww0xww0','0wvv0vvv0','000000000');
    if(up){
      rows(7,'0zDC0zDC0','0BCB0BCB0','0TSR0TSR0','0SRk0SRk0','0Rkv0Rkv0');
      rows(19,'0DCC0DCC0','0CBA0CBA0','0BAA0BAA0','0zyw0zyw0');
    }
  }else{
    rows(-7,'00000','0yxx0','0w1v0','0xkv0','0wRv0','0yxw0','0x1v0','0w111v0','0vkwkv0','0xkSkv0',
      '0vRzRw0','0wR1Rv0','0v111v0','0wvxvw0','0xyzyx0','0wkRkw0','0wRzRw0','0wkRkw0',
      '0vv1vv0','0zyxyx0','0wR1Rw0','0vS1Sv0','0vS1Sv0','0vS1Sv0','0vS1Sv0','0vS1Sv0',
      '0vR1Rv0','0vR0Rv0','0vR0Rv0','0vk0kv0','0vk0kv0','0vv.vv0','0vv.vv0','0xv.vx0',
      '0wv.vw0','0v0.0v0','0v0.0v0','00...00');
    if(up){
      rows(-5,'0xSv0','0wRv0','0wkv0');
      rows(7,'0zTTTz0','0TSzST0','0Sz8zS0','0TSzST0','0vRSRv0','0yyxyy0');
      for(let y=13;y<=22;y++)rows(y,y<20?'0STzTS0':'0RSzSR0');
      rows(23,'0RS.SR0','0vR.Rv0','0vk.kv0','0vv.vv0','0zx.xz0');
    }
  }
}
