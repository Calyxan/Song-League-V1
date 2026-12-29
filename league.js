/* Song League, stage 2: the results. Runs the engine on your history, then shows it month by month,
   since your last import, or straight at the present. Loaded after app.js. */
window.LG={R:null,tab:'leagues',g:null,poll:null};
const E_=()=>window.SLEngine;

// ---------- engine input ----------
const dayIso=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5;
function buildInput(){
  const F=ST.freeze||{},seen=F.seen==null?null:F.seen,E=seen==null?null:seen+1,raw=ST.songs,d=ST.daily;
  const firstRaw=new Float64Array(raw.length).fill(Infinity);
  for(let j=0;j<d.song.length;j++){const i=d.song[j];if(d.day[j]<firstRaw[i])firstRaw[i]=d.day[j]}
  const curKey=i=>D.eff[D.rawEff[i]].k;
  // who owns each raw song's plays over time (a merge made after you've seen results only counts from then on)
  const tls=raw.map((s,i)=>{const cur=curKey(i);let tl=null;
    if(F.rline&&F.rline[s.k])tl=F.rline[s.k].map(x=>x.slice());
    else if(seen!=null&&firstRaw[i]<=seen)tl=[[-1e9,(F.frozenRoot&&F.frozenRoot[s.k])||s.k]];
    if(!tl)return[[-1e9,cur]];
    if(tl[tl.length-1][1]!==cur)tl.push([E,cur]);return tl});
  const ent=new Map(),ents=[],entOf=K=>{let x=ent.get(K);if(x==null){x=ents.length;ent.set(K,x);ents.push(K)}return x};
  tls.forEach(tl=>tl.forEach(t=>entOf(t[1])));
  const agg=new Map();
  for(let j=0;j<d.song.length;j++){const tl=tls[d.song[j]],day=d.day[j];let o=tl[0][1];for(const t of tl)if(t[0]<=day)o=t[1];
    const key=entOf(o)*DAY_BASE+day,v=agg.get(key);if(v){v[0]+=d.ms[j];v[1]+=d.st[j]}else agg.set(key,[d.ms[j],d.st[j]])}
  const keys=[...agg.keys()].sort((a,b)=>a-b),n=ents.length,L=keys.length;
  const start=new Int32Array(n+1),day=new Int32Array(L),ms=new Float64Array(L),st=new Int32Array(L),efirst=new Float64Array(n).fill(Infinity);
  keys.forEach((k,j)=>{const x=Math.floor(k/DAY_BASE),v=agg.get(k);start[x+1]++;day[j]=k%DAY_BASE;ms[j]=v[0];st[j]=v[1];if(day[j]<efirst[x])efirst[x]=day[j]});
  for(let x=0;x<n;x++)start[x+1]+=start[x];
  const rawIdx=new Map(raw.map((s,i)=>[s.k,i]));
  const name=[],artist=[],uri=[],album=[],genre=[],gseg={},gtl=[];
  ents.forEach((K,x)=>{
    const e=D.byKey.get(K),r=raw[rawIdx.get(K)]||{t:K,a:'',u:''};
    name.push(e?e.t:r.t);artist.push(e?e.a:r.a);uri.push(e?e.u:r.u);album.push(r.al||'');
    const gNow=e?genreOf(e):null;let tl=null;
    if(F.gline&&F.gline[K])tl=F.gline[K].map(v=>v.slice());
    else if(seen!=null&&efirst[x]<=seen)tl=[[-1e9,(F.frozenG&&F.frozenG[K])||null]];
    if(tl&&tl[tl.length-1][1]!==gNow)tl.push([E,gNow]);
    if(!tl)tl=[[-1e9,gNow]];
    gtl.push(tl);genre.push(tl[0][1]);if(tl.length>1)gseg[x]=tl.slice(1);
  });
  return{inp:{n,name,artist,album,genre,gseg,rows:{start,day,ms,st},lastDay:ST.meta.lastDay},ents,ent,name,artist,uri,album,tls,gtl,firstRaw,efirst};
}
function results(){
  if(LG.R)return LG.R;
  if(!E_())throw new Error("engine.js didn't load. Check that engine.js is in your GitHub repository under exactly that name, then reload the page.");
  const B=buildInput(),R=E_().run(B.inp);R.B=B;LG.R=R;return R;
}
// Once you've seen results, the past is fixed: later sorts and merges only count from the next unseen day.
function freezeNow(){
  if(!ST.prefs.rulesSeen&&(!ST.freeze||ST.freeze.seen==null)){ST.prefs.rulesSeen=SLEngine.RULES_VERSION;saveSoon('prefs')}
  const S2=ST.meta.lastDay,F=ST.freeze||{};if(F.seen===S2)return;
  const B=results().B,fr={},rl={},fg={},gl={};
  ST.songs.forEach((s,i)=>{if(B.firstRaw[i]>S2)return;const tl=B.tls[i];if(tl.length>1)rl[s.k]=tl;const cur=tl[tl.length-1][1];if(cur!==s.k)fr[s.k]=cur});
  B.ents.forEach((K,x)=>{if(B.efirst[x]>S2)return;const tl=B.gtl[x];if(tl.length>1)gl[K]=tl;const g=tl[tl.length-1][1];if(g)fg[K]=g});
  ST.freeze={seen:S2,frozenRoot:fr,rline:rl,frozenG:fg,gline:gl};saveSoon('freeze');
}
const unseen=()=>ST.meta&&(!ST.freeze||ST.freeze.seen!==ST.meta.lastDay);

