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
  const name=[],artist=[],uri=[],genre=[],gseg={},gtl=[];
  ents.forEach((K,x)=>{
    const e=D.byKey.get(K),r=raw[rawIdx.get(K)]||{t:K,a:'',u:''};
    name.push(e?e.t:r.t);artist.push(e?e.a:r.a);uri.push(e?e.u:r.u);
    const gNow=e?genreOf(e):null;let tl=null;
    if(F.gline&&F.gline[K])tl=F.gline[K].map(v=>v.slice());
    else if(seen!=null&&efirst[x]<=seen)tl=[[-1e9,(F.frozenG&&F.frozenG[K])||null]];
    if(tl&&tl[tl.length-1][1]!==gNow)tl.push([E,gNow]);
    if(!tl)tl=[[-1e9,gNow]];
    gtl.push(tl);genre.push(tl[0][1]);if(tl.length>1)gseg[x]=tl.slice(1);
  });
  return{inp:{n,name,artist,genre,gseg,rows:{start,day,ms,st},lastDay:ST.meta.lastDay},ents,ent,name,artist,uri,tls,gtl,firstRaw,efirst};
}
function results(){
  if(LG.R)return LG.R;
  const B=buildInput(),R=E_().run(B.inp);R.B=B;LG.R=R;return R;
}
// Once you've seen results, the past is fixed: later sorts and merges only count from the next unseen day.
function freezeNow(){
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
function song(x,D,opt={}){const R=results(),B=R.B;return`<a class="sn" href="#song/${encodeURIComponent(B.ents[x])}"><span class="nm">${opt.noPr?'':prest(x,D)}<b>${esc(B.name[x])}</b></span>${opt.noArt?'':`<small>${esc(B.artist[x])}</small>`}</a>`}
const gdot=g=>`<span class="gd" style="background:${GCOL[g]}" title="${esc(g)}"></span>`;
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
  const ev=R.EV.filter(e=>e.d>=m0&&e.d<D);
  m.innerHTML=`<div class="replayhead"><div><p class="kicker">Month ${rp.idx+1} of ${rp.months.length}${partial?' · so far':''}</p><h1>${E_().monthLabel(m0)}</h1></div>
    <div class="row"><button type="button" class="btn ghost small" data-rp="prev" ${rp.idx?'':'disabled'}>Previous</button><button type="button" class="btn ghost small" data-go="league">Explore the league</button><button type="button" class="btn brass small" data-rp="next">${rp.idx+1<rp.months.length?'Next month':'Finish'}</button></div></div>
    ${monthSummary(ev,m0,D)}
    <div class="sortfoot"><button type="button" class="btn ghost small" data-rp="skip">Skip to the present</button><button type="button" class="btn brass" data-rp="next">${rp.idx+1<rp.months.length?`Next month: ${E_().monthLabel(m1)}`:'Finish'}</button></div>`;
}
function monthSummary(ev,m0,D){
  const R=results(),by=t=>ev.filter(e=>e.type===t),out=[];
  const sotm=by('sotm')[0];
  if(sotm){out.push(`<div class="card medal"><p class="kicker">Song of the Month</p><div class="podium">${sotm.top.map((x,j)=>`<div class="pod p${j+1}"><span class="md">${['Gold','Silver','Bronze'][j]}</span>${song(x,D)}</div>`).join('')}</div>
    <details><summary>Genre awards</summary><div class="list compact">${R.GEN.filter(g=>sotm.genre[g]!=null).map(g=>`<div class="item"><span>${gdot(g)} <b>The ${esc(R.SOTM_NAME[g])}</b></span>${song(sotm.genre[g],D)}</div>`).join('')}</div></details></div>`)}
  else{const live=sotmLive(m0,D);if(live.length)out.push(`<div class="card quiet"><p class="kicker">Song of the Month, so far</p><div class="list compact">${live.map((x,j)=>`<div class="item"><span class="rk">${j+1}</span>${song(x[0],D)}<span class="num">${fmtN(x[1])} plays</span></div>`).join('')}</div></div>`)}
  for(const e of by('launch'))out.push(`<div class="card"><p class="kicker">New league</p><h3>${gdot(e.g)} ${esc(e.g)} kicks off</h3><p class="note">The ${esc(R.LEAGUE_NAMES[e.g][0][0])} and the rest of the pyramid begin, seeded by lifetime minutes.</p></div>`);
  const trophies=[...by('masters').map(e=>[`${esc(e.name)}`,e.top,'masters']),...by('sc').map(e=>[`${esc(e.name)}`,e.top,'sc']),...by('lc').map(e=>[esc(e.label),e.top,'lc'])];
  if(trophies.length)out.push(`<div class="card"><p class="kicker">Trophies won</p><div class="list compact">${trophies.map(([lab,top,k])=>`<div class="item"><span><b>${lab}</b><small>${k==='sc'?'Laureate':'Winner'}</small></span>${song(top[0],D)}</div>`).join('')}</div></div>`);
  const seasons=by('season');
  if(seasons.length)out.push(`<div class="card"><p class="kicker">Seasons finished</p>${seasons.map(e=>`<div class="seasonend"><h3>${gdot(e.g)} ${esc(e.g)}, ${esc(e.label)}</h3>
    <div class="item flat"><span><b>Champion of the ${esc(R.LEAGUE_NAMES[e.g][0][0])}</b></span>${song(e.champ,D)}</div>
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
  if(run.length)out.push(`<div class="card quiet"><p class="kicker">Top of the leagues at month's end</p><div class="list compact">${run.map(([g,s,t])=>`<div class="item"><span>${gdot(g)} <b>${esc(g)}</b><small>Round ${Math.min(4,t.done+1)} of 4</small></span>${song(t.rows[0].i,D)}<span class="num">${t.done?fmtPts(t.rows[0].pts)+' pts':mm(t.rows[0].min)+' min'}</span></div>`).join('')}</div></div>`);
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
  <div class="card"><p class="kicker">Reigning champions</p><div class="list compact">${reigning.map(([g,s])=>`<div class="item"><span>${gdot(g)} <b>${esc(R.LEAGUE_NAMES[g][0][0])}</b><small>${esc(s.label)}</small></span>${song(s.res[0][0][0],D)}</div>`).join('')}</div></div>
  <div class="grid2">${lastSC?`<div class="card"><p class="kicker">Latest Laureate</p><h3>${esc(lastSC.name)}</h3>${song(lastSC.top[0],D)}</div>`:''}
  ${lastM?`<div class="card"><p class="kicker">${esc(lastM.name)}</p><h3>Champion</h3>${song(lastM.top[0],D)}</div>`:''}
  ${lastSt?`<div class="card"><p class="kicker">${esc(lastSt.name)}</p><h3>${lastSt.table[0][1]} weeks</h3>${song(lastSt.table[0][0],D)}</div>`:''}</div>
  ${P?pollCard(P,D,10):''}
  <div class="row"><button type="button" class="btn brass" data-rp="done">Explore the league</button><button type="button" class="btn ghost" data-go="home">Home</button></div>`;
}
function pollCard(P,D,n){const R=results(),i=R.POLLS.indexOf(P),prev=i>0?R.POLLS[i-1]:null;
  return`<div class="card"><p class="kicker">${P.final?'Final Rankings':'Rankings'}, ${esc(P.label)}</p><div class="list compact">${P.top.slice(0,n).map((x,j)=>`<div class="item"><span class="rk">${j+1}</span>${song(x,D)}${move(prev,x,j+1)}</div>`).join('')}</div></div>`}
function move(prev,x,r){if(!prev)return'<span class="mv"></span>';const p=prev.rank[x];if(!p)return'<span class="mv new">New</span>';if(p===r)return'<span class="mv">–</span>';return p>r?`<span class="mv up">▲${p-r}</span>`:`<span class="mv dn">▼${r-p}</span>`}
function sotmLive(m0,D){const R=results(),o=[];for(const x of R.fn.sorted){if(!genreOfEnt(x,D))continue;const s=R.fn.strm(x,m0,D);if(s>0)o.push([x,s,R.fn.mins(x,m0,D)])}return o.sort((a,b)=>(b[1]-a[1])||(b[2]-a[2])).slice(0,3)}
const fmtPts=p=>Number.isInteger(p)?String(p):p.toFixed(1);
function artistName(k){const a=results().ART.get(k);return a?a.name:k}
function tierName(g,ti){const n=results().LEAGUE_NAMES[g][ti];return n.length>1?n.map(x=>x.replace(new RegExp('^'+g.replace('/','.*')+' (and Indie )?'),'')).join(', '):n[0]}

// ---------- league tables as of a date ----------
function tableAt(s,ti,li,D){
  const R=results(),k=R.GEN.indexOf(s.g);
  if(s.complete&&s.b<=D){const st=s.res[ti][li];return{rows:st.map(i=>({i,pts:s.pts.get(i)||0,min:R.fn.mins(i,s.a,s.b)})),done:4,final:true}}
  const ids=s.tiers[ti][li].filter(i=>R.fn.genreAt(i,D-1)===k),L=R.fn.playLeague(ids,s.a,s.b,D);
  return{rows:L.st.map(i=>({i,pts:L.pts.get(i),min:R.fn.mins(i,s.a,Math.min(s.b,D))})),done:L.done,final:false};
}

// ---------- explore pages ----------
// Wraps every league page: sorting gate, the replay banner and the "as of" line.
function explore(m,kicker,title,body){
  if(!ST.meta){go('home');return}
  if(backlog().length){m.innerHTML=`<div class="card"><h2>Sort first</h2><p class="note" style="margin:6px 0 12px">The league opens once every eligible song has a genre.</p><button type="button" class="btn brass" data-go="sort">Go to sorting</button></div>`;return}
  if(unseen()&&!ST.replay){m.innerHTML=`<div><p class="kicker">New results</p><h1>How do you want to see them?</h1></div>${waysIn()}`;return}
  const R=results(),D=viewDay(),rp=ST.replay,inReplay=rp&&rp.mode!=='present'&&rp.idx<rp.months.length;
  m.innerHTML=`${inReplay?`<div class="banner"><span>Viewing the league as it stood at the end of <b>${E_().monthLabel(rp.months[rp.idx])}</b>.</span><button type="button" class="btn ghost small" data-go="replay">Back to the month</button></div>`:''}
  <div><p class="kicker">${kicker?esc(kicker)+' · ':''}As of ${dLong(D-1)}</p><h1>${title}</h1></div><div id="lgBody" class="lgbody">${body(D,R)}</div>`;
}
const firstGenre=()=>{const R=results();return R.GEN.slice().sort((a,b)=>(R.LAUNCH[a]||1e9)-(R.LAUNCH[b]||1e9))[0]};
SCREENS.league=m=>{const g=param();if(g&&results().GEN.includes(g)){LG.g=g;explore(m,'Leagues',esc(g),D=>leaguesTab(D))}else explore(m,'','The League',D=>overviewPage(D))};
SCREENS.cup=m=>{const R=results(),g=R.GEN.includes(param())?param():firstGenre();explore(m,'Cups',esc(R.cupName(g)),D=>cupPage(g,D))};
SCREENS.seasonal=m=>explore(m,'Cups','The Seasonal Cups',D=>seasonalPage(D));
SCREENS.masters=m=>explore(m,'Cups','The Masters',D=>mastersPage(D));
SCREENS.awards=m=>{const p=param()||'sotm',T={sotm:'Song of the Month',stedefast:'The Stedefast',artists:'Artist competitions',aoty:'Artist of the Year'};explore(m,'Awards',T[p]||T.sotm,D=>({sotm:sotmPage,stedefast:stedefastPage,artists:artistsPage,aoty:aotyPage}[p]||sotmPage)(D))};
SCREENS.rankings=m=>explore(m,'','Rankings',D=>rankingsTab(D));
function drawTab(D){const el=$('#lgBody');if(!el)return;el.innerHTML=page()==='rankings'?rankingsTab(D):leaguesTab(D)}
function genreChips(cur,to){const R=results();return`<div class="chips">${R.GEN.map(x=>`<a class="chip" href="#${to}/${encodeURIComponent(x)}" aria-pressed="${x===cur}">${gdot(x)} ${esc(x)}</a>`).join('')}</div>`}
function leaguesTab(D){
  const R=results(),g=LG.g,k=R.GEN.indexOf(g);
  const chips=genreChips(g,'league');
  const s=R.SEAS[g].filter(s=>s.a<D).pop();
  if(!s){const L=R.LAUNCH[g];return chips+`<div class="card quiet"><p class="note">${L?`The ${esc(g)} leagues start in ${E_().monthLabel(L)}, once there are enough songs to fill them.`:`The ${esc(g)} leagues haven't started yet: there aren't enough ${esc(g)} songs to fill them.`}</p></div>`}
  const cfg=E_().PRC[g],c=R.fn.cuts(s.a,s.b,4),final=s.complete&&s.b<=D;
  const done=final?4:c.slice(1).filter(x=>x<=D).length;
  const up=final?new Set([].concat(...s.moves.up)):null,down=final?new Set([].concat(...s.moves.down)):null;
  const tiers=s.tiers.map((tier,ti)=>{
    const tbls=tier.map((_,li)=>{const t=tableAt(s,ti,li,D),nm=R.LEAGUE_NAMES[g][ti][li];
      const a=ti>0?cfg[ti-1].a:0,cc=ti>0?cfg[ti-1].c:0,r=cfg[ti].r,N=t.rows.length;
      return`<div class="tblwrap"><h4>${esc(nm)}</h4><table class="tbl"><thead><tr><th>#</th><th>Song</th><th class="n">Pts</th><th class="n">Min</th></tr></thead><tbody>${t.rows.map((row,p)=>{
        let cls='';if(final){if(up.has(row.i))cls='up';else if(down.has(row.i))cls='dn'}else{if(p<a)cls='up';else if(p<a+cc)cls='po';else if(p>=N-r)cls='dn'}
        if(ti===0&&p===0&&final)cls='champ';
        return`<tr class="${cls}"><td class="rk">${p+1}</td><td>${song(row.i,D)}</td><td class="n">${fmtPts(row.pts)}</td><td class="n">${mm(row.min)}</td></tr>`}).join('')}</tbody></table></div>`}).join('');
    const label=tier.length>1?`${['Tier 1','Tier 2','Tier 3','Tier 4'][ti]}: ${tier.length} leagues`:R.LEAGUE_NAMES[g][ti][0];
    return ti<2?`<section class="tier">${tbls}</section>`:`<details class="tier"><summary>${esc(label)}</summary>${tbls}</details>`;
  }).join('');
  // the Pool
  const inL=new Set([].concat(...s.tiers.map(t=>[].concat(...t)))),upN=cfg[cfg.length-1].a,end=Math.min(s.b,D);
  const pool=[];for(const x of R.fn.sorted){if(inL.has(x)||R.fn.first[x]>=end||R.fn.genreAt(x,end-1)!==k)continue;const v=R.fn.mins(x,s.a,end);if(v>0)pool.push([x,v])}
  pool.sort((a,b)=>b[1]-a[1]);
  const poolCard=`<details class="card quiet"><summary><b>The Pool</b> · top ${upN} by minutes go up</summary><div class="list compact">${pool.slice(0,upN+5).map(([x,v],j)=>`<div class="item ${j<upN?'upi':''}"><span class="rk">${j+1}</span>${song(x,D)}<span class="num">${mm(v)} min</span></div>`).join('')||'<p class="note" style="padding:10px">No Pool minutes yet.</p>'}</div></details>`;
  return chips+`<div class="card"><div class="sortfoot"><div><p class="kicker">${esc(g)} · ${esc(s.label)}</p><h3>${final?'Final tables':`Round ${Math.min(4,done+1)} of 4`}</h3></div>
    <p class="note">${final?`Ended ${dLong(s.b-1)}`:`${done} of 4 rounds played · season ends ${dLong(s.b-1)}`}</p></div>
    <p class="note legend"><span class="lk up"></span>Going up <span class="lk po"></span>Play-in <span class="lk dn"></span>Going down</p>${tiers}</div>
    ${poolCard}${lcStatus(s,D)}${lcHistory(g,D)}`;
}
function matchRow(mt,w,D,label){
  const R=results(),end=Math.min(w[1],D),decided=w[1]<=D&&mt.win!=null;
  const vx=R.fn.mins(mt.x,w[0],end),vy=mt.y==null?0:R.fn.mins(mt.y,w[0],end);
  const cls=i=>decided?(mt.win===i?'w':'l'):'';
  return`<div class="match">${label?`<span class="mlab">${label}</span>`:''}<div class="${cls(mt.x)}">${song(mt.x,D)}<span class="num">${mm(vx)}</span></div>${mt.y==null?'<div class="l"><span class="note">Bye</span></div>':`<div class="${cls(mt.y)}">${song(mt.y,D)}<span class="num">${mm(vy)}</span></div>`}</div>`;
}
function roundBlock(r,D,open){
  const R=results(),live=r.w[1]>D,head=`${esc(r.label)} · ${dShort(r.w[0])}–${dShort(r.w[1]-1)}${live?' · in progress':''}`;
  let body='';
  if(r.kind==='heats'){body=`<div class="heats">${r.h.map((h,j)=>{const end=Math.min(r.w[1],D),order=live||!r.ranked?h.slice().sort((a,b)=>R.fn.mins(b,r.w[0],end)-R.fn.mins(a,r.w[0],end)):r.ranked[j];
    return`<div class="heat"><p class="kicker">Heat ${j+1}</p>${order.map((x,p)=>`<div class="hrow">${song(x,D)}<span class="num">${mm(R.fn.mins(x,r.w[0],end))}</span></div>`).join('')}</div>`}).join('')}</div>`}
  else body=`<div class="matches">${r.m.map(mt=>matchRow(mt,r.w,D,mt.third?'Third place':'')).join('')}</div>`;
  return`<details class="round" ${open?'open':''}><summary>${head}</summary>${body}<p class="note">Minutes during the round${live?' so far':''}. Ties go to the longer window, one week back at a time.</p></details>`;
}
function lcCard(s,D){
  const R=results(),lc=s.lc;if(!lc)return'';
  const rounds=lc.rounds.filter(r=>r.w[0]<D),won=lc.top&&s.b<=D;
  const head=won?`<div class="item flat"><span><b>Winner</b></span>${song(lc.top[0],D)}</div><div class="item flat"><span><b>Runner-up</b></span>${song(lc.top[1],D)}</div>`:'';
  return`<div class="card"><p class="kicker">${esc(R.cupName(s.g))} · ${esc(s.label)}</p><h3>${won?'Final result':rounds.length?esc(rounds[rounds.length-1].label):'Not started'}</h3>${head}
    ${rounds.slice().reverse().map((r,j)=>roundBlock(r,D,j===0&&!won)).join('')}</div>`;
}
function lcStatus(s,D){const R=results(),lc=s.lc;if(!lc)return'';const rounds=lc.rounds.filter(r=>r.w[0]<D),won=lc.top&&s.b<=D;
  return`<a class="card linkcard" href="#cup/${encodeURIComponent(s.g)}"><span>${trophySVG('leaguecup',{color:GCOL[s.g],size:44})}</span><span><p class="kicker">${esc(R.cupName(s.g))} · ${esc(s.label)}</p><b>${won?'Won by '+esc(R.B.name[lc.top[0]]):rounds.length?esc(rounds[rounds.length-1].label)+(rounds[rounds.length-1].w[1]>D?' in progress':''):'Not started'}</b></span><span class="go">›</span></a>`}
function cupPage(g,D){const R=results(),chips=genreChips(g,'cup'),s=R.SEAS[g].filter(s=>s.a<D).pop();
  if(!s)return chips+`<div class="card quiet"><p class="note">The ${esc(R.cupName(g))} starts with the first ${esc(g)} league season${R.LAUNCH[g]?`, in ${E_().monthLabel(R.LAUNCH[g])}`:''}.</p></div>`;
  return chips+lcCard(s,D)+lcHistory(g,D,true)}
function lcHistory(g,D,open){const R=results(),l=R.SEAS[g].filter(s=>s.lc&&s.lc.top&&s.b<=D).reverse();if(!l.length)return'';
  return`<details class="card quiet" ${open?'open':''}><summary><b>Past champions</b></summary><table class="tbl"><thead><tr><th>Season</th><th>League champion</th><th>${esc(R.cupName(g))}</th></tr></thead><tbody>${l.map(s=>`<tr><td>${esc(s.label)}</td><td>${s.res?song(s.res[0][0][0],D):''}</td><td>${song(s.lc.top[0],D)}</td></tr>`).join('')}</tbody></table></details>`}

function seasonalPage(D){
  const R=results(),out=[];
  const sc=R.SC.filter(r=>r.a<D).pop();
  if(!sc)out.push(`<div class="card quiet"><p class="note">${R.crossStart?`The Seasonal Cups begin in ${E_().monthLabel(R.crossStart)}, once every genre's leagues are running.`:`The Seasonal Cups begin once every genre's leagues are running.`}</p></div>`);
  else out.push(scCard(sc,D));
  const past=R.SC.filter(r=>r.complete&&r.b<=D).reverse();
  if(past.length)out.push(`<details class="card quiet" open><summary><b>Laureates</b></summary><div class="list compact">${past.map(r=>`<div class="item"><span><b>${esc(r.name)}</b></span>${song(r.top[0],D)}</div>`).join('')}</div></details>`);
  return out.join('');
}
function mastersPage(D){
  const R=results(),out=[];
  const ma=R.MAS.filter(r=>r.start<D&&r.stage!=='Qualifying').pop();
  if(ma)out.push(mastersCard(ma,D));
  const nx=R.MAS.find(r=>r.start>=D||r.stage==='Qualifying');
  if(nx){const q=nx.order.filter(i=>nx.when.get(i)<=D);if(q.length)out.push(`<details class="card quiet"><summary><b>Qualified for ${esc(nx.name)}</b> · ${q.length} of 80 so far</summary><div class="list compact">${q.map(i=>`<div class="item">${song(i,D)}<small class="route">${esc(nx.route.get(i))}</small></div>`).join('')}</div></details>`)}
  const pm=R.MAS.filter(r=>r.complete&&r.end<=D).reverse();
  if(!ma&&!R.MAS.some(r=>r.start<D))out.push(`<div class="card quiet"><p class="note">The Masters starts once four Seasonal Cups have run over a full year${R.MAS.length?`: the first is ${esc(R.MAS[0].name)}`:''}.</p></div>`);
  if(pm.length)out.push(`<details class="card quiet" open><summary><b>Masters champions</b></summary><div class="list compact">${pm.map(r=>`<div class="item"><span><b>${esc(r.name)}</b></span>${song(r.top[0],D)}</div>`).join('')}</div></details>`);
  return out.join('');
}
function scCard(r,D){
  const R=results(),w=r.windows,won=r.complete&&r.b<=D;let body='',stage;
  if(!w||D<=w.w1[1]){stage='Stage 1: consistency';const a=r.a,e=Math.min(D,w?w.w1[1]:D);
    const ord=r.Q.slice().sort((x,y)=>(R.fn.days(y,a,e)-R.fn.days(x,a,e))||(R.fn.strm(y,a,e)-R.fn.strm(x,a,e))||(R.fn.mins(y,a,e)-R.fn.mins(x,a,e)));
    body=`<p class="note">All 64 ranked by days played; the top 40 go through.</p><table class="tbl"><thead><tr><th>#</th><th>Song</th><th class="n">Days</th><th class="n">Plays</th></tr></thead><tbody>${ord.map((x,j)=>`<tr class="${j<40?'':'out'}"><td class="rk">${j+1}</td><td>${song(x,D)}<small class="route">${esc(r.route.get(x)||'')}</small></td><td class="n">${R.fn.days(x,a,e)}</td><td class="n">${R.fn.strm(x,a,e)}</td></tr>${j===39?'<tr class="cut"><td colspan="4">Cut line</td></tr>':''}`).join('')}</tbody></table>`}
  else if(D<=w.w2[1]){stage='Stage 2: groups, by streams';const[a]=w.w2,e=D;
    body=`<div class="heats">${groupsLive(r,a,e,D)}</div><p class="note">Group winners go to the round of 16; 2nd and 3rd go to the first knockout round.</p>`}
  else{stage=won?'Final result':'Knockout';body=r.rounds.filter(x=>x.w[0]<D).reverse().map((x,j)=>roundBlock(x,D,j===0&&!won)).join('')}
  return`<div class="card"><p class="kicker">${esc(r.name)}</p><h3>${esc(stage)}</h3>${won?`<div class="item flat"><span><b>Laureate</b></span>${song(r.top[0],D)}</div><div class="item flat"><span><b>Runner-up</b></span>${song(r.top[1],D)}</div>`:''}${body}</div>`;
}
function groupsLive(r,a,e,D){const R=results(),gk=x=>[R.fn.strm(x,a,e),R.fn.days(x,a,e),R.fn.mins(x,a,e)];
  const groups=[];const top=r.stage1.slice(0,40);for(let g=0;g<8;g++)groups.push([]);top.forEach((x,k)=>{const row=Math.floor(k/8),c=k%8;groups[row%2===0?c:7-c].push(x)});
  return groups.map((gp,j)=>{const o=gp.slice().sort((x,y)=>{const X=gk(x),Y=gk(y);return(Y[0]-X[0])||(Y[1]-X[1])||(Y[2]-X[2])});
    return`<div class="heat"><p class="kicker">Group ${'ABCDEFGH'[j]}</p>${o.map((x,p)=>`<div class="hrow ${p<3?'':'out'}">${song(x,D)}<span class="num">${R.fn.strm(x,a,e)}</span></div>`).join('')}</div>`}).join('')}
