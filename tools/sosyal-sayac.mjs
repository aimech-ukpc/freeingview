// Mekanik sayaç dili (Utku, 2 Ocak 2027: "Mekanik sayaç"). Sahne: soru üstte, yaprak çeviren sayaç ortada, fiş kâğıdında kanıt, A/B/C pirinç düğmeler.
// Kurallar: sıcak kömür zemin, krem rakam, pirinç etiket; yeşil yalnız doğru cevap ve halka lambası; başlık Outfit ≥80 px, en çok 2 satır; 29 px altı yazı yok;
// her artışta yaprak iner ve tık sesi gelir; kamera sabit; neon, degrade panel, hap yok; ilk 3 sn logo yok; TikTok'un alt ve sağ alanına yazı yok.
const FLIP = 0.26;   // bir yaprak dönüşünün süresi (sn)

// Sayacın olay planı: ilk karede yaprak döner (boş → 0), tarama sırasında gerçek kesişler sayılır, soru anında sayaç "??" olur
export function sayacPlan(T, D) {
  const ev = [[], []], tHookEnd = T.hook.at + T.hook.d, t0 = 0.35, tStop = tHookEnd - 0.55;
  ev[0].push({ t: -0.13, from: ' ', to: '0' }); ev[1].push({ t: -0.05, from: ' ', to: '0' });   // ilk karede iki yaprak da dönüyor
  const cur = t => Math.max(0, Math.min(1, (t - t0) / (tStop - t0))) * D.stopFrac;   // imlecin dönem içindeki yeri (0..stopFrac)
  let cnt = 0; const flips = [];
  for (const i of D.cross.filter(i => i / (D.N - 1) <= D.stopFrac)) {
    const t = t0 + (i / (D.N - 1)) / D.stopFrac * (tStop - t0), prev = cnt; cnt++;
    const a = String(prev).padStart(2, '0'), b = String(cnt).padStart(2, '0');
    if (a[0] !== b[0]) ev[0].push({ t, from: a[0], to: b[0] });
    ev[1].push({ t: Math.max(t, ev[1].at(-1).t + FLIP + .02), from: a[1], to: b[1] }); flips.push(t);
  }
  const last = String(cnt).padStart(2, '0'), tq = tHookEnd - 0.2;
  ev[0].push({ t: Math.max(tq, ev[0].at(-1).t + FLIP + .02), from: last[0], to: '?' }); ev[1].push({ t: Math.max(tq + .09, ev[1].at(-1).t + FLIP + .02), from: last[1], to: '?' });
  return { ev, t0, tStop, shown: cnt, lands: ev.flat().map(e => e.t + FLIP * .86).filter(x => x > 0) };
}

// ses efektleri: yaprak oturduğunda kuru tık + kısa gövde sesi; komut yazılırken daktilo; fiş beslemesi; son kartta yumuşak çan
export function sayacSfx(P, T) {
  const bt = (a, b) => `between(t,${a.toFixed(3)},${b.toFixed(3)})`;
  const click = a => `(0.30*(2*random(0)-1)*${bt(a, a + .006)}+0.22*sin(2*PI*150*t)*${bt(a, a + .07)}*exp(-70*(t-${a.toFixed(3)}))+0.10*sin(2*PI*2400*t)*${bt(a, a + .02)}*exp(-200*(t-${a.toFixed(3)})))`;
  const type = (a, b) => `0.12*(2*random(1)-1)*${bt(a, b)}*lt(mod(t,0.075),0.010)`;
  const feed = (a, b) => `0.035*(2*random(2)-1)*${bt(a, b)}*(0.6+0.4*sin(2*PI*31*t))`;
  const chime = a => `0.20*(sin(2*PI*880*t)+0.5*sin(2*PI*1320*t))*${bt(a, a + 1.2)}*exp(-4*(t-${a.toFixed(2)}))`;
  const ai = T.ai.at;
  return [...P.lands.map(click), feed(P.t0, P.tStop), type(ai + .25, ai + T.ai.d + .9), chime(T.end.at + .05)].join('+');
}

