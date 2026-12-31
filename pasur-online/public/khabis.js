/* Card rules and computer players for 7 Khabis (haft khabis). Used by the server and by the page.
   With many players there are 2 or 3 packs. A card is 0 to 155: the pack is c / 52, and c % 52 is the card. */
export const DEAL = 7, GIFTS = ['hand', 'pack'], packs = n => n <= 5 ? 1 : n <= 10 ? 2 : 3;
export const kr = c => c % 13 + 1, ks = c => (c % 52) / 13 | 0;
const SPECIAL = [1, 2, 7, 8, 10, 11];
const mixed = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
export const top = g => g.pile[g.pile.length - 1];

/* gift: where the card of a "2" comes from: the hand of the player ('hand') or the pack ('pack') */
export function kNew(n, gift = 'hand') {
  const deck = mixed([...Array(52 * packs(n)).keys()]), hands = Array.from({length: n}, () => deck.splice(0, DEAL));
  const i = deck.findIndex(c => !SPECIAL.includes(kr(c))), open = deck.splice(i, 1);   // the first open card is a plain card
  return {kind: 'khabis', n, gift, hands, deck, pile: open, suit: ks(open[0]), dir: 1, turn: Math.random() * n | 0, pen: 0, phase: 'play', drew: null, bonus: false, tak: Array(n).fill(false), one: Array(n).fill(0), fines: Array(n).fill(0), log: [], win: -1, score: []};
}
const step = (g, k) => { g.turn = (((g.turn + g.dir * k) % g.n) + g.n) % g.n; g.drew = null; g.bonus = false };
/* take cards from the pack. When it is empty, the played cards are mixed again, but not the open card. */
function take(g, s, k) {
  let q = 0;
  for (; q < k; q++) { if (!g.deck.length) { g.deck = mixed(g.pile.slice(0, -1)); g.pile = g.pile.slice(-1) } if (!g.deck.length) break; g.hands[s].push(g.deck.pop()) }
  if (g.hands[s].length !== 1) g.tak[s] = false; return q;
}
const fits = (g, c) => { const t = kr(top(g)); return kr(c) === 11 ? t !== 7 : ks(c) === g.suit || kr(c) === t };
export function kLegal(g, s) {
  if (g.phase !== 'play') return []; const h = g.hands[s];
  return g.pen ? h.filter(c => kr(c) === 7) : g.drew != null ? h.filter(c => c === g.drew && fits(g, c)) : h.filter(c => fits(g, c));
}
/* one move of the player whose turn it is: {c, u} play a card (u: the new suit for a sarbâz), {draw}, {pass}, {to} after a 2.
   The answer is what everybody may see: never which card somebody took. */
export function kMove(g, m) {
  const s = g.turn; let e;
  if (g.phase === 'give') {
    const h = g.hands[s]; let from = 'pack';
    if (g.gift === 'hand' && h.length > 1) { g.hands[m.to].push(...h.splice(Math.random() * h.length | 0, 1)); g.tak[m.to] = false; from = 'hand' } else take(g, m.to, 1);
    e = {s, a: 'give', to: m.to, from}; g.phase = 'play'; step(g, 1);
  } else if (m.draw) {
    const pen = g.pen, q = take(g, s, pen || 1); e = {s, a: 'draw', q, pen: pen > 0};
    if (pen) { g.pen = 0; step(g, 1) } else { const c = g.hands[s].at(-1); if (q && fits(g, c)) g.drew = c; else step(g, 1) }
  } else if (m.pass) { e = {s, a: 'pass'}; step(g, 1) }
  else {
    const c = m.c, r = kr(c); g.hands[s] = g.hands[s].filter(x => x !== c); g.pile.push(c); g.suit = r === 11 ? m.u : ks(c); g.drew = null; g.bonus = false; e = {s, a: 'play', c};
    if (r === 11) e.u = m.u;
    if (!g.hands[s].length) { g.phase = 'over'; g.win = s; e.win = s }
    else if (r === 2) g.phase = 'give';
    else if (r === 7) { g.pen += 2; e.pen = g.pen; step(g, 1) }
    else if (r === 8) g.bonus = true;
    else if (r === 10) { g.dir = -g.dir; step(g, 1) }
    else step(g, r === 1 ? 2 : 1);
  }
  if (g.hands[s].length !== 1) g.tak[s] = false;
  return note(g, e);
}
export function note(g, e) { g.log = [...g.log, e].slice(-8); return e }
/* a penalty: from the admin, or from a player who notices a forgotten "tak kart" */
export function kFine(g, s, q, by) { const k = take(g, s, q); g.fines[s] += k; return note(g, {s, a: 'fine', q: k, by}) }
/* "tak kart": with one card, or in your turn just before you play the second last card */
export const canTak = (g, s) => g.phase !== 'over' && !g.tak[s] && (g.hands[s].length === 1 || g.hands[s].length === 2 && g.turn === s && kLegal(g, s).length > 0);
export function kTak(g, s) { g.tak[s] = true; return note(g, {s, a: 'tak'}) }

/* ---- computer players ---- */
const many = h => { const n = [0, 0, 0, 0]; for (const c of h) if (kr(c) !== 11) n[ks(c)]++; return n };
const poorest = (g, s) => { let b = -1; for (let i = 0; i < g.n; i++) if (i !== s && (b < 0 || g.hands[i].length + Math.random() * .5 < g.hands[b].length)) b = i; return b };
export function kBest(g, s) {
  if (g.phase === 'give') return {to: poorest(g, s)};
  const L = kLegal(g, s); if (!L.length) return g.drew != null ? {pass: 1} : {draw: 1};
  const h = g.hands[s], nx = g.hands[(((s + g.dir) % g.n) + g.n) % g.n].length, n = many(h); let b, bv = -1e9;
  for (const c of L) {
    const r = kr(c), rest = h.filter(x => x !== c); let v = n[ks(c)] * .6 + Math.random() * .4;
    if (r === 11) v = rest.length ? -4 : 9; if (r === 8) v += rest.some(x => ks(x) === ks(c) || kr(x) === 8) ? 3 : rest.length ? -2 : 9;
    if (r === 7 || r === 1) v += nx < 3 ? 4 : 0; if (r === 2) v += 1.5; if (v > bv) { bv = v; b = c }
  }
  if (kr(b) !== 11) return {c: b};
  const q = many(h.filter(x => x !== b)); return {c: b, u: q.indexOf(Math.max(...q))};
}
export const kBot = g => kMove(g, kBest(g, g.turn));
