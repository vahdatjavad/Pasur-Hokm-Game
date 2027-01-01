/* Cloudflare Worker. One Durable Object keeps one tournament. */
import {DurableObject} from 'cloudflare:workers';
import {Core, cleanName, STICKER_WAIT} from '../public/core.js';
import {Hub} from './hub.js';
export {Hub};

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ', CODE = /^[A-HJKMNP-Z]{5}[1-9]$/;
const DAY = 86400000, STALE = 25000;

const hubOf = env => env.HUB.get(env.HUB.idFromName('hub'));
const json = (x, status = 200, h = {}) => Response.json(x, {status, headers: {'Cache-Control': 'no-store', ...h}});

/* the admin page. Every request is checked here, not only in the page. */
async function admin(req, env, u) {
  const hub = hubOf(env), what = u.pathname.slice('/api/admin/'.length), token = req.headers.get('Cookie')?.match(/(?:^|;\s*)adm=([0-9a-f]{64})/)?.[1];
  const cookie = (v, age) => ({'Set-Cookie': `adm=${v}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${u.protocol === 'https:' ? '; Secure' : ''}`});
  if (req.method === 'POST' && req.headers.get('Origin') !== u.origin) return json({err: 'origin'}, 403);
  const body = async () => { try { const t = await req.text(); return t.length < 1000 && JSON.parse(t) || {} } catch { return {} } };
  if (what === 'login' && req.method === 'POST') {
    const b = await body(), r = await hub.login(req.headers.get('CF-Connecting-IP') || 'local', b.email ?? '', b.pass ?? '');
    return r.err ? json(r, r.err === 'wait' ? 429 : r.err === 'off' ? 503 : 401) : json({ok: true}, 200, cookie(r.token, r.age));
  }
  if (!await hub.ok(token)) return json({err: 'login'}, 401);
  if (what === 'data' && req.method === 'GET') return json(await hub.data(+u.searchParams.get('before') || 0));
  if (req.method !== 'POST') return json({err: 'unknown'}, 404);
  if (what === 'logout') { await hub.logout(token); return json({ok: true}, 200, cookie('', 0)) }
  if (what === 'close' || what === 'open') { await hub.close(what === 'close'); return json({ok: true}) }
  if (what === 'endall') return json({ok: true, n: await hub.stop()});
  if (what === 'end') { const b = await body(); return CODE.test(b.code) ? json({ok: true, n: await hub.stop(b.code)}) : json({err: 'code'}, 400) }
  return json({err: 'unknown'}, 404);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/api/admin/')) return admin(req, env, u);
    if (u.pathname === '/api/state') return json({closed: await hubOf(env).closed()});
    if (u.pathname === '/api/new' && req.method === 'POST') {
      if (req.headers.get('Origin') !== u.origin) return new Response('Forbidden', {status: 403});
      if (await hubOf(env).closed()) return json({err: 'closed'}, 423);
      for (let i = 0; i < 5; i++) {
        const code = [...crypto.getRandomValues(new Uint32Array(6))].map((x, j) => j < 5 ? ABC[x % ABC.length] : 1 + x % 9).join('');   // 5 letters and a number, like KTRMB7
        if (await env.GAME.get(env.GAME.idFromName(code)).create(code, u.searchParams.get('game'))) return Response.json({code});
      }
      return new Response('Try again', {status: 503});
    }
    const m = u.pathname.match(/^\/api\/ws\/([A-Z]+[1-9])$/);
    if (m && CODE.test(m[1])) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', {status: 426});
      if (req.headers.get('Origin') !== u.origin) return new Response('Forbidden', {status: 403});
      return env.GAME.get(env.GAME.idFromName(m[1])).fetch(req);
    }
    return new Response('Not found', {status: 404});
  }
};

