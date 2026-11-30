'use strict';
/* re-bel store server — zero dependencies, Node 18+ */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const PORT = +process.env.PORT || 3000;
const ROOT = __dirname, DATA = path.join(ROOT, 'data'), UP = path.join(ROOT, 'uploads'), PUB = fs.existsSync(path.join(ROOT, 'public')) ? path.join(ROOT, 'public') : ROOT;
[DATA, UP].forEach(d => fs.mkdirSync(d, { recursive: true }));
const DBF = path.join(DATA, 'db.json');

const rid = (n = 8) => crypto.randomBytes(n).toString('hex').slice(0, n);
const str = (x, n) => String(x ?? '').trim().slice(0, n);
const int = (x, min = 0, max = 1e9) => Math.min(max, Math.max(min, Math.round(+x || 0)));
const hex = (x, d) => /^#[0-9a-f]{6}$/i.test(x) ? x : d;
const upl = x => /^\/uploads\/[\w.-]+$/.test(x || '') ? x : '';
const url = x => /^https?:\/\/[^\s]+$/i.test(String(x || '').trim()) ? String(x).trim().slice(0, 300) : '';
const slug = x => String(x || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/* admin password: env var, otherwise a random one saved in data/admin-password.txt */
let ADMIN_PASSWORD = process.env.ADMIN_PASSWORD, pwFile = '';
if (!ADMIN_PASSWORD) {
  pwFile = path.join(DATA, 'admin-password.txt');
  try { ADMIN_PASSWORD = fs.readFileSync(pwFile, 'utf8').trim(); } catch {}
  if (!ADMIN_PASSWORD) { ADMIN_PASSWORD = crypto.randomBytes(9).toString('base64url'); fs.writeFileSync(pwFile, ADMIN_PASSWORD, { mode: 0o600 }); }
}

const WILAYAS = ['أدرار','الشلف','الأغواط','أم البواقي','باتنة','بجاية','بسكرة','بشار','البليدة','البويرة','تمنراست','تبسة','تلمسان','تيارت','تيزي وزو','الجزائر','الجلفة','جيجل','سطيف','سعيدة','سكيكدة','سيدي بلعباس','عنابة','قالمة','قسنطينة','المدية','مستغانم','المسيلة','معسكر','ورقلة','وهران','البيض','إليزي','برج بوعريريج','بومرداس','الطارف','تندوف','تيسمسيلت','الوادي','خنشلة','سوق أهراس','تيبازة','ميلة','عين الدفلى','النعامة','عين تموشنت','غرداية','غليزان','تيميمون','برج باجي مختار','أولاد جلال','بني عباس','عين صالح','عين قزام','تقرت','جانت','المغير','المنيعة'];

/* every customer-facing sentence; the owner can override any of them in Admin > Design */
const TEXTS = {
  buyNow: 'اشترِ الآن', addToCart: 'أضف إلى السلة', completeOrder: 'أكمل طلبك', fullName: 'الاسم الكامل', phone: 'رقم الهاتف',
  wilaya: 'الولاية', chooseWilaya: 'اختر الولاية', commune: 'البلدية', size: 'المقاس', color: 'اللون', delivery: 'طريقة التوصيل',
  home: 'للمنزل', desk: 'للمكتب', qty: 'الكمية', coupon: 'كود الخصم (اختياري)', apply: 'تطبيق', couponOk: 'تم تطبيق الكود ✔',
  summary: 'ملخص الطلب', itemPrice: 'سعر المنتج', discount: 'خصم', shipping: 'رسوم التوصيل', free: 'مجاني', total: 'المجموع الكلي',
  soldOut: 'نفدت الكمية', received: 'تم استلام طلبك ✔', receivedNote: 'سنتصل بك قريباً لتأكيد الطلب. الدفع عند الاستلام.', orderNo: 'رقم الطلب',
  cart: 'السلة', cartEmpty: 'السلة فارغة', remove: 'حذف', continueShopping: 'متابعة التسوق', all: 'الكل', noProducts: 'لا توجد منتجات بعد',
  whatsapp: 'تواصل معنا عبر واتساب', photoHere: 'ضع صورتك هنا', added: 'أضيف إلى السلة', related: 'منتجات أخرى',
  notFound: 'الصفحة غير موجودة', backToStore: 'العودة للمتجر', badgeOff: 'خصم', pickSize: 'الرجاء اختيار المقاس', pickColor: 'الرجاء اختيار اللون', onlyLeft: 'متبقي {n} فقط', sizeGuide: 'دليل المقاسات'
};
/* every look-and-feel option the owner can change in Admin > Design (validated on save) */
const FONT_KEYS = ['plex', 'cairo', 'tajawal', 'almarai', 'noto', 'readex', 'changa', 'amiri', 'inter', 'poppins', 'kufi', 'lalezar', 'bebas', 'oswald', 'playfair'];
const R_ALL = ['1:1', '4:5', '3:4', '2:3', '4:3', '3:2', '16:9', '2:1', '21:9', '3:1'];
const UI = {
  colorPhotos: { t: 'enum', v: ['off', 'strict', 'mix'], d: 'mix' },
  heroRatioM: { t: 'enum', v: R_ALL, d: '4:3' }, heroRatioD: { t: 'enum', v: R_ALL, d: '3:1' },
  heroFit: { t: 'enum', v: ['cover', 'contain'], d: 'cover' }, heroPos: { t: 'enum', v: ['top', 'center', 'bottom'], d: 'center' },
  heroOverlay: { t: 'int', min: 0, max: 80, d: 30 }, heroAlign: { t: 'enum', v: ['start', 'center', 'end'], d: 'center' }, heroBoxed: { t: 'bool', d: false },
  cardRatio: { t: 'enum', v: R_ALL, d: '4:5' }, cardFit: { t: 'enum', v: ['cover', 'contain'], d: 'cover' },
  cardStyle: { t: 'enum', v: ['border', 'shadow', 'flat'], d: 'border' }, cardAlign: { t: 'enum', v: ['start', 'center'], d: 'start' },
  colsM: { t: 'int', min: 1, max: 2, d: 2 },
  prodRatio: { t: 'enum', v: R_ALL, d: '4:5' }, prodFit: { t: 'enum', v: ['cover', 'contain'], d: 'cover' },
  headerStyle: { t: 'enum', v: ['split', 'center'], d: 'split' }, headerSticky: { t: 'bool', d: true },
  logoHeight: { t: 'int', min: 18, max: 90, d: 34 }, headerBg: { t: 'enum', v: ['surface', 'accent', 'bg'], d: 'surface' },
  maxWidth: { t: 'enum', v: ['960', '1100', '1280', '1440', 'full'], d: '1100' },
  density: { t: 'enum', v: ['compact', 'normal', 'airy'], d: 'normal' }, fontScale: { t: 'int', min: 85, max: 125, d: 100 },
  btnShape: { t: 'enum', v: ['rounded', 'pill', 'square'], d: 'rounded' }, btnStyle: { t: 'enum', v: ['solid', 'outline'], d: 'solid' },
  announceBg: { t: 'color', d: '' }, announceInk: { t: 'color', d: '' },
  showSearch: { t: 'bool', d: false }, showWa: { t: 'bool', d: true }, showRelated: { t: 'bool', d: true }, showStickyBar: { t: 'bool', d: true }, showShare: { t: 'bool', d: true }
};
const uiDefaults = () => Object.fromEntries(Object.entries(UI).map(([k, d]) => [k, d.d]));
function cleanUi(b, old) {
  const o = { ...uiDefaults(), ...old };
  for (const [k, d] of Object.entries(UI)) {
    if (!(k in b)) continue; const v = b[k];
    if (d.t === 'enum') o[k] = d.v.includes(String(v)) ? String(v) : d.d;
    else if (d.t === 'int') o[k] = int(v, d.min, d.max);
    else if (d.t === 'bool') o[k] = !!v;
    else if (d.t === 'color') o[k] = /^#[0-9a-f]{6}$/i.test(v) ? v : '';
  }
  return o;
}
const TRUST_DEFAULT = { enabled: false, items: [{ icon: '🚚', text: 'توصيل لكل الولايات' }, { icon: '💵', text: 'الدفع عند الاستلام' }, { icon: '✅', text: 'جودة مضمونة' }] };
const T = k => (db.settings.texts && db.settings.texts[k]) || TEXTS[k];

function defaults() {
  return {
    settings: {
      storeName: 're-bel', logo: '', tagline: '', announcement: '', currency: 'دج',
      accent: '#8a2b2b', bg: '#e6e4df', ink: '#2b1f19', radius: 10, font: 'plex', headFont: 'kufi', dir: 'rtl', cols: 3,
      hero: { enabled: true, image: '', title: '', subtitle: '', button: '', link: '#products' },
      ui: uiDefaults(), trust: TRUST_DEFAULT, deliveryNote: '',
      showCollections: true, homeTitle: '',
      whatsapp: '', phone: '', instagram: '', facebook: '', tiktok: '', footer: '',
      homeFee: 800, deskFee: 500, deskEnabled: true, wilayaFees: {}, freeOver: 0, blocked: [],
      metaPixel: '', tiktokPixel: '', seoTitle: '', seoDesc: '',
      wilayas: WILAYAS, coupons: [], texts: {}
    },
    collections: [], pages: [],
    products: [{
      id: 'jacket', name: 'جاكيت جلد', price: 12000, oldPrice: 15000, cost: 0, collection: '', badge: '',
      description: 'جاكيت جلد أنيق بتصميم عصري.',
      details: ['جلد عالي الجودة', 'بطانة داخلية دافئة', 'متوفر بعدة مقاسات'],
      sizes: ['S', 'M', 'L', 'XL'], colors: [], images: [], imgColor: {}, colorPhotos: 'inherit', sizeGuide: '', stock: null, soldOut: false, active: true, featured: false, sort: 0, layout: 'slider', created: Date.now()
    }],
    orders: [], visitors: {}, nextOrder: 1001
  };
}
let db;
try { db = JSON.parse(fs.readFileSync(DBF, 'utf8')); } catch { db = defaults(); }
const d0 = defaults();
for (const k in d0) if (!(k in db)) db[k] = d0[k];
db.settings = { ...d0.settings, ...db.settings, hero: { ...d0.settings.hero, ...db.settings.hero }, ui: cleanUi(db.settings.ui || {}, {}), trust: { ...TRUST_DEFAULT, ...(db.settings.trust || {}) } };
db.settings.cols = Math.min(5, Math.max(2, +db.settings.cols || 3));
/* upgrade data written by older versions */
db.products = db.products.map(p => ({ ...d0.products[0], ...p, id: p.id, colors: p.colors || [], images: p.images || [], sizes: p.sizes || [], details: p.details || [], collection: p.collection || p.category || '' }));
db.orders.forEach(o => {
  if (!o.items) o.items = [{ productId: o.productId, name: o.productName, size: o.size || '', color: '', qty: o.qty || 1, unitPrice: o.unitPrice || 0, cost: 0 }];
  if (o.subtotal == null) o.subtotal = o.items.reduce((a, l) => a + l.unitPrice * l.qty, 0);
});

let timer = null;
function flush(urgent) {
  clearTimeout(timer); timer = null;
  const s = JSON.stringify(db);
  fs.writeFileSync(DBF + '.tmp', s); fs.renameSync(DBF + '.tmp', DBF);
  if (global.REBEL_REMOTE) global.REBEL_REMOTE.save(s, urgent === true);   /* free-hosting backup, see boot.js */
}
function save(now) { if (now) return flush(true); if (!timer) timer = setTimeout(() => flush(), 1000); }
const bye = () => { flush(true); (global.REBEL_REMOTE ? global.REBEL_REMOTE.drain() : Promise.resolve()).then(() => process.exit(0)); };
process.on('SIGINT', bye); process.on('SIGTERM', bye);
flush();

/* ---------- helpers ---------- */
function body(req, limit = 1e6) {
  return new Promise((ok, no) => {
    let n = 0; const c = [];
    req.on('data', b => { n += b.length; if (n > limit) { no(new Error('too large')); req.destroy(); } else c.push(b); });
    req.on('end', () => { try { ok(c.length ? JSON.parse(Buffer.concat(c)) : {}); } catch { no(new Error('bad json')); } });
    req.on('error', no);
  });
}
const send = (res, code, obj, h = {}) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h });
  res.end(JSON.stringify(obj));
};
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(s => s.trim().split('=')).filter(a => a[0]).map(a => [a[0], a.slice(1).join('=')]));
const ipOf = req => (req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '').replace('::ffff:', '');
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const sessions = new Map();
function isAdmin(req) {
  const t = cookies(req).adm; const e = t && sessions.get(t);
  if (!e) return false;
  if (e < Date.now()) { sessions.delete(t); return false; }
  return true;
}
const tries = new Map(), orderTries = new Map();
function throttled(map, key, max, windowMs) {
  const now = Date.now(); const r = map.get(key) || { n: 0, t: now };
  if (now - r.t > windowMs) { r.n = 0; r.t = now; }
  r.n++; map.set(key, r);
  return r.n > max;
}

