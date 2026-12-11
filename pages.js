/* Song League, stage 3: menus, the where-am-I timeline, song and artist pages, the record book and the trophy room.
   Loaded after league.js. */

// ---------- header menus ----------
function buildMenus(){
  const gl=(to)=>GENRES.map(g=>`<a href="#${to}/${encodeURIComponent(g)}"><span class="gd" style="background:${GCOL[g]}"></span>${esc(gname(g))}</a>`).join('');
  $('#ddLeagues').innerHTML=`<a href="#league" class="strong">Overview</a><hr>${gl('league')}`;
  $('#ddCups').innerHTML=`<a href="#masters" class="strong">The Masters</a><a href="#seasonal" class="strong">The Seasonal Cups</a><p class="ddh">League Cups</p>${gl('cup')}`;
  $('#ddAwards').innerHTML=`<a href="#honours" class="strong">Honours table</a><p class="ddh">Songs</p><a href="#awards/sotm">Song of the Month</a><a href="#awards/stedefast">The Stedefast</a><p class="ddh">Artists</p><a href="#awards/royale">The Artiste Royale</a><a href="#awards/repertoire">The Repertoire Cup</a><a href="#awards/aoty">Artist of the Year</a><p class="ddh">Albums</p><a href="#awards/albumroyale">The Album Royale</a><a href="#awards/aotm">Album of the Month</a>`;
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
  if(x==null){explore(m,{kind:'plain',kicker:'Song',title:'Song not found',body:()=>`<div class="card quiet"><p class="note">This song isn't in your history, or it has been merged into another song.</p></div>`});return}
  const VD=viewDay(),g=genreOfEnt(x,VD)||R.GEN[R.fn.genreAt(x,VD-1)]||null,P=R.fn.prestigeAt(x,VD);
  explore(m,{kind:'song',kicker:'Song',title:esc(R.B.name[x]),color:g?GCOL[g]:'#9a9086',icon:g?gicon(g,30):'',
    sub:`<a href="#artist/${encodeURIComponent(R.B.artist[x].toLowerCase())}">${esc(R.B.artist[x])}</a>${g?` · <a href="#league/${encodeURIComponent(g)}">${esc(gname(g))}</a>`:' · No genre'}`,
    right:`<div class="pbadge" title="Prestige: lifetime minutes (60%) and weeks played (40%), 0 to 100"><b>${Math.floor(P.p)}</b><span>Prestige</span></div>`,body:D=>songPage(x,D)});
  const D=viewDay();
  if(R.fn.first[x]<D){loadSpotify();mountPlayer({u:R.B.uri[x]},{autoplay:true,fromStart:true})}
};
function songPage(x,D){
  const R=results(),B=R.B,f=R.fn;
  if(f.first[x]>=D)return`<div class="card quiet"><p class="note">Not played yet as of ${dLong(D-1)}. First played ${dLong(f.first[x])}.</p></div>`;
  const g=genreOfEnt(x,D),P=f.prestigeAt(x,D),poll=R.POLLS.filter(p=>p.d<=D).pop(),rank=poll?poll.rank[x]:0;
  const H=honours(x,D),wins=H.filter(isWin).filter(h=>h.k!=='league'),titles=titlesOf(x,D);
  const medals={gold:0,silver:0,bronze:0,genre:0,ar:0,arsq:[],alsq:[]};H.forEach(h=>{if(h.k==='sotm'){medals[h.t.startsWith('Gold')?'gold':h.t.startsWith('Silver')?'silver':'bronze']++}else if(h.k==='sotmg')medals.genre++;else if(h.k==='ar')medals.ar++;else if(h.k==='arsq'||h.k==='alsq')medals[h.k].push(h.t.replace(/^The (Artiste|Album) Royale /,'').replace(/: champion squad$/,''))});
  // league history
  const hist=[];
  for(const G of R.GEN)for(const s of R.SEAS[G]){if(s.a>=D)continue;s.tiers.forEach((t,ti)=>t.forEach((l,li)=>{if(!l.includes(x))return;
    const fin=s.complete&&s.b<=D;let pos,pts,mv='';
    if(fin){const st=s.res[ti][li];pos=st.indexOf(x)+1;pts=s.pts.get(x)||0;if(!pos)mv='Left the league';else if(s.moves.up.some(u=>u.includes(x)))mv='Promoted';else if(s.moves.down.some(d=>d.includes(x)))mv='Relegated';if(ti===0&&pos===1)mv='Champion';else if(pos===1&&ti>0)mv=mv?mv+', league winner':'League winner'}
    else{const t=tableAt(s,ti,li,D);pos=t.rows.findIndex(r=>r.i===x)+1;pts=(t.rows.find(r=>r.i===x)||{}).pts||0;mv='In progress'}
    hist.push({s,G,ti,name:(R.GEN.filter(q=>R.SEAS[q].some(z=>z.tiers.some(t=>t.some(l=>l.includes(x))))).length>1?G+' ':'')+tierLabel(G,ti,li),pos,n:fin?s.res[ti][li].length:l.length,pts,mv})}))}
  hist.sort((a,b)=>b.s.a-a.s.a);
  // cup runs
  const runs=[];
  for(const G of R.GEN)for(const s of R.SEAS[G]){if(s.a>=D||!s.lc)continue;const r=cupRun(s.lc.rounds,x,s.lc.top,s.b,D);if(r)runs.push({k:'lc',d:s.a,short:shortSeason(s.label),href:`#cup/${encodeURIComponent(G)}/${s.a}`,name:`${R.cupName(G)} · ${s.label}`,r})}
  for(const sc of R.SC){if(sc.a>=D||!sc.Q.includes(x))continue;let r=cupRun(sc.rounds||[],x,sc.top,sc.b,D);
    if(!r){const w=sc.windows;r=!w||D<=w.w1[1]?'Stage 1':(sc.stage1.indexOf(x)>=40?'Out in Stage 1':D<=w.w2[1]?'Group stage':'Out in the groups')}
    runs.push({k:'sc',d:sc.a,short:shortSeason(sc.name.replace(' Seasonal Cup','')),href:`#seasonal/${sc.a}`,name:sc.name,r,route:sc.route.get(x)})}
  for(const ma of R.MAS){if(!ma.order.includes(x)||ma.when.get(x)>D)continue;let r=ma.lp&&D>ma.lp[1]?(ma.seeds&&ma.seeds.includes(x)?cupRun(ma.rounds,x,ma.top,ma.end,D)||'Knockouts':'Out in the league phase'):'Qualified';
    runs.push({k:'ma',d:ma.start,short:"'"+String(ma.year).slice(2),href:`#masters/${ma.year}`,name:ma.name,r,route:ma.route.get(x)})}
  for(const G of R.GEN){const s=R.SEAS[G].find(s=>s.a<D&&s.b>D&&s.lc);if(!s)continue;const sf=s.lc.rounds.find(r=>r.label==='Semifinals'&&r.w[0]<=D);
    if(sf&&sf.m.some(m=>m.x===x||m.y===x)&&!R.SC.some(c=>c.a===s.b))runs.push({k:'sc',d:s.b,href:'#seasonal',name:'Next Seasonal Cup',r:'Qualified',route:`Reached the ${R.cupName(G)} semifinals`})}
  runs.sort((a,b)=>b.d-a.d);
  // rankings history
  const polls=R.POLLS.filter(p=>p.d<=D),pr=polls.map(p=>p.rank[x]||0),ranked=pr.filter(Boolean),best=ranked.length?Math.min(...ranked):0;
  const sted=R.STED.filter(r=>r.complete&&r.b<=D).map(r=>{const k=r.table.findIndex(t=>t[0]===x);return k>=0?{r,k}:null}).filter(Boolean);
  const vers=(()=>{const v=D_verOf(B.ents[x]);return v?v.roots.filter(k=>k!==B.ents[x]):[]})();
  const statsH=`<div class="stats s3"><div class="stat"><b>${rank?'#'+fmtN(rank):'–'}</b><span>${poll?(rank?`Rankings · ${esc(poll.label)}`:`not in the ${esc(poll.label)} top 25`):'not ranked yet'}</span></div>
    <div class="stat"><b>${fmtN(P.m)}</b><span>minutes</span></div><div class="stat"><b>${fmtN(f.strm(x,0,D))}</b><span>plays</span></div>
    <div class="stat"><b>${fmtN(P.w)}</b><span>weeks played</span></div><div class="stat"><b>${E_().monthLabel(f.first[x])}</b><span>first played</span></div><div class="stat"><b>${mm(f.peak(x,0,D))}</b><span>minutes on its biggest day</span></div></div>`;
  const nMed=medals.gold+medals.silver+medals.bronze+medals.genre+medals.ar+medals.arsq.length+medals.alsq.length;
  const cab=wins.length||nMed?`<div class="card"><p class="kicker">Trophy cabinet</p>${wins.length?cabinetGroups(wins,x):''}
    ${nMed?`<div class="medals">${medals.gold?`<span>${trophySVG('medal',{metal:'gold',size:28})} ${medals.gold} Gold</span>`:''}${medals.silver?`<span>${trophySVG('medal',{metal:'silver',size:28})} ${medals.silver} Silver</span>`:''}${medals.bronze?`<span>${trophySVG('medal',{metal:'bronze',size:28})} ${medals.bronze} Bronze</span>`:''}${medals.genre?`<span>${trophySVG('medal',{color:GCOL[g]||'#b08d57',size:28})} ${medals.genre} genre award${medals.genre>1?'s':''}</span>`:''}${medals.ar?`<span>${trophySVG('medal',{metal:'gold',color:'#6b2b4a',size:28})} ${medals.ar} Artiste Royale top song</span>`:''}${medals.arsq.length?`<span title="${esc(medals.arsq.join(', '))}">${trophySVG('royale',{size:28})} Artiste Royale champion squad${medals.arsq.length>1?' ×'+medals.arsq.length:''}<small>${esc(medals.arsq.join(', '))}</small></span>`:''}${medals.alsq.length?`<span title="${esc(medals.alsq.join(', '))}">${trophySVG('albumroyale',{size:28})} Album Royale champion squad${medals.alsq.length>1?' ×'+medals.alsq.length:''}<small>${esc(medals.alsq.join(', '))}</small></span>`:''}</div>`:''}</div>`:'';
  const histH=hist.length?`<div class="card"><p class="kicker">League journey</p>${ladder(hist)}<details class="more"><summary>Every season</summary><table class="tbl compact"><thead><tr><th>Season</th><th>League</th><th class="n">Pos</th><th class="n">Pts</th></tr></thead><tbody>${hist.map(h=>`<tr class="${h.mv==='Champion'?'champ':/Promoted/.test(h.mv)?'up':/Relegated/.test(h.mv)?'dn':''}"><td><a href="#league/${encodeURIComponent(h.G)}/${h.s.a}">${esc(h.s.label)}</a></td><td>${esc(h.name)}${h.mv?`<small>${esc(h.mv)}</small>`:''}</td><td class="n">${h.pos||'–'}/${h.n}</td><td class="n">${fmtPts(h.pts)}</td></tr>`).join('')}</tbody></table></details></div>`:`<div class="card quiet"><p class="note">${g?'Hasn\'t played in a league yet: it\'s in the Pool.':'Unsorted songs stay out of the competitions.'}</p></div>`;
  const runsH=runs.length?cupRunsCard(runs):'';
  const stedH=sted.length?`<div class="card"><p class="kicker">The Stedefast</p><div class="list compact tight">${sted.reverse().map(({r,k})=>`<a class="item" href="#awards/stedefast/${r.year}"><span><b>${r.year}</b></span><span>${k+1}${['st','nd','rd'][k]||'th'} place</span><span class="num">${r.table[k][1]} weeks</span></a>`).join('')}</div></div>`:'';
  const versH=vers.length?`<div class="card"><p class="kicker">Alternate versions</p><div class="list compact">${vers.map(k=>{const y=R.B.ent.get(k);return y!=null?`<div class="item">${song(y,D)}</div>`:''}).join('')}</div></div>`:'';
  const rankH=polls.length?rankChart(x,polls,D):'';
  return`${titles.length?`<div class="titles">${titles.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}
  <div class="two"><div class="col-l"><div class="player" id="player"></div>${statsH}${cab}${versH}</div><div class="col-r">${rankH}${histH}${runsH}${stedH}</div></div>`;
}
function shortSeason(l){const m=l.match(/(Winter–Spring|Summer–Autumn|Winter|Spring|Summer|Autumn) (\d{4})/);if(!m)return l;const ab={Winter:'Wi',Spring:'Sp',Summer:'Su',Autumn:'Au','Winter–Spring':'W–S','Summer–Autumn':'S–A'}[m[1]];return`${ab} '${m[2].slice(2)}`}
function runLevel(r){if(r==='Winner')return 5;if(r==='Runner-up')return 4;if(/Third|Fourth|semifinal/i.test(r))return 3;if(/quarterfinal/i.test(r))return 2;if(/in progress|^Qualified$|^Stage 1$|^Group stage$|^Knockouts$/.test(r))return 0;return 1}
// Cup runs at a glance: one row per competition, one pill per edition, coloured by how far the song went.
const LVW=['Live','Earlier','Quarters','Semis','Final','Won'],LVC=['pending','early','qf','sf','final','win'];
function cupRunsCard(runs){
  const E=E_(),cell=new Map(),years=new Set();let six=false;
  const pos=d=>{const[y,m]=E.ymd(d);return{Y:m===12?y+1:y,s:{12:0,3:1,6:2,9:3}[m]}};
  for(const r of runs){if(r.k==='ma'){const Y=+r.name.match(/\d{4}/)[0];years.add(Y);cell.set(`${Y}|ma`,r);continue}
    const{Y,s}=pos(r.d);years.add(Y);const span=r.k==='lc'&&/Winter–Spring|Summer–Autumn/.test(r.name)?2:1;if(span>1)six=true;cell.set(`${Y}|${r.k}|${s}`,Object.assign({span},r))}
  const ys=[...years].sort((a,b)=>b-a),wins=runs.filter(r=>r.r==='Winner').length,finals=runs.filter(r=>runLevel(r.r)>=4).length;
  const pill=r=>{const L=r.r==='Qualified'?0:runLevel(r.r);return`<a class="pill ${r.r==='Qualified'?'pending':LVC[L]}" href="${r.href}" title="${esc(r.name)}: ${esc(r.r)}${r.route?' · '+esc(r.route):''}">${L===5?'★ ':''}${r.r==='Qualified'?'Qualified':L===0?'Live':LVW[L]}</a>`};
  let grid='';
  ys.forEach((Y,yi)=>{const bd=yi%2?'yb':'ya';let row=`<span class="ry ${bd}" style="grid-row:span 2">${Y}</span>`;
    for(const k of['lc','sc']){const cl=`${bd} ${k==='lc'?'yt':'ybm'}`;row+=`<span class="rc ${cl}">${k==='lc'?'League Cup':'Seasonal Cup'}</span>`;
      for(let s=0;s<4;s++){const r=cell.get(`${Y}|${k}|${s}`);if(r){row+=`<span class="rcell ${cl}" style="grid-column:${3+s} / span ${r.span}">${pill(r)}</span>`;s+=r.span-1}else if(!(k==='lc'&&s%2===1&&cell.get(`${Y}|lc|${s-1}`)&&cell.get(`${Y}|lc|${s-1}`).span===2))row+=`<span class="rcell ${cl}" style="grid-column:${3+s}"><i class="dash">–</i></span>`}
      if(k==='lc'){const m=cell.get(`${Y}|ma`);row+=`<span class="rcell ma ${bd} yt" style="grid-column:7;grid-row:span 2">${m?pill(m):'<i class="dash">–</i>'}</span>`}}
    grid+=row});
  return`<div class="card"><p class="kicker">Cup runs</p><p class="runsum">${wins?`<b>${wins} cup${wins>1?'s':''} won</b>`:'<b>No cups yet</b>'}<span>${finals} final${finals===1?'':'s'} reached · ${runs.length} entered</span></p>
  <div class="rgridw"><div class="rgrid"><span></span><span></span>${['Winter','Spring','Summer','Autumn','Masters'].map(h=>`<span class="rh">${h}</span>`).join('')}${grid}</div></div>
  <p class="legend"><span class="pill win sm">★ Won</span><span class="pill final sm">Final</span><span class="pill sf sm">Semis</span><span class="pill qf sm">Quarters</span><span class="pill early sm">Earlier</span><span class="pill pending sm">Qualified or live</span></p></div>`;
}
// Rankings and prestige over time: rank (25 at the bottom, 1 at the top) only while ranked; prestige 0–100 in the badge's gold
function rankChart(x,polls,D){
  const R=results(),f=R.fn,ps=polls.filter(p=>p.d>f.first[x]);
  if(!ps.length)return`<div class="card"><p class="kicker">Rankings and prestige</p><p class="note">The first Rankings since this song arrived haven't come out yet.</p></div>`;
  const n=ps.length,X=k=>n<2?50:100*k/(n-1),RY=r=>4+92*(r-1)/24,PY=v=>96-92*v/100;
  const rk=ps.map(p=>p.rank[x]||0),pr=ps.map(p=>f.prestigeAt(x,p.d).p),ranked=rk.filter(Boolean),best=ranked.length?Math.min(...ranked):0;
  let rd='',on=false;rk.forEach((r,k)=>{if(!r){on=false;return}rd+=`${on?'L':'M'}${X(k).toFixed(2)} ${RY(r).toFixed(2)}`;on=true});
  const pd=pr.map((v,k)=>`${k?'L':'M'}${X(k).toFixed(2)} ${PY(v).toFixed(2)}`).join(''),pa=`M${X(0).toFixed(2)} 96`+pr.map((v,k)=>`L${X(k).toFixed(2)} ${PY(v).toFixed(2)}`).join('')+`L${X(n-1).toFixed(2)} 96Z`;
  const yrs=[];ps.forEach((p,k)=>{const cov=E_().addMonths(p.d,-1),[y,m]=E_().ymd(cov);if(m===12||k===0)yrs.push([k,m===12?y+1:y])});
  const dots=rk.map((r,k)=>r?`<a class="rdot${r<=3?' t3':''}" style="left:${X(k).toFixed(2)}%;top:${RY(r).toFixed(2)}%" href="#rankings/${ps[k].d}" data-tip="${esc(`#${r} · ${ps[k].label}|Prestige ${Math.floor(pr[k])}`)}" aria-label="#${r} in ${esc(ps[k].label)}"></a>`:'').join('');
  return`<div class="card rchart"><p class="kicker">Rankings and prestige</p><p class="runsum"><b>${best?'Best #'+best:'Not ranked yet'}</b><span>${ranked.length} month${ranked.length===1?'':'s'} in the top 25 · prestige ${Math.floor(pr[n-1])} now</span></p>
  <div class="rcw"><div class="rcax l">${[1,5,10,15,20,25].map(r=>`<span style="top:${RY(r)}%">${r}</span>`).join('')}</div>
  <div class="rcp"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[1,5,10,15,20,25].map(r=>`<line x1="0" x2="100" y1="${RY(r)}" y2="${RY(r)}" class="g"/>`).join('')}${yrs.slice(1).map(([k])=>`<line x1="${X(k)}" x2="${X(k)}" y1="0" y2="100" class="yr"/>`).join('')}
    <path d="${pa}" class="parea"/><path d="${pd}" class="pline"/><path d="${rd}" class="rline"/></svg>${dots}
    <div class="rcyr">${yrs.map(([k,y])=>`<span style="left:${X(k)}%">${y}</span>`).join('')}</div></div>
  <div class="rcax r">${[100,50,0].map(v=>`<span style="top:${PY(v)}%">${v}</span>`).join('')}</div></div>
  <p class="legend"><span class="lk rk"></span>Rank (top 25; gaps when unranked) <span class="lk pg"></span>Prestige (0–100) · tap a point to open that month's list</p></div>`;
}
// League journey: a step chart of the tier the song played in each season.
function ladder(hist){
  const h=hist.slice().sort((a,b)=>a.s.a-b.s.a),n=h.length,maxT=Math.max(1,...h.map(x=>x.ti)),W=Math.max(320,n*26),H=40+maxT*34;
  const X=k=>16+(W-32)*(n<2?0.5:k/(n-1)),Y=t=>18+t*34;
  let d='';h.forEach((x,k)=>{d+=`${k?'L':'M'}${X(k).toFixed(1)} ${Y(x.ti)}`});
  const dots=h.map((x,k)=>{const c=x.mv==='Champion'?'champ':/Promoted/.test(x.mv)?'up':/Relegated/.test(x.mv)?'dn':x.mv==='In progress'?'cur':'';
    return`<a href="#league/${encodeURIComponent(x.G)}/${x.s.a}"><circle class="ld ${c}" cx="${X(k).toFixed(1)}" cy="${Y(x.ti)}" r="${c==='champ'?8:6}"><title>${esc(x.s.label)}: ${esc(x.name)}, ${x.pos}${x.mv?' · '+esc(x.mv):''}</title></circle></a>`}).join('');
  return`<div class="ladder"><div class="ladl">${['Premier','Second','Third','Fourth'].slice(0,maxT+1).map((t,i)=>`<span style="top:${Y(i)-8}px">${t}</span>`).join('')}</div><div class="ladsc"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tier in each season">
    ${[...Array(maxT+1).keys()].map(t=>`<line x1="0" x2="${W}" y1="${Y(t)}" y2="${Y(t)}" class="lg"/>`).join('')}<path d="${d}" class="lp"/>${dots}</svg>
    <div class="ladx" style="width:${W}px"><span>${esc(h[0].s.label)}</span><span>${esc(h[n-1].s.label)}</span></div></div></div>
  <p class="legend"><span class="lk" style="background:#c9a54a"></span>Champion <span class="lk up"></span>Promoted <span class="lk dn"></span>Relegated</p>`;
}
// One trophy per kind, with how many times it was won and when.
function cabinetGroups(wins,x){
  const R=results(),G=new Map();
  for(const h of wins){let key,name,when;
    if(h.k==='masters'){key='m';name='The Masters';when=(h.t.match(/\d{4}/)||[''])[0]}
    else if(h.k==='sc'){const s=h.t.split(' ')[0];key='sc'+s;name=`${s} Seasonal Cup`;when=(h.t.match(/\d{4}/)||[''])[0]}
    else if(h.k==='lc'){const g=R.GEN.find(G_=>h.t.startsWith(R.cupName(G_)));key='lc'+g;name=R.cupName(g);when=shortSeason(h.t)}
    else if(h.k==='title'){name=h.t.split(' champion')[0];key='t'+name;when=shortSeason(h.t)}
    else if(h.k==='sted'){key='st';name='The Stedefast';when=(h.t.match(/\d{4}/)||[''])[0]}
    else continue;
    if(!G.has(key))G.set(key,{name,h,n:0,when:[],ord:{masters:0,sc:1,title:2,lc:3,sted:4}[h.k]});const o=G.get(key);o.n++;o.when.push(when)}
  const list=[...G.values()].sort((a,b)=>a.ord-b.ord||b.n-a.n);
  return`<div class="cabinet">${list.map(o=>`<div class="tcell" title="${esc(o.when.join(', '))}">${trophyFor(o.h,x)}<span class="tn">${esc(o.name)}</span><span class="tx">×${o.n}</span><small>${esc(o.when.slice(-3).join(' · '))}${o.when.length>3?' …':''}</small></div>`).join('')}</div>`;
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
  const nm=a?a.name:param(),ini=nm.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  explore(m,{kind:'artist',kicker:'Artist',title:esc(nm),icon:`<span class="mono">${esc(ini)}</span>`,body:D=>a?artistPage(k,a,D):`<div class="card quiet"><p class="note">No sorted songs by this artist.</p></div>`})};
function artistPage(k,a,D){
  const R=results(),f=R.fn;
  const songs=a.songs.filter(x=>f.first[x]<D).map(x=>({x,min:f.mins(x,0,D),st:f.strm(x,0,D),wins:honours(x,D).filter(isWin).filter(h=>h.k!=='league').length})).sort((p,q)=>q.min-p.min);
  const tot=songs.reduce((s,r)=>s+r.min,0),plays=songs.reduce((s,r)=>s+r.st,0),wins=songs.reduce((s,r)=>s+r.wins,0);
  const comps=R.AC.filter(r=>r.a<D&&r.squads&&r.field.some(q=>q.k===k)).map(r=>{const sc=r.b<=D?r:Object.assign({},r,f.scoreArtists(r,D));return{r,roy:sc.royale.indexOf(k)+1,rep:sc.repertoire.indexOf(k)+1,fin:r.b<=D}}).reverse();
  const aoty=R.AOTY.filter(r=>r.complete&&E_().dmk(r.year,12,1)<=D).map(r=>({r,k:r.table.findIndex(t=>t.k===k)})).filter(o=>o.k>=0).reverse();
  const titles=[];const ry=comps.filter(c=>c.fin&&c.roy===1).length,rp=comps.filter(c=>c.fin&&c.rep===1).length,ay=aoty.filter(o=>o.k===0).length;
  if(ry)titles.push(`${ry>1?timesW(ry)+' ':''}Artiste Royale champion`);if(rp)titles.push(`${rp>1?timesW(rp)+' ':''}Repertoire Cup champion`);if(ay)titles.push(`${ay>1?timesW(ay)+' ':''}Artist of the Year`);
  return`${titles.length?`<div class="titles">${titles.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}
  <div class="two"><div class="col-l"><div class="stats s2"><div class="stat"><b>${fmtN(songs.length)}</b><span>sorted songs played</span></div><div class="stat"><b>${fmtN(tot/60000)}</b><span>minutes</span></div><div class="stat"><b>${fmtN(plays)}</b><span>plays</span></div><div class="stat"><b>${fmtN(wins)}</b><span>trophies won by its songs</span></div></div>
  ${comps.length?`<div class="card"><p class="kicker">Artist competitions</p><table class="tbl"><thead><tr><th>Season</th><th class="n">Artiste Royale</th><th class="n">Repertoire Cup</th></tr></thead><tbody>${comps.map(c=>`<tr class="${c.fin&&(c.roy===1||c.rep===1)?'champ':''}"><td>${esc(c.r.label)}${c.fin?'':'<small>In progress</small>'}</td><td class="n">${c.roy}${c.fin&&c.roy===1?' ★':''}</td><td class="n">${c.rep}${c.fin&&c.rep===1?' ★':''}</td></tr>`).join('')}</tbody></table></div>`:''}
  ${aoty.length?`<div class="card"><p class="kicker">Artist of the Year</p><div class="list compact">${aoty.map(o=>`<div class="item"><span><b>${o.r.year}</b></span><span>${o.k+1}${['st','nd','rd'][o.k]||'th'}</span><span class="num">${fmtN(o.r.table[o.k].streams)} plays</span></div>`).join('')}</div></div>`:''}
  </div><div class="col-r"><div class="card"><p class="kicker">Songs</p><table class="tbl"><thead><tr><th>Song</th><th class="n">Min</th><th class="n">Trophies</th></tr></thead><tbody>${songs.slice(0,LG.artistAll?9999:30).map(r=>`<tr><td>${song(r.x,D,{noArt:true,line:true})}<small>${esc(gname(genreOfEnt(r.x,D)||''))}</small></td><td class="n">${mm(r.min)}</td><td class="n">${r.wins||''}</td></tr>`).join('')}</tbody></table>
  ${songs.length>30&&!LG.artistAll?`<button type="button" class="btn ghost small" data-allsongs style="margin-top:10px">Show all ${songs.length}</button>`:''}</div></div></div>`;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-allsongs]')){LG.artistAll=true;render()}});
window.addEventListener('hashchange',()=>{LG.artistAll=false});

// ---------- record book ----------
SCREENS.records=m=>{LG.rec=LG.rec||{fam:'all',g:''};explore(m,{kind:'records',title:'Record book',icon:'<span class="bignum">§</span>',sub:'The best seasons, streaks, matches and hauls',body:D=>recordsPage(D)})};
// a score in minutes; a decimal appears when whole minutes would look level
const mmPair=(a,b)=>{let x=mm(a),y=mm(b);if(x===y&&a!==b){x=(a/60000).toFixed(1);y=(b/60000).toFixed(1)}return`${x}–${y}`};
// every decided head-to-head cup match up to D (heats aren't head-to-head)
function cupMatches(D){
  const R=results(),f=R.fn;R._cm=R._cm||new Map();if(R._cm.has(D))return R._cm.get(D);const out=[];
  const add=(m,r,cup,g,seedOf,name,href)=>{if(m.y==null||m.x==null||m.win==null||r.w[1]>D)return;const a=f.mins(m.x,r.w[0],r.w[1]),b=f.mins(m.y,r.w[0],r.w[1]),w=m.win,l=w===m.x?m.y:m.x;
    out.push({w,l,mw:w===m.x?a:b,ml:w===m.x?b:a,cup,g:g||genreOfEnt(w,r.w[1]),sw:seedOf(w),sl:seedOf(l),round:m.third?'Third-place match':r.label,name,href})};
  for(const g of R.GEN)for(const s of R.SEAS[g]){if(!s.lc)continue;const nm=`${R.cupName(g)} · ${s.label}`,href=`#cup/${encodeURIComponent(g)}/${s.a}`;for(const r of s.lc.rounds){if(r.kind==='heats')continue;for(const m of r.m)add(m,r,'lc',g,i=>s.lc.seed.get(i)||null,nm,href)}}
  for(const c of R.SC)for(const r of c.rounds||[]){if(!r.m)continue;for(const m of r.m)add(m,r,'sc',null,i=>{const k=c.stage1?c.stage1.indexOf(i):-1;return k>=0?k+1:null},c.name,`#seasonal/${c.a}`)}
  for(const c of R.MAS)for(const r of c.rounds||[]){if(!r.m)continue;for(const m of r.m)add(m,r,'ma',null,i=>{const k=c.seeds?c.seeds.indexOf(i):-1;return k>=0?k+1:null},c.name,`#masters/${c.year}`)}
  R._cm.set(D,out);return out}
const REC_FAMS=[['all','All'],['league','Leagues'],['lc','League Cups'],['sc','Seasonal Cups'],['ma','The Masters'],['awards','Song awards'],['artist','Artist competitions'],['album','Albums']];
function recordsPage(D){
  const R=results(),f=R.fn,F=LG.rec,cards=[];
  // card: fam, title, rows (each may carry .g for the genre filter), html per row; genre-less cards hide while a genre is picked
  const card=(fam,title,rows,fmt,o={})=>cards.push({fam,title,rows,fmt,noG:!!o.noG,note:o.note||''});
  const vs=(x,D)=>song(x,D);
  const num=(v,ctx)=>`<span class="num">${v}${ctx?`<small>${ctx}</small>`:''}</span>`;
  const cnt=(arr)=>{const m=new Map();for(const[x,g]of arr){const k=x+'|'+(g||'');m.set(k,{x,g,v:(m.get(k)||{v:0}).v+1})}return[...m.values()].sort((a,b)=>b.v-a.v)};
  // ---- leagues
  const titles=[],pts=[],champs=[],margins=[],releg=[],minsS=[],cls=[],best=new Map();
  for(const g of R.GEN){let prev=new Set(),streak=new Map();for(const s of R.SEAS[g]){if(!(s.complete&&s.b<=D))continue;
    const none=s.empty&&s.empty[0][0],P=s.res[0][0];
    if(!none){const x=P[0],p1=s.pts.get(x)||0,p2=P[1]!=null?s.pts.get(P[1])||0:0;titles.push([x,g]);champs.push({x,v:p1,s,g});margins.push({x,v:p1-p2,s,g,ru:P[1]})}
    P.forEach(x=>pts.push({x,v:s.pts.get(x)||0,s,g}));
    s.res.forEach((t,ti)=>t.forEach(st=>st.forEach(x=>minsS.push({x,v:f.mins(x,s.a,s.b),s,g,ti}))));
    const dn=new Set([].concat(...s.moves.down));for(const x of dn){const ti=s.res.findIndex(t=>t.some(st=>st.includes(x)));releg.push({x,v:s.pts.get(x)||0,s,g,ti})}
    const c=closeness(s,D);if(c!=null)cls.push({s,g,v:c});
    const prem=new Set(P);for(const x of prem){const v=(prev.has(x)?streak.get(x)||1:0)+1;streak.set(x,v);const b=best.get(x);if(!b||v>b.v)best.set(x,{x,v,g})}prev=prem}}
  const seasonCtx=o=>`${esc(gname(o.g))} · ${esc(o.s.label)}`;
  card('league','Most Premier titles',cnt(titles),o=>vs(o.x,D)+num(o.v));
  card('league','Longest Premier run',[...best.values()].sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(`${o.v} seasons`,esc(gname(o.g))));
  card('league','Most points in a Premier season',pts.sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(fmtPts(o.v)+' pts',seasonCtx(o)));
  card('league','Fewest points by a champion',champs.slice().sort((a,b)=>a.v-b.v),o=>vs(o.x,D)+num(fmtPts(o.v)+' pts',seasonCtx(o)));
  card('league','Biggest title margin',margins.slice().sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num('+'+fmtPts(o.v)+' pts',seasonCtx(o)));
  card('league','Most points while relegated',releg.sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(fmtPts(o.v)+' pts',`${TIERW[o.ti]||''} · ${seasonCtx(o)}`));
  card('league','Most minutes in a league season',minsS.sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(mm(o.v)+' min',seasonCtx(o)));
  const clRow=o=>`<a class="sn" href="#league/${encodeURIComponent(o.g)}/${o.s.a}"><span class="nm"><b>${esc(gname(o.g))} Premier</b></span><small>${esc(o.s.label)}</small></a>`+num(Math.round(o.v));
  card('league','Most competitive Premier seasons',cls.slice().sort((a,b)=>b.v-a.v),clRow,{note:'Closeness, 0–100'});
  card('league','Most lopsided Premier seasons',cls.slice().sort((a,b)=>a.v-b.v),clRow,{note:'Closeness, 0–100'});
  // ---- cups
  const M=cupMatches(D),mCtx=o=>`<a href="${o.href}">${esc(o.name)}</a> · ${esc(o.round)}`,score=o=>mmPair(o.mw,o.ml);
  const winners={lc:[],sc:[],ma:[]};
  for(const g of R.GEN)for(const s2 of R.SEAS[g])if(s2.lc&&s2.lc.top&&s2.b<=D){const x=s2.lc.top[0];winners.lc.push({x,g,seed:s2.lc.seed.get(x),name:`${R.cupName(g)} · ${s2.label}`,href:`#cup/${encodeURIComponent(g)}/${s2.a}`})}
  R.SC.filter(c=>c.complete&&c.b<=D).forEach(c=>{const x=c.top[0];winners.sc.push({x,g:genreOfEnt(x,c.b),seed:c.stage1.indexOf(x)+1,name:c.name,href:`#seasonal/${c.a}`})});
  R.MAS.filter(c=>c.complete&&c.end<=D).forEach(c=>{const x=c.top[0];winners.ma.push({x,g:genreOfEnt(x,c.end),seed:c.seeds.indexOf(x)+1,name:c.name,href:`#masters/${c.year}`})});
  const wCtx=o=>`<a href="${o.href}">${esc(o.name)}</a>`;
  for(const[cup,nm]of[['lc','League Cup'],['sc','Seasonal Cup'],['ma','Masters']]){
    const ms=M.filter(o=>o.cup===cup),dec=ms.filter(o=>o.mw!==o.ml);
    card(cup,cup==='lc'?'Most League Cups':cup==='sc'?'Most Laureate titles':'Most Masters titles',cnt(winners[cup].map(o=>[o.x,o.g])),o=>vs(o.x,D)+num(o.v));
    if(cup!=='ma'){
      card(cup,'Biggest win',dec.slice().sort((a,b)=>(b.mw-b.ml)-(a.mw-a.ml)),o=>vs(o.w,D)+num(score(o)+' min',mCtx(o)),{note:'Largest minutes margin'});
      card(cup,'Narrowest win',dec.slice().sort((a,b)=>(a.mw-a.ml)-(b.mw-b.ml)),o=>vs(o.w,D)+num(score(o)+' min',mCtx(o)),{note:'Ties and 0–0s left out'});
      card(cup,'Most minutes in a defeat',dec.filter(o=>o.ml>0).sort((a,b)=>b.ml-a.ml),o=>vs(o.l,D)+num(score(o)+' min',mCtx(o)),{note:'Score shown winner first'});
      card(cup,'Fewest minutes in a win',dec.slice().sort((a,b)=>a.mw-b.mw),o=>vs(o.w,D)+num(score(o)+' min',mCtx(o)));
    }
    card(cup,`Lowest seed to win the ${nm}`,winners[cup].filter(o=>o.seed).sort((a,b)=>b.seed-a.seed),o=>vs(o.x,D)+num('Seed '+o.seed,wCtx(o)));
    card(cup,'Biggest upset',(cup==='ma'?ms:dec).filter(o=>o.sw&&o.sl&&o.sw>o.sl).sort((a,b)=>(b.sw-b.sl)-(a.sw-a.sl)),o=>vs(o.w,D)+num(`Seed ${o.sw} beat ${o.sl}`,mCtx(o)),{note:'Biggest seed gap'});
  }
  // ---- song awards
  const so=R.SOTM.filter(r=>r.complete&&r.b<=D);
  card('awards','Most Gold Songs of the Month',cnt(so.filter(r=>r.top[0]!=null).map(r=>[r.top[0],genreOfEnt(r.top[0],r.b)])),o=>vs(o.x,D)+num(o.v));
  card('awards','Most plays by a Song of the Month',so.filter(r=>r.top[0]!=null).map(r=>({x:r.top[0],g:genreOfEnt(r.top[0],r.b),v:f.strm(r.top[0],r.a,r.b),r})).sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(fmtN(o.v)+' plays',esc(o.r.label)));
  card('awards','Most weeks in a Stedefast year',R.STED.filter(r=>r.complete&&r.b<=D&&r.table.length).map(r=>({x:r.table[0][0],g:genreOfEnt(r.table[0][0],r.b),v:r.table[0][1],y:r.year})).sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(o.v+' weeks',String(o.y)));
  // ---- all songs (shown under All)
  const tro=new Map();for(const[x,H]of R.HON)for(const h of H){if(h.d<D&&isWin(h)&&h.k!=='league')tro.set(x,(tro.get(x)||0)+1)}
  card('songs','Most trophies',[...tro].map(([x,v])=>({x,v,g:genreOfEnt(x,D)})).sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(o.v));
  card('songs','Biggest single day',f.sorted.filter(x=>f.first[x]<D&&genreOfEnt(x,D)).map(x=>({x,v:f.peak(x,0,D),g:genreOfEnt(x,D)})).sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(mm(o.v)+' min'));
  card('songs','Highest prestige',f.sorted.filter(x=>f.first[x]<D&&genreOfEnt(x,D)).map(x=>({x,v:f.prestigeAt(x,D).p,g:genreOfEnt(x,D)})).sort((a,b)=>b.v-a.v),o=>vs(o.x,D)+num(Math.floor(o.v)));
  // ---- artist and album competitions
  const art=(k,v,ctx)=>`${aLink(k)}${num(v,ctx)}`,alb=(k,v,ctx)=>`${albLink(k)}${num(v,ctx)}`;
  const comps=(L,key,ptsKey)=>L.filter(r=>r.complete&&r.b<=D&&r[key]).map(r=>{const o=r[key],P=r[ptsKey];return{k:o[0],v:P.get(o[0]),m:P.get(o[0])-P.get(o[1]),r}});
  const tally=L=>{const m=new Map();L.forEach(o=>m.set(o.k,(m.get(o.k)||0)+1));return[...m].map(([k,v])=>({k,v})).sort((a,b)=>b.v-a.v)};
  const roy=comps(R.AC,'royale','royalePts'),rep=comps(R.AC,'repertoire','repPts'),alr=comps(R.ALR,'royale','royalePts');
  const T=n=>n>1?'titles':'title';
  card('artist','Most Artiste Royale titles',tally(roy),o=>art(o.k,`${o.v} ${T(o.v)}`),{noG:true});
  card('artist','Most Repertoire Cup titles',tally(rep),o=>art(o.k,`${o.v} ${T(o.v)}`),{noG:true});
  card('artist','Highest Artiste Royale total',roy.slice().sort((a,b)=>b.v-a.v),o=>art(o.k,fmtPts(o.v)+' pts',esc(o.r.label)),{noG:true});
  card('artist','Biggest Artiste Royale winning margin',roy.slice().sort((a,b)=>b.m-a.m),o=>art(o.k,'+'+fmtPts(o.m)+' pts',esc(o.r.label)),{noG:true});
  card('artist','Highest Repertoire Cup total',rep.slice().sort((a,b)=>b.v-a.v),o=>art(o.k,fmtPts(o.v)+' pts',esc(o.r.label)),{noG:true});
  card('artist','Biggest Repertoire Cup winning margin',rep.slice().sort((a,b)=>b.m-a.m),o=>art(o.k,'+'+fmtPts(o.m)+' pts',esc(o.r.label)),{noG:true});
  card('artist','Most Artist of the Year titles',tally(R.AOTY.filter(r=>r.complete&&E_().dmk(r.year,12,1)<=D&&r.table.length).map(r=>({k:r.table[0].k}))),o=>art(o.k,`${o.v} ${T(o.v)}`),{noG:true});
  const artT=new Map();for(const[x,v]of tro){const k=R.B.artist[x].toLowerCase();artT.set(k,(artT.get(k)||0)+v)}
  card('artist','Most trophies won by an artist\'s songs',[...artT].map(([k,v])=>({k,v})).sort((a,b)=>b.v-a.v),o=>art(o.k,o.v+' trophies'),{noG:true});
  card('album','Most Album Royale titles',tally(alr),o=>alb(o.k,`${o.v} ${T(o.v)}`),{noG:true});
  card('album','Highest Album Royale total',alr.slice().sort((a,b)=>b.v-a.v),o=>alb(o.k,fmtPts(o.v)+' pts',esc(o.r.label)),{noG:true});
  card('album','Biggest Album Royale winning margin',alr.slice().sort((a,b)=>b.m-a.m),o=>alb(o.k,'+'+fmtPts(o.m)+' pts',esc(o.r.label)),{noG:true});
  const am=R.AOTM.filter(r=>r.complete&&r.b<=D&&r.table.length);
  card('album','Most Album of the Month wins',tally(am.map(r=>({k:r.table[0].k}))),o=>alb(o.k,`${o.v} ${o.v>1?'wins':'win'}`),{noG:true});
  card('album','Best Album of the Month',am.map(r=>({k:r.table[0].k,v:r.table[0].score,r})).sort((a,b)=>b.v-a.v),o=>alb(o.k,o.v.toFixed(1)+' per song',esc(o.r.label)),{noG:true});
  // ---- filter and draw
  const showFam=c=>F.fam==='all'||c.fam===F.fam;
  const vis=cards.filter(showFam).map(c=>{if(F.g&&c.noG)return null;const rows=(F.g?c.rows.filter(o=>o.g===F.g):c.rows).slice(0,5);return rows.length?Object.assign({},c,{rows}):null}).filter(Boolean);
  const hidG=F.g&&cards.some(c=>showFam(c)&&c.noG);
  const bar=`<div class="recbar"><div class="chips">${REC_FAMS.map(([k,l])=>`<button type="button" class="chip" data-recf="${k}" aria-pressed="${F.fam===k}">${l}</button>`).join('')}</div>
    <select class="sel" id="recG" aria-label="Genre"><option value="">All genres</option>${R.GEN.map(g=>`<option value="${esc(g)}" ${F.g===g?'selected':''}>${esc(gname(g))}</option>`).join('')}</select></div>`;
  const famName=Object.fromEntries(REC_FAMS.concat([['songs','Songs']]));
  const order=['songs','league','lc','sc','ma','awards','artist','album'];
  const sections=order.map(fm=>{const cs=vis.filter(c=>c.fam===fm);return cs.length?`${F.fam==='all'?`<h2 class="sech">${esc(famName[fm])}</h2>`:''}<div class="grid3">${cs.map(c=>`<div class="card"><p class="kicker">${esc(c.title)}${c.note?`<small> · ${esc(c.note)}</small>`:''}</p><div class="list compact rec">${c.rows.map((r,j)=>`<div class="item"><span class="rk">${j+1}</span>${c.fmt(r)}</div>`).join('')}</div></div>`).join('')}</div>`:''}).join('');
  return bar+(hidG?`<p class="note">Artist and album records have no genre, so they're hidden while a genre is picked.</p>`:'')+(sections||`<div class="card quiet"><p class="note">No records here yet.</p></div>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-recf]');if(b){LG.rec.fam=b.dataset.recf;render()}});
document.addEventListener('change',e=>{if(e.target.id==='recG'){LG.rec.g=e.target.value;render()}});

// ---------- trophy room: every trophy, its winners side by side ----------
SCREENS.trophies=m=>explore(m,{kind:'trophies',title:'Trophy room',icon:trophySVG('masters',{size:60}),sub:'Every trophy and medal, and how each winner did it',body:D=>trophyRoom(D)});
const ordn=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
// a winner's road through a cup: minutes in every round, and each match's score
function runOf(rounds,x){const R=results(),f=R.fn,lines=[];let tot=0;
  for(const r of rounds||[]){
    if(r.kind==='heats'){const hi=r.h.findIndex(h=>h.includes(x));if(hi<0)continue;const v=f.mins(x,r.w[0],r.w[1]);tot+=v;const rk=r.ranked?r.ranked[hi].indexOf(x)+1:0;lines.push(`${r.label}: ${rk?ordn(rk)+' in heat '+(hi+1)+', ':''}${mm(v)} min`);continue}
    const m=(r.m||[]).find(m=>!m.third&&(m.x===x||m.y===x));if(!m)continue;const o=m.x===x?m.y:m.x,v=f.mins(x,r.w[0],r.w[1]);tot+=v;
    lines.push(o==null?`${r.label}: bye`:`${r.label}: ${mmPair(v,f.mins(o,r.w[0],r.w[1]))} v ${R.B.name[o]}`)}
  return{tot,lines}}
function trophyRoom(D){
  const R=results(),f=R.fn;
  const who=w=>typeof w==='number'?song(w,D):w.alb?albLink(w.k):aLink(w.k);
  const tile=(svg,name,E,note,unit)=>{const w=E.slice().reverse(),vals=w.map(e=>e.v).filter(v=>v!=null),mx=Math.max(0,...vals),mn=Math.min(...vals),marks=vals.length>2&&mx>mn;
    const latest=w.length?(typeof w[0].w==='number'?R.B.name[w[0].w]:w[0].w.alb?albName(w[0].w.k):artistName(w[0].w.k)):'';
    return`<details class="tile"><summary>${svg}<b>${esc(name)}</b><small>${w.length?`${w.length} awarded · latest ${esc(latest)}`:(note||'Not awarded yet')}</small></summary>${w.length?`<p class="note cmpn">${esc(unit)}. Bars compare each winner with the best ever${w.some(e=>e.tip)?'; hover or long-press a winner for the whole run':''}.</p><div class="cmp">${w.map(e=>{const b=marks&&e.v===mx,k=marks&&e.v===mn;
      return`<div class="cw ${b?'best':''} ${k?'weak':''}" ${e.tip?`data-tip="${esc(e.tip)}" tabindex="0"`:''}><span class="cl">${esc(e.lab)}</span><span class="cn">${who(e.w)}</span><span class="cv"><b>${e.txt}</b>${e.sub?`<small>${e.sub}</small>`:''}${b?'<em class="mk best">Best</em>':''}${k?'<em class="mk weak">Weakest</em>':''}</span><i class="cbar"><i style="width:${mx>0&&e.v!=null?Math.max(2,100*e.v/mx).toFixed(1):0}%"></i></i></div>`}).join('')}</div>`:''}</details>`};
  const sec=(t,h)=>`<h2 class="sech">${esc(t)}</h2><div class="tiles">${h}</div>`;
  const out=[];
  const cupE=(lab,x,rounds,seed,extra)=>{const r=runOf(rounds,x);return{lab,w:x,v:r.tot,txt:`${mm(r.tot)} min`,sub:[seed?`Seed ${seed}`:'',extra||''].filter(Boolean).join(' · '),tip:[`${R.B.name[x]}: ${lab}`].concat(r.lines).join('|')}};
  const finalScore=(rounds,x)=>{const F=(rounds||[]).find(r=>r.kind==='final');if(!F)return'';const m=F.m.find(m=>!m.third);const o=m.x===x?m.y:m.x;return`final ${mmPair(f.mins(x,F.w[0],F.w[1]),f.mins(o,F.w[0],F.w[1]))}`};
  out.push(sec('The Masters',tile(trophySVG('masters',{size:72}),'The Masters',R.MAS.filter(r=>r.complete&&r.end<=D).map(r=>cupE(String(r.year),r.top[0],r.rounds,r.seeds.indexOf(r.top[0])+1,finalScore(r.rounds,r.top[0]))),'First awarded once a full year of Seasonal Cups has run','Minutes across the knockout run')));
  out.push(sec('Seasonal Cups',['Winter','Spring','Summer','Autumn'].map(se=>tile(trophySVG('seasonal',{season:se,size:72}),`${se} Seasonal Cup`,R.SC.filter(r=>r.complete&&r.b<=D&&r.name.startsWith(se)).map(r=>cupE(r.name.match(/\d{4}/)[0],r.top[0],r.rounds,r.stage1.indexOf(r.top[0])+1,finalScore(r.rounds,r.top[0]))),'','Minutes across the knockout run')).join('')));
  out.push(sec('Premier titles',R.GEN.map(g=>tile(trophySVG('title',{color:GCOL[g],size:72}),R.LEAGUE_NAMES[g][0][0],R.SEAS[g].filter(s=>s.complete&&s.b<=D&&!(s.empty&&s.empty[0][0])).map(s=>{const P=s.res[0][0],p1=s.pts.get(P[0])||0,p2=P[1]!=null?s.pts.get(P[1])||0:0;return{lab:s.label,w:P[0],v:p1,txt:`${fmtPts(p1)} pts`,sub:`+${fmtPts(p1-p2)} over 2nd`}}),'','Points in the title season')).join('')));
  out.push(sec('League Cups',R.GEN.map(g=>tile(trophySVG('leaguecup',{color:GCOL[g],size:72}),R.cupName(g),R.SEAS[g].filter(s=>s.lc&&s.lc.top&&s.b<=D).map(s=>cupE(s.label,s.lc.top[0],s.lc.rounds,s.lc.seed.get(s.lc.top[0]),finalScore(s.lc.rounds,s.lc.top[0]))),'','Minutes across the whole cup run')).join('')));
  out.push(sec('Yearly',tile(trophySVG('stedefast',{size:72}),'The Stedefast',R.STED.filter(r=>r.complete&&r.b<=D&&r.table.length).map(r=>({lab:String(r.year),w:r.table[0][0],v:r.table[0][1],txt:`${r.table[0][1]} weeks`,sub:r.table[1]?`+${r.table[0][1]-r.table[1][1]} over 2nd`:''})),'','Weeks played')));
  const acs=R.AC.filter(r=>r.complete&&r.b<=D&&r.royale),als=R.ALR.filter(r=>r.complete&&r.b<=D&&r.royale);
  const compE=(r,ord,P,alb)=>({lab:r.label,w:{k:ord[0],alb},v:P.get(ord[0]),txt:`${fmtPts(P.get(ord[0]))} pts`,sub:`+${fmtPts(P.get(ord[0])-P.get(ord[1]))} over 2nd`});
  out.push(sec('Artist trophies',tile(trophySVG('royale',{size:72}),'The Artiste Royale',acs.map(r=>compE(r,r.royale,r.royalePts)),'','Squad points')+tile(trophySVG('repertoire',{size:72}),'The Repertoire Cup',acs.map(r=>compE(r,r.repertoire,r.repPts)),'','Depth points')));
  const am=R.AOTM.filter(r=>r.complete&&r.b<=D&&r.table.length);
  out.push(sec('Album trophies',tile(trophySVG('albumroyale',{size:72}),'The Album Royale',als.map(r=>compE(r,r.royale,r.royalePts,true)),R.ALB.size?'':'Import your Spotify zip again to add albums','Squad points')
    +tile(trophySVG('album',{size:72}),'Album of the Month',am.map(r=>({lab:r.label,w:{k:r.table[0].k,alb:true},v:r.table[0].score,txt:`${r.table[0].score.toFixed(1)} per song`,sub:`${fmtN(r.table[0].streams)} plays, ${r.table[0].n} songs`})),R.ALB.size?'':'Import your Spotify zip again to add albums','Plays per song that month')));
  const so=R.SOTM.filter(r=>r.complete&&r.b<=D),pl=(r,x)=>({lab:r.label,w:x,v:f.strm(x,r.a,r.b),txt:`${fmtN(f.strm(x,r.a,r.b))} plays`});
  out.push(sec('Medals',[['gold','Gold'],['silver','Silver'],['bronze','Bronze']].map(([m,l],j)=>tile(trophySVG('medal',{metal:m,size:72}),`${l} Song of the Month`,so.filter(r=>r.top[j]!=null).map(r=>pl(r,r.top[j])),'','Plays that month')).join('')
    +R.GEN.map(g=>tile(trophySVG('medal',{color:GCOL[g],size:72}),`The ${R.SOTM_NAME[g]} Song of the Month`,so.filter(r=>r.genre[g]!=null).map(r=>pl(r,r.genre[g])),'','Plays that month')).join('')
    +tile(trophySVG('medal',{metal:'gold',color:'#6b2b4a',size:72}),'Artiste Royale top song',acs.map(r=>({lab:r.label,w:r.topSong,v:r.songPts.get(r.topSong)||0,txt:`${fmtPts(r.songPts.get(r.topSong)||0)} pts`})),'','Points over the season')));
  return out.join('');
}

// ---------- honours table: every song or artist with its trophies and medals, sortable and filterable ----------
const HCOLS={songs:[['total','Trophies'],['masters','Masters'],['laureate','Laureate'],['premier','Premier titles'],['lc','League Cups'],['sted','Stedefast'],['div','Lower-tier titles'],['gold','Gold'],['silver','Silver'],['bronze','Bronze'],['genre','Genre awards'],['ar','Royale top song'],['sq','Champion squads']],
  albums:[['total','Trophies'],['alr','Album Royale'],['aotm','Album of the Month'],['masters','Masters'],['laureate','Laureate'],['premier','Premier titles'],['lc','League Cups'],['sted','Stedefast'],['gold','Gold'],['silver','Silver'],['bronze','Bronze'],['genre','Genre awards']],
  artists:[['total','Trophies'],['royale','Artiste Royale'],['rep','Repertoire Cup'],['aoty','Artist of the Year'],['masters','Masters'],['laureate','Laureate'],['premier','Premier titles'],['lc','League Cups'],['sted','Stedefast'],['gold','Gold'],['silver','Silver'],['bronze','Bronze'],['genre','Genre awards']]};
SCREENS.honours=m=>{LG.hon=LG.hon||{mode:'songs',sort:'total',dir:-1,q:'',g:'',has:'',n:60};
  explore(m,{kind:'trophies',kicker:'Awards',title:'Honours table',icon:trophySVG('title',{color:'#b08d57',size:60}),sub:'Every song or artist that has won something, most decorated first',body:D=>honoursPage(D)});};
function honCount(x,D){const c={total:0,masters:0,laureate:0,premier:0,lc:0,sted:0,div:0,gold:0,silver:0,bronze:0,genre:0,ar:0,sq:0};
  for(const h of honours(x,D)){if(h.k==='masters'&&h.w===8)c.masters++;else if(h.k==='sc'&&h.w===5)c.laureate++;else if(h.k==='title')c.premier++;else if(h.k==='lc'&&h.w===3)c.lc++;else if(h.k==='sted')c.sted++;else if(h.k==='league')c.div++;
    else if(h.k==='sotm'){c[h.t.startsWith('Gold')?'gold':h.t.startsWith('Silver')?'silver':'bronze']++}else if(h.k==='sotmg')c.genre++;else if(h.k==='ar')c.ar++;else if(h.k==='arsq'||h.k==='alsq')c.sq++}
  c.total=c.masters+c.laureate+c.premier+c.lc+c.sted;return c}
function honRows(D){
  const R=results(),H=LG.hon,rows=[];
  if(H.mode==='songs'){for(const x of R.HON.keys()){if(R.fn.first[x]>=D)continue;const g=genreOfEnt(x,D);const c=honCount(x,D);if(!Object.values(c).some(v=>v))continue;rows.push({x,name:R.B.name[x],artist:R.B.artist[x],g,c})}}
  else if(H.mode==='albums'){const alr=new Map(),aotm=new Map();
    R.ALR.filter(r=>r.complete&&r.b<=D&&r.royale).forEach(r=>alr.set(r.royale[0],(alr.get(r.royale[0])||0)+1));
    R.AOTM.filter(r=>r.complete&&r.b<=D&&r.table.length).forEach(r=>aotm.set(r.table[0].k,(aotm.get(r.table[0].k)||0)+1));
    for(const[k,al]of R.ALB){const c={total:0,alr:alr.get(k)||0,aotm:aotm.get(k)||0,masters:0,laureate:0,premier:0,lc:0,sted:0,gold:0,silver:0,bronze:0,genre:0};
      for(const x of al.songs){if(R.fn.first[x]>=D)continue;if(H.g&&genreOfEnt(x,D)!==H.g)continue;const s=honCount(x,D);for(const key of['masters','laureate','premier','lc','sted','gold','silver','bronze','genre'])c[key]+=s[key]}
      c.total=c.masters+c.laureate+c.premier+c.lc+c.sted+c.alr+c.aotm;
      if(!Object.values(c).some(v=>v))continue;rows.push({k,name:al.name,artist:al.artist,alb:true,c})}}
  else{const roy=new Map(),rep=new Map(),ay=new Map();
    R.AC.filter(r=>r.complete&&r.b<=D&&r.royale).forEach(r=>{roy.set(r.royale[0],(roy.get(r.royale[0])||0)+1);rep.set(r.repertoire[0],(rep.get(r.repertoire[0])||0)+1)});
    R.AOTY.filter(r=>r.complete&&E_().dmk(r.year,12,1)<=D&&r.table.length).forEach(r=>ay.set(r.table[0].k,(ay.get(r.table[0].k)||0)+1));
    for(const[k,ar]of R.ART){const c={total:0,royale:roy.get(k)||0,rep:rep.get(k)||0,aoty:ay.get(k)||0,masters:0,laureate:0,premier:0,lc:0,sted:0,gold:0,silver:0,bronze:0,genre:0};
      for(const x of ar.songs){if(R.fn.first[x]>=D)continue;if(H.g&&genreOfEnt(x,D)!==H.g)continue;const s=honCount(x,D);for(const key of['masters','laureate','premier','lc','sted','gold','silver','bronze','genre'])c[key]+=s[key]}
      c.total=c.masters+c.laureate+c.premier+c.lc+c.sted+c.royale+c.rep+c.aoty;
      if(!Object.values(c).some(v=>v))continue;rows.push({k,name:ar.name,c})}}
  const q=H.q.trim().toLowerCase();
  let out=rows.filter(r=>(!q||(r.artist||r.name).toLowerCase().includes(q)||r.name.toLowerCase().includes(q))&&(!H.g||H.mode!=='songs'||r.g===H.g)&&(!H.has||r.c[H.has]>0));
  const cols=HCOLS[H.mode].map(c=>c[0]);
  out.sort((a,b)=>{const d=H.dir*((a.c[H.sort]||0)-(b.c[H.sort]||0));if(d)return d;for(const k of cols){const e=(b.c[k]||0)-(a.c[k]||0);if(e)return e}return a.name.localeCompare(b.name)});
  return out;
}
function honoursPage(D){
  const R=results(),H=LG.hon,cols=HCOLS[H.mode];
  return`<div class="honbar"><div class="seg" role="tablist"><button type="button" role="tab" data-hmode="songs" aria-selected="${H.mode==='songs'}">Songs</button><button type="button" role="tab" data-hmode="artists" aria-selected="${H.mode==='artists'}">Artists</button><button type="button" role="tab" data-hmode="albums" aria-selected="${H.mode==='albums'}">Albums</button></div>
    <input type="search" class="search" id="honQ" placeholder="Filter by ${H.mode==='songs'?'song or artist':H.mode==='albums'?'album or artist':'artist'}" value="${esc(H.q)}" aria-label="Filter by artist">
    <select class="sel" id="honG" aria-label="Genre"><option value="">All genres</option>${R.GEN.map(g=>`<option value="${esc(g)}" ${H.g===g?'selected':''}>${esc(gname(g))}</option>`).join('')}</select>
    <select class="sel" id="honH" aria-label="Has won"><option value="">Has won anything</option>${cols.filter(c=>c[0]!=='total').map(([k,l])=>`<option value="${k}" ${H.has===k?'selected':''}>Has won: ${esc(l)}</option>`).join('')}</select></div>
  <div id="honTbl">${honTable(D)}</div>`;
}
function honTable(D){
  const H=LG.hon,cols=HCOLS[H.mode],rows=honRows(D),shown=rows.slice(0,H.n);
  const th=cols.map(([k,l])=>`<th class="n sortable ${H.sort===k?'on':''}" data-hsort="${k}" aria-sort="${H.sort===k?(H.dir<0?'descending':'ascending'):'none'}"><button type="button">${esc(l)}${H.sort===k?(H.dir<0?' ▾':' ▴'):''}</button></th>`).join('');
  return`<p class="note">${fmtN(rows.length)} ${H.mode} · sorted by ${esc(cols.find(c=>c[0]===H.sort)[1].toLowerCase())}, ${H.dir<0?'most':'fewest'} first. Tap a column to sort.</p>
  <div class="honwrap"><table class="tbl compact hon"><thead><tr><th class="stick">#</th><th class="stick2">${H.mode==='songs'?'Song':H.mode==='albums'?'Album':'Artist'}</th>${th}</tr></thead><tbody>${shown.map((r,j)=>`<tr style="--i:${j}"><td class="rk stick">${j+1}</td><td class="stick2">${H.mode==='songs'?`${line(r.x,D)}${r.g?`<small>${esc(r.g)}</small>`:''}`:r.alb?albLink(r.k):`<a class="al" href="#artist/${encodeURIComponent(r.k)}"><b>${esc(r.name)}</b></a>`}</td>${cols.map(([k])=>`<td class="n ${H.sort===k?'on':''} ${r.c[k]?'':'z'}">${r.c[k]||'·'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  ${rows.length>shown.length?`<button type="button" class="btn ghost small" data-hmore>Show ${Math.min(100,rows.length-shown.length)} more</button>`:''}`;
}
function drawHon(){const el=$('#honTbl');if(el)el.innerHTML=honTable(LG.PD||viewDay())}
document.addEventListener('click',e=>{
  const m=e.target.closest('[data-hmode]');if(m){LG.hon.mode=m.dataset.hmode;LG.hon.sort='total';LG.hon.dir=-1;LG.hon.has='';LG.hon.n=60;render();return}
  const s=e.target.closest('[data-hsort]');if(s){const k=s.dataset.hsort;if(LG.hon.sort===k)LG.hon.dir*=-1;else{LG.hon.sort=k;LG.hon.dir=-1}drawHon();return}
  if(e.target.closest('[data-hmore]')){LG.hon.n+=100;drawHon()}
});
document.addEventListener('input',e=>{if(e.target.id==='honQ'){LG.hon.q=e.target.value;LG.hon.n=60;drawHon()}});
document.addEventListener('change',e=>{if(e.target.id==='honG'){LG.hon.g=e.target.value;drawHon()}else if(e.target.id==='honH'){LG.hon.has=e.target.value;drawHon()}});

// ---------- the ⓘ explanations ----------
const INFO={
 league:['Genre leagues','Each genre runs a pyramid of leagues: the Premier at the top, then the Second tier and lower tiers, with the Pool underneath for every other song in the genre. A season has 4 equal rounds. Each round, songs are placed by minutes and score 25, 18, 15, 12, 10, 8, 6, 4, 2, 1 for the top ten and 1 point for any other song that was played; ties split the points. Season ties go to countback (more 1sts, then 2nds…), then total minutes, then the window extends back a week at a time. At the end, the bottom songs go down and the top songs come up; some boundaries have a play-in decided by a tiebreak. The top songs in the Pool by minutes come up into the bottom tier. A league nobody listened to all season crowns no champion.','Rounds: the season is split into 4 equal rounds. In each round every song in the league is placed by its minutes in that round; 1st to 10th score 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1, and every other song that was played scores 1. Songs level on minutes split the points for the places they share.|Table order: points, then countback (most 1st places, then most 2nd places and so on), then total minutes in the season, then minutes over a window that reaches back a week further at a time until the tie breaks.|Moving up and down: the numbers for this genre are below. Where a play-in is marked, the songs just outside the automatic places are separated by a tiebreak. If a league ends up short (a song left the genre, say), the gap is filled from the tier below, and that vacancy cascades down to the Pool.|The Pool: every song in the genre that isn\'t in a league. Its songs with the most minutes over the season come up into the bottom tier. A song that changes genre leaves its league straight away and forfeits the rest of the season.|No champion: a league in which no song was played all season crowns no champion; promotion and relegation still run on the tiebreakers.'],
 leaguecup:['League Cups','Each genre\'s cup runs alongside its league season. Lower tiers play first, in heats or one-on-one rounds; songs are re-ranked by minutes after each round and paired best against worst. Higher tiers join later (marked Bye), and the Premier joins at the knockout bracket. Every match is won by more minutes in that round; ties extend the window back a week at a time. The winner, runner-up and both semifinalists qualify for next season\'s Seasonal Cup.','Schedule: the cup runs over the league season, split into equal rounds. Every match is played over one round\'s window and won by more minutes in it; a tie looks back a week further at a time until it breaks. A song that leaves the genre forfeits.|Draws: in the early rounds, songs are ranked by minutes in the round they just played and paired best against worst, with newcomers placed against the lowest-ranked survivors. Seeds (shown before each name) come from last season\'s league order, top tier first. From the knockout bracket on, the draw is fixed, like a tennis bracket. The final is played alongside a third-place match.|Rewards: the winner and runner-up take the cup and its runner-up honour, and both finalists and both semifinalists qualify for the next Seasonal Cup.'],
 seasonal:['Seasonal Cups','Every season, 64 songs from all genres. Each genre sends five guaranteed songs from the season before (its League Cup winner, runner-up and semifinalists, plus its Premier champion), and 19 more at-large spots are shared out by each genre\'s share of listening. Stage 1 ranks all 64 by days played, and the top 40 go through, seeded by that rank. Stage 2 puts them in 8 groups ranked by plays. Group winners go straight to the round of 16, and 2nd and 3rd play a first knockout round. Knockout matches are won by minutes, one week each. The winner is that season\'s Laureate.','Who qualifies: each genre\'s League Cup winner, runner-up and two semifinalists, plus its Premier champion. A song that qualifies twice frees its extra spot, and the 19 at-large spots (and any freed spots) are shared between genres by each genre\'s share of last season\'s listening, going to its next-best songs.|Stage 1 runs from the start of the season to roughly halfway to the knockouts. All 64 are ranked by days played, then plays, then minutes. The top 40 go through and that rank is their seed.|Stage 2 runs until the knockouts. The 40 are snake-seeded into 8 groups of five and ranked by plays, then days, then minutes. Group winners skip knockout round 1; 2nd and 3rd place play it.|Knockouts: the last five weeks of the season, one week per round: round 1, round of 16, quarterfinals, semifinals and the final (with a third-place match). Matches are won by minutes; ties look back a week further at a time.'],
 masters:['The Masters','Once a year, for the year\'s finest. 80 songs qualify from the year before: Seasonal Cup finalists and semifinalists, League Cup winners and Premier champions, with extra spots shared by genre when a song qualifies twice. The 4 Laureates go straight through; everyone else plays a league phase over December and January, and the top 44 by minutes join them. The 48 are seeded, and seeds 1–16 skip the first round. Each knockout match is best of three: most minutes, most days played and biggest single day. Six rounds from February to November.','Qualifying year: December 1 to November 30. Qualifiers: Seasonal Cup finalists and semifinalists, League Cup winners and Premier champions from that year; when a song qualifies more than once its extra places pass to the next songs from the genres concerned, so 80 qualify in all.|League phase: December and January. The 4 Laureates (Seasonal Cup winners) go straight through; the other 76 are ranked by minutes, and the top 44 join them.|Seeding and bracket: the 48 are seeded, Laureates first, then by league-phase order. Seeds 17 to 48 play round 1 (16 matches); seeds 1 to 16 enter in the round of 32. The bracket is fixed from there.|Matches: best of three categories over the round\'s window: most minutes, most days played, and the biggest single day. Each category that ends level looks back a week further at a time. Rounds run from February to November, ending with the final and a third-place match.'],
 sotm:['Song of the Month','Each calendar month, the song with the most plays wins Gold, then Silver and Bronze; ties go to minutes. Each genre also has its own award, named for an artist (the Keith Urban Song of the Month, and so on). It\'s a commemorative medal rather than a major trophy. Until the month ends, songs are only leading.','Plays count every listen of 30 seconds or more in the calendar month. Gold, Silver and Bronze go to the three songs with the most plays; ties go to minutes. The genre awards go to the most-played song in each genre, using the genre the song is in at the end of the month. Medals are commemorative: they appear in the honours table but don\'t count as trophies.'],
 stedefast:['The Stedefast','The year\'s most steadfast song: +1 for every week (a 7-day block from December 1) that a song is played at least once. Most weeks by November 30 wins a trophy. Ties go to more plays, then more minutes, then the window extends back a week at a time.','Weeks are 7-day blocks counted from December 1; the last block of the year absorbs any leftover days. A song scores one point for every week in which it is played at least once (a play is 30 seconds or more). The most weeks by November 30 wins. Ties go to more plays, then more minutes, then a window that reaches back a week further at a time.'],
 royale:['The Artiste Royale','Every season, the 16 artists with the biggest single month last season qualify, one spot each. Each enters a squad of 3 songs, chosen 80% by last season\'s volume and 20% by its trajectory in last season\'s final round. All 48 songs play a league season of 4 rounds placed by minutes, scoring 50, 42, 36… down to 1 for 24th; ties split the points. An artist\'s score is its 3 songs\' total. Ties go to countback, then total minutes. The top song earns a medal.','Qualification: every artist\'s best single calendar month of minutes last season, counting only sorted songs. The 16 biggest qualify, one spot each.|Squads: each song the artist played last season gets 0.8 × (its minutes last season ÷ the artist\'s top song\'s minutes) + 0.2 × (its minutes in last season\'s final round ÷ the best in that round). The top three make the squad.|Rounds: the season splits into 4 equal rounds. All 48 squad songs are placed by minutes in the round: 50, 42, 36, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10, then 9 down to 1 for 24th. Songs with no minutes score nothing; ties split the points.|Standings: an artist\'s score is its three songs\' total. Ties go to countback (more 1st places among its songs, then 2nds…), then total minutes. The squad song with the most points (ties: minutes) wins the top-song medal, and the champion\'s three songs are recorded as a champion squad.'],
 repertoire:['The Repertoire Cup','The same 16 artists as The Artiste Royale, measured on depth. Each round, artists are placed by how many different songs had 3 or more plays in that round, scoring 50, 42, 36… like The Artiste Royale. Ties go to the count at 4+ plays, then 5+ and so on, then total plays.','Field: the same 16 artists as The Artiste Royale.|Rounds: in each of the 4 rounds, an artist counts how many different sorted songs reached 3 or more plays in that round. Artists are placed on that count and score 50, 42, 36… like The Artiste Royale. Ties go to the count of songs at 4+ plays, then 5+ and so on, then total plays; artists still level split the points. An artist with no song at 3+ scores nothing that round.|Standings: total points across the rounds; ties go to the counts summed over the rounds, in the same order.'],
 aoty:['Artist of the Year','The artist with the most plays across all its sorted songs from December 1 to November 30. No tournament, just the year\'s total.','Plays from every sorted song by the artist between December 1 and November 30, counting songs that are in a genre at the time. The most plays wins; there is no tournament.'],
 rankings:['Rankings','A monthly top 25 of what\'s hot right now. The score is 90% recent minutes and 10% recent days played, with older listening fading by half every month. Each list is published on the 1st and covers the month before, and a ranked song carries its rank until the next list. Rankings are for show and feed no competition; prestige is the separate lifetime score on song pages.','On the 1st of each month, every sorted song is scored over the previous 365 days. Each day\'s minutes and each day played count by 0.5 to the power of (age in days ÷ 30), so a month-old play counts half. Score = 0.9 × (weighted minutes ÷ the top weighted minutes) + 0.1 × (weighted days ÷ the top weighted days), shown out of 100. The top 25 are published.|Prestige, on song pages, is a lifetime score from 0 to 100: 60% from minutes, 100 × m² ÷ (m² + 430²) with m in minutes, and 40% from weeks played, 100 × w³ ÷ (w³ + 68³).'],
 albumroyale:['The Album Royale','The Artiste Royale\'s format with albums instead of artists. Every season, the 16 albums with the biggest single month last season qualify, one spot each; an album needs at least 3 songs played last season to field a squad, which leaves singles out. Each enters its top 3 songs, and all 48 play a league season of 4 rounds placed by minutes, scoring 50, 42, 36… down to 1 for 24th. An album\'s score is its 3 songs\' total.','Albums: a song belongs to the album it was most often played from in your Spotify files. Deluxe and remastered editions count as separate albums.|Squads: chosen exactly as in The Artiste Royale, 80% last season\'s volume and 20% its trajectory in last season\'s final round.|Rounds and points: identical to The Artiste Royale, on the same dates. Ties go to countback, then total minutes. The champion\'s three songs are recorded as a champion squad on their pages.'],
 aotm:['Album of the Month','Each calendar month, the album with the most plays per song wins. The per-song count divides the album\'s plays that month by every song from it you have ever played, so one track on repeat doesn\'t win it. Only albums with at least 7 songs played across your history can win.','Plays count listens of 30 seconds or more to sorted songs in a genre. \'Ever played\' means up to the end of that month, so later listening never changes an earlier winner. Ties go to total plays, then minutes. Albums come from your Spotify files; deluxe editions count separately.'],
 closeness:['Closeness','How evenly a Premier league\'s listening was shared, from 0 to 100. Every pair of songs in the league is scored by how evenly their minutes over the season split: 100 if dead even, 0 if one song had all of them. The league\'s score is the average over all pairs.','For two songs with minutes a and b, the pair scores 100 × (1 − |a − b| ÷ (a + b)). Pairs where neither song was played are left out. During a season the score uses the minutes so far. The genre\'s figure is the average over its finished Premier seasons. Only Premier leagues get a score, because lower tiers hold many unplayed songs that would drag every score down.']};
const INFO_LC={'Christian':'Preliminary: the Third tier\'s bottom 12 play 6 matches.|Round 2: the 6 winners join the Third tier\'s other 42, best against worst (24 matches).|Round 3: the Second tier\'s 16 join, each against one of the lowest-ranked survivors (20 matches).|Knockout: the Premier\'s 12 join the 20 winners for a round of 32.','Country':'Heats: the Third tier (48 songs) and the Fourth tier (96) are drawn from pots into 24 heats of six: two Third-tier songs and four Fourth-tier songs each. The top two go through.|Round 2: the 24 heat winners each meet a runner-up, best against worst (24 matches).|Round 3: the Second tier\'s 16 join against the lowest-ranked survivors (20 matches).|Knockout: the Premier\'s 12 join the 20 winners for a round of 32.','Country Folk':'Round 1: the Third tier\'s 24 play 12 matches, best against worst.|Round 2: the Second tier\'s 12 join, one against each winner (12 matches).|Round 3: the 12 winners play 6 matches.|Knockout: the Premier\'s 10 join. Seeds 1 to 6 meet the 6 winners and seeds 7 to 10 play each other, for a round of 16.','Instrumental':'Round 1: the Third tier\'s 16 play 8 matches.|Round 2: the Second tier\'s 16 join. Its top 8 meet the 8 winners and its other 8 play each other (12 matches).|Round 3: the 12 winners play 6 matches.|Knockout: the Premier\'s 10 join. Seeds 1 to 6 meet the 6 winners and seeds 7 to 10 play each other, for a round of 16.','Pop':'Heats: the Third tier (32 songs) and the Fourth tier (64) are drawn from pots into 16 heats of six. The 16 heat winners and the 10 best runners-up go through.|Round 2: the Second tier\'s 14 join against the lowest-ranked of those 26 (20 matches).|Knockout: the Premier\'s 12 join the 20 winners for a round of 32.','Reflective Pop':'Byes: each Third-tier league\'s top two skip the heats.|Heats: the other 48 Third-tier songs are drawn into 8 heats of six; the top two go through.|Round 2: the 8 heat winners meet the 8 runners-up (8 matches).|Round 3: the Second tier\'s top 14 meet the 6 byes and the 8 Round 2 winners; its other 4 play each other (16 matches).|Knockout: the Premier\'s 16 join the 16 winners for a round of 32.','Soundtrack':'Heats: the Third tier\'s 36 songs are drawn into 6 heats of six; the top four go through.|Round 2: the Second tier\'s 16 join against the lowest-ranked of those 24 (20 matches).|Knockout: the Premier\'s 12 join the 20 winners for a round of 32.','Worship':'Heats: the Third tier (32 songs) and the Fourth tier (48) are drawn from pots into 16 heats of five. The top three go through.|Round 2: heat winners meet third-placed songs, and runners-up play each other (24 matches).|Round 3: the Second tier\'s 16 join against the lowest-ranked survivors (20 matches).|Knockout: the Premier\'s 12 join the 20 winners for a round of 32.','Folk/Indie':'Heats: the Third tier (48 songs) and the Fourth tier (96) are drawn from pots into 24 heats of six: two Third-tier songs and four Fourth-tier songs each. The top two go through.|Round 2: the 24 heat winners each meet a runner-up, best against worst (24 matches).|Round 3: the Second tier\'s 16 join against the lowest-ranked survivors (20 matches).|Knockout: the Premier\'s 12 join the 20 winners for a round of 32.'};
// a genre's pyramid, from the setup tables, for the advanced league rules
function pyramidText(g){const E=E_(),S=E.SETUP[g],P=E.PRC[g];if(!S)return'';const T=S[1];
  return T.map(([sz,nl],ti)=>{const up=ti>0?P[ti-1].a:0,pi=ti>0?P[ti-1].c:0,dn=P[ti].r,name=TIERW[ti]+(nl>1?` (${nl} leagues of ${sz})`:` (${sz} songs)`);
    const bits=[];if(up)bits.push(`top ${up}${nl>1?' of each':''} go up`);if(pi)bits.push(`next ${pi} play-in`);if(dn)bits.push(`bottom ${dn}${nl>1?' of each':''} go down`);
    return`${name}: ${bits.join(', ')||'—'}`}).concat([`The Pool: top ${P[T.length-1].a} by minutes come up`]).join('|')}
function infoParas(t){return t.split('|').map(p=>`<p>${esc(p)}</p>`).join('')}
function openInfo(k){const[key,arg]=k.split(':'),t=INFO[key];if(!t)return;let back=$('#infoBack');if(!back){back=document.createElement('div');back.id='infoBack';back.className='tlback';document.body.appendChild(back);const d=document.createElement('div');d.id='infoBox';d.className='infobox';d.setAttribute('role','dialog');document.body.appendChild(d)}
  const d=$('#infoBox'),adv=!!ST.prefs.infoAdv;
  let more=infoParas(t[2]);
  if(key==='leaguecup'&&arg&&INFO_LC[arg])more=`<h3 class="infoh3">${esc(cupNameOf(arg))}: this cup's format</h3>${infoParas(INFO_LC[arg])}<h3 class="infoh3">Every League Cup</h3>`+more;
  if(key==='league'&&arg)more+=`<h3 class="infoh3">The ${esc(gname(arg))} pyramid · ${E_().SETUP[arg][0]}-month seasons</h3>${infoParas(pyramidText(arg))}`;
  d.innerHTML=`<div class="infoh"><h2>${esc(t[0])}</h2><label class="advt"><input type="checkbox" data-infoadv ${adv?'checked':''}><span>Advanced</span></label><button type="button" class="btn ghost small" data-infoclose>Close</button></div><div class="infob ${adv?'adv':''}"><div class="ib-basic"><p>${esc(t[1])}</p></div><div class="ib-adv"><p class="kicker">Full rules</p>${more}</div></div>`;
  requestAnimationFrame(()=>{back.classList.add('on');d.classList.add('on')})}
const cupNameOf=g=>E_().cupName(g);
function closeInfo(){const b=$('#infoBack'),d=$('#infoBox');if(b){b.classList.remove('on');d.classList.remove('on')}}
document.addEventListener('click',e=>{const i=e.target.closest('[data-info]');if(i){openInfo(i.dataset.info);return}if(e.target.closest('[data-infoclose]')||e.target.id==='infoBack')closeInfo()});
document.addEventListener('change',e=>{if(e.target.matches('[data-infoadv]')){ST.prefs.infoAdv=e.target.checked;saveSoon('prefs');const b=$('#infoBox .infob');if(b)b.classList.toggle('adv',e.target.checked)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeInfo()});

// ---------- hover card: brief stats for any song name (long-press on a phone) ----------
function cardHTML(x){const R=results(),D=LG.PD||viewDay(),f=R.fn,g=genreOfEnt(x,D),P=f.prestigeAt(x,D),poll=R.POLLS.filter(p=>p.d<=D).pop(),rk=poll?poll.rank[x]:0;
  const wins=honours(x,D).filter(isWin).filter(h=>h.k!=='league').length,meds=honours(x,D).filter(h=>/^(sotm|sotmg|ar)$/.test(h.k)).length;
  return`<div class="hc-top"${g?` style="--gc:${GCOL[g]}"`:''}><b>${esc(R.B.name[x])}</b><small>${esc(R.B.artist[x])}${g?' · '+esc(gname(g)):''}</small></div>
  <div class="hc-grid"><span><b>${Math.floor(P.p)}</b>prestige</span><span><b>${rk?'#'+rk:'–'}</b>${poll?esc(poll.label):'rank'}</span><span><b>${fmtN(P.m)}</b>minutes</span><span><b>${wins}</b>trophies${meds?` · ${meds} medals`:''}</span></div>`}
(()=>{let t=null,card=null,pressed=false;const SEL='a.sn[data-x],a.qtile[data-x],[data-tip]';
  const tipHTML=tx=>{const L=tx.split('|');return`<div class="hc-top"><b>${esc(L[0])}</b></div><div class="hc-lines">${L.slice(1).map(l=>`<span>${esc(l)}</span>`).join('')}</div>`};
  const show=(a)=>{if(!LG.R)return;let html;if(a.dataset.tip!=null)html=tipHTML(a.dataset.tip);else{const x=+a.dataset.x;if(isNaN(x))return;html=cardHTML(x)}
    if(!card){card=document.createElement('div');card.className='hcard';document.body.appendChild(card)}
    card.innerHTML=html;card.classList.toggle('tip',a.dataset.tip!=null);const r=a.getBoundingClientRect(),w=card.offsetWidth||260;let left=Math.min(window.innerWidth-w-10,Math.max(10,r.left));let top=r.bottom+8;
    card.style.left=left+'px';card.style.top=(top+window.scrollY)+'px';card.classList.add('on');
    const h=card.offsetHeight;if(r.bottom+8+h>window.innerHeight-60)card.style.top=(r.top-h-8+window.scrollY)+'px'};
  const hide=()=>{clearTimeout(t);if(card)card.classList.remove('on')};
  const pick=e=>e.target.closest('.cw[data-tip]')||e.target.closest(SEL);
  document.addEventListener('mouseover',e=>{if(!matchMedia('(hover:hover)').matches)return;const a=pick(e);if(!a)return;clearTimeout(t);t=setTimeout(()=>show(a),a.dataset.tip!=null?200:380)});
  document.addEventListener('mouseout',e=>{const a=pick(e);if(a&&!a.contains(e.relatedTarget))hide()});
  document.addEventListener('focusin',e=>{const a=e.target.closest('[data-tip]');if(a)show(a)});document.addEventListener('focusout',e=>{if(e.target.closest('[data-tip]'))hide()});
  document.addEventListener('touchstart',e=>{const a=pick(e);hide();if(!a)return;pressed=false;t=setTimeout(()=>{pressed=true;show(a)},480)},{passive:true});
  document.addEventListener('touchmove',()=>clearTimeout(t),{passive:true});
  document.addEventListener('touchend',()=>clearTimeout(t),{passive:true});
  document.addEventListener('click',e=>{if(pressed&&e.target.closest(SEL)){e.preventDefault();pressed=false}},true);
  document.addEventListener('contextmenu',e=>{if(e.target.closest(SEL)&&pressed)e.preventDefault()});
  window.addEventListener('hashchange',hide);window.addEventListener('scroll',()=>{if(card&&card.classList.contains('on')&&!pressed)hide()},{passive:true});
})();
