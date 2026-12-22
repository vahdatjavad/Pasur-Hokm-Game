/* One Durable Object for the whole site: which games are running, the history, "closed", and the admin sign-in.
   The admin's email and passcode are NOT in the code. They are secrets in Cloudflare: ADMIN_EMAIL and ADMIN_PASS. */
import {DurableObject} from 'cloudflare:workers';

const DAY = 86400000, TRIES = 5, PAUSE = 10 * 60000, SESSION = 30 * DAY;
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');

export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS live(code TEXT PRIMARY KEY, t INTEGER, data TEXT);
      CREATE TABLE IF NOT EXISTS runs(t0 INTEGER, code TEXT, t1 INTEGER, st TEXT, data TEXT, PRIMARY KEY(t0, code));
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS tries(ip TEXT PRIMARY KEY, n INTEGER, t INTEGER);
      CREATE TABLE IF NOT EXISTS sess(h TEXT PRIMARY KEY, t INTEGER);`);
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] }

  /* ---- from the games ---- */
  /* st of a run: play, done, stop (ended by the admin), open (nobody finished it) */
  report(code, x) {
    const now = Date.now(), d = JSON.stringify(x), old = x.at && this.one('SELECT st FROM runs WHERE t0 = ? AND code = ?', x.at, code);
    if (old?.st === 'stop') return;
    this.sql.exec('INSERT OR REPLACE INTO live VALUES(?, ?, ?)', code, now, d);
    if (!x.at || old?.st === 'done') return;
    const end = x.scr === 'end';
    this.sql.exec('INSERT OR REPLACE INTO runs VALUES(?, ?, ?, ?, ?)', x.at, code, end ? now : null, end ? 'done' : 'play', d);
  }
  gone(code, st = 'open') { this.sql.exec('DELETE FROM live WHERE code = ?', code); this.sql.exec("UPDATE runs SET st = ?, t1 = ? WHERE code = ? AND st = 'play'", st, Date.now(), code) }
  closed() { return this.one("SELECT v FROM kv WHERE k = 'closed'")?.v === '1' }

  /* ---- the admin ---- */
  async login(ip, email, pass) {
    const now = Date.now(); this.sql.exec('DELETE FROM tries WHERE t < ?', now - PAUSE); this.sql.exec('DELETE FROM sess WHERE t < ?', now);
    if ((this.one('SELECT n FROM tries WHERE ip = ?', ip)?.n || 0) >= TRIES) return {err: 'wait'};
    if (!this.env.ADMIN_EMAIL || !this.env.ADMIN_PASS) return {err: 'off'};
    const ok = String(email).trim().toLowerCase() === this.env.ADMIN_EMAIL.trim().toLowerCase() && String(pass).trim() === this.env.ADMIN_PASS;
    if (!ok) { this.sql.exec('INSERT INTO tries VALUES(?, 1, ?) ON CONFLICT(ip) DO UPDATE SET n = n + 1, t = excluded.t', ip, now); return {err: 'wrong'} }
    this.sql.exec('DELETE FROM tries WHERE ip = ?', ip);
    const token = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''), h = await hash(token);
    this.sql.exec('INSERT INTO sess VALUES(?, ?)', h, now + SESSION); return {token, age: SESSION / 1000};
  }
  async ok(token) { return !!token && !!this.one('SELECT 1 AS x FROM sess WHERE h = ? AND t > ?', await hash(token), Date.now()) }
  async logout(token) { this.sql.exec('DELETE FROM sess WHERE h = ?', await hash(token)) }
  data(before) {
    const row = r => ({...JSON.parse(r.data), code: r.code, t0: r.t0, t1: r.t1, st: r.st});
    const runs = this.sql.exec("SELECT * FROM runs WHERE st != 'play' AND t0 < ? ORDER BY t0 DESC LIMIT 31", before || 9e15).toArray();
    return {closed: this.closed(), now: before ? [] : this.list(), total: this.one("SELECT COUNT(*) AS n FROM runs WHERE st != 'play'").n, runs: runs.slice(0, 30).map(row), more: runs.length > 30};
  }
  /* games that run, and waiting rooms with somebody in them */
  list() { return this.sql.exec('SELECT * FROM live ORDER BY t DESC').toArray().map(r => ({...JSON.parse(r.data), code: r.code, t: r.t})).filter(x => x.scr === 'game' || x.scr === 'res' || x.ppl.some(p => p.on)) }
  async stop(code) {
    const l = code ? [code] : this.sql.exec('SELECT code FROM live').toArray().map(r => r.code); let n = 0;
    for (let i = 0; i < l.length; i += 20) await Promise.all(l.slice(i, i + 20).map(async c => { await this.env.GAME.get(this.env.GAME.idFromName(c)).stop(); this.gone(c, 'stop'); n++ }));
    return n;
  }
  close(v) { this.sql.exec("INSERT OR REPLACE INTO kv VALUES('closed', ?)", v ? '1' : '0') }
}
