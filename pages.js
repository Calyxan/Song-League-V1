/* Song League, stage 3: menus, the where-am-I timeline, song and artist pages, the record book and the trophy room.
   Loaded after league.js. */

// ---------- header menus ----------
function buildMenus(){
  const gl=(to)=>GENRES.map(g=>`<a href="#${to}/${encodeURIComponent(g)}"><span class="gd" style="background:${GCOL[g]}"></span>${esc(g)}</a>`).join('');
  $('#ddLeagues').innerHTML=`<a href="#league" class="strong">Overview</a><div class="ddgrid">${gl('league')}</div>`;
  $('#ddCups').innerHTML=`<a href="#masters" class="strong">The Masters</a><a href="#seasonal" class="strong">The Seasonal Cups</a><p class="ddh">League Cups</p><div class="ddgrid">${gl('cup')}</div>`;
  $('#ddAwards').innerHTML=`<a href="#awards/sotm">Song of the Month</a><a href="#awards/stedefast">The Stedefast</a><a href="#awards/artists">Artist competitions</a><a href="#awards/aoty">Artist of the Year</a>`;
  $('#ddMore').innerHTML=`<a href="#home">Home</a><a href="#records">Record book</a><a href="#trophies">Trophy room</a><hr><a href="#sort">Sort</a><a href="#library">Library</a><a href="#import">Import</a><a href="#settings">Settings</a>`;
}
function closeMenus(except){document.querySelectorAll('.nav .dd.open').forEach(d=>{if(d!==except){d.classList.remove('open');d.querySelector('.ddb').setAttribute('aria-expanded','false')}})}
document.addEventListener('click',e=>{
  const b=e.target.closest('.ddb');
  if(b){const d=b.parentElement,open=!d.classList.contains('open');closeMenus(d);d.classList.toggle('open',open);b.setAttribute('aria-expanded',String(open));return}
  if(e.target.closest('.ddp a')){closeMenus();return}
  if(!e.target.closest('.dd'))closeMenus();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()});
buildMenus();

