/* Card rules and computer players for Pasur and Hokm. Used by the server and by the page. */
const rk=c=>c%13+1,su=c=>c/13|0,C2=40,D10=35,SN=['spades','hearts','diamonds','clubs'],RN=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const cname=c=>({1:'ace',11:'jack',12:'queen',13:'king'}[rk(c)]||rk(c))+' of '+SN[su(c)];
const NL=[['Pik','پیک'],['Del','دل'],['Khesht','خشت'],['Geshniz','گشنیز']],FL={1:['Âs','آس','ace'],11:['Sarbâz','سرباز','jack'],12:['Bibi','بی‌بی','queen'],13:['Shâh','شاه','king']};
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
/* Pasur is for 4 players (two teams, 3 deals) or 2 players (one against one, 6 deals) */
const np=g=>g.n||4,deals=g=>12/np(g);
/* cut: a team with this many points cannot score a Sur any more. 0 = no limit */
function newGame(target,kind,n=4,cut=50){if(kind==='hokm'){const g={kind,target,score:[0,0],hakem:Math.random()*4|0,no:0};hStart(g);return g}
 const g={target,n,cut,score:[0,0],dealer:Math.random()*n|0,no:0};startHand(g);return g}
function startHand(g){
 let d,t,n=r=>t.filter(c=>rk(c)===r).length;
 do{d=shuf([...Array(52).keys()]);t=d.splice(0,4)}while(n(11)>1||n(12)>2||n(13)>2);
 for(let i=0;i<4;i++)while(rk(t[i])===11){d.splice(Math.random()*d.length|0,0,t[i]);t[i]=d.pop()}
 Object.assign(g,{deck:d,table:t,seen:[...t],piles:[[],[]],surs:[0,0],last:-1,deal:0,phase:'play',res:null,note:null,log:[]});
 g.no++;g.dealer=(g.dealer+1)%np(g);g.turn=(g.dealer+1)%np(g);deal(g)}
function deal(g){g.deal++;g.hands=Array.from({length:np(g)},()=>g.deck.splice(0,4))}
function takes(t,c){const r=rk(c);
 if(r===11){const s=t.filter(x=>rk(x)<12);return s.length?[s]:[]}
 if(r>11)return t.filter(x=>rk(x)===r).map(x=>[x]);
 const n=t.filter(x=>rk(x)<11),out=[];
 (function go(i,left,p){if(!left){out.push(p);return}for(let k=i;k<n.length;k++)if(rk(n[k])<=left)go(k+1,left-rk(n[k]),[...p,n[k]])})(0,11-r,[]);
 return out.sort((a,b)=>b.length-a.length)}
const surCut=(g,tm)=>{const x=g.cut??50;return!!(g.target&&x&&g.score[tm]>=x)},surOk=(g,tm)=>g.deal<deals(g)&&!surCut(g,tm);
const isSur=(g,s,c,t)=>t.length>0&&t.length===g.table.length&&rk(c)!==11&&surOk(g,s%2);
function apply(g,m){const s=g.turn,tm=s%2,{c,t}=m,sur=isSur(g,s,c,t);
 g.hands[s]=g.hands[s].filter(x=>x!==c);g.seen.push(c);
 if(t.length){g.table=g.table.filter(x=>!t.includes(x));g.piles[tm].push(c,...t);g.last=tm}else g.table.push(c);
 let cancel=false;if(sur){if(g.surs[1-tm]){g.surs[1-tm]--;cancel=true}else g.surs[tm]++}
 g.note={s,c,t,sur,cancel};g.log=[...(g.log||[]),g.note].slice(-4);g.turn=(s+1)%np(g);
 if(g.hands.every(h=>!h.length)){if(g.deck.length)deal(g);else finish(g)}
 return g.note}
function finish(g){if(g.last>=0)g.piles[g.last].push(...g.table);g.table=[];
 const n=f=>g.piles.map(p=>p.filter(f).length),cl=n(c=>su(c)===3),ac=n(c=>rk(c)===1),ja=n(c=>rk(c)===11),c2=n(c=>c===C2),d10=n(c=>c===D10);
 const pts=[0,1].map(i=>(cl[i]>6?7:0)+ac[i]+ja[i]+2*c2[i]+3*d10[i]+5*g.surs[i]);
 g.res={cl,ac,ja,c2,d10,surs:[...g.surs],pts};g.score=g.score.map((x,i)=>x+pts[i]);
 const[a,b]=g.score;g.phase=a!==b&&Math.max(a,b)>=(g.target||0)?'over':'hand'}