export function sayacHtml({ D, T, P, appImg, wordmark, DISCLAIMER }) {
  const price = v => Math.round(v).toLocaleString('tr-TR');
  // fiş üzerindeki grafik: dönemin saatlik kapanışları ve 50 bin çizgisi
  const TW = 700, TH = 170, lo = Math.min(...D.cl, D.LEVEL), hi = Math.max(...D.cl, D.LEVEL), px = i => 22 + i / (D.N - 1) * (TW - 44), py = v => 18 + (hi - v) / (hi - lo) * (TH - 36);
  const path = D.cl.map((v, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(v).toFixed(1)).join(' ');
  const dots = D.cross.map(i => `<circle class="cx" data-f="${(i / (D.N - 1)).toFixed(4)}" cx="${px(i).toFixed(1)}" cy="${py(D.LEVEL).toFixed(1)}" r="9" fill="#C2410C" opacity="0"/>`).join('');
  const flap = (k, x) => `<div class="fu" id="fu${k}" style="left:${x}px">
      <div class="hf top"><span class="dg"></span></div><div class="hf bot"><span class="dg"></span></div><div class="shd"></div>
      <div class="lf ltop"><span class="dg"></span></div><div class="lf lbot"><span class="dg"></span></div>
      <div class="pin" style="left:-8px"></div><div class="pin" style="right:-8px"></div><div class="seam"></div></div>`;
  const screw = (x, y) => `<div class="scr" style="left:${x}px;top:${y}px"></div>`;
  const btn = k => `<div class="btw"><div class="bt" id="bt${k}">${'ABC'[k]}</div><div class="bl">${D.opts[k]} kez</div></div>`;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Inter:wght@500;600;700;800&family=JetBrains+Mono:wght@600;700;800&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;position:relative;font-family:Outfit,Inter,sans-serif;color:#F2ECDF;background:radial-gradient(900px 1250px at 50% 42%,#3A342B,#15130F 70%)}
.a{position:absolute}
#hd{left:60px;right:180px;top:165px;font:800 96px/1.04 Outfit;letter-spacing:-1px}
#hd .m{color:#E9C46A}
#box{left:80px;top:470px;width:780px;height:600px;border-radius:40px;background:linear-gradient(#5A5247,#2E2A24);box-shadow:inset 0 3px 0 #8A7F6E,inset 0 -6px 0 #1A1713,0 40px 60px #000d}
.scr{position:absolute;width:28px;height:28px;border-radius:14px;background:radial-gradient(circle at 35% 35%,#E8E2D6,#7D776C 60%,#3B3833);box-shadow:0 2px 4px #000a}
#plate{left:220px;top:490px;width:500px;height:50px;border-radius:8px;background:linear-gradient(#D9B968,#9C7A2A);box-shadow:inset 0 1px 0 #F6E3A6,0 2px 3px #0008;font:800 30px/50px Inter;color:#3A2A08;letter-spacing:3px;text-align:center}
#lamp{left:752px;top:496px;width:40px;height:40px;border-radius:20px;border:9px solid #19C37D;box-shadow:0 0 14px #19C37D99}
.fu{position:absolute;top:570px;width:300px;height:430px;perspective:1500px}
.hf,.lf{position:absolute;left:0;width:300px;height:215px;overflow:hidden}
.top,.ltop{top:0;border-radius:24px 24px 0 0;background:linear-gradient(#3A3834,#272522)}
.bot,.lbot{top:215px;border-radius:0 0 24px 24px;background:linear-gradient(#1D1C1A,#121110)}
.ltop{transform-origin:50% 100%;backface-visibility:hidden}.lbot{transform-origin:50% 0;backface-visibility:hidden}
.dg{position:absolute;left:0;width:300px;height:430px;text-align:center;font:800 370px/430px Outfit;color:#F2ECDF;text-shadow:0 3px 0 #000}
.top .dg,.ltop .dg{top:0}.bot .dg,.lbot .dg{top:-215px}
.shd{position:absolute;left:0;top:215px;width:300px;height:215px;border-radius:0 0 24px 24px;background:linear-gradient(#000,#0000);opacity:0;pointer-events:none}
.seam{position:absolute;left:0;right:0;top:213px;height:5px;background:#050505;box-shadow:0 1px 0 #5A5650}
.pin{position:absolute;top:200px;width:22px;height:30px;border-radius:5px;background:linear-gradient(#8E8A83,#4B4843);z-index:3}
#tape{left:130px;top:1060px;width:${TW}px;height:${TH + 40}px;background:#F4F0E6;border-radius:4px;box-shadow:0 14px 30px #000b;transform:rotate(-1.2deg);overflow:hidden}
#tape svg{position:absolute;left:0;top:20px}
#tl{position:absolute;left:24px;top:8px;font:700 30px 'JetBrains Mono';color:#2A2620}
#cmd{position:absolute;inset:0;background:#F4F0E6;padding:22px 30px;font:700 34px/1.35 'JetBrains Mono';color:#2A2620;opacity:0}
#cmd b{color:#0E7A4C}
#photo{left:590px;top:395px;width:290px;height:640px;border-radius:26px;overflow:hidden;border:10px solid #F4F0E6;box-shadow:0 30px 60px #000d;transform:rotate(4deg);opacity:0}
#photo img{width:100%;height:100%;object-fit:cover;object-position:50% 0}
#photo .c{position:absolute;left:0;right:0;bottom:0;background:#F4F0E6;font:700 30px Inter;color:#2A2620;text-align:center;padding:6px 0}
#bts{left:60px;right:180px;top:1320px;display:flex}
.btw{flex:1;display:flex;flex-direction:column;align-items:center}
.bt{width:124px;height:124px;border-radius:62px;background:radial-gradient(circle at 40% 35%,#F7E3A1,#C99A2E 55%,#6E5214);box-shadow:0 10px 0 #3A2C0C,0 18px 24px #000b,inset 0 -6px 10px #0005;display:flex;align-items:center;justify-content:center;font:900 62px Outfit;color:#1A1307}
.bl{font:700 40px Inter;margin-top:20px}
#end{inset:0;background:radial-gradient(900px 1250px at 50% 42%,#3A342B,#15130F 70%);opacity:0;display:flex;flex-direction:column;align-items:center}
#end svg.wm{width:520px;height:auto;margin-top:60px}
#end .an{font:800 60px Outfit;margin-top:56px}#end .an b{color:#19C37D}#end .nx{font:600 40px Inter;color:#CFC6B5;margin-top:18px}#end .d{font:500 30px Inter;color:#A59C8B;margin-top:40px}
</style></head><body>
<div class="a" id="hd"></div>
<div class="a" id="box"></div>${screw(104, 494)}${screw(808, 494)}${screw(104, 1018)}${screw(808, 1018)}
<div class="a" id="plate">${D.plate}</div><div class="a" id="lamp"></div>
${flap(0, 150)}${flap(1, 490)}
<div class="a" id="tape"><div id="tl">${price(D.LEVEL)} $ · ${D.gunYazi}</div><svg width="${TW}" height="${TH}" viewBox="0 0 ${TW} ${TH}">
  <line x1="12" x2="${TW - 12}" y1="${py(D.LEVEL)}" y2="${py(D.LEVEL)}" stroke="#C2410C" stroke-width="3" stroke-dasharray="10 8"/>
  <path d="${path}" fill="none" stroke="#2A262033" stroke-width="3"/><path id="pp" d="${path}" fill="none" stroke="#2A2620" stroke-width="4" style="clip-path:inset(0 100% 0 0)"/>
  <line id="cur" x1="0" x2="0" y1="0" y2="${TH}" stroke="#0E7A4C" stroke-width="4"/>${dots}</svg>
  <div id="cmd"><div style="font:700 30px Inter;color:#6B6356">Gogili'ye yazılan komut</div><span id="ct"></span></div></div>
<div class="a" id="photo"><img src="${appImg}"><div class="c">Gogili · gerçek ekran</div></div>
<div class="a" id="bts">${[0, 1, 2].map(btn).join('')}</div>
<div class="a" id="end"><svg width="1080" height="1100" viewBox="0 0 1080 1100" style="position:absolute;left:0;top:0"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#19C37D"/></linearGradient></defs>
  <circle id="ring" cx="540" cy="620" r="210" fill="none" stroke="url(#rg)" stroke-width="34"/></svg>
  <div style="height:900px"></div>${wordmark.replace('<svg', '<svg class="wm"')}<div class="an">Dünkü cevap: <b>${D.dunku}</b></div><div class="nx">Bugünkü cevap yarın sabah</div><div class="d">${DISCLAIMER}</div></div>
<script>
const T=${JSON.stringify(T)},EV=${JSON.stringify(P.ev)},FL=${FLIP},T0=${P.t0},TS=${P.tStop},SF=${D.stopFrac},CMD=${JSON.stringify(D.cmd)},HQ=${JSON.stringify(D.hq)},HA=${JSON.stringify(D.ha)};
const $=i=>document.getElementById(i),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(t,a,b)=>{const p=cl((t-a)/(b-a));return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2},s=k=>T[k].at,e=k=>T[k].at+T[k].d;
function unit(k,t){const u=$('fu'+k),q=c=>u.querySelector(c),set=(c,v)=>{const el=q(c+' .dg');if(el.textContent!==v)el.textContent=v;};
  let ev=null;for(const x of EV[k]) if(t>=x.t) ev=x;
  if(!ev){set('.top',' ');set('.bot',' ');q('.ltop').style.opacity=0;q('.lbot').style.opacity=0;q('.shd').style.opacity=0;return;}
  const p=(t-ev.t)/FL;
  if(p>=1){set('.top',ev.to);set('.bot',ev.to);q('.ltop').style.opacity=0;q('.lbot').style.opacity=0;q('.shd').style.opacity=0;return;}
  set('.top',ev.to);set('.bot',ev.from);set('.ltop',ev.from);set('.lbot',ev.to);
  const lt=q('.ltop'),lb=q('.lbot'),sh=q('.shd');
  if(p<.5){const a=Math.pow(p/.5,2);lt.style.opacity=1;lt.style.transform='rotateX('+(-90*a)+'deg)';lt.style.filter='brightness('+(1-.55*a)+')';lb.style.opacity=0;sh.style.opacity=.65*a;}
  else{const r=(p-.5)/.5;lt.style.opacity=0;lb.style.opacity=1;let a;if(r<.72){const w=r/.72;a=90*(1-w*w);}else{a=9*Math.sin(Math.PI*(r-.72)/.28);}
    lb.style.transform='rotateX('+a+'deg)';lb.style.filter='brightness('+(.45+.55*cl(1-a/90))+')';sh.style.opacity=.65*(1-cl(r/.72));}}
window.frame=t=>{
  unit(0,t);unit(1,t);
  const ai=t>=s('ai')-.05&&t<s('ask')-.05;
  const hd=$('hd'),h=ai?HA:HQ;if(hd.dataset.h!==h){hd.innerHTML=h;hd.dataset.h=h;}
  const f=cl((t-T0)/(TS-T0))*SF;$('pp').style.clipPath='inset(0 '+(100-f*100)+'% 0 0)';
  const W=${TW},X=22+f*(W-44);$('cur').setAttribute('x1',X);$('cur').setAttribute('x2',X);
  document.querySelectorAll('.cx').forEach(c=>c.setAttribute('opacity',(+c.dataset.f)<=f+1e-4?1:0));
  const cm=ease(t,s('ai')-.05,s('ai')+.2)*(1-ease(t,s('ask')-.2,s('ask')+.05));$('cmd').style.opacity=cm;
  const n=Math.round(CMD.length*cl((t-s('ai')-.25)/(T.ai.d+.65)));$('ct').innerHTML='&gt; '+CMD.slice(0,n)+(n<CMD.length&&Math.floor(t*4)%2?'▌':'');
  const ph=ease(t,s('ai')+.35,s('ai')+.75)*(1-ease(t,s('ask')-.2,s('ask')+.05));$('photo').style.opacity=ph;$('photo').style.transform='translateX('+(60*(1-ph))+'px) rotate(4deg)';
  for(let k=0;k<3;k++){const b=$('bt'+k),pu=t>s('ask')?Math.max(0,Math.sin((t-s('ask'))*6-k*1.3)):0;b.style.transform='translateY('+(4*pu)+'px)';b.style.boxShadow='0 '+(10-4*pu)+'px 0 #3A2C0C,0 18px 24px #000b,inset 0 -6px 10px #0005';}
  const en=ease(t,s('end')-.1,s('end')+.18);$('end').style.opacity=en;
  const rg=ease(t,s('end')-.05,s('end')+.4);$('ring').setAttribute('r',(20+190*rg).toFixed(1));$('ring').setAttribute('cy',(520+100*rg).toFixed(1));
};
window.frame(0);
</script></body></html>`;
}
