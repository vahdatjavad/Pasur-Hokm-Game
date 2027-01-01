/* One tournament: players, host, rooms, rounds, time limits, lost connections.
   No network code here. The server runs it online; the page runs it for "Play alone". */
import {newGame, startHand, hStart, hCanRedeal, hRedeal, hChoose, hSuit, hApply, hBest, hLegal, hWin, apply, best, takes, isSur, stepBot, shuf} from './engine.js';
import {open as spyOpen, act as spyAct, see as spySee, tick as spyTick, nextAt as spyAt, drop as spyDrop, settle as spySettle, best as spyBest, plan as spyPlan, defaults, change} from './spy.js';
import {kNew, kMove, kBest, kBot, kLegal, kFine, kTak, canTak, kr, top, GIFTS, packs} from './khabis.js';

export const LENS = {pasur: [0, 62], hokm: [1, 3, 7], khabis: [1], spy: [1]}, CUTS = [0, 40, 45, 50, 55], TURNS = [15, 20, 30, 45, 60], MAX = 16;
export const KINDS = Object.keys(LENS); // the games
/* how long a computer player waits before it plays: choosing the hokm, a card in Hokm, a card in Pasur. 'turbo' is only for Play alone. */
export const PACE = {slow: [3000, 2500, 2500], norm: [2000, 1500, 1500], fast: [1300, 450, 700], turbo: [585, 200, 315]};
/* stickers: the last letter is w (woman) or m (man). The pictures are in public/stickers. */
export const STICKERS = ['respect-w', 'respect-m'], STICKER_WAIT = 4000;
export const BOTS = [0, 1, 2, 3, 4, 5]; // computer players in 7 Khabis
const REFS = 4, CATCH = 3000; // admins who do not play in one room; how long a player has to say "tak kart"
const GRACE = 6000;        // a short break in the connection is not shown to the others
const AWAY = 20000;       // Spy: a phone that is away for this time does not stop the others. A phone may sleep while people talk
const HAND_PAUSE = 20000;  // the next hand waits until everybody presses the button. Only when nobody in the room is connected it starts by itself after this time
const ROUND_PAUSE = 30000; // the same for the next match
const HOST_GAME = 30000, HOST_LOBBY = 180000; // the host role moves after this time offline

