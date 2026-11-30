# re-bel store (v2) — flat folder, easy to upload from a phone

Files: boot.js (start), server.js, package.json, store.js, track.js,
       index.html, product.html, cart.html, page.html, admin.html

Start:  npm start     (Node 18+)       Store: /      Dashboard: /admin

Environment variables (set them on the host, never in GitHub):
  ADMIN_PASSWORD   dashboard password
  SUPABASE_URL     free database backup URL
  SUPABASE_KEY     Supabase *secret* key

Supabase one-time SQL:
  create table kv (key text primary key, value text not null);
  alter table kv enable row level security;
  grant select, insert, update, delete on public.kv to service_role;

UPDATING: upload the new files to the same GitHub repo (same names overwrite). The host redeploys
by itself; your products, orders, photos and settings are kept (they live in Supabase).