// ---------- where-am-I timeline ----------
function yearOf(D){const[y,m]=E_().ymd(D-1);const Y=m===12?y+1:y;return[E_().dmk(Y-1,12,1),E_().dmk(Y,12,1),Y]}
function whatsOn(D){
  const R=results(),[ys,ye]=yearOf(D),pct=d=>Math.max(0,Math.min(100,100*(d-ys)/(ye-ys))),rows=[];
  const span=(a,b,o={})=>({a:pct(a),b:pct(b),f:pct(Math.min(Math.max(D,a),b)),ticks:(o.ticks||[]).map(pct),done:o.done});
  const three=R.GEN.filter(g=>R.SETUP[g][0]===3&&R.SEAS[g].some(s=>s.a<D&&s.b>=D)),six=R.GEN.filter(g=>R.SETUP[g][0]===6&&R.SEAS[g].some(s=>s.a<D&&s.b>=D));
  for(const[gs,lab]of[[three,'Leagues'],[six,'Leagues']]){if(!gs.length)continue;const s=R.SEAS[gs[0]].find(s=>s.a<D&&s.b>=D),c=R.fn.cuts(s.a,s.b,4),done=c.slice(1).filter(x=>x<=D).length;
    rows.push({lab,sub:gs.length>3?`${gs.length} genres`:gs.map(g=>R.LETTER[g]).join(', '),href:`#league/${encodeURIComponent(gs[0])}`,...span(s.a,s.b,{ticks:c.slice(1,4)}),st:done>=4?`Season finished ${dShort(s.b-1)}`:`Round ${done+1} of 4 · ends ${dShort(s.b-1)}`})}
  const lcs=R.GEN.map(g=>R.SEAS[g].find(s=>s.a<D&&s.b>=D)).filter(s=>s&&s.lc);
  if(lcs.length){const s=lcs.find(x=>x.L===3)||lcs[0],cur=s.lc.rounds.filter(r=>r.w[0]<D).pop();
    rows.push({lab:'League Cups',sub:'',href:`#cup/${encodeURIComponent(s.g)}`,...span(s.a,s.b),st:s.lc.top&&s.b<=D?'Finals played':cur?`${cur.label}${cur.w[1]>D?' in progress':' played'}`:'Starting'})}
  const sc=R.SC.find(r=>r.a<D&&r.b>=D);
  if(sc){const w=sc.windows,st=!w||D<=w.w1[1]?'Stage 1: consistency':D<=w.w2[1]?'Stage 2: groups':(()=>{const r=sc.rounds.filter(r=>r.w[0]<D).pop();return r?r.label+(r.w[1]>D?' in progress':' played'):'Knockouts'})();
    rows.push({lab:'Seasonal Cup',sub:'',href:'#seasonal',...span(sc.a,sc.b,{ticks:w?[w.w1[1],w.w2[1]]:[]}),st})}
  const ma=R.MAS.find(r=>r.start<D&&r.end>=D&&r.stage!=='Qualifying');
  if(ma){const lp=E_().dmk(ma.year,2,1),cur=ma.rounds.filter(r=>r.w[0]<D).pop(),left=cur&&cur.w[1]<=D?cur.m.length:cur?cur.m.length*2:null;
    rows.push({lab:'The Masters',sub:String(ma.year),href:'#masters',...(D>lp?span(lp,ma.end,{done:[pct(ma.start),pct(lp)]}):span(ma.start,ma.end)),st:D<=lp?'League phase':ma.complete&&ma.end<=D?'Champion crowned':`${cur?cur.label:'Knockouts'}${cur&&cur.w[1]>D?' in progress':''}`})}
  {const lead=(()=>{let best=null;for(const x of R.fn.sorted){if(!genreOfEnt(x,D))continue;const w=R.fn.weeks(x,ys,D);if(!best||w>best[1])best=[x,w]}return best})();
   const wk=Math.min(52,Math.ceil((D-ys)/7));rows.push({lab:'The Stedefast',sub:'',href:'#awards/stedefast',...span(ys,ye),st:`Week ${wk} of 52${lead?` · leader on ${lead[1]} weeks`:''}`})}
  const ms=E_().dmk(...E_().ymd(D-1).slice(0,2),1),me=E_().addMonths(ms,1);
  rows.push({lab:'Song of the Month',sub:'',href:'#awards/sotm',...span(ms,me),st:me<=D?`${E_().monthLabel(ms)} decided`:`${E_().monthLabel(ms)} in progress`});
  const ac=R.AC.find(r=>r.a<D&&r.b>=D&&r.squads);
  if(ac){const c=R.fn.cuts(ac.a,ac.b,4),done=c.slice(1).filter(x=>x<=D).length;rows.push({lab:'Artist comps',sub:'',href:'#awards/artists',...span(ac.a,ac.b,{ticks:c.slice(1,4)}),st:done>=4?'Finished':`Round ${done+1} of 4`})}
  return{rows,ys,ye,pct};
}
function timelineHTML(D,full){
  const[ys,ye]=yearOf(D),mark=100*(D-ys)/(ye-ys),last=D-1,[,lm]=E_().ymd(last);
  const curSeason={12:0,1:0,2:0,3:1,4:1,5:1,6:2,7:2,8:2,9:3,10:3,11:3}[lm],mi=(lm+0)%12;// Dec=0
  const months=['D','J','F','M','A','M','J','J','A','S','O','N'],monthIdx=lm===12?0:lm;
  const strip=`<div class="tlseasons">${['Winter','Spring','Summer','Autumn'].map((s,k)=>`<div class="${k===curSeason?'on':''}">${s}</div>`).join('')}</div>
    <div class="tlmonths">${months.map((m,k)=>`<div class="${k===monthIdx?'m':Math.floor(k/3)===curSeason?'s':''}">${m}</div>`).join('')}</div>`;
  let rowsHtml='';
  if(full){const{rows}=whatsOn(D);
    rowsHtml=rows.map(r=>`<a class="tlrow" href="${r.href}"><span class="tllab">${esc(r.lab)}${r.sub?`<small>${esc(r.sub)}</small>`:''}</span><span class="tltrack">${r.done?`<i class="dn" style="left:${r.done[0]}%;width:${r.done[1]-r.done[0]}%"></i>`:''}<i class="bar" style="left:${r.a}%;width:${r.b-r.a}%"></i><i class="fill" style="left:${r.a}%;width:${Math.max(0,r.f-r.a)}%"></i>${r.ticks.map(t=>`<i class="tk" style="left:${t}%"></i>`).join('')}</span><span class="tlst">${esc(r.st)}</span></a>`).join('')}
  return`<div class="tlgrid"><span class="tllab"></span><div class="tlhead">${strip}</div>${rowsHtml}<div class="tlmark" style="--x:${mark.toFixed(2)}"><span>${dShort(last)}</span></div></div>`;
}
function drawTimeline(){
  const el=$('#tl');if(!el)return;
  const show=RESULT_PAGES.has(page())&&!(page()==='league'&&!param())&&LG.R&&ST.meta&&!backlog().length&&(!unseen()||ST.replay)&&!(page()==='replay'&&ST.replay&&(ST.replay.mode==='present'||ST.replay.idx>=ST.replay.months.length));
  el.hidden=!show;document.body.classList.toggle('hastl',!!show);if(!show)return;
  const D=viewDay();
  el.innerHTML=`<button type="button" class="tltoggle" data-tl aria-expanded="${!!LG.tlOpen}"><span><b>${dLong(D-1)}</b> · ${LG.tlOpen?'Hide what\'s on':'What\'s on'}</span><span class="chev">${LG.tlOpen?'▾':'▴'}</span></button>${timelineHTML(D,!!LG.tlOpen)}`;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-tl]')){LG.tlOpen=!LG.tlOpen;drawTimeline()}else if(e.target.closest('.tlrow')){LG.tlOpen=false}});

