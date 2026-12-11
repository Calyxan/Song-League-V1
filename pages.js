/* Song League, stage 3: menus, the where-am-I timeline, song and artist pages, the record book and the trophy room.
   Loaded after league.js. */

// ---------- header menus ----------
function buildMenus(){
  const gl=(to)=>GENRES.map(g=>`<a href="#${to}/${encodeURIComponent(g)}"><span class="gd" style="background:${GCOL[g]}"></span>${esc(g)}</a>`).join('');
  $('#ddLeagues').innerHTML=`<a href="#league" class="strong">Overview</a><div class="ddgrid">${gl('league')}</div>`;
  $('#ddCups').innerHTML=`<a href="#masters" class="strong">The Masters</a><a href="#seasonal" class="strong">The Seasonal Cups</a><p class="ddh">League Cups</p><div class="ddgrid">${gl('cup')}</div>`;
  $('#ddAwards').innerHTML=`<a href="#honours" class="strong">Honours table</a><a href="#awards/sotm">Song of the Month</a><a href="#awards/stedefast">The Stedefast</a><a href="#awards/royale">The Artiste Royale</a><a href="#awards/repertoire">The Repertoire Cup</a><a href="#awards/aoty">Artist of the Year</a>`;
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
    sub:`<a href="#artist/${encodeURIComponent(R.B.artist[x].toLowerCase())}">${esc(R.B.artist[x])}</a>${g?` · <a href="#league/${encodeURIComponent(g)}">${esc(g)}</a>`:' · No genre'}`,
    right:`<div class="pbadge" title="Prestige: lifetime minutes (60%) and weeks played (40%), 0 to 100"><b>${Math.floor(P.p)}</b><span>Prestige</span></div>`,body:D=>songPage(x,D)});
  const D=viewDay();
  if(R.fn.first[x]<D){loadSpotify();mountPlayer({u:R.B.uri[x]},{autoplay:true,fromStart:true})}
};
function songPage(x,D){
  const R=results(),B=R.B,f=R.fn;
  if(f.first[x]>=D)return`<div class="card quiet"><p class="note">Not played yet as of ${dLong(D-1)}. First played ${dLong(f.first[x])}.</p></div>`;
  const g=genreOfEnt(x,D),P=f.prestigeAt(x,D),poll=R.POLLS.filter(p=>p.d<=D).pop(),rank=poll?poll.rank[x]:0;
  const H=honours(x,D),wins=H.filter(isWin).filter(h=>h.k!=='league'),titles=titlesOf(x,D);
  const medals={gold:0,silver:0,bronze:0,genre:0,ar:0};H.forEach(h=>{if(h.k==='sotm'){medals[h.t.startsWith('Gold')?'gold':h.t.startsWith('Silver')?'silver':'bronze']++}else if(h.k==='sotmg')medals.genre++;else if(h.k==='ar')medals.ar++});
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
  const nMed=medals.gold+medals.silver+medals.bronze+medals.genre+medals.ar;
  const cab=wins.length||nMed?`<div class="card"><p class="kicker">Trophy cabinet</p>${wins.length?cabinetGroups(wins,x):''}
    ${nMed?`<div class="medals">${medals.gold?`<span>${trophySVG('medal',{metal:'gold',size:28})} ${medals.gold} Gold</span>`:''}${medals.silver?`<span>${trophySVG('medal',{metal:'silver',size:28})} ${medals.silver} Silver</span>`:''}${medals.bronze?`<span>${trophySVG('medal',{metal:'bronze',size:28})} ${medals.bronze} Bronze</span>`:''}${medals.genre?`<span>${trophySVG('medal',{color:GCOL[g]||'#b08d57',size:28})} ${medals.genre} genre award${medals.genre>1?'s':''}</span>`:''}${medals.ar?`<span>${trophySVG('medal',{metal:'gold',color:'#6b2b4a',size:28})} ${medals.ar} Artiste Royale top song</span>`:''}</div>`:''}</div>`:'';
  const histH=hist.length?`<div class="card"><p class="kicker">League journey</p>${ladder(hist)}<details class="more"><summary>Every season</summary><table class="tbl compact"><thead><tr><th>Season</th><th>League</th><th class="n">Pos</th><th class="n">Pts</th></tr></thead><tbody>${hist.map(h=>`<tr class="${h.mv==='Champion'?'champ':/Promoted/.test(h.mv)?'up':/Relegated/.test(h.mv)?'dn':''}"><td><a href="#league/${encodeURIComponent(h.G)}/${h.s.a}">${esc(h.s.label)}</a></td><td>${esc(h.name)}${h.mv?`<small>${esc(h.mv)}</small>`:''}</td><td class="n">${h.pos||'–'}/${h.n}</td><td class="n">${fmtPts(h.pts)}</td></tr>`).join('')}</tbody></table></details></div>`:`<div class="card quiet"><p class="note">${g?'Hasn\'t played in a league yet: it\'s in the Pool.':'Unsorted songs stay out of the competitions.'}</p></div>`;
  const runsH=runs.length?cupRunsCard(runs):'';
  const stedH=sted.length?`<div class="card"><p class="kicker">The Stedefast</p><div class="list compact tight">${sted.reverse().map(({r,k})=>`<a class="item" href="#awards/stedefast/${r.year}"><span><b>${r.year}</b></span><span>${k+1}${['st','nd','rd'][k]||'th'} place</span><span class="num">${r.table[k][1]} weeks</span></a>`).join('')}</div></div>`:'';
  const versH=vers.length?`<div class="card"><p class="kicker">Alternate versions</p><div class="list compact">${vers.map(k=>{const y=R.B.ent.get(k);return y!=null?`<div class="item">${song(y,D)}</div>`:''}).join('')}</div></div>`:'';
  const rankH=polls.length?rankGrid(x,polls):'';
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
  for(const Y of ys){let row=`<span class="ry" style="grid-row:span 2">${Y}</span>`;
    for(const k of['lc','sc']){row+=`<span class="rc">${k==='lc'?'League Cup':'Seasonal Cup'}</span>`;
      for(let s=0;s<4;s++){const r=cell.get(`${Y}|${k}|${s}`);if(r){row+=`<span class="rcell" style="grid-column:${3+s} / span ${r.span}">${pill(r)}</span>`;s+=r.span-1}else if(!(k==='lc'&&s%2===1&&cell.get(`${Y}|lc|${s-1}`)&&cell.get(`${Y}|lc|${s-1}`).span===2))row+=`<span class="rcell" style="grid-column:${3+s}"><i class="dash">–</i></span>`}
      if(k==='lc'){const m=cell.get(`${Y}|ma`);row+=`<span class="rcell ma" style="grid-column:7;grid-row:span 2">${m?pill(m):'<i class="dash">–</i>'}</span>`}}
    grid+=row}
  return`<div class="card"><p class="kicker">Cup runs</p><p class="runsum">${wins?`<b>${wins} cup${wins>1?'s':''} won</b>`:'<b>No cups yet</b>'}<span>${finals} final${finals===1?'':'s'} reached · ${runs.length} entered</span></p>
  <div class="rgridw"><div class="rgrid"><span></span><span></span>${['Winter','Spring','Summer','Autumn','Masters'].map(h=>`<span class="rh">${h}</span>`).join('')}${grid}</div></div>
  <p class="legend"><span class="pill win sm">★ Won</span><span class="pill final sm">Final</span><span class="pill sf sm">Semis</span><span class="pill qf sm">Quarters</span><span class="pill early sm">Earlier</span><span class="pill pending sm">Qualified or live</span></p></div>`;
}
// Rankings history: each month the song made the top 25, by year
function rankGrid(x,polls){
  const E=E_(),cell=new Map(),years=new Set();let best=0;
  for(const p of polls){const r=p.rank[x];if(!r)continue;const cov=E.addMonths(p.d,-1),[y,m]=E.ymd(cov),Y=m===12?y+1:y;years.add(Y);cell.set(`${Y}|${m===12?0:m}`,{r,p});if(!best||r<best)best=r}
  if(!years.size)return`<div class="card"><p class="kicker">Rankings history</p><p class="note">Hasn't made a monthly top 25 yet.</p></div>`;
  const ys=[...years].sort((a,b)=>b-a);
  return`<div class="card"><p class="kicker">Rankings history</p><p class="runsum"><b>Best #${best}</b><span>${cell.size} month${cell.size===1?'':'s'} in the top 25</span></p>
  <div class="rkgw"><div class="rkg"><span></span>${['D','J','F','M','A','M','J','J','A','S','O','N'].map(h=>`<span class="rh">${h}</span>`).join('')}
  ${ys.map(Y=>`<span class="ry">${Y}</span>`+Array.from({length:12},(_,k)=>{const c=cell.get(`${Y}|${k}`);return c?`<a class="rk${c.r<=3?' t3':c.r<=10?' t10':''}" style="--a:${(1-(c.r-1)/25).toFixed(2)}" href="#rankings/${c.p.d}" title="#${c.r} · ${esc(c.p.label)}">${c.r}</a>`:'<span class="rk0"></span>'}).join('')).join('')}</div></div>
  <p class="note">Rank in each month's top 25; darker is higher. Tap a month to open that list.</p></div>`;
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
  </div><div class="col-r"><div class="card"><p class="kicker">Songs</p><table class="tbl"><thead><tr><th>Song</th><th class="n">Min</th><th class="n">Trophies</th></tr></thead><tbody>${songs.slice(0,LG.artistAll?9999:30).map(r=>`<tr><td>${song(r.x,D,{noArt:true,line:true})}<small>${esc(genreOfEnt(r.x,D)||'')}</small></td><td class="n">${mm(r.min)}</td><td class="n">${r.wins||''}</td></tr>`).join('')}</tbody></table>
  ${songs.length>30&&!LG.artistAll?`<button type="button" class="btn ghost small" data-allsongs style="margin-top:10px">Show all ${songs.length}</button>`:''}</div></div></div>`;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-allsongs]')){LG.artistAll=true;render()}});
window.addEventListener('hashchange',()=>{LG.artistAll=false});

// ---------- record book ----------
SCREENS.records=m=>explore(m,{kind:'records',title:'Record book',icon:'<span class="bignum">§</span>',sub:'The best seasons, streaks and hauls',body:D=>recordsPage(D)});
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
  return`<div class="grid3">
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
SCREENS.trophies=m=>explore(m,{kind:'trophies',title:'Trophy room',icon:trophySVG('masters',{size:60}),sub:'Every trophy and medal, and who has won it',body:D=>trophyRoom(D)});
function trophyRoom(D){
  const R=results(),tiles=[];
  const tile=(svg,name,winners,note)=>{const w=winners.slice().reverse();return`<details class="tile"><summary>${svg}<b>${esc(name)}</b><small>${w.length?`${w.length} awarded · latest ${esc(typeof w[0][1]==='number'?R.B.name[w[0][1]]:artistName(w[0][1]))}`:(note||'Not awarded yet')}</small></summary>${w.length?`<div class="list compact">${w.map(([lab,x])=>`<div class="item"><span><b>${esc(lab)}</b></span>${typeof x==='number'?song(x,D):`<a class="sn" href="#artist/${encodeURIComponent(x)}"><b>${esc(artistName(x))}</b></a>`}</div>`).join('')}</div>`:''}</details>`};
  const sec=(t,h)=>`<h2 class="sech">${esc(t)}</h2><div class="tiles">${h}</div>`;
  const out=[];
  out.push(sec('The Masters',tile(trophySVG('masters',{size:72}),'The Masters',R.MAS.filter(r=>r.complete&&r.end<=D).map(r=>[String(r.year),r.top[0]]),'First awarded once a full year of Seasonal Cups has run')));
  out.push(sec('Seasonal Cups',['Winter','Spring','Summer','Autumn'].map(s=>tile(trophySVG('seasonal',{season:s,size:72}),`${s} Seasonal Cup`,R.SC.filter(r=>r.complete&&r.b<=D&&r.name.startsWith(s)).map(r=>[r.name.match(/\d{4}/)[0],r.top[0]]))).join('')));
  out.push(sec('Premier titles',R.GEN.map(g=>tile(trophySVG('title',{color:GCOL[g],size:72}),R.LEAGUE_NAMES[g][0][0],R.SEAS[g].filter(s=>s.complete&&s.b<=D).map(s=>[s.label,s.res[0][0][0]]))).join('')));
  out.push(sec('League Cups',R.GEN.map(g=>tile(trophySVG('leaguecup',{color:GCOL[g],size:72}),R.cupName(g),R.SEAS[g].filter(s=>s.lc&&s.lc.top&&s.b<=D).map(s=>[s.label,s.lc.top[0]]))).join('')));
  out.push(sec('Yearly',tile(trophySVG('stedefast',{size:72}),'The Stedefast',R.STED.filter(r=>r.complete&&r.b<=D).map(r=>[String(r.year),r.table[0][0]]))));
  const acs=R.AC.filter(r=>r.complete&&r.b<=D&&r.royale);
  out.push(sec('Artist trophies',tile(trophySVG('royale',{size:72}),'The Artiste Royale',acs.map(r=>[r.label,r.royale[0]]))+tile(trophySVG('repertoire',{size:72}),'The Repertoire Cup',acs.map(r=>[r.label,r.repertoire[0]]))));
  const so=R.SOTM.filter(r=>r.complete&&r.b<=D);
  out.push(sec('Medals',[['gold','Gold'],['silver','Silver'],['bronze','Bronze']].map(([m,l],j)=>tile(trophySVG('medal',{metal:m,size:72}),`${l} Song of the Month`,so.filter(r=>r.top[j]!=null).map(r=>[r.label,r.top[j]]))).join('')
    +R.GEN.map(g=>tile(trophySVG('medal',{color:GCOL[g],size:72}),`The ${R.SOTM_NAME[g]} Song of the Month`,so.filter(r=>r.genre[g]!=null).map(r=>[r.label,r.genre[g]]))).join('')
    +tile(trophySVG('medal',{metal:'gold',color:'#6b2b4a',size:72}),'Artiste Royale top song',acs.map(r=>[r.label,r.topSong]))));
  return out.join('');
}

// ---------- honours table: every song or artist with its trophies and medals, sortable and filterable ----------
const HCOLS={songs:[['total','Trophies'],['masters','Masters'],['laureate','Laureate'],['premier','Premier titles'],['lc','League Cups'],['sted','Stedefast'],['div','Lower-tier titles'],['gold','Gold'],['silver','Silver'],['bronze','Bronze'],['genre','Genre awards'],['ar','Royale top song']],
  artists:[['total','Trophies'],['royale','Artiste Royale'],['rep','Repertoire Cup'],['aoty','Artist of the Year'],['masters','Masters'],['laureate','Laureate'],['premier','Premier titles'],['lc','League Cups'],['sted','Stedefast'],['gold','Gold'],['silver','Silver'],['bronze','Bronze'],['genre','Genre awards']]};
SCREENS.honours=m=>{LG.hon=LG.hon||{mode:'songs',sort:'total',dir:-1,q:'',g:'',has:'',n:60};
  explore(m,{kind:'trophies',kicker:'Awards',title:'Honours table',icon:trophySVG('title',{color:'#b08d57',size:60}),sub:'Every song or artist that has won something, most decorated first',body:D=>honoursPage(D)});};
function honCount(x,D){const c={total:0,masters:0,laureate:0,premier:0,lc:0,sted:0,div:0,gold:0,silver:0,bronze:0,genre:0,ar:0};
  for(const h of honours(x,D)){if(h.k==='masters'&&h.w===8)c.masters++;else if(h.k==='sc'&&h.w===5)c.laureate++;else if(h.k==='title')c.premier++;else if(h.k==='lc'&&h.w===3)c.lc++;else if(h.k==='sted')c.sted++;else if(h.k==='league')c.div++;
    else if(h.k==='sotm'){c[h.t.startsWith('Gold')?'gold':h.t.startsWith('Silver')?'silver':'bronze']++}else if(h.k==='sotmg')c.genre++;else if(h.k==='ar')c.ar++}
  c.total=c.masters+c.laureate+c.premier+c.lc+c.sted;return c}
function honRows(D){
  const R=results(),H=LG.hon,rows=[];
  if(H.mode==='songs'){for(const x of R.HON.keys()){if(R.fn.first[x]>=D)continue;const g=genreOfEnt(x,D);const c=honCount(x,D);if(!Object.values(c).some(v=>v))continue;rows.push({x,name:R.B.name[x],artist:R.B.artist[x],g,c})}}
  else{const roy=new Map(),rep=new Map(),ay=new Map();
    R.AC.filter(r=>r.complete&&r.b<=D&&r.royale).forEach(r=>{roy.set(r.royale[0],(roy.get(r.royale[0])||0)+1);rep.set(r.repertoire[0],(rep.get(r.repertoire[0])||0)+1)});
    R.AOTY.filter(r=>r.complete&&E_().dmk(r.year,12,1)<=D&&r.table.length).forEach(r=>ay.set(r.table[0].k,(ay.get(r.table[0].k)||0)+1));
    for(const[k,ar]of R.ART){const c={total:0,royale:roy.get(k)||0,rep:rep.get(k)||0,aoty:ay.get(k)||0,masters:0,laureate:0,premier:0,lc:0,sted:0,gold:0,silver:0,bronze:0,genre:0};
      for(const x of ar.songs){if(R.fn.first[x]>=D)continue;if(H.g&&genreOfEnt(x,D)!==H.g)continue;const s=honCount(x,D);for(const key of['masters','laureate','premier','lc','sted','gold','silver','bronze','genre'])c[key]+=s[key]}
      c.total=c.masters+c.laureate+c.premier+c.lc+c.sted+c.royale+c.rep+c.aoty;
      if(!Object.values(c).some(v=>v))continue;rows.push({k,name:ar.name,c})}}
  const q=H.q.trim().toLowerCase();
  let out=rows.filter(r=>(!q||(r.artist||r.name).toLowerCase().includes(q)||r.name.toLowerCase().includes(q))&&(!H.g||H.mode==='artists'||r.g===H.g)&&(!H.has||r.c[H.has]>0));
  const cols=HCOLS[H.mode].map(c=>c[0]);
  out.sort((a,b)=>{const d=H.dir*((a.c[H.sort]||0)-(b.c[H.sort]||0));if(d)return d;for(const k of cols){const e=(b.c[k]||0)-(a.c[k]||0);if(e)return e}return a.name.localeCompare(b.name)});
  return out;
}
function honoursPage(D){
  const R=results(),H=LG.hon,cols=HCOLS[H.mode];
  return`<div class="honbar"><div class="seg" role="tablist"><button type="button" role="tab" data-hmode="songs" aria-selected="${H.mode==='songs'}">Songs</button><button type="button" role="tab" data-hmode="artists" aria-selected="${H.mode==='artists'}">Artists</button></div>
    <input type="search" class="search" id="honQ" placeholder="Filter by ${H.mode==='songs'?'song or artist':'artist'}" value="${esc(H.q)}" aria-label="Filter by artist">
    <select class="sel" id="honG" aria-label="Genre"><option value="">All genres</option>${R.GEN.map(g=>`<option ${H.g===g?'selected':''}>${esc(g)}</option>`).join('')}</select>
    <select class="sel" id="honH" aria-label="Has won"><option value="">Has won anything</option>${cols.filter(c=>c[0]!=='total').map(([k,l])=>`<option value="${k}" ${H.has===k?'selected':''}>Has won: ${esc(l)}</option>`).join('')}</select></div>
  <div id="honTbl">${honTable(D)}</div>`;
}
function honTable(D){
  const H=LG.hon,cols=HCOLS[H.mode],rows=honRows(D),shown=rows.slice(0,H.n);
  const th=cols.map(([k,l])=>`<th class="n sortable ${H.sort===k?'on':''}" data-hsort="${k}" aria-sort="${H.sort===k?(H.dir<0?'descending':'ascending'):'none'}"><button type="button">${esc(l)}${H.sort===k?(H.dir<0?' ▾':' ▴'):''}</button></th>`).join('');
  return`<p class="note">${fmtN(rows.length)} ${H.mode==='songs'?'songs':'artists'} · sorted by ${esc(cols.find(c=>c[0]===H.sort)[1].toLowerCase())}, ${H.dir<0?'most':'fewest'} first. Tap a column to sort.</p>
  <div class="honwrap"><table class="tbl compact hon"><thead><tr><th class="stick">#</th><th class="stick2">${H.mode==='songs'?'Song':'Artist'}</th>${th}</tr></thead><tbody>${shown.map((r,j)=>`<tr style="--i:${j}"><td class="rk stick">${j+1}</td><td class="stick2">${H.mode==='songs'?`${line(r.x,D)}${r.g?`<small>${esc(r.g)}</small>`:''}`:`<a href="#artist/${encodeURIComponent(r.k)}"><b>${esc(r.name)}</b></a>`}</td>${cols.map(([k])=>`<td class="n ${H.sort===k?'on':''} ${r.c[k]?'':'z'}">${r.c[k]||'·'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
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
 league:['Genre leagues','Each genre runs a pyramid of leagues: the Premier at the top, then the Second tier and lower tiers, with the Pool underneath for every other song in the genre. A season has 4 equal rounds. Each round, songs are placed by minutes and score 25, 18, 15, 12, 10, 8, 6, 4, 2, 1 for the top ten and 1 point for any other song that was played; ties split the points. Season ties go to countback (more 1sts, then 2nds…), then total minutes, then the window extends back a week at a time. At the end, the bottom songs go down and the top songs come up; some boundaries have a play-in decided by a tiebreak. The top songs in the Pool by minutes come up into the bottom tier. A league nobody listened to all season crowns no champion.'],
 leaguecup:['League Cups','Each genre\'s cup runs alongside its league season. Lower tiers play first, in heats or one-on-one rounds; songs are re-ranked by minutes after each round and paired best against worst. Higher tiers join later (marked Bye), and the Premier joins at the knockout bracket. Every match is won by more minutes in that round; ties extend the window back a week at a time. The winner, runner-up and both semifinalists qualify for next season\'s Seasonal Cup.'],
 seasonal:['Seasonal Cups','Every season, 64 songs from all genres. Each genre sends five guaranteed songs from the season before (its League Cup winner, runner-up and semifinalists, plus its Premier champion), and 19 more at-large spots are shared out by each genre\'s share of listening. Stage 1 ranks all 64 by days played, and the top 40 go through, seeded by that rank. Stage 2 puts them in 8 groups ranked by plays. Group winners go straight to the round of 16, and 2nd and 3rd play a first knockout round. Knockout matches are won by minutes, one week each. The winner is that season\'s Laureate.'],
 masters:['The Masters','Once a year, for the year\'s finest. 80 songs qualify from the year before: Seasonal Cup finalists and semifinalists, League Cup winners and Premier champions, with extra spots shared by genre when a song qualifies twice. The 4 Laureates go straight through; everyone else plays a league phase over December and January, and the top 44 by minutes join them. The 48 are seeded, and seeds 1–16 skip the first round. Each knockout match is best of three: most minutes, most days played and biggest single day. Six rounds from February to November.'],
 sotm:['Song of the Month','Each calendar month, the song with the most plays wins Gold, then Silver and Bronze; ties go to minutes. Each genre also has its own award, named for an artist (the Keith Urban Song of the Month, and so on). It\'s a commemorative medal rather than a major trophy. Until the month ends, songs are only leading.'],
 stedefast:['The Stedefast','The year\'s most steadfast song: +1 for every week (a 7-day block from December 1) that a song is played at least once. Most weeks by November 30 wins a trophy. Ties go to more plays, then more minutes, then the window extends back a week at a time.'],
 royale:['The Artiste Royale','Every season, the 16 artists with the biggest single month last season qualify, one spot each. Each enters a squad of 3 songs, chosen 80% by last season\'s volume and 20% by its trajectory in last season\'s final round. All 48 songs play a league season of 4 rounds placed by minutes, scoring 50, 42, 36… down to 1 for 24th; ties split the points. An artist\'s score is its 3 songs\' total. Ties go to countback, then total minutes. The top song earns a medal.'],
 repertoire:['The Repertoire Cup','The same 16 artists as The Artiste Royale, measured on depth. Each round, artists are placed by how many different songs had 3 or more plays in that round, scoring 50, 42, 36… like The Artiste Royale. Ties go to the count at 4+ plays, then 5+ and so on, then total plays.'],
 aoty:['Artist of the Year','The artist with the most plays across all its sorted songs from December 1 to November 30. No tournament, just the year\'s total.'],
 rankings:['Rankings','A monthly top 25 of what\'s hot right now. The score is 90% recent minutes and 10% recent days played, with older listening fading by half every month. Each list is published on the 1st and covers the month before, and a ranked song carries its rank until the next list. Rankings are for show and feed no competition; prestige is the separate lifetime score on song pages.']};
function openInfo(k){const t=INFO[k];if(!t)return;let back=$('#infoBack');if(!back){back=document.createElement('div');back.id='infoBack';back.className='tlback';document.body.appendChild(back);const d=document.createElement('div');d.id='infoBox';d.className='infobox';d.setAttribute('role','dialog');document.body.appendChild(d)}
  const d=$('#infoBox');d.innerHTML=`<div class="infoh"><h2>${esc(t[0])}</h2><button type="button" class="btn ghost small" data-infoclose>Close</button></div><p>${esc(t[1])}</p>`;
  requestAnimationFrame(()=>{back.classList.add('on');d.classList.add('on')})}
function closeInfo(){const b=$('#infoBack'),d=$('#infoBox');if(b){b.classList.remove('on');d.classList.remove('on')}}
document.addEventListener('click',e=>{const i=e.target.closest('[data-info]');if(i){openInfo(i.dataset.info);return}if(e.target.closest('[data-infoclose]')||e.target.id==='infoBack')closeInfo()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeInfo()});

// ---------- hover card: brief stats for any song name (long-press on a phone) ----------
function cardHTML(x){const R=results(),D=LG.PD||viewDay(),f=R.fn,g=genreOfEnt(x,D),P=f.prestigeAt(x,D),poll=R.POLLS.filter(p=>p.d<=D).pop(),rk=poll?poll.rank[x]:0;
  const wins=honours(x,D).filter(isWin).filter(h=>h.k!=='league').length,meds=honours(x,D).filter(h=>/sotm|ar/.test(h.k)).length;
  return`<div class="hc-top"${g?` style="--gc:${GCOL[g]}"`:''}><b>${esc(R.B.name[x])}</b><small>${esc(R.B.artist[x])}${g?' · '+esc(g):''}</small></div>
  <div class="hc-grid"><span><b>${Math.floor(P.p)}</b>prestige</span><span><b>${rk?'#'+rk:'–'}</b>${poll?esc(poll.label):'rank'}</span><span><b>${fmtN(P.m)}</b>minutes</span><span><b>${wins}</b>trophies${meds?` · ${meds} medals`:''}</span></div>`}
(()=>{let t=null,card=null,pressed=false;
  const show=(a)=>{const x=+a.dataset.x;if(!LG.R||isNaN(x))return;if(!card){card=document.createElement('div');card.className='hcard';document.body.appendChild(card)}
    card.innerHTML=cardHTML(x);const r=a.getBoundingClientRect(),w=260;let left=Math.min(window.innerWidth-w-10,Math.max(10,r.left));let top=r.bottom+8;
    card.style.left=left+'px';card.style.top=(top+window.scrollY)+'px';card.classList.add('on');
    const h=card.offsetHeight;if(r.bottom+8+h>window.innerHeight-60)card.style.top=(r.top-h-8+window.scrollY)+'px'};
  const hide=()=>{clearTimeout(t);if(card)card.classList.remove('on')};
  document.addEventListener('mouseover',e=>{if(!matchMedia('(hover:hover)').matches)return;const a=e.target.closest('a.sn[data-x],a.qtile[data-x]');if(!a)return;clearTimeout(t);t=setTimeout(()=>show(a),380)});
  document.addEventListener('mouseout',e=>{const a=e.target.closest('a.sn[data-x],a.qtile[data-x]');if(a&&!a.contains(e.relatedTarget))hide()});
  document.addEventListener('touchstart',e=>{const a=e.target.closest('a.sn[data-x],a.qtile[data-x]');hide();if(!a)return;pressed=false;t=setTimeout(()=>{pressed=true;show(a)},480)},{passive:true});
  document.addEventListener('touchmove',()=>clearTimeout(t),{passive:true});
  document.addEventListener('touchend',()=>clearTimeout(t),{passive:true});
  document.addEventListener('click',e=>{if(pressed&&e.target.closest('a.sn[data-x],a.qtile[data-x]')){e.preventDefault();pressed=false}},true);
  document.addEventListener('contextmenu',e=>{if(e.target.closest('a.sn[data-x],a.qtile[data-x]')&&pressed)e.preventDefault()});
  window.addEventListener('hashchange',hide);window.addEventListener('scroll',()=>{if(card&&card.classList.contains('on')&&!pressed)hide()},{passive:true});
})();
