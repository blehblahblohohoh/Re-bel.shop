/* re-bel visitor tracking — set window.PAGE_ID before loading ('home', 'cart' or the product id) */
const sid = (() => {
  const mk = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  try { let s = localStorage.getItem('sid'); if (!s || !/^[a-z0-9]{8,40}$/.test(s)) { s = mk(); localStorage.setItem('sid', s); } return s; } catch { return mk(); }
})();
const _qs = new URLSearchParams(location.search);
const _pid = Math.random().toString(36).slice(2, 10);
let seconds = 0;
/* events: view | ping | form | cart | lead (lead sends {name, phone} so you can call people who did not finish) */
function track(event, beacon, extra) {
  const body = JSON.stringify(Object.assign({
    sid, pid: _pid, event, seconds, page: window.PAGE_ID || 'home', ref: document.referrer, fbclid: _qs.has('fbclid'),
    utm_source: _qs.get('utm_source') || '', utm_medium: _qs.get('utm_medium') || '', utm_campaign: _qs.get('utm_campaign') || '',
    screen: screen.width + 'x' + screen.height, lang: navigator.language, tz: Intl.DateTimeFormat().resolvedOptions().timeZone
  }, extra || {}));
  if (beacon && navigator.sendBeacon) navigator.sendBeacon('/api/visit', new Blob([body], { type: 'application/json' }));
  else fetch('/api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}
track('view');
setInterval(() => { if (!document.hidden) seconds++; }, 1000);
setInterval(() => { if (!document.hidden) track('ping'); }, 15000);
document.addEventListener('visibilitychange', () => { if (document.hidden) track('ping', true); });
