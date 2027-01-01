/* The page: draws what the server sends, and sends back what the player does. */
import {rk, su, C2, D10, SN, RN, NL, FL, ORD, takes, isSur, surCut, deals, hLegal, hShow} from '/engine.js';
import {Core, animMs, BOTS, STICKERS, STICKER_WAIT} from '/core.js';
import {kr, ks, packs} from '/khabis.js';
import {spyUI, spySet, spySetClick} from '/spyui.js';

const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/* drawing */
const PIP={1:[[35,50,2.4]],2:[[35,26],[35,74]],3:[[35,26],[35,50],[35,74]],4:[[25,26],[45,26],[25,74],[45,74]],5:[[25,26],[45,26],[35,50],[25,74],[45,74]],6:[[25,26],[45,26],[25,50],[45,50],[25,74],[45,74]],7:[[25,26],[45,26],[35,38],[25,50],[45,50],[25,74],[45,74]],8:[[25,26],[45,26],[35,38],[25,50],[45,50],[35,62],[25,74],[45,74]],9:[[25,22],[45,22],[25,41],[45,41],[35,50],[25,59],[45,59],[25,78],[45,78]],10:[[25,22],[45,22],[35,31.500],[25,41],[45,41],[25,59],[45,59],[35,68.500],[25,78],[45,78]]};
const ARCH=['#5a67b5','#f0a7a0','#f6cf70','#8fcfc0'];
function face(c){const r=rk(c),s=su(c),col=s===1||s===2?'#b3202f':'#24130f';
 const ix=`<text x="10" y="18" font-size="${r===10?16:19}" font-weight="800" text-anchor="middle" font-family="Vazirmatn,Arial,sans-serif">${RN[r]}</text><use href="#s${s}" x="5" y="21" width="10" height="10"/>`;
 const mid=r>10?`<path d="M18 86V42Q18 26 35 15 52 26 52 42V86z" fill="${ARCH[s]}" stroke="${col}" stroke-width="1.500"/><use href="#f${r}" x="17" y="15" width="36" height="71"/>`
  :PIP[r].map(([x,y,k=1.15])=>{const w=12*k;return`<use href="#s${s}" x="${x-w/2}" y="${y-w/2}" width="${w}" height="${w}"${y>51?` transform="rotate(180 ${x} ${y})"`:''}/>`}).join('');
 return`<svg viewBox="0 0 70 100" aria-hidden="true"><rect x=".5" y=".5" width="69" height="99" rx="7" fill="#fffaf0" stroke="#bfa77c"/><g fill="${col}">${mid}${ix}<g transform="rotate(180 35 50)">${ix}</g></g></svg>`}
const card=(c,cls='',st='')=>`<span class="card ${cls}" style="${st}" ${cls==='plain'?'':`role="img" aria-label="${cn(c)}"`}>${face(c)}</span>`;
const backs=n=>Array(n).fill('<span class="card"><svg viewBox="0 0 70 100" aria-hidden="true"><use href="#back"/></svg></span>').join('');
function rug(box){let el=box.querySelector('svg.rug');if(!el){el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.setAttribute('class','rug');el.setAttribute('aria-hidden','true');box.prepend(el)}
 const w=box.clientWidth,h=box.clientHeight;if(w<90||h<90)return;const b=w<500?18:Math.max(20,Math.min(38,Math.min(w,h)*.075)),fr=5;let o='';
 for(let y=3;y<h;y+=5)o+=`<path d="M0 ${y}H${w}" stroke="#fbf0d9" stroke-width="1.600"/>`;
 const R=(i,f)=>`<rect x="${fr+i}" y="${i}" width="${w-2*fr-2*i}" height="${h-2*i}" fill="${f}"/>`;
 o+=R(0,'#7c1524')+R(3,'#fbf0d9')+R(5,'#1d2553')+R(b-4,'#ffc83d')+R(b-2,'#2fa39b')+R(b+3,'#9c1f2e');
 const m=b*.5,sz=b*.62,run=(len,f)=>{const n=Math.max(4,2*Math.round(len/(sz*1.25)/2));for(let i=0;i<=n;i++)o+=f(i*len/n,i%2?'lf':'ros')},u=(x,y,id,a)=>`<use href="#${id}" x="${-sz/2}" y="${-sz/2}" width="${sz}" height="${sz}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a})"/>`;
 run(w-2*fr-2*m,(d,id)=>u(fr+m+d,m,id,0)+u(w-fr-m-d,h-m,id,180));run(h-2*m,(d,id)=>d<1||d>h-2*m-1?'':u(fr+m,m+d,id,-90)+u(w-fr-m,h-m-d,id,90));
 const x0=fr+b+3,y0=b+3,iw=w-2*x0,ih=h-2*y0,cx=w/2,cy=h/2;
 for(let i=0,k=0;i*34<iw-20;i++)for(let j=0;j*34<ih-20;j++,k++){const x=x0+18+i*34+(j%2)*17,y=y0+18+j*34;if(x<w-x0-8)o+=`<path d="M${x} ${y-5}l5 5-5 5-5-5z" fill="${k%3?'#b53644':'#7c1524'}"/>`}
 const lobe=(rx,ry,n,f)=>{let p='';for(let i=0;i<=n;i++){const a=i*2*Math.PI/n,X=cx+rx*Math.cos(a),Y=cy+ry*Math.sin(a),q=2.3*Math.max(rx,ry)*Math.sin(Math.PI/n)/1.8;p+=i?`A${q} ${q} 0 0 1 ${X} ${Y}`:`M${X} ${Y}`}return`<path d="${p}z" fill="${f}"/>`};
 const rx=iw*.27,ry=ih*.3;o+=`<path d="M${cx-iw*.4} ${cy}L${cx} ${cy-ih*.07} ${cx+iw*.4} ${cy} ${cx} ${cy+ih*.07}z" fill="#1d2553"/>`+lobe(rx,ry,16,'#1d2553')+lobe(rx*.88,ry*.88,16,'#7c1524')+lobe(rx*.62,ry*.62,12,'#8d1a29');
 const q=Math.min(iw,ih)*.26;[[x0,y0,1,1],[w-x0,y0,-1,1],[x0,h-y0,1,-1],[w-x0,h-y0,-1,-1]].forEach(([x,y,a,c])=>{o+=`<g transform="translate(${x} ${y}) scale(${a*q/10} ${c*q/10})"><path d="M0 0H10Q9 3 6.500 3 6.500 6.500 3 6.500 3 9 0 10z" fill="#1d2553"/><path d="M0 0H7Q6 2 4.500 2 4.500 4.500 2 4.500 2 6 0 7z" fill="#2fa39b"/><circle cx="1.700" cy="1.700" r=".9" fill="#ffc83d"/></g>`});
 el.setAttribute('viewBox',`0 0 ${w} ${h}`);el.innerHTML=o}
const rugRO=new ResizeObserver(es=>es.forEach(e=>rug(e.target)));rugRO.observe($('felt'));
/* the games on the first page. A new game needs a line here, and its rules in engine.js and core.js. c: the cards in its picture */
const GAMES = {
  pasur: {n: ['Pasur', 'پاسور'], d: '2 or 4 players', c: [35, 49]},
  hokm: {n: ['Hokm', 'حکم'], d: '4 players, two teams', c: [13, 12]},
  khabis: {n: ['7 Khabis', 'هفت خبیث'], d: '2 to 16 players, one table', c: [19, 10]},
  spy: {n: ['Spy', 'جاسوس'], d: '3 to 16 friends, each with a phone', net: 1}   // net: only with friends, not alone
};
const SITE = ['Javad Games', 'بازی‌های جواد'];
const pic = g => g.c ? g.c.map(c => card(c, 'plain')).join('') : '<svg class="sp" viewBox="0 0 120 130" aria-hidden="true"><use href="#spyman"/></svg>';
const gameList = (now) => Object.entries(GAMES).filter(([, g]) => !g.net || location.host && !V?.solo).map(([k, g]) => `<button type="button" data-g="${k}"${now ? ` aria-pressed="${k === now}"` : ''}><span class="cs">${pic(g)}</span><span><b><u>${g.n[0]}</u><i lang="fa">${g.n[1]}</i></b><small>${g.d}</small></span></button>`).join('');
const rugs=()=>document.querySelectorAll('.rugbox').forEach(b=>rugRO.observe(b));


/* what this phone remembers */
let PF = {name: '', names: 'latn', key: '', games: [], stk: true, last: null}; // stk: show stickers. last: the last game, to go back to it
try { PF = {...PF, ...JSON.parse(localStorage.getItem('pasur') || '{}')} } catch {}
if (!/^[\w-]{20,60}$/.test(PF.key)) PF.key = [...crypto.getRandomValues(new Uint8Array(20))].map(x => x.toString(16).padStart(2, '0')).join('');
const keep = () => { try { localStorage.setItem('pasur', JSON.stringify(PF)) } catch {} };
keep();

/* state: V is what the screen shows now */
let V = null, scr = '', local = null, ltm, atm, tt, said = -1, ui = {};
const fresh = () => ({sel: null, show: null, flash: null, past: 0, ask: 0, pick: null, sent: 0, leave: 0, hold: 0, sit: 0});
ui = fresh();
const CODE = /^[A-HJKMNP-Z]{5}[1-9]$/, urlCode = () => { const c = location.pathname.slice(1).toUpperCase(); return CODE.test(c) ? c : '' };

/* names */
const ez = w => w === 'Bibi' ? '-ye ' : /\d/.test(w) ? ' ' : '-e ';
const sn = s => PF.names === 'en' ? SN[s] : NL[s][PF.names === 'fa' ? 1 : 0];
const rn = r => PF.names === 'en' ? FL[r][2] : FL[r][PF.names === 'fa' ? 1 : 0];
const cn = c => { const r = rk(c), f = FL[r] ? rn(r) : String(r); return PF.names === 'en' ? f + ' of ' + sn(su(c)) : PF.names === 'fa' ? `\u2068${f} ${sn(su(c))}\u2069` : f + ez(f) + sn(su(c)).toLowerCase() };
const sv = s => `<svg class="${s === 1 || s === 2 ? 'r' : ''}" aria-hidden="true"><use href="#s${s}"/></svg>`;
const mini = c => `${RN[rk(c)]}${sv(su(c))}`;
const P = id => V?.ppl.find(p => p.id === id), nm = id => id < 0 ? 'Computer ' + -id : P(id)?.name || 'A player';
const team = a => [...a].sort((x, y) => (y === V.you) - (x === V.you)).map(nm).join(' + ');
const side = (seats, t) => seats.filter((_, i) => i % 2 === t), duel = m => m.seats.length === 2; // one team, or one player when 2 people play
const pips = (n, of) => `<i class="pp" aria-hidden="true">${Array.from({length: of}, (_, i) => `<u${i < n ? ' class="on"' : ''}></u>`).join('')}</i>`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const host = () => V.host === V.you, ref = () => P(V.you)?.role === 'ref'; // ref: an admin who does not play

