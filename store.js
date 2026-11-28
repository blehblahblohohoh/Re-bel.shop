/* re-bel storefront runtime — shared by every customer-facing page */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ST = null;
const T = k => (ST && ST.texts[k]) || k;
const money = n => Number(n || 0).toLocaleString('en-US') + ' ' + (ST ? ST.currency : '');
const qMark = label => `<div class="q"><b>?</b>${label ? `<span>${esc(label)}</span>` : ''}</div>`;

const FONTS = { plex: ['IBM Plex Sans Arabic', '400;500;600'], cairo: ['Cairo', '400;500;600;700'], tajawal: ['Tajawal', '400;500;700'], almarai: ['Almarai', '400;700'], kufi: ['Reem Kufi', '600'] };

const BASE_CSS = `
:root{--accent:#8a2b2b;--bg:#e6e4df;--ink:#2b1f19;--r:10px;--cols:3;--font:'IBM Plex Sans Arabic',system-ui,sans-serif;--head:'Reem Kufi',sans-serif;
--surface:color-mix(in srgb,var(--bg) 45%,#fff);--muted:color-mix(in srgb,var(--ink) 62%,var(--bg));--line:color-mix(in srgb,var(--ink) 18%,var(--bg));
--accent-d:color-mix(in srgb,var(--accent) 80%,#000);--ok:#2f6b3f;--ph1:color-mix(in srgb,var(--ink) 10%,var(--bg));--ph2:color-mix(in srgb,var(--ink) 5%,var(--bg))}
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--ink);font:400 16px/1.7 var(--font)}
a{color:inherit}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.top{background:var(--accent);color:#fff;text-align:center;font-size:14px;padding:6px 12px}
.hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;background:var(--surface);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:6}
.brand{display:flex;align-items:center;gap:10px;font:600 24px var(--head);letter-spacing:.04em;text-decoration:none}
.brand img{height:34px;width:auto;display:block}
.cartlink{position:relative;display:inline-flex;padding:6px;text-decoration:none}
.cartlink svg{width:26px;height:26px}
.cartlink b{position:absolute;top:-2px;inset-inline-end:-4px;background:var(--accent);color:#fff;font-size:12px;line-height:1;min-width:18px;padding:3px 5px;border-radius:99px;text-align:center}
.q{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:repeating-linear-gradient(135deg,var(--ph1) 0 14px,var(--ph2) 14px 28px);color:var(--muted)}
.q b{font:600 clamp(70px,22cqw,150px)/1 var(--head)}
.q span{font-size:14px}
.btn{display:block;width:100%;padding:15px;border:0;border-radius:var(--r);background:var(--accent);color:#fff;font:600 18px var(--font);cursor:pointer;text-align:center;text-decoration:none}
.btn:hover{background:var(--accent-d)}
.btn[disabled]{opacity:.6;cursor:wait}
.btn.alt{background:none;color:var(--ink);border:1.5px solid var(--ink)}
.btn.alt:hover{background:var(--ink);color:var(--bg)}
.grid{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:14px}
@media(max-width:700px){.grid{grid-template-columns:repeat(2,1fr)}}
.card{display:block;color:inherit;text-decoration:none;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;position:relative}
.card .ph{aspect-ratio:4/5;background:var(--ph1);container-type:inline-size}
.card .ph img{width:100%;height:100%;object-fit:cover;display:block}
.card .meta{padding:10px 12px 12px}
.card h2{font-size:16px;font-weight:600;line-height:1.4}
.pr{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.now{color:var(--accent);font-weight:600}
.old{color:var(--muted);text-decoration:line-through;font-size:14px}
.so{position:absolute;top:8px;inset-inline-start:8px;background:var(--ink);color:var(--bg);font-size:13px;padding:2px 10px;border-radius:999px;z-index:1}
.so.bd{background:var(--accent);color:#fff}
.foot{text-align:center;color:var(--muted);font-size:14px;padding:26px 18px 36px;display:grid;gap:6px;justify-items:center}
.foot nav{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}
.foot a{color:var(--ink);font-weight:500}
.wafloat{position:fixed;inset-inline-end:14px;bottom:86px;z-index:7;width:50px;height:50px;border-radius:50%;background:#25d366;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px #0004}
.wafloat svg{width:28px;height:28px;fill:#fff}
/* checkout form */
.co{background:var(--surface);border:1px solid var(--line);border-radius:calc(var(--r) + 2px);padding:20px 16px}
.co h2{font:600 22px var(--head);margin-bottom:6px}
label.f{display:block;font-weight:500;font-size:14px;margin:12px 0 4px}
.co input[type=text],.co input[type=tel],.co select{width:100%;padding:12px;font:inherit;color:inherit;background:#fff;border:1.5px solid var(--line);border-radius:calc(var(--r) - 2px)}
.co .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.chip input{position:absolute;opacity:0}
.chip span{display:block;text-align:center;padding:9px 16px;border:1.5px solid var(--line);border-radius:calc(var(--r) - 2px);background:#fff;cursor:pointer;font-weight:500}
.chip input:checked+span{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.chip input:focus-visible+span{outline:3px solid var(--accent);outline-offset:1px}
.seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cp{display:flex;gap:8px}
.cp button{flex:none;padding:0 16px;border:1.5px solid var(--ink);background:none;border-radius:calc(var(--r) - 2px);font:inherit;font-weight:500;cursor:pointer;color:inherit}
.cpmsg{font-size:14px;min-height:1.4em;margin-top:4px}
.sum{margin:18px 0 14px;padding:12px 14px;background:var(--ph2);border-radius:calc(var(--r) - 2px)}
.sum div{display:flex;justify-content:space-between;padding:3px 0}
.sum .tot{border-top:1px solid var(--line);margin-top:6px;padding-top:9px;font-weight:600;font-size:18px}
.err{color:#a11;font-weight:500;margin-top:10px;min-height:1.4em}
.done{display:none;text-align:center;padding:26px 8px}
.done h2{color:var(--ok);margin-bottom:8px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;

/* ---------- cart ---------- */
const cart = {
  get() { try { return JSON.parse(localStorage.getItem('cart') || '[]'); } catch { return []; } },
  set(a) { try { localStorage.setItem('cart', JSON.stringify(a)); } catch {} badge(); },
  add(it) {
    const a = this.get(), k = x => [x.productId, x.size, x.color].join('|'), f = a.find(x => k(x) === k(it));
    if (f) f.qty = Math.min(10, f.qty + it.qty); else a.push(it);
    this.set(a);
  },
  clear() { this.set([]); },
  count() { return this.get().reduce((n, x) => n + x.qty, 0); }
};
function badge() { const n = cart.count(), b = $('#cc'); if (b) { b.textContent = n; b.hidden = !n; } }

/* ---------- pixels ---------- */
function pixels(s) {
  if (s.metaPixel) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', s.metaPixel); fbq('track', 'PageView');
  }
  if (s.tiktokPixel) {
    !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie']; ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; }; for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]); ttq.load = function (e) { var i = 'https://analytics.tiktok.com/i18n/pixel/events.js'; ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = i; ttq._t = ttq._t || {}; ttq._t[e] = +new Date(); ttq._o = ttq._o || {}; ttq._o[e] = {}; var o = document.createElement('script'); o.type = 'text/javascript'; o.async = !0; o.src = i + '?sdkid=' + e + '&lib=' + t; var a = document.getElementsByTagName('script')[0]; a.parentNode.insertBefore(o, a); }; ttq.load(s.tiktokPixel); ttq.page(); }(window, document, 'ttq');
  }
}
/* name: ViewContent | AddToCart | InitiateCheckout | Purchase */
function ev(name, data) {
  data = Object.assign({ currency: 'DZD' }, data || {});
  try { if (window.fbq) fbq('track', name, data); } catch {}
  try { if (window.ttq) ttq.track(name === 'Purchase' ? 'CompletePayment' : name, data); } catch {}
}

/* ---------- theme, header, footer ---------- */
function applyTheme(s) {
  const r = document.documentElement;
  r.lang = s.dir === 'ltr' ? 'en' : 'ar'; r.dir = s.dir;
  const set = (k, v) => r.style.setProperty(k, v);
  set('--accent', s.accent); set('--bg', s.bg); set('--ink', s.ink); set('--r', s.radius + 'px'); set('--cols', s.cols);
  const b = FONTS[s.font] || FONTS.plex, h = FONTS[s.headFont] || FONTS.kufi;
  set('--font', `'${b[0]}',system-ui,sans-serif`); set('--head', `'${h[0]}',sans-serif`);
  const fam = [...new Map([b, h].map(f => [f[0], f])).values()].map(f => 'family=' + f[0].replace(/ /g, '+') + ':wght@' + f[1]).join('&');
  document.head.insertAdjacentHTML('beforeend', `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fam}&display=swap">`);
}
const WA_ICON = '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.2 1.2z"/></svg>';