// ---------- dates and names ----------
const MONS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function dLong(day){const[y,m,d]=E_().ymd(day);return`${MONS[m-1]} ${d}, ${y}`}
function dShort(day){const[,m,d]=E_().ymd(day);return`${MONS[m-1]} ${d}`}
const monthStart=day=>{const[y,m]=E_().ymd(day);return E_().dmk(y,m,1)};
function viewDay(){const R=results(),rp=ST.replay;if(rp&&rp.mode!=='present'&&rp.idx<rp.months.length)return Math.min(E_().addMonths(rp.months[rp.idx],1),R.C);return R.C}
const mm=ms=>fmtN(ms/60000);
function prest(x,D){if(ST.prefs.prestige===false)return'';const p=Math.floor(results().fn.prestigeAt(x,D).p);return`<span class="pr" title="Prestige">${p}</span>`}
const TIERW=['Premier','Second tier','Third tier','Fourth tier','Fifth tier'];
// Leagues are named by tier most of the time; the full name is kept for the league's own page and for honours.
function tierLabel(g,ti,li){const R=results(),n=R.LEAGUE_NAMES[g][ti];if(n.length<2)return TIERW[ti];
  const short=n[li].replace(/^(Christian|Country Folk|Country|Folk and Indie|Instrumental|Pop|Reflective Pop|Soundtrack|Worship) /,'').replace(/ League$/,'');return`${TIERW[ti]} · ${short}`}
// Song names link to the song page; hovering (or long-pressing) shows a small stats card. Prestige lives on song pages only.
function song(x,D,opt={}){const R=results(),B=R.B,pre=(opt.seed!=null?`<span class="sd" title="Seed">${esc(String(opt.seed))}</span>`:'')+(opt.pot?`<span class="pot" title="Pot">Pot ${opt.pot}</span>`:''),tier=opt.tier!=null?`<span class="tierm t${opt.tier}" title="${['Premier','Second tier','Third tier','Fourth tier','Fifth tier'][opt.tier]}">${['P','2','3','4','5'][opt.tier]}</span>`:'',bye=opt.bye?'<span class="bye" title="Skipped the earlier rounds">Bye</span>':'';
  if(opt.line)return`<a class="sn line" data-x="${x}" href="#song/${encodeURIComponent(B.ents[x])}">${pre}<b>${esc(B.name[x])}</b>${opt.noArt?'':`<small>${esc(B.artist[x])}</small>`}${tier}${bye}</a>`;
  return`<a class="sn" data-x="${x}" href="#song/${encodeURIComponent(B.ents[x])}"><span class="nm">${pre}<b>${esc(B.name[x])}</b>${tier}${bye}</span>${opt.noArt?'':`<small>${esc(B.artist[x])}</small>`}</a>`}