export class Game extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.core = null; this.timer = null; this.rate = new Map(); this.stk = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'q'));
    ctx.blockConcurrencyWhile(async () => {
      const S = await ctx.storage.get('s'); if (!S) return;
      this.core = new Core(S); this.code = S.code; const now = Date.now(), on = new Set(this.socks().map(w => w.deserializeAttachment()?.id));
      for (const p of S.ppl) if (p.on && !on.has(p.id)) this.core.online(p.id, false, now);
      this.arm();
    });
  }
  socks() { return this.ctx.getWebSockets() }
  async create(code, kind) {
    if (this.core) return false;
    this.core = Core.make(code, false, kind); this.code = code; await this.ctx.storage.put('s', this.core.S); await this.ctx.storage.setAlarm(Date.now() + DAY); this.seen = Date.now(); return true;
  }
  async fetch() {
    const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b);
    if (!this.core) { b.send('{"err":"nogame"}'); b.close(4004, 'nogame') }
    return new Response(null, {status: 101, webSocket: a});
  }
  webSocketMessage(ws, data) {
    const c = this.core, now = Date.now(); if (!c || typeof data !== 'string' || data.length > 1000) return;
    const r = this.rate.get(ws) || {t: now, n: 0}; if (now - r.t > 5000) { r.t = now; r.n = 0 } this.rate.set(ws, r); if (++r.n > 40) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(data) } catch { return } if (!m || typeof m !== 'object') return;
    let id = ws.deserializeAttachment()?.id;
    if (m.t === 'hello') {
      if (id || typeof m.key !== 'string' || !/^[\w-]{20,60}$/.test(m.key)) return;
      if (!c.S.ppl.some(p => p.key === m.key) && !cleanName(m.name)) { ws.send('{"err":"name"}'); return }
      const j = c.join(m.key, m.name, now); if (j.err) { ws.send(JSON.stringify(j)); ws.close(4005, j.err); return }
      for (const w of this.socks()) if (w !== ws && w.deserializeAttachment()?.id === j.id) { w.serializeAttachment({}); try { w.send('{"err":"other"}'); w.close(4006, 'other') } catch {} }
      ws.serializeAttachment({id: j.id, k: m.k === 1}); this.push(); return;   // k: this page knows stickers
    }
    if (!id || !c.P(id)) return;
    const back = c.online(id, true, now);           // a sleeping phone woke up
    if (m.t === 'sync') { if (back) this.push(); else { this.arm(); this.send(ws, id, now) } return }
    if (m.t === 'stk') {
      const to = now - (this.stk.get(id) || 0) >= STICKER_WAIT - 500 && c.sticker(id, m.s); if (back) this.push(); if (!to) return; this.stk.set(id, now);
      const x = JSON.stringify({stk: {id, s: m.s}}); for (const w of this.socks()) { const a = w.deserializeAttachment(); if (a?.k && to.includes(a.id)) try { w.send(x) } catch {} } return;
    }
    if (m.t === 'start') return this.start(ws, id, m);
    const ok = c.msg(id, m, now);
    if (m.t === 'leave' && ok) { ws.serializeAttachment({}); ws.close(4007, 'left') }
    if (m.t === 'kick' && ok) for (const w of this.socks()) if (w.deserializeAttachment()?.id === m.id) { w.serializeAttachment({}); try { w.send('{"err":"kicked"}'); w.close(4009, 'kicked') } catch {} }
    if (ok || back) this.push(); else this.send(ws, id, now);
  }
  /* no new game starts while the admin has closed the site */
  async start(ws, id, m) {
    let shut = false; try { shut = await hubOf(this.env).closed() } catch {}
    const now = Date.now(), c = this.core; if (!c?.P(id)) return;
    if (shut) { try { ws.send('{"note":"closed"}') } catch {} return this.send(ws, id, now) }
    if (c.msg(id, m, now)) this.push(); else this.send(ws, id, now);
  }
  /* tell the admin page about this game, but only when something changed */
  tell() {
    const x = this.core.summary(), s = JSON.stringify(x); if (s === this.sig) return; this.sig = s;
    this.rep = hubOf(this.env).report(this.code, x).catch(() => { this.sig = '' }); this.ctx.waitUntil(this.rep);
  }
  /* the admin ends this game */
  async stop() {
    for (const w of this.socks()) { w.serializeAttachment({}); try { w.send('{"err":"ended"}'); w.close(4010, 'ended') } catch {} }
    this.core = null; clearTimeout(this.timer); await this.rep; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
  }
  webSocketClose(ws) { this.gone(ws) }
  webSocketError(ws) { this.gone(ws) }
  gone(ws) {
    this.rate.delete(ws); const id = ws.deserializeAttachment()?.id; if (!id || !this.core) return;
    ws.serializeAttachment({});
    if (!this.socks().some(w => w !== ws && w.deserializeAttachment()?.id === id) && this.core.online(id, false, Date.now())) this.push();
  }
  send(ws, id, now) { try { ws.send(JSON.stringify(this.core.view(id, now))) } catch {} }
  push() {
    const now = Date.now(); this.ctx.storage.put('s', this.core.S);
    for (const w of this.socks()) { const id = w.deserializeAttachment()?.id; if (id && this.core.P(id)) this.send(w, id, now) }
    this.tell(); this.arm();
  }
  /* phones that went to sleep do not close the connection, so look at the last ping */
  stale(now) {
    let ch = false; if (this.core.S.scr === 'lobby') return ch;
    for (const w of this.socks()) { const a = w.deserializeAttachment(), id = a?.id; if (!id) continue; const t = this.ctx.getWebSocketAutoResponseTimestamp(w); if (t && now - t.getTime() > STALE && this.core.online(id, false, now)) ch = true }
    return ch;
  }
  arm() {
    clearTimeout(this.timer); this.timer = null; const c = this.core; if (!c) return; let at = c.nextAt(); const now = Date.now();
    if (c.anyone() && (c.S.scr === 'game' || c.S.scr === 'spy')) at = Math.min(at || Infinity, now + 8000);
    if (at) this.timer = setTimeout(() => { const n = Date.now(), a = this.stale(n), b = c.tick(n); if (a || b) this.push(); else this.arm() }, Math.max(5, at - now));
  }
  /* delete games that nobody uses */
  async alarm() {
    if (this.socks().length) return this.ctx.storage.setAlarm(Date.now() + DAY);
    const last = Math.max(0, ...(this.core?.S.ppl || []).map(p => p.lost || 0));
    if (Date.now() - last < DAY) return this.ctx.storage.setAlarm(last + DAY);
    this.core = null; clearTimeout(this.timer); await this.ctx.storage.deleteAll();
    if (this.code) try { await this.rep; await hubOf(this.env).gone(this.code) } catch {}
  }
}