function uaInfo(s = '') {
  const os = /Android/i.test(s) ? 'Android' : /iPhone|iPad|iOS/i.test(s) ? 'iOS' : /Windows/i.test(s) ? 'Windows' : /Mac OS/i.test(s) ? 'macOS' : /Linux/i.test(s) ? 'Linux' : 'Other';
  const device = /iPad|Tablet/i.test(s) ? 'Tablet' : /Mobi|Android|iPhone/i.test(s) ? 'Mobile' : 'Desktop';
  const browser = /Instagram/i.test(s) ? 'Instagram app' : /FBAN|FBAV/i.test(s) ? 'Facebook app' : /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /Chrome\//.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : /Firefox\//.test(s) ? 'Firefox' : 'Other';
  return { os, device, browser };
}
function sourceOf(b, host) {
  if (b.utm_source) return b.utm_source === 'ig' ? 'Instagram Ads' : b.utm_source === 'fb' ? 'Facebook Ads' : str(b.utm_source, 40);
  if (b.fbclid) return 'Facebook/Instagram';
  if (b.ref) { try { const h = new URL(b.ref).hostname.replace(/^www\./, ''); if (h && h !== host) return h; } catch {} }
  return 'Direct';
}

const soldOut = p => p.soldOut || p.stock === 0;
const publicSettings = () => { const { coupons, blocked, ...s } = db.settings; return { ...s, texts: { ...TEXTS, ...s.texts } }; };
const productCard = p => ({ id: p.id, name: p.name, price: p.price, oldPrice: p.oldPrice, collection: p.collection, image: p.images[0] || '', colorImg: (() => { const o = {}; p.images.forEach(u => { const c = (p.imgColor || {})[u]; if (c && !(c in o)) o[c] = u; }); return o; })(), badge: p.badge, featured: p.featured, soldOut: soldOut(p) });
const sortedActive = () => db.products.filter(x => x.active).sort((a, b) => (a.sort - b.sort) || (b.created - a.created));

