/* The screens of Spy. cx: {me: () => my number, name: id => the name, host: () => am I the host, hostId: () => number, send: message => ..., top: html for the buttons at the top} */
import {WORDS, GROUPS, findWord} from './words.js';
import {MINS, MAXR, autoSpies, plan} from './spy.js';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), fa = s => `<span lang="fa" dir="rtl">${esc(s)}</span>`, group = g => `${GROUPS[g].en} ${fa(GROUPS[g].fa)}`;
const word = w => (w.fa ? fa(w.fa) : '') + (w.en ? `<strong>${esc(w.en)}</strong>` : ''), man = '<svg viewBox="0 0 120 130" aria-hidden="true"><use href="#spyman"/></svg>';
const hero = (t, p, c = '') => `<div class="yhero ${c}"><h3>${t}</h3><p>${p}</p>${man}</div>`, clock = t => { const s = Math.max(0, Math.ceil(t / 1000)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') };
const ASK = [['When did you last see it?', 'آخرین بار کی دیدیش؟'], ['Do you have one at home?', 'تو خونه داری؟'], ['Is it bigger than a car?', 'از ماشین بزرگ‌تره؟'], ['Do children like it?', 'بچه‌ها دوستش دارن؟'], ['How much money do you need for it?', 'چقدر پول لازم داره؟'], ['Would you like it in summer?', 'تابستون دوستش داری؟']];

/* the settings before the game. people: everybody who may give the word. ids: the people who play. off: this person may not change them */
export function spySet(s, ids, people, name, off) {
  const seg = (k, l, v) => `<div class="seg">${l.map(([x, t, no]) => `<button id="y-${k}-${x}" data-yset="${k}" data-v="${x}" aria-pressed="${String(x) === String(v)}"${off || no ? ' disabled' : ''}>${t}</button>`).join('')}</div>`, hand = s.mode === 'hand', p = plan(s, ids), n = ids.length;
  return `<section><h2>Number of rounds</h2><div class="ystep"><button id="y-less" data-yset="rounds" data-v="${s.rounds - 1}" aria-label="One round less"${off || s.rounds < 2 ? ' disabled' : ''}>−</button><output>${s.rounds}</output><button id="y-more" data-yset="rounds" data-v="${s.rounds + 1}" aria-label="One round more"${off || s.rounds >= MAXR ? ' disabled' : ''}>+</button></div><p class="hint">After the last round, the player with the most points wins the game.${hand && n > 1 ? ` With ${n} rounds, each of you gives a word one time.` : ''}</p></section>
  <section><h2>Who chooses the word?</h2>${seg('mode', [['site', 'The site'], ['hand', 'One of us']], s.mode)}<p class="hint">${hand ? 'The word giver writes the word, sees who the spy is, and does not play in that round. In the next round, the next person gives the word.' : `${WORDS.filter(w => s.groups.includes(w.g)).length} words, each with its Persian meaning. A word does not come two times.`}</p></section>
  ${hand ? `<section><h2>First word giver</h2><div class="ych">${people.map(i => `<button id="y-g${i}" data-yset="giver" data-v="${i}" aria-pressed="${i === s.giver}"${off ? ' disabled' : ''}>${esc(name(i))}</button>`).join('')}</div>${ids.includes(s.giver) ? '' : '<p class="hint">This person is the admin and gives the word in every round.</p>'}</section>` : `<section><h2>Groups of words</h2><div class="ych">${GROUPS.map((_, i) => `<button id="y-w${i}" data-yset="group" data-v="${i}" aria-pressed="${s.groups.includes(i)}"${off ? ' disabled' : ''}>${group(i)}</button>`).join('')}</div></section>`}
  <section><h2>Number of spies</h2>${seg('spies', [[0, 'Auto'], [1, '1'], [2, '2', p.max < 2], [3, '3', p.max < 3]], s.spies)}<p class="hint">Auto: 1 spy for up to 6 players, 2 spies for 7 players or more.${p.n > 2 ? ` Now ${p.spies} ${p.spies > 1 ? 'spies' : 'spy'} for ${p.n} players.` : ''}</p></section>
  <section><h2>Time to talk</h2>${seg('mins', MINS.map(m => [m, m + ' min']), s.mins)}</section>
  <section><h2>Hint for the spy</h2>${seg('hint', [[true, 'On'], [false, 'Off']], s.hint)}<p class="hint">${s.hint ? 'The spy sees the group of the word, for example “Animals”.' : 'The spy knows nothing. This is harder for the spy.'}</p></section>
  <section><h2>A caught spy may guess the word</h2>${seg('guess', [[true, 'On'], [false, 'Off']], s.guess)}<p class="hint">${s.guess ? 'If the guess is right, the spy still wins.' : 'When you catch the spy, you win at once.'}</p></section>`;
}
/* a click in the settings, as a message */
export const spySetClick = e => { const b = e.target.closest('[data-yset]'); if (!b || b.disabled) return null; const v = b.dataset.v; return {[b.dataset.yset]: {true: true, false: false}[v] ?? (b.dataset.yset === 'mode' ? v : +v)} };

export function spyUI(el, cx) {
  let V = null, pick = 0, form = null, key = '', html = '', sure = 0;
  const $ = i => el.querySelector('#' + i), me = () => cx.me(), nm = i => i === me() ? 'You' : esc(cx.name(i)), list = l => { const a = [...l].sort((x, y) => (y === me()) - (x === me())).map(nm); return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] || '' }, are = l => l.length > 1 || l.includes(me()) ? 'are' : 'is';
  const wait = l => l.length ? `<p class="yc">Waiting for <b>${list(l.filter(i => i !== me())) || 'you'}</b>.</p>` : '', giver = () => V.role === 'giver';
  /* the secret card opens only while somebody holds it */
  const secret = () => giver() ? `<div class="yw">${word(V.word)}</div><div class="yk"><h3>Only you see this</h3><p>The ${V.spies.length > 1 ? 'spies are' : 'spy is'} <big>${list(V.spies)}</big></p></div>` : `<button class="ysec" id="ysec" aria-label="Hold to see your secret"><svg aria-hidden="true"><use href="#yback"/></svg><b>Hold your finger here to look</b><span class="f${V.role === 'spy' ? ' s' : ''}">${V.role === 'spy' ? `${man}<strong>You are the spy</strong>${fa('تو جاسوسی')}<small>${V.hint != null ? 'Hint: ' + group(V.hint) : 'You get no hint'}</small>` : word(V.word)}</span></button>`;
  const names = (sel, k) => `<div class="yl">${V.list.map(i => `<button id="y${k}${i}" data-y${k}="${i}" aria-pressed="${sel === i}">${nm(i)}</button>`).join('')}</div>`;
  const table = now => `<table><tr><th>Name</th>${now ? '<th>Voted for</th>' : ''}<th>Points</th></tr>${Object.keys(V.pts).map(Number).sort((a, b) => V.pts[b] - V.pts[a]).map(i => `<tr><td>${nm(i)}${now && V.spies.includes(i) ? '<i>Spy</i>' : now && i === V.giver ? '<i class="g">Word giver</i>' : !now && V.best.includes(i) ? '<i class="w">Winner</i>' : ''}</td>${now ? `<td>${V.votes[i] ? nm(V.votes[i]) : ''}</td>` : ''}<td>${V.pts[i]}${now && V.res.got[i] ? ` (+${V.res.got[i]})` : ''}</td></tr>`).join('')}</table>`;
  const watch = () => hero('A round is running', 'You can play from the next round.');

  const VIEW = {
    write() {
      if (!giver()) return hero(`${nm(V.giver)} ${V.giver === me() ? 'are' : 'is'} writing a word`, 'Please wait a moment.');
      form ||= {en: '', fa: '', g: -1};
      return `<div class="yk"><h3>You are the word giver</h3><p>Write a word that everybody knows. Nobody else sees this screen.</p></div>
      <div class="yf"><label>Word in English<input id="ywe" maxlength="40" autocomplete="off" value="${esc(form.en)}" placeholder="Pharmacy"></label><label>Persian meaning<input id="ywf" lang="fa" dir="rtl" maxlength="40" autocomplete="off" value="${esc(form.fa)}" placeholder="داروخانه"></label><p id="ywn" role="status"></p>
      ${V.set.hint ? `<label>Hint for the spy<select id="ywg"><option value="-1">No hint</option>${GROUPS.map((g, i) => `<option value="${i}"${form.g === i ? ' selected' : ''}>${g.en} (${g.fa})</option>`).join('')}</select></label>` : ''}</div>
      <div class="y2"><button id="yidea">Give me an idea</button><button class="go" id="ygive">Give the word</button></div>`;
    },
    look() {
      if (V.role === 'watch') return watch(); if (giver()) return secret() + wait(V.wait);
      return `<h3 class="yc">Look at your secret card</h3><p class="yc">Nobody else may see your screen.</p>${secret()}${V.saw ? wait(V.wait) : '<button class="go" data-ym="seen">I saw it</button>'}`;
    },
    talk() {
      const top = `<div><div class="yclk" data-yc></div><p class="yc">${V.pz ? '<b>Paused.</b> The clock waits for you.' : V.role === 'watch' ? 'The others talk now.' : `<b>${nm(V.first)}</b> ${V.first === me() ? 'ask' : 'asks'} the first question, to anyone.`}</p></div>`; if (V.role === 'watch') return top + watch();
      return top + secret() + (giver() ? '<button class="go" data-ym="stop">End the talk and vote</button>' : `<section class="yv"><h3>Who is the spy?</h3><p>${V.pick ? `Your guess is <b>${nm(V.pick)}</b>. You can change it.` : `Tap your guess. Only you see it.`}${V.many > 1 ? ` There are ${V.many} spies.` : ''}</p>${names(V.pick, 'p')}</section>
      <div><button class="go" data-ym="want"${V.pz ? ' disabled' : ''}>${V.iWant ? 'Wait, I want to talk more' : 'I am ready to vote'}</button><p class="yc s">The vote starts when ${V.need} people are ready, or when the time ends. Now: ${V.want}.</p></div>`) + `<button data-ym="${V.pz ? 'resume' : 'pause'}">${V.pz ? 'Continue' : 'Pause'}</button>
      <details id="yask"><summary>Ideas for questions</summary><ul>${ASK.map(a => `<li>${a[0]}${fa(a[1])}</li>`).join('')}</ul></details>`;
    },
    vote() {
      const c = V.caught, top = `<h3 class="yc">${c.length ? 'Who is the next spy?' : 'Who is the spy?'}</h3><p class="yc">${c.length ? c.includes(me()) ? 'You are caught, but there is one more spy. The others vote again.' : `You were right: ${list(c)} ${c.length > 1 ? 'are spies' : 'is a spy'}. Now find the next one.` : V.tie ? `${list(V.tie)} have the same number of votes. Vote one more time.` : 'Everybody votes in secret.'}</p>`;
      if (V.role === 'watch') return top + wait(V.wait); if (!V.can) return top + (giver() ? secret() : '') + wait(V.wait); if (V.my) return top + `<p class="yc">You voted for <b>${nm(V.my)}</b>.</p>` + wait(V.wait);
      const k = V.list.includes(pick) ? pick : V.list.includes(V.pick) ? V.pick : 0; return top + names(k, 'v') + `<button class="go" id="yvote" data-id="${k}"${k ? '' : ' disabled'}>${k ? 'Vote for ' + nm(k) : 'Choose a name'}</button>`;
    },
    guess() {
      const c = V.caught, t = `${list(c)} ${are(c)} caught`, clk = V.voice ? '' : '<div class="yclk m" data-yc></div>';
      if (V.judge === me()) return hero(t, 'The spy says one word. Is it right?') + `<div class="yw">${word(V.word)}</div><div class="y2"><button data-ym="judge" data-ok="0">Wrong</button><button class="go" data-ym="judge" data-ok="1">Right</button></div>`;
      if (V.role === 'spy') return V.voice ? hero('You are caught', `One last chance: say the word to ${nm(V.judge)}.`) : `<h3 class="yc">You are caught</h3><p class="yc">One last chance: which word is it?</p>${clk}<div class="yl op">${V.opts.map((o, i) => `<button id="yo${i}" data-yw="${esc(o.en)}" aria-pressed="${pick === o.en}">${fa(o.fa)}<small>${esc(o.en)}</small></button>`).join('')}</div><button class="go" id="ytry"${pick ? '' : ' disabled'}>${pick ? 'My answer: ' + esc(pick) : 'Choose a word'}</button>`;
      return hero(t, V.voice ? `The spy says one word, and ${nm(V.judge)} decides if it is right.` : 'The spy has one last chance to find the word.') + clk;
    },
    end() {
      const r = V.res, s = r.win === 'spy', many = V.spies.length > 1, w = list(V.spies), were = many || V.spies.includes(me()) ? 'were' : 'was';
      const why = {wrong: `Most votes were for ${V.accused === me() ? 'you' : nm(V.accused)}, but that was wrong.`, tie: 'The votes were the same two times.', guess: `The ${many ? 'spies were' : 'spy was'} caught, but found the word.`, caught: `${w} ${were} caught.`, miss: `${w} ${were} caught and did not find the word${V.said ? `. The guess was “${esc(V.said)}”` : ''}.`, left: 'The spy left the game. Nobody gets points for this round.', few: 'There are not enough players. Nobody gets points for this round.'}[r.why], last = V.end;
      return hero(r.win === 'none' ? 'This round stops here' : s ? many ? 'The spies win' : 'The spy wins' : 'The players win', why, s ? '' : 'win') + (V.word ? `<div class="yw">${word(V.word)}</div>` : '') + table(1) + (cx.host() ? (V.few && !last ? '<p class="yc">You need 3 players for the next round.</p>' : '') + `<button class="go" data-ym="next"${V.few && !last ? ' disabled' : ''}>${last ? 'See who wins the game' : `Next round (${V.round + 1} of ${V.set.rounds})`}</button>${last ? '' : '<button data-ym="final">Finish the game now</button>'}` : `<p class="yc">${nm(cx.hostId())} starts the next step.</p>`);
    },
    final() { const b = V.best; return hero(b.length ? `${list(b)} ${b.length > 1 || b.includes(me()) ? 'win' : 'wins'} the game` : 'Nobody has points', b.length ? `${V.pts[b[0]]} ${V.pts[b[0]] === 1 ? 'point' : 'points'} after ${V.round} ${V.round === 1 ? 'round' : 'rounds'}.` : 'Play one more time!', 'win') + table(0) + (cx.host() ? '<button class="go" data-ym="again">New game, same people</button>' : `<p class="yc">${nm(cx.hostId())} can start a new game. Please wait here.</p>`) }
  };
  const left = () => V.pz ? V.left : Math.max(0, V.left - (Date.now() - V.at)), tick = () => { if (!V) return; const t = left(); el.querySelectorAll('[data-yc]').forEach(c => { const s = clock(t); if (c.textContent !== s) c.textContent = s; c.classList.toggle('r', t < 30000) }) };
  function draw(v) {
    if (v) V = v; if (!V) return; const k = [V.phase, V.round, me(), V.caught?.length, V.tie?.join()].join('/'), typing = V.phase === 'write' && giver() && k === key && !draw.all; draw.all = false; if (k !== key) { if (key) scrollTo(0, 0); key = k; pick = 0; sure = 0; if (V.phase !== 'write') form = null }
    if (typing) return;   // a message from the others must not take the keyboard away
    const h = `<div class="ytop"><h2>Spy ${fa('جاسوس')}</h2><em>${V.phase === 'final' ? 'The end' : `Round ${V.round} of ${V.set.rounds}`}</em>${cx.top || ''}</div>` + VIEW[V.phase]() + (cx.host() && !['end', 'final'].includes(V.phase) ? `<button class="ysk" id="yskip">${sure ? 'Yes, stop it and take a new word' : 'Problem? Start this round again'}</button>` : '');
    if (h !== html || !el.firstChild) { const f = el.contains(document.activeElement) && document.activeElement.id, up = $('ysec')?.classList.contains('up'), open = $('yask')?.open; el.innerHTML = html = h; if (up) $('ysec')?.classList.add('up'); if (open && $('yask')) $('yask').open = true; if (f) $(f)?.focus({preventScroll: true}) }
    tick();
  }
  const all = () => { draw.all = true; draw() };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, go = m => cx.send(m);
    if (d.yp) return go({t: 'pick', id: +d.yp}); if (d.yv) { pick = +d.yv; return draw() } if (d.yw) { pick = d.yw; return draw() }
    if (b.id === 'yvote') return go({t: 'vote', id: +d.id}); if (b.id === 'ytry') return go({t: 'guess', en: pick}); if (b.id === 'yskip') { if (!sure) { sure = 1; return draw() } sure = 0; return go({t: 'skip', n: V.round}) }
    if (b.id === 'yidea') { form = {...WORDS[Math.random() * WORDS.length | 0]}; return all() }
    if (b.id === 'ygive') { if (!form.en.trim() && !form.fa.trim()) { $('ywn').textContent = 'Please write a word first.'; return $('ywe').focus() } return go({t: 'word', en: form.en, fa: form.fa, g: form.g}) }
    if (d.ym) go(d.ym === 'judge' ? {t: 'judge', ok: d.ok === '1'} : {t: d.ym});
  });
  /* the word giver writes: a word from our list brings its other language and its group */
  el.addEventListener('input', e => {
    const i = e.target.id; if (i === 'ywg') { form.g = +e.target.value; return } if (i !== 'ywe' && i !== 'ywf') return; const k = i === 'ywe' ? 'en' : 'fa', o = k === 'en' ? 'fa' : 'en', box = $(o === 'fa' ? 'ywf' : 'ywe'), g = v => { form.g = v; if ($('ywg')) $('ywg').value = v }; form[k] = e.target.value; const w = findWord(form[k]);
    if (w && (!form[o].trim() || form.auto === o)) { box.value = form[o] = w[o]; form.auto = o; g(w.g); $('ywn').textContent = 'I know this word, so I filled in the rest.' }
    else if (!w && form.auto === o) { box.value = form[o] = ''; form.auto = null; g(-1); $('ywn').textContent = '' } else $('ywn').textContent = form[k].trim() && !form[o].trim() ? `This word is not in my list. Please write the ${o === 'fa' ? 'Persian meaning' : 'English word'} too, if you can.` : '';
  });
  const hold = on => $('ysec')?.classList.toggle('up', on);
  el.addEventListener('pointerdown', e => { if (e.target.closest('#ysec')) hold(true) }); for (const n of ['pointerup', 'pointercancel', 'blur', 'keyup']) addEventListener(n, () => hold(false)); document.addEventListener('visibilitychange', () => hold(false));
  el.addEventListener('keydown', e => { if (e.target.id === 'ysec' && [' ', 'Enter'].includes(e.key)) { e.preventDefault(); hold(true) } }); el.addEventListener('contextmenu', e => { if (e.target.closest('#ysec')) e.preventDefault() });
  setInterval(tick, 250);
  return {draw, reset() { V = null; key = html = ''; pick = 0; form = null; el.innerHTML = '' }};
}