/* ---------- connection ---------- */
const net = {
  ws: null, code: '', name: '', tries: 0, pong: 0, tm: 0, stop: true,
  open(code, name) { this.code = code; this.name = name; this.stop = false; this.tries = 0; this.go() },
  go() {
    clearTimeout(this.tm); if (this.stop) return; const old = this.ws; this.ws = null; if (old) { old.onclose = old.onmessage = null; try { old.close() } catch {} }
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws/${this.code}`);
    this.born = this.pong = Date.now();
    ws.onopen = () => { this.pong = Date.now(); ws.send(JSON.stringify({t: 'hello', key: PF.key, name: this.name, k: 1})); ws.send('p') };
    ws.onmessage = e => { if (ws !== this.ws) return; this.pong = Date.now(); if (e.data === 'q') return; this.tries = 0; $('net').hidden = true; const m = JSON.parse(e.data); m.err ? this.fail(m.err) : m.stk ? showStk(m.stk) : m.note ? toast('The game is closed for now. New games cannot start.') : take(m) };
    ws.onclose = () => { if (ws === this.ws) this.again() };
  },
  again() { this.ws = null; if (this.stop) return; if (V) $('net').hidden = false; else if (this.tries > 1) $('hmsg').textContent = 'No connection. Trying again…'; clearTimeout(this.tm); this.tm = setTimeout(() => this.go(), Math.min(5000, 400 * 2 ** this.tries++)) },
  fail(e) {
    this.stop = true; const ws = this.ws; this.ws = null; try { ws?.close() } catch {}
    if (e !== 'other') PF.games = PF.games.filter(g => g !== this.code); keep();
    home({nogame: `There is no game with the code ${this.code}. Please check it, or ask your friend for a new one.`, full: 'This game is full. It can have 16 players.', kicked: 'The host removed you from the game.', ended: 'The admin ended this game. Thank you for playing.', other: 'You opened this game in another window. Press Join to play here.', name: 'Please write your name.'}[e] || 'Something went wrong. Please try again.', e === 'other' || e === 'name', e === 'nogame' ? 'join' : '', this.code);
  },
  send(m) { if (this.ws?.readyState === 1) { this.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); return true } return false },
  close() { this.stop = true; clearTimeout(this.tm); const w = this.ws; this.ws = null; if (w) { w.onclose = null; try { w.close() } catch {} } $('net').hidden = true }
};
setInterval(() => { if (net.stop || !net.ws) return; const now = Date.now(); if (now - net.pong > 15000) { if (now - net.born > 8000) net.again(); return } net.send('p') }, 5000);
const wake = () => { if (document.hidden) return; lock(); if (net.stop) return; if (net.ws?.readyState === 1) { const t = Date.now(); net.send('p'); net.send({t: 'sync'}); setTimeout(() => { if (!net.stop && net.ws && net.pong < t) net.go() }, 2500) } else net.go() };
document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('pageshow', e => e.persisted && wake());
/* keep the phone screen on while playing */
let wl = null; async function lock() { try { if ((scr === 'game' || scr === 'spy' || $('qdlg').open) && !document.hidden && (!wl || wl.released)) wl = await navigator.wakeLock?.request('screen') } catch {} }

const send = m => local ? (local.msg(V.you, m, Date.now()), lpush()) : net.send(m) || toast('No connection. Please wait a moment.');
/* Play alone: the same rules, inside this phone */
function solo(name, kind) { net.close(); local = Core.make('', true, kind); local.join(PF.key, name, Date.now()); local.mix(); V = null; ui = fresh(); Q.length = 0; lpush() }
function lpush() { take(JSON.parse(JSON.stringify(local.view(local.S.ppl[0].id, Date.now())))); ltick() }
function ltick() { clearTimeout(ltm); if (!local) return; const at = local.nextAt(); if (at) ltm = setTimeout(() => { if (local?.tick(Date.now())) lpush(); else ltick() }, Math.max(5, at - Date.now())) }

/* ---------- new information: show each move, one after the other ---------- */
const Q = []; let busy = null;
const full = g => { if (g.piles) g.piles = g.piles.map(n => Array(n).fill(0)); if (g.hands) g.hands = g.hands.map(h => Array.isArray(h) ? h : Array(h).fill(-1)); return g };
const same = (a, b) => a && b && a.scr === b.scr && a.rounds?.length === b.rounds?.length && a.my?.n === b.my?.n;
function take(v) {
  if (!local && PF.last?.c === v.code && Date.now() - PF.last.t > 60000) { PF.last.t = Date.now(); keep() }
  v.at = Date.now(); v.rounds?.forEach(r => r.ms.forEach(m => full(m.g))); if (v.my) full(v.my.g);
  if (!v.on && !document.hidden) net.send({t: 'sync'});
  if (said < 0) said = Math.max(0, ...v.say.map(x => x.n));
  const l = Q[Q.length - 1]; if (same(l, v)) Q[Q.length - 1] = v; else if (!l && same(busy, v)) { v.keep = 1; busy = v } else Q.push(v);
  ui.sent = 0; if (!busy) pump();
}
function pump() {
  clearTimeout(atm); busy = null; const v = Q.shift(); if (!v) return;
  const o = V, e = v.my?.ev; news(v, e && o?.my && v.my.n === o.my.n + 1);
  if (v.my?.g.kind === 'khabis') { const a = o?.my?.g.hands.find(h => h[0] >= 0), b = v.my.g.hands.find(h => h[0] >= 0) || [], add = a ? b.filter(c => !a.includes(c)) : []; ui.nw = add.length ? add : (ui.nw || []).filter(c => b.includes(c)) }
  if (o?.my && e && v.scr !== 'lobby' && o.rounds.length === v.rounds.length && o.my.k === v.my.k && v.my.n === o.my.n + 1 && e.n === v.my.n && !document.hidden && Q.length < 3) {
    busy = v; ui.sel = null;
    if (e.k === 'kh') { V = v; ui.show = {...e, d: animMs(e) * (v.pace === 'turbo' ? .45 : 1)} }
    else if (e.k === 'hokm') { V = v; ui.flash = e.suit } else { V = {...v, scr: 'game', my: {...o.my, dl: 0, ask: null}}; ui.show = {...e, d: animMs(e) * (v.pace === 'turbo' ? .45 : 1)} }
    render(); atm = setTimeout(() => { V = busy; ui.show = ui.flash = null; render(); pump() }, animMs(e) * (v.pace === 'turbo' ? .45 : 1)); return;
  }
  if (!same(o, v)) ui.sel = null;
  V = v; ui.show = ui.flash = null; render(); if (Q.length) pump();
}
function news(v, step) {
  const old = V; V = v;
  for (const x of v.say) if (x.n > said) { said = x.n; const n = nm(x.id), you = x.id === v.you;
    const t = {lost: you ? '' : `${n} lost connection`, back: you ? 'You are back in the game' : `${n} is back`, bot: you ? '' : `The computer plays for ${n}`, left: you ? '' : `${n} left. The computer plays for ${n}`, host: you ? 'You are the host now' : `${n} is the host now`, sit: you ? 'You are in the game now' : `${n} joined the game and plays for a computer player`, out: you ? '' : `${n} left the game`, go: v.solo ? '' : `${you ? 'You' : n} continued the game`, redeal: `${you ? 'You' : 'The hâkem'} had no ${rn(1).toLowerCase()} or face cards. Dealing again…`}[x.k]; if (t) toast(t) }
  const e = v.my?.ev; if (step && e?.late && v.my.mine && v.rounds.at(-1).ms[v.my.k].seats[e.s] === v.you) toast(e.k === 'hokm' ? 'Time is up. The computer chose the hokm for you.' : 'Time is up. The computer played for you.');
  if (step && e?.k === 'kh') newsK(e);
  V = old;
}
function toast(t) { clearTimeout(tt); $('toast').textContent = t; $('toast').hidden = false; tt = setTimeout(() => $('toast').hidden = true, 2800) }

/* ---------- which page ---------- */
const DL = ['idlg', 'adlg', 'tdlg', 'sdlg', 'mdlg', 'rules', 'rdlg', 'hdlg', 'gdlg', 'odlg', 'cdlg', 'qdlg', 'vdlg', 'pdlg', 'wdlg', 'scdlg', 'ldlg'];
function view(s) { for (const i of ['hello', 'lobby', 'game', 'res', 'spy']) $(i).hidden = i !== (s === 'wait' || s === 'dash' ? 'res' : s); if (scr !== s) { scrollTo(0, 0); for (const d of DL) if (d !== 'rules' && $(d).open) $(d).close() } scr = s; if (s === 'game' || s === 'spy') lock(); rugs() }
function render() {
  if (V.scr === 'lobby') { ui.past = 0; return lobby() }
  if (V.scr === 'spy') { view('spy'); V.sp.at = V.at; return spyPage.draw(V.sp) }
  if (V.my.g.kind === 'khabis') return V.my.g.phase === 'over' && !ui.show ? resultsK() : ref() ? dash() : drawK();
  const rd = V.rounds.length, over = V.my.g.phase === 'over' && !ui.show;
  if (V.my.mine ? over && ui.past === rd : over) return V.scr === 'game' ? wait() : results();
  draw();
}

/* ---------- first page: choose a game, or join with a code ---------- */
/* step: '' is the list of games, 'join' asks for the code, and the name of a game shows "Open a new game" and "Play alone".
   A person who comes with a link or a QR code sees only the name, because the code is in the link. */
let step = '';
const stepNow = () => { const s = history.state?.step; return s === 'join' || Object.hasOwn(GAMES, s ?? '') ? s : '' };
const goStep = s => { PF.name = $('hn').value.replace(/\s+/g, ' ').trim() || PF.name; keep(); s ? history.pushState({step: s}, '', '/') : history.replaceState(null, '', '/'); home('', true, s); scrollTo(0, 0); $('hh').focus({preventScroll: true}) };
function home(msg, stay, to = '', code) {
  net.close(); local = null; clearTimeout(ltm); clearTimeout(atm); busy = null; Q.length = 0; V = null; ui = fresh(); said = -1;
  if (!stay && location.pathname !== '/') history.replaceState(null, '', '/');
  const c = urlCode(), join = !!c || to === 'join', g = !join && GAMES[to], t = g ? g.n : SITE; step = join ? 'join' : g ? to : ''; view('hello');
  $('hc').innerHTML = g ? pic(g) : '<svg viewBox="0 0 150 100" aria-hidden="true"><use href="#dice"/></svg>'; $('hh').innerHTML = `${t[0]}<span lang="fa" dir="rtl">${t[1]}</span>`; $('hn').value = PF.name;
  $('hg').hidden = !!step; $('hf').hidden = !step; $('hgl').innerHTML = gameList(); $('h3').hidden = !g; $('hj').hidden = !join; $('go3').hidden = !!g?.net; $('hcode').hidden = !!c; $('jc').value = c || code || '';
  $('jgo').textContent = c ? `Join game ${c}` : 'Join the game'; $('jback').textContent = c ? 'Go to the first page' : 'Back'; wait3(false);
  $('hmsg').textContent = msg || (c ? 'Your friend invited you to a game.' : ''); shut(shutNow); state(); instShow();
  const l = PF.last, bk = !step && l && PF.name && PF.games.includes(l.c) && Date.now() - l.t < 3 * 3600000; $('goback').hidden = !bk; if (bk) $('goback').textContent = `Go back to game ${l.c}`;
}
/* the admin can close the game for a while. "Play alone" always works. */
let shutNow = false;
function shut(v) { shutNow = v; $('shut').hidden = !v; $('go2').disabled = v }
async function state() { if (!location.host) return; try { $('adm').hidden = !localStorage.getItem('pasur-admin') } catch {} try { const r = await fetch('/api/state'); if (r.ok && scr === 'hello') shut((await r.json()).closed) } catch {} }
const wait3 = on => { for (const i of ['go1', 'go2', 'go3', 'jgo']) $(i).disabled = on || i === 'go2' && shutNow };
const myName = () => { const v = $('hn').value.replace(/\s+/g, ' ').trim(); if (!v) { $('hn').focus(); $('hmsg').textContent = 'Please write your name first.'; return '' } PF.name = v; keep(); return v };
/* people also type small letters and spaces, or paste the whole link */
const readCode = t => { t = t.toUpperCase(); return t.match(/(?:^|[^A-Z0-9])([A-HJKMNP-Z]{5}[1-9])(?![A-Z0-9])/)?.[1] || t.replace(/[^A-Z0-9]/g, '') };
function enter(code, name) { if (!PF.games.includes(code)) PF.games = [code, ...PF.games].slice(0, 20); PF.last = {c: code, t: Date.now()}; keep(); if (urlCode() !== code) history.pushState(null, '', '/' + code); local = null; V = null; said = -1; ui = fresh(); Q.length = 0; wait3(true); $('hmsg').textContent = 'Connecting…'; net.open(code, name) }
$('hgl').onclick = e => { const b = e.target.closest('[data-g]'); if (b) goStep(b.dataset.g) };
$('go1').onclick = () => { goStep('join'); $(PF.name ? 'jc' : 'hn').focus() };
$('go2').onclick = async () => {
  const v = myName(); if (!v) return; wait3(true); $('hmsg').textContent = 'Opening a new game…';
  try { const r = await fetch('/api/new?game=' + step, {method: 'POST'}); if (r.status === 423) { wait3(false); $('hmsg').textContent = ''; return shut(true) } if (!r.ok) throw 0; enter((await r.json()).code, v) } catch { wait3(false); $('hmsg').textContent = 'No connection. Please try again.' }
};
/* the app on the phone always opens the first page, so a player who closed it needs a way back to the game */
/* scan the QR code of a game with the camera. The pictures are read on this phone and never leave it.
   The camera starts only after a press on the button, and stops when the window closes. */
let cam = null, camN = 0;
const camOff = () => { camN++; cam?.getTracks().forEach(t => t.stop()); cam = null; $('scv').srcObject = null };
const scanCode = t => { t = t.trim(); if (CODE.test(t)) return t; try { const u = new URL(t); if (u.host !== location.host) return ''; const c = u.pathname.slice(1).toUpperCase(); return CODE.test(c) ? c : 'site' } catch { return '' } };   // only codes of this site
async function scan() {
  camOff(); const n = camN, D = $('scdlg'), v = $('scv'), say = t => { if ($('scm').textContent !== t) $('scm').textContent = t }, gone = () => n !== camN;
  const fail = e => { if (gone()) return; camOff(); D.classList.add('off'); say(e?.name === 'NotAllowedError' ? 'This page may not use the camera. You can allow it in the settings of your browser, or type the code.' : e?.name === 'NotFoundError' ? 'I cannot find a camera on this device. Please type the code.' : 'The camera did not start. Type the code, or scan with the camera app of your phone.') };
  D.classList.remove('off'); say('Please allow the camera.'); D.showModal(); const lib = import('/lib/qr-read.js').catch(() => null);
  try {
    const s = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 1280}}}); if (gone()) return s.getTracks().forEach(t => t.stop());
    cam = s; v.srcObject = s; v.play().catch(() => {}); say('Starting the camera…'); const read = (await lib)?.decodeQR; if (gone()) return; if (!read) return fail();
    const K = document.createElement('canvas'), x = K.getContext('2d', {willReadFrequently: true}), t0 = Date.now(); let k = 0, hint = 0;
    while (!gone()) {
      const w = v.videoWidth, h = v.videoHeight, q = Math.min(w, h);
      if (!q || v.readyState < 2) { if (Date.now() - t0 > 8000) return fail() }   // some phones say yes and then show nothing
      else {
        if (Date.now() > hint) say('Hold the phone in front of the QR code.');
        const z = Math.min(q, k++ % 2 ? 800 : 480); K.width = K.height = z; x.drawImage(v, (w - q) / 2, (h - q) / 2, q, q, 0, 0, z, z); let t = ''; try { t = read(x.getImageData(0, 0, z, z)) } catch {}   // no code in this picture
        const c = t && scanCode(t); if (c && c !== 'site') return scanned(c);
        if (t) { hint = Date.now() + 3000; say(c ? 'This code opens the first page. Ask your friend for the QR code of the room.' : 'This is not a QR code of a game here. Please try another one.') }
      }
      await new Promise(r => setTimeout(r, 120));
    }
  } catch (e) { fail(e) }
}
function scanned(c) { $('scdlg').close(); navigator.vibrate?.(60); $('jc').value = c; if ($('hn').value.trim()) return enter(c, myName()); $('hmsg').textContent = `The code is ${c}. Now write your name.`; $('hn').focus() }
$('scan').hidden = !navigator.mediaDevices?.getUserMedia; $('scan').onclick = scan; $('scx').onclick = () => { $('scdlg').close(); $('jc').focus() };
$('scdlg').addEventListener('close', camOff); document.addEventListener('visibilitychange', () => { if (document.hidden && $('scdlg').open) $('scdlg').close() });
$('goback').onclick = () => enter(PF.last.c, PF.name);
$('go3').onclick = () => { const v = myName(); if (v) solo(v, step) };
$('jback').onclick = $('gback').onclick = () => goStep('');
$('jc').oninput = () => { const v = $('jc').value, c = readCode(v); if (v.length > 7 && CODE.test(c)) $('jc').value = c; $('hmsg').textContent = '' };
$('hf').onsubmit = e => {
  e.preventDefault(); if ($('hj').hidden) return document.activeElement?.blur(); if ($('jgo').disabled) return;
  const v = myName(); if (!v) return; const c = urlCode() || readCode($('jc').value);
  if (!CODE.test(c)) { $('hmsg').textContent = !c ? 'Please write the game code.' : /[ILO0]/.test(c) ? 'A code never has the letters I, L or O, or the number 0. Please check it.' : 'A code has 5 letters and then 1 number, like KTRMB7.'; $('jc').focus(); return }
  enter(c, v);
};
addEventListener('popstate', () => { if (scr === 'hello' && net.stop && !urlCode()) home('', true, stepNow()); else location.reload() });

/* ---------- Spy: the screens are in spyui.js ---------- */
const spyPage = spyUI($('spy'), {me: () => V.you, name: nm, host, hostId: () => V.host, send, top: '<button data-menu="1">Menu</button>'});
$('spy').addEventListener('click', e => { if (e.target.dataset.menu) { mlab(); md.showModal() } });
$('secy').onclick = e => { const m = spySetClick(e); if (m) send({t: 'set', spy: m}) };

/* ---------- lobby ---------- */
const LEN = {pasur: [[0, 'One hand'], [62, 'First to 62']], hokm: [[1, 'One hand'], [3, 'First to 3'], [7, 'First to 7']]};
const seg = (el, f) => $(el).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', f(b.dataset.v)));
const link = () => `${location.origin}/${V.code}`;
function lobby() {
  const fid = document.activeElement?.id; view('lobby'); const lock = !host(), hn = nm(V.host), len = V.len[V.kind], kh = V.kind === 'khabis', sy = V.kind === 'spy', n = V.ppl.filter(p => p.role !== 'ref').length, k = V.rooms.length, two = V.rooms[0]?.length === 2, bots = V.rooms.flat().length - n;
  $('secs').hidden = $('secp').hidden = V.solo; $('secm').hidden = V.solo || kh || sy; $('secl').hidden = kh || sy; $('secy').hidden = !sy; document.querySelectorAll('.crd').forEach(x => x.hidden = sy); if (sy) { const h = spySet(V.ys, V.rooms.flat(), V.ppl.map(p => p.id), nm, lock); if ($('secy')._h !== h) $('secy').innerHTML = $('secy')._h = h } $('seck1').hidden = $('seck2').hidden = !kh; $('seck0').hidden = !kh || V.solo; if (!kh && $('ldlg').open) $('ldlg').close(); $('bk').textContent = V.solo ? 'Back' : 'Leave';
  $('demo').textContent = (kh || sy) && (V.solo || !lock) ? V.solo ? `You play against ${bots} computer ${bots === 1 ? 'player' : 'players'}.` : `You are the host${ref() ? ' and the admin. You do not play' : ''}. Invite your friends and start the game.` : V.solo ? two ? 'You play alone against one computer player.' : 'You play with one computer partner against two computer players.' : lock ? `Welcome. ${ref() ? 'You are the admin and you do not play. ' : ''}${hn} is the host and starts the game.` : `You are the host. Invite your friends, choose ${two ? 'who plays against whom' : 'the teams'} and start the game.`;
  $('lk').textContent = link().replace(/^https?:\/\//, ''); $('cod').textContent = V.code; $('shr').hidden = !navigator.share;
  $('pcount').textContent = n + (n === 1 ? ' player' : ' players');
  $('plist').innerHTML = V.ppl.map(p => `<li class="${p.id === V.you ? 'me' : ''}${p.on ? '' : ' off'}"><span${p.id === V.you ? ' style="padding:0 12px"' : ''}>${esc(p.name)}</span>${V.host === p.id ? '<i class="hm" style="font-style:normal">Host</i>' : ''}${p.role ? `<i class="hm ad" style="font-style:normal">${p.role === 'ref' ? 'Not playing' : 'Admin'}</i>` : ''}${p.id !== V.you && !lock ? `<button data-rm="${p.id}" aria-label="Remove ${esc(p.name)}">×</button>` : p.id === V.you ? '' : '<span style="width:12px"></span>'}</li>`).join('');
  $('hl').innerHTML = lock ? `<b>${esc(hn)}</b> is the host. Only the host can change the game.` : '<b>You</b> are the host.'; $('hb').hidden = lock || n < 2;
  $('len').innerHTML = (LEN[V.kind] || []).map(([v, t]) => `<button id="len${v}" data-v="${v}" aria-pressed="${v === len}">${t}</button>`).join('');
  $('lenh').textContent = len < 2 ? (len ? 'Quick. The first team with 7 tricks wins.' : 'Quick. The best score after one hand wins.') : len === 3 ? 'A shorter game. A normal hand gives 1 point.' : 'The full game. It takes several hands.';
  if (kh) {
    const q = packs(n + bots), need = V.solo || n < 2 ? 1 : 0; $('bots').innerHTML = BOTS.map(v => `<button id="bt${v}" data-v="${v}" aria-pressed="${v === Math.max(V.bots, need)}">${v}</button>`).join('');
    $('botsh').textContent = `${n + bots} players at the table, 7 cards each, with ${q === 1 ? 'one pack' : q === 2 ? 'two packs' : 'three packs'} of cards (${52 * q}).`; $('gifth').textContent = V.gift === 'hand' ? 'You choose a player. That player gets a random card from your hand.' : 'You choose a player. That player gets a card from the pack.';
    ordN(); $('admh').hidden = lock || V.solo; seg('gift', v => v === V.gift); $('rooms').innerHTML = '';
  } else $('admh').hidden = true;
  $('secc').hidden = V.kind !== 'pasur'; $('cut').innerHTML = [0, 40, 45, 50, 55].map(v => `<button id="cut${v}" data-v="${v}" aria-pressed="${v === V.cut}">${v || 'No limit'}</button>`).join('');
  $('cuth').textContent = (!len ? 'This is only for "First to 62". In one hand, everyone starts from 0.' : V.cut ? `A ${two ? 'player' : 'team'} with ${V.cut} points or more gets no points for a Sur. They still play and take cards.` : 'A Sur always counts, also with a high score.') + ' The last set never has a Sur.';
  $('tl').innerHTML = [15, 20, 30, 45, 60].map(t => `<button id="tl${t}" data-v="${t}" aria-pressed="${t === V.turn}">${t === 60 ? '1 min' : t + ' s'}</button>`).join('');
  $('pace').innerHTML = Object.entries(PACES).filter(([v]) => v !== 'turbo' || V.solo).map(([v, t]) => `<button id="pc${v}" data-v="${v}" aria-pressed="${v === V.pace}">${t}</button>`).join('');
  { const g = GAMES[V.kind]; $('lh').innerHTML = `<u>${g.n[0]}</u> <span lang="fa">${g.n[1]}</span>`; $('chg').hidden = lock; if ($('cdlg').open) lock ? $('cdlg').close() : $('cdb').innerHTML = gameList(V.kind) } qrN();
  seg('names', v => v === PF.names); seg('mode', v => v === V.mode); seg('cv', v => +v === +V.cover); seg('rdl', v => +v === +V.redeal); seg('npl', v => (v === '2') === V.two); $('secn').hidden = V.kind !== 'pasur'; $('secmh').textContent = two ? 'Who plays against whom' : 'Teams';
  $('nplh').textContent = two ? 'One against one, no teams. Each player gets 4 cards, six times (6 sets).' : 'Two teams of two. Each player gets 4 cards, three times (3 sets).'; $('secr').hidden = V.kind !== 'hokm';
  $('rdlh').textContent = V.redeal ? 'If the first 5 cards of the hâkem are all 10 or lower, the hâkem can ask for new cards. At most 2 times in a hand.' : 'The hâkem always chooses the hokm from the first 5 cards.';
  $('cvh').textContent = V.cover ? 'If the time ends, the computer plays one card for that player.' : 'If the time ends, the game waits for that player.';
  if (ui.pick && !V.rooms[ui.pick[0]]) ui.pick = null;
  $('modeh').textContent = lock ? `${hn} chooses ${two ? 'who plays against whom' : 'the teams'}.` : V.mode === 'rand' ? `Tap "Mix randomly" again for new ${two ? 'pairs' : 'teams'}.` : ui.pick ? `Now tap the person to swap with ${nm(V.rooms[ui.pick[0]][ui.pick[1]])}.` : 'Tap two names to swap their seats.' + (two ? '' : ' Partners sit opposite each other.');
  if (!kh) $('rooms').innerHTML = V.rooms.map((r, i) => `<div class="room"><div class="rugbox"><h3>Room ${i + 1}</h3>${r.map((p, j) => `<button class="seat${p < 0 ? ' bot' : p === V.you ? ' me' : ''}" id="st${i}-${j}" data-s="${i},${j}" style="grid-area:${(two ? 'bt' : 'brtl')[j]}" aria-pressed="${!!ui.pick && ui.pick[0] === i && ui.pick[1] === j}"><span class="pill ${j % 2 ? 'b' : 'a'}">${esc(nm(p))}</span></button>`).join('')}</div><p>${esc(team(side(r, 0)))} <b>against</b> ${esc(team(side(r, 1)))}</p></div>`).join('');
  $('plan').textContent = (bots ? `The computer fills ${bots} empty ${bots === 1 ? 'seat' : 'seats'}. ` : '') + (two ? k === 1 ? 'One room, one winner.' : k === 2 ? 'The two winners meet in the final.' : `${k} rooms. The winners meet until one is left.` : k === 1 ? 'One room, one winning team.' : k === 2 ? 'The two winning teams meet in the final.' : `${k} rooms. Winning teams meet until one is left.`);
  document.querySelectorAll('#bots button,#gift button,#npl button,#cut button,#len button,#tl button,#pace button,#cv button,#rdl button,#mode button,#rooms button').forEach(b => b.disabled = lock); if (kh && (V.solo || n < 2)) $('bt0').disabled = true; if (!len) $('cut').querySelectorAll('button').forEach(b => b.disabled = true);
  const few = sy && n - (V.ys.mode === 'hand' && V.rooms.flat().includes(V.ys.giver)) < 3; $('start').disabled = lock || !n || few; $('start').textContent = few ? V.ys.mode === 'hand' ? 'You need 3 players and a word giver' : 'You need 3 players or more' : !n ? 'Waiting for players' : lock ? `Waiting for ${hn} to start` : 'Start playing'; rugs(); if (fid) $(fid)?.focus({preventScroll: true});
}
/* 7 Khabis: the order of the players, the same as the seats in the real room. ui.ord: the names tapped until now, or null */
const canOrd = () => V.kind === 'khabis' && !V.solo && V.scr === 'lobby' && (host() || !!P(V.you)?.role), UP = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg>`;
function ordN() {
  const l = V.rooms[0] || [], can = canOrd() && l.length > 2; $('ordl').innerHTML = l.map((x, i) => `<li class="${x === V.you ? 'me' : x < 0 ? 'bot' : ''}"><b>${i + 1}</b><span>${esc(nm(x))}</span></li>`).join(''); $('ordb').hidden = !can;
  $('ordh').textContent = l.length < 3 ? 'With two players there is no order.' : `After number ${l.length} comes number 1 again. ` + (can ? V.line ? 'You can change the order.' : 'Now it is random. If you sit together, make it the same as your seats.' : V.line ? `${nm(V.host)} or an admin chose this order.` : 'The host or an admin can change the order.');
  if ($('ldlg').open) can ? ordD() : $('ldlg').close();
}
function ordD() {
  const l = V.rooms[0], t = ui.ord &&= ui.ord.filter(x => l.includes(x)), fid = document.activeElement?.id;
  $('ldp').textContent = t ? `Tap the names one after the other, in the order you sit. Now: number ${t.length + 1}.` : (ui.saved ? 'The order is saved. ' : '') + 'The turn goes from number 1 to number 2, and so on. After the last player comes number 1 again.';
  $('ldb').innerHTML = t ? l.filter(x => x > 0).map(x => `<button class="or" id="ot${x}" data-o="${x}" aria-pressed="${t.includes(x)}"><b>${t.includes(x) ? t.indexOf(x) + 1 : ''}</b><span>${esc(nm(x))}</span></button>`).join('')
    : l.map((x, i) => `<div class="or${x < 0 ? ' bot' : ''}"><b>${i + 1}</b><span>${esc(nm(x))}</span>${[-1, 1].map(d => `<button id="ov${d < 0 ? 'u' : 'd'}${x}" data-x="${x}" data-d="${d}" aria-label="Move ${esc(nm(x))} ${d < 0 ? 'up' : 'down'}">${UP(d)}</button>`).join('')}</div>`).join('');
  $('ldg').textContent = t ? 'Cancel' : 'Tap the names in order'; $('ldg').hidden = l.filter(x => x > 0).length < 2; $('ldr').hidden = $('ldx').hidden = !!t; if (fid && /^o[tv]/.test(fid)) $(fid)?.focus({preventScroll: true});
}
const putOrd = l => { if (send({t: 'order', s: l}) !== undefined) { V.rooms = [l]; V.line = true } ui.ord = null; ordN() };
$('ordb').onclick = () => { ui.ord = null; ui.saved = 0; ordD(); $('ldlg').showModal(); $('ldlg').scrollTop = 0 }; $('ldx').onclick = () => $('ldlg').close(); $('ldlg').addEventListener('close', () => ui.ord = null);
$('ldg').onclick = () => { ui.saved = 0; ui.ord = ui.ord ? null : []; ordD(); $('ldlg').scrollTop = 0 }; $('ldr').onclick = () => { ui.saved = 0; send({t: 'order', s: null}) };
$('ldb').onclick = e => {
  const b = e.target.closest('button'), l = V.rooms[0], t = ui.ord; if (!b) return;
  if (t) { const x = +b.dataset.o, men = l.filter(y => y > 0); ui.ord = t.includes(x) ? t.filter(y => y !== x) : [...t, x]; if (ui.ord.length < men.length - 1) return ordD(); ui.saved = 1; return putOrd([...ui.ord, ...men.filter(y => !ui.ord.includes(y)), ...l.filter(y => y < 0)]) } // the last name is clear
  const i = l.indexOf(+b.dataset.x), n = l.length, j = (i + +b.dataset.d + n) % n, r = l.filter((_, k) => k !== i); r.splice(j, 0, l[i]); ui.saved = 0; putOrd(r);
};
const pickV = (el, f) => $(el).onclick = e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled) f(b.dataset.v) };
pickV('npl', v => { ui.pick = null; send({t: 'set', two: v === '2'}) }); pickV('bots', v => send({t: 'set', bots: +v})); pickV('gift', v => send({t: 'set', gift: v})); pickV('len', v => send({t: 'set', len: +v})); pickV('cut', v => send({t: 'set', cut: +v})); pickV('tl', v => send({t: 'set', turn: +v})); pickV('pace', v => send({t: 'pace', v})); pickV('cv', v => send({t: 'set', cover: v === '1'})); pickV('rdl', v => send({t: 'set', redeal: v === '1'}));
pickV('mode', v => { ui.pick = null; send({t: 'set', mode: v}) }); pickV('names', v => { PF.names = v; keep(); lobby() });
$('rooms').onclick = e => { const b = e.target.closest('[data-s]'); if (!b || b.disabled) return; const s = b.dataset.s.split(',').map(Number), p = ui.pick; if (p) { ui.pick = null; if (p[0] === s[0] && p[1] === s[1]) lobby(); else send({t: 'swap', s: [p, s]}) } else { ui.pick = s; if (V.mode !== 'hand') send({t: 'set', mode: 'hand'}); else lobby() } };
$('plist').onclick = e => { const id = +e.target.dataset?.rm; if (id) send({t: 'kick', id}) };
$('start').onclick = () => send({t: 'start'});
const bye = () => { if (local) return home(); net.send({t: 'leave'}); PF.games = PF.games.filter(g => g !== net.code); keep(); home() };
$('bk').onclick = bye;
$('chg').onclick = () => { $('cdb').innerHTML = gameList(V.kind); $('cdlg').showModal(); $('cdlg').scrollTop = 0 }; $('cdx').onclick = () => $('cdlg').close();
$('cdb').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; $('cdlg').close(); if (b.dataset.g !== V.kind) { ui.pick = null; send({t: 'set', kind: b.dataset.g}) } };
/* QR code of the game link. It is drawn on the phone, no other website is used. */
const qrN = () => { if (V && !V.solo) $('qn').textContent = V.ppl.length === 1 ? 'Only you are here now' : `${V.ppl.length} people are here now` };
async function qrPic(text, label) {
  let make; try { make = (await import('/lib/qrcode.js')).default } catch { toast('The QR code did not open. Check your internet and try again.'); return '' }
  const q = make(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;   // 4 empty squares around it, so a camera can find it
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="${label}"><path d="${d}" fill="#000"/></svg>`;
}
async function qr() {
  const c = V?.code, h = c && await qrPic(link(), `QR code for game ${c}`); if (!h || V?.code !== c) return;
  $('qr').innerHTML = h; $('qc').textContent = c; qrN(); if (!$('qdlg').open) $('qdlg').showModal(); $('qdlg').scrollTop = 0; lock();
}
/* first page: share the whole site */
$('site').onclick = async () => { const h = await qrPic(location.origin, 'QR code for the first page'); if (!h || scr !== 'hello') return; $('wr').innerHTML = h; $('wa').textContent = location.host; $('wshr').hidden = !navigator.share; if (!$('wdlg').open) $('wdlg').showModal(); $('wdlg').scrollTop = 0 };
$('wshr').onclick = async () => { try { await navigator.share({title: SITE[0], text: 'Persian games to play with friends', url: location.origin}) } catch {} };
$('wcpy').onclick = () => copy(location.origin, 'wa'); $('wx').onclick = () => $('wdlg').close();
$('qrb').onclick = qr; $('qrm').onclick = () => { $('mdlg').close(); qr() }; $('qx').onclick = () => $('qdlg').close();
$('shr').onclick = async () => { try { await navigator.share({title: SITE[0], text: `Play ${GAMES[V.kind].n[0]} with us. Game code: ${V.code}`, url: link()}) } catch {} };
async function copy(text, id) { try { await navigator.clipboard.writeText(text); toast('The link is copied') } catch { const r = document.createRange(); r.selectNodeContents($(id)); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Hold the link to copy it') } }
$('cpy').onclick = () => copy(link(), 'lk');
function hostDlg() { $('gdb').innerHTML = V.ppl.filter(p => p.id !== V.you).map(p => `<button data-h="${p.id}">Make ${esc(p.name)} the host</button>`).join('') || '<p>There is no other player.</p>'; $('gdlg').showModal(); $('gdlg').scrollTop = 0 }
$('hb').onclick = hostDlg; $('hb2').onclick = () => { $('mdlg').close(); hostDlg() }; $('gdx').onclick = () => $('gdlg').close();
$('gdb').onclick = e => { const v = +e.target.dataset.h; if (v) { send({t: 'host', id: v}); $('gdlg').close() } };

/* ---------- other rooms ---------- */
const PT = g => g.kind === 'hokm' && g.target < 2, live = g => g.kind === 'hokm' ? g.tricks : g.piles.map(p => p.length), nums = g => PT(g) ? g.tricks : g.phase === 'over' || g.target ? g.score : live(g);
const won = m => { const w = m.g.score[0] > m.g.score[1] ? 0 : 1; return {t: side(m.seats, w), w} };
const cur = () => ({seats: V.rounds.at(-1).ms[V.my.k].seats, slow: V.rounds.at(-1).ms[V.my.k].slow, g: V.my.g}), lastR = () => V.rounds.length - 1;
const stage = r => { const n = r.ms.length * 2 + (r.bye ? 1 : 0); return n === 2 ? 'Final' : n < 5 ? 'Semi-final' : 'Quarter-final' };
const rname = (i, k) => { const r = V.rounds[i]; return i === 0 ? 'Room ' + (k + 1) : stage(r) + (r.ms.length > 1 ? ' ' + (k + 1) : '') };
const stat = g => { const k = g.kind === 'hokm', u = k ? 'Tricks' : 'Cards taken'; if (g.phase === 'over') return PT(g) ? 'Final number of tricks.' : 'Final points.'; const t = g.phase === 'hokm' ? 'The hâkem is choosing the hokm.' : k && g.trump != null ? `The hokm is ${sn(g.trump)}.` : ''; const z = !k && g.phase === 'play' ? `Set ${g.deal} of ${deals(g)}. ` : ''; return z + (g.target > 1 ? `Hand ${g.no}. ${u} now: ${live(g).join(' : ')}. ${t}` : `${u} so far. ${t}`) };
/* ---------- pause, and waiting for people ---------- */
const names = l => { const a = l.map(x => x === V.you ? 'you' : esc(nm(x))); return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] || '' };
/* what a room waits for. The host can end it for every room. */
const hang = (m, i) => m.pz ? `<div class="hn"><span>Paused by ${names([m.pz])}</span>${host() || m.seats.includes(V.you) ? `<button data-cont="${i}">Continue</button>` : ''}</div>` : m.slow?.length ? `<div class="hn"><span>Waiting for ${names(m.slow)}</span>${host() ? `<button data-go="${i}">Start now</button>` : ''}</div>` : '';
const hangs = e => { const b = e.target.closest?.('[data-cont],[data-go]'); if (!b) return false; send(b.dataset.go != null ? {t: 'go', r: +b.dataset.go} : {t: 'resume', r: +b.dataset.cont}); return true };
const pzPanel = () => { const z = V.my.pz, can = V.my.mine || host() || !!P(V.you)?.role; return `<div class="pzp"><h2>Pause</h2><p>${z.by === V.you ? 'You' : esc(nm(z.by))} stopped the game. The clock stops too, so nobody loses time.</p><div class="t" data-pzt></div>${can ? `<button class="go" data-cont="${V.my.k}">Continue</button>` : '<p>You are watching. Please wait.</p>'}</div>` };
const canPause = () => !V.my.pz && !['hand', 'over'].includes(V.my.g.phase);
function drawPz(me) { const z = V.my.pz, E = $('pz'); E.hidden = !z; $('pzb').hidden = me < 0; $('pzb').disabled = !canPause(); if (z) { put(E, pzPanel()); pzTime() } else E._h = null }
const pzTime = () => { const z = V?.my?.pz; if (!z) return; const s = Math.max(0, Math.floor((z.ago + Date.now() - V.at) / 1000)); document.querySelectorAll('[data-pzt]').forEach(x => x.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`) };
const board = () => V.rounds.at(-1).ms.map((m, i) => { const o = m.g.phase === 'over', w = o ? won(m).w : -1; return `<div class="mt"><h3>${rname(lastR(), i)}${V.my.mine && V.my.k === i ? ' (you)' : ''}<small>${o ? 'Finished' : 'Playing'}</small></h3>${[0, 1].map(t => `<div class="${o && t !== w ? 'lost' : ''}"><span class="pill ${t ? 'b' : 'a'}">${esc(team(side(m.seats, t)))}</span><b>${nums(m.g)[t]}</b></div>`).join('')}<p>${stat(m.g)}</p>${hang(m, i)}</div>` }).join('');
function line() {
  const ms = V.rounds.at(-1).ms, q = ms.map((m, i) => [m, i]).filter(x => x[1] !== V.my.k); $('others').hidden = !q.length && V.my.mine; $('rdt').textContent = q.length ? 'All rooms, live' : 'The score, live';
  $('others').innerHTML = !q.length ? '<b style="margin:auto">See the full score</b>' : `<span>${q.map(([o, i]) => `${rname(lastR(), i)}: ` + (o.g.phase === 'over' ? esc(team(won(o).t)) + ' won' : nums(o.g).join(' : '))).join(' &nbsp; ')}</span><b>All rooms</b>`; if ($('rdlg').open) $('rb').innerHTML = board();
}
/* a person who comes late can take the seat of a computer player */
const free = () => V.scr !== 'game' || ref() || V.rounds.some(r => r.ms.some(m => m.seats.includes(V.you))) ? [] : V.rounds.at(-1).ms.flatMap((m, r) => m.g.phase === 'over' ? [] : m.seats.flatMap((b, s) => b < 0 ? [{r, s, b, m}] : []));
function seats() {
  const l = free(), D = $('sdlg'); if (!l.length) { if (D.open) D.close(); return }
  $('sdb').innerHTML = l.map(({r, s, b, m}) => `<button data-r="${r}" data-s="${s}" data-b="${b}">Take the seat of ${esc(nm(b))}<small>${m.g.kind === 'khabis' ? `It has ${m.g.counts[s]} ${m.g.counts[s] === 1 ? 'card' : 'cards'}.</small></button>` : `${rname(lastR(), r)}. ${duel(m) ? '' : `Your partner: ${esc(nm(m.seats[(s + 2) % 4]))}. `}Against: ${esc(team(side(m.seats, 1 - s % 2)))}. ${m.g.kind === 'hokm' ? 'Tricks' : 'Cards'} now: ${live(m.g)[s % 2]}\u00a0:\u00a0${live(m.g)[1 - s % 2]}${m.g.target > 1 ? `. Points: ${m.g.score[s % 2]}\u00a0:\u00a0${m.g.score[1 - s % 2]}` : ''}</small></button>`}`).join('');
  if (!ui.sit && !document.querySelector('dialog[open]')) { ui.sit = 1; D.showModal(); D.scrollTop = 0 }
}
function wait() {
  view('wait'); const mine = V.my.mine, w = mine && won(cur()).t.includes(V.you);
  $('res').innerHTML = `<h1>${w ? 'You won your room' : mine ? duel(cur()) ? 'You are out' : 'Your team is out' : 'The game is running'}</h1><p>${w ? 'Now we wait for the other rooms. The next match starts when every room is finished.' : 'The other rooms are still playing. You can follow them here.'}</p><div class="bd">${board()}</div>${free().length ? '<div class="row"><button class="go" data-sit="1">Play now: take a seat</button></div>' : ''}`; seats();
}