function cleanProduct(b, old = {}) {
  const images = [...new Set((Array.isArray(b.images) ? b.images : []).filter(u => upl(u)))].slice(0, 20);
  const colors = (Array.isArray(b.colors) ? b.colors : []).map(c => ({ name: str(c && c.name, 30), hex: hex(c && c.hex, '#000000') })).filter(c => c.name).slice(0, 20);
  return {
    ...old,
    name: str(b.name, 120) || 'Untitled',
    price: int(b.price), oldPrice: int(b.oldPrice), cost: int(b.cost),
    collection: db.collections.some(c => c.id === b.collection) ? b.collection : '',
    badge: str(b.badge, 24),
    description: str(b.description, 3000),
    details: (Array.isArray(b.details) ? b.details : []).map(x => str(x, 200)).filter(Boolean).slice(0, 30),
    sizes: (Array.isArray(b.sizes) ? b.sizes : []).map(x => str(x, 20)).filter(Boolean).slice(0, 30),
    colors,
    images: images,
    imgColor: Object.fromEntries(Object.entries(b.imgColor && typeof b.imgColor === 'object' ? b.imgColor : {}).filter(([u, c]) => images.includes(u) && colors.some(x => x.name === c))),
    colorPhotos: ['inherit', 'off', 'strict', 'mix'].includes(b.colorPhotos) ? b.colorPhotos : 'inherit',
    sizeGuide: str(b.sizeGuide, 2500),
    stock: b.stock === '' || b.stock == null ? null : int(b.stock),
    soldOut: !!b.soldOut, active: b.active !== false, featured: !!b.featured,
    sort: int(b.sort, -9999, 9999), layout: b.layout === 'stack' ? 'stack' : 'slider'
  };
}

