/* Plays many tournaments with people who are slow, leave, lose internet and come back. Run: npm test */
import {Core} from '../public/core.js';
import {takes, hLegal, newGame, apply, best, startHand, isSur, hShow} from '../public/engine.js';
const weak = h => h.every(c => c % 13 > 0 && c % 13 < 10); // 2 to 10 only: no ace, jack, queen, king
const R = n => Math.random() * n | 0, bad = [], st = {tours: 0, ask: 0, sub: 0, late: 0, steps: 0, hostMoves: 0, backs: 0, paused: 0, redeals: 0, duels: 0, sits: 0}, T = +process.argv[2] || 400;
for (let i = 0; i < T; i++) {
  let now = 1e12; const c = Core.make('TESTS'), S = c.S, n = 1 + R(13);
  for (let k = 0; k < n; k++) c.join('key' + k, k % 3 ? 'P' + k : 'Same', now);
  if (new Set(S.ppl.map(p => p.name)).size !== n) bad.push('names');
  c.msg(S.host, {t: 'set', kind: R(2) ? 'hokm' : 'pasur'}, now); c.msg(S.host, {t: 'set', len: S.kind === 'hokm' ? [1, 3][R(2)] : [0, 62][R(4) ? 0 : 1], turn: 15, cover: !!R(2), redeal: !!R(2), two: !!R(2), cut: [0, 40, 45, 50, 55][R(5)]}, now);
  const z = S.kind === 'pasur' && S.two ? 2 : 4; if (z === 2) st.duels++;
  if (S.rooms.some(r => r.length !== z) || S.rooms.length !== Math.ceil(n / z) || z === 2 && S.rooms.flat().filter(x => x < 0).length !== n % 2) bad.push('table size');
  c.msg(S.host, {t: 'pace', v: ['slow', 'norm', 'fast'][R(3)]}, now); if (c.msg(S.host, {t: 'pace', v: 'turbo'}, now) || c.msg(S.host, {t: 'pace', v: 'constructor'}, now) || n > 1 && c.msg(S.ppl.find(p => p.id !== S.host).id, {t: 'pace', v: 'slow'}, now)) bad.push('pace rule');
  if (c.sticker(S.host, 'respect-w')) bad.push('sticker in the lobby');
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
    /* a friend comes late and takes the seat of a computer player, if there is one */
    if (S.scr === 'game' && R(120) === 0 && S.ppl.length < 16) {
      const id = c.join('late' + S.next, 'Late', now).id, all = c.round.ms.flatMap((m, r) => m.seats.map((b, s) => ({m, r, s, b}))), x = all[R(all.length)], h = [...x.m.g.hands[x.s]], ok = x.b < 0 && x.m.g.phase !== 'over';
      if (c.view(id, now).my.g.hands.some(Array.isArray)) bad.push('watcher sees cards');
      if (c.msg(id, {t: 'sit', r: x.r, s: x.s, b: x.b}, now) !== ok) bad.push('sit rule');
      if (ok) { st.sits++; const v = c.view(id, now); if (c.matchOf(id) !== x.m || v.my.g.hands[x.s].join() !== h.join() || !v.my.mine) bad.push('sit result'); if (x.m.g.phase !== 'hand' && x.m.g.turn === x.s && x.m.do === 'bot') bad.push('computer still plays'); const y = all.find(q => q.b < 0 && q !== x && q.m.g.phase !== 'over'); if (y && c.msg(id, {t: 'sit', r: y.r, s: y.s, b: y.b}, now)) bad.push('two seats') }
      const p = S.ppl.find(p => p.on && S.T.rounds[0].ms.some(m => m.seats.includes(p.id))), z = c.round.ms.flatMap((m, r) => m.seats.map((b, s) => ({t: 'sit', r, s, b}))).find(q => q.b < 0); if (p && z && c.msg(p.id, z, now)) bad.push('a player took a second seat');
    }
    /* stickers: only from a seat, only to people who look at the same table */
    if (R(60) === 0) { const p = S.ppl[R(S.ppl.length)], m = c.matchOf(p.id), to = c.sticker(p.id, 'respect-m'); st.stickers = (st.stickers || 0) + !!to; if (!!to !== !!m || c.sticker(p.id, 'x')) bad.push('sticker rule'); if (to) for (const q of S.ppl) { const v = c.view(q.id, now); if (to.includes(q.id) !== (q.on && c.round.ms[v.my.k] === m)) bad.push('sticker to') } }
    /* people act */
    if (S.scr === 'game') for (const m of c.round.ms) {
      const g = m.g, id = m.seats[g.turn];
      if (m.ask) { st.ask++; const o = m.seats.find(x => x !== m.ask.id && c.live(x)); if (!o) { bad.push('ask nobody') } else if (R(3) === 0) { if (!c.msg(o, {t: 'sub', id: m.ask.id}, now)) bad.push('sub refused'); st.sub++; continue } }
      if (g.phase === 'hand') { for (const x of m.seats) if (c.live(x) && R(2)) c.msg(x, {t: 'ready'}, now); continue }
      if (g.phase === 'over' || c.isBot(id) || !c.P(id).on) continue;
      const wrong = m.seats.find(x => x > 0 && x !== id); if (wrong && g.phase === 'play' && c.msg(wrong, {t: 'play', c: g.hands[g.turn][0], s: []}, now)) bad.push('played out of turn');
      if (R(8) === 0) continue;                                   // slow
      if (g.phase === 'hokm') {
        const can = S.redeal && weak(g.hands[g.hakem]) && g.redeals < 2, o = m.seats.find(x => x > 0 && x !== id);
        if (o && c.msg(o, {t: 'redeal', n: m.n}, now)) bad.push('redeal by another player');
        if (!can || R(2)) { const n = m.n, k = g.redeals, hk = g.hakem; if (c.msg(id, {t: 'redeal', n}, now) !== can) bad.push('redeal rule'); if (can) { st.redeals++; if (g.redeals !== k + 1 || g.hakem !== hk || g.phase !== 'hokm' || g.hands.some(h => h.length !== 5) || new Set([...g.deck, ...g.hands.flat()]).size !== 52 || c.msg(id, {t: 'redeal', n}, now)) bad.push('redeal result'); continue } }
        c.msg(id, {t: 'hokm', s: R(4)}, now); if (g.redeals) bad.push('count not reset'); continue
      }
      const h = g.kind === 'hokm' ? hLegal(g, g.turn) : g.hands[g.turn], x = h[R(h.length)], k = g.kind === 'hokm' ? [] : takes(g.table, x);
      if (k.length && c.msg(id, {t: 'play', c: x, s: []}, now)) bad.push('took nothing');
      if (!c.msg(id, {t: 'play', c: x, s: k.length ? k[R(k.length)] : []}, now)) bad.push('legal refused');
    }
    /* secrecy */
    if (R(40) === 0 && c.round) for (const p of S.ppl) {
      const v = c.view(p.id, now), t = JSON.stringify(v); if (/"(key|deck|seen|voids|owner)"/.test(t)) bad.push('leak');
      const m = c.matchOf(p.id); v.my.g.hands.forEach((h, s) => { if (Array.isArray(h) !== (!!m && m.seats[s] === p.id)) bad.push('hand leak') });
      const g = m?.g; if (!!v.my.canRedeal !== !!(g && g.phase === 'hokm' && m.seats[g.hakem] === p.id && S.redeal && weak(g.hands[g.hakem]) && g.redeals < 2) || 'canRedeal' in v.my && !v.my.canRedeal) bad.push('canRedeal leak');
    }
    const at = c.nextAt(); if (at) now = Math.max(now + 5, at); else now += 3000;
    const h = S.host, l = c.round.ms.reduce((a, m) => a + (m.ev?.late || 0), 0); c.tick(now); if (S.host !== h) st.hostMoves++;
    if (S.scr === 'res' && R(2)) c.msg(S.host, {t: 'next'}, now);
    S.say.length > 10 && bad.push('say');
  }
  if (S.scr === 'end') { st.tours++; const f = c.round.ms; if (f.length !== 1) bad.push('final'); if (S.T.rounds.some(r => r.ms.some(m => m.seats.length !== z || m.g.hands.length !== z || new Set(m.seats).size !== z))) bad.push('seats in a round'); if (c.anyone() && c.live(S.host)) { c.msg(S.host, {t: 'again'}, now); if (S.scr !== 'lobby') bad.push('again'); if (S.rooms.flat().filter(x => x > 0).length !== S.ppl.length) bad.push('reseat') } }
}
/* Pasur for 2 players: 6 deals of 4 cards, turns go 0-1-0-1, no Sur in the sixth deal, 20 points and the Surs */
for (let r = 0; r < 600; r++) {
  const two = r % 3 > 0, n = two ? 2 : 4, last = two ? 6 : 3, cut = [50, 0, 40, 45, 55][r % 5], g = newGame(r % 2 ? 62 : 0, 'pasur', n, cut), ok = (x, t) => x || bad.push(n + ' players: ' + t); if (r % 9 === 0) delete g.n; if (r % 10 === 0) delete g.cut; let h = 0;   // games saved before this change have no n
  while (g.phase !== 'over' && h++ < 60) {
    if (g.phase === 'hand') startHand(g); ok(g.hands.length === n && g.hands.every(x => x.length === 4) && g.table.length === 4 && g.deck.length === 48 - 4 * n, 'deal'); const was = [...g.score]; let k = 0;
    while (g.phase === 'play') { const q = g.turn, d = g.deal, m = best(g, q), clear = m.t.length && m.t.length === g.table.length && m.c % 13 !== 10; ok(isSur(g, q, m.c, m.t) === !!(clear && d < last && !(g.target && cut && g.score[q % 2] >= cut)), 'Sur in deal ' + d); apply(g, m); k++; if (g.phase === 'play') ok(g.turn === (q + 1) % n, 'turn') }
    ok(k === 48 && g.deal === last, 'all cards'); ok(g.piles[0].length + g.piles[1].length === 52, 'piles'); ok(g.res.pts[0] + g.res.pts[1] === 20 + 5 * (g.res.surs[0] + g.res.surs[1]), 'points'); ok(!(g.res.surs[0] && g.res.surs[1]), 'Surs cancel'); ok(g.score.every((x, i) => x === was[i] + g.res.pts[i]), 'score');
  }
}
/* the host changes between tables of 2 and 4, people join and leave, and Hokm always has tables of 4 */
{
  const now = 1e12, c = Core.make('TESTS'), S = c.S, shape = () => S.rooms.map(r => r.filter(x => x > 0).length + '/' + r.length).sort().join(' '), is = (x, t) => shape() === x || bad.push(`${t}: ${shape()}`);
  c.join('a', 'A', now); is('1/4', 'start'); c.msg(1, {t: 'set', two: true}, now); is('1/2', 'alone'); c.join('b', 'B', now); is('2/2', 'two people, no computer'); if (c.msg(2, {t: 'set', two: false}, now)) bad.push('not the host');
  c.msg(1, {t: 'set', kind: 'hokm'}, now); is('2/4', 'hokm'); c.msg(1, {t: 'set', kind: 'pasur'}, now); is('2/2', 'pasur again'); c.join('c', 'C', now); is('1/2 2/2', 'three people'); c.msg(1, {t: 'set', mode: 'hand'}, now); c.join('d', 'D', now); is('2/2 2/2', 'by hand'); if (c.msg(1, {t: 'swap', s: [[0, 2], [1, 0]]}, now)) bad.push('no third seat');
  c.msg(4, {t: 'leave'}, now); c.msg(3, {t: 'leave'}, now); is('2/2', 'two left'); c.msg(1, {t: 'start'}, now); const m = c.round.ms[0]; if (c.round.ms.length !== 1 || m.g.hands.length !== 2 || m.do === 'bot') bad.push('start with two people'); if (c.view(1, now).my.g.hands.filter(Array.isArray).length !== 1) bad.push('two players: hand leak');
  const solo = Core.make('', true); solo.join('k', 'A', now); solo.mix(); solo.msg(1, {t: 'set', two: true}, now); if (solo.S.rooms.join() !== '1,-1') bad.push('play alone with two');
}
/* Sur cut-off: a full table is taken, the cards count, the Sur does not */
for (const [cut, score, sur] of [[50, 49, true], [50, 50, false], [40, 40, false], [45, 44, true], [55, 54, true], [0, 61, true], [undefined, 50, false]]) {
  const g = newGame(62, 'pasur', 2, cut); if (cut === undefined) delete g.cut; g.turn = 0; g.score = [score, 0]; g.table = [0]; g.hands[0] = [9, 20, 21, 22]; g.surs = [0, 1];
  if (isSur(g, 0, 9, [0]) !== sur) bad.push(`cut-off ${cut} with ${score}`); apply(g, {c: 9, t: [0]}); if (g.piles[0].length !== 2 || g.surs[0] !== 0 || g.surs[1] !== (sur ? 0 : 1)) bad.push('cut-off result');
}
{
  const now = 1e12, c = Core.make('TESTS'), S = c.S; c.join('a', 'A', now); c.join('b', 'B', now); if (c.view(1, now).cut !== 50) bad.push('cut-off at first'); for (const x of [41, '40', null, -1]) { c.msg(1, {t: 'set', cut: x}, now); if (S.cut !== 50) bad.push('wrong cut-off') }
  if (c.msg(2, {t: 'set', cut: 40}, now)) bad.push('only the host sets the cut-off'); c.msg(1, {t: 'set', cut: 0, len: 62, two: true}, now); if (c.view(2, now).cut !== 0) bad.push('everybody sees the cut-off'); c.msg(1, {t: 'start'}, now); const g = c.view(2, now).my.g; if (g.cut !== 0 || g.n !== 2 || g.deal !== 1 || c.msg(1, {t: 'set', cut: 40}, now)) bad.push('cut-off in the game');
  delete S.cut; if (c.view(2, now).cut !== 50) bad.push('old games keep 50');
}
/* the order of the cards in Hokm: all cards, hokm first, high to low, red and black in turn when that is possible */
for (let r = 0; r < 4000; r++) {
  const n = 1 + R(13), h = [...Array(52).keys()].sort(() => Math.random() - .5).slice(0, n), t = [null, 0, 1, 2, 3][R(5)], o = hShow(h, t), su = o.map(c => c / 13 | 0), q = su.filter((x, i) => x !== su[i - 1]), red = q.map(x => x === 1 || x === 2), st = c => c % 13 || 13;
  if ([...o].sort().join() !== [...h].sort().join() || new Set(q).size !== q.length) bad.push('cards lost or a suit in two places'); if (t !== null && su.includes(t) && su[0] !== t) bad.push('hokm is not first');
  if (o.some((c, i) => i && su[i] === su[i - 1] && st(c) > st(o[i - 1]))) bad.push('high to low'); const same = red.filter((x, i) => i && x === red[i - 1]).length, reds = red.filter(Boolean).length, best = Math.max(0, Math.abs(2 * reds - red.length) - 1, red.length > 1 && t !== null && su.includes(t) && 2 * reds === red.length + (red[0] ? -1 : 1) ? 1 : 0); if (same > best) bad.push('colours ' + q);
}
/* two late friends want the same computer seat; after the game everybody has a seat */
{
  let now = 1e12; const c = Core.make('TESTS'), S = c.S; for (const k of 'abc') c.join(k, k, now); c.msg(1, {t: 'set', kind: 'hokm'}, now); c.msg(1, {t: 'set', mode: 'hand'}, now); c.msg(1, {t: 'start'}, now);
  const m = c.round.ms[0], s = m.seats.findIndex(x => x < 0), q = {t: 'sit', r: 0, s, b: m.seats[s]}, d = c.join('d', 'd', now).id, e = c.join('e', 'e', now).id;
  for (const w of [{...q, r: 1}, {...q, s: 4}, {...q, r: 'length'}, {...q, b: undefined}, {...q, s: m.seats.indexOf(1), b: 1}]) if (c.msg(d, w, now)) bad.push('wrong sit');
  if (!c.msg(d, q, now) || c.msg(e, q, now) || c.msg(d, q, now) || m.seats.some(x => x < 0)) bad.push('same seat'); if (c.msg(e, {t: 'play', c: m.g.hands[m.g.turn][0]}, now)) bad.push('watcher plays');
  if (c.matchOf(e) || c.view(e, now).rounds[0].ms[0].g.score.length !== 2) bad.push('watcher sees the score');
  for (let i = 0; i < 9999 && S.scr !== 'end'; i++) { now = Math.max(now + 5, c.nextAt()); c.tick(now) } c.msg(S.host, {t: 'again'}, now); if (S.rooms.flat().filter(x => x > 0).length !== 5 || S.rooms.length !== 2 || S.rooms.flat().filter(x => x < 0).sort((a, b) => b - a).join() !== '-1,-2,-3') bad.push('everybody has a seat after the game');
}
/* house rule "redeal on a weak hand", step by step */
{
  const WEAK = [1, 2, 15, 16, 9], ok = (x, t) => x || bad.push('redeal: ' + t);
  const game = on => { let now = 1e12; const c = Core.make('TESTS'); for (let k = 0; k < 4; k++) c.join('key' + k, 'P' + k, now); c.msg(1, {t: 'set', kind: 'hokm'}, now); c.msg(1, {t: 'set', len: 1}, now); ok(c.S.redeal === false, 'off at first'); ok(!c.msg(2, {t: 'set', redeal: true}, now), 'only the host sets it'); if (on) c.msg(1, {t: 'set', redeal: true}, now); ok(c.view(3, now).redeal === on, 'all players see the setting'); c.msg(1, {t: 'start'}, now); ok(!c.msg(1, {t: 'set', redeal: !on}, now), 'no change during a game'); const m = c.round.ms[0], g = m.g; return {c, m, g, now, hk: m.seats[g.hakem], give: h => g.hands[g.hakem] = [...h]} };
  let x = game(false); x.give(WEAK); ok(!x.c.view(x.hk, x.now).my.canRedeal && !x.c.msg(x.hk, {t: 'redeal', n: x.m.n}, x.now), 'rule is off');
  for (const f of [0, 10, 11, 12, 13, 51]) { x = game(true); x.give([...WEAK.slice(1), f]); ok(!x.c.view(x.hk, x.now).my.canRedeal && !x.c.msg(x.hk, {t: 'redeal', n: x.m.n}, x.now), 'strong card ' + f) }
  x = game(true);
  for (let i = 0; i < 2; i++) {
    x.give(WEAK); for (const id of x.m.seats) ok(('canRedeal' in x.c.view(id, x.now).my) === (id === x.hk), 'only the hakem is told');
    const n = x.m.n, at = x.now + 9000; ok(x.c.msg(x.hk, {t: 'redeal', n}, at), 'accepted'); ok(x.g.redeals === i + 1 && x.m.seats[x.g.hakem] === x.hk && x.m.dl > at + 30000, 'same hakem, new time');
    x.give(WEAK); ok(!x.c.msg(x.hk, {t: 'redeal', n}, at), 'double tap'); ok(!x.c.msg(x.hk, {t: 'hokm', s: 1, n}, at), 'old hokm choice');
    for (const id of x.m.seats) ok(x.c.view(id, at).say.filter(q => q.k === 'redeal').length === i + 1, 'everyone gets the message');
  }
  ok(!x.c.view(x.hk, x.now).my.canRedeal && !x.c.msg(x.hk, {t: 'redeal', n: x.m.n}, x.now), 'third time'); ok(x.c.msg(x.hk, {t: 'hokm', s: 1, n: x.m.n}, x.now) && x.g.redeals === 0 && x.g.phase === 'play', 'reset after the choice'); ok(!x.c.msg(x.hk, {t: 'redeal', n: x.m.n}, x.now), 'not while playing');
  x = game(true); x.give(WEAK); x.c.tick(x.m.at); ok(x.g.phase === 'play' && x.m.ev.late && x.g.trump != null, 'time is up: the computer chooses');
  x = game(true); x.give(WEAK); x.c.online(x.hk, false, x.now); x.c.tick(x.m.at); const o = x.m.seats.find(q => q !== x.hk); ok(x.m.ask?.id === x.hk && x.c.msg(o, {t: 'sub', id: x.hk}, x.now + 9000), 'popup'); x.c.tick(x.m.at); ok(x.g.phase === 'play' && x.g.trump != null && x.g.redeals === 0, 'lost internet: the computer chooses');
}
/* the popup is open and the last connected person in the room leaves: the computer must continue after the time limit */
for (let r = 0; r < 20; r++) {
  let now = 1e12; const c = Core.make('TESTS'); for (let k = 0; k < 8; k++) c.join('key' + k, 'P' + k, now); c.msg(1, {t: 'set', kind: 'hokm'}, now); c.msg(1, {t: 'start'}, now);
  const m = c.round.ms[0], id = m.seats[m.g.turn]; c.online(id, false, now); for (let i = 0; i < 50 && !m.ask; i++) { now = Math.max(now + 5, c.nextAt()); c.tick(now) }
  if (!m.ask) bad.push('no popup'); for (const x of m.seats) if (x !== id) c.msg(x, {t: 'leave'}, now);
  const n = m.n, end = now + 60000; while (m.n === n && now < end) { now = Math.max(now + 5, c.nextAt()); c.tick(now) } if (m.n === n) bad.push('room stopped after the last person left');
}
console.log(st, bad.length ? bad.slice(0, 8) : 'no errors'); process.exit(bad.length ? 1 : 0);