/* ---------- the table ---------- */
const DIR = [[0, 200], [280, 0], [0, -200], [-280, 0]], HK = g => g.kind === 'hokm';
const onlyBots = () => V.rounds.at(-1).ms.every(m => m.seats.every(x => x < 0 || P(x)?.bot !== false));
function draw() {
  if (V.my.g.kind === 'khabis') return drawK();
  view('game'); $('game').classList.remove('kh'); $('fineb').hidden = true; for (const i of KH) $(i)._h = null; const m = cur(), g = m.g, k = HK(g), me = V.my.mine ? m.seats.indexOf(V.you) : -1, v = me < 0 ? 0 : me, R = lastR(), sh = ui.show, fid = document.activeElement?.id, two = duel(m), ps = s => two ? s === v ? 0 : 2 : (s - v + 4) % 4, on = g.phase === 'play' || g.phase === 'hokm';
  $('gname').innerHTML = rname(R, V.my.k) + (g.target > 1 ? `<small>Hand ${g.no}</small>` : '');
  const T = [team(side(m.seats, 0)), team(side(m.seats, 1))], f = v % 2, l = 1 - f, cls = ['a', 'b'], pt = PT(g) ? g.tricks : g.score;
  const us = t => me < 0 || two && t !== f ? esc(T[t]) : two ? 'You' : t === f ? 'Us' : 'Them', hn = t => me < 0 ? esc(T[t]) : `<i>${esc(T[t])}</i><em>${us(t)}</em>`; $('score').innerHTML = `<span class="pill ${cls[f]}">${hn(f)}</span><b>${pt[f]}</b><span>:</span><b>${pt[l]}</b><span class="pill ${cls[l]}">${hn(l)}</span>`;
  line(); $('stkb').hidden = me < 0 || !PF.stk; $('lastb').disabled = !(k ? g.lastT : g.log?.length);
  const tag = s => { const p = P(m.seats[s]); return (k && g.hakem === s ? '<small>Hâkem</small>' : '') + (p?.bot ? '<small class="no">Computer plays</small>' : p && !p.on ? '<small class="no">No internet</small>' : '') };
  for (let p = 1; p < 4; p++) { $('p' + p).hidden = two && p !== 2; if (two && p !== 2) continue; const s = two ? 1 - v : (v + p) % 4, n = Math.max(0, g.hands[s].length - (sh?.s === s ? 1 : 0)), el = $('p' + p); el.className = 'pl' + (on && ui.flash == null && (sh ? sh.s : g.turn) === s ? ' turn' : ''); el.innerHTML = `<span class="pill ${cls[s % 2]}">${esc(nm(m.seats[s]))}</span><span class="fan${k ? ' hk' : ''}" style="--n:${n}" aria-label="${n} cards">${backs(n)}${k && n ? `<b>${n}</b>` : ''}</span>${tag(s)}` }
  const pv = ui.sel && ui.sel.opts[ui.sel.k]?.t || [], tb = $('tab'), to = sh ? DIR[ps(sh.win >= 0 ? sh.win : sh.s)] : 0, fr = sh ? DIR[ps(sh.s)] : 0, dv = sh ? `--fx:${fr[0]}px;--fy:${fr[1]}px;--x:${to[0]}px;--y:${to[1]}px;--wait:${sh.d - 330 | 0}ms` : '';
  const key = sh ? 'e' + sh.n : ui.flash != null ? 'f' : ''; // do not restart an animation that is running
  if (!key || tb.dataset.k !== key) {
    tb.dataset.k = key;
    if (k) {
      tb.className = 'trick'; const tr = [...g.trick, ...(sh ? [{s: sh.s, c: sh.c, nw: 1}] : [])], e = sh && sh.win >= 0;
      tb.innerHTML = tr.map(x => `<div class="tp q${ps(x.s)}" style="${e && x.s === sh.win ? 'z-index:2' : ''}">${card(x.c, (x.nw ? 'pk' : '') + (e ? ' gone' : ''), dv + (e && x.s === sh.win ? ';box-shadow:0 0 0 4px var(--sun);border-radius:8px' : ';box-shadow:none'))}</div>`).join('') + (ui.flash != null ? `<div id="sur"><span>${sv(ui.flash)} ${NL[ui.flash][1]}</span><small>The hokm is ${sn(ui.flash)}</small></div>` : '');
    } else {
      tb.className = g.table.length > 8 ? 'many' : '';
      tb.innerHTML = g.table.map(c => { const z = sh ? sh.t.includes(c) : pv.includes(c); return card(c, z ? (sh ? 'tk gone' : 'tk') : '', z && sh ? dv : '') }).join('') + (sh ? card(sh.c, 'pk' + (sh.t.length ? ' gone' : ''), dv) : '') + (sh?.sur ? `<div id="sur"><span lang="fa" dir="rtl">سور!</span><small>${sh.cancel ? `Sur! It cancels one Sur of the other ${two ? 'player' : 'team'}` : 'Sur! 5 points'}</small></div>` : '') + (!g.table.length && !sh && on ? '<p>The table is empty</p>' : '');
    }
  }
  const my = on && g.turn === me && !sh && ui.flash == null && !ui.sent && !V.my.pz;
  $('mine').innerHTML = k ? `${g.trump != null ? `<span class="trump">Hokm ${sv(g.trump)} ${sn(g.trump)}</span>` : ''}${g.hakem === v ? `<small>${me < 0 ? esc(nm(m.seats[v])) + ' is hâkem' : 'You are hâkem'}</small>` : ''}${g.trump != null ? `<div class="ln" aria-label="Tricks">${[f, l].map(t => `<span class="tly ${cls[t]}"><span>${us(t)}</span><b>${g.tricks[t]}</b>${pips(g.tricks[t], 7)}</span>`).join('')}</div>` : ''}` : (on ? `<div class="ln set"><b>Set ${g.deal} of ${deals(g)}</b>${pips(g.deal, deals(g))}<span>${g.deal < deals(g) ? `${deals(g) - g.deal} left` : 'Last set: no Sur'}</span></div>` : '') + [f, l].map(t => `<span>${us(t)}: ${g.piles[t].length} cards, ${surCut(g, t) ? 'Sur closed' : g.surs[t] + ' Sur'}</span>`).join('');
  const H = $('hand'), hd = me < 0 ? [] : (k ? hShow(g.hands[me], g.trump) : g.hands[me]).filter(c => !(sh && sh.s === me && sh.c === c)), legal = k && my && g.phase === 'play' ? hLegal(g, me) : null, rows = k && hd.length > 6 ? [hd.slice(0, Math.ceil(hd.length / 2)), hd.slice(Math.ceil(hd.length / 2))] : [hd];
  H.className = k ? 'big' : ''; H.hidden = me < 0;
  H.innerHTML = rows.map(q => `<div class="rw">${q.map(c => { const no = legal && !legal.includes(c); return `<button id="h${c}" data-c="${c}" aria-label="${cn(c)}" class="${!k && my && takes(g.table, c).length ? 'can' : no ? 'no' : ''}" aria-pressed="${ui.sel?.c === c}" ${my && g.phase === 'play' && !no ? '' : 'disabled'}>${card(c, 'plain')}</button>` }).join('')}</div>`).join('');
  const noSur = x => x.t.length && x.t.length === g.table.length && rk(x.c) !== 11 && !isSur(g, x.s ?? me, x.c, x.t), why = x => g.deal >= deals(g) ? 'last set' : `${g.cut ?? 50} points or more`;
  let a; const who = s => esc(nm(m.seats[s])), u = sh && sh.s === me, tp = P(m.seats[g.turn]);
  if (ui.flash != null) a = `${g.hakem === me ? 'You chose' : who(g.hakem) + ' chose'} ${sn(ui.flash)}`;
  else if (sh && sh.win >= 0) a = `${sh.win === me ? 'You win' : who(sh.win) + ' wins'} the trick with ${cn([...g.trick, {s: sh.s, c: sh.c}].find(x => x.s === sh.win).c)}`;
  else if (sh) a = `${u ? 'You play' : who(sh.s) + ' played'} ${cn(sh.c)}${sh.t.length ? ` and ${u ? 'take' : 'took'} ${sh.t.length} ${sh.t.length === 1 ? 'card' : 'cards'}` : ''}${noSur(sh) ? `. No Sur: ${why(sh)}` : ''}`;
  else if (g.phase === 'hokm' && my) a = '<span style="flex-basis:100%">You are the hâkem. Choose the hokm.</span>' + ORD.map(s => `<button class="su" id="su${s}" data-su="${s}">${sv(s)} ${sn(s)}</button>`).join('') + (V.my.canRedeal ? '<button id="redeal">Request redeal <span lang="fa">پخش مجدد</span></button>' : '');
  else if (on && !my && g.turn !== me && tp && !tp.on && !tp.bot) a = `Waiting for ${esc(tp.name)} to come back`;
  else if (g.phase === 'hokm' && g.turn !== me) a = `${who(g.hakem)} is the hâkem and is choosing the hokm`;
  else if (my && ui.sel && k) a = `<button data-k="0" id="op0">Play ${cn(ui.sel.c)}</button>`;
  else if (my && ui.sel) a = ui.sel.opts.map((o, i) => `<button data-k="${i}" id="op${i}">${!o.t.length ? 'Put it on the table' : isSur(g, me, o.c, o.t) ? 'Take all for a Sur' : noSur(o) ? `Take all (no Sur: ${why(o)})` : o.t.length > 4 ? `Take ${o.t.length} cards` : 'Take ' + o.t.map(mini).join(' + ')}</button>`).join('');
  else if (my) a = k ? (g.trick.length ? (legal.some(c => su(c) === su(g.trick[0].c)) ? `Your turn. You must play ${sn(su(g.trick[0].c))}.` : `Your turn. You have no ${sn(su(g.trick[0].c))}, so play any card.`) : 'Your turn. You start. Play any card.') : 'Your turn. A yellow dot means the card can take something.';
  else a = on && g.turn !== me ? `${who(g.turn)} is thinking` : '';
  if (me < 0 && on) a += host() && onlyBots() ? ' <button id="skip">Skip to the result</button>' : `<span style="flex-basis:100%;font-size:14px">${V.rounds.some(r => r.ms.some(q => q.seats.includes(V.you))) ? 'You are watching.' : ref() ? 'You are the admin. You do not play.' : free().length ? 'You are watching. A computer player has a seat, so you can play now.' : 'You are watching. You can play in the next game.'}</span>` + (free().length ? '<button data-sit="1">Play now: take a seat</button>' : '');
  $('act').innerHTML = a; $('act').className = $('redeal') ? 'tall' : '';
  const E = $('end'); E.hidden = on || !!sh || me < 0 && g.phase === 'over';
  if (!E.hidden) {
    const z = g.res, w = won(m), ro = (n, x) => `<tr><td>${n}</td><td>${x(f)}</td><td>${x(l)}</td></tr>`, over = g.phase === 'over';
    E.innerHTML = `<h2>${over ? (w.w === f ? two ? 'You win!' : 'Your team wins!' : two ? 'You lost this one' : 'Your team lost this one') : !k && g.score[0] === g.score[1] && !g.target ? 'A tie! One more hand' : k ? (me < 0 ? esc(T[z.t]) + ' win this hand' : z.t === f ? 'You win this hand' : 'You lose this hand') : 'End of hand ' + g.no}</h2>${k && z.kot ? `<p>${z.p === 3 ? 'Kot against the hâkem! 3 points.' : 'Kot! 7 to 0 gives 2 points.'}</p>` : ''}<table><tr><th></th>${[f, l].map(t => `<th><span class="pill ${cls[t]}">${me < 0 || two ? '' : `<b>${us(t)}</b><br>`}${esc(T[t])}</span></th>`).join('')}</tr>${k ? ro('Tricks', i => z.tricks[i]) + ro('Points this hand', i => i === z.t ? z.p : 0) + (g.target > 1 ? ro(`Total (first to ${g.target})`, i => g.score[i]) : '') : ro(cap(sn(3)) + ' (7 or more: 7 points)', i => z.cl[i]) + ro(cap(rn(1)), i => z.ac[i]) + ro(cap(rn(11)), i => z.ja[i]) + ro(cap(cn(C2)) + ' (2 points)', i => z.c2[i] ? 'Yes' : '') + ro(cap(cn(D10)) + ' (3 points)', i => z.d10[i] ? 'Yes' : '') + ro('Surs (5 points each)', i => z.surs[i]) + ro('Points this hand', i => z.pts[i]) + (g.no > 1 ? ro('Total', i => g.score[i]) : '')}</table>${over ? '<button class="go" id="cont">See the results</button>' : me < 0 ? '' : `<button class="go" id="cont" ${V.my.okd ? 'disabled' : ''}>${V.my.okd ? 'You are ready' : 'Next hand'}</button>`}${over || V.solo ? '' : `${m.slow?.length ? `<p class="nw" role="status">Waiting for ${names(m.slow)}</p>` : '<p class="nw" id="nx"></p>'}${host() && m.slow?.some(x => x !== V.you) ? `<button class="hs2" data-go="${V.my.k}">Start now, do not wait</button>` : ''}`}`;
  }
  drawPz(me); clock(); seats();
  popup(me, sh);
  if (fid && /^(h\d|op|cont|su\d|redeal)/.test(fid)) $(fid)?.focus({preventScroll: true});
}
function popup(me, sh) {
  const q = V.my.ask, O = $('odlg'); // the popup about a player without internet
  if (q && me >= 0 && q.id !== V.you && ui.ask !== q.n && !P(q.id)?.bot) { const n = nm(q.id); for (const d of DL) if (d !== 'odlg' && $(d).open) $(d).close(); $('odt').textContent = `${n} lost connection`; $('odp').textContent = `It is ${n}'s turn. Do you want the computer to play for ${n}? ${n} can come back and take the seat again.`; $('oy').textContent = 'Yes, let the computer play'; $('on').textContent = `No, wait for ${n}`; O.dataset.n = q.n; O.dataset.id = q.id; if (!O.open) O.showModal() }
  else if (!q && !sh && O.open) O.close();
}
let nag = 0;
function clock() {
  const c = $('clk'); if (scr === 'res' && V?.resIn) { const x = $('rin'); if (x) x.textContent = Math.max(0, Math.ceil((V.at + V.resIn - Date.now()) / 1000)) }
  if (V?.my?.pz) { pzTime(); c.className = ''; return }
  if (scr !== 'game' || !V?.my) return; const now = Date.now(), y = V.my;
  if (y.next && $('nx')) $('nx').textContent = `The next hand starts in ${Math.max(0, Math.ceil((V.at + y.next - now) / 1000))} seconds.`;
  if (!y.dl && V.at + y.dl !== V.at || ui.show && y.g.kind !== 'khabis' || ui.flash != null || !y.dl) { c.className = ''; return }
  const r = (V.at + y.dl - now) / 1000, m = y.mine && cur().seats[y.g.turn] === V.you; c.className = 'on' + (r <= 5 && m ? ' hot' : '');
  c.querySelector('i').style.width = Math.max(0, Math.min(100, 100 * r / V.turn)) + '%'; c.querySelector('b').textContent = r > 0 ? Math.min(V.turn, Math.ceil(r)) + ' sec' : 'Time is up';
  if (r < -5 && now - nag > 5000 && V.cover) { nag = now; net.send({t: 'sync'}) }
}
setInterval(clock, 250);
const doPlay = o => { if (send({t: 'play', c: o.c, s: o.t}) === undefined && !local) return; if (!local) { ui.sent = 1; ui.sel = null; draw(); setTimeout(() => { if (ui.sent && V?.my) { ui.sent = 0; render() } }, 4000) } };
$('hand').onclick = e => { const b = e.target.closest('[data-c]'); if (!b || b.disabled) return; if (V.my.g.kind === 'khabis') return pickK(+b.dataset.c); const g = V.my.g, c = +b.dataset.c, t = HK(g) ? [] : takes(g.table, c), opts = t.length ? t.map(t => ({c, t})) : [{c, t: []}]; if (ui.sel?.c === c) { if (opts.length === 1) doPlay(opts[0]); else { ui.sel = null; draw() } return } ui.sel = {c, opts, k: 0}; draw() };
$('act').onclick = e => {
  if (V.my.g.kind === 'khabis' && !e.target.dataset.sit && e.target.id !== 'skip') return actK(e);
  if (Date.now() < ui.hold) return; // the suits move when the redeal button goes away: a double tap must not choose one
  if (e.target.id === 'skip') return send({t: 'skip'}); if (e.target.dataset.sit) return openSit(); if (e.target.closest('#redeal')) { ui.hold = Date.now() + 700; return send({t: 'redeal', n: V.my.n}) }
  const q = e.target.closest('[data-su]'); if (q) { send({t: 'hokm', s: +q.dataset.su, n: V.my.n}); return } const b = e.target.closest('[data-k]'); if (b && ui.sel) doPlay(ui.sel.opts[+b.dataset.k]) };
