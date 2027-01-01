/* The rules of Spy. No page code and no names here, only the numbers of the players.
   act() checks every message, and see() gives one person only what that person may know.
   x: {host: this person is the host, on: (id) => the phone of this player is here, ids: who can play the next round} */
import {WORDS, GROUPS} from './words.js';
export const MINS = [3, 5, 8, 10], MAXR = 20, GUESS = 60000, autoSpies = n => n < 7 ? 1 : 2, maxSpies = n => Math.max(1, Math.min(3, (n - 1) / 2 | 0));
const mixed = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
const clean = s => String(s ?? '').replace(/\p{C}/gu, c => c === '\u200c' ? c : '').replace(/\s+/g, ' ').trim().slice(0, 40);

/* ---- settings ---- */
export const defaults = () => ({mode: 'site', rounds: 5, spies: 0, mins: 5, hint: true, guess: true, groups: GROUPS.map((_, i) => i), giver: 0});
export function change(s, m) {
  if (['site', 'hand'].includes(m.mode)) s.mode = m.mode; if (Number.isInteger(m.rounds) && m.rounds > 0 && m.rounds <= MAXR) s.rounds = m.rounds; if ([0, 1, 2, 3].includes(m.spies)) s.spies = m.spies; if (MINS.includes(m.mins)) s.mins = m.mins;
  if (typeof m.hint === 'boolean') s.hint = m.hint; if (typeof m.guess === 'boolean') s.guess = m.guess; if (Number.isInteger(m.giver)) s.giver = m.giver;
  if (Number.isInteger(m.group) && GROUPS[m.group]) { const l = s.groups.includes(m.group) ? s.groups.filter(x => x !== m.group) : [...s.groups, m.group]; if (l.length) s.groups = l }
}
/* how many people play, how many spies, and is it enough. The word giver does not play. */
export function plan(s, ids, giver = s.giver) { const n = ids.length - (s.mode === 'hand' && ids.includes(giver) ? 1 : 0); return {n, ok: n >= 3, max: maxSpies(n), spies: Math.min(maxSpies(n), s.spies || autoSpies(n))} }