// ---------- league overview ----------
function overviewPage(D){
  const R=results();
  const reign=R.GEN.map(g=>{const s=R.SEAS[g].filter(s=>s.complete&&s.b<=D).pop();return[g,s]});
  const lastSC=R.SC.filter(r=>r.complete&&r.b<=D).pop(),lastM=R.MAS.filter(r=>r.complete&&r.end<=D).pop(),lastSt=R.STED.filter(r=>r.complete&&r.b<=D).pop();
  return`<div class="card"><p class="kicker">What's on</p><div class="tlinline">${timelineHTML(D,true)}</div></div>
  <div class="card"><p class="kicker">Reigning champions</p><div class="list compact">${reign.map(([g,s])=>`<a class="item" href="#league/${encodeURIComponent(g)}"><span>${gdot(g)} <b>${esc(R.LEAGUE_NAMES[g][0][0])}</b><small>${s?esc(s.label):R.LAUNCH[g]&&R.LAUNCH[g]<D?'First season under way':'Not started yet'}</small></span>${s?`<span class="sn"><b>${esc(R.B.name[s.res[0][0][0]])}</b><small>${esc(R.B.artist[s.res[0][0][0]])}</small></span>`:''}</a>`).join('')}</div></div>
  <div class="grid2">${lastM?`<div class="card"><p class="kicker">${esc(lastM.name)}</p><div class="trow">${trophySVG('masters',{size:56})}${song(lastM.top[0],D)}</div></div>`:''}
  ${lastSC?`<div class="card"><p class="kicker">${esc(lastSC.name)} Laureate</p><div class="trow">${trophySVG('seasonal',{season:lastSC.name.split(' ')[0],size:56})}${song(lastSC.top[0],D)}</div></div>`:''}
  ${lastSt?`<div class="card"><p class="kicker">${esc(lastSt.name)}</p><div class="trow">${trophySVG('stedefast',{size:56})}${song(lastSt.table[0][0],D)}</div></div>`:''}</div>
  <div class="grid2"><a class="big-choice" href="#records"><b>Record book</b><span>The best seasons, streaks and hauls so far.</span></a><a class="big-choice" href="#trophies"><b>Trophy room</b><span>Every trophy and who has won it.</span></a></div>`;
}