const openSit = () => { ui.sit = 1; seats(); if (free().length && !$('sdlg').open) { $('sdlg').showModal(); $('sdlg').scrollTop = 0 } };
$('sdb').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; $('sdlg').close(); send({t: 'sit', r: +b.dataset.r, s: +b.dataset.s, b: +b.dataset.b}) }; $('sdx').onclick = () => $('sdlg').close();
const peek = e => { const b = e.target.closest?.('[data-k]'); if (b && ui.sel && !HK(V.my.g) && ui.sel.k !== +b.dataset.k) { ui.sel.k = +b.dataset.k; const t = ui.sel.opts[ui.sel.k].t;[...$('tab').querySelectorAll('.card')].forEach((x, i) => x.classList.toggle('tk', t.includes(V.my.g.table[i]))) } };
$('act').addEventListener('pointerover', peek); $('act').addEventListener('focusin', peek);
$('pz').onclick = hangs; $('pzb').onclick = () => send({t: 'pause'}); $('rb').onclick = hangs;
$('end').onclick = e => { if (hangs(e)) return; if (e.target.id !== 'cont') return; if (V.my.g.phase === 'over') { ui.past = V.rounds.length; render() } else send({t: 'ready'}) };
$('oy').onclick = () => { ui.ask = +$('odlg').dataset.n; send({t: 'sub', id: +$('odlg').dataset.id}); $('odlg').close() }; $('on').onclick = () => $('odlg').close();
$('odlg').addEventListener('close', () => ui.ask = +$('odlg').dataset.n);

