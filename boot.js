'use strict';
/* Start file. Keeps your data safe on free hosts that wipe their disk on every restart.
   If SUPABASE_URL + SUPABASE_KEY are set, orders/products/settings and photos are copied to your
   free Supabase database and restored on start. If they are not set, it just runs normally. */
const fs = require('fs'), path = require('path');
const URL_ = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, ''), KEY = (process.env.SUPABASE_KEY || '').trim();
const DATA = path.join(__dirname, 'data'), UP = path.join(__dirname, 'uploads');
fs.mkdirSync(DATA, { recursive: true }); fs.mkdirSync(UP, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  if (URL_ && KEY) {
    const H = { apikey: KEY, 'Content-Type': 'application/json', 'User-Agent': 're-bel' };
    if (!KEY.startsWith('sb_')) H.Authorization = 'Bearer ' + KEY;   /* new-style keys must go in apikey only */
    const api = (p, o = {}) => fetch(URL_ + '/rest/v1/' + p, { ...o, headers: { ...H, ...(o.headers || {}) } });
    const upsert = (key, value) => api('kv?on_conflict=key', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ key, value }) });

    try {
      const r = await api('kv?select=key,value');
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
      const rows = await r.json(); let n = 0;
      for (const { key, value } of rows) {
        if (key === 'db') fs.writeFileSync(path.join(DATA, 'db.json'), value);
        else if (/^up:[\w.-]+$/.test(key)) { fs.writeFileSync(path.join(UP, key.slice(3)), Buffer.from(value, 'base64')); n++; }
      }
      console.log(`Restored from Supabase: ${rows.some(x => x.key === 'db') ? 'store data' : 'no data yet (first run)'} + ${n} photos`);
    } catch (e) {
      /* never start empty: an empty start would overwrite your real data in Supabase */
      console.error('Could not reach Supabase, so I will NOT start (to protect your data): ' + e.message);
      process.exit(1);
    }

    let pending = null, busy = false, last = 0, timer = null, armed = false;
    async function push() {
      armed = false;
      if (busy || pending == null) return;
      busy = true; const s = pending; pending = null;
      try { const r = await upsert('db', s); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200)); last = Date.now(); }
      catch (e) { console.error('Supabase save failed, will retry:', e.message); if (pending == null) pending = s; arm(15000); }
      busy = false;
      if (pending != null && !armed) arm(0);
    }
    function arm(ms) { clearTimeout(timer); armed = true; timer = setTimeout(push, ms); }
    global.REBEL_REMOTE = {
      /* orders and edits are sent right away; visitor pings are batched (at most every 30 s) */
      save(s, urgent) { pending = s; if (urgent) arm(0); else if (!armed) arm(Math.max(0, 30000 - (Date.now() - last))); },
      async file(name, buf) {
        for (let i = 0; i < 3; i++) { try { const r = await upsert('up:' + name, buf.toString('base64')); if (r.ok) return; } catch {} await sleep(500); }
        console.error('Could not back up photo', name);
      },
      async drain() { clearTimeout(timer); for (let i = 0; i < 40 && (pending != null || busy); i++) { if (busy) await sleep(150); else await push(); } }
    };
    console.log('Supabase backup is ON');
  } else {
    console.log('Supabase backup is OFF (set SUPABASE_URL and SUPABASE_KEY). Fine for testing, but free hosts erase local files on restart.');
  }
  require('./server.js');
}
main();