const gdot=g=>`<span class="gd" style="background:${GCOL[g]}" title="${esc(gname(g))}"></span>`;
const genreOfEnt=(x,D)=>{const R=results(),k=R.fn.genreAt(x,D-1);return k>=0?R.GEN[k]:null};

// ---------- the three ways in ----------
function startWay(mode){
  const R=results(),prev=ST.freeze&&ST.freeze.seen!=null?ST.freeze.seen:null;
  freezeNow();
  const lastM=monthStart(R.C-1);let from;
  if(mode==='start'){from=monthStart(Math.min(...Object.values(R.LAUNCH)))}
  else if(mode==='since'){from=monthStart(prev+1)}
  const months=[];if(mode!=='present')for(let m=from;m<=lastM;m=E_().addMonths(m,1))months.push(m);
  ST.replay={mode,months,idx:0,from:prev};saveSoon('replay');go('replay');window.scrollTo(0,0);
}
function waysIn(compact){
  const R=results(),prev=ST.freeze&&ST.freeze.seen!=null?ST.freeze.seen:null;
  const first=monthStart(Math.min(...Object.values(R.LAUNCH))),nMonths=(()=>{let c=0;for(let m=first;m<R.C;m=E_().addMonths(m,1))c++;return c})();
  return`<div class="grid2">
    <button type="button" class="big-choice" data-way="start"><b>Month by month from the start</b><span>From the first league in ${E_().monthLabel(first)}: ${fmtN(nMonths)} months, one summary each, and the league to explore as it stood.</span></button>
    ${prev!=null?`<button type="button" class="big-choice" data-way="since"><b>Month by month since your last import</b><span>Picks up after ${dLong(prev)}.</span></button>`:''}
    <button type="button" class="big-choice" data-way="present"><b>Jump to the present</b><span>One summary screen, then explore the league as it stands.</span></button>
  </div>`;
}
SCREENS.replay=replayScreen;