/* ---------- 7 Khabis: the table ---------- */
/* put new HTML in an element only when it is different, so a button does not disappear under a finger */
const KH = ['kp', 'tab', 'mine', 'act', 'hand'], put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h } };
const cards = n => n === 1 ? '1 card' : n + ' cards', kc = c => cn(c % 52), whoK = s => cur().seats[s] === V.you ? 'You' : esc(nm(cur().seats[s])), meK = () => V.my.mine ? cur().seats.indexOf(V.you) : -1;
/* one event in words */
function tellK(e) {
  const w = whoK(e.s), u = w === 'You';
  if (e.a === 'play') { const r = kr(e.c); return `${w} played ${kc(e.c)}${e.win != null ? '' : r === 11 ? ` and chose ${sn(e.u)}` : r === 7 ? `. The penalty is ${e.pen} cards` : r === 10 ? '. The direction changes' : r === 1 ? '. The next player loses the turn' : r === 8 ? ' and plays one more card' : r === 2 ? ` and ${u ? 'choose' : 'chooses'} a player` : ''}.` }
  if (e.a === 'draw') return !e.q ? `The pack is empty. ${w} cannot take a card.` : e.pen ? `${w} took ${cards(e.q)} as a penalty.` : `${w} took a card.`;
  if (e.a === 'pass') return `${w} kept the new card.`;
  if (e.a === 'give') return e.from === 'hand' ? `${w} gave ${whoK(e.to) === 'You' ? 'you' : whoK(e.to)} a card.` : `${w} chose ${whoK(e.to) === 'You' ? 'you' : whoK(e.to)}: one card from the pack.`;
  if (e.a === 'tak') return `${w}: tak kart!`;
  const by = e.by === V.you ? 'You' : esc(nm(e.by)), me = u ? 'you' : w; return P(e.by)?.role ? `${by} gave ${me} ${cards(e.q)} as a penalty.` : `${u ? 'You' : w} forgot “tak kart”. ${by} noticed it: ${cards(e.q)} as a penalty.`;
}
/* important things also come as a message in front of the table */
function newsK(e) {
  const plain = s => { const d = document.createElement('i'); d.innerHTML = s; return d.textContent }, mine = s => s != null && cur().seats[s] === V.you && V.my.mine;
  if (e.a === 'fine' || e.a === 'tak' && !mine(e.s) || e.a === 'give' && mine(e.to)) toast(plain(tellK(e)));
}
const ORK = [0, 1, 3, 2], sortK = h => [...h].sort((a, b) => (kr(a) === 11) - (kr(b) === 11) || ORK.indexOf(ks(a)) - ORK.indexOf(ks(b)) || kr(a) - kr(b) || a - b);
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>';
function drawK() {
  view('game'); $('game').classList.add('kh'); const m = cur(), g = V.my.g, me = meK(), sh = ui.show, on = g.phase !== 'over', turn = on ? g.turn : -1, my = turn === me && me >= 0 && !ui.sent && !V.my.pz, fid = document.activeElement?.id, N = m.seats.length;
  $('gname').innerHTML = '7 Khabis'; $('score').innerHTML = `<span class="pill b">${N} players</span>`; $('others').hidden = true; $('stkb').hidden = me < 0 || !PF.stk; $('lastb').disabled = !g.log.length; $('fineb').hidden = !P(V.you)?.role; $('end').hidden = true;
  $('kp').className = N > 8 ? 'many' : '';
  put($('kp'), m.seats.map((x, s) => { const n = g.hands[s].length, p = P(x), tag = p?.bot ? '<i class="no">computer</i>' : p && !p.on ? '<i class="no">offline</i>' : g.tak[s] && n === 1 ? '<i>tak!</i>' : ''; return `<div class="kc${s === me ? ' me' : ''}${s === turn ? ' turn' : ''}${n === 1 ? ' one' : ''}"><span>${s === me ? 'You' : esc(nm(x))}</span><b aria-label="${cards(n)}">${backs(1)}${n}</b>${tag}</div>` }).join(''));
  const tb = $('tab'); tb.className = 'kt'; tb.dataset.k = ''; const fresh = sh?.a === 'play';
  put(tb, `<div class="way${g.dir < 0 ? ' l' : ''}">${ARROW}Next turn</div><button class="deck" id="deck" aria-label="Take a card" ${my && g.phase === 'play' && !g.took ? '' : 'disabled'}>${backs(1)}<b>${g.left}</b></button>${card(g.top % 52, fresh ? 'pk' : '', fresh ? `--fx:0px;--fy:${sh.s === me ? 120 : -120}px` : '')}<div class="suit">${sv(g.suit)}<span>${sn(g.suit)}</span>${g.pen ? `<b>+${g.pen}</b>` : ''}</div>`);
  put($('mine'), me < 0 ? '' : `<span>You have ${cards(g.hands[me].length)}</span>`);
  $('takb').hidden = !g.canTak; const now = Date.now(), L = g.late.map(([s, w]) => [s, V.at + w - now]), c0 = L.find(x => x[1] <= 0); $('catb').hidden = !c0;
  if (c0) { $('catb').dataset.s = c0[0]; $('catb').textContent = `${nm(m.seats[c0[0]])} forgot “tak kart”: +1 card` } else if (L.length) { clearTimeout(ui.late); ui.late = setTimeout(() => { if (scr === 'game' && V?.my?.g.kind === 'khabis') render() }, Math.min(...L.map(x => x[1])) + 30) }
  const H = $('hand'), hd = me < 0 ? [] : sortK(g.hands[me]), per = innerWidth < 760 ? 8 : 14, rw = Math.max(1, Math.ceil(hd.length / per)), k = Math.ceil(hd.length / rw), rows = Array.from({length: rw}, (_, i) => hd.slice(i * k, i * k + k)), legal = my ? g.legal || [] : null;
  H.className = 'big'; H.hidden = me < 0; if (ui.sel && (!my || !legal.includes(ui.sel.c))) ui.sel = null;
  put(H, rows.map(q => `<div class="rw">${q.map(c => { const no = legal && !legal.includes(c); return `<button id="h${c}" data-c="${c}" aria-label="${kc(c)}" class="${no ? 'no' : ''}${ui.nw?.includes(c) ? ' nw' : ''}" aria-pressed="${ui.sel?.c === c}" ${my && !no ? '' : 'disabled'}>${card(c % 52, 'plain')}</button>` }).join('')}</div>`).join(''));
  const tp = P(m.seats[g.turn]), last = me >= 0 && g.hands[me].length === 1; let a;
  if (my && g.phase === 'give') a = '<button data-x="who">Choose who gets a card</button>';
  else if (my && ui.sel && kr(ui.sel.c) === 11 && !last) a = `<span style="flex-basis:100%">Choose the new suit:</span>` + ORD.map(s => `<button class="su" id="ks${s}" data-u="${s}">${sv(s)} ${sn(s)}</button>`).join('');
  else if (my && ui.sel) a = `<button data-x="play" id="op0">Play ${kc(ui.sel.c)}</button>`;
  else if (my && g.pen) a = (legal.length ? '<span>Play a 7, or</span>' : '') + `<button data-x="draw">Take ${cards(g.pen)}</button>`;
  else if (my && g.took) a = `<span>The new card fits.</span><button data-x="new">Play ${kc(g.drew)}</button><button class="sub" data-x="pass">Keep it</button>`;
  else if (my) a = `<span>${g.bonus ? legal.length ? 'Bonus: play one more card.' : 'Bonus, but no card fits.' : legal.length ? 'Your turn. Play a card.' : 'Your turn. No card fits.'}</span><button data-x="draw"${legal.length ? ' class="sub"' : ''}>Take a card</button>`;
  else if (!on) a = g.win === me ? '<b>You have no cards. You win!</b>' : `<b>${whoK(g.win)} has no cards and wins!</b>`;
  else if (g.turn !== me && tp && !tp.on && !tp.bot) a = `Waiting for ${esc(tp.name)} to come back`;
  else a = ui.sent && turn === me ? '' : `${whoK(g.turn)} ${g.phase === 'give' ? 'is choosing who gets a card' : 'is thinking'}`;
  if (me < 0 && on) a += host() && onlyBots() ? ' <button id="skip">Skip to the result</button>' : `<span style="flex-basis:100%;font-size:14px">${free().length ? 'You are watching. A computer player has a seat, so you can play now.' : 'You are watching. You can play in the next game.'}</span>` + (free().length ? '<button data-sit="1">Play now: take a seat</button>' : '');
  put($('act'), (g.log.length && on ? `<span class="lg">${tellK(g.log.at(-1))}</span>` : '') + a);
  const D = $('vdlg'), giving = my && g.phase === 'give' && !sh; if (!giving && D.open) D.close(); if (giving) { put($('vdb'), whoList()); $('vdp').textContent = g.gift === 'hand' && g.hands[me].length > 1 ? 'You played a 2. The player gets a random card from your hand.' : 'You played a 2. The player gets a card from the pack.'; if (!D.open) { D.showModal(); D.scrollTop = 0 } }
  if ($('pdlg').open) rowsK($('pdb')); drawPz(me); clock(); seats(); popup(me, sh); if (fid && /^(h\d|op|ks|deck)/.test(fid)) $(fid)?.focus({preventScroll: true});
}
/* after a 2: the other players, the smallest number of cards first */
const whoList = () => { const g = V.my.g, me = meK(); return cur().seats.map((x, s) => [s, g.hands[s].length]).filter(x => x[0] !== me).sort((a, b) => a[1] - b[1]).map(([s, n]) => `<button data-s="${s}"><span>${whoK(s)}</span><b>${cards(n)}</b></button>`).join('') };
const goK = m => { if (send(m) === undefined && !local) return; if (!local) { ui.sent = 1; ui.sel = null; drawK(); setTimeout(() => { if (ui.sent && V?.my) { ui.sent = 0; render() } }, 4000) } };
const playK = (c, u) => goK({t: 'play', c, u: kr(c) === 11 ? u ?? ks(c) : undefined});
function pickK(c) { if (ui.sel?.c === c) { if (kr(c) !== 11 || V.my.g.hands[meK()].length === 1) return playK(c); ui.sel = null } else ui.sel = {c}; drawK() }
function actK(e) {
  const b = e.target.closest('[data-x],[data-u]'); if (!b) return; if (b.dataset.u) return ui.sel && playK(ui.sel.c, +b.dataset.u); const x = b.dataset.x, g = V.my.g;
  if (x === 'play') return ui.sel && playK(ui.sel.c); if (x === 'draw' || x === 'pass') return goK({t: x, n: V.my.n}); if (x === 'new') { ui.sel = {c: g.drew}; return kr(g.drew) === 11 ? drawK() : playK(g.drew) } if (x === 'who') drawK();
}
$('tab').onclick = e => { if (e.target.closest('#deck') && V.my.g.kind === 'khabis') goK({t: 'draw', n: V.my.n}) };
$('vdb').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; $('vdlg').close(); goK({t: 'give', s: +b.dataset.s, n: V.my.n}) }; $('vdlg').addEventListener('cancel', e => e.preventDefault());
$('takb').onclick = () => { $('takb').hidden = true; send({t: 'tak'}) }; $('catb').onclick = () => { $('catb').hidden = true; send({t: 'catch', s: +$('catb').dataset.s}) };

