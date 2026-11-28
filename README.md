# re-bel store (flat version: all files in one folder, easy to upload from a phone)

Files: boot.js (start file), server.js, package.json, store.js, track.js,
       index.html, product.html, cart.html, page.html, admin.html

Start:  npm start        (needs Node 18+)
Store:  /       Dashboard: /admin

Environment variables:
  ADMIN_PASSWORD   your dashboard password (required on a host)
  SUPABASE_URL     free database backup (so a free host can't erase your orders/photos)
  SUPABASE_KEY     the Supabase *secret* key (keep it private, never put it in GitHub)

Supabase one-time SQL:
  create table kv (key text primary key, value text not null);
  alter table kv enable row level security;