/* ---- rounds ---- */
export function open(s, used, now, x) {
  const hand = s.mode === 'hand', G = {set: {...s, groups: [...s.groups]}, pts: {}, round: 0, giver: hand ? s.giver : 0, fixed: hand && !x.ids.includes(s.giver), used: [...used || []]};   // fixed: an admin who does not play always gives the word
  begin(G, x); return G;
}
function begin(G, x, again) {
  Object.assign(G, {round: G.round + (again ? 0 : 1), ids: [...x.ids], out: [], word: null, spies: [], first: 0, seen: [], want: [], pick: {}, votes: {}, last: {}, caught: [], tie: null, opts: null, said: null, accused: 0, res: null, end: 0, pz: 0}); for (const i of x.ids) G.pts[i] ||= 0;
  if (G.set.mode === 'hand') { G.phase = 'write'; return }
  const all = WORDS.map((_, i) => i).filter(i => G.set.groups.includes(WORDS[i].g)); let free = all.filter(i => !G.used.includes(i)); if (!free.length) { G.used = G.used.filter(i => !all.includes(i)); free = all }
  const w = free[Math.random() * free.length | 0]; G.used.push(w); deal(G, {...WORDS[w]}, x);
}
export const inGame = G => G.ids.filter(i => i !== G.giver && !G.out.includes(i));
const voters = G => inGame(G).filter(i => !G.caught.includes(i)), need = (G, x) => (inGame(G).filter(x.on).length / 2 | 0) + 1;
/* a spy is somebody whose phone is here now */
function deal(G, w, x) { const l = mixed(inGame(G)), a = [...l.filter(x.on), ...l.filter(i => !x.on(i))]; G.word = w; G.spies = a.slice(0, plan(G.set, G.ids, G.giver).spies); G.first = a[Math.random() * Math.max(1, l.filter(x.on).length) | 0]; G.phase = 'look' }
const turn = (G, x) => { if (G.set.mode !== 'hand' || G.fixed) return; const l = x.ids, k = l.indexOf(G.giver); for (let i = 1; i <= l.length; i++) { const y = l[(k + i) % l.length]; if (x.on(y)) { G.giver = y; return } } };
function vote(G, tie = null) { G.phase = 'vote'; G.votes = {}; G.tie = tie; G.end = G.pz = 0 }
function finish(G, win, why) { G.phase = 'end'; G.end = G.pz = 0; G.res = {win, why, got: {}}; if (win !== 'none') for (const i of inGame(G)) { const spy = G.spies.includes(i), p = win === 'spy' ? spy ? 2 : 0 : spy ? 0 : 1; G.res.got[i] = p; G.pts[i] += p } }
function count(G, now) {
  const n = {}; for (const t of Object.values(G.votes)) n[t] = (n[t] || 0) + 1; const top = Math.max(...Object.values(n)), l = Object.keys(n).filter(k => n[k] === top).map(Number); G.last = {...G.votes}; G.pick = {};
  if (l.length > 1) return G.tie ? finish(G, 'spy', 'tie') : vote(G, l);
  G.accused = l[0]; if (!G.spies.includes(l[0])) return finish(G, 'spy', 'wrong');
  G.caught.push(l[0]); if (G.caught.length < G.spies.length) return vote(G);
  if (!G.set.guess) return finish(G, 'all', 'caught');
  G.phase = 'guess'; if (G.set.mode === 'site') { G.end = now + GUESS; G.opts = mixed([G.word, ...mixed(WORDS.filter(w => w.g === G.word.g && w.en !== G.word.en)).slice(0, 11)]).map(w => ({en: w.en, fa: w.fa})) }
}
const choices = (G, id) => (G.tie || voters(G)).filter(i => i !== id);
/* go on when everybody who is here is ready. A phone that is away does not stop the others. */
export function settle(G, now, x) {
  if (G.phase === 'write' && !G.fixed && !x.on(G.giver) && x.ids.some(x.on)) turn(G, x);
  if (G.phase === 'look') { const l = inGame(G).filter(x.on); if (l.length && l.every(i => G.seen.includes(i))) { G.phase = 'talk'; G.end = now + G.set.mins * 60000 } }
  if (G.phase === 'talk' && !G.pz && G.want.filter(x.on).length >= need(G, x)) vote(G);
  for (let k = 0; G.phase === 'vote' && k < 9; k++) {
    const l = voters(G), h = l.filter(x.on); if (!h.length || !h.every(i => G.votes[i])) break;
    for (const i of l) if (!G.votes[i] && choices(G, i).includes(G.pick[i])) G.votes[i] = G.pick[i];   // away, but this person chose a name during the talk
    count(G, now);
  }
}
/* who says if the word of the caught spy is right: the word giver, or another player when the word giver is away */
const judge = (G, x) => x.on(G.giver) ? G.giver : inGame(G).find(i => !G.spies.includes(i) && x.on(i)) || 0;
/* somebody leaves the game */
export function drop(G, id, now, x) {
  if (G.out.includes(id) || !(G.ids.includes(id) || id === G.giver)) return; const was = inGame(G).includes(id); G.out.push(id); delete G.votes[id]; G.want = G.want.filter(i => i !== id);
  if (['end', 'final'].includes(G.phase)) return;
  if (id === G.giver && G.phase === 'write') { G.fixed = false; G.giver = id; turn(G, x); return plan(G.set, x.ids, G.giver).ok ? begin(G, x, true) : finish(G, 'none', 'few') }
  if (was && G.phase !== 'write') { if (G.caught.includes(id)) { if (G.phase === 'guess') return finish(G, 'all', 'miss') } else if (G.spies.includes(id)) return finish(G, 'none', 'left') }
  if (G.phase !== 'guess' && voters(G).length < 3) return finish(G, 'none', 'few');
  if (G.tie?.includes(id)) vote(G); for (const k in G.votes) if (G.votes[k] === id) delete G.votes[k]; settle(G, now, x);
}
export function act(G, id, m, now, x) {
  const g = G.giver === id, plays = inGame(G).includes(id), ph = G.phase; let ok = false;
  switch (m.t) {
    case 'word': { const en = clean(m.en), fa = clean(m.fa); if (ok = g && ph === 'write' && !!(en || fa)) deal(G, {en, fa, g: Number.isInteger(m.g) && GROUPS[m.g] ? m.g : -1}, x); break }
    case 'seen': if (ok = ph === 'look' && plays && !G.seen.includes(id)) G.seen.push(id); break;
    case 'pick': if (ok = ph === 'talk' && plays && m.id !== id && inGame(G).includes(m.id)) G.pick[id] === m.id ? delete G.pick[id] : G.pick[id] = m.id; break;
    case 'want': if (ok = ph === 'talk' && !G.pz && plays) G.want = G.want.includes(id) ? G.want.filter(i => i !== id) : [...G.want, id]; break;
    case 'stop': if (ok = ph === 'talk' && g) vote(G); break;
    case 'pause': if (ok = ph === 'talk' && !G.pz && (plays || g)) G.pz = Math.max(1, G.end - now); break;
    case 'resume': if (ok = ph === 'talk' && !!G.pz && (plays || g || x.host)) { G.end = now + G.pz; G.pz = 0 } break;
    case 'vote': if (ok = ph === 'vote' && !G.votes[id] && voters(G).includes(id) && choices(G, id).includes(m.id)) G.votes[id] = m.id; break;
    case 'guess': if (ok = ph === 'guess' && !!G.opts && G.spies.includes(id) && G.opts.some(w => w.en === m.en)) { G.said = m.en; finish(G, ...(m.en === G.word.en ? ['spy', 'guess'] : ['all', 'miss'])) } break;
    case 'judge': if (ok = ph === 'guess' && !G.opts && judge(G, x) === id && typeof m.ok === 'boolean') finish(G, ...(m.ok ? ['spy', 'guess'] : ['all', 'miss'])); break;
    case 'next': { if (!x.host || ph !== 'end') return false; if (G.round >= G.set.rounds) { G.phase = 'final'; return true } const old = G.giver; turn(G, x); if (!plan(G.set, x.ids, G.giver).ok) { G.giver = old; return false } begin(G, x); ok = true; break }
    case 'final': if (ok = x.host && ph === 'end') G.phase = 'final'; break;
    case 'skip': if (!x.host || m.n !== G.round || ['end', 'final'].includes(ph)) return false; { const old = G.giver; turn(G, x); if (plan(G.set, x.ids, G.giver).ok) begin(G, x, true); else { G.giver = old; finish(G, 'none', 'few') } } ok = true; break;   // the host starts this round again with a new word
  }
  if (ok) settle(G, now, x); return ok;
}
export const nextAt = G => G.pz ? 0 : G.end;
export function tick(G, now, x) { if (!G.end || G.pz || now < G.end) return false; if (G.phase === 'talk') vote(G); else if (G.phase === 'guess') finish(G, 'all', 'miss'); else return false; settle(G, now, x); return true }
export const best = G => { const t = Math.max(0, ...Object.values(G.pts)); return t ? Object.keys(G.pts).filter(i => G.pts[i] === t).map(Number) : [] };

