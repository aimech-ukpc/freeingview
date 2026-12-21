/* Gogili yan menü: üst çubuktaki logo ([data-gnav]) soldan açılan menüyü açar.
   Menüde kullanıcı (giriş / hesap / çıkış), sayfalar (Grafik, Frekans, Ana sayfa, Yönetim) ve yasal bağlantılar durur.
   Sayfalar isterse: GNav.config({onLogin, onLogout, onFeedback}) ve GNav.set(kullanıcı | null).
   GNav.set çağrılmazsa giriş durumu tarayıcıdaki Supabase oturumundan (sb-*-auth-token) okunur. */
(() => {
  const page = () => (document.body && document.body.dataset.page) || '';
  const CSS = `
#gnBack{position:fixed;inset:0;z-index:70;background:rgba(5,7,11,.6);opacity:0;transition:opacity .2s}
#gnBack.on{opacity:1}
#gnav{position:fixed;z-index:71;top:0;bottom:0;left:0;width:min(300px,84vw);display:flex;flex-direction:column;background:#121A24;border-right:1px solid #232537;box-shadow:16px 0 40px rgba(0,0,0,.45);
  padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));transform:translateX(-102%);transition:transform .22s ease-out;overflow-y:auto;overscroll-behavior:contain;
  font:15px/1.4 Inter,system-ui,-apple-system,sans-serif;color:#E6EDF3;-webkit-font-smoothing:antialiased}
#gnav.on{transform:none}
#gnav[hidden],#gnBack[hidden],#gnav .gnU[hidden]{display:none}
@media (prefers-reduced-motion:reduce){#gnav,#gnBack{transition:none}}
#gnav *{box-sizing:border-box}
#gnav .gnHd{display:flex;align-items:center;justify-content:space-between;height:44px;margin:0 0 10px 4px}
#gnav .gnWm{height:30px;width:auto;display:block}
#gnav .gnX{width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:10px;background:transparent;color:#8B98A9;cursor:pointer;padding:0}
#gnav .gnX svg,#gnav .gnL svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#gnav .gnU{background:#0B0F14;border:1px solid #232537;border-radius:14px;padding:12px;margin-bottom:12px}
#gnav .gnMe{display:flex;align-items:center;gap:10px;min-width:0}
#gnav .gnAv{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#22D3EE,#19C37D);color:#04121a;font:700 17px Outfit,Inter,sans-serif}
#gnav .gnMe div{min-width:0}
#gnav .gnMe b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#gnav .gnMe small{display:block;color:#8B98A9;font-size:12.5px}
#gnav .gnU p{margin:0 0 10px;color:#8B98A9;font-size:13px;line-height:1.45}
#gnav .gnU p b{color:#E6EDF3;font:600 16px Outfit,Inter,sans-serif;display:block;margin-bottom:2px}
#gnav .gnBt{display:flex;gap:8px;margin-top:10px}
#gnav .gnB{flex:1;display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 12px;border-radius:10px;border:1px solid #2f3248;background:#1a2430;color:#E6EDF3;font:600 14px Inter,sans-serif;text-decoration:none;cursor:pointer}
#gnav .gnB.pri{border:0;background:linear-gradient(135deg,#22D3EE,#19C37D);color:#04121a}
#gnav .gnL{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
#gnav .gnL a,#gnav .gnL button{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:0 12px;border:0;border-radius:10px;background:transparent;color:#E6EDF3;font:500 15px Inter,sans-serif;text-decoration:none;text-align:left;cursor:pointer}
#gnav .gnL a svg,#gnav .gnL button svg{color:#8B98A9}
#gnav .gnL a:hover,#gnav .gnL button:hover{background:#1a2430}
#gnav .gnL a[aria-current=page]{background:#1a2430;box-shadow:inset 3px 0 0 #22D3EE}
#gnav .gnL a[aria-current=page] svg{color:#22D3EE}
#gnav .gnL small{margin-left:auto;font:600 10.5px Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#F5B301}
#gnav hr{border:0;border-top:1px solid #232537;margin:10px 4px}
#gnav .gnF{margin-top:auto;padding:14px 12px 2px;color:#8B98A9;font-size:12px;line-height:1.5}
#gnav .gnF a{color:#8B98A9}
#gnav :focus-visible{outline:2px solid #F5A524;outline-offset:2px}
html.gnOpen,html.gnOpen body{overflow:hidden}
[data-gnav]{cursor:pointer}
.gnTrig{flex:none;display:inline-flex;align-items:center;gap:3px;height:40px;padding:0 2px 0 0;margin:0;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit}
.gnMk{display:block;width:36px;height:36px;border-radius:10px;background:#121A24 url(icons/gogili.svg) center/cover no-repeat}
.gnHint{display:inline-grid;place-items:center;width:16px;color:#8B98A9}
.gnHint svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}`;
  const I = {
    x: '<path d="M5 5l10 10M15 5L5 15"/>',
    chart: '<path d="M3 16h14M5 13V8M8.5 13V5M12 13v-3M15.5 13V7"/>',
    liq: '<path d="M3 10h14M5.5 10V6M9 10V3.5M11 10v4.5M14.5 10v6"/>',
    wave: '<path d="M2 10c1.5 0 1.5-5 3-5s1.5 10 3 10 1.5-10 3-10 1.5 10 3 10 1.5-5 3-5"/>',
    home: '<path d="M3 9.5L10 4l7 5.5M5 8.5V16h10V8.5"/>',
    admin: '<path d="M10 3l6 2.5v4c0 3.5-2.6 6-6 7.5-3.4-1.5-6-4-6-7.5v-4z"/>',
    user: '<circle cx="10" cy="7" r="3"/><path d="M4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5"/>',
    msg: '<path d="M4 4h12v9H9l-4 3v-3H4z"/>',
  };
  const ic = k => `<svg viewBox="0 0 20 20" aria-hidden="true">${I[k]}</svg>`;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const H = {onLogin: null, onLogout: null, onFeedback: null, noAccount: false};
  let user, trig = null, opened = false;

  function stored(){
    try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i);
      if (/^sb-.*-auth-token$/.test(k)){ const s = JSON.parse(localStorage.getItem(k) || 'null'); if (s && (s.user || s.access_token)) return {email: s.user && s.user.email || ''}; } } } catch(e){}
    return null;
  }
  function userHTML(){
    const u = user === undefined ? stored() : user;
    if (!u){
      const login = H.onLogin ? '<button class="gnB pri" data-a="login">Giriş yap</button>' : '<a class="gnB pri" href="app.html#giris">Giriş yap</a>';
      return `<p><b>Gogili'ye giriş</b>AI asistanı açılır, göstergelerin ve çizimlerin tüm cihazlarında senkron olur.</p><div class="gnBt">${login}</div>`;
    }
    const em = u.email || 'Hesabın', sub = u.note || (u.plan === 'pro' ? 'Pro plan' : u.plan ? 'Ücretsiz plan' : 'Giriş yapıldı');
    return `<div class="gnMe"><span class="gnAv" aria-hidden="true">${esc((em[0] || '?').toUpperCase())}</span><div><b>${esc(em)}</b><small>${esc(sub)}</small></div></div>
      <div class="gnBt"><a class="gnB" href="hesap.html">Hesabım</a>${H.onLogout ? '<button class="gnB" data-a="logout">Çıkış yap</button>' : ''}</div>`;
  }
  function render(){
    const nav = document.getElementById('gnav'); if (!nav) return;
    const u = H.noAccount ? null : user === undefined ? stored() : user, cur = p => p === page() ? ' aria-current="page"' : '';
    const ub = nav.querySelector('.gnU'); ub.hidden = H.noAccount; if (!H.noAccount) ub.innerHTML = userHTML();
    nav.querySelector('.gnL').innerHTML =
      `<li><a href="app.html"${cur('app')}>${ic('chart')}Grafik</a></li>
       <li><a href="likidasyon.html"${cur('likidasyon')}>${ic('liq')}Likidasyonlar<small>deneme</small></a></li>
       <li><a href="index.html"${cur('home')}>${ic('home')}Ana sayfa</a></li>
       ${u ? `<li><a href="hesap.html"${cur('hesap')}>${ic('user')}Hesabım</a></li>` : ''}
       ${u && u.admin ? `<li><a href="yonetim.html"${cur('yonetim')}>${ic('admin')}Yönetim</a></li>` : ''}
       <li><hr></li>
       <li>${H.onFeedback ? `<button data-a="fb">${ic('msg')}Geri bildirim gönder</button>` : `<a href="app.html#geribildirim">${ic('msg')}Geri bildirim gönder</a>`}</li>`;
  }
  function build(){
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const back = document.createElement('div'); back.id = 'gnBack'; back.hidden = true;
    const nav = document.createElement('nav'); nav.id = 'gnav'; nav.setAttribute('aria-label', 'Gogili menüsü'); nav.hidden = true;
    nav.innerHTML = `<div class="gnHd"><a href="index.html" aria-label="Gogili ana sayfa"><img class="gnWm" src="img/gogili-wordmark.svg" alt="gogili" width="72" height="30"></a><button class="gnX" data-a="close" aria-label="Menüyü kapat">${ic('x')}</button></div>
      <div class="gnU"></div><ul class="gnL"></ul>
      <div class="gnF"><a href="gizlilik.html">Gizlilik</a> · <a href="kosullar.html">Kullanım koşulları</a><br>Veriler borsalardan doğrudan alınır. Yatırım tavsiyesi değildir.</div>`;
    document.body.append(back, nav);
    back.onclick = close;
    nav.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'close') return close();
      close(false);
      if (k === 'login' && H.onLogin) H.onLogin();
      if (k === 'logout' && H.onLogout) H.onLogout();
      if (k === 'fb' && H.onFeedback) H.onFeedback(); };
    nav.addEventListener('keydown', e => {
      if (e.key === 'Escape'){ e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      const f = [...nav.querySelectorAll('a[href],button:not([disabled])')].filter(x => x.offsetParent !== null); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); } });
    render();
  }
  function open(){
    const nav = document.getElementById('gnav'), back = document.getElementById('gnBack'); render();
    opened = true; nav.hidden = back.hidden = false; document.documentElement.classList.add('gnOpen');
    requestAnimationFrame(() => requestAnimationFrame(() => { if (opened){ nav.classList.add('on'); back.classList.add('on'); } }));
    if (trig) trig.setAttribute('aria-expanded', 'true');
    setTimeout(() => { const f = nav.querySelector('.gnU a,.gnU button'); (f || nav.querySelector('.gnX')).focus({preventScroll: true}); }, 30);
  }
  function close(refocus = true){
    const nav = document.getElementById('gnav'), back = document.getElementById('gnBack'); if (!nav || !opened) return;
    opened = false; nav.classList.remove('on'); back.classList.remove('on'); document.documentElement.classList.remove('gnOpen');
    if (trig){ trig.setAttribute('aria-expanded', 'false'); if (refocus) trig.focus({preventScroll: true}); }
    const done = () => { if (!opened){ nav.hidden = back.hidden = true; } };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) done(); else setTimeout(done, 230);
  }
  const isOpen = () => opened;
  function init(){
    build();
    trig = document.querySelector('[data-gnav]');
    if (trig){
      trig.setAttribute('aria-haspopup', 'true'); trig.setAttribute('aria-expanded', 'false'); trig.setAttribute('aria-controls', 'gnav');
      trig.addEventListener('click', e => { e.preventDefault(); isOpen() ? close() : open(); });
    }
    addEventListener('storage', e => { if (user === undefined && e.key && /^sb-.*-auth-token$/.test(e.key)) render(); });
  }
  window.GNav = {
    open, close, isOpen,
    set(u){ user = u ? {email: u.email || '', plan: u.plan || '', note: u.note || '', admin: !!u.admin} : null; render(); },
    config(h){ Object.assign(H, h || {}); render(); },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
