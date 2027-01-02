// Mekanik sayaç dili, akşam dersi "Zaman dilimi çatışması": iki yön sayacı (küçük zaman dilimi ve günlük), fişte iki gerçek grafik,
// A/B/C pirinç düğmeler; cevap videoda (doğru düğme yeşil yanar). Kurallar sosyal-sayac.mjs ile aynı.
const FLIP = 0.26;
export const OK = { up: '▲', down: '▼', flat: '▶' };

export function catismaPlan(T, D) {
  const ev = [[], []], push = (u, t, from, to) => { const L = ev[u].at(-1); ev[u].push({ t: L ? Math.max(t, L.t + FLIP + .03) : t, from, to }); };
  push(0, -0.12, ' ', OK[D.kucukYon]);                 // ilk karede sol yaprak iniyor: küçük dilimin yönü
  push(1, 0.35, ' ', '?');                             // sağ: günlük bilinmiyor
  const A = T.ask.at, d = T.ask.d, optAt = [0.02, 0.2, 0.4].map(x => A + x * d);
  ['up', 'down', 'flat'].forEach((k, j) => push(1, optAt[j], ev[1].at(-1).to, OK[k]));
  push(1, A + 0.6 * d, ev[1].at(-1).to, '?');
  const tRev = T.comp.at + 0.05; push(1, tRev, '?', OK[D.gunlukYon]);
  return { ev, optAt, optEnd: A + 0.6 * d, tRev, lands: ev.flat().map(e => e.t + FLIP * .86).filter(x => x > 0) };
}

export function catismaSfx(P, T) {
  const bt = (a, b) => `between(t,${a.toFixed(3)},${b.toFixed(3)})`;
  const click = a => `(0.14*(2*random(0)-1)*${bt(a, a + .006)}+0.11*sin(2*PI*150*t)*${bt(a, a + .07)}*exp(-70*(t-${a.toFixed(3)}))+0.05*sin(2*PI*2400*t)*${bt(a, a + .02)}*exp(-200*(t-${a.toFixed(3)})))`;
  const type = (a, b) => `0.12*(2*random(1)-1)*${bt(a, b)}*lt(mod(t,0.075),0.010)`;
  const chime = (a, g = .2) => `${g}*(sin(2*PI*880*t)+0.5*sin(2*PI*1320*t))*${bt(a, a + 1.2)}*exp(-4*(t-${a.toFixed(2)}))`;
  return [...P.lands.map(click), type(T.ai.at + .25, T.ai.at + T.ai.d + .9), chime(P.tRev + FLIP * .9, .16), chime(T.end.at + .05)].join('+');
}