/* ---------- 7 Khabis: the admin screen and penalties ---------- */
function rowsK(box) {
  const m = cur(), g = V.my.g, key = m.seats.join(); box.inert = !!V.my.pz; if (box.dataset.k !== key || !box.children.length) { box.dataset.k = key; box.innerHTML = m.seats.map((_, s) => `<div class="dr"><div class="di"></div><div class="db"><button data-f="1" data-s="${s}">+1</button><button data-f="2" data-s="${s}">+2</button></div></div>`).join('') }
  m.seats.forEach((x, s) => {
    const r = box.children[s], n = g.hands[s].length, p = P(x), one = n === 1; r.className = 'dr' + (g.turn === s && g.phase !== 'over' ? ' turn' : ''); r.querySelectorAll('button').forEach(b => b.setAttribute('aria-label', `Give ${nm(x)} ${cards(+b.dataset.f)}`));
    const t = [p?.bot ? 'The computer plays' : p && !p.on ? 'No internet' : '', g.turn === s ? 'Playing now' : '', g.fines[s] ? `${cards(g.fines[s])} as a penalty` : ''].filter(Boolean).join('. ');
    put(r.firstChild, `<b>${n}</b><div><strong>${x === V.you ? 'You' : esc(nm(x))}</strong>${one ? `<small class="w">${g.tak[s] ? 'Said “tak kart”' : 'Did not say “tak kart”'}</small>` : ''}<small>${t || (n === 1 ? 'card' : 'cards')}</small></div>`);
  });
}
function dash() {
  view('dash'); const g = V.my.g, R = $('res'); if (!R.querySelector('#dl')) { R.innerHTML = `<div class="top"><h1><u>Admin</u> <span lang="fa">ادمین</span></h1><div class="tb"><button id="dpause">Pause</button><button id="dmenu">Menu</button></div></div><p>You do not play. You see how many cards everyone has. Press +1 or +2 to give penalty cards.</p><div id="dpz"></div><div class="dh" id="dh"></div><div class="dl" id="dl"></div><div id="dsk"></div><section class="dg"><h2>What happened</h2><ul id="dg"></ul></section>` }
  put($('dh'), `${card(g.top % 52)}<p>Now: ${whoK(g.turn)}<br>Suit: ${sv(g.suit)} ${sn(g.suit)}<br>${g.pen ? `Penalty of the 7: ${cards(g.pen)}` : `In the pack: ${cards(g.left)}`}</p>`); rowsK($('dl'));
  put($('dpz'), V.my.pz ? pzPanel() : ''); $('dpause').disabled = !canPause(); pzTime();
  put($('dsk'), host() && onlyBots() ? '<button id="skip" style="margin-top:14px">Only computers play. Skip to the result</button>' : ''); put($('dg'), [...g.log].reverse().map(e => `<li>${tellK(e)}</li>`).join('') || '<li>The game has started.</li>');
}
/* the buttons stop for a moment, so a double tap gives only one penalty */
function fineK(e) { const b = e.target.closest?.('[data-f]'); if (!b) return false; send({t: 'fine', s: +b.dataset.s, q: +b.dataset.f}); const l = b.parentElement.querySelectorAll('button'); l.forEach(x => x.disabled = true); setTimeout(() => l.forEach(x => x.disabled = false), 700); return true }
$('fineb').onclick = () => { rowsK($('pdb')); $('pdlg').showModal(); $('pdlg').scrollTop = 0 }; $('pdb').onclick = fineK; $('pdx').onclick = () => $('pdlg').close();

