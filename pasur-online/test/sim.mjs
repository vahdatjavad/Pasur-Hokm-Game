/* Plays many tournaments with people who are slow, leave, lose internet and come back. Run: npm test */
import {Core, role} from '../public/core.js';
import {kNew, kMove, kLegal, packs} from '../public/khabis.js';
import {WORDS, GROUPS, findWord} from '../public/words.js';
import {takes, hLegal, newGame, apply, best, startHand, isSur, hShow} from '../public/engine.js';
const weak = h => h.every(c => c % 13 > 0 && c % 13 < 10); // 2 to 10 only: no ace, jack, queen, king
const R = n => Math.random() * n | 0, bad = [], st = {tours: 0, ask: 0, sub: 0, late: 0, steps: 0, hostMoves: 0, backs: 0, paused: 0, redeals: 0, duels: 0, sits: 0, pauses: 0}, T = +process.argv[2] || 400;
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
      if (ok) { st.sits++; const v = c.view(id, now); if (c.matchOf(id) !== x.m || v.my.g.hands[x.s].join() !== h.join() || !v.my.mine) bad.push('sit result'); if (x.m.g.phase !== 'hand' && x.m.g.turn === x.s && x.m.do === 'bot' && !x.m.pz) bad.push('computer still plays'); const y = all.find(q => q.b < 0 && q !== x && q.m.g.phase !== 'over'); if (y && c.msg(id, {t: 'sit', r: y.r, s: y.s, b: y.b}, now)) bad.push('two seats') }
      const p = S.ppl.find(p => p.on && S.T.rounds[0].ms.some(m => m.seats.includes(p.id))), z = c.round.ms.flatMap((m, r) => m.seats.map((b, s) => ({t: 'sit', r, s, b}))).find(q => q.b < 0); if (p && z && c.msg(p.id, z, now)) bad.push('a player took a second seat');
    }
    /* stickers: only from a seat, only to people who look at the same table */
    if (R(60) === 0) { const p = S.ppl[R(S.ppl.length)], m = c.matchOf(p.id), to = c.sticker(p.id, 'respect-m'); st.stickers = (st.stickers || 0) + !!to; if (!!to !== !!m || c.sticker(p.id, 'x')) bad.push('sticker rule'); if (to) for (const q of S.ppl) { const v = c.view(q.id, now); if (to.includes(q.id) !== (q.on && c.round.ms[v.my.k] === m)) bad.push('sticker to') } }
    if (S.scr === 'res') for (const p of S.ppl) if (R(3) === 0) { const w = c.slowRes().includes(p.id) && !S.rdy.includes(p.id); if (c.msg(p.id, {t: 'ready'}, now) !== w) bad.push('ready for the next match') }
    /* people act */
    if (S.scr === 'game') for (const m of c.round.ms) {
      const g = m.g, id = m.seats[g.turn];
      if (m.pz) { // nothing moves
        const o = S.ppl.find(p => p.on && !m.seats.includes(p.id) && p.id !== S.host), me = m.seats.find(x => c.live(x)); if (o && c.msg(o.id, {t: 'resume', r: c.round.ms.indexOf(m)}, now)) bad.push('resume by another room');
        if (me && (c.msg(me, {t: 'play', c: (g.hands[m.seats.indexOf(me)] || [])[0], s: []}, now) || c.msg(me, {t: 'pause'}, now))) bad.push('move in a pause'); if (JSON.stringify([g.hands, g.turn, g.phase]) !== m.pzTest) bad.push('the paused game changed'); if (m.ask && me && c.view(me, now).my.ask) bad.push('popup in a pause');
        if (R(4) === 0) { const by = me && R(3) ? me : c.live(S.host) ? S.host : me; if (by) { delete m.pzTest; if (!c.msg(by, {t: 'resume', r: c.round.ms.indexOf(m)}, now) || m.pz) bad.push('resume refused') } } continue;
      }
      if (R(200) === 0 && !['hand', 'over'].includes(g.phase)) { const by = m.seats.find(x => c.live(x)); if (by) { if (!c.msg(by, {t: 'pause'}, now)) bad.push('pause refused'); m.pzTest = JSON.stringify([g.hands, g.turn, g.phase]); st.pauses++; continue } }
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
/* ---- 7 Khabis ---- */
const kr = c => c % 13 + 1, ks = c => (c % 52) / 13 | 0, all = g => [...g.hands.flat(), ...g.deck, ...g.pile];
/* the rules, card by card. The hands are set by hand: H hearts, S spades, and so on */
{
  const S = 0, H = 13, D = 26, C = 39, ok = (x, t) => x || bad.push('7 khabis: ' + t);
  const mk = (n, hands, open, x = {}) => { const g = kNew(n, x.gift); g.hands = hands.map(h => [...h]); g.pile = [open]; g.suit = ks(open); g.turn = 0; g.deck = [S + 2, S + 3, S + 4, S + 5, S + 7]; g.tak.fill(false); return Object.assign(g, x) };
  const c = (s, r) => s + r - 1; let g;
  for (let n = 2; n <= 16; n++) { g = kNew(n); ok(g.hands.every(h => h.length === 7) && all(g).length === 52 * (n <= 5 ? 1 : n <= 10 ? 2 : 3) && new Set(all(g)).size === all(g).length && g.deck.length >= 7, 'deal ' + n); ok(![1, 2, 7, 8, 10, 11].includes(kr(g.pile[0])), 'plain first card') }
  g = mk(3, [[c(H, 3), c(S, 9), c(C, 4), c(D, 11)], [1, 2], [3, 4]], c(H, 9)); ok(kLegal(g, 0).join() === [c(H, 3), c(S, 9), c(D, 11)].join(), 'same suit, same number, sarbaz');
  g = mk(3, [[c(H, 11), c(S, 7), c(H, 3)], [1, 2], [3, 4]], c(H, 7)); ok(kLegal(g, 0).join() === [c(S, 7), c(H, 3)].join(), 'no sarbaz on a 7'); g.pen = 2; ok(kLegal(g, 0).join() === String(c(S, 7)), 'only a 7 answers a 7');
  kMove(g, {c: c(S, 7)}); ok(g.pen === 4 && g.turn === 1, '7 on 7'); kMove(g, {draw: 1}); ok(g.hands[1].length === 6 && g.pen === 0 && g.turn === 2, 'take 4 and lose the turn');
  g = mk(3, [[c(H, 1), 1, 2], [1, 2], [3, 4]], c(H, 9)); kMove(g, {c: c(H, 1)}); ok(g.turn === 2, 'as'); g = mk(2, [[c(H, 1), 1, 2], [1, 2]], c(H, 9)); kMove(g, {c: c(H, 1)}); ok(g.turn === 0, 'as with two players');
  g = mk(4, [[c(H, 10), 1, 2], [1, 2], [3, 4], [5, 6]], c(H, 9)); kMove(g, {c: c(H, 10)}); ok(g.turn === 3 && g.dir === -1, 'ten');
  g = mk(3, [[c(H, 8), c(H, 3), 1], [1, 2], [3, 4]], c(H, 9)); kMove(g, {c: c(H, 8)}); ok(g.turn === 0 && g.bonus && kLegal(g, 0).join() === String(c(H, 3)), 'eight'); kMove(g, {c: c(H, 3)}); ok(g.turn === 1, 'after the eight');
  g = mk(3, [[c(H, 8)], [1, 2], [3, 4]], c(H, 9)); kMove(g, {c: c(H, 8)}); ok(g.phase === 'over' && g.win === 0, 'an 8 can be the last card');
  g = mk(3, [[c(H, 11), 1, 2], [1, 2], [3, 4]], c(S, 9)); kMove(g, {c: c(H, 11), u: 3}); ok(g.suit === 3 && g.turn === 1, 'sarbaz'); g.hands[1] = [c(H, 5), c(C, 5), c(D, 11)]; ok(kLegal(g, 1).join() === [c(C, 5), c(D, 11)].join(), 'the new suit');
  g = mk(3, [[c(H, 2), 1, 2], [1, 2], [3, 4]], c(H, 9), {gift: 'hand'}); kMove(g, {c: c(H, 2)}); ok(g.phase === 'give' && g.turn === 0 && !kLegal(g, 0).length, 'two'); kMove(g, {to: 2}); ok(g.hands[0].length === 1 && g.hands[2].length === 3 && g.deck.length === 5 && g.turn === 1 && g.phase === 'play', 'a card from the hand');
  g = mk(3, [[c(H, 2), 1], [1, 2], [3, 4]], c(H, 9), {gift: 'hand'}); kMove(g, {c: c(H, 2)}); kMove(g, {to: 2}); ok(g.hands[0].length === 1 && g.hands[2].length === 3 && g.deck.length === 4 && g.phase === 'play', 'you cannot finish by giving your last card');
  g = mk(3, [[c(H, 2), 1, 2], [1, 2], [3, 4]], c(H, 9), {gift: 'pack'}); kMove(g, {c: c(H, 2)}); kMove(g, {to: 1}); ok(g.hands[0].length === 2 && g.hands[1].length === 3, 'a card from the pack');
  g = mk(3, [[c(C, 3), c(C, 4)], [1, 2], [3, 4]], c(H, 9)); g.deck.push(c(H, 5)); kMove(g, {draw: 1}); ok(g.turn === 0 && kLegal(g, 0).join() === String(c(H, 5)), 'the new card fits'); kMove(g, {pass: 1}); ok(g.turn === 1 && g.drew === null, 'keep it');
  g = mk(3, [[c(C, 3), c(C, 4)], [1, 2], [3, 4]], c(H, 9)); kMove(g, {draw: 1}); ok(g.turn === 1 && g.hands[0].length === 3, 'the new card does not fit');
  g = mk(3, [[c(C, 3)], [1, 2], [3, 4]], c(H, 9), {deck: []}); g.pile = [20, 30, 40, c(H, 9)]; kMove(g, {draw: 1}); ok(g.pile.length === 1 && g.deck.length === 2, 'the played cards are mixed again'); g = mk(3, [[c(C, 3)], [1, 2], [3, 4]], c(H, 9), {deck: []}); kMove(g, {draw: 1}); ok(g.turn === 1, 'no cards at all');
}
/* names and roles */
for (const [a, n, r] of [['admin', 'Admin', 'ref'], [' ADMIN ', 'Admin', 'ref'], ['Admin 2', 'Admin', 'ref'], ['ادمین', 'Admin', 'ref'], ['Javad admin', 'Javad', 'adm'], ['Javad+admin', 'Javad', 'adm'], ['javad_Admin', 'javad', 'adm'], ['Mohammadreza admin', 'Mohammadreza', 'adm'], ['جواد ادمین', 'جواد', 'adm'], ['Sara', 'Sara', undefined], ['', '', undefined]]) { const x = role(a); if (x.name !== n || x.role !== r) bad.push('role of ' + a + JSON.stringify(x)) }
{
  let now = 1e12; const c = Core.make('TESTS', false, 'khabis'), S = c.S, ok = (x, t) => x || bad.push('admin: ' + t); const h = c.join('h', 'admin', now).id; ok(S.host === h && !c.msg(h, {t: 'start'}, now), 'an admin alone cannot start');
  const a = c.join('a', 'Ali', now).id, b = c.join('b', 'Sara admin', now).id; ok(S.rooms.length === 1 && S.rooms[0].length === 2 && !S.rooms[0].includes(h), 'the admin has no seat'); c.msg(h, {t: 'set', kind: 'hokm'}, now); ok(!S.rooms.flat().includes(h) && S.rooms[0].length === 4, 'no seat in hokm'); c.msg(h, {t: 'set', kind: 'khabis', bots: 1}, now); ok(S.rooms[0].length === 3, 'one computer');
  ok(c.msg(h, {t: 'start'}, now), 'start'); const m = c.round.ms[0], g = m.g, s = m.seats.indexOf(a), v = c.view(h, now); ok(!v.my.mine && !v.my.g.hands.some(Array.isArray), 'the admin sees no cards'); const q = m.at, t = g.turn;
  ok(c.msg(h, {t: 'fine', s, q: 2}, now) && g.hands[s].length === 9 && g.fines[s] === 2 && g.turn === t && m.at === q, 'penalty'); ok(c.msg(b, {t: 'fine', s, q: 1}, now) && g.hands[s].length === 10, 'a playing admin'); ok(!c.msg(a, {t: 'fine', s: 0, q: 1}, now) && !c.msg(h, {t: 'fine', s: 9, q: 1}, now) && !c.msg(h, {t: 'fine', s, q: 50}, now), 'wrong penalties');
  ok(!c.msg(h, {t: 'sit', r: 0, s: m.seats.findIndex(x => x < 0), b: -1}, now), 'the admin cannot sit'); const l = c.join('l', 'Late admin', now).id; ok(c.P(l).role === 'adm' && c.msg(l, {t: 'fine', s, q: 1}, now), 'late admin');
  ok(c.join('a', 'Ali admin', now).id === a && c.P(a).role === 'adm', 'Ali comes back as admin');
  const d = Core.make('TESTS', true, 'khabis'); d.join('k', 'admin', now); d.mix(); ok(d.S.rooms[0].length === 4 && d.S.rooms[0].includes(1), 'play alone: the admin plays'); d.msg(1, {t: 'start'}, now); const w = d.round.ms[0]; ok(d.P(1).role === 'adm' && d.msg(1, {t: 'fine', s: w.seats.indexOf(-1), q: 1}, now) && w.g.hands[w.seats.indexOf(-1)].length === 8, 'play alone: penalty');
}
/* tak kart */
{
  const ok = (x, t) => x || bad.push('tak: ' + t); let now = 1e12; const c = Core.make('TESTS', false, 'khabis'); for (const k of 'abc') c.join(k, k, now); c.msg(1, {t: 'start'}, now); const m = c.round.ms[0], g = m.g, s = g.turn, id = m.seats[s], o = m.seats.find(x => x !== id), j = m.seats.indexOf(o);
  g.pile = [21]; g.suit = 1; g.hands[s] = [15, 40]; ok(c.view(id, now).my.g.canTak && !c.view(o, now).my.g.canTak && !c.msg(o, {t: 'tak'}, now), 'before the second last card'); ok(c.msg(id, {t: 'play', c: 15}, now) && g.hands[s].length === 1, 'play'); ok(!c.msg(o, {t: 'catch', s}, now + 1000), 'too early'); ok(c.view(o, now + 1000).my.g.late.join() === s + ',2000', 'time');
  ok(c.msg(o, {t: 'catch', s}, now + 3000) && g.hands[s].length === 2, 'caught'); ok(!c.msg(o, {t: 'catch', s}, now + 3000), 'only once'); g.hands[s] = [40]; g.one[s] = now; ok(c.msg(id, {t: 'tak'}, now) && !c.msg(o, {t: 'catch', s}, now + 9000), 'he said it'); g.tak[s] = false; const z = c.join('z', 'admin', now).id; ok(!c.msg(o, {t: 'catch', s}, now + 9000) && c.msg(z, {t: 'fine', s, q: 1}, now + 9000), 'with an admin, only the admin gives penalties');
}
/* pause: the clock, sleeping phones, the host. No automatic next hand and next match. */
{
  const ok = (x, t) => x || bad.push('pause: ' + t), H = 3600000; let now = 1e12;
  for (const kind of ['pasur', 'hokm', 'khabis']) {
    const c = Core.make('TESTS', false, kind), S = c.S; for (const k of 'abcd') c.join(k, k, now); const w = c.join('w', 'admin', now).id; c.msg(1, {t: 'start'}, now); const m = c.round.ms[0], g = m.g; now += 10000; const id = m.seats[g.turn], o = m.seats.find(x => x !== id), dl = m.dl - now;
    ok(c.msg(o, {t: 'pause'}, now) && !c.msg(id, {t: 'pause'}, now), 'one pause'); ok(c.nextAt() === 0, 'no clock'); const v = c.view(id, now + 65000); ok(v.my.pz.by === o && v.my.pz.ago === 65000 && v.my.dl === 0, 'view'); ok(!c.tick(now + H) && m.pz && m.g.turn === g.turn, 'one hour'); now += H;
    for (const x of [1, 2, 3, 4]) c.online(x, false, now); now += H; ok(!c.tick(now) && S.host === 1 && S.say.every(x => x.k !== 'lost' && x.k !== 'host'), 'phones sleep, the host stays'); for (const x of [id, o]) c.online(x, true, now); c.tick(now + 100); ok(m.pz && m.seats.every(x => !c.P(x).bot) && S.host === 1, 'still paused');
    ok(c.msg(id, {t: 'resume'}, now) && !m.pz && Math.abs(m.dl - now - dl) < 1100, kind + ' the same time ' + [m.dl - now, dl]); ok(!c.msg(id, {t: 'resume'}, now), 'only once'); c.tick(now + 5000); ok(S.host === 1, 'the host has time to come back');
    ok(c.msg(w, {t: 'pause'}, now) && c.msg(w, {t: 'resume'}, now), 'the admin'); c.msg(id, {t: 'pause'}, now); for (const x of [1, 2, 3, 4]) { c.online(x, true, now); c.msg(x, {t: 'leave'}, now) } ok(!m.pz, 'everybody left: the game goes on');
  }
  const c = Core.make('TESTS', false, 'hokm'), S = c.S; for (let i = 0; i < 8; i++) c.join('k' + i, 'P' + i, now); c.msg(1, {t: 'set', len: 7}, now); c.msg(1, {t: 'start'}, now); const [m, x] = c.round.ms.sort((a, b) => b.seats.includes(1) - a.seats.includes(1)), g = m.g;
  const hand = q => { let k = 0; while (q.g.phase !== 'hand' && q.g.phase !== 'over' && k++ < 200) { const i = q.seats[q.g.turn]; c.step(q, c.auto(q.g), now) } }; hand(m); ok(g.phase === 'hand' && c.view(m.seats[0], now).rounds[0].ms[0].slow.length === 4, 'end of a hand'); const no = g.no;
  c.pause(x, x.seats[0], now); ok(c.nextAt() === 0, 'the next hand has no clock'); c.tick(now + H); ok(g.phase === 'hand', 'one hour after the hand'); ok(!c.msg(m.seats[0], {t: 'pause'}, now), 'no pause between hands'); for (const q of m.seats.slice(0, 3)) c.msg(q, {t: 'ready'}, now); ok(g.phase === 'hand', '3 of 4'); c.online(m.seats[3], false, now); ok(g.phase !== 'hand' && g.no === no + 1, 'the last one has no internet'); c.online(m.seats[3], true, now);
  hand(m); const other = m.seats.find(q => q !== 1), r = c.round.ms.indexOf(m), rx = c.round.ms.indexOf(x); if (g.phase === 'hand') { ok(!c.msg(other, {t: 'go', r}, now), 'only the host'); ok(c.msg(1, {t: 'go', r}, now) && g.phase !== 'hand' && !c.msg(1, {t: 'go', r}, now), 'start now') }
  ok(!c.msg(other, {t: 'resume', r: rx}, now) && c.msg(1, {t: 'resume', r: rx}, now), 'the host continues another room');
  let k = 0; while (S.scr === 'game' && k++ < 200) for (const q of c.round.ms) { hand(q); if (S.scr === 'game' && q.g.phase === 'hand') c.nextHand(q, now) } ok(S.scr === 'res' && c.nextAt() === 0, 'the next match has no clock'); c.tick(now + H); ok(S.scr === 'res', 'one hour after the match'); const W = c.slowRes(), L = S.ppl.find(p => !W.includes(p.id)).id; ok(W.length === 4 && !c.msg(L, {t: 'ready'}, now), 'the losers do not press'); for (const q of W) c.msg(q, {t: 'ready'}, now); ok(S.scr === 'game' && S.T.rounds.length === 2, 'the final starts');
}
/* the order of the players, chosen by the host or an admin */
{
  const ok = (x, t) => x || bad.push('order: ' + t); let now = 1e12; const c = Core.make('TESTS', false, 'khabis'), S = c.S; for (const k of ['Ali', 'Sara', 'Reza', 'Mina']) c.join(k, k, now); const w = c.join('w', 'admin', now).id, a = c.join('n', 'Nima admin', now).id, set = (id, s) => c.msg(id, {t: 'order', s}, now), is = (l, t) => ok(S.rooms[0].join() === l.join(), t + ' ' + S.rooms[0]);
  ok(set(1, [3, 1, a, 2, 4]), 'the host'); is([3, 1, a, 2, 4], 'host'); ok(!set(2, [1, 2, 3, 4, a]), 'a player'); for (const l of [[3, 1, a, 2], [3, 1, a, 2, 2], [3, 1, a, 2, w], [3, 1, a, 2, '4'], 'x', undefined, {length: 5}]) ok(!set(1, l), 'wrong list'); is([3, 1, a, 2, 4], 'nothing changed');
  ok(set(w, [4, 3, 2, 1, a]) && set(a, [1, 2, 3, 4, a]), 'admins'); const z = c.join('z', 'Zari', now).id; is([1, 2, 3, 4, a, z], 'a new player sits at the end'); c.msg(1, {t: 'set', bots: 2}, now); is([1, 2, 3, 4, a, z, -1, -2], 'computers at the end'); ok(set(1, [-2, 1, 2, -1, 3, 4, a, z]), 'computers can move'); is([-1, 1, 2, -2, 3, 4, a, z], 'numbers of the computers'); c.msg(1, {t: 'set', bots: 1}, now); is([-1, 1, 2, 3, 4, a, z], 'one computer less');
  c.msg(1, {t: 'kick', id: 3}, now); is([-1, 1, 2, 4, a, z], 'a player is removed'); c.msg(1, {t: 'set', kind: 'hokm'}, now); ok(!set(1, [1, 2, 4, a, z]) && S.rooms.length === 2, 'only in 7 Khabis'); c.msg(1, {t: 'set', kind: 'khabis'}, now); is([-1, 1, 2, 4, a, z], 'back from Hokm');
  ok(c.msg(1, {t: 'start'}, now), 'start'); const m = c.round.ms[0]; ok(m.seats.join() === [-1, 1, 2, 4, a, z].join() && !set(1, [1, 2, 4, a, z, -1]), 'the game uses the order'); const q = c.join('q', 'Late', now).id; ok(c.msg(q, {t: 'sit', r: 0, s: 0, b: -1}, now), 'late'); c.msg(4, {t: 'leave'}, now); c.finish(m); c.check(now); c.msg(1, {t: 'again'}, now); is([q, 1, 2, a, z, -1], 'the same order in the next game');
  ok(c.view(2, now).line === true && set(1, null) && S.line === null && S.rooms[0].length === 6 && c.view(2, now).line === false, 'random again'); delete S.line; c.join('o', 'Old game', now); ok(S.rooms[0].length === 7, 'games saved before this change');
}
/* whole games with slow, lost and late people */
const kh = {games: 0, moves: 0, most: 0};
for (let i = 0; i < T / 2; i++) {
  let now = 1e12; const c = Core.make('TESTS', false, 'khabis'), S = c.S, n = 1 + R(16); for (let k = 0; k < n; k++) c.join('key' + k, 'P' + k, now); if (R(2)) c.join('adm', 'admin', now);
  c.msg(1, {t: 'set', turn: 15, cover: !!R(2), bots: R(6), gift: ['hand', 'pack'][R(2)]}, now); if (R(2)) { const l = [...S.rooms[0]].sort(() => Math.random() - .5); if (!c.msg(1, {t: 'order', s: l}, now)) bad.push('khabis order') } if (S.rooms.length !== 1 || S.rooms[0].length > 16 || S.rooms[0].length < 2) bad.push('khabis table'); if (!c.msg(1, {t: 'start'}, now)) bad.push('khabis start');
  const m = c.round.ms[0], g = m.g, N = 52 * packs(g.n); let guard = 0;
  while (S.scr !== 'end') {
    if (guard++ > 40000) { bad.push('khabis stuck ' + JSON.stringify([m.do, g.phase, g.hands.map(h => h.length), g.deck.length])); break } kh.moves++;
    if (all(g).length !== N || new Set(all(g)).size !== N) { bad.push('khabis lost a card'); break }
    if (R(150) === 0) { const p = S.ppl[R(S.ppl.length)]; c.online(p.id, !p.on, now) } if (R(2000) === 0) c.msg(S.ppl[R(S.ppl.length)].id, {t: 'leave'}, now); if (!c.anyone()) { now += 60000; c.online(S.ppl[R(S.ppl.length)].id, true, now) }
    if (R(80) === 0) { const p = S.ppl[R(S.ppl.length)], k = R(g.n), was = g.hands[k].length, r = c.msg(p.id, {t: 'fine', s: k, q: 1}, now); if (r && !p.role || r && g.hands[k].length > was + 1) bad.push('fine rule') }
    for (const p of S.ppl) if (R(6) === 0) { const v = c.view(p.id, now), t = JSON.stringify(v), s = m.seats.indexOf(p.id); if (/"(key|deck|pile|one)"/.test(t) || v.my.g.hands.some((h, k) => Array.isArray(h) !== (k === s)) || 'drew' in v.my.g && s !== g.turn) bad.push('khabis leak'); if (v.my.g.canTak && !c.msg(p.id, {t: 'tak'}, now)) bad.push('tak refused') }
    if (m.ask && !m.pz && R(3) === 0) { const o = m.seats.find(x => x !== m.ask.id && c.live(x)); if (!o || !c.msg(o, {t: 'sub', id: m.ask.id}, now)) bad.push('khabis popup') }
    if (m.pz) { if (R(3) === 0) { const by = m.seats.find(x => c.live(x)) || (c.live(S.host) ? S.host : 0); if (by && !c.msg(by, {t: 'resume'}, now)) bad.push('khabis resume') } now += 3000; c.tick(now); continue }
    if (R(150) === 0 && g.phase !== 'over') { const by = m.seats.find(x => c.live(x)); if (by && !c.msg(by, {t: 'pause'}, now)) bad.push('khabis pause') ; if (by) continue }
    const s = g.turn, id = m.seats[s];
    if (g.phase !== 'over' && !c.isBot(id) && c.P(id).on && R(8)) {
      const x = m.seats.find(q => q > 0 && q !== id); if (x && (c.msg(x, {t: 'draw', n: m.n}, now) || c.msg(x, {t: 'give', s: 0, n: m.n}, now))) bad.push('khabis out of turn');
      const L = kLegal(g, s), no = g.hands[s].find(q => !L.includes(q)); if (no != null && c.msg(id, {t: 'play', c: no, u: 0}, now)) bad.push('khabis illegal card');
      if (g.phase === 'give') { if (c.msg(id, {t: 'give', s, n: m.n}, now) || c.msg(id, {t: 'draw', n: m.n}, now) || !c.msg(id, {t: 'give', s: (s + 1) % g.n, n: m.n}, now)) bad.push('give rule') }
      else if (L.length && R(9)) { const q = L[R(L.length)]; if (kr(q) === 11 && c.msg(id, {t: 'play', c: q}, now)) bad.push('sarbaz without a suit'); if (!c.msg(id, {t: 'play', c: q, u: R(4)}, now)) bad.push('khabis legal refused') }
      else { const w = g.drew != null ? 'pass' : 'draw'; if (c.msg(id, {t: w === 'pass' ? 'draw' : 'pass', n: m.n}, now) || c.msg(id, {t: w, n: m.n - 1}, now) || !c.msg(id, {t: w, n: m.n}, now)) bad.push('khabis draw') }
      kh.most = Math.max(kh.most, ...g.hands.map(h => h.length));
    }
    const at = c.nextAt(); now = at ? Math.max(now + 5, at) : now + 3000; c.tick(now);
  }
  if (S.scr === 'end') { kh.games++; if (g.phase !== 'over' || g.win < 0) bad.push('khabis winner'); if (c.summary().champ.length !== 1) bad.push('khabis summary'); if (c.live(S.host)) { c.msg(S.host, {t: 'again'}, now); if (S.scr !== 'lobby' || S.rooms.length !== 1) bad.push('khabis again') } }
}
console.log('7 khabis', kh);
/* Spy, through the whole game: slow, lost, late and leaving people, and no secrets on the wrong phone */
const sp = {games: 0, rounds: 0, why: {}};
if (WORDS.length !== 300 || ['en', 'fa'].some(k => new Set(WORDS.map(w => w[k])).size !== 300) || GROUPS.some((_, g) => WORDS.filter(w => w.g === g).length !== 30)) bad.push('spy words'); if (findWord(' ice CREAM')?.fa !== 'بستنی' || findWord('باغ وحش')?.en !== 'Zoo' || findWord('')) bad.push('spy find');
{ const c = Core.make('', true, 'spy'); if (c.S.kind === 'spy') bad.push('spy alone'); c.join('k', 'A', 1e12); c.msg(1, {t: 'set', kind: 'spy'}, 1e12); if (c.S.kind === 'spy') bad.push('spy alone 2') }
for (let i = 0; i < T; i++) {
  let now = 1e12; const c = Core.make('TESTS', false, 'spy'), S = c.S, n = 1 + R(12), adm = R(3) === 0, ok = (x, t) => x || bad.push('spy: ' + t); for (let k = 0; k < n; k++) c.join('key' + k, 'P' + k, now); const w = adm ? c.join('adm', 'admin', now).id : 0;
  c.msg(1, {t: 'set', spy: {mode: R(2) ? 'hand' : 'site', rounds: 1 + R(3), spies: R(4), mins: 3, hint: !!R(2), guess: !!R(4), giver: [1, 999, w || 2][R(3)], group: R(12)}}, now); c.msg(1, {t: 'set', spy: 'x'}, now); ok(n < 2 || !c.msg(2, {t: 'set', spy: {mins: 10}}, now), 'not the host');
  const v0 = c.view(1, now), play = n - (v0.ys.mode === 'hand' && v0.ys.giver !== w); ok(c.msg(1, {t: 'start'}, now) === play >= 3, 'start'); if (S.scr !== 'spy') continue; let k = 0; const shaky = R(2), G = S.sp;
  while (S.scr === 'spy' && G.phase !== 'final' && k++ < 9000) {
    if (shaky && R(60) === 0) { const p = S.ppl[R(S.ppl.length)]; c.online(p.id, !p.on, now) } if (shaky && R(400) === 0) c.msg(S.ppl[R(S.ppl.length)].id, {t: 'leave'}, now); if (R(500) === 0 && S.ppl.length < 14) c.join('late' + S.next, 'Late', now); if (!c.anyone()) { if (c.nextAt()) bad.push('spy clock'); c.online(S.ppl[R(S.ppl.length)].id, true, now) }
    for (const p of S.ppl) if (R(5) === 0) { const v = c.view(p.id, now), t = JSON.stringify(v), over = G.phase === 'end'; if (/"(key|deck|used|seen)"/.test(t)) bad.push('spy leak'); if (!over && G.word && (v.sp.role === 'spy' || v.sp.role === 'watch') && (v.sp.word || v.sp.spies || !(G.phase === 'guess' && v.sp.role === 'spy') && t.includes('"' + G.word.en + '"'))) bad.push('spy sees the word'); if (G.phase === 'talk' && v.sp.role === 'player' && v.sp.spies) bad.push('spies shown') }
    if (G.word && G.phase !== 'end' && JSON.stringify(c.summary()).includes(G.word.en)) bad.push('spy admin page');
    const p = S.ppl[R(S.ppl.length)], id = p.id; if (p.on) { const s = c.view(id, now).sp, any = a => a[R(a.length)];
      const m = s.phase === 'write' ? s.role === 'giver' && {t: 'word', en: 'Zzyzx', fa: 'ززز', g: R(10)} : s.phase === 'look' ? {t: 'seen'} : s.phase === 'talk' ? s.role !== 'watch' && any([{t: 'pick', id: any(s.list || [0])}, {t: 'want'}, {t: s.pz ? 'resume' : 'pause'}, {t: 'want'}]) : s.phase === 'vote' ? s.can && !s.my && {t: 'vote', id: any([...s.list, ...G.spies.filter(x => s.list.includes(x)), ...G.spies.filter(x => s.list.includes(x))])} : s.phase === 'guess' ? s.judge === id ? {t: 'judge', ok: !!R(2)} : s.opts && {t: 'guess', en: any(s.opts).en} : s.phase === 'end' && S.host === id && {t: s.few && !s.end ? 'final' : 'next'};
      if (m) { const r = c.msg(id, m, now); if (!r && ['vote', 'judge', 'guess', 'word', 'pause', 'resume', 'next', 'final'].includes(m.t) && !(m.t === 'next')) bad.push('spy refused ' + m.t) ; if (r && (m.t === 'next' || m.t === 'final')) { sp.rounds++; } } }
    if (R(3) === 0) { const at = c.nextAt(); now = at && R(2) ? Math.max(now + 5, Math.min(at, now + 30000)) : now + 800; c.tick(now) }
  }
  ok(G.phase === 'final', 'stuck ' + G.phase); if (G.phase === 'final') { sp.games++; sp.why[G.res.why] = (sp.why[G.res.why] || 0) + 1; const x = c.summary(); ok(x.scr === 'end' && Array.isArray(x.champ), 'summary'); c.online(S.host, true, now); ok(c.msg(S.host, {t: 'again'}, now) && S.scr === 'lobby' && !S.sp && S.rooms.flat().length === c.players.length, 'again'); c.msg(S.host, {t: 'set', kind: 'hokm'}, now); ok(S.rooms.every(r => r.length === 4), 'to hokm'); c.msg(S.host, {t: 'set', kind: 'spy'}, now); ok(S.rooms.length === 1 && !S.rooms[0].some(x => x < 0), 'to spy') }
}
console.log('spy', sp);
console.log(st, bad.length ? bad.slice(0, 8) : 'no errors'); process.exit(bad.length ? 1 : 0);