// ---------- replay: one summary per month ----------
function replayScreen(m){
  if(!ST.meta||!ST.replay){go('home');return}
  const R=results(),rp=ST.replay;
  if(rp.mode==='present'||rp.idx>=rp.months.length){presentScreen(m);return}
  const m0=rp.months[rp.idx],m1=E_().addMonths(m0,1),D=Math.min(m1,R.C),partial=m1>R.C;
  const ev=R.EV.filter(e=>e.d>=m0&&e.d<D);document.body.classList.toggle('past',D<R.C);
  m.innerHTML=`<div class="replayhead"><div><p class="kicker">Month ${rp.idx+1} of ${rp.months.length}${partial?' · so far':''}</p><h1>${E_().monthLabel(m0)}</h1></div>
    <div class="row"><button type="button" class="btn ghost small" data-rp="prev" ${rp.idx?'':'disabled'}>Previous</button><button type="button" class="btn ghost small" data-go="league">Explore the league</button><button type="button" class="btn brass small" data-rp="next">${rp.idx+1<rp.months.length?'Next month':'Finish'}</button></div></div>
    <div class="summary">${monthSummary(ev,m0,D)}</div>
    <div class="sortfoot"><button type="button" class="btn ghost small" data-rp="skip">Skip to the present</button><button type="button" class="btn brass" data-rp="next">${rp.idx+1<rp.months.length?`Next month: ${E_().monthLabel(m1)}`:'Finish'}</button></div>`;
}
function monthSummary(ev,m0,D){
  const R=results(),by=t=>ev.filter(e=>e.type===t),out=[];
  const sotm=by('sotm')[0];
  if(sotm){out.push(`<div class="card medal"><p class="kicker">Song of the Month</p><div class="podium">${sotm.top.map((x,j)=>`<div class="pod p${j+1}"><span class="md">${['Gold','Silver','Bronze'][j]}</span>${song(x,D)}</div>`).join('')}</div>
    <details><summary>Genre awards</summary><div class="list compact">${R.GEN.filter(g=>sotm.genre[g]!=null).map(g=>`<div class="item"><span>${gdot(g)} <b>The ${esc(R.SOTM_NAME[g])}</b></span>${song(sotm.genre[g],D)}</div>`).join('')}</div></details></div>`)}
  else{const live=sotmLive(m0,D);if(live.length)out.push(`<div class="card quiet leading"><p class="kicker">Song of the Month · leading so far</p><div class="list compact">${live.map((x,j)=>`<div class="item"><span class="rk">${j+1}</span>${song(x[0],D)}<span class="num">${fmtN(x[1])} plays</span></div>`).join('')}</div></div>`)}
  for(const e of by('launch'))out.push(`<div class="card"><p class="kicker">New league</p><h3>${gdot(e.g)} ${esc(gname(e.g))} kicks off</h3><p class="note">The Premier and the rest of the pyramid begin, seeded by lifetime minutes.</p></div>`);
  const trophies=[...by('masters').map(e=>[`${esc(e.name)}`,e.top,'masters']),...by('sc').map(e=>[`${esc(e.name)}`,e.top,'sc']),...by('lc').map(e=>[esc(e.label),e.top,'lc'])];
  if(trophies.length)out.push(`<div class="card"><p class="kicker">Trophies won</p><div class="list compact">${trophies.map(([lab,top,k])=>`<div class="item"><span><b>${lab}</b><small>${k==='sc'?'Laureate':'Winner'}</small></span>${song(top[0],D)}</div>`).join('')}</div></div>`);
  const seasons=by('season');
  if(seasons.length)out.push(`<div class="card"><p class="kicker">Seasons finished</p>${seasons.map(e=>`<div class="seasonend"><h3>${gdot(e.g)} ${esc(gname(e.g))}, ${esc(e.label)}</h3>
    <div class="item flat"><span><b>Premier champion</b></span>${e.champ!=null?song(e.champ,D):'<span class="note">No champion: no listening this season</span>'}</div>
    <details><summary>Promoted and relegated</summary><div class="moves">${e.up.map((u,ti)=>`<p><b>Up to ${esc(tierName(e.g,ti))}:</b> ${u.map(x=>esc(R.B.name[x])).join(', ')||'none'}</p>`).join('')}
    ${e.down.map((dn,ti)=>`<p><b>Down from ${esc(tierName(e.g,ti))}:</b> ${dn.map(x=>esc(R.B.name[x])).join(', ')||'none'}</p>`).join('')}
    <p><b>Up from the Pool:</b> ${e.fromPool.map(x=>esc(R.B.name[x])).join(', ')||'none'}</p></div></details></div>`).join('')}</div>`);
  for(const e of by('sted'))out.push(`<div class="card medal"><p class="kicker">Year's end</p><h3>${esc(e.name)}</h3><div class="list compact">${e.top.map((x,j)=>`<div class="item"><span class="rk">${j+1}</span>${song(x,D)}<span class="num">${e.weeks[j]} weeks</span></div>`).join('')}</div></div>`);
  for(const e of by('aoty'))out.push(`<div class="card"><p class="kicker">Artist of the Year ${e.year}</p><h3>${esc(e.name)}</h3><p class="note">${fmtN(e.streams)} streams this year.</p></div>`);
  for(const e of by('artist')){const a=R.AC.find(r=>r.label===e.label);out.push(`<div class="card"><p class="kicker">Artist competitions, ${esc(e.label)}</p><div class="list compact">
    <div class="item"><span><b>The Artiste Royale</b></span><span>${esc(artistName(e.royale))}</span></div><div class="item"><span><b>The Repertoire Cup</b></span><span>${esc(artistName(e.repertoire))}</span></div>
    <div class="item"><span><b>Top song</b></span>${song(e.topSong,D)}</div></div></div>`)}
  for(const e of by('poll')){const P=R.POLLS.find(p=>p.label===e.label);if(P)out.push(pollCard(P,D,5))}
  // leaders of seasons still running
  const run=R.GEN.map(g=>{const s=R.SEAS[g].filter(s=>s.a<D&&s.b>D).pop();if(!s)return null;const t=tableAt(s,0,0,D);return t.rows.length?[g,s,t]:null}).filter(Boolean);
  if(run.length)out.push(`<div class="card quiet"><p class="kicker">Top of the leagues at month's end</p><div class="list compact">${run.map(([g,s,t])=>`<div class="item"><span>${gdot(g)} <b>${esc(gname(g))}</b><small>Round ${Math.min(4,t.done+1)} of 4</small></span>${song(t.rows[0].i,D)}<span class="num">${t.done?fmtPts(t.rows[0].pts)+' pts':mm(t.rows[0].min)+' min'}</span></div>`).join('')}</div></div>`);
  if(!out.length)out.push(`<div class="card quiet"><p class="note">A quiet month: no seasons ended and no trophies were decided.</p></div>`);
  return out.join('');
}
function presentScreen(m){
  const R=results(),rp=ST.replay,from=rp&&rp.from!=null?rp.from+1:null,D=R.C;
  const ev=from==null?[]:R.EV.filter(e=>e.d>=from);
  const reigning=R.GEN.map(g=>{const s=R.SEAS[g].filter(s=>s.complete).pop();return s?[g,s]:null}).filter(Boolean);
  const lastSC=R.SC.filter(r=>r.complete).pop(),lastM=R.MAS.filter(r=>r.complete).pop(),lastSt=R.STED.filter(r=>r.complete).pop(),P=R.POLLS[R.POLLS.length-1];
  const wins=ev.filter(e=>['masters','sc','lc'].includes(e.type)),seas=ev.filter(e=>e.type==='season');
  m.innerHTML=`<div><p class="kicker">${from==null?'Your league so far':`Since ${dLong(from-1)}`}</p><h1>The present</h1><p class="lede" style="margin-top:6px">Results through ${dLong(D-1)}.</p></div>
  ${from!=null?`<div class="stats"><div class="stat"><b>${fmtN(seas.length)}</b><span>seasons finished</span></div><div class="stat"><b>${fmtN(wins.length)}</b><span>cups decided</span></div><div class="stat"><b>${fmtN(ev.filter(e=>e.type==='sotm').length)}</b><span>Songs of the Month</span></div></div>`:''}
  ${from!=null&&wins.length?(()=>{const big=wins.filter(e=>e.type!=='lc').reverse(),lc=wins.filter(e=>e.type==='lc').reverse(),row=e=>`<div class="item"><span><b>${esc(e.name||e.label)}</b></span>${song(e.top[0],D)}</div>`;
    return`<div class="card"><p class="kicker">Trophies won in that time</p>${big.length?`<div class="list compact">${big.slice(0,12).map(row).join('')}</div>`:''}${big.length>12?`<details><summary>${big.length-12} more Masters and Seasonal Cups</summary><div class="list compact">${big.slice(12).map(row).join('')}</div></details>`:''}
    ${lc.length?`<details><summary>${lc.length} League Cup${lc.length===1?'':'s'}</summary><div class="list compact">${lc.map(row).join('')}</div></details>`:''}</div>`})():''}
  <div class="card"><p class="kicker">Reigning champions</p><div class="list compact">${reigning.map(([g,s])=>`<div class="item"><span>${gdot(g)} <b>${esc(gname(g))} Premier</b><small>${esc(s.label)}</small></span>${s.empty&&s.empty[0][0]?'<span class="note">No champion</span>':song(s.res[0][0][0],D)}</div>`).join('')}</div></div>
  <div class="grid2">${lastSC?`<div class="card"><p class="kicker">Latest Laureate</p><h3>${esc(lastSC.name)}</h3>${song(lastSC.top[0],D)}</div>`:''}
  ${lastM?`<div class="card"><p class="kicker">${esc(lastM.name)}</p><h3>Champion</h3>${song(lastM.top[0],D)}</div>`:''}
  ${lastSt?`<div class="card"><p class="kicker">${esc(lastSt.name)}</p><h3>${lastSt.table[0][1]} weeks</h3>${song(lastSt.table[0][0],D)}</div>`:''}</div>
  ${P?pollCard(P,D,10):''}
  <div class="row"><button type="button" class="btn brass" data-rp="done">Explore the league</button><button type="button" class="btn ghost" data-go="home">Home</button></div>`;
}
function pollCard(P,D,n){const R=results(),i=R.POLLS.indexOf(P),prev=i>0?R.POLLS[i-1]:null;
  return`<div class="card"><p class="kicker">Rankings · ${esc(P.label)}</p><div class="list compact">${P.top.slice(0,n).map((x,j)=>`<div class="item"><span class="rk">${j+1}</span>${song(x,D)}${move(prev,x,j+1)}</div>`).join('')}</div></div>`}
