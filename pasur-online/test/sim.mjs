/* Plays many tournaments with people who are slow, leave, lose internet and come back. Run: npm test */
import {Core} from '../public/core.js';
import {takes, hLegal} from '../public/engine.js';
const R = n => Math.random() * n | 0, bad = [], st = {tours: 0, ask: 0, sub: 0, late: 0, steps: 0, hostMoves: 0, backs: 0, paused: 0}, T = +process.argv[2] || 400;
for (let i = 0; i < T; i++) {
  let now = 1e12; const c = Core.make('TESTS'), S = c.S, n = 1 + R(13);
  for (let k = 0; k < n; k++) c.join('key' + k, k % 3 ? 'P' + k : 'Same', now);
  if (new Set(S.ppl.map(p => p.name)).size !== n) bad.push('names');
  c.msg(S.host, {t: 'set', kind: R(2) ? 'hokm' : 'pasur'}, now); c.msg(S.host, {t: 'set', len: S.kind === 'hokm' ? [1, 3][R(2)] : [0, 62][R(4) ? 0 : 1], turn: 15, cover: !!R(2)}, now);
  if (R(2)) { c.msg(S.host, {t: 'set', mode: 'hand'}, now); for (let k = 0; k < 5; k++) c.msg(S.host, {t: 'swap', s: [[R(S.rooms.length), R(4)], [R(S.rooms.length), R(4)]]}, now) }
  if (S.rooms.flat().filter(x => x > 0).sort((a, b) => a - b).join() !== S.ppl.map(p => p.id).join()) bad.push('seats');
  if (n > 1 && c.msg(S.ppl.find(p => p.id !== S.host).id, {t: 'start'}, now)) bad.push('non-host started');
  c.msg(S.host, {t: 'start'}, now); let guard = 0;
  while (S.scr !== 'end') {
    if (guard++ > 60000) { bad.push('stuck ' + JSON.stringify({scr: S.scr, ms: c.round.ms.map(m => [m.do, m.at - now, m.g.phase, m.seats, m.g.turn]), p: S.ppl.map(p => [p.id, p.on, p.bot, p.left])})); break }
    st.steps++;
    if (R(150) === 0) { const p = S.ppl[R(n)]; if (p.on) { const h = S.host; c.online(p.id, false, now) } else { if (p.bot) st.backs++; c.online(p.id, true, now) } }
    if (R(3000) === 0) c.msg(S.ppl[R(n)].id, {t: 'leave'}, now);
    if (!c.anyone()) { st.paused++; if (c.nextAt()) bad.push('not paused'); now += 60000; c.online(S.ppl[R(n)].id, true, now) }
    /* people act */
    if (S.scr === 'game') for (const m of c.round.ms) {
      const g = m.g, id = m.seats[g.turn];
      if (m.ask) { st.ask++; const o = m.seats.find(x => x !== m.ask.id && c.live(x)); if (!o) { bad.push('ask nobody') } else if (R(3) === 0) { if (!c.msg(o, {t: 'sub', id: m.ask.id}, now)) bad.push('sub refused'); st.sub++; continue } }
      if (g.phase === 'hand') { for (const x of m.seats) if (c.live(x) && R(2)) c.msg(x, {t: 'ready'}, now); continue }
      if (g.phase === 'over' || c.isBot(id) || !c.P(id).on) continue;
      const wrong = m.seats.find(x => x > 0 && x !== id); if (wrong && g.phase === 'play' && c.msg(wrong, {t: 'play', c: g.hands[g.turn][0], s: []}, now)) bad.push('played out of turn');
      if (R(8) === 0) continue;                                   // slow
      if (g.phase === 'hokm') { c.msg(id, {t: 'hokm', s: R(4)}, now); continue }
      const h = g.kind === 'hokm' ? hLegal(g, g.turn) : g.hands[g.turn], x = h[R(h.length)], k = g.kind === 'hokm' ? [] : takes(g.table, x);
      if (k.length && c.msg(id, {t: 'play', c: x, s: []}, now)) bad.push('took nothing');
      if (!c.msg(id, {t: 'play', c: x, s: k.length ? k[R(k.length)] : []}, now)) bad.push('legal refused');
    }
    /* secrecy */
    if (R(40) === 0 && c.round) for (const p of S.ppl) {
      const v = c.view(p.id, now), t = JSON.stringify(v); if (/"(key|deck|seen|voids|owner)"/.test(t)) bad.push('leak');
      const m = c.matchOf(p.id); v.my.g.hands.forEach((h, s) => { if (Array.isArray(h) !== (!!m && m.seats[s] === p.id)) bad.push('hand leak') });
    }
    const at = c.nextAt(); if (at) now = Math.max(now + 5, at); else now += 3000;
    const h = S.host, l = c.round.ms.reduce((a, m) => a + (m.ev?.late || 0), 0); c.tick(now); if (S.host !== h) st.hostMoves++;
    if (S.scr === 'res' && R(2)) c.msg(S.host, {t: 'next'}, now);
    S.say.length > 10 && bad.push('say');
  }
  if (S.scr === 'end') { st.tours++; const f = c.round.ms; if (f.length !== 1) bad.push('final'); if (c.anyone() && c.live(S.host)) { c.msg(S.host, {t: 'again'}, now); if (S.scr !== 'lobby') bad.push('again'); if (S.rooms.flat().filter(x => x > 0).length !== S.ppl.length) bad.push('reseat') } }
}
console.log(st, bad.length ? bad.slice(0, 8) : 'no errors'); process.exit(bad.length ? 1 : 0);