const val=c=>.15+(su(c)===3?.9:0)+(rk(c)===1||rk(c)===11?1:0)+(c===C2?2:0)+(c===D10?3:0);
function moves(g,s){return g.hands[s].flatMap(c=>{const k=takes(g.table,c);return k.length?k.map(t=>({c,t})):[{c,t:[]}]})}
function best(g,s){const h=g.hands[s],seen=new Set([...g.seen,...h]),un=[...Array(52).keys()].filter(c=>!seen.has(c)),sum=a=>a.reduce((x,c)=>x+val(c),0);let bm,bv=-1e9;
 for(const m of moves(g,s)){const r=rk(m.c),left=m.t.length?g.table.filter(x=>!m.t.includes(x)):[...g.table,m.c];
  let v=m.t.length?val(m.c)+sum(m.t)-(r===11?1.8:0):-(r===11?3:0);
  if(isSur(g,s,m.c,m.t))v+=6;v-=.3*sum(left);
  if(left.length&&surOk(g,1-s%2)){let need=0;if(left.every(x=>rk(x)<11)){const q=left.reduce((x,c)=>x+rk(c),0);if(q<11)need=11-q}else if(left.length===1&&rk(left[0])>11)need=rk(left[0]);
   if(need&&un.length){const k=un.filter(x=>rk(x)===need).length;v-=5*(1-Math.pow(1-k/un.length,4))}}
  v+=Math.random()*.1;if(v>bv){bv=v;bm=m}}
 return bm}
function stepBot(g){if(g.phase==='over')return;if(g.kind==='hokm'){if(g.phase==='hand')hStart(g);else if(g.phase==='hokm')hChoose(g,hSuit(g));else hApply(g,hBest(g,g.turn));return}
 if(g.phase==='hand')startHand(g);else apply(g,best(g,g.turn))}
/* hokm */
const st=c=>rk(c)===1?14:rk(c),ORD=[0,1,3,2];
const hSort=a=>a.sort((x,y)=>ORD.indexOf(su(x))-ORD.indexOf(su(y))||st(y)-st(x));
/* the order on the screen: the hokm first, then black and red suits in turn as far as possible */
function hShow(h,trump){const on=ORD.filter(s=>h.some(c=>su(c)===s)),red=s=>s===1||s===2;let b=[],bv=9;
 (function go(p,r){if(!r.length){let v=0;for(let i=1;i<p.length;i++)if(red(p[i])===red(p[i-1]))v++;if(v<bv){bv=v;b=p}return}
  for(const s of r)if(p.length||!on.includes(trump)||s===trump)go([...p,s],r.filter(x=>x!==s))})([],on);
 return[...h].sort((x,y)=>b.indexOf(su(x))-b.indexOf(su(y))||st(y)-st(x))}
function hStart(g){if(g.no)g.hakem=g.next;g.no++;g.redeals=0;hDeal(g)}
/* house rule: new cards for everyone, same hâkem, at most 2 times in a hand */
const REDEALS=2,hWeak=g=>g.hands[g.hakem].every(c=>st(c)<=10),hCanRedeal=g=>g.kind==='hokm'&&g.phase==='hokm'&&(g.redeals||0)<REDEALS&&hWeak(g);
function hRedeal(g){g.redeals=(g.redeals||0)+1;hDeal(g)}
function hDeal(g){const d=shuf([...Array(52).keys()]);
 Object.assign(g,{deck:d,hands:[0,1,2,3].map(()=>hSort(d.splice(0,5))),trump:null,trick:[],tricks:[0,0],seen:[],voids:[[],[],[],[]],turn:g.hakem,phase:'hokm',res:null,lastT:null})}