function resultsK() {
  view('res'); const m = V.rounds.at(-1).ms[0], g = V.my.g, w = m.seats[g.win], l = m.seats.map((x, s) => [x, g.hands[s].length, g.fines[s]]).sort((a, b) => a[1] - b[1]);
  $('res').innerHTML = `<h1>${w === V.you ? 'You are the winner' : 'We have a winner'}</h1><div class="rugbox champ"><div class="two">${card(g.top % 52)}</div><h2>${esc(nm(w))}</h2></div><table class="fin"><tr><th>Player</th><th>Cards left</th><th>Penalty cards</th></tr>${l.map(([x, n, f]) => `<tr class="${x === w ? 'w' : ''}"><td>${esc(nm(x))}${x === V.you ? ' (you)' : ''}</td><td>${n}</td><td>${f || ''}</td></tr>`).join('')}</table><div class="row">${host() ? '<button class="go" id="again">New game, same people</button>' : `<p>${esc(nm(V.host))} can start a new game. Please wait here.</p>`}<button id="out">Leave</button></div>`; rugs();
}

/* ---------- menu, rules, last cards ---------- */
const dlg = $('rules'), md = $('mdlg'), NX = {latn: 'fa', fa: 'en', en: 'latn'};
function mlab() { $('mcode').hidden = $('qrm').hidden = V.solo; $('mcode').innerHTML = `Game code: <b>${V.code}</b>`; $('stkm').hidden = $('nmt').hidden = V.kind === 'spy'; $('rulesB').textContent = V.kind === 'spy' ? 'Rules' : 'Rules and card names'; $('speed').hidden = !host() || V.kind === 'spy'; $('speed').textContent = 'Computer speed: ' + PACES[V.pace].toLowerCase(); $('stkm').textContent = PF.stk ? 'Stickers: on' : 'Stickers: off'; $('nmt').textContent = 'Card names: ' + cn(26); $('hb2').hidden = V.solo || !host() || V.ppl.length < 2; $('hb2').textContent = 'You are the host. Change host'; $('leave').textContent = 'Leave the game'; ui.leave = 0 }
function rules() { const k = V?.kind || (scr === 'hello' ? step : ''); for (const [i, v] of [['rp', 'pasur'], ['rh', 'hokm'], ['rk', 'khabis'], ['ry', 'spy']]) $(i).hidden = !!k && k !== v; $('cnt').hidden = k === 'spy'; if (!k && !location.host) $('ry').hidden = true; $('gl').innerHTML = [0, 1, 2, 3].map(s => `<tr><td>${sv(s)}</td><td>${NL[s][0]}${s === 3 ? ' or Khâj' : ''}</td><td>${SN[s]}</td><td lang="fa">${NL[s][1]}${s === 3 ? ' / خاج' : ''}</td></tr>`).join('') + [1, 13, 12, 11].map(r => `<tr><td><b>${RN[r]}</b></td><td>${FL[r][0]}${r === 1 ? ' or Tak' : ''}</td><td>${FL[r][2]}</td><td lang="fa">${FL[r][1]}${r === 1 ? ' / تک' : ''}</td></tr>`).join(''); dlg.showModal(); dlg.scrollTop = 0 }
$('menu').onclick = () => { mlab(); md.showModal() }; $('mx').onclick = () => md.close();
$('speed').onclick = () => { const l = Object.keys(PACES).filter(v => v !== 'turbo' || V.solo), v = l[(l.indexOf(V.pace) + 1) % l.length]; if (send({t: 'pace', v}) !== undefined || local) { V.pace = v; mlab() } };
$('stkm').onclick = () => { PF.stk = !PF.stk; keep(); if (!PF.stk) $('stk').innerHTML = ''; mlab(); draw() }; $('nmt').onclick = () => { PF.names = NX[PF.names]; keep(); mlab(); draw() };
$('leave').onclick = () => { if (!local && !ui.leave) { ui.leave = 1; $('leave').textContent = V.kind === 'spy' ? 'Yes, leave the game' : 'Yes, leave. The computer takes my seat'; return } md.close(); bye() };
$('rulesA').onclick = $('how').onclick = rules; $('rulesB').onclick = () => { md.close(); rules() }; $('rulesX').onclick = () => dlg.close();
$('others').onclick = () => { $('rb').innerHTML = board(); $('rdlg').showModal(); $('rdlg').scrollTop = 0 }; $('rdx').onclick = () => $('rdlg').close(); $('hdx').onclick = () => $('hdlg').close();
$('lastb').onclick = () => {
  const m = cur(), g = m.g, who = s => m.seats[s] === V.you ? 'You' : esc(nm(m.seats[s]));
  if (g.kind === 'khabis') { $('hdt').textContent = 'What happened'; $('hdb').innerHTML = `<p>The newest is first.</p><div class="hs">${[...g.log].reverse().map(x => `<div>${x.a === 'play' ? card(x.c % 52) : ''}<p style="flex:1 1 0">${tellK(x)}</p></div>`).join('')}</div>` }
  else if (HK(g)) { const L = g.lastT; $('hdt').textContent = 'Last trick'; $('hdb').innerHTML = `<p>${who(L.w)} won it. The yellow card is the winner. The hokm is ${sn(g.trump)}.</p><div class="ht">${L.t.map(x => `<div>${card(x.c, x.s === L.w ? 'w' : '')}<span class="n">${who(x.s)}</span></div>`).join('')}</div>` }
  else { $('hdt').textContent = 'Last cards'; $('hdb').innerHTML = `<p>The last ${g.log.length === 1 ? 'card' : g.log.length + ' cards'} played. The newest is first. The yellow card is the card that was played.</p><div class="hs">${[...g.log].reverse().map(x => `<div><p>${who(x.s)} ${x.t.length ? 'took ' + x.t.length + (x.t.length === 1 ? ' card' : ' cards') : 'put a card on the table'}${x.sur ? x.cancel ? '. Sur! It cancelled one' : '. Sur!' : ''}</p>${card(x.c, 'w')}${x.t.map(c => card(c)).join('')}</div>`).join('')}</div>` }
  $('hdlg').showModal(); $('hdlg').scrollTop = 0;
};