function csvCell(v) { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }

/* ---------- pricing (single source of truth for quote + order) ---------- */
function findCoupon(code, subtotal) {
  const c = db.settings.coupons.find(x => x.active && x.code === String(code || '').trim().toUpperCase());
  if (!c) return { error: 'كود الخصم غير صالح' };
  if (c.min && subtotal < c.min) return { error: 'الحد الأدنى للطلب ' + c.min };
  if (c.limit && (c.used || 0) >= c.limit) return { error: 'انتهت صلاحية الكود' };
  const amount = c.type === 'percent' ? Math.round(subtotal * c.value / 100) : c.type === 'amount' ? Math.min(c.value, subtotal) : 0;
  return { c, amount };
}
function quote(b) {
  const raw = Array.isArray(b.items) ? b.items.slice(0, 20) : [];
  if (!raw.length) return { error: T('cartEmpty') };
  const lines = [], per = {};
  for (const it of raw) {
    const pr = db.products.find(x => x.id === (it && it.productId) && x.active);
    if (!pr) return { error: T('notFound') };
    if (soldOut(pr)) return { error: pr.name + ': ' + T('soldOut') };
    const size = str(it.size, 20), color = str(it.color, 30);
    if (pr.sizes.length && !pr.sizes.includes(size)) return { error: T('pickSize') };
    if (pr.colors.length && !pr.colors.some(c => c.name === color)) return { error: T('pickColor') };
    const qty = int(it.qty || 1, 1, 10);
    per[pr.id] = (per[pr.id] || 0) + qty;
    if (pr.stock != null && per[pr.id] > pr.stock) return { error: pr.name + ': ' + pr.stock };
    lines.push({ productId: pr.id, name: pr.name, size: pr.sizes.length ? size : '', color: pr.colors.length ? color : '', qty, unitPrice: pr.price, cost: pr.cost || 0 });
  }
  const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.qty, 0);
  let cp = null, couponError = '';
  if (b.coupon) { const r = findCoupon(b.coupon, subtotal); if (r.error) couponError = r.error; else cp = r; }
  const discount = cp ? cp.amount : 0;
  const s = db.settings, w = int(b.wilaya, 0, s.wilayas.length);
  const delivery = b.delivery === 'desk' && s.deskEnabled ? 'desk' : 'home';
  let fee = null, freeShip = false;
  if (w) {
    const o = (s.wilayaFees || {})[w] || {};
    fee = o[delivery] != null ? o[delivery] : (delivery === 'home' ? s.homeFee : s.deskFee);
    if ((cp && cp.c.type === 'shipping') || (s.freeOver > 0 && subtotal - discount >= s.freeOver)) { fee = 0; freeShip = true; }
  }
  return { lines, subtotal, discount, fee, freeShip, delivery, wilaya: w, coupon: cp ? cp.c.code : '', couponError, total: subtotal - discount + (fee || 0) };
}
function adjustStock(o, sign) {
  o.items.forEach(l => { const p = db.products.find(x => x.id === l.productId); if (p && p.stock != null) p.stock = Math.max(0, p.stock - sign * l.qty); });
}