function hChoose(g,s){g.trump=s;g.redeals=0;g.hands=g.hands.map(h=>hSort([...h,...g.deck.splice(0,8)]));g.phase='play';g.turn=g.hakem}
function hSuit(g){const h=g.hands[g.hakem];return[0,1,2,3].map(s=>[h.filter(c=>su(c)===s).reduce((v,c)=>v+2+Math.max(0,st(c)-9)*.55,0)+Math.random()*.05,s]).sort((a,b)=>b[0]-a[0])[0][1]}
const hLegal=(g,s)=>{const h=g.hands[s],f=g.trick.length?h.filter(c=>su(c)===su(g.trick[0].c)):[];return f.length?f:h};
const pw=(g,c,l)=>su(c)===g.trump?100+st(c):su(c)===l?st(c):0;
const hWin=(g,t)=>t.reduce((b,x)=>pw(g,x.c,su(t[0].c))>pw(g,b.c,su(t[0].c))?x:b);
function hApply(g,c){const s=g.turn;if(g.trick.length&&su(c)!==su(g.trick[0].c)&&!g.voids[s].includes(su(g.trick[0].c)))g.voids[s].push(su(g.trick[0].c));
 g.hands[s]=g.hands[s].filter(x=>x!==c);g.seen.push(c);g.trick.push({s,c});
 if(g.trick.length<4){g.turn=(s+1)%4;return}
 const w=hWin(g,g.trick).s;g.lastT={t:g.trick,w};g.tricks[w%2]++;g.trick=[];g.turn=w;
 if(g.tricks[w%2]===7){const t=w%2,hk=g.hakem%2,kot=!g.tricks[1-t],p=kot?(t===hk?2:3):1;g.score[t]+=p;g.res={t,p,kot,tricks:[...g.tricks]};g.next=t===hk?g.hakem:(g.hakem+1)%4;g.phase=g.score[t]>=g.target?'over':'hand'}}
function hBest(g,s){const L=hLegal(g,s);if(L.length===1)return L[0];const T=g.trump,h=g.hands[s],known=new Set([...g.seen,...h]),left=[...Array(52).keys()].filter(c=>!known.has(c)),lo=a=>a.reduce((b,c)=>st(c)+(su(c)===T?20:0)<st(b)+(su(b)===T?20:0)?c:b),
 boss=c=>!left.some(x=>su(x)===su(c)&&st(x)>st(c)),tl=left.filter(c=>su(c)===T).length,foes=[(s+1)%4,(s+3)%4],pal=(s+2)%4;
 if(!g.trick.length){const safe=L.filter(c=>su(c)!==T&&boss(c)&&(!tl||!foes.some(f=>g.voids[f].includes(su(c)))));if(safe.length)return safe.sort((a,b)=>h.filter(c=>su(c)===su(a)).length-h.filter(c=>su(c)===su(b)).length)[0];
  const tr=L.filter(c=>su(c)===T);if(tl&&tr.length>=4&&(boss(tr[0])||s%2===g.hakem%2))return boss(tr[0])?tr[0]:lo(tr);
  const rf=L.filter(c=>su(c)!==T&&g.voids[pal].includes(su(c))&&!foes.some(f=>g.voids[f].includes(su(c))));if(rf.length)return lo(rf);return lo(L)}
 const l=su(g.trick[0].c),b=hWin(g,g.trick),last=g.trick.length===3,win=L.filter(c=>pw(g,c,l)>pw(g,b.c,l)),cheap=a=>a.reduce((x,c)=>pw(g,c,l)<pw(g,x,l)?c:x);
 if(b.s===pal&&(last||boss(b.c)||su(b.c)===T&&l!==T||!win.length))return lo(L);
 if(!win.length)return lo(L);
 if(last||su(L[0])!==l)return b.s===pal&&su(L[0])!==l&&st(b.c)>11?lo(L):cheap(win);
 const top=win.filter(boss);if(top.length)return cheap(top);
 return g.trick.length===2?win.reduce((x,c)=>st(c)>st(x)?c:x):lo(L)}
export {C2, D10, FL, NL, ORD, RN, SN, apply, best, cname, deal, deals, finish, hApply, hBest, hCanRedeal, hChoose, hLegal, hRedeal, hShow, hSort, hStart, hSuit, hWin, isSur, moves, newGame, pw, rk, shuf, st, startHand, stepBot, su, surCut, surOk, takes, val};