function move(prev,x,r){if(!prev)return'<span class="mv"></span>';const p=prev.rank[x];if(!p)return'<span class="mv new">New</span>';if(p===r)return'<span class="mv">–</span>';return p>r?`<span class="mv up">▲${p-r}</span>`:`<span class="mv dn">▼${r-p}</span>`}
function sotmLive(m0,D){const R=results(),o=[];for(const x of R.fn.sorted){if(!genreOfEnt(x,D))continue;const s=R.fn.strm(x,m0,D);if(s>0)o.push([x,s,R.fn.mins(x,m0,D)])}return o.sort((a,b)=>(b[1]-a[1])||(b[2]-a[2])).slice(0,3)}
const fmtPts=p=>Number.isInteger(p)?String(p):p.toFixed(1);
function artistName(k){const a=results().ART.get(k);return a?a.name:k}
function tierName(g,ti){return TIERW[ti]}

// ---------- league tables as of a date ----------
function tableAt(s,ti,li,D){
  const R=results(),k=R.GEN.indexOf(s.g);
  if(s.complete&&s.b<=D){const st=s.res[ti][li];return{rows:st.map(i=>({i,pts:s.pts.get(i)||0,min:R.fn.mins(i,s.a,s.b)})),done:4,final:true}}
  const ids=s.tiers[ti][li].filter(i=>R.fn.genreAt(i,D-1)===k),L=R.fn.playLeague(ids,s.a,s.b,D);
  return{rows:L.st.map(i=>({i,pts:L.pts.get(i),min:R.fn.mins(i,s.a,Math.min(s.b,D))})),done:L.done,final:false};
}