/* ---------- static + meta tags for link previews ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };
function file(res, fp, cache) {
  fs.readFile(fp, (e, d) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': cache || 'no-cache', ...SEC });
    res.end(d);
  });
}
function metaTags(req, m) {
  const proto = req.headers['x-forwarded-proto'] || 'http', base = proto + '://' + req.headers.host;
  const img = m.image ? (m.image.startsWith('/') ? base + m.image : m.image) : '';
  return `<title>${escH(m.title)}</title><meta name="description" content="${escH(m.desc)}">` +
    `<meta property="og:type" content="website"><meta property="og:title" content="${escH(m.title)}"><meta property="og:description" content="${escH(m.desc)}">` +
    `<meta property="og:url" content="${escH(base + req.url.split('?')[0])}">${img ? `<meta property="og:image" content="${escH(img)}">` : ''}<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">`;
}
function pageHtml(req, res, name, meta) {
  fs.readFile(path.join(PUB, name), 'utf8', (e, h) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', ...SEC });
    res.end(meta ? h.replace('<!--META-->', metaTags(req, meta)) : h);
  });
}

/* ---------- router ---------- */
async function handle(req, res) {
  const u = new URL(req.url, 'http://x'); const p = u.pathname; const m = req.method;
  const host = (req.headers.host || '').replace(/^www\./, '');
  const s = db.settings;

  if (m === 'GET') {
    let mm;
    if (p === '/') return pageHtml(req, res, 'index.html', { title: s.seoTitle || s.storeName, desc: s.seoDesc || s.tagline || s.storeName, image: s.hero.image || s.logo });
    if ((mm = p.match(/^\/(?:p|landing)\/([\w-]+)$/))) {
      const x = db.products.find(q => q.id === mm[1] && q.active);
      return pageHtml(req, res, 'product.html', x ? { title: x.name + ' - ' + s.storeName, desc: x.description || x.name, image: x.images[0] } : { title: s.storeName, desc: s.storeName });
    }
    if (p === '/cart') return pageHtml(req, res, 'cart.html', { title: T('cart') + ' - ' + s.storeName, desc: s.storeName });
    if ((mm = p.match(/^\/page\/([\w-]+)$/))) {
      const x = db.pages.find(q => q.id === mm[1] && q.active);
      return pageHtml(req, res, 'page.html', { title: (x ? x.title : s.storeName) + ' - ' + s.storeName, desc: x ? x.content.slice(0, 150) : s.storeName });
    }
    if (p === '/admin') { res.setHeader('X-Frame-Options', 'DENY'); return pageHtml(req, res, 'admin.html'); }
    if (p === '/track.js' || p === '/store.js') return file(res, path.join(PUB, path.basename(p)));
    if (p.startsWith('/uploads/')) return file(res, path.join(UP, path.basename(p)), 'public, max-age=2592000');
  }

  /* public API */
  if (p === '/api/store' && m === 'GET') {
    return send(res, 200, {
      settings: publicSettings(), collections: db.collections.filter(c => c.active),
      products: sortedActive().map(productCard), pages: db.pages.filter(x => x.active).map(x => ({ id: x.id, title: x.title }))
    });
  }
  if (p === '/api/product' && m === 'GET') {
    const x = db.products.find(q => q.id === u.searchParams.get('id') && q.active);
    if (!x) return send(res, 404, { error: 'not found' });
    const { cost, ...pub } = x;
    return send(res, 200, { ...pub, soldOut: soldOut(x), stock: x.stock != null && x.stock <= 5 ? x.stock : null, related: sortedActive().filter(q => q.id !== x.id).slice(0, 4).map(productCard) });
  }
  if (p === '/api/page' && m === 'GET') {
    const x = db.pages.find(q => q.id === u.searchParams.get('id') && q.active);
    return x ? send(res, 200, { title: x.title, content: x.content }) : send(res, 404, { error: 'not found' });
  }
  if (p === '/api/quote' && m === 'POST') {
    const q = quote(await body(req, 6000));
    if (q.error) return send(res, 200, { error: q.error });
    return send(res, 200, { subtotal: q.subtotal, discount: q.discount, fee: q.fee, freeShip: q.freeShip, total: q.total, coupon: q.coupon, couponError: q.couponError, lines: q.lines.map(({ cost, ...l }) => l) });
  }
  if (p === '/api/visit' && m === 'POST') {
    const b = await body(req, 20000);
    const sid = str(b.sid, 40); if (!/^[a-z0-9]{8,40}$/.test(sid)) return send(res, 400, {});
    const now = Date.now(); let v = db.visitors[sid];
    if (!v) {
      const ids = Object.keys(db.visitors);
      if (ids.length > 20000) ids.sort((a, c) => db.visitors[a].last - db.visitors[c].last).slice(0, 2000).forEach(k => delete db.visitors[k]);
      v = db.visitors[sid] = {
        sid, first: now, last: now, hits: 0, pages: [], form: false, cart: false, ordered: false, seconds: 0, base: 0, ps: 0, pid: '',
        ip: ipOf(req), country: str(req.headers['cf-ipcountry'], 3), ...uaInfo(req.headers['user-agent']),
        source: sourceOf(b, host), campaign: str(b.utm_campaign, 60), medium: str(b.utm_medium, 30), fbclid: !!b.fbclid,
        ref: str(b.ref, 200), screen: str(b.screen, 20), lang: str(b.lang, 20), tz: str(b.tz, 60)
      };
    } else if (v.source === 'Direct') {
      const sr = sourceOf(b, host); if (sr !== 'Direct') { v.source = sr; v.campaign = str(b.utm_campaign, 60); }
    }
    v.last = now;
    if (b.event === 'view') v.hits++;
    if (b.event === 'form') v.form = true;
    if (b.event === 'cart') v.cart = true;
    if (b.event === 'lead') {
      const ph = String(b.phone || '').replace(/[\s.\-]/g, '');
      if (/^(\+213|0)[567]\d{8}$/.test(ph)) { v.leadPhone = ph; v.leadName = str(b.name, 80); v.leadProduct = str(b.page, 40); v.leadAt = now; }
    }
    const pg = str(b.page, 40); if (pg && !v.pages.includes(pg) && v.pages.length < 30) v.pages.push(pg);
    const pid = str(b.pid, 20);
    if (pid !== v.pid) { v.base += v.ps; v.pid = pid; v.ps = 0; }
    v.ps = Math.max(v.ps, Math.min(+b.seconds || 0, 86400)); v.seconds = v.base + v.ps;
    save();
    return send(res, 200, { ok: 1 });
  }
  if (p === '/api/order' && m === 'POST') {
    const ip = ipOf(req);
    if (throttled(orderTries, ip, 6, 600000)) return send(res, 429, { error: 'محاولات كثيرة، حاول لاحقاً' });
    const b = await body(req, 8000);
    const name = str(b.name, 80), commune = str(b.commune, 80);
    const phone = String(b.phone || '').replace(/[\s.\-]/g, '');
    if (name.length < 2) return send(res, 400, { error: 'الرجاء إدخال الاسم الكامل' });
    if (!/^(\+213|0)[567]\d{8}$/.test(phone)) return send(res, 400, { error: 'رقم الهاتف غير صحيح' });
    if (s.blocked.includes(phone.replace(/^\+213/, '0'))) return send(res, 400, { error: 'تعذر إتمام الطلب' });
    const q = quote(b);
    if (q.error) return send(res, 400, { error: q.error });
    if (b.coupon && q.couponError) return send(res, 400, { error: q.couponError });
    if (!q.wilaya) return send(res, 400, { error: 'الرجاء اختيار الولاية' });
    if (commune.length < 2) return send(res, 400, { error: 'الرجاء إدخال البلدية' });
    const dup = db.orders.some(o => o.phone === phone && Date.now() - o.created < 864e5);
    const order = {
      id: db.nextOrder++, created: Date.now(), status: 'new', items: q.lines, subtotal: q.subtotal, delivery: q.delivery, fee: q.fee,
      coupon: q.coupon, discount: q.discount, total: q.total, name, phone, wilaya: q.wilaya, wilayaName: s.wilayas[q.wilaya - 1], commune,
      note: '', dup, sid: str(b.sid, 40), ip
    };
    db.orders.unshift(order);
    adjustStock(order, 1);
    if (q.coupon) { const c = s.coupons.find(x => x.code === q.coupon); if (c) c.used = (c.used || 0) + 1; }
    if (db.visitors[order.sid]) db.visitors[order.sid].ordered = true;
    save(true);
    return send(res, 200, { id: order.id, total: order.total });
  }

  /* admin API */
  if (p === '/api/admin/login' && m === 'POST') {
    if (throttled(tries, ipOf(req), 8, 600000)) return send(res, 429, { error: 'Too many attempts. Try again in 10 minutes.' });
    const b = await body(req, 1000);
    if (!crypto.timingSafeEqual(sha(b.password), sha(ADMIN_PASSWORD))) return send(res, 401, { error: 'Wrong password' });
    const t = rid(32); sessions.set(t, Date.now() + 7 * 864e5);
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    return send(res, 200, { ok: 1 }, { 'Set-Cookie': `adm=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${7 * 86400}${secure}` });
  }
  if (p.startsWith('/api/admin/')) {
    if (!isAdmin(req)) return send(res, 401, { error: 'auth' });
    if (p === '/api/admin/logout' && m === 'POST') { sessions.delete(cookies(req).adm); return send(res, 200, { ok: 1 }, { 'Set-Cookie': 'adm=; HttpOnly; Path=/; Max-Age=0' }); }

    if (p === '/api/admin/data' && m === 'GET') {
      const visitors = Object.values(db.visitors).sort((a, c) => c.last - a.last).slice(0, 3000).map(({ base, ps, pid, ...v }) => v);
      return send(res, 200, { orders: db.orders, visitors, products: db.products, collections: db.collections, pages: db.pages, settings: s, textDefaults: TEXTS, uiSchema: UI });
    }
    if (p === '/api/admin/ping' && m === 'GET') {
      const now = Date.now();
      return send(res, 200, { orders: db.orders.length, fresh: db.orders.filter(o => o.status === 'new').length, live: Object.values(db.visitors).filter(v => now - v.last < 300000).length });
    }
    if (p === '/api/admin/backup' && m === 'GET') {
      flush();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="re-bel-backup-${new Date().toISOString().slice(0, 10)}.json"` });
      return res.end(JSON.stringify(db));
    }
    if (p === '/api/admin/orders.csv' && m === 'GET') {
      const cols = ['id', 'created', 'status', 'name', 'phone', 'wilayaName', 'commune', 'items', 'delivery', 'subtotal', 'fee', 'coupon', 'discount', 'total', 'note'];
      const row = o => cols.map(c => csvCell(c === 'created' ? new Date(o.created).toISOString() : c === 'items' ? o.items.map(l => `${l.name}${l.size ? ' ' + l.size : ''}${l.color ? ' ' + l.color : ''} x${l.qty}`).join(' | ') : o[c])).join(',');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="orders.csv"' });
      return res.end('\ufeff' + [cols.join(',')].concat(db.orders.map(row)).join('\n'));
    }
    let mm;
    if ((mm = p.match(/^\/api\/admin\/orders\/(\d+)$/))) {
      const i = db.orders.findIndex(o => o.id === +mm[1]); if (i < 0) return send(res, 404, {});
      const o = db.orders[i];
      if (m === 'DELETE') { if (!['cancelled', 'returned'].includes(o.status)) adjustStock(o, -1); db.orders.splice(i, 1); save(true); return send(res, 200, { ok: 1 }); }
      if (m === 'PATCH') {
        const b = await body(req, 5000), dead = x => ['cancelled', 'returned'].includes(x);
        if (['new', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'].includes(b.status)) {
          if (!dead(o.status) && dead(b.status)) adjustStock(o, -1);
          if (dead(o.status) && !dead(b.status)) adjustStock(o, 1);
          o.status = b.status;
        }
        if ('note' in b) o.note = str(b.note, 500);
        save(true); return send(res, 200, o);
      }
    }
    if (p === '/api/admin/products' && m === 'POST') {
      const b = await body(req, 80000);
      let id = slug(b.slug) || rid(7); if (db.products.some(x => x.id === id)) id += '-' + rid(3);
      const x = cleanProduct(b, { id, created: Date.now() });
      db.products.push(x); save(true); return send(res, 200, x);
    }
    if ((mm = p.match(/^\/api\/admin\/products\/([\w-]+)$/))) {
      const i = db.products.findIndex(x => x.id === mm[1]); if (i < 0) return send(res, 404, {});
      if (m === 'PUT') { const b = await body(req, 80000); db.products[i] = cleanProduct(b, db.products[i]); save(true); return send(res, 200, db.products[i]); }
      if (m === 'DELETE') { db.products.splice(i, 1); save(true); return send(res, 200, { ok: 1 }); }
    }
    if (p === '/api/admin/collections' && m === 'PUT') {
      const b = await body(req, 20000), seen = new Set();
      db.collections = (Array.isArray(b.collections) ? b.collections : []).map(c => ({ id: slug(c.id) || rid(6), name: str(c.name, 40), active: c.active !== false }))
        .filter(c => c.name && !seen.has(c.id) && seen.add(c.id)).slice(0, 40);
      db.products.forEach(x => { if (x.collection && !seen.has(x.collection)) x.collection = ''; });
      save(true); return send(res, 200, { collections: db.collections });
    }
    if (p === '/api/admin/pages' && m === 'PUT') {
      const b = await body(req, 100000), seen = new Set();
      db.pages = (Array.isArray(b.pages) ? b.pages : []).map(x => ({ id: slug(x.id) || rid(6), title: str(x.title, 80), content: str(x.content, 20000), active: x.active !== false }))
        .filter(x => x.title && !seen.has(x.id) && seen.add(x.id)).slice(0, 30);
      save(true); return send(res, 200, { pages: db.pages });
    }
    if (p === '/api/admin/settings' && m === 'PUT') {
      const b = await body(req, 60000), has = k => k in b;
      if (has('storeName')) s.storeName = str(b.storeName, 40) || 're-bel';
      if (has('logo')) s.logo = upl(b.logo);
      for (const k of ['tagline', 'announcement', 'homeTitle', 'footer', 'seoDesc']) if (has(k)) s[k] = str(b[k], k === 'seoDesc' ? 300 : 200);
      if (has('seoTitle')) s.seoTitle = str(b.seoTitle, 100);
      if (has('currency')) s.currency = str(b.currency, 10) || 'دج';
      if (has('accent')) s.accent = hex(b.accent, s.accent);
      if (has('bg')) s.bg = hex(b.bg, s.bg);
      if (has('ink')) s.ink = hex(b.ink, s.ink);
      if (has('radius')) s.radius = int(b.radius, 0, 24);
      if (has('cols')) s.cols = int(b.cols, 2, 5);
      if (has('ui') && b.ui && typeof b.ui === 'object') s.ui = cleanUi(b.ui, s.ui);
      if (has('deliveryNote')) s.deliveryNote = str(b.deliveryNote, 200);
      if (has('trust') && b.trust) s.trust = { enabled: !!b.trust.enabled, items: (Array.isArray(b.trust.items) ? b.trust.items : []).map(i => ({ icon: str(i && i.icon, 4), text: str(i && i.text, 60) })).filter(i => i.text).slice(0, 4) };
      if (has('font')) s.font = FONT_KEYS.includes(b.font) ? b.font : 'plex';
      if (has('headFont')) s.headFont = FONT_KEYS.includes(b.headFont) ? b.headFont : 'kufi';
      if (has('dir')) s.dir = b.dir === 'ltr' ? 'ltr' : 'rtl';
      if (has('showCollections')) s.showCollections = !!b.showCollections;
      if (has('hero') && b.hero) s.hero = { enabled: !!b.hero.enabled, image: upl(b.hero.image), title: str(b.hero.title, 100), subtitle: str(b.hero.subtitle, 200), button: str(b.hero.button, 30), link: str(b.hero.link, 200) || '#products' };
      if (has('whatsapp')) s.whatsapp = String(b.whatsapp || '').replace(/[^\d]/g, '').slice(0, 15);
      if (has('phone')) s.phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 16);
      for (const k of ['instagram', 'facebook', 'tiktok']) if (has(k)) s[k] = url(b[k]);
      if (has('homeFee')) s.homeFee = int(b.homeFee);
      if (has('deskFee')) s.deskFee = int(b.deskFee);
      if (has('deskEnabled')) s.deskEnabled = !!b.deskEnabled;
      if (has('freeOver')) s.freeOver = int(b.freeOver);
      if (has('wilayaFees')) {
        s.wilayaFees = {};
        for (const [k, v] of Object.entries(b.wilayaFees || {})) {
          const w = +k; if (!(w >= 1 && w <= s.wilayas.length) || !v) continue;
          const o = {}; for (const t of ['home', 'desk']) if (v[t] !== '' && v[t] != null && !isNaN(+v[t])) o[t] = int(v[t]);
          if (Object.keys(o).length) s.wilayaFees[w] = o;
        }
      }
      if (has('blocked')) s.blocked = (Array.isArray(b.blocked) ? b.blocked : String(b.blocked || '').split(/[\s,]+/)).map(x => String(x).replace(/[\s.\-]/g, '').replace(/^\+213/, '0')).filter(x => /^0[567]\d{8}$/.test(x)).slice(0, 500);
      if (has('metaPixel')) s.metaPixel = /^\d{5,20}$/.test(String(b.metaPixel).trim()) ? String(b.metaPixel).trim() : '';
      if (has('tiktokPixel')) s.tiktokPixel = /^[A-Za-z0-9]{8,30}$/.test(String(b.tiktokPixel).trim()) ? String(b.tiktokPixel).trim() : '';
      if (has('texts')) {
        s.texts = {};
        for (const k in TEXTS) { const v = str(b.texts && b.texts[k], 200); if (v && v !== TEXTS[k]) s.texts[k] = v; }
      }
      if (has('coupons')) {
        const old = Object.fromEntries(s.coupons.map(c => [c.code, c.used || 0]));
        s.coupons = (Array.isArray(b.coupons) ? b.coupons : []).map(c => ({
          code: str(c.code, 20).toUpperCase().replace(/\s/g, ''), type: ['percent', 'amount', 'shipping'].includes(c.type) ? c.type : 'percent',
          value: Math.max(0, +c.value || 0), min: int(c.min), limit: int(c.limit), used: old[str(c.code, 20).toUpperCase().replace(/\s/g, '')] || 0, active: c.active !== false
        })).filter(c => c.code && (c.value > 0 || c.type === 'shipping')).slice(0, 50);
      }
      save(true); return send(res, 200, s);
    }
    if (p === '/api/admin/upload' && m === 'POST') {
      const b = await body(req, 8e6);
      const mt = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(b.data || '');
      if (!mt) return send(res, 400, { error: 'Only png, jpg or webp images' });
      const name = rid(14) + (mt[1] === 'jpeg' ? '.jpg' : '.' + mt[1]);
      const buf = Buffer.from(mt[2], 'base64');
      fs.writeFileSync(path.join(UP, name), buf);
      if (global.REBEL_REMOTE) await global.REBEL_REMOTE.file(name, buf);
      return send(res, 200, { url: '/uploads/' + name });
    }
    return send(res, 404, { error: 'not found' });
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
}

http.createServer((req, res) => {
  handle(req, res).catch(e => { if (!res.headersSent) send(res, e.message === 'too large' ? 413 : 400, { error: 'bad request' }); else res.end(); });
}).listen(PORT, () => {
  console.log(`re-bel running on http://localhost:${PORT}   admin: http://localhost:${PORT}/admin`);
  if (pwFile) console.log(`Admin password: ${ADMIN_PASSWORD}   (saved in ${pwFile}; set ADMIN_PASSWORD to use your own)`);
});