/* how long the page shows one move */
export const animMs = e => !e ? 0 : e.k === 'kh' ? (e.win != null ? 2200 : e.a === 'give' ? 1300 : e.a === 'fine' ? 1200 : 750) : e.k === 'hokm' ? 1700 : e.win != null ? (e.win >= 0 ? 1500 : 420) : e.sur ? 2100 : e.t.length ? 1250 : 650;
export const cleanName = s => String(s ?? '').replace(/[\p{C}\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);

/* The name decides who is an admin of a room: "admin" only watches and gives penalties ('ref'),
   "Sara admin" plays and can give penalties too ('adm'). The word is taken out of the name, the page shows it as a badge. */
const ADM = /admin|ادمین/giu;
export function role(raw) {
  const s = String(raw ?? '').replace(/[\p{C}\u2028\u2029]/gu, ' ').slice(0, 40); if (s.search(ADM) < 0) return {name: cleanName(s)};
  const name = cleanName(s.replace(ADM, ' ').replace(/^[\s+_.,:()\-]+|[\s+_.,:()\-]+$/gu, '')); return name && !/^\d+$/.test(name) ? {name, role: 'adm'} : {name: 'Admin', role: 'ref'};
}

const MOVES = ['play', 'hokm', 'redeal', 'draw', 'pass', 'give', 'tak', 'catch', 'sub', 'ready']; // not during a pause

export class Core {
  constructor(S) { this.S = S }
  static make(code, solo, kind) {
    return new Core({code, solo: !!solo, scr: 'lobby', ppl: [], next: 1, host: 0, owner: 0, moved: false, kind: KINDS.includes(kind) && !(solo && kind === 'spy') ? kind : 'pasur', len: {pasur: 0, hokm: 1, khabis: 1, spy: 1}, bots: solo ? 3 : 0, gift: 'hand', turn: 30, cover: true, redeal: false, two: false, cut: 50, mode: 'rand', pace: 'norm', rooms: [], line: null, T: null, resAt: 0, say: [], sayN: 0});
  }
  /* ---- helpers ---- */
  P(id) { return this.S.ppl.find(p => p.id === id) }
  isBot(id) { const p = id > 0 && this.P(id); return !p || p.bot }
  live(id) { const p = this.P(id); return !!p && p.on && !p.bot }
  anyone() { return this.S.ppl.some(p => p.on) }
  get round() { const r = this.S.T?.rounds; return r ? r[r.length - 1] : null }
  matchOf(id) { return this.S.scr === 'lobby' ? null : this.round?.ms.find(m => m.seats.includes(id)) || null }
  tell(k, id, to) { this.S.say = [...this.S.say, {n: ++this.S.sayN, k, id, to: to || null}].slice(-10) }
  get kh() { return this.S.kind === 'khabis' } // 7 Khabis: everybody at one table
  get one() { return this.kh || this.S.kind === 'spy' } // games with everybody at one table
  /* Spy: the settings, and what its rules need to know about a person */
  get ys() { return this.S.ys ||= defaults() }
  spyOk() { const s = this.ys; if (!this.P(s.giver)) s.giver = this.S.host; return spyPlan(s, this.players.map(p => p.id)) }
  yx(id) { return {host: this.S.host === id, on: i => { const p = this.P(i); return !!p && !p.left && (p.on || !p.told) }, ids: this.players.filter(p => !p.left).map(p => p.id)} }
  get hostWait() { return this.S.scr === 'lobby' || this.S.scr === 'spy' ? HOST_LOBBY : HOST_GAME }
  get players() { return this.S.ppl.filter(p => p.role !== 'ref') }
  get size() { return this.S.two && this.S.kind === 'pasur' ? 2 : 4 } // players at one table
  sp() { return this.S.pace === 'turbo' ? .45 : 1 }

  /* ---- players ---- */
  join(key, name, now) {
    const S = this.S, who = role(name); if (S.solo && who.role) who.role = 'adm'; // in "Play alone" the admin plays too
     let p = S.ppl.find(p => p.key === key);
    if (!p) {
      if (who.role === 'ref' ? S.ppl.length - this.players.length >= REFS : this.players.length >= MAX) return {err: 'full'};
      const base = cleanName(who.name) || 'Player'; let n = base, i = 2;
      while (S.ppl.some(q => q.name.toLowerCase() === n.toLowerCase())) n = base.slice(0, 11) + ' ' + i++;
      p = {id: S.next++, key, name: n, on: false, lost: now, told: false, bot: false, left: false};
      if (who.role) p.role = who.role; S.ppl.push(p); if (!S.host) S.host = S.owner = p.id;
      if (S.scr === 'lobby' && p.role !== 'ref') this.place(p.id);
    } else if (who.role && !p.role) { // the same person comes back and is an admin now
      p.role = 'adm'; if (who.role === 'ref' && S.scr === 'lobby') { p.role = 'ref'; this.unseat(p.id) }
    }
    this.online(p.id, true, now); return {id: p.id};
  }
  online(id, on, now) {
    const S = this.S, p = this.P(id); if (!p || p.on === on) return false;
    const first = on && !this.anyone(); p.on = on;
    if (on) {
      const m = this.matchOf(id);
      if (m && (p.told || p.bot)) this.tell('back', id, m.seats);
      p.bot = p.left = p.told = false;
      if (S.moved && id === S.owner && S.host !== id) { S.host = id; S.moved = false; this.tell('host', id) }
      if (!this.live(S.host) && !this.hold(S.host) && S.host !== id && S.scr !== 'lobby' && !S.ppl.some(q => q.id !== id && q.on)) { S.host = id; S.moved = true }
    } else p.lost = now;
    if (S.scr === 'game') for (const m of this.round.ms) {
      const t = m.seats[m.g.turn];
      if (first || m.g.phase !== 'hand' && (t === id || m.seats.includes(id) && t > 0 && !this.isBot(t) && !this.P(t).on)) this.plan(m, now);
      else if (m.g.phase === 'hand') this.ready(m, now);
    }
    if (S.scr === 'res') this.readyRes(now);
    if (S.scr === 'spy') spySettle(S.sp, now, this.yx(id));
    return true;
  }
  /* ---- seats in the lobby ---- */
  renum() { let k = 0; this.S.rooms = this.S.rooms.map(r => r.map(x => x < 0 ? -(++k) : x)) }
  mix() {
    const S = this.S, z = this.size, p = shuf(this.players.map(x => x.id));
    if (S.kind === 'spy') { S.rooms = p.length ? [this.players.map(x => x.id)] : []; return }
    if (this.kh) {
      const b = Math.min(MAX - p.length, Math.max(S.bots ?? 0, 2 - p.length)), bot = Array.from({length: b}, (_, i) => -1 - i); let k = 0;
      if (S.line) { // somebody chose the order: it stays. New people sit at the end, people who left go out.
        const l = S.line.filter(x => x < 0 ? k++ < b : p.includes(x)), add = this.players.map(x => x.id).filter(x => !l.includes(x));
        S.rooms = [[...l, ...add, ...bot.slice(0, Math.max(0, b - k))]]; this.renum(); S.line = [...S.rooms[0]];
      } else S.rooms = [[...p, ...bot]];
      return;
    }
    const n = Math.max(1, Math.ceil(p.length / z));
    if (S.solo) { S.rooms = [[p[0], -1, -2, -3].slice(0, z)]; return }
    S.rooms = Array.from({length: n}, () => []); p.forEach((x, i) => S.rooms[i % n].push(x));
    S.rooms = S.rooms.map(r => { while (r.length < z) r.push(-1); return shuf(r) }); this.renum();
  }
  place(id) {
    const S = this.S; if (this.one || S.mode === 'rand' || !S.rooms.length) return this.mix();
    const r = S.rooms.find(r => r.some(x => x < 0)); if (r) r[r.findIndex(x => x < 0)] = id; else S.rooms.push([id, -1, -1, -1].slice(0, this.size)); this.renum();
  }
  drop(id) {
    const S = this.S; S.ppl = S.ppl.filter(p => p.id !== id);
    if (S.owner === id) S.owner = 0;
    if (S.host === id) S.host = (S.ppl.find(p => p.on) || S.ppl[0])?.id || 0;
    this.unseat(id);
  }
  unseat(id) {
    const S = this.S; if (this.one || S.mode === 'rand') return this.mix();
    S.rooms = S.rooms.map(r => r.map(x => x === id ? -1 : x));
    while (S.rooms.length > Math.max(1, Math.ceil(this.players.length / this.size))) {
      S.rooms.sort((a, b) => b.filter(x => x > 0).length - a.filter(x => x > 0).length);
      for (const x of S.rooms.pop()) if (x > 0) { const r = S.rooms.find(r => r.some(y => y < 0)); r[r.findIndex(y => y < 0)] = x }
    }
    this.renum();
  }

  /* ---- matches ---- */
  mk(seats, now) { const S = this.S, m = {seats, g: this.kh ? kNew(seats.length, S.gift) : newGame(S.len[S.kind], S.kind, seats.length, S.cut ?? 50), n: 1, ev: null, do: null, at: 0, dl: 0, ask: null, askN: 0, ready: []}; this.plan(m, now, 600); return m }
  /* decide what happens next in a match, and when */
  plan(m, now, wait = 0) {
    const S = this.S, g = m.g; if (m.pz) return; m.do = null; m.at = m.dl = 0; m.ask = null;   // after a pause, resume() makes a new plan
    if (g.phase === 'over') return;
    if (g.phase === 'hand') return this.ready(m, now);
    const id = m.seats[g.turn], t = now + wait, sec = S.turn * 1000;
    if (this.isBot(id)) { m.do = 'bot'; m.at = t + PACE[S.pace || 'norm'][g.phase === 'hokm' ? 0 : g.kind === 'hokm' ? 1 : 2]; return }
    const p = this.P(id);
    if (p.on) { m.dl = t + sec; if (S.cover) { m.do = 'late'; m.at = m.dl + 800 } return }
    const t0 = Math.max(t, p.lost + GRACE);
    if (m.seats.some(x => x !== id && this.live(x))) { m.do = 'ask'; m.at = t0 }
    else { m.do = 'auto'; m.at = t0 + sec }   // nobody in the room can answer the popup
  }
  run(m, now) {
    const S = this.S, g = m.g, id = m.seats[g.turn];
    if (m.do === 'bot' || m.do === 'late') this.step(m, this.auto(g), now, m.do === 'late');
    else if (m.do === 'ask') { m.ask = {id, n: ++m.askN}; m.at = now + S.turn * 1000 }
    else if (m.do === 'auto') this.sub(m, id, now);
    else if (m.do === 'hand') this.nextHand(m, now);
  }
  auto(g) { return g.kind === 'khabis' ? kBest(g, g.turn) : g.phase === 'hokm' ? {s: hSuit(g)} : g.kind === 'hokm' ? {c: hBest(g, g.turn)} : best(g, g.turn) }
  sub(m, id, now) { this.P(id).bot = true; this.tell('bot', id, m.seats); this.plan(m, now) }
  /* a person who came late takes the seat of a computer player, with its cards and score */
  sit(m, s, id, now) {
    const S = this.S, old = m.seats[s]; m.seats[s] = id; S.rooms = S.rooms.map(r => r.map(x => x === old ? id : x)); if (S.line) S.line = S.line.map(x => x === old ? id : x); this.tell('sit', id);
    if (m.g.phase !== 'hand' && (m.g.turn === s || m.do === 'auto')) this.plan(m, now, 600);   // their turn now, or now somebody can answer the popup
  }
  step(m, mv, now, late) {
    const g = m.g, s = g.turn; let ev;
    if (g.kind === 'khabis') { ev = {...kMove(g, mv), k: 'kh'}; this.ones(m, now) }
    else if (g.phase === 'hokm') { hChoose(g, mv.s); ev = {k: 'hokm', s, suit: mv.s} }
    else if (g.kind === 'hokm') { const win = g.trick.length === 3 ? hWin(g, [...g.trick, {s, c: mv.c}]).s : -1; hApply(g, mv.c); ev = {s, c: mv.c, t: [], win} }
    else { const n = apply(g, mv); ev = {s, c: n.c, t: n.t, sur: n.sur, cancel: n.cancel} }
    ev.n = ++m.n; if (late) ev.late = 1; m.ev = ev; m.ready = [];
    const w = animMs(ev) * this.sp(); this.plan(m, now, w); if (g.phase === 'over') this.check(now + w);
  }
  /* ---- 7 Khabis: penalties and "tak kart" ---- */
  /* remember since when a player has one card */
  ones(m, now) { const g = m.g; g.hands.forEach((h, s) => { if (h.length !== 1) g.one[s] = 0; else { g.one[s] ||= now; if (this.isBot(m.seats[s]) && g.phase !== 'over') g.tak[s] = true } }) }
  /* something that is not a move: the turn and the clock do not change */
  aside(m, e, now) { m.ev = {...e, k: 'kh', n: ++m.n}; this.ones(m, now) }
  judge(not) { return this.S.ppl.some(p => p.role && p.on && p.id !== not) } // an admin is here: only the admin gives penalties
  canCatch(m, s, now) { return this.catchIn(m, s, now) === 0 }
  /* how long until the others can catch this player: -1 is never */
  catchIn(m, s, now) { const g = m.g; return g.phase !== 'over' && g.hands[s]?.length === 1 && !g.tak[s] && g.one[s] > 0 && !this.judge(m.seats[s]) ? Math.max(0, g.one[s] + CATCH - now) : -1 }
  /* house rule "redeal on a weak hand": only the server looks at the hâkem's cards. Computer players never ask. */
  canRedeal(g) { return !!this.S.redeal && hCanRedeal(g) }
  redeal(m, now) { const id = m.seats[m.g.hakem]; hRedeal(m.g); m.ev = null; m.n++; this.tell('redeal', id, m.seats); this.plan(m, now, 600) }
  nextHand(m, now) { m.g.kind === 'hokm' ? hStart(m.g) : startHand(m.g); m.ready = []; m.ev = null; m.n++; this.plan(m, now, 600) }
  /* who did not press "Next hand" yet. People without internet do not stop the others. */
  slow(m) { return m.g.phase === 'hand' ? m.seats.filter(x => this.live(x) && !m.ready.includes(x)) : [] }
  ready(m, now) {
    if (!m.seats.some(x => this.live(x))) { m.do = 'hand'; m.at ||= now + HAND_PAUSE; return }
    m.do = null; m.at = 0; if (!this.slow(m).length) this.nextHand(m, now);
  }
  /* ---- pause: the clock of one room stops. No cards, no computer moves, no "lost connection", and the host stays the host. ---- */
  pause(m, id, now) { m.pz = {by: id, t: now} }
  resume(m, id, now) {
    const S = this.S, d = now - m.pz.t, had = m.dl ? m.dl - m.pz.t : 0; m.pz = null;
    for (const p of S.ppl) if (!p.on && (m.seats.includes(p.id) || p.id === S.host)) p.lost = Math.max(p.lost, now);   // a phone that still sleeps gets a little time to come back
    if (m.g.one) m.g.one = m.g.one.map(t => t && t + d);
    this.plan(m, now, 1000); if (had && m.dl) { m.dl = now + Math.max(5000, had); if (S.cover) m.at = m.dl + 800 }   // the player has the same time as before
    this.tell('go', id, m.seats);
  }
  /* a paused room keeps its host, but not when that whole room sleeps and other rooms wait for it */
  hold(id) { const ms = this.S.scr === 'game' ? this.round.ms : [], m = ms.find(m => m.seats.includes(id)) || ms[0]; return !!m?.pz && (ms.length === 1 || m.seats.some(x => this.live(x))) }
  finish(m) { if (m.g.kind === 'khabis') { let k = 0; while (m.g.phase !== 'over' && k++ < 20000) kBot(m.g); if (m.g.phase !== 'over') { m.g.win = m.g.hands.reduce((b, h, i, a) => h.length < a[b].length ? i : b, 0); m.g.phase = 'over' } } else while (m.g.phase !== 'over') stepBot(m.g); m.n++; m.ev = null; m.do = m.ask = m.pz = null; m.at = m.dl = 0 }

  /* ---- rounds ---- */
  won(m) { const g = m.g; if (g.kind === 'khabis') return {t: [m.seats[g.win]], p: 0}; const w = g.score[0] > g.score[1] ? 0 : 1; return {t: m.seats.filter((_, i) => i % 2 === w), p: g.score[w] + (g.kind === 'hokm' ? (g.tricks[w] - g.tricks[1 - w]) / 100 : 0)} }
  check(now) {
    const S = this.S, r = this.round, hum = m => m.seats.some(x => !this.isBot(x));
    // when all rooms with people are finished, nobody waits for a room of computers
    if (r.ms.some(hum) && r.ms.every(m => m.g.phase === 'over' || !hum(m))) for (const m of r.ms) if (m.g.phase !== 'over') this.finish(m);
    if (!r.ms.every(m => m.g.phase === 'over')) return;
    if (r.ms.length === 1 && !r.bye) S.scr = 'end'; else { S.scr = 'res'; S.rdy = []; S.resAt = 0; this.readyRes(now) }
  }
  /* the next match waits for the players who are in it */
  slowRes() { const S = this.S, r = this.round; return S.scr === 'res' ? [...r.ms.flatMap(m => this.won(m).t), ...(r.bye || [])].filter(x => this.live(x)) : [] }
  readyRes(now) {
    const S = this.S, l = this.slowRes(); if (!l.length) { S.resAt ||= now + ROUND_PAUSE; return }
    S.resAt = 0; if (l.every(x => S.rdy?.includes(x))) this.nextRound(now);
  }
  nextRound(now) {
    const S = this.S, r = this.round, w = r.ms.map(m => this.won(m)).sort((a, b) => b.p - a.p).map(x => x.t); if (r.bye) w.push(r.bye);
    const bye = w.length % 2 ? w.shift() : null, ms = [];
    while (w.length) { const a = w.shift(), b = w.pop(); ms.push(this.mk(a.flatMap((x, i) => [x, b[i]]), now)) }
    S.T.rounds.push({ms, bye}); S.scr = 'game'; S.resAt = 0; S.rdy = [];
  }
  lobby() { const S = this.S; S.scr = 'lobby'; S.T = null; S.resAt = 0; if (S.sp) { S.yu = S.sp.used; S.sp = null } for (const p of S.ppl.filter(p => p.left)) this.drop(p.id); for (const p of S.ppl) p.bot = p.told = false; this.renum(); if (S.mode === 'rand' || this.one || S.rooms.flat().filter(x => x > 0).length !== this.players.length) this.mix() }

  /* ---- messages from a player. Everything is checked here. ---- */
  msg(id, m, now) {
    const S = this.S, p = this.P(id); if (!p || !m || typeof m !== 'object') return false;
    const host = S.host === id, lob = S.scr === 'lobby', my = S.scr === 'game' ? this.matchOf(id) : null, g = my?.g;
    if (my?.pz && MOVES.includes(m.t)) return false;
    if (S.scr === 'spy' && !['host', 'leave', 'again'].includes(m.t)) return spyAct(S.sp, id, m, now, this.yx(id));
    switch (m.t) {
      case 'set': {
        if (!host || !lob) return false; const z = this.size, kd = S.kind, nb = S.bots, one = this.one;
        if (KINDS.includes(m.kind) && !(S.solo && m.kind === 'spy')) S.kind = m.kind;
        if (m.spy && typeof m.spy === 'object' && S.kind === 'spy') { const g = this.ys.giver; change(this.ys, m.spy); if (!this.P(this.ys.giver)) this.ys.giver = g }
        if (typeof m.two === 'boolean') S.two = m.two;
        if (BOTS.includes(m.bots) && (m.bots || !S.solo)) S.bots = m.bots;
        if (GIFTS.includes(m.gift)) S.gift = m.gift;
        if (this.size !== z || S.kind !== kd && (this.one || one) || this.kh && S.bots !== nb) this.mix();   // tables of 2 and tables of 4 need new seats
        if (LENS[S.kind].includes(m.len)) S.len[S.kind] = m.len;
        if (CUTS.includes(m.cut)) S.cut = m.cut;
        if (TURNS.includes(m.turn)) S.turn = m.turn;
        if (typeof m.cover === 'boolean') S.cover = m.cover;
        if (typeof m.redeal === 'boolean') S.redeal = m.redeal;
        if (m.mode === 'hand') S.mode = 'hand'; if (m.mode === 'rand') { S.mode = 'rand'; this.mix() }
        return true;
      }
      case 'swap': {
        if (!host || !lob || this.one) return false; const [a, b] = Array.isArray(m.s) ? m.s : [], ok = q => Array.isArray(q) && S.rooms[q[0]] && Number.isInteger(q[1]) && q[1] >= 0 && q[1] < this.size;
        if (!ok(a) || !ok(b)) return false; S.mode = 'hand';
        [S.rooms[a[0]][a[1]], S.rooms[b[0]][b[1]]] = [S.rooms[b[0]][b[1]], S.rooms[a[0]][a[1]]]; this.renum(); return true;
      }
      case 'order': { // 7 Khabis: the host or an admin puts the players in the order they really sit. Without a list: random again
        if (!(host || p.role) || !lob || !this.kh || S.solo) return false; if (m.s === null) { S.line = null; this.mix(); return true }
        const now = S.rooms[0] || [], l = m.s; if (!Array.isArray(l) || l.length !== now.length || new Set(l).size !== l.length || !l.every(x => now.includes(x))) return false;
        S.rooms = [[...l]]; this.renum(); S.line = [...S.rooms[0]]; return true;
      }
      case 'kick': if (!host || !lob || m.id === id || !this.P(m.id)) return false; this.drop(m.id); return true;
      case 'host': if (!host || m.id === id || !this.P(m.id)) return false; S.host = m.id; S.owner = m.id; S.moved = false; this.tell('host', m.id); return true;
      case 'name': { const v = role(m.name).name; if (!lob || !v || S.ppl.some(q => q !== p && q.name.toLowerCase() === v.toLowerCase())) return false; p.name = v; return true }
      case 'start':
        if (!host || !lob || !S.rooms.length || !this.players.length) return false;
        if (S.kind === 'spy') { if (!this.spyOk().ok) return false; S.T = {at: now, rounds: []}; S.sp = spyOpen(this.ys, S.yu, now, this.yx(id)); S.scr = 'spy'; return true }
        S.T = {at: now, rounds: [{ms: S.rooms.map(s => this.mk([...s], now)), bye: null}]}; S.scr = 'game'; for (const m of this.round.ms) this.plan(m, now, 600); return true;
      case 'next': if (!host || S.scr !== 'res') return false; this.nextRound(now); return true;
      case 'again': if (!host || S.scr !== 'end' && !(S.scr === 'spy' && S.sp.phase === 'final')) return false; this.lobby(); return true;
      case 'skip': // only when computers play and people watch
        if (!host || S.scr !== 'game' || this.round.ms.some(m => m.seats.some(x => !this.isBot(x)))) return false;
        for (const m of this.round.ms) this.finish(m); this.check(now); return true;
      case 'play': {
        if (g?.kind === 'khabis') { if (my.seats[g.turn] !== id || !kLegal(g, g.turn).includes(m.c) || kr(m.c) === 11 && ![0, 1, 2, 3].includes(m.u)) return false; this.step(my, {c: m.c, u: m.u}, now); return true }
        if (!g || g.phase !== 'play' || my.seats[g.turn] !== id || !g.hands[g.turn].includes(m.c)) return false;
        if (g.kind === 'hokm') { if (!hLegal(g, g.turn).includes(m.c)) return false; this.step(my, {c: m.c}, now); return true }
        const k = takes(g.table, m.c), want = Array.isArray(m.s) ? m.s : []; let t = [];
        if (k.length) { t = k.find(a => a.length === want.length && a.every(c => want.includes(c))); if (!t) return false }
        this.step(my, {c: m.c, t}, now); return true;
      }
      case 'hokm': if (!g || g.phase !== 'hokm' || my.seats[g.turn] !== id || ![0, 1, 2, 3].includes(m.s)) return false;
        if (m.n != null && m.n !== my.n) return false; // chosen while looking at the cards before a redeal
        this.step(my, {s: m.s}, now); return true;
      case 'redeal': // m.n is the deal the player saw, so a double tap cannot redeal two times
        if (!g || g.phase !== 'hokm' || my.seats[g.hakem] !== id || m.n !== my.n || !this.canRedeal(g)) return false; this.redeal(my, now); return true;
      case 'draw': case 'pass': case 'give': { // m.n: the move the player saw, so a double tap does nothing
        if (g?.kind !== 'khabis' || my.seats[g.turn] !== id || m.n !== my.n) return false;
        if (m.t === 'give') { if (g.phase !== 'give' || !Number.isInteger(m.s) || !g.hands[m.s] || m.s === g.turn) return false; this.step(my, {to: m.s}, now); return true }
        if (g.phase !== 'play' || (m.t === 'draw') !== (g.drew == null)) return false; this.step(my, {[m.t]: 1}, now); return true;
      }
      case 'tak': { const s = g?.kind === 'khabis' ? my.seats.indexOf(id) : -1; if (s < 0 || !canTak(g, s)) return false; this.aside(my, kTak(g, s), now); return true }
      case 'catch': { if (g?.kind !== 'khabis' || !Number.isInteger(m.s) || my.seats[m.s] === id || !this.canCatch(my, m.s, now)) return false; this.aside(my, kFine(g, m.s, 1, id), now); return true }
      case 'fine': { // only an admin of the room
        const x = S.scr === 'game' && p.role ? this.round.ms[0] : null; if (x?.g.kind !== 'khabis' || x.pz || x.g.phase === 'over' || !Number.isInteger(m.s) || !x.g.hands[m.s] || ![1, 2].includes(m.q)) return false;
        this.aside(x, kFine(x.g, m.s, m.q, id), now); return true;
      }
      case 'pause': { // any player, for the own room. An admin who does not play can stop the table too
        const x = my || (S.scr === 'game' && p.role === 'ref' ? this.round.ms[0] : null); if (!x || x.pz || ['hand', 'over'].includes(x.g.phase)) return false; this.pause(x, id, now); return true;
      }
      case 'resume': { // any player of that room, an admin, or the host
        const x = S.scr === 'game' ? Number.isInteger(m.r) ? this.round.ms[m.r] : my || this.round.ms[0] : null; if (!x?.pz || !(x === my || host || p.role)) return false; this.resume(x, id, now); return true;
      }
      case 'go': { const x = host && S.scr === 'game' ? this.round.ms[m.r] : null; if (x?.g.phase !== 'hand') return false; this.nextHand(x, now); return true } // the host does not wait
      case 'ready':
        if (S.scr === 'res') { if (!this.slowRes().includes(id) || S.rdy?.includes(id)) return false; S.rdy = [...(S.rdy || []), id]; this.readyRes(now); return true }
        if (!g || g.phase !== 'hand' || my.ready.includes(id)) return false; my.ready.push(id); this.ready(my, now); return true;
      case 'sub': { const a = my?.ask; if (!a || a.id !== m.id || a.id === id || !this.live(id) || this.isBot(a.id)) return false; this.sub(my, a.id, now); return true }
      case 'sit': { // only people who did not play yet. m.b is the computer player they saw in that seat
        if (S.scr !== 'game' || p.role === 'ref' || !this.live(id) || S.T.rounds.some(r => r.ms.some(x => x.seats.includes(id))) || !Number.isInteger(m.r) || !Number.isInteger(m.s)) return false;
        const x = this.round.ms[m.r]; if (!x || x.g.phase === 'over' || !(x.seats[m.s] < 0) || x.seats[m.s] !== m.b) return false; this.sit(x, m.s, id, now); return true;
      }
      case 'leave':
        if (lob) { this.drop(id); return true }
        p.left = true; p.bot = true; p.on = false; p.lost = now; { const x = this.matchOf(id); if (x && x.g.phase !== 'over') { this.tell('left', id, x.seats); if (S.scr === 'game') { if (x.seats[x.g.turn] === id) this.plan(x, now); else if (x.g.phase === 'hand') this.ready(x, now); else if (x.do === 'ask' && !x.seats.some(y => this.live(y))) this.plan(x, now); /* nobody is left to answer the popup */ if (x.pz && x.seats.every(y => y < 0 || this.P(y).left)) this.resume(x, id, now); this.check(now) } } }
        if (S.scr === 'res') this.readyRes(now);
        if (S.scr === 'spy') { this.tell('out', id); spyDrop(S.sp, id, now, this.yx(id)) }
        if (host) this.moveHost(); return true;
      case 'pace': if (!host || !Object.hasOwn(PACE, m.v) || m.v === 'turbo' && !S.solo) return false; S.pace = m.v; return true; // also during the game
    }
    return false;
  }
  /* a player sends a sticker: who sees it? Everybody who looks at the same table. The game does not change. */
  sticker(id, s) {
    const S = this.S, m = this.matchOf(id); if (!m || !STICKERS.includes(s)) return null; const ms = this.round.ms;
    return S.ppl.filter(p => p.on && ms[Math.max(0, ms.findIndex(x => x.seats.includes(p.id)))] === m).map(p => p.id);
  }
  moveHost() { const S = this.S, q = S.ppl.find(p => p.on && p.id !== S.host); if (!q) return false; S.host = q.id; S.moved = true; this.tell('host', q.id); return true }

  /* ---- clock ---- */
  nextAt() {
    const S = this.S, a = []; if (!this.anyone()) return 0; // everybody is away: the game waits for them
    if (S.scr === 'game') { for (const m of this.round.ms) if (m.at && !m.pz) a.push(m.at); for (const p of S.ppl) if (!p.on && !p.told && !p.left) { const m = this.matchOf(p.id); if (m && !m.pz) a.push(p.lost + GRACE) } }
    if (S.scr === 'res' && S.resAt) a.push(S.resAt);
    if (S.scr === 'spy') { const t = spyAt(S.sp); if (t) a.push(t); for (const p of S.ppl) if (!p.on && !p.told && !p.left) a.push(p.lost + AWAY) }
    const h = this.P(S.host); if (h && !h.on && !this.hold(h.id)) a.push(h.lost + this.hostWait);
    return a.length ? Math.min(...a) : 0;
  }
  tick(now) {
    const S = this.S; if (!this.anyone()) return false; let ch = false;
    if (S.scr === 'game') {
      for (const p of S.ppl) if (!p.on && !p.told && !p.left && p.lost + GRACE <= now) { const m = this.matchOf(p.id); if (m && !m.pz) { p.told = true; if (m.g.phase !== 'over') this.tell('lost', p.id, m.seats); ch = true } }
      for (const m of this.round.ms) if (S.scr === 'game' && m.at && !m.pz && m.at <= now) { this.run(m, now); ch = true }
    }
    if (S.scr === 'spy') { const x = this.yx(0); if (spyTick(S.sp, now, x)) ch = true; for (const p of S.ppl) if (!p.on && !p.told && !p.left && p.lost + AWAY <= now) { p.told = ch = true; spySettle(S.sp, now, x) } }
    if (S.scr === 'res' && S.resAt && S.resAt <= now) { this.nextRound(now); ch = true }
    const h = this.P(S.host); if (h && !h.on && !this.hold(h.id) && h.lost + this.hostWait <= now && this.moveHost()) ch = true;
    return ch;
  }

  /* ---- for the admin page: who plays, and the results. No cards. ---- */
  summary() {
    const S = this.S, nm = x => x < 0 ? 'Computer ' + -x : this.P(x)?.name || 'A player';
    const fin = S.scr === 'spy' && S.sp.phase === 'final';
    return {scr: fin ? 'end' : S.scr === 'spy' ? 'game' : S.scr, kind: S.kind, len: S.len[S.kind], at: S.T?.at || 0, host: this.P(S.host)?.name || '', ppl: S.ppl.map(p => ({n: p.name, on: p.on})),
      rounds: S.T ? S.T.rounds.map(r => r.ms.map(m => m.g.kind === 'khabis' ? {t: m.seats.map(x => [nm(x)]), s: m.g.hands.map(h => h.length), w: m.g.win} : ({t: [0, 1].map(k => m.seats.filter((_, i) => i % 2 === k).map(nm)), s: m.g.kind === 'hokm' && m.g.target < 2 ? m.g.tricks : m.g.score, w: m.g.phase === 'over' ? (m.g.score[0] > m.g.score[1] ? 0 : 1) : -1}))) : [],
      champ: fin ? spyBest(S.sp).map(nm) : S.scr === 'end' ? this.won(this.round.ms[0]).t.map(nm) : null};
  }

  /* ---- what one player may see. Other hands and the undealt cards are never sent. ---- */
  view(id, now) {
    const S = this.S, lite = m => ({seats: m.seats, g: this.pub(m.g), ...(m.pz ? {pz: m.pz.by} : {}), ...(m.g.phase === 'hand' ? {slow: this.slow(m)} : {})}), cur = this.round, left = t => t ? Math.max(0, t - now) : 0; let my = null;
    if (S.scr !== 'lobby' && S.scr !== 'spy') {
      let k = cur.ms.findIndex(m => m.seats.includes(id)); const mine = k >= 0; if (!mine) k = 0; const m = cur.ms[k], g = m.g, s = mine ? m.seats.indexOf(id) : -1, z = m.pz;
      my = {k, mine, n: m.n, ev: m.ev, dl: z ? 0 : left(m.dl), ask: mine && !z ? m.ask : null, pz: z ? {by: z.by, ago: Math.max(0, now - z.t)} : null, ready: m.ready.length, wait: m.seats.filter(x => this.live(x)).length, okd: m.ready.includes(id), next: g.phase === 'hand' ? left(m.at) : 0,
        ...(s >= 0 && s === g.hakem && this.canRedeal(g) ? {canRedeal: true} : {}), // only the hâkem gets this
        g: g.kind === 'khabis' ? {...this.pub(g), hands: g.hands.map((h, i) => i === s ? h : h.length), top: top(g), suit: g.suit, dir: g.dir, turn: g.turn, pen: g.pen, bonus: g.bonus, took: g.drew != null, left: g.deck.length, gift: g.gift, log: g.log, tak: g.tak, fines: g.fines,
            late: mine && !z ? g.hands.flatMap((h, i) => { const w = i === s ? -1 : this.catchIn(m, i, now); return w < 0 ? [] : [[i, w]] }) : [], ...(s >= 0 && s === g.turn && g.phase === 'play' ? {legal: kLegal(g, s)} : {}), ...(s >= 0 && s === g.turn && g.drew != null ? {drew: g.drew} : {}), ...(s >= 0 && !z && canTak(g, s) ? {canTak: true} : {})}
          : {...this.pub(g), hands: g.hands.map((h, i) => i === s ? h : h.length), turn: g.turn, dealer: g.dealer, table: g.table, surs: g.surs, log: g.log, res: g.res, trick: g.trick, lastT: g.lastT}};
    }
    return {you: id, on: !!this.P(id)?.on, code: S.code, solo: S.solo, scr: S.scr, host: S.host, kind: S.kind, len: S.len, turn: S.turn, cover: S.cover, redeal: !!S.redeal, two: !!S.two, bots: S.bots ?? 0, gift: S.gift || 'hand', cut: S.cut ?? 50, mode: S.mode, pace: S.pace || 'norm', rooms: S.rooms, line: !!S.line, ...(S.kind === 'spy' ? {ys: (this.spyOk(), this.ys)} : {}), ...(S.scr === 'spy' ? {sp: spySee(S.sp, id, now, this.yx(id))} : {}),
      ppl: S.ppl.map(p => ({id: p.id, name: p.name, ...(p.role ? {role: p.role} : {}), on: p.on || !p.told && now - p.lost < GRACE, bot: p.bot})),
      rounds: S.T ? S.T.rounds.map(r => ({bye: r.bye, ms: r.ms.map(lite)})) : null, my, resIn: S.scr === 'res' ? left(S.resAt) : 0, slow: this.slowRes().filter(x => !S.rdy?.includes(x)),
      say: S.say.filter(x => !x.to || x.to.includes(id)).map(({n, k, id}) => ({n, k, id}))};
  }
  pub(g) { if (g.kind === 'khabis') return {kind: g.kind, n: g.n, phase: g.phase, win: g.win, packs: packs(g.n), score: g.score, counts: g.hands.map(h => h.length)}; return {kind: g.kind, n: g.n, cut: g.cut, deal: g.deal, target: g.target, score: g.score, no: g.no, phase: g.phase, trump: g.trump, hakem: g.hakem, tricks: g.tricks, piles: g.piles?.map(p => p.length)} }
}