function mastersCard(r,D){
  const R=results(),won=r.complete&&r.end<=D;let body;
  if(!r.lp||D<=r.lp[1]){const[a]=r.lp||[r.start],e=Math.min(D,r.lp?r.lp[1]:D),scw=r.order.filter(i=>r.tier.get(i)===0);
    const rest=r.order.filter(i=>r.tier.get(i)!==0).sort((x,y)=>R.fn.mins(y,a,e)-R.fn.mins(x,a,e)),cut=48-scw.length;
    body=`<p class="note">League phase: the 4 Laureates skip it, and the top ${cut} by minutes over December and January join them.</p><table class="tbl"><tbody>${rest.map((x,j)=>`<tr class="${j<cut?'':'out'}"><td class="rk">${j+1}</td><td>${song(x,D)}</td><td class="n">${mm(R.fn.mins(x,a,e))}</td></tr>${j===cut-1?'<tr class="cut"><td colspan="3">Cut line</td></tr>':''}`).join('')}</tbody></table>`}
  else body=r.rounds.filter(x=>x.w[0]<D).reverse().map((x,j)=>mastersRound(x,D,j===0&&!won)).join('');
  return`<div class="card masters"><p class="kicker">${esc(r.name)}</p><h3>${won?'Champion':(!r.lp||D<=r.lp[1])?'League phase':esc((r.rounds.filter(x=>x.w[0]<D).pop()||{label:'Knockout'}).label)}</h3>${won?`<div class="item flat"><span><b>Champion</b></span>${song(r.top[0],D)}</div>`:''}${body}</div>`;
}
function mastersRound(r,D,open){const R=results(),live=r.w[1]>D,end=Math.min(r.w[1],D);
  const cat=(x,y)=>{const f=[R.fn.mins,R.fn.days,R.fn.peak];return f.map(fn=>[fn(x,r.w[0],end),fn(y,r.w[0],end)])};
  return`<details class="round" ${open?'open':''}><summary>${esc(r.label)} · ${dShort(r.w[0])}–${dShort(r.w[1]-1)}${live?' · in progress':''}</summary><div class="matches">${r.m.map(mt=>{const c=cat(mt.x,mt.y),dec=!live&&mt.win!=null;
    return`<div class="match">${mt.third?'<span class="mlab">Third place</span>':''}<div class="${dec?(mt.win===mt.x?'w':'l'):''}">${song(mt.x,D)}<span class="num">${mm(c[0][0])} · ${c[1][0]}d · ${mm(c[2][0])}</span></div><div class="${dec?(mt.win===mt.y?'w':'l'):''}">${song(mt.y,D)}<span class="num">${mm(c[0][1])} · ${c[1][1]}d · ${mm(c[2][1])}</span></div></div>`}).join('')}</div><p class="note">Best of three: minutes, days played, biggest single day.</p></details>`}