/* ---------- stickers ---------- */
const PACES = {slow: 'Slow', norm: 'Normal', fast: 'Fast', turbo: 'Very fast'};
const STKN = {respect: ['با احترام', 'With respect']}, stkUrl = s => `/stickers/${s}.webp`, stkAlt = s => STKN[s.split('-')[0]].join(', ');
let stkAt = 0;
function stkList() { $('tdb').innerHTML = STICKERS.map(s => `<button data-t="${s}" aria-label="${stkAlt(s)}"><img src="${stkUrl(s)}" alt=""></button>`).join('') }
$('stkb').onclick = () => { stkList(); $('tdlg').showModal(); $('tdlg').scrollTop = 0 }; $('tdx').onclick = () => $('tdlg').close();
$('tdb').onclick = e => {
  const s = e.target.closest('[data-t]')?.dataset.t; if (!s) return; $('tdlg').close(); if (Date.now() < stkAt) return toast('Please wait a moment before the next sticker.');
  if (local) showStk({id: V.you, s}); else if (!net.send({t: 'stk', s})) return toast('No connection. Please wait a moment.'); stkAt = Date.now() + STICKER_WAIT;
};
/* the picture stands next to the player who sent it, for 3 seconds. It does not stop the game. */
function showStk({id, s}) {
  if (!PF.stk || !V?.my || document.hidden || !STICKERS.includes(s) || !STKN[s.split('-')[0]]) return;
  const L = $('stk'), old = L.querySelector(`[data-p="${id}"]`); old?.remove(); const d = document.createElement('div'); d.dataset.p = id; d.innerHTML = `<img src="${stkUrl(s)}" alt="${stkAlt(s)}"><span class="pill a">${esc(id === V.you ? 'You' : nm(id))}</span>`; L.append(d);
  const w = d.offsetWidth, h = d.offsetHeight, m = cur().seats, i = scr === 'game' ? m.indexOf(id) : -1; let x = innerWidth / 2, y = innerHeight * .6;
  if (i >= 0) { const me = Math.max(0, m.indexOf(V.you)), p = m.length === 2 ? i === me ? 0 : 2 : (i - me + 4) % 4, kh = V.my.g.kind === 'khabis', r = (kh ? $('kp').children[i] : $(p ? 'p' + p : 'mine')).getBoundingClientRect(); x = r.left + r.width / 2; y = p || kh ? r.top + h / 2 : r.top - h / 2 }
  d.style.left = Math.max(6, Math.min(innerWidth - w - 6, x - w / 2)) + 'px'; d.style.top = Math.max(6, Math.min(innerHeight - h - 6, y - h / 2)) + 'px';
  setTimeout(() => d.remove(), 3200);
}

/* about the maker */
$('by').onclick = () => { $('adi').src = stkUrl('respect-m'); $('adlg').showModal() }; $('adx').onclick = () => $('adlg').close();

/* ---------- the game as an app on the phone ---------- */
let ask1 = null; // Android browsers give us their own "install" window
const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
function instShow() { $('inst').hidden = !location.host || isApp() || !(iOS || /Android/.test(navigator.userAgent)) }
addEventListener('beforeinstallprompt', e => { if (!/Android/.test(navigator.userAgent)) return; e.preventDefault(); ask1 = e }); addEventListener('appinstalled', () => { ask1 = null; $('inst').hidden = true });
$('inst').onclick = async () => {
  if (ask1) { const a = ask1; ask1 = null; try { await a.prompt(); return } catch {} }
  $('idi').src = '/icons/icon-192.png';
  $('idol').innerHTML = (iOS ? ['Tap the <b>Share</b> button: a square with an arrow. If you do not see it, tap <b>•••</b> first.', 'Move down and choose <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.'] : ['Open the menu of your browser: <b>⋮</b> or <b>≡</b>.', 'Choose <b>Install app</b> or <b>Add to Home screen</b>.', 'Tap <b>Install</b> or <b>Add</b>.']).map(s => `<li>${s}</li>`).join('');
  $('idn').textContent = `If you do not find it, open the game in ${iOS ? 'Safari' : 'Chrome'}. It does not work inside WhatsApp, Telegram or Instagram.` + (iOS ? ' When a friend sends you a link, it opens in the browser. In the app, press "Join a game" and write the code.' : ''); $('idlg').showModal();
};
$('idx').onclick = () => $('idlg').close();
if (location.host && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

/* ---------- results ---------- */
function results() {
  view('res'); const T = V.rounds, r = T.at(-1), end = V.scr === 'end', two = duel(r.ms[0]), ch = end ? won(r.ms[0]).t : null, wn = r.ms.map(m => { const w = won(m); return {...w, p: m.g.score[w.w] + (m.g.kind === 'hokm' ? (m.g.tricks[w.w] - m.g.tricks[1 - w.w]) / 100 : 0)} }), you = V.you, inn = wn.some(x => x.t.includes(you)) || r.bye?.includes(you), played = T.some(q => q.ms.some(m => m.seats.includes(you)));
  const pre = !end && wn.length + (r.bye ? 1 : 0) === 2 ? [...wn].sort((a, b) => b.p - a.p).map(x => x.t).concat(r.bye ? [r.bye] : []) : null;
  const brk = `<div class="brk">${T.map((q, i) => `<section class="rd"><h2>${i === 0 ? (q.ms.length > 1 ? 'Rooms' : 'Room') : stage(q)}</h2>${q.ms.map(m => { const w = won(m).w; return `<div class="mt">${[0, 1].map(t => `<div class="${t === w ? '' : 'lost'}"><span class="pill ${t ? 'b' : 'a'}">${esc(team(side(m.seats, t)))}</span><b>${m.g.score[t]}</b></div>`).join('')}</div>` }).join('')}${q.bye ? `<p>${esc(team(q.bye))} had the best score and ${q.bye.length > 1 ? 'go' : 'goes'} straight to the next round.</p>` : ''}</section>`).join('')}${pre ? `<section class="rd"><h2>Final</h2><div class="mt">${pre.map((t, i) => `<div><span class="pill ${i ? 'b' : 'a'}">${esc(team(t))}</span></div>`).join('')}</div></section>` : ''}</div>`;
  $('res').innerHTML = end ? `<h1>${ch.includes(you) ? two ? 'You are the champion' : 'You are the champions' : 'We have a winner'}</h1><div class="rugbox champ"><div class="two">${card(51)}${card(50)}</div><h2>${esc(team(ch))}</h2></div>${brk}<div class="row">${host() ? '<button class="go" id="again">New game, same people</button>' : `<p>${esc(nm(V.host))} can start a new game. Please wait here.</p>`}<button id="out">Leave</button></div>`
    : `<h1>${inn ? 'You are through' : played ? two ? 'You are out' : 'Your team is out' : 'Next match'}</h1><p>${inn ? two ? 'You won. Next you meet another winner.' : 'Your team won. Next you meet a winning team from another room.' : `The ${two ? 'winners' : 'winning teams'} play on. You can watch them.`}</p>${brk}<div class="row">${V.slow.includes(you) ? '<button class="go" id="rdy">Next match</button>' : ''}<p role="status">${V.resIn ? 'The next match starts in <b id="rin"></b> seconds.' : `Waiting for ${names(V.slow)}`}</p>${host() ? '<button id="nxt">Start now, do not wait</button>' : ''}</div>`;
  clock(); rugs();
}
$('res').onclick = e => { const i = e.target.id; if (fineK(e) || hangs(e)) return; if (i === 'dpause') return send({t: 'pause'}); if (i === 'rdy') return send({t: 'ready'}); if (i === 'dmenu') return $('menu').onclick(); if (i === 'skip') return send({t: 'skip'}); if (e.target.dataset.sit) return openSit(); if (i === 'nxt') send({t: 'next'}); if (i === 'again') send({t: 'again'}); if (i === 'out') bye() };

/* ---------- start ---------- */
{ const c = urlCode(); if (!c && location.pathname !== '/') history.replaceState(null, '', '/'); home('', true, stepNow()); if (c && PF.games.includes(c) && PF.name) enter(c, PF.name) }