/* what one person may see */
export function see(G, id, now, x) {
  const g = G.giver === id, mine = inGame(G).includes(id), spy = mine && G.spies.includes(id), over = ['end', 'final'].includes(G.phase), ph = G.phase, all = inGame(G), here = all.filter(x.on);
  const v = {phase: ph, round: G.round, set: G.set, giver: G.giver, pts: {...G.pts}, role: g && !G.out.includes(id) ? 'giver' : !mine ? 'watch' : ph !== 'write' && spy ? 'spy' : 'player', left: G.pz || (G.end ? Math.max(0, G.end - now) : 0), pz: !!G.pz, all: all.length};
  if (ph === 'write') return v;
  const know = over || v.role === 'giver' || v.role === 'player'; v.many = G.spies.length; v.first = G.first; v.caught = [...G.caught]; if (know) v.word = G.word; if (spy && G.set.hint && G.word.g >= 0) v.hint = G.word.g; if (v.role === 'giver' || over) v.spies = [...G.spies];
  if (ph === 'look') Object.assign(v, {saw: G.seen.includes(id), wait: here.filter(i => !G.seen.includes(i))});
  if (ph === 'talk') Object.assign(v, {want: G.want.filter(x.on).length, need: need(G, x), iWant: G.want.includes(id), list: all.filter(i => i !== id), pick: G.pick[id] || 0});
  if (ph === 'vote') Object.assign(v, {tie: G.tie, can: voters(G).includes(id), list: choices(G, id), my: G.votes[id] || 0, pick: G.pick[id] || 0, wait: voters(G).filter(i => x.on(i) && !G.votes[i])});
  if (ph === 'guess') { v.voice = !G.opts; if (spy) v.opts = G.opts; v.judge = G.opts ? 0 : judge(G, x) }
  if (over) Object.assign(v, {res: G.res, votes: G.last, accused: G.accused, said: G.said, end: G.round >= G.set.rounds, few: !plan(G.set, x.ids, G.fixed || G.set.mode === 'site' ? G.giver : x.ids[0]).ok, best: ph === 'final' ? best(G) : []});
  return v;
}