async function boot() {
  const st = document.createElement('style'); st.textContent = BASE_CSS; document.head.prepend(st);
  const data = await fetch('/api/store').then(r => r.json());
  ST = data.settings; applyTheme(ST); pixels(ST);
  const brand = ST.logo ? `<img src="${esc(ST.logo)}" alt="${esc(ST.storeName)}">` : esc(ST.storeName);
  $('#hdr').outerHTML = (ST.announcement ? `<div class="top">${esc(ST.announcement)}</div>` : '') +
    `<header class="hdr"><a class="brand" href="/">${brand}</a><a class="cartlink" href="/cart" aria-label="${esc(T('cart'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><b id="cc" hidden></b></a></header>`;
  const links = [];
  if (ST.phone) links.push(`<a href="tel:${esc(ST.phone)}" dir="ltr">${esc(ST.phone)}</a>`);
  if (ST.whatsapp) links.push(`<a href="https://wa.me/${esc(ST.whatsapp)}">${esc(T('whatsapp'))}</a>`);
  [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']].forEach(([k, n]) => { if (ST[k]) links.push(`<a href="${esc(ST[k])}" target="_blank" rel="noopener">${n}</a>`); });
  data.pages.forEach(p => links.push(`<a href="/page/${esc(p.id)}">${esc(p.title)}</a>`));
  $('#ftr').outerHTML = `<footer class="foot">${ST.footer ? `<div>${esc(ST.footer)}</div>` : ''}${links.length ? `<nav>${links.join('')}</nav>` : ''}</footer>` +
    (ST.whatsapp ? `<a class="wafloat" href="https://wa.me/${esc(ST.whatsapp)}" aria-label="WhatsApp">${WA_ICON}</a>` : '');
  badge();
  return data;
}

function cardHtml(p) {
  return `<a class="card" href="/p/${esc(p.id)}">${p.soldOut ? `<span class="so">${esc(T('soldOut'))}</span>` : p.badge ? `<span class="so bd">${esc(p.badge)}</span>` : ''}
    <div class="ph">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : qMark()}</div>
    <div class="meta"><h2>${esc(p.name)}</h2><div class="pr"><span class="now">${money(p.price)}</span>${p.oldPrice > p.price ? `<span class="old">${money(p.oldPrice)}</span>` : ''}</div></div></a>`;
}

/* ---------- checkout form (used by the product page and the cart page) ---------- */
function mountCheckout(root, opt) {
  let applied = '', timer = null, started = false;
  root.innerHTML = `<form novalidate>
    <label class="f" for="fname">${esc(T('fullName'))}</label><input type="text" id="fname" autocomplete="name">
    <label class="f" for="fphone">${esc(T('phone'))}</label><input type="tel" id="fphone" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx" dir="ltr" style="text-align:start">
    <div class="row">
      <div><label class="f" for="fwilaya">${esc(T('wilaya'))}</label><select id="fwilaya"><option value="">${esc(T('chooseWilaya'))}</option>${ST.wilayas.map((w, i) => `<option value="${i + 1}">${i + 1} - ${esc(w)}</option>`).join('')}</select></div>
      <div><label class="f" for="fcommune">${esc(T('commune'))}</label><input type="text" id="fcommune" autocomplete="address-level2"></div>
    </div>
    ${ST.deskEnabled ? `<label class="f">${esc(T('delivery'))}</label><div class="seg">
      <label class="chip"><input type="radio" name="delivery" value="home" checked><span>${esc(T('home'))}</span></label>
      <label class="chip"><input type="radio" name="delivery" value="desk"><span>${esc(T('desk'))}</span></label></div>` : ''}
    <label class="f" for="fcoupon">${esc(T('coupon'))}</label>
    <div class="cp"><input type="text" id="fcoupon" dir="ltr" style="text-align:start;text-transform:uppercase"><button type="button" id="cpBtn">${esc(T('apply'))}</button></div>
    <div class="cpmsg" id="cpmsg" aria-live="polite"></div>
    <div class="sum" id="sum" aria-live="polite"></div>
    <button class="btn" id="submit" type="submit">${esc(T('buyNow'))}</button>
    <div class="err" id="err" role="alert"></div>
  </form>`;
  const q = s => $(s, root), val = () => (root.querySelector('input[name=delivery]:checked') || { value: 'home' }).value;
  const payload = () => ({ items: opt.items(), coupon: applied, wilaya: q('#fwilaya').value, delivery: val() });

  async function refresh() {
    const r = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()) }).then(r => r.json()).catch(() => ({ error: '' }));
    const cm = q('#cpmsg');
    if (r.error) { q('#sum').innerHTML = r.error ? `<div>${esc(r.error)}</div>` : ''; return; }
    if (applied && r.couponError) { cm.style.color = '#a11'; cm.textContent = r.couponError; applied = ''; }
    else if (applied) { cm.style.color = 'var(--ok)'; cm.textContent = T('couponOk'); }
    const n = r.lines.reduce((a, l) => a + l.qty, 0);
    q('#sum').innerHTML = `<div><span>${esc(T('itemPrice'))} × ${n}</span><span>${money(r.subtotal)}</span></div>` +
      (r.discount ? `<div><span>${esc(T('discount'))}</span><span>- ${money(r.discount)}</span></div>` : '') +
      `<div><span>${esc(T('shipping'))}</span><span>${r.fee == null ? esc(T('chooseWilaya')) : r.fee === 0 ? esc(T('free')) : money(r.fee)}</span></div>` +
      `<div class="tot"><span>${esc(T('total'))}</span><span>${money(r.total)}</span></div>`;
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(refresh, 120); };
  root.querySelectorAll('input[name=delivery]').forEach(r => r.onchange = later);
  q('#fwilaya').onchange = later;
  q('#cpBtn').onclick = () => { applied = q('#fcoupon').value.trim(); q('#cpmsg').textContent = ''; refresh(); };
  q('form').addEventListener('focusin', () => { if (!started) { started = true; track('form'); ev('InitiateCheckout'); } });
  q('#fphone').addEventListener('change', () => track('lead', false, { name: q('#fname').value, phone: q('#fphone').value }));

  q('form').addEventListener('submit', async e => {
    e.preventDefault();
    const err = q('#err'); err.textContent = '';
    const data = { sid, name: q('#fname').value, phone: q('#fphone').value, commune: q('#fcommune').value, ...payload() };
    const btn = q('#submit'); btn.disabled = true; btn.textContent = '...';
    try {
      const r = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Error');
      ev('Purchase', { value: j.total });
      if (opt.onDone) opt.onDone();
      root.innerHTML = `<div class="done" style="display:block"><h2>${esc(T('received'))}</h2><p>${esc(T('orderNo'))} <b>#${j.id}</b>. ${esc(T('receivedNote'))}</p></div>`;
      root.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    } catch (ex) { err.textContent = ex.message; }
    btn.disabled = false; btn.textContent = T('buyNow');
  });
  refresh();
  return { refresh: later };
}