function mini(bars, ema, W, H, col) {
  const v = [...bars.map(b => b[4]), ...ema], lo = Math.min(...v), hi = Math.max(...v), px = i => 14 + i / (bars.length - 1) * (W - 28), py = x => 10 + (hi - x) / (hi - lo) * (H - 20);
  const p = a => a.map((x, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(x).toFixed(1)).join(' ');
  return `<path d="${p(ema)}" fill="none" stroke="${col}" stroke-width="4" stroke-dasharray="10 7"/><path d="${p(bars.map(b => b[4]))}" fill="none" stroke="#2A2620" stroke-width="4" stroke-linejoin="round"/>`;
}

export function catismaHtml({ D, T, P, appImg, wordmark, mark, DISCLAIMER }) {
  const flap = (k, x, lab) => `<div class="fu" id="fu${k}" style="left:${x}px">
      <div class="hf top"><span class="dg"></span></div><div class="hf bot"><span class="dg"></span></div><div class="shd"></div>
      <div class="lf ltop"><span class="dg"></span></div><div class="lf lbot"><span class="dg"></span></div>
      <div class="pin" style="left:-8px"></div><div class="pin" style="right:-8px"></div><div class="seam"></div></div>
      <div class="a lab" style="left:${x + 40}px">${lab}</div>`;
  const screw = (x, y) => `<div class="scr" style="left:${x}px;top:${y}px"></div>`;
  const btn = k => `<div class="btw"><div class="bt" id="bt${k}">${'ABC'[k]}</div><div class="bl">${['Yükseliş', 'Düşüş', 'Yatay'][k]}</div></div>`;
  const TW = 330, TH = 150;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Inter:wght@500;600;700;800&family=JetBrains+Mono:wght@600;700;800&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;position:relative;font-family:Outfit,Inter,sans-serif;color:#F2ECDF;background:radial-gradient(900px 1250px at 50% 42%,#3A342B,#15130F 70%)}
.a{position:absolute}
#hd{left:60px;right:180px;top:160px;font:800 86px/1.05 Outfit;letter-spacing:-1px}
#dt{left:60px;top:358px;font:700 40px 'JetBrains Mono';color:#CFC6B5}#hd .m{color:#E9C46A}#hd .g{color:#19C37D}
#box{left:80px;top:470px;width:780px;height:640px;border-radius:40px;background:linear-gradient(#5A5247,#2E2A24);box-shadow:inset 0 3px 0 #8A7F6E,inset 0 -6px 0 #1A1713,0 40px 60px #000d}
.scr{position:absolute;width:28px;height:28px;border-radius:14px;background:radial-gradient(circle at 35% 35%,#E8E2D6,#7D776C 60%,#3B3833);box-shadow:0 2px 4px #000a}
#plate{left:250px;top:490px;width:440px;height:50px;border-radius:8px;background:linear-gradient(#D9B968,#9C7A2A);box-shadow:inset 0 1px 0 #F6E3A6,0 2px 3px #0008;font:800 30px/50px Inter;color:#3A2A08;letter-spacing:3px;text-align:center}
.lab{top:1012px;width:220px;height:50px;border-radius:8px;background:linear-gradient(#D9B968,#9C7A2A);box-shadow:inset 0 1px 0 #F6E3A6,0 2px 3px #0008;font:800 30px/50px Inter;color:#3A2A08;letter-spacing:2px;text-align:center}
#lamp{left:752px;top:496px;width:40px;height:40px;border-radius:20px;border:9px solid #19C37D;box-shadow:0 0 14px #19C37D99}
.fu{position:absolute;top:565px;width:300px;height:430px;perspective:1500px}
.hf,.lf{position:absolute;left:0;width:300px;height:215px;overflow:hidden}
.top,.ltop{top:0;border-radius:24px 24px 0 0;background:linear-gradient(#3A3834,#272522)}
.bot,.lbot{top:215px;border-radius:0 0 24px 24px;background:linear-gradient(#1D1C1A,#121110)}
.ltop{transform-origin:50% 100%;backface-visibility:hidden}.lbot{transform-origin:50% 0;backface-visibility:hidden}
.dg{position:absolute;left:0;width:300px;height:430px;text-align:center;font:800 300px/430px Outfit,'DejaVu Sans',sans-serif;color:#F2ECDF;text-shadow:0 3px 0 #000}
.top .dg,.ltop .dg{top:0}.bot .dg,.lbot .dg{top:-215px}
.shd{position:absolute;left:0;top:215px;width:300px;height:215px;border-radius:0 0 24px 24px;background:linear-gradient(#000,#0000);opacity:0;pointer-events:none}
.seam{position:absolute;left:0;right:0;top:213px;height:5px;background:#050505;box-shadow:0 1px 0 #5A5650}
.pin{position:absolute;top:200px;width:22px;height:30px;border-radius:5px;background:linear-gradient(#8E8A83,#4B4843);z-index:3}
.tp{top:1100px;width:${TW}px;height:${TH + 56}px;background:#F4F0E6;border-radius:4px;box-shadow:0 14px 30px #000b;overflow:hidden}
.tp svg{position:absolute;left:0;top:50px}.tp .h{position:absolute;left:16px;top:8px;font:700 30px 'JetBrains Mono';color:#2A2620}
#cover{position:absolute;inset:50px 0 0 0;background:repeating-linear-gradient(45deg,#E6DFCF 0 18px,#EFE9DC 18px 36px);display:flex;align-items:center;justify-content:center;font:900 110px Outfit;color:#2A2620}
#cmd{left:130px;top:1175px;width:700px;height:206px;background:#F4F0E6;border-radius:4px;box-shadow:0 14px 30px #000b;padding:22px 30px;font:700 34px/1.35 'JetBrains Mono';color:#2A2620;opacity:0;transform:rotate(-1deg)}
#rule{left:130px;top:1100px;width:700px;height:206px;background:#F4F0E6;border-radius:4px;box-shadow:0 14px 30px #000b;padding:24px 30px;font:800 40px/1.3 Outfit;color:#2A2620;opacity:0;transform:rotate(-1deg)}
#photo{left:150px;top:445px;width:620px;height:800px;border-radius:30px;overflow:hidden;border:12px solid #F4F0E6;box-shadow:0 40px 80px #000e;opacity:0;transform-origin:50% 0}
#photo img{position:absolute;left:0;top:-${Math.round(300 * 596 / 390)}px;width:596px;height:auto}
#photo .c{position:absolute;left:0;right:0;top:0;background:#F4F0E6;font:700 32px Inter;color:#2A2620;text-align:center;padding:6px 0}
#bts{left:60px;right:180px;top:1360px;display:flex}
.btw{flex:1;display:flex;flex-direction:column;align-items:center}
.bt{width:120px;height:120px;border-radius:60px;background:radial-gradient(circle at 40% 35%,#F7E3A1,#C99A2E 55%,#6E5214);box-shadow:0 10px 0 #3A2C0C,0 18px 24px #000b,inset 0 -6px 10px #0005;display:flex;align-items:center;justify-content:center;font:900 60px Outfit;color:#1A1307}
.bl{font:700 40px Inter;margin-top:18px}
#end{inset:0;background:radial-gradient(900px 1250px at 50% 42%,#3A342B,#15130F 70%);opacity:0;display:flex;flex-direction:column;align-items:center}
#end svg.wm{width:520px;height:auto}
#end .an{font:800 56px Outfit;margin-top:50px;text-align:center}#end .an b{color:#E9C46A}#end .d{font:500 30px Inter;color:#A59C8B;margin-top:40px}
</style></head><body>
<div class="a" id="hd"></div><div class="a" id="dt">${D.tarih} · BTC</div>
<div class="a" id="box"></div>${screw(104, 494)}${screw(808, 494)}${screw(104, 1058)}${screw(808, 1058)}
<div class="a" id="plate">YÖN SAYACI</div><div class="a" id="lamp"></div>
${flap(0, 150, D.kucukAd.toLocaleUpperCase('tr-TR'))}${flap(1, 490, '1 GÜN')}
<div class="a tp" id="tp0" style="left:120px;transform:rotate(-1.5deg)"><div class="h">${D.kucukAd} · ${D.kN} mum</div><svg width="${TW}" height="${TH}">${mini(D.kBars, D.kEma, TW, TH, '#C2410C')}</svg></div>
<div class="a tp" id="tp1" style="left:500px;transform:rotate(1.2deg)"><div class="h">1 gün · ${D.gN} mum</div><svg width="${TW}" height="${TH}">${mini(D.gBars, D.gEma, TW, TH, '#C2410C')}</svg><div id="cover">?</div></div>
<div class="a" id="cmd"><div style="font:700 30px Inter;color:#6B6356">Gogili'ye yazılan komut</div><span id="ct"></span></div>
<div class="a" id="rule">${D.kural}</div>
<div class="a" id="photo"><img src="${appImg}"><div class="c">Gogili · gerçek ekran · 1 gün</div></div>
<div class="a" id="bts">${[0, 1, 2].map(btn).join('')}</div>
<div class="a" id="end"><div id="mk" style="position:absolute;left:290px;top:330px;width:500px;height:500px;transform-origin:48.3% 53.3%">${mark.replace('<svg', '<svg width="500" height="500"')}</div>
  <div style="height:900px"></div>${wordmark.replace('<svg', '<svg class="wm"')}<div class="an"><b>20 Saniyede Grafik</b><br>zaman dilimi çatışması</div><div class="d">${DISCLAIMER}</div></div>
<script>
const T=${JSON.stringify(T)},EV=${JSON.stringify(P.ev)},FL=${FLIP},OA=${JSON.stringify(P.optAt)},OE=${P.optEnd},TR=${P.tRev},ANS=${D.harfIdx},CMD=${JSON.stringify(D.cmd)},HQ=${JSON.stringify(D.hq)},HA=${JSON.stringify(D.ha)},HC=${JSON.stringify(D.hc)};
const $=i=>document.getElementById(i),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(t,a,b)=>{const p=cl((t-a)/(b-a));return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2},s=k=>T[k].at;
function unit(k,t){const u=$('fu'+k),q=c=>u.querySelector(c),set=(c,v)=>{const el=q(c+' .dg');if(el.textContent!==v)el.textContent=v;};
  let ev=null;for(const x of EV[k]) if(t>=x.t) ev=x;
  if(!ev){const d0=EV[k][0].from;set('.top',d0);set('.bot',d0);q('.ltop').style.opacity=0;q('.lbot').style.opacity=0;q('.shd').style.opacity=0;return;}
  const p=(t-ev.t)/FL;
  if(p>=1){set('.top',ev.to);set('.bot',ev.to);q('.ltop').style.opacity=0;q('.lbot').style.opacity=0;q('.shd').style.opacity=0;return;}
  set('.top',ev.to);set('.bot',ev.from);set('.ltop',ev.from);set('.lbot',ev.to);
  const lt=q('.ltop'),lb=q('.lbot'),sh=q('.shd');
  if(p<.5){const a=Math.pow(p/.5,2);lt.style.opacity=1;lt.style.transform='rotateX('+(-90*a)+'deg)';lt.style.filter='brightness('+(1-.55*a)+')';lb.style.opacity=0;sh.style.opacity=.65*a;}
  else{const r=(p-.5)/.5;lt.style.opacity=0;lb.style.opacity=1;let a;if(r<.72){const w=r/.72;a=90*(1-w*w);}else{a=9*Math.sin(Math.PI*(r-.72)/.28);}
    lb.style.transform='rotateX('+a+'deg)';lb.style.filter='brightness('+(.45+.55*cl(1-a/90))+')';sh.style.opacity=.65*(1-cl(r/.72));}}
window.frame=t=>{
  unit(0,t);unit(1,t);
  const ai=t>=s('ai')-.05&&t<s('comp')-.05,cp=t>=s('comp')-.05;
  const hd=$('hd'),h=cp?HC:ai?HA:HQ;if(hd.dataset.h!==h){hd.innerHTML=h;hd.dataset.h=h;}
  const ap=ease(t,s('ai')-.05,s('ai')+.3)*(1-ease(t,s('comp')-.25,s('comp')+.05));
  $('cmd').style.opacity=ap;$('tp0').style.opacity=1-ap;$('tp1').style.opacity=1-ap;
  const n=Math.round(CMD.length*cl((t-s('ai')-.25)/(T.ai.d+.6)));$('ct').innerHTML='&gt; '+CMD.slice(0,n)+(n<CMD.length&&Math.floor(t*4)%2?'▌':'');
  const ph=ease(t,s('ai')+.2,s('ai')+.6)*(1-ease(t,s('comp')-.2,s('comp')+.05));$('photo').style.opacity=ph;$('photo').style.transform='scale('+(.82*(.72+.28*ph))+') rotate('+(2*ph)+'deg)';
  $('cover').style.opacity=1-ease(t,TR+.1,TR+.45);
  const ru=ease(t,s('comp')+T.comp.d*.45,s('comp')+T.comp.d*.45+.3);$('rule').style.opacity=ru;$('tp0').style.opacity=Math.min(+$('tp0').style.opacity,1-ru);$('tp1').style.opacity=Math.min(+$('tp1').style.opacity,1-ru);
  $('bts').style.opacity=1-ap;
  for(let k=0;k<3;k++){const b=$('bt'+k),on=t>=OA[k]&&t<(k<2?OA[k+1]:OE)&&t<TR,ok=t>=TR+.2&&k===ANS,off=t>=TR+.2&&k!==ANS,g=on?1:0;
    b.style.transform='translateY('+(6*(g||ok?1:0))+'px) scale('+(1+.1*(g||ok?1:0))+')';
    b.style.background=ok?'radial-gradient(circle at 40% 35%,#8CF5C4,#19C37D 55%,#0C6B43)':'radial-gradient(circle at 40% 35%,#F7E3A1,#C99A2E 55%,#6E5214)';
    b.style.filter='brightness('+(1+.35*g)+')';b.parentNode.style.opacity=off?.4:1;
    b.style.boxShadow=(ok?'0 0 40px #19C37Dcc,':'')+'0 '+(10-6*(g||ok?1:0))+'px 0 #3A2C0C,0 18px 24px #000b,inset 0 -6px 10px #0005'+(g?',0 0 40px #F5C54299':'');}
  $('end').style.opacity=ease(t,s('end')-.1,s('end')+.18);
  const rg=ease(t,s('end')-.05,s('end')+.4);$('mk').style.transform='scale('+(.12+.88*rg).toFixed(3)+')';
};
window.frame(0);
</script></body></html>`;
}