function sotmPage(D){
  const R=results(),out=[];
  const last=R.SOTM.filter(r=>r.complete&&r.b<=D).pop(),cur=R.SOTM.find(r=>r.a<D&&r.b>D);
  if(last)out.push(`<div class="card medal"><p class="kicker">Song of the Month, ${esc(last.label)}</p><div class="podium">${last.top.map((x,j)=>`<div class="pod p${j+1}"><span class="md">${['Gold','Silver','Bronze'][j]}</span>${song(x,D)}</div>`).join('')}</div>
    <details><summary>Genre awards</summary><div class="list compact">${R.GEN.filter(g=>last.genre[g]!=null).map(g=>`<div class="item"><span>${gdot(g)} <b>The ${esc(R.SOTM_NAME[g])}</b></span>${song(last.genre[g],D)}</div>`).join('')}</div></details></div>`);
  if(cur){const live=sotmLive(cur.a,D);if(live.length)out.unshift(`<div class="card quiet"><p class="kicker">${esc(cur.label)} so far</p><div class="list compact">${live.map((x,j)=>`<div class="item"><span class="rk">${j+1}</span>${song(x[0],D)}<span class="num">${fmtN(x[1])} plays</span></div>`).join('')}</div></div>`)}
  const past=R.SOTM.filter(r=>r.complete&&r.b<=D).reverse();
  if(past.length)out.push(`<details class="card quiet"><summary><b>Every Gold Song of the Month</b></summary><div class="list compact">${past.map(r=>`<div class="item"><span><b>${esc(r.label)}</b></span>${song(r.top[0],D)}</div>`).join('')}</div></details>`);
  return out.join('');
}
function stedefastPage(D){
  const R=results(),out=[];
  const Y=E_().ymd(D-1),yr=Y[1]===12?Y[0]+1:Y[0],a=E_().dmk(yr-1,12,1);
  const st=[];for(const x of R.fn.sorted){if(!genreOfEnt(x,D))continue;const w=R.fn.weeks(x,a,D);if(w)st.push([x,w,R.fn.strm(x,a,D)])}
  st.sort((p,q)=>(q[1]-p[1])||(q[2]-p[2]));
  out.push(`<div class="card"><p class="kicker">The Stedefast ${yr}</p><h3>Most weeks played</h3><div class="list compact">${st.slice(0,10).map(([x,w],j)=>`<div class="item"><span class="rk">${j+1}</span>${song(x,D)}<span class="num">${w} wk</span></div>`).join('')}</div>
    ${(()=>{const p=R.STED.filter(r=>r.complete&&r.b<=D).reverse();return p.length?`<details><summary>Past winners</summary><div class="list compact">${p.map(r=>`<div class="item"><span><b>${r.year}</b></span>${song(r.table[0][0],D)}<span class="num">${r.table[0][1]} wk</span></div>`).join('')}</div></details>`:''})()}</div>`);
  return out.join('');
}
function artistsPage(D){
  const R=results(),out=[];
  const ac=R.AC.filter(r=>r.a<D&&r.squads).pop();
  if(ac){const sc=ac.b<=D?ac:Object.assign({},ac,R.fn.scoreArtists(ac,D));
    out.push(`<div class="card"><p class="kicker">Artist competitions · ${esc(ac.label)}${ac.b<=D?'':` · ${sc.rounds} of 4 rounds`}</p>
      <div class="grid2"><div><h3>The Artiste Royale</h3><table class="tbl"><tbody>${sc.royale.map((k,j)=>`<tr><td class="rk">${j+1}</td><td><a href="#artist/${encodeURIComponent(k)}"><b>${esc(artistName(k))}</b></a><small>${ac.squads.get(k).map(x=>esc(R.B.name[x])).join(' · ')}</small></td><td class="n">${fmtPts(sc.royalePts.get(k))}</td></tr>`).join('')}</tbody></table></div>
      <div><h3>The Repertoire Cup</h3><table class="tbl"><tbody>${sc.repertoire.map((k,j)=>`<tr><td class="rk">${j+1}</td><td><a href="#artist/${encodeURIComponent(k)}"><b>${esc(artistName(k))}</b></a><small>${fmtN(sc.repCount.get(k))} songs at 3+ plays</small></td><td class="n">${fmtPts(sc.repPts.get(k))}</td></tr>`).join('')}</tbody></table></div></div></div>`)}
  const pa=R.AC.filter(r=>r.complete&&r.b<=D&&r.royale).reverse();
  if(pa.length)out.push(`<details class="card quiet"><summary><b>Past artist champions</b></summary><table class="tbl"><thead><tr><th>Season</th><th>Artiste Royale</th><th>Repertoire Cup</th></tr></thead><tbody>${pa.map(r=>`<tr><td>${esc(r.label)}</td><td>${esc(artistName(r.royale[0]))}</td><td>${esc(artistName(r.repertoire[0]))}</td></tr>`).join('')}</tbody></table></details>`);
  if(!ac)out.push(`<div class="card quiet"><p class="note">The artist competitions start in ${R.AC[0]?esc(R.AC[0].label):'the second season of your history'}.</p></div>`);
  return out.join('');
}
function aotyPage(D){
  const R=results(),out=[];
  const Y=E_().ymd(D-1),yr=Y[1]===12?Y[0]+1:Y[0],a=E_().dmk(yr-1,12,1);
  const live=[...R.ART].map(([k,ar])=>[k,ar.songs.reduce((s,i)=>s+(genreOfEnt(i,D)?R.fn.strm(i,a,D):0),0)]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]).slice(0,10);
  out.push(`<div class="card"><p class="kicker">Artist of the Year ${yr} so far</p><table class="tbl"><tbody>${live.map(([k,v],j)=>`<tr><td class="rk">${j+1}</td><td><a href="#artist/${encodeURIComponent(k)}"><b>${esc(artistName(k))}</b></a></td><td class="n">${fmtN(v)} plays</td></tr>`).join('')}</tbody></table></div>`);
  const ay=R.AOTY.filter(r=>r.complete&&E_().dmk(r.year,12,1)<=D).reverse();
  if(ay.length)out.push(`<details class="card quiet" open><summary><b>Past winners</b></summary><div class="list compact">${ay.map(r=>`<div class="item"><span><b>${r.year}</b></span><span>${esc(r.table[0].name)}</span><span class="num">${fmtN(r.table[0].streams)} plays</span></div>`).join('')}</div></details>`);
  return out.join('');
}
function rankingsTab(D){
  const R=results(),polls=R.POLLS.filter(p=>p.d<=D);
  if(!polls.length)return`<div class="card quiet"><p class="note">The first Rankings come out at the end of the first season.</p></div>`;
  let P=polls.find(p=>p.label===LG.poll)||polls[polls.length-1];const i=R.POLLS.indexOf(P),prev=i>0?R.POLLS[i-1]:null;
  const next=E_().addMonths(polls[polls.length-1].d,3);
  return`<div class="card"><div class="sortfoot"><div><p class="kicker">${P.final?'Final Rankings':'Rankings'}</p><h3>${esc(P.label)}</h3></div>
    <select class="sel" id="pollSel" aria-label="Choose a poll">${polls.slice().reverse().map(p=>`<option ${p===P?'selected':''}>${esc(p.label)}</option>`).join('')}</select></div>
    <p class="note" style="margin:6px 0 10px">By prestige, from lifetime minutes (60%) and weeks played (40%). Next poll ${dLong(next)}.</p>
    <table class="tbl"><thead><tr><th>#</th><th>Song</th><th class="n">Move</th></tr></thead><tbody>${P.top.map((x,j)=>`<tr><td class="rk">${j+1}</td><td>${song(x,P.d)}</td><td class="n">${move(prev,x,j+1)}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- events ----------
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-way],[data-rp]');if(!b)return;
  if(b.dataset.way){startWay(b.dataset.way);return}
  const rp=ST.replay;if(!rp)return;
  switch(b.dataset.rp){
    case'next':if(rp.idx+1<rp.months.length){rp.idx++;saveSoon('replay');render();window.scrollTo(0,0)}else{ST.replay=null;saveSoon('replay');toast("You're up to date.");go('league')}break;
    case'prev':if(rp.idx>0){rp.idx--;saveSoon('replay');render();window.scrollTo(0,0)}break;
    case'skip':rp.mode='present';rp.from=rp.months[rp.idx]-1;saveSoon('replay');render();window.scrollTo(0,0);break;
    case'done':ST.replay=null;saveSoon('replay');go('league');break;
  }
});
document.addEventListener('change',e=>{if(e.target.id==='pollSel'){LG.poll=e.target.value;drawTab(viewDay())}});