// ---------- events ----------
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-way],[data-rp]');if(!b)return;
  if(b.dataset.way){startWay(b.dataset.way);return}
  const rp=ST.replay;if(!rp)return;
  switch(b.dataset.rp){
    case'next':if(rp.idx+1<rp.months.length){rp.idx++;LG.dir='next';saveSoon('replay');render();window.scrollTo(0,0)}else{ST.replay=null;saveSoon('replay');toast("You're up to date.");go('league')}break;
    case'prev':if(rp.idx>0){rp.idx--;LG.dir='prev';saveSoon('replay');render();window.scrollTo(0,0)}break;
    case'skip':rp.mode='present';rp.from=rp.months[rp.idx]-1;saveSoon('replay');render();window.scrollTo(0,0);break;
    case'done':ST.replay=null;saveSoon('replay');go('league');break;
  }
});

// swipe or use the arrow keys to move between months
function replayStep(dir){const rp=ST.replay;if(page()!=='replay'||!rp||rp.mode==='present'||rp.idx>=rp.months.length)return;const b=document.querySelector(`[data-rp=${dir}]`);if(b&&!b.disabled)b.click()}
(()=>{let x0=null,y0=null;document.addEventListener('touchstart',e=>{if(page()!=='replay'||e.target.closest('.swipe,.bracket,.tlbar,.tlsheet'))return;x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  document.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy))replayStep(dx<0?'next':'prev')},{passive:true})})();
document.addEventListener('keydown',e=>{if(/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement&&document.activeElement.tagName))return;if(e.key==='ArrowRight')replayStep('next');else if(e.key==='ArrowLeft')replayStep('prev')});