// ---------- honours ----------
const NUMW=['','','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];
const timesW=n=>NUMW[n]?`${NUMW[n]}-Time`:`${n}-Time`;
function honours(x,D){return(results().HON.get(x)||[]).filter(h=>h.d<D)}
function isWin(h){return h.k==='title'||h.k==='league'||h.k==='sted'||(h.k==='lc'&&h.w===3)||(h.k==='sc'&&h.w===5)||(h.k==='masters'&&h.w===8)}
function laureateTitle(list){const c={};for(const h of list)if(h.k==='sc'&&h.w===5){const s=h.t.split(' ')[0];c[s]=(c[s]||0)+1}
  const ss=['Winter','Spring','Summer','Autumn'].filter(s=>c[s]);if(!ss.length)return'';
  if(ss.length===4)return'All-Season Laureate';
  if(ss.length===1)return(c[ss[0]]>1?timesW(c[ss[0]])+' ':'')+ss[0]+' Laureate';
  return ss.slice(0,-1).join(', ')+' and '+ss[ss.length-1]+' Laureate'}
function titlesOf(x,D){
  const H=honours(x,D),out=[],R=results();
  const m=H.filter(h=>h.k==='masters'&&h.w===8);if(m.length)out.push(m.length>1?`${timesW(m.length)} Masters champion`:`Masters champion ${m[0].t.match(/\d{4}/)[0]}`);
  const l=laureateTitle(H);if(l)out.push(l);
  const t={};H.filter(h=>h.k==='title').forEach(h=>{const n=h.t.split(' champion')[0];t[n]=(t[n]||0)+1});
  for(const[n,c]of Object.entries(t))out.push(`${c>1?timesW(c)+' ':''}${n} champion`);
  const lc={};H.filter(h=>h.k==='lc'&&h.w===3).forEach(h=>{const n=h.t.replace(/ (Winter|Spring|Summer|Autumn|Winter–Spring|Summer–Autumn) \d{4}: winner$/,'');lc[n]=(lc[n]||0)+1});
  for(const[n,c]of Object.entries(lc))out.push(`${c>1?timesW(c)+' ':''}${n} winner`);
  H.filter(h=>h.k==='sted').forEach(h=>out.push(h.t.replace(/ \(\d+ weeks\)/,'')));
  return out;
}
function trophyFor(h,x){
  const R=results(),g=genreOfEnt(x,h.d+1)||R.GEN[R.fn.genreAt(x,h.d)]||'';
  if(h.k==='masters')return trophySVG('masters',{size:56});
  if(h.k==='sc')return trophySVG('seasonal',{season:h.t.split(' ')[0],size:56});
  if(h.k==='lc'){const gg=R.GEN.find(G=>h.t.startsWith(R.cupName(G)))||g;return trophySVG('leaguecup',{color:GCOL[gg],size:56})}
  if(h.k==='title'){const gg=R.GEN.find(G=>R.LEAGUE_NAMES[G][0][0]&&h.t.startsWith(R.LEAGUE_NAMES[G][0][0]))||g;return trophySVG('title',{color:GCOL[gg],size:56})}
  if(h.k==='sted')return trophySVG('stedefast',{size:56});
  return'';
}

// ---------- song page ----------
SCREENS.song=m=>{
  const R=results(),key=param(),x=R.B.ent.get(key);
  if(x==null){explore(m,'Song','Song not found',()=>`<div class="card quiet"><p class="note">This song isn't in your history, or it has been merged into another song.</p></div>`);return}
  explore(m,'Song',esc(R.B.name[x]),D=>songPage(x,D));
  const D=viewDay();
  if(R.fn.first[x]<D){loadSpotify();mountPlayer({u:R.B.uri[x]},{autoplay:true,fromStart:true})}
};
function songPage(x,D){
  const R=results(),B=R.B,f=R.fn;
  if(f.first[x]>=D)return`<p class="lede"><a href="#artist/${encodeURIComponent(B.artist[x].toLowerCase())}">${esc(B.artist[x])}</a></p><div class="card quiet"><p class="note">Not played yet as of ${dLong(D-1)}. First played ${dLong(f.first[x])}.</p></div>`;
  const g=genreOfEnt(x,D),P=f.prestigeAt(x,D),poll=R.POLLS.filter(p=>p.d<=D).pop(),rank=poll?poll.rank[x]:0;
  const H=honours(x,D),wins=H.filter(isWin).filter(h=>h.k!=='league'),titles=titlesOf(x,D);
  const medals={gold:0,silver:0,bronze:0,genre:0,ar:0};H.forEach(h=>{if(h.k==='sotm'){medals[h.t.startsWith('Gold')?'gold':h.t.startsWith('Silver')?'silver':'bronze']++}else if(h.k==='sotmg')medals.genre++;else if(h.k==='ar')medals.ar++});
  // league history
  const hist=[];
  for(const G of R.GEN)for(const s of R.SEAS[G]){if(s.a>=D)continue;s.tiers.forEach((t,ti)=>t.forEach((l,li)=>{if(!l.includes(x))return;
    const fin=s.complete&&s.b<=D;let pos,pts,mv='';
    if(fin){const st=s.res[ti][li];pos=st.indexOf(x)+1;pts=s.pts.get(x)||0;if(!pos)mv='Left the league';else if(s.moves.up.some(u=>u.includes(x)))mv='Promoted';else if(s.moves.down.some(d=>d.includes(x)))mv='Relegated';if(ti===0&&pos===1)mv='Champion';else if(pos===1&&ti>0)mv=mv?mv+', league winner':'League winner'}
    else{const t=tableAt(s,ti,li,D);pos=t.rows.findIndex(r=>r.i===x)+1;pts=(t.rows.find(r=>r.i===x)||{}).pts||0;mv='In progress'}
    hist.push({s,G,ti,name:R.LEAGUE_NAMES[G][ti][li],pos,n:fin?s.res[ti][li].length:l.length,pts,mv})}))}
  hist.sort((a,b)=>b.s.a-a.s.a);
  // cup runs
  const runs=[];
  for(const G of R.GEN)for(const s of R.SEAS[G]){if(s.a>=D||!s.lc)continue;const r=cupRun(s.lc.rounds,x,s.lc.top,s.b,D);if(r)runs.push({d:s.a,name:`${R.cupName(G)} · ${s.label}`,r})}
  for(const sc of R.SC){if(sc.a>=D||!sc.Q.includes(x))continue;let r=cupRun(sc.rounds||[],x,sc.top,sc.b,D);
    if(!r){const w=sc.windows;r=!w||D<=w.w1[1]?'Stage 1':(sc.stage1.indexOf(x)>=40?'Out in Stage 1':D<=w.w2[1]?'Group stage':'Out in the groups')}
    runs.push({d:sc.a,name:sc.name,r,route:sc.route.get(x)})}
  for(const ma of R.MAS){if(!ma.order.includes(x)||ma.when.get(x)>D)continue;let r=ma.lp&&D>ma.lp[1]?(ma.seeds&&ma.seeds.includes(x)?cupRun(ma.rounds,x,ma.top,ma.end,D)||'Knockouts':'Out in the league phase'):'Qualified';
    runs.push({d:ma.start,name:ma.name,r,route:ma.route.get(x)})}
  runs.sort((a,b)=>b.d-a.d);
  // rankings history
  const polls=R.POLLS.filter(p=>p.d<=D),pr=polls.map(p=>p.rank[x]||0),ranked=pr.filter(Boolean),best=ranked.length?Math.min(...ranked):0;
  const sted=R.STED.filter(r=>r.complete&&r.b<=D).map(r=>{const k=r.table.findIndex(t=>t[0]===x);return k>=0?{r,k}:null}).filter(Boolean);
  const vers=(()=>{const v=D_verOf(B.ents[x]);return v?v.roots.filter(k=>k!==B.ents[x]):[]})();
  return`<p class="lede"><a href="#artist/${encodeURIComponent(B.artist[x].toLowerCase())}">${esc(B.artist[x])}</a>${g?` · <a href="#league/${encodeURIComponent(g)}">${gdot(g)} ${esc(g)}</a>`:' · No genre'}</p>
  ${titles.length?`<div class="titles">${titles.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}
  <div class="player" id="player"></div>
  <div class="stats"><div class="stat"><b>${Math.floor(P.p)}</b><span>prestige</span></div><div class="stat"><b>${rank?'#'+fmtN(rank):'–'}</b><span>${poll?`Rankings, ${esc(poll.label)}`:'not ranked yet'}</span></div>
    <div class="stat"><b>${fmtN(P.m)}</b><span>minutes</span></div><div class="stat"><b>${fmtN(f.strm(x,0,D))}</b><span>plays</span></div>
    <div class="stat"><b>${fmtN(P.w)}</b><span>weeks played</span></div><div class="stat"><b>${E_().monthLabel(f.first[x])}</b><span>first played ${dLong(f.first[x])}</span></div></div>
  ${wins.length||medals.gold+medals.silver+medals.bronze+medals.genre+medals.ar?`<div class="card"><p class="kicker">Trophy cabinet</p><div class="cabinet">${wins.slice().reverse().map(h=>`<div class="tcell">${trophyFor(h,x)}<span>${esc(h.t.replace(/: winner$|: Laureate$/,''))}</span></div>`).join('')}</div>
    ${medals.gold+medals.silver+medals.bronze+medals.genre+medals.ar?`<div class="medals">${medals.gold?`<span>${trophySVG('medal',{metal:'gold',size:28})} ${medals.gold} Gold</span>`:''}${medals.silver?`<span>${trophySVG('medal',{metal:'silver',size:28})} ${medals.silver} Silver</span>`:''}${medals.bronze?`<span>${trophySVG('medal',{metal:'bronze',size:28})} ${medals.bronze} Bronze</span>`:''}${medals.genre?`<span>${trophySVG('medal',{color:GCOL[g]||'#b08d57',size:28})} ${medals.genre} genre award${medals.genre>1?'s':''}</span>`:''}${medals.ar?`<span>${trophySVG('medal',{metal:'gold',color:'#6b2b4a',size:28})} ${medals.ar} Artiste Royale top song</span>`:''}</div><p class="note">Song of the Month medals.</p>`:''}</div>`:''}
  ${polls.length?`<div class="card"><p class="kicker">Rankings history</p>${ranked.length?`${spark(pr,polls)}<p class="note">Best: #${fmtN(best)}. Rank at each season-end poll; lower is better.</p>`:'<p class="note">Not ranked in any poll yet.</p>'}</div>`:''}
  ${hist.length?`<div class="card"><p class="kicker">League history</p><table class="tbl"><thead><tr><th>Season</th><th>League</th><th class="n">Pos</th><th class="n">Pts</th></tr></thead><tbody>${hist.map(h=>`<tr class="${h.mv==='Champion'?'champ':/Promoted/.test(h.mv)?'up':/Relegated/.test(h.mv)?'dn':''}"><td>${esc(h.s.label)}</td><td>${esc(h.name)}${h.mv?`<small>${esc(h.mv)}</small>`:''}</td><td class="n">${h.pos||'–'}/${h.n}</td><td class="n">${fmtPts(h.pts)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="card quiet"><p class="note">${g?'Hasn\'t played in a league yet: it\'s in the Pool.':'Unsorted songs stay out of the competitions.'}</p></div>`}
  ${runs.length?`<details class="card" ${runs.length<=6?'open':''}><summary><b>Cup runs</b> · ${runs.length}</summary><table class="tbl"><tbody>${runs.map(r=>`<tr><td>${esc(r.name)}${r.route?`<small>${esc(r.route)}</small>`:''}</td><td class="n">${esc(r.r)}</td></tr>`).join('')}</tbody></table></details>`:''}
  ${sted.length?`<div class="card"><p class="kicker">The Stedefast</p><div class="list compact">${sted.reverse().map(({r,k})=>`<div class="item"><span><b>${r.year}</b></span><span>${k+1}${['st','nd','rd'][k]||'th'} place</span><span class="num">${r.table[k][1]} weeks</span></div>`).join('')}</div></div>`:''}
  ${vers.length?`<div class="card"><p class="kicker">Alternate versions</p><div class="list compact">${vers.map(k=>{const y=R.B.ent.get(k);return y!=null?`<div class="item">${song(y,D)}</div>`:''}).join('')}</div></div>`:''}`;
}
const D_verOf=k=>(D&&D.verOf)?D.verOf.get(k):null;
function cupRun(rounds,x,top,end,D){
  const R=results();if(top&&end<=D){const k=top.indexOf(x);if(k>=0)return['Winner','Runner-up','Third place','Fourth place'][k]}
  let last=null,lost=false;
  for(const r of rounds){if(r.w[0]>=D)break;
    const inIt=r.kind==='heats'?r.h.some(h=>h.includes(x)):r.m.some(m=>m.x===x||m.y===x);
    if(!inIt)continue;last=r;
    if(r.kind!=='heats'&&r.w[1]<=D){const m=r.m.find(m=>m.x===x||m.y===x);if(m.win!=null&&m.win!==x&&!m.third)lost=true}}
  if(!last)return null;
  if(last.w[1]>D)return`${last.label}, in progress`;
  if(lost)return`Out in the ${last.label.toLowerCase().replace(/^round of/,'round of')}`;
  const nxt=rounds[rounds.indexOf(last)+1];
  if(last.kind==='heats'&&nxt&&nxt.w[0]<D)return'Out in the heats';
  return`Through ${last.label.toLowerCase()}`;
}
function spark(pr,polls){
  const W=320,H=90,n=pr.length,vals=pr.map(r=>r||null),max=Math.max(10,...vals.filter(Boolean).map(v=>Math.min(v,500)));
  const y=v=>8+(H-16)*Math.log(Math.min(v,500))/Math.log(max),xx=k=>n<2?W/2:6+(W-12)*k/(n-1);
  let d='',on=false;vals.forEach((v,k)=>{if(!v){on=false;return}d+=`${on?'L':'M'}${xx(k).toFixed(1)} ${y(v).toFixed(1)}`;on=true});
  const lastK=vals.length-1-[...vals].reverse().findIndex(v=>v);
  return`<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Rank at each poll"><line x1="0" x2="${W}" y1="${y(1)}" y2="${y(1)}" class="ax"/><text x="${W-4}" y="${y(1)+11}" text-anchor="end">#1</text><path d="${d}" class="ln"/>${vals[lastK]?`<circle cx="${xx(lastK)}" cy="${y(vals[lastK])}" r="3.5" class="dt"/>`:''}</svg>
    <div class="sparkx"><span>${esc(polls[0].label)}</span><span>${esc(polls[polls.length-1].label)}</span></div>`;
}

// ---------- artist page ----------
SCREENS.artist=m=>{const R=results(),k=param().toLowerCase(),a=R.ART.get(k);
  explore(m,'Artist',esc(a?a.name:param()),D=>a?artistPage(k,a,D):`<div class="card quiet"><p class="note">No sorted songs by this artist.</p></div>`)};
function artistPage(k,a,D){
  const R=results(),f=R.fn;
  const songs=a.songs.filter(x=>f.first[x]<D).map(x=>({x,min:f.mins(x,0,D),st:f.strm(x,0,D),wins:honours(x,D).filter(isWin).filter(h=>h.k!=='league').length})).sort((p,q)=>q.min-p.min);
  const tot=songs.reduce((s,r)=>s+r.min,0),plays=songs.reduce((s,r)=>s+r.st,0),wins=songs.reduce((s,r)=>s+r.wins,0);
  const comps=R.AC.filter(r=>r.a<D&&r.squads&&r.field.some(q=>q.k===k)).map(r=>{const sc=r.b<=D?r:Object.assign({},r,f.scoreArtists(r,D));return{r,roy:sc.royale.indexOf(k)+1,rep:sc.repertoire.indexOf(k)+1,fin:r.b<=D}}).reverse();
  const aoty=R.AOTY.filter(r=>r.complete&&E_().dmk(r.year,12,1)<=D).map(r=>({r,k:r.table.findIndex(t=>t.k===k)})).filter(o=>o.k>=0).reverse();
  const titles=[];const ry=comps.filter(c=>c.fin&&c.roy===1).length,rp=comps.filter(c=>c.fin&&c.rep===1).length,ay=aoty.filter(o=>o.k===0).length;
  if(ry)titles.push(`${ry>1?timesW(ry)+' ':''}Artiste Royale champion`);if(rp)titles.push(`${rp>1?timesW(rp)+' ':''}Repertoire Cup champion`);if(ay)titles.push(`${ay>1?timesW(ay)+' ':''}Artist of the Year`);
  return`${titles.length?`<div class="titles">${titles.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}
  <div class="stats"><div class="stat"><b>${fmtN(songs.length)}</b><span>sorted songs played</span></div><div class="stat"><b>${fmtN(tot/60000)}</b><span>minutes</span></div><div class="stat"><b>${fmtN(plays)}</b><span>plays</span></div><div class="stat"><b>${fmtN(wins)}</b><span>trophies won by its songs</span></div></div>
  ${comps.length?`<div class="card"><p class="kicker">Artist competitions</p><table class="tbl"><thead><tr><th>Season</th><th class="n">Artiste Royale</th><th class="n">Repertoire Cup</th></tr></thead><tbody>${comps.map(c=>`<tr class="${c.fin&&(c.roy===1||c.rep===1)?'champ':''}"><td>${esc(c.r.label)}${c.fin?'':'<small>In progress</small>'}</td><td class="n">${c.roy}${c.fin&&c.roy===1?' ★':''}</td><td class="n">${c.rep}${c.fin&&c.rep===1?' ★':''}</td></tr>`).join('')}</tbody></table></div>`:''}
  ${aoty.length?`<div class="card"><p class="kicker">Artist of the Year</p><div class="list compact">${aoty.map(o=>`<div class="item"><span><b>${o.r.year}</b></span><span>${o.k+1}${['st','nd','rd'][o.k]||'th'}</span><span class="num">${fmtN(o.r.table[o.k].streams)} plays</span></div>`).join('')}</div></div>`:''}
  <div class="card"><p class="kicker">Songs</p><table class="tbl"><thead><tr><th>Song</th><th class="n">Min</th><th class="n">Trophies</th></tr></thead><tbody>${songs.slice(0,LG.artistAll?9999:30).map(r=>`<tr><td>${song(r.x,D,{noArt:true})}<small>${esc(genreOfEnt(r.x,D)||'')}</small></td><td class="n">${mm(r.min)}</td><td class="n">${r.wins||''}</td></tr>`).join('')}</tbody></table>
  ${songs.length>30&&!LG.artistAll?`<button type="button" class="btn ghost small" data-allsongs style="margin-top:10px">Show all ${songs.length}</button>`:''}</div>`;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-allsongs]')){LG.artistAll=true;render()}});
window.addEventListener('hashchange',()=>{LG.artistAll=false});

// ---------- record book ----------
SCREENS.records=m=>explore(m,'','Record book',D=>recordsPage(D));
function recordsPage(D){
  const R=results(),f=R.fn,cnt=new Map(),add=(k,x,v=1)=>{let o=cnt.get(k);if(!o)cnt.set(k,o=new Map());o.set(x,(o.get(x)||0)+v)};
  for(const[x,H]of R.HON)for(const h of H){if(h.d>=D)continue;if(isWin(h)&&h.k!=='league')add('trophies',x);if(h.k==='title')add('titles',x);if(h.k==='sc'&&h.w===5)add('laureate',x);if(h.k==='lc'&&h.w===3)add('lc',x);if(h.k==='sotm'&&h.t.startsWith('Gold'))add('gold',x)}
  const top=(k,n=5)=>[...(cnt.get(k)||new Map())].sort((a,b)=>b[1]-a[1]).slice(0,n);
  // seasons: most points, most minutes, longest top-flight run
  const pts=[],minsS=[],streak=new Map(),best=new Map();
  for(const g of R.GEN){let prev=new Set();for(const s of R.SEAS[g]){if(!(s.complete&&s.b<=D))continue;
    s.res.forEach((t,ti)=>t.forEach((st,li)=>st.forEach((x,p)=>{const m=f.mins(x,s.a,s.b);minsS.push([x,m,s,ti,li]);if(ti===0)pts.push([x,s.pts.get(x)||0,s])})));
    const prem=new Set(s.res[0][0]);for(const x of prem){const v=(prev.has(x)?streak.get(x)||1:0)+1;streak.set(x,v);if(v>(best.get(x)||[0])[0])best.set(x,[v,g])}prev=prem}}
  pts.sort((a,b)=>b[1]-a[1]);minsS.sort((a,b)=>b[1]-a[1]);
  const runs=[...best].sort((a,b)=>b[1][0]-a[1][0]).slice(0,5);
  const peaks=f.sorted.filter(x=>f.first[x]<D&&genreOfEnt(x,D)).map(x=>[x,f.peak(x,0,D)]).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const pres=f.sorted.filter(x=>f.first[x]<D&&genreOfEnt(x,D)).map(x=>[x,f.prestigeAt(x,D).p]).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const sted=R.STED.filter(r=>r.complete&&r.b<=D).map(r=>[r.table[0][0],r.table[0][1],r.year]).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const ar=new Map(),rp=new Map();R.AC.filter(r=>r.complete&&r.b<=D&&r.royale).forEach(r=>{ar.set(r.royale[0],(ar.get(r.royale[0])||0)+1);rp.set(r.repertoire[0],(rp.get(r.repertoire[0])||0)+1)});
  const artT=new Map();for(const[x,H]of R.HON){const n=H.filter(h=>h.d<D&&isWin(h)&&h.k!=='league').length;if(!n)continue;const k=R.B.artist[x].toLowerCase();artT.set(k,(artT.get(k)||0)+n)}
  const card=(title,rows,fmt)=>rows.length?`<div class="card"><p class="kicker">${esc(title)}</p><div class="list compact">${rows.map((r,j)=>`<div class="item"><span class="rk">${j+1}</span>${fmt(r)}</div>`).join('')}</div></div>`:'';
  const art=(k,v,u)=>`<a class="sn" href="#artist/${encodeURIComponent(k)}"><b>${esc(artistName(k))}</b></a><span class="num">${v} ${u}</span>`;
  return`<p class="lede">Song records first, then artists. Everything counts up to ${dLong(D-1)}.</p><div class="grid2">
  ${card('Most trophies',top('trophies'),([x,v])=>`${song(x,D)}<span class="num">${v}</span>`)}
  ${card('Most top-flight titles',top('titles'),([x,v])=>`${song(x,D)}<span class="num">${v}</span>`)}
  ${card('Most Laureate titles',top('laureate'),([x,v])=>`${song(x,D)}<span class="num">${v}</span>`)}
  ${card('Most League Cups',top('lc'),([x,v])=>`${song(x,D)}<span class="num">${v}</span>`)}
  ${card('Most Gold Songs of the Month',top('gold'),([x,v])=>`${song(x,D)}<span class="num">${v}</span>`)}
  ${card('Longest top-flight run',runs,([x,[v,g]])=>`${song(x,D)}<span class="num">${v} seasons</span>`)}
  ${card('Most points in a top-flight season',pts.slice(0,5),([x,v,s])=>`${song(x,D)}<span class="num">${fmtPts(v)} · ${esc(s.label)}</span>`)}
  ${card('Most minutes in a league season',minsS.slice(0,5),([x,v,s])=>`${song(x,D)}<span class="num">${mm(v)} min · ${esc(s.label)}</span>`)}
  ${card('Biggest single day',peaks,([x,v])=>`${song(x,D)}<span class="num">${mm(v)} min</span>`)}
  ${card('Most weeks in a Stedefast year',sted,([x,v,y])=>`${song(x,D)}<span class="num">${v} · ${y}</span>`)}
  ${card('Highest prestige',pres,([x,v])=>`${song(x,D,{noPr:true})}<span class="num">${Math.floor(v)}</span>`)}
  ${card('Most Artiste Royale titles',[...ar].sort((a,b)=>b[1]-a[1]).slice(0,5),([k,v])=>art(k,v,v>1?'titles':'title'))}
  ${card('Most Repertoire Cup titles',[...rp].sort((a,b)=>b[1]-a[1]).slice(0,5),([k,v])=>art(k,v,v>1?'titles':'title'))}
  ${card('Most trophies won by an artist\'s songs',[...artT].sort((a,b)=>b[1]-a[1]).slice(0,5),([k,v])=>art(k,v,'trophies'))}
  </div>`;
}

// ---------- trophy room ----------
SCREENS.trophies=m=>explore(m,'','Trophy room',D=>trophyRoom(D));
function trophyRoom(D){
  const R=results(),tiles=[];
  const tile=(svg,name,winners,note)=>{const w=winners.slice().reverse();return`<details class="tile"><summary>${svg}<b>${esc(name)}</b><small>${w.length?`${w.length} awarded · latest ${esc(typeof w[0][1]==='number'?R.B.name[w[0][1]]:artistName(w[0][1]))}`:(note||'Not awarded yet')}</small></summary>${w.length?`<div class="list compact">${w.map(([lab,x])=>`<div class="item"><span><b>${esc(lab)}</b></span>${typeof x==='number'?song(x,D):`<a class="sn" href="#artist/${encodeURIComponent(x)}"><b>${esc(artistName(x))}</b></a>`}</div>`).join('')}</div>`:''}</details>`};
  const sec=(t,h)=>`<h2 class="sech">${esc(t)}</h2><div class="tiles">${h}</div>`;
  const out=[];
  out.push(sec('The Masters',tile(trophySVG('masters',{size:72}),'The Masters',R.MAS.filter(r=>r.complete&&r.end<=D).map(r=>[String(r.year),r.top[0]]),'First awarded once a full year of Seasonal Cups has run')));
  out.push(sec('Seasonal Cups',['Winter','Spring','Summer','Autumn'].map(s=>tile(trophySVG('seasonal',{season:s,size:72}),`${s} Seasonal Cup`,R.SC.filter(r=>r.complete&&r.b<=D&&r.name.startsWith(s)).map(r=>[r.name.match(/\d{4}/)[0],r.top[0]]))).join('')));
  out.push(sec('League titles',R.GEN.map(g=>tile(trophySVG('title',{color:GCOL[g],size:72}),R.LEAGUE_NAMES[g][0][0],R.SEAS[g].filter(s=>s.complete&&s.b<=D).map(s=>[s.label,s.res[0][0][0]]))).join('')));
  out.push(sec('League Cups',R.GEN.map(g=>tile(trophySVG('leaguecup',{color:GCOL[g],size:72}),R.cupName(g),R.SEAS[g].filter(s=>s.lc&&s.lc.top&&s.b<=D).map(s=>[s.label,s.lc.top[0]]))).join('')));
  out.push(sec('Yearly',tile(trophySVG('stedefast',{size:72}),'The Stedefast',R.STED.filter(r=>r.complete&&r.b<=D).map(r=>[String(r.year),r.table[0][0]]))));
  const acs=R.AC.filter(r=>r.complete&&r.b<=D&&r.royale);
  out.push(sec('Artist trophies',tile(trophySVG('royale',{size:72}),'The Artiste Royale',acs.map(r=>[r.label,r.royale[0]]))+tile(trophySVG('repertoire',{size:72}),'The Repertoire Cup',acs.map(r=>[r.label,r.repertoire[0]]))));
  const so=R.SOTM.filter(r=>r.complete&&r.b<=D);
  out.push(sec('Medals',[['gold','Gold'],['silver','Silver'],['bronze','Bronze']].map(([m,l],j)=>tile(trophySVG('medal',{metal:m,size:72}),`${l} Song of the Month`,so.filter(r=>r.top[j]!=null).map(r=>[r.label,r.top[j]]))).join('')
    +R.GEN.map(g=>tile(trophySVG('medal',{color:GCOL[g],size:72}),`The ${R.SOTM_NAME[g]} Song of the Month`,so.filter(r=>r.genre[g]!=null).map(r=>[r.label,r.genre[g]]))).join('')
    +tile(trophySVG('medal',{metal:'gold',color:'#6b2b4a',size:72}),'Artiste Royale top song',acs.map(r=>[r.label,r.topSong]))));
  return`<p class="lede">Every trophy and medal, and every winner so far. Tap one to see its winners.</p>${out.join('')}`;
}
