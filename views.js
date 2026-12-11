/* Song League views: page frames, the league, cup, award and rankings pages, and the where-am-I timeline.
   Loaded after league.js and before pages.js. */

// ---------- page frame ----------
// cfg: {kind, kicker, title, color, icon, sub, right, info (key into INFO), at (end day of an archived item), label, back, body(PD,R)}
function explore(m,cfg){
  if(!ST.meta){go('home');return}
  if(backlog().length){m.innerHTML=`<div class="card"><h2>Sort first</h2><p class="note" style="margin:6px 0 12px">The league opens once every eligible song has a genre.</p><button type="button" class="btn brass" data-go="sort">Go to sorting</button></div>`;return}
  if(unseen()&&!ST.replay){m.innerHTML=`<div><p class="kicker">New results</p><h1>How do you want to see them?</h1></div>${waysIn()}`;return}
  const R=results(),VD=viewDay(),PD=cfg.at!=null?Math.min(VD,cfg.at):VD,rp=ST.replay,inReplay=rp&&rp.mode!=='present'&&rp.idx<rp.months.length;
  const archive=cfg.at!=null&&cfg.at<VD;
  LG.PD=PD;document.body.classList.toggle('past',PD<R.C);
  const ribbon=archive?`<div class="ribbon"><span><b>Archive</b> · ${esc(cfg.label||'')}${PD<R.C?`, final as of ${dLong(PD-1)}`:''}</span>${cfg.back?`<a class="btn ghost small" href="${cfg.back}">Back to ${inReplay?E_().monthLabel(rp.months[rp.idx]):'the present'}</a>`:''}</div>`
    :inReplay?`<div class="ribbon"><span><b>Replay</b> · the league as it stood at the end of ${E_().monthLabel(rp.months[rp.idx])}</span><a class="btn ghost small" href="#replay">Back to the month</a></div>`:'';
  m.innerHTML=`${ribbon}<header class="hero hero-${cfg.kind||'plain'}" style="--hc:${cfg.color||'var(--brass)'}">${cfg.icon?`<div class="hero-ic">${cfg.icon}</div>`:''}<div class="hero-t"><p class="kicker">${cfg.kicker?esc(cfg.kicker)+' · ':''}${archive?'Archive':'As of '+dLong(PD-1)}</p><h1>${cfg.title}${cfg.info?` <button type="button" class="info" data-info="${esc(cfg.info)}" aria-label="How this works">i</button>`:''}</h1>${cfg.sub?`<p class="hero-sub">${cfg.sub}</p>`:''}</div>${cfg.right?`<div class="hero-r">${cfg.right}</div>`:''}</header>
  <div class="lgbody">${cfg.body(PD,R)}</div>`;
  requestAnimationFrame(focusLive);
}
const firstGenre=()=>{const R=results();return R.GEN.slice().sort((a,b)=>(R.LAUNCH[a]||1e9)-(R.LAUNCH[b]||1e9))[0]};
const parts=()=>{const i=route.indexOf('/');return i<0?['']:route.slice(i+1).split('/').map(p=>{try{return decodeURIComponent(p)}catch(e){return p}})};
const gicon=(g,s)=>`<svg viewBox="0 0 24 24" width="${s||28}" height="${s||28}" aria-hidden="true"><path d="${(typeof GICON!=='undefined'&&GICON[g])||''}" fill="currentColor"/></svg>`;
function arrows(prev,label,next){return`<div class="arrows">${prev?`<a class="arr" href="${prev}" aria-label="Earlier">‹</a>`:'<span class="arr off" aria-hidden="true">‹</span>'}<span class="arrl">${esc(label)}</span>${next?`<a class="arr" href="${next}" aria-label="Later">›</a>`:'<span class="arr off" aria-hidden="true">›</span>'}</div>`}
function genreRail(cur,to,suffix){const R=results();return`<nav class="rail" aria-label="Genres">${R.GEN.map(x=>`<a href="#${to}/${encodeURIComponent(x)}${suffix||''}" aria-current="${x===cur?'page':'false'}" style="--gc:${GCOL[x]}"><span class="gd"></span><span class="rn">${esc(gname(x))}</span><span class="rl">${esc(R.LETTER[x])}</span></a>`).join('')}</nav>`}
function line(x,D,o){return song(x,D,Object.assign({line:true},o||{}))}
const SCALE=[50,42,36,32,30,28,26,24,22,20,18,16,14,12,10,9,8,7,6,5,4,3,2,1];
const daysLeft=(D,end)=>{const n=end-D;return n<=0?'':`${n} day${n===1?'':'s'} left`};
const crown='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 18h18l-1.5-10-4.5 4-3-7-3 7-4.5-4z" fill="currentColor"/></svg>';

// ---------- league (genre) page ----------
SCREENS.league=m=>{
  const R=results(),[g,a]=parts();
  if(!g||!R.GEN.includes(g)){explore(m,{kind:'overview',title:'The League',body:D=>overviewPage(D)});return}
  LG.g=g;const VD=viewDay(),s=a?R.SEAS[g].find(s=>s.a===+a):R.SEAS[g].filter(s=>s.a<VD).pop();
  const ss=R.SEAS[g].filter(x=>x.a<VD),i=s?ss.indexOf(s):-1,h=x=>`#league/${encodeURIComponent(g)}/${x.a}`;
  const right=s?arrows(i>0?h(ss[i-1]):null,s.label,i>=0&&i<ss.length-1?(i+1===ss.length-1?`#league/${encodeURIComponent(g)}`:h(ss[i+1])):null):'';
  explore(m,{kind:'genre',kicker:'Leagues',title:esc(gname(g)),info:'league:'+g,color:GCOL[g],icon:gicon(g,34),sub:s?esc(s.label):'',right,at:a&&s?s.b:null,label:s?`${gname(g)}, ${s.label}`:'',back:`#league/${encodeURIComponent(g)}`,body:D=>genrePage(g,s,D)});
};
// Closeness: how evenly a Premier league shared its minutes, 0 to 100 (100 = every pair dead even)
function closeness(s,D){const R=results(),end=Math.min(s.b,D);if(end<=s.a)return null;R._cl=R._cl||new Map();const key=s.g+'|'+s.a+'|'+end;if(R._cl.has(key))return R._cl.get(key);
  const v=s.tiers[0][0].map(x=>R.fn.mins(x,s.a,end));let t=0,n=0;
  for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){const a=v[i],b=v[j];if(a+b<=0)continue;t+=1-Math.abs(a-b)/(a+b);n++}
  const c=n?100*t/n:null;R._cl.set(key,c);return c}
function genreCloseness(g,D){const ss=results().SEAS[g].filter(s=>s.complete&&s.b<=D).map(s=>closeness(s,D)).filter(v=>v!=null);return ss.length?{avg:ss.reduce((a,b)=>a+b,0)/ss.length,n:ss.length}:null}
const clBadge=(c,live)=>c==null?'':`<button type="button" class="clb" data-info="closeness" title="Closeness: how evenly the minutes were shared (100 = dead even)">Closeness <b>${Math.round(c)}</b>${live?'<small>so far</small>':''}</button>`;
function leagueTable(s,ti,li,D,extra){
  const R=results(),g=s.g,cfg=E_().PRC[g],t=tableAt(s,ti,li,D),final=t.final,N=t.rows.length,empty=final&&s.empty&&s.empty[ti][li];
  const up=final?new Set([].concat(...s.moves.up)):null,down=final?new Set([].concat(...s.moves.down)):null;
  const a=ti>0?cfg[ti-1].a:0,cc=ti>0?cfg[ti-1].c:0,r=cfg[ti].r,kind=ti===0?'prem':ti===1?'second':'lowr';
  return`<div class="ltable ${kind} ${final?'final':'live'} ${extra||''}"><h3 class="lname">${ti===0?`<span class="crown">${crown}</span>`:''}${esc(tierLabel(g,ti,li))}<small>${esc(R.LEAGUE_NAMES[g][ti][li])}</small>${ti===0?clBadge(closeness(s,D),!final):''}</h3>
    ${empty?'<p class="note nochamp">No champion: nobody in this league was played all season.</p>':''}
    <table class="tbl compact"><thead><tr><th></th><th>Song</th><th class="n">Pts</th><th class="n">Min</th></tr></thead><tbody>${t.rows.map((row,p)=>{
    let c='';if(final){if(up.has(row.i))c='up';else if(down.has(row.i))c='dn'}else{if(p<a)c='up';else if(p<a+cc)c='po';else if(p>=N-r)c='dn'}
    if(ti===0&&p===0&&!empty)c=final?'champ':'lead';
    return`<tr class="${c}" style="--i:${p}"><td class="rk">${p+1}</td><td>${line(row.i,D)}</td><td class="n">${fmtPts(row.pts)}</td><td class="n">${mm(row.min)}</td></tr>`}).join('')}</tbody></table></div>`;
}
function genrePage(g,s,D){
  const R=results(),k=R.GEN.indexOf(g),rail=genreRail(g,'league');
  if(!s){const L=R.LAUNCH[g];return rail+`<div class="card quiet"><p class="note">${L?`The ${esc(gname(g))} leagues start in ${E_().monthLabel(L)}, once there are enough songs to fill them.`:`The ${esc(gname(g))} leagues haven't started yet: there aren't enough ${esc(g)} songs to fill them.`}</p></div>`}
  const cfg=E_().PRC[g],c=R.fn.cuts(s.a,s.b,4),final=s.complete&&s.b<=D,done=final?4:c.slice(1).filter(x=>x<=D).length;
  const prog=`<div class="rounds">${[0,1,2,3].map(r=>`<span class="${r<done?'on':r===done&&!final?'cur':''}">R${r+1}</span>`).join('')}</div><p class="note">${final?`Final tables · ended ${dLong(s.b-1)}`:`${done} of 4 rounds played · ${daysLeft(D,s.b)}`}</p>
    ${(()=>{const gc=genreCloseness(g,D);return gc?`<p class="note clnote">Premier Closeness, all-time average: <b>${Math.round(gc.avg)}</b> over ${gc.n} season${gc.n>1?'s':''} <button type="button" class="info sm" data-info="closeness" aria-label="What is Closeness?">i</button></p>`:''})()}
    <p class="legend"><span class="lk gold"></span>${final?'Champion':'Leader'} <span class="lk up"></span>Up <span class="lk po"></span>Play-in <span class="lk dn"></span>Down</p>`;
  const inL=new Set([].concat(...s.tiers.map(t=>[].concat(...t)))),upN=cfg[cfg.length-1].a,end=Math.min(s.b,D),pool=[];
  for(const x of R.fn.sorted){if(inL.has(x)||R.fn.first[x]>=end||R.fn.genreAt(x,end-1)!==k)continue;const v=R.fn.mins(x,s.a,end);if(v>0)pool.push([x,v])}
  pool.sort((a,b)=>b[1]-a[1]);
  const lower=s.tiers.slice(2),tierIdx=Math.min(LG.tier||2,s.tiers.length-1);
  const lowerHtml=lower.length?`<section class="lower"><div class="seg" role="tablist">${lower.map((t,j)=>`<button type="button" role="tab" data-tier="${j+2}" aria-selected="${j+2===tierIdx}">${esc(TIERW[j+2])}${t.length>1?` · ${t.length} leagues`:''}</button>`).join('')}</div>
    <div class="swipe">${s.tiers[tierIdx].map((_,li)=>leagueTable(s,tierIdx,li,D,'snap')).join('')}</div></section>`:'';
  return rail+`<div class="gl">
    <div class="gl-main">${leagueTable(s,0,0,D)}${leagueTable(s,1,0,D)}</div>
    <aside class="gl-side"><div class="card">${prog}</div>${lcStatus(s,D)}
      <div class="card poolcard"><h3 class="lname">The Pool<small>Top ${upN} by minutes go up</small></h3><div class="list compact tight">${pool.slice(0,upN).map(([x,v],j)=>`<div class="item"><span class="rk">${j+1}</span>${line(x,D)}<span class="num">${mm(v)}</span></div>`).join('')||'<p class="note">No Pool minutes yet.</p>'}</div></div></aside>
  </div>${lowerHtml}`;
}
function lcStatus(s,D){const R=results(),lc=s.lc;if(!lc)return'';const rounds=lc.rounds.filter(r=>r.w[0]<D),won=lc.top&&s.b<=D,cur=rounds[rounds.length-1];
  return`<a class="card linkcard" href="#cup/${encodeURIComponent(s.g)}${s!==R.SEAS[s.g].filter(x=>x.a<viewDay()).pop()?'/'+s.a:''}"><span>${trophySVG('leaguecup',{color:GCOL[s.g],size:44})}</span><span><p class="kicker">${esc(R.cupName(s.g))}</p><b>${won?'Won by '+esc(R.B.name[lc.top[0]]):cur?esc(cur.label)+(cur.w[1]>D?' in progress':''):'Not started'}</b></span><span class="go">›</span></a>`}

// ---------- brackets ----------
// A match box. o: {seed: fn(song)->label, bye: Set, cat: true for Masters scoring}
function mbox(mt,r,D,o){
  const R=results(),started=r.w[0]<D,live=r.w[1]>D,end=Math.min(r.w[1],D),dec=!live&&started&&mt.win!=null;
  const v=i=>!started?'':o.cat?catLine(i,r.w[0],end):mm(R.fn.mins(i,r.w[0],end));
  return`<div class="bm">${[mt.x,mt.y].map(i=>i==null?'<div class="bs l"><span class="tbd">Bye</span></div>':`<div class="bs ${dec?(mt.win===i?'w':'l'):''}">${line(i,D,{noArt:true,seed:o.seed?o.seed(i):null,tier:o.tier?o.tier(i):null,bye:o.bye&&o.bye.has(i)})}<span class="num">${v(i)}</span></div>`).join('')}</div>`;
}
function catLine(i,a,b){const f=results().fn;return`${mm(f.mins(i,a,b))}·${f.days(i,a,b)}d·${mm(f.peak(i,a,b))}`}
function colHead(r,D,note){const live=r.w[0]<D&&r.w[1]>D;return`<p class="bh">${esc(r.label)}${live?'<span class="livep">Live</span>':''}<small>${dShort(r.w[0])}–${dShort(r.w[1]-1)}${note?' · '+note:''}</small></p>`}
// Connected knockout. ko: [{r, order:[match idx], link:'pair'|'one'|null, bye:Set}] in round order. side: L, R (mirrored) or C (the final)
function koCols(ko,D,o,side){
  const n=ko.length;
  return ko.map((k,ci)=>{const r=k.r,ms=k.order.map(j=>r.m[j]).filter(m=>!m.third),third=r.m.find(m=>m.third),isF=r.kind==='final',oo=Object.assign({},o,{bye:k.bye||null});
    const inc=side==='R'?ci<n-1:side==='C'?true:(ci>0||!!o.inFirst);
    let html='';
    if(k.link==='pair'&&ms.length>1){for(let j=0;j<ms.length;j+=2)html+=`<div class="grp pair">${mbox(ms[j],r,D,oo)}${ms[j+1]?mbox(ms[j+1],r,D,oo):''}</div>`}
    else html=ms.map(m=>`<div class="grp ${k.link==='one'?'one':''}">${mbox(m,r,D,oo)}</div>`).join('');
    const live=r.w[0]<D&&r.w[1]>D;
    return`<div class="bcol ko ${inc?'in':''} ${live?'live':''} ${isF?'fin':''}" data-col>${colHead(r,D)}<div class="bms">${html}</div>${third&&isF?`<p class="bh sm">Third place</p><div class="third">${mbox(third,r,D,oo)}</div>`:''}</div>`}).join('');
}
function koFuture(ko,D){ // empty columns for rounds not drawn yet
  const last=ko[ko.length-1];if(!last||last.r.kind==='final')return'';
  let n=last.order.length/(last.link==='one'?1:2);const out=[],names={16:'Round of 32',8:'Round of 16',4:'Quarterfinals',2:'Semifinals',1:'Final'},box='<div class="bm"><div class="bs"><span class="tbd">To be decided</span></div><div class="bs"><span class="tbd">To be decided</span></div></div>';
  while(n>=1){let html='';if(n>1)for(let j=0;j<n;j+=2)html+=`<div class="grp pair">${box}${box}</div>`;else html=`<div class="grp">${box}</div>`;
    out.push(`<div class="bcol ko in fut" data-col><p class="bh">${names[n]||'Next round'}<small>To be decided</small></p><div class="bms">${html}</div></div>`);if(n===1)break;n=n/2}
  return out.join('');
}
// two-sided version for wide screens: the halves meet at the final in the middle
function koTwoSided(ko,D,o){
  const F=ko[ko.length-1],body=ko.slice(0,-1),half=side=>body.map(k=>{const n=k.order.length;return Object.assign({},k,{order:side==='L'?k.order.slice(0,n/2):k.order.slice(n/2)})});
  return`<div class="two-sided"><div class="side l">${koCols(half('L'),D,o,'L')}</div><div class="side c">${koCols([F],D,o,'C')}</div><div class="side r">${koCols(half('R').reverse(),D,o,'R')}</div></div>`;
}
function cupStrip(inner,id){return`<div class="stripwrap"><button type="button" class="sarr l" data-sarr="-1" aria-label="Earlier rounds">‹</button><div class="cupstrip" id="${id||'cs'}">${inner}</div><button type="button" class="sarr r" data-sarr="1" aria-label="Later rounds">›</button></div>`}
function focusLive(){document.querySelectorAll('.stepper').forEach(st=>{const b=st.querySelector('[aria-current=step]');if(b){const li=b.parentElement;st.scrollLeft=Math.max(0,li.offsetLeft-st.offsetLeft-(st.clientWidth-li.offsetWidth)/2)}});document.querySelectorAll('.cupstrip').forEach(s=>{const two=[...s.querySelectorAll('.two-sided')].find(t=>t.offsetParent);const sc=two?two:s;
  const c=sc.querySelector('[data-col].live')||(two?two.querySelector('.side.c'):null)||[...sc.querySelectorAll('[data-col]:not(.fut)')].pop();if(!c)return;
  const x=c.getBoundingClientRect().left-s.getBoundingClientRect().left+s.scrollLeft;s.scrollLeft=Math.max(0,two&&!c.matches('.live')?x-(s.clientWidth-c.offsetWidth)/2:x-12)})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sarr]');if(!b)return;const s=b.parentElement.querySelector('.cupstrip'),c=s.querySelector('[data-col]');s.scrollBy({left:+b.dataset.sarr*((c?c.offsetWidth:260)+16),behavior:'smooth'})});

// ---------- League Cup page: a stepper of stages, then one panel for the chosen stage ----------
const isKO=r=>r.kind!=='heats'&&/Round of|Quarter|Semi|Final/.test(r.label);
function tierMap(s){const m=new Map();s.tiers.forEach((t,ti)=>t.forEach(l=>l.forEach(x=>m.set(x,ti))));return m}
const TIERS=['Premier','Second tier','Third tier','Fourth tier','Fifth tier'],TIERC=['P','2','3','4','5'];
function joinText(ids,tm){const c=new Map();for(const x of ids){const t=tm.get(x);if(t!=null)c.set(t,(c.get(t)||0)+1)}
  return[...c].sort((a,b)=>a[0]-b[0]).map(([t,n])=>`${TIERS[t]} (${n})`).join(' and ')}
function lcStages(g,s,D){
  const E=E_(),plan=E.LC_PLAN[g]||[],c=E.cuts(s.a,s.b,E.LC_ROUNDS(g)),lc=s.lc,tm=tierMap(s);
  const out=plan.map(([label,enter],j)=>{const r=lc.rounds.find(x=>x.label===label&&x.w[0]<D)||null;let join=enter?`${enter} join`:'No new songs join';
    if(r){const ids=j===0?(r.kind==='heats'?[].concat(...r.h):[].concat(...r.m.map(m=>[m.x,m.y]))):r.enter?[...r.enter]:[];if(ids.length)join=`Joining: ${joinText(ids,tm)}`}
    return{label,join,w:r?r.w:[c[j],c[j+1]],r}});
  const kr=lc.rounds.filter(r=>isKO(r)&&r.w[0]<D),k0=kr[0];
  out.push({label:'Knockout bracket',join:k0&&k0.enter?`Joining: ${joinText([...k0.enter].filter(x=>tm.get(x)===0),tm)}`:'Premier joins',w:[k0?k0.w[0]:c[plan.length],s.b],ko:kr});
  out.forEach(x=>{x.state=x.w[1]<=D?'done':x.w[0]<D?'live':'next'});
  return out;
}
SCREENS.cup=m=>{
  const R=results(),[gp,a]=parts(),g=R.GEN.includes(gp)?gp:firstGenre(),VD=viewDay();
  const s=a?R.SEAS[g].find(s=>s.a===+a):R.SEAS[g].filter(s=>s.a<VD).pop(),ss=R.SEAS[g].filter(x=>x.a<VD&&x.lc),i=s?ss.indexOf(s):-1,h=x=>`#cup/${encodeURIComponent(g)}/${x.a}`;
  explore(m,{kind:'cup',kicker:'Cups',title:esc(R.cupName(g)),info:'leaguecup:'+g,color:GCOL[g],icon:trophySVG('leaguecup',{color:GCOL[g],size:64}),sub:s?esc(s.label):'',
    right:s?arrows(i>0?h(ss[i-1]):null,s.label,i>=0&&i<ss.length-1?(i+1===ss.length-1?`#cup/${encodeURIComponent(g)}`:h(ss[i+1])):null):'',at:a&&s?s.b:null,label:s?`${R.cupName(g)}, ${s.label}`:'',back:`#cup/${encodeURIComponent(g)}`,
    body:D=>{const rail=genreRail(g,'cup');if(!s||!s.lc)return rail+`<div class="card quiet"><p class="note">The ${esc(R.cupName(g))} starts with the first ${esc(gname(g))} league season${R.LAUNCH[g]?`, in ${E_().monthLabel(R.LAUNCH[g])}`:''}.</p></div>`;
      return rail+lcBody(g,s,D)}});
};
function lcBody(g,s,D){
  const R=results(),lc=s.lc,won=lc.top&&s.b<=D,tm=tierMap(s),seed=i=>lc.seed.get(i),tier=i=>tm.get(i),st=lcStages(g,s,D);
  const cur=Math.max(0,st.findIndex(x=>x.state==='live')>=0?st.findIndex(x=>x.state==='live'):st.map(x=>x.state).lastIndexOf('done'));
  const sel=LG.lcs!=null&&LG.lcs<st.length?LG.lcs:won?st.length-1:cur,S=st[sel];
  const ic={done:'✓',live:'●',next:''};
  const stepper=`<ol class="stepper" aria-label="Stages">${st.map((x,j)=>`<li class="${x.state} ${x.ko?'ko':''}"><button type="button" data-lcs="${j}" aria-current="${j===sel?'step':'false'}"><span class="sti">${ic[x.state]||j+1}</span><span class="stt"><b>${esc(x.label)}</b><small>${dShort(x.w[0])}–${dShort(x.w[1]-1)}${x.state==='live'?' · live':''}</small></span></button></li>`).join('')}</ol>`;
  let panel='';
  if(S.ko){const kr=S.ko;
    if(!kr.length)panel=`<div class="card quiet kopanel"><p class="kicker">Knockout bracket</p><p class="note">The bracket is drawn on ${dLong(S.w[0])}, when the Premier joins the survivors of the early rounds.</p></div>`;
    else{const kod=kr.map(r=>({r,order:r.m.map((_,k)=>k).filter(k=>!r.m[k].third),link:r.kind==='final'?null:'pair',bye:r.enter}));
      const o={seed,tier},kh=koCols(kod,D,o),big=kod[0].order.length>8;
      panel=`<section class="kopanel"><header class="kph"><div><p class="kicker">Stage ${st.length} of ${st.length}</p><h2>Knockout bracket</h2></div><p class="note">${esc(S.join)}. Marked Bye: joined in this round. The draw is fixed from here.</p></header>
      ${cupStrip(`<div class="kozone ${big?'has-two':''}"><div class="ko-one">${kh}${won?'':koFuture(kod,D)}</div>${big&&kod[kod.length-1].r.kind==='final'?`<div class="ko-two">${koTwoSided(kod,D,o)}</div>`:''}</div>`)}</section>`}}
  else{const r=S.r;
    if(!r)panel=`<div class="card quiet erpanel"><p class="kicker">Stage ${sel+1} of ${st.length}</p><h2>${esc(S.label)}</h2><p class="note">Starts ${dLong(S.w[0])}. ${esc(S.join)}.</p></div>`;
    else{const live=r.w[0]<D&&r.w[1]>D,end=Math.min(r.w[1],D);let inner;
      if(r.kind==='heats'){const ord=(h,j)=>live||!r.ranked||r.w[0]>=D?h.slice().sort((a,b)=>R.fn.mins(b,r.w[0],end)-R.fn.mins(a,r.w[0],end)):r.ranked[j];
        const thru=g==='Soundtrack'?4:g==='Worship'?3:2;
        inner=`<p class="note">Top ${thru===2?'two':thru===3?'three':'four'} in each heat go through${g==='Pop'?' (plus the 10 best runners-up)':''}. Pot numbers show the draw.</p><div class="heatgrid">${r.h.map((h,j)=>`<div class="heat"><p class="kicker">Heat ${j+1}</p>${ord(h,j).map((x,p)=>`<div class="hrow ${r.w[1]<=D&&p<(g==='Pop'?1:thru)?'thru':''}">${line(x,D,{noArt:true,pot:r.pot&&r.pot.get(x),tier:tier(x)})}<span class="num">${r.w[0]<D?mm(R.fn.mins(x,r.w[0],end)):''}</span></div>`).join('')}</div>`).join('')}</div>`}
      else inner=`<p class="note">Numbers are seeds; Bye marks songs joining in this round. Small marks show each song's tier.</p><div class="mgrid">${r.m.map(mt=>mbox(mt,r,D,{seed,tier,bye:r.enter})).join('')}</div>`;
      panel=`<section class="card erpanel"><header class="kph"><div><p class="kicker">Stage ${sel+1} of ${st.length}${live?' · <span class="livep">Live</span>':''}</p><h2>${esc(S.label)}</h2></div><p class="note">${dShort(r.w[0])}–${dShort(r.w[1]-1)} · ${esc(S.join)}</p></header>${inner}</section>`}}
  return(won?podium(lc.top,D,['Winner','Runner-up','Third','Fourth']):'')+stepper+`<div class="stagebody">${panel}</div><p class="legend tierleg">Tier marks: ${TIERC.slice(0,s.tiers.length).map((c,t)=>`<span class="tierm t${t}">${c}</span> ${TIERS[t]}`).join(' ')}</p>`;
}
function podium(top,D,labels){return`<div class="podium3">${[1,0,2].map(j=>top[j]==null?'':`<div class="pd p${j+1}"><span class="md">${esc(labels[j])}</span>${song(top[j],D)}</div>`).join('')}</div>`}

// ---------- Seasonal Cups ----------
SCREENS.seasonal=m=>{
  const R=results(),VD=viewDay(),[a]=parts(),list=R.SC.filter(r=>r.a<VD),r=a?R.SC.find(x=>x.a===+a):list[list.length-1],i=r?list.indexOf(r):-1,h=x=>`#seasonal/${x.a}`;
  const season=r?r.name.split(' ')[0]:'Summer';
  explore(m,{kind:'seasonal',kicker:'Cups',title:r?esc(r.name):'The Seasonal Cups',info:'seasonal',color:SEASON_COLOR[season],icon:trophySVG('seasonal',{season,size:64}),sub:'All genres · 64 songs from last season',
    right:r?arrows(i>0?h(list[i-1]):null,r.name.replace(' Seasonal Cup',''),i>=0&&i<list.length-1?(i+1===list.length-1?'#seasonal':h(list[i+1])):null):'',at:a&&r?r.b:null,label:r?r.name:'',back:'#seasonal',
    body:D=>{if(!r)return`<div class="card quiet"><p class="note">${R.crossStart?`The Seasonal Cups begin in ${E_().monthLabel(R.crossStart)}, once every genre's leagues are running.`:`The Seasonal Cups begin once every genre's leagues are running.`}</p></div>`;
      const w=r.windows,stage=!w||D<=w.w1[1]?0:D<=w.w2[1]?1:2,sel=LG.scStage!=null&&LG.scStage<=stage?LG.scStage:stage,won=r.complete&&r.b<=D;
      const tabs=`<div class="seg" role="tablist">${['Stage 1 · consistency','Stage 2 · groups','Knockouts'].map((t,j)=>`<button type="button" role="tab" data-scs="${j}" aria-selected="${j===sel}" ${j>stage?'disabled':''}>${t}</button>`).join('')}</div>`;
      let body='';
      if(sel===0){const a0=r.a,e=Math.min(D,w?w.w1[1]:D),ord=r.Q.slice().sort((x,y)=>(R.fn.days(y,a0,e)-R.fn.days(x,a0,e))||(R.fn.strm(y,a0,e)-R.fn.strm(x,a0,e))||(R.fn.mins(y,a0,e)-R.fn.mins(x,a0,e)));
        const col=(from,to)=>`<table class="tbl compact"><thead><tr><th></th><th>Song</th><th class="n">Days</th><th class="n">Plays</th></tr></thead><tbody>${ord.slice(from,to).map((x,j)=>`<tr class="${from+j<40?'':'out'}" style="--i:${j}"><td class="rk">${from+j+1}</td><td>${line(x,D)}</td><td class="n">${R.fn.days(x,a0,e)}</td><td class="n">${R.fn.strm(x,a0,e)}</td></tr>`).join('')}</tbody></table>`;
        body=`<p class="note">All 64 ranked by days played${D<w.w1[1]?' so far':''}; the top 40 go through, and their rank becomes their seed.</p><div class="cols2">${col(0,32)}${col(32,64)}</div>`}
      else if(sel===1){const[a0]=w.w2,e=Math.min(D,w.w2[1]);body=`<p class="note">Ranked by plays. Numbers are Stage 1 seeds. Group winners go to the round of 16; 2nd and 3rd play knockout round 1.</p><div class="heats groups">${groupsLive(r,a0,e,D)}</div>`}
      else{const rs=r.rounds.filter(x=>x.w[0]<=D),seed=i=>r.gpos&&r.gpos.get(i);
        const BR8=[1,8,4,5,2,7,3,6],ko=[];
        if(rs[0])ko.push({r:rs[0],order:BR8.map(b=>8-b),link:'one'});
        rs.slice(1).forEach(x=>ko.push({r:x,order:x.m.map((_,k)=>k).filter(k=>!x.m[k].third),link:x.kind==='final'?null:'pair'}));
        if(ko[1])ko[1].bye=new Set(rs[1].m.map(m=>m.x));
        body=`<p class="note">Labels like A1 show the group and finishing place. Group winners had a bye into the round of 16.</p>${cupStrip(koCols(ko,D,{seed})+(won?'':koFuture(ko,D)))}`}
      return(won?podium(r.top,D,['Laureate','Runner-up','Third','Fourth']):'')+tabs+`<div class="stagebody">${body}</div>`}});
};
function groupsLive(r,a,e,D){const R=results(),gk=x=>[R.fn.strm(x,a,e),R.fn.days(x,a,e),R.fn.mins(x,a,e)];
  const groups=Array.from({length:8},()=>[]);r.stage1.slice(0,40).forEach((x,k)=>{const row=Math.floor(k/8),c=k%8;groups[row%2===0?c:7-c].push(x)});
  return groups.map((gp,j)=>{const o=gp.slice().sort((x,y)=>{const X=gk(x),Y=gk(y);return(Y[0]-X[0])||(Y[1]-X[1])||(Y[2]-X[2])});
    return`<div class="heat"><p class="kicker">Group ${'ABCDEFGH'[j]}</p>${o.map((x,p)=>`<div class="hrow ${p<3?'':'out'}">${line(x,D,{noArt:true,seed:r.stage1.indexOf(x)+1})}<span class="num">${R.fn.strm(x,a,e)}</span></div>`).join('')}</div>`}).join('')}

// ---------- The Masters ----------
const ROUTE_KIND=rt=>/Seasonal Cup/.test(rt)?'sc':/League Cup winner/.test(rt)?'lc':/champion/.test(rt)?'pc':'xs';
SCREENS.masters=m=>{
  const R=results(),VD=viewDay(),[y]=parts(),list=R.MAS.filter(r=>r.start<VD&&r.stage!=='Qualifying'),r=y?R.MAS.find(x=>x.year===+y):list[list.length-1],i=r?list.indexOf(r):-1,h=x=>`#masters/${x.year}`;
  explore(m,{kind:'masters',kicker:'Cups',title:r?esc(r.name):'The Masters',info:'masters',icon:trophySVG('masters',{size:68}),sub:'The year\'s finest. 80 qualify, 48 play.',
    right:r?arrows(i>0?h(list[i-1]):null,String(r.year),i>=0&&i<list.length-1?(i+1===list.length-1?'#masters':h(list[i+1])):null):'',at:y&&r?r.end:null,label:r?r.name:'',back:'#masters',
    body:D=>{const out=[];
      if(!r)out.push(`<div class="card quiet"><p class="note">The Masters starts once four Seasonal Cups have run over a full year${R.MAS.length?`: the first is ${esc(R.MAS[0].name)}`:''}.</p></div>`);
      else{const won=r.complete&&r.end<=D;if(won)out.push(podium(r.top,D,['Champion','Runner-up','Third','Fourth']));
        const lpDone=!!r.lp&&D>r.lp[1],mst=LG.mst!=null&&(LG.mst===0||lpDone)?LG.mst:(lpDone?1:0);
        out.push(`<div class="seg" role="tablist"><button type="button" role="tab" data-mst="0" aria-selected="${mst===0}">League phase</button><button type="button" role="tab" data-mst="1" aria-selected="${mst===1}" ${lpDone?'':'disabled'}>Knockouts</button></div>`);
        if(mst===0){const[a]=r.lp||[r.start],e=Math.min(D,r.lp?r.lp[1]:D),scw=r.order.filter(i=>r.tier.get(i)===0),rest=r.order.filter(i=>r.tier.get(i)!==0).sort((x,z)=>R.fn.mins(z,a,e)-R.fn.mins(x,a,e)),cut=48-scw.length;
          const col=(f,t)=>`<table class="tbl compact"><tbody>${rest.slice(f,t).map((x,j)=>`<tr class="${f+j<cut?'':'out'}"><td class="rk">${f+j+1}</td><td>${line(x,D)}</td><td class="n">${mm(R.fn.mins(x,a,e))}</td></tr>`).join('')}</tbody></table>`;
          out.push(`<section class="sect stagebody"><p class="note">${lpDone?'Final league phase table. ':''}The 4 Laureates skip it; the top ${cut} by minutes over December and January join them.</p><div class="cols2">${col(0,Math.ceil(rest.length/2))}${col(Math.ceil(rest.length/2),rest.length)}</div></section>`)}
        else{const rs=r.rounds.filter(x=>x.w[0]<=D),seed=i=>{const k=r.seeds.indexOf(i);return k>=0?k+1:null},BR16=[1,16,8,9,4,13,5,12,2,15,7,10,3,14,6,11],ko=[];
          if(rs[0])ko.push({r:rs[0],order:BR16.map(k=>16-k),link:'one'});
          rs.slice(1).forEach(x=>ko.push({r:x,order:x.m.map((_,k)=>k).filter(k=>!x.m[k].third),link:x.kind==='final'?null:'pair'}));
          if(ko[1])ko[1].bye=new Set(r.seeds.slice(0,16));
          const one=koCols(ko,D,{seed,cat:true})+(won?'':koFuture(ko,D));
          const two=ko.length&&ko[ko.length-1].r.kind==='final'?`<div class="ko-two">${koTwoSided(ko,D,{seed,cat:true})}</div>`:'';
          out.push(`<section class="sect stagebody"><p class="note">Numbers are seeds. Each match is best of three: minutes, days played and biggest single day. Seeds 1–16 had a bye into the round of 32.</p>${cupStrip(`<div class="kozone ${two?'has-two':''}"><div class="ko-one">${one}</div>${two}</div>`)}</section>`)}}
      const nx=R.MAS.find(x=>x!==r&&(x.start>=D||x.stage==='Qualifying'));
      if(nx){const q=nx.order.filter(i=>nx.when.get(i)<=D);if(q.length){const groups=[['sc','Seasonal Cups'],['lc','League Cup winners'],['pc','Premier champions'],['xs','Extra spots']];
        out.push(`<details class="card quiet"><summary><b>Qualified for ${esc(nx.name)}</b> · ${q.length} of 80 so far</summary><p class="legend qleg">${groups.map(([k,l])=>`<span class="qt ${k}">${l}</span>`).join('')}</p>
          ${groups.map(([k,l])=>{const qs=q.filter(i=>ROUTE_KIND(nx.route.get(i))===k);return qs.length?`<p class="kicker qh">${l} · ${qs.length}</p><div class="qgrid">${qs.map(i=>`<a class="qtile ${k}" href="#song/${encodeURIComponent(R.B.ents[i])}" data-x="${i}" title="${esc(nx.route.get(i))}"><b>${esc(R.B.name[i])}</b><small>${esc(R.B.artist[i])}</small></a>`).join('')}</div>`:''}).join('')}</details>`)}}
      return out.join('')}});
};

// ---------- awards ----------
SCREENS.awards=m=>{
  const R=results(),VD=viewDay(),[p,arg]=parts(),k=p==='artists'?'royale':(p||'sotm');
  if(k==='sotm'){const done=R.SOTM.filter(r=>r.complete&&r.b<=VD),cur=R.SOTM.find(r=>r.a<VD&&r.b>VD),list=done.concat(cur?[cur]:[]),r=arg?R.SOTM.find(x=>x.a===+arg):(cur||done[done.length-1]),i=r?list.indexOf(r):-1,h=x=>`#awards/sotm/${x.a}`;
    explore(m,{kind:'awards',kicker:'Awards',title:'Song of the Month',info:'sotm',icon:trophySVG('medal',{metal:'gold',size:60}),sub:r?esc(r.label):'',right:r?arrows(i>0?h(list[i-1]):null,r.label,i>=0&&i<list.length-1?h(list[i+1]):null):'',at:arg&&r?r.b:null,label:r?`Song of the Month, ${r.label}`:'',back:'#awards/sotm',body:D=>sotmPage(r,D)});return}
  if(k==='stedefast'){const Y=arg?+arg:E_().yearOfDay(VD-1),r=R.STED.find(x=>x.year===Y),ys=R.STED.filter(x=>x.a<VD).map(x=>x.year);
    explore(m,{kind:'awards',kicker:'Awards',title:'The Stedefast',info:'stedefast',icon:trophySVG('stedefast',{size:60}),sub:'Most weeks played, December to November',right:arrows(ys.includes(Y-1)?`#awards/stedefast/${Y-1}`:null,String(Y),ys.includes(Y+1)?`#awards/stedefast/${Y+1}`:null),at:arg&&r?r.b:null,label:`The Stedefast ${Y}`,back:'#awards/stedefast',body:D=>stedefastPage(Y,D)});return}
  if(k==='royale'||k==='repertoire'){const list=R.AC.filter(r=>r.a<VD&&r.squads),r=arg?R.AC.find(x=>x.a===+arg):list[list.length-1],i=r?list.indexOf(r):-1,h=x=>`#awards/${k}/${x.a}`;
    const roy=k==='royale';
    explore(m,{kind:roy?'royale':'repertoire',kicker:'Awards',title:roy?'The Artiste Royale':'The Repertoire Cup',info:k,icon:trophySVG(k,{size:64}),sub:roy?'Squads of three songs, one league season':'Depth: how many songs each artist keeps in rotation',right:r?arrows(i>0?h(list[i-1]):null,r.label,i>=0&&i<list.length-1?h(list[i+1]):null):'',at:arg&&r?r.b:null,label:r?`${roy?'The Artiste Royale':'The Repertoire Cup'}, ${r.label}`:'',back:`#awards/${k}`,body:D=>roy?royalePage(r,D):repertoirePage(r,D)});return}
  if(k==='albumroyale'){const list=R.ALR.filter(r=>r.a<VD&&r.squads),r=arg?R.ALR.find(x=>x.a===+arg):list[list.length-1],i=r?list.indexOf(r):-1,h=x=>`#awards/albumroyale/${x.a}`;
    explore(m,{kind:'royale',kicker:'Awards',title:'The Album Royale',info:'albumroyale',icon:trophySVG('albumroyale',{size:64}),sub:'Albums field squads of three songs, one league season',right:r?arrows(i>0?h(list[i-1]):null,r.label,i>=0&&i<list.length-1?h(list[i+1]):null):'',at:arg&&r?r.b:null,label:r?`The Album Royale, ${r.label}`:'',back:'#awards/albumroyale',body:D=>albumRoyalePage(r,D)});return}
  if(k==='aotm'){const done=R.AOTM.filter(r=>r.complete&&r.b<=VD),cur=R.AOTM.find(r=>r.a<VD&&r.b>VD),list=done.concat(cur?[cur]:[]),r=arg?R.AOTM.find(x=>x.a===+arg):(cur||done[done.length-1]),i=r?list.indexOf(r):-1,h=x=>`#awards/aotm/${x.a}`;
    explore(m,{kind:'awards',kicker:'Awards',title:'Album of the Month',info:'aotm',icon:trophySVG('album',{size:60}),sub:r?esc(r.label):'',right:r?arrows(i>0?h(list[i-1]):null,r.label,i>=0&&i<list.length-1?h(list[i+1]):null):'',at:arg&&r?r.b:null,label:r?`Album of the Month, ${r.label}`:'',back:'#awards/aotm',body:D=>aotmPage(r,D)});return}
  const Y=arg?+arg:E_().yearOfDay(VD-1);
  explore(m,{kind:'awards',kicker:'Awards',title:'Artist of the Year',info:'aoty',icon:trophySVG('medal',{metal:'gold',color:'#2f5d62',size:60}),sub:'Most streams, December to November',right:arrows(Y-1>=E_().yearOfDay(R.firstDay)+1?`#awards/aoty/${Y-1}`:null,String(Y),Y<E_().yearOfDay(VD-1)?`#awards/aoty/${Y+1}`:null),at:arg?E_().dmk(Y,12,1):null,label:`Artist of the Year ${Y}`,back:'#awards/aoty',body:D=>aotyPage(Y,D)});
};
function leadingList(rows,D,unit){return`<div class="list compact leading">${rows.map((r,j)=>`<div class="item"><span class="rk">${j+1}</span>${line(r[0],D)}<span class="num">${fmtN(r[1])} ${unit}</span></div>`).join('')}</div>`}
function sotmPage(r,D){
  const R=results();if(!r)return`<div class="card quiet"><p class="note">No months yet.</p></div>`;
  const live=r.b>D;
  if(live){const top=sotmLiveN(r.a,D,5);
    return`<div class="card leading"><p class="kicker">Leading so far · ${daysLeft(D,r.b)}</p>${leadingList(top,D,'plays')}<p class="note">Medals are awarded when the month ends.</p></div>
    <section class="sect"><h2 class="sech">Genre awards · leading</h2><div class="gawards">${R.GEN.map(g=>{const x=sotmGenreLive(g,r.a,D);return x==null?'':`<div class="ga lead" style="--gc:${GCOL[g]}"><span class="gd" style="background:${GCOL[g]}"></span><div><p class="kicker">The ${esc(R.SOTM_NAME[g])}</p>${song(x,D)}</div></div>`}).join('')}</div></section>`}
  return`${podium(r.top,D,['Gold','Silver','Bronze'])}
  <section class="sect"><h2 class="sech">Genre awards</h2><div class="gawards">${R.GEN.filter(g=>r.genre[g]!=null).map(g=>`<div class="ga" style="--gc:${GCOL[g]}">${trophySVG('medal',{color:GCOL[g],size:40})}<div><p class="kicker">The ${esc(R.SOTM_NAME[g])}</p>${song(r.genre[g],D)}</div></div>`).join('')}</div></section>`;
}
function sotmLiveN(m0,D,n){const R=results(),o=[];for(const x of R.fn.sorted){if(!genreOfEnt(x,D))continue;const s=R.fn.strm(x,m0,D);if(s>0)o.push([x,s,R.fn.mins(x,m0,D)])}return o.sort((a,b)=>(b[1]-a[1])||(b[2]-a[2])).slice(0,n)}
function sotmGenreLive(g,a,D){const R=results();let best=null,bv=-1;for(const x of R.fn.sorted){if(genreOfEnt(x,D)!==g)continue;const v=R.fn.strm(x,a,D)*1e9+R.fn.mins(x,a,D);if(v>bv&&v>0){bv=v;best=x}}return best}
function stedefastPage(Y,D){
  const R=results(),a=E_().dmk(Y-1,12,1),end=E_().dmk(Y,12,1),st=[];
  for(const x of R.fn.sorted){if(!genreOfEnt(x,D))continue;const w=R.fn.weeks(x,a,D);if(w)st.push([x,w,R.fn.strm(x,a,D)])}
  st.sort((p,q)=>(q[1]-p[1])||(q[2]-p[2]));const fin=end<=D;
  const col=(f,t)=>`<table class="tbl compact"><tbody>${st.slice(f,t).map(([x,w],j)=>`<tr class="${f+j===0&&fin?'champ':''}"><td class="rk">${f+j+1}</td><td>${line(x,D)}</td><td class="n">${w} wk</td></tr>`).join('')}</tbody></table>`;
  return(fin&&st.length?podium(st.slice(0,3).map(s=>s[0]),D,['Winner','Second','Third']):`<p class="note leadnote">Leading so far · ${Math.max(0,Math.ceil((end-D)/7))} weeks left. The winner is crowned on November 30.</p>`)+`<div class="cols2">${col(0,15)}${col(15,30)}</div>`;
}

// ---------- artist and album competitions ----------
const aLink=k=>`<a class="al" href="#artist/${encodeURIComponent(k)}"><b>${esc(artistName(k))}</b></a>`;
const albName=k=>{const a=results().ALB.get(k);return a?a.name:k.split('|')[0]};
const albLink=k=>{const a=results().ALB.get(k);return a?`<a class="al alb" href="#artist/${encodeURIComponent(a.artist.toLowerCase())}" title="Album by ${esc(a.artist)}"><b>${esc(a.name)}</b><small>${esc(a.artist)}</small></a>`:esc(k)};
const gLink=(r,k)=>r.group==='album'?albLink(k):aLink(k);
function artistRounds(r,D){ // per-round placings for both competitions, up to D
  const R=results(),c=R.fn.cuts(r.a,r.b,4),out=[];const all=[].concat(...r.squads.values()),Q=r.field.map(q=>q.k),rep=r.group!=='album';
  for(let k=0;k<4;k++){if(c[k]>=D)break;const end=Math.min(c[k+1],D),live=c[k+1]>D;
    const sv=all.map(i=>[R.fn.mins(i,c[k],end),i]).sort((x,y)=>y[0]-x[0]||y[1]-x[1]),spts=new Map();
    let p=0;const pos=sv.filter(v=>v[0]>0);while(p<pos.length){let q=p;while(q+1<pos.length&&pos[q+1][0]===pos[p][0])q++;let s=0;for(let t=p;t<=q;t++)s+=t<SCALE.length?SCALE[t]:0;for(let t=p;t<=q;t++)spts.set(pos[t][1],s/(q-p+1));p=q+1}
    const av=rep?Q.map(key=>{const v=[0,0,0,0];for(const i of R.ART.get(key).songs){if(!genreOfEnt(i,end))continue;const s=R.fn.strm(i,c[k],end);if(s>=3)v[0]++;if(s>=4)v[1]++;if(s>=5)v[2]++;v[3]+=s}return[key,v]}):[];
    const ao=av.filter(x=>x[1][0]>0).sort((x,y)=>(y[1][0]-x[1][0])||(y[1][1]-x[1][1])||(y[1][2]-x[1][2])||(y[1][3]-x[1][3])),apts=new Map();
    p=0;while(p<ao.length){let q=p;while(q+1<ao.length&&ao[q+1][1].join()===ao[p][1].join())q++;let s=0;for(let t=p;t<=q;t++)s+=t<SCALE.length?SCALE[t]:0;for(let t=p;t<=q;t++)apts.set(ao[t][0],s/(q-p+1));p=q+1}
    out.push({k,w:[c[k],c[k+1]],live,songs:sv.map(([v,i])=>({i,min:v,pts:spts.get(i)||0})),arts:av.map(([key,v])=>({k:key,v,pts:apts.get(key)||0})).sort((x,y)=>(y.pts-x.pts)||(y.v[0]-x.v[0])||(y.v[1]-x.v[1]))});}
  return out;
}
// movement since the previous round: ▲ up, ▼ down, – level
function mvCell(prev,id,pos){if(!prev)return'<td class="n mvc"></td>';const p=prev.get(id);if(p==null)return'<td class="n mvc"></td>';const d=p-pos;
  return`<td class="n mvc">${d>0?`<span class="mv up" title="Up ${d}">▲${d}</span>`:d<0?`<span class="mv dn" title="Down ${-d}">▼${-d}</span>`:'<span class="mv eq" title="No change">–</span>'}</td>`}
const posMap=ord=>new Map(ord.map((id,j)=>[id,j+1]));
function artistTabs(sel,stage,labels){return`<div class="seg" role="tablist">${labels.map((t,j)=>`<button type="button" role="tab" data-ats="${j}" aria-selected="${j===sel}" ${j>stage?'disabled':''}>${t}</button>`).join('')}</div>`}
function afterTabs(rounds,sel){return`<div class="seg sub">${rounds.map((x,j)=>`<button type="button" data-atk="${j}" aria-selected="${j===sel}">After round ${j+1}${j===3?' (Final)':''}${x.live?' · live':''}</button>`).join('')}</div>`}
// cumulative standings after each round of a squad competition
function squadCum(r,rounds,sc){
  const songs=[].concat(...r.squads.values()),ids=r.field.map(q=>q.k),out=[];const sp=new Map(songs.map(i=>[i,0])),sm=new Map(songs.map(i=>[i,0]));
  rounds.forEach((rd,k)=>{rd.songs.forEach(x=>{sp.set(x.i,sp.get(x.i)+x.pts);sm.set(x.i,sm.get(x.i)+x.min)});
    const gp=new Map(ids.map(g=>[g,r.squads.get(g).reduce((t,i)=>t+sp.get(i),0)])),gm=new Map(ids.map(g=>[g,r.squads.get(g).reduce((t,i)=>t+sm.get(i),0)]));
    const last=k===rounds.length-1;
    const go=last?sc.royale.slice():ids.slice().sort((a,b)=>(gp.get(b)-gp.get(a))||(gm.get(b)-gm.get(a)));
    const so=songs.slice().sort((a,b)=>(sp.get(b)-sp.get(a))||(sm.get(b)-sm.get(a)));
    out.push({go,so,gp,gm,sp:new Map(sp),sm:new Map(sm)})});
  return out;
}
function squadPage(r,D){
  const R=results(),alb=r&&r.group==='album',GM=alb?R.ALB:R.ART,noun=alb?'Albums':'Artists';
  const rounds=artistRounds(r,D),fin=r.b<=D,stage=rounds.length?3:1,sel=LG.ats!=null&&LG.ats<=stage?LG.ats:(fin?3:rounds.length?2:1);
  const sc=fin?r:Object.assign({},r,R.fn.scoreArtists(r,D)),pa=E_().addMonths(r.a,-3),pc=R.fn.cuts(pa,r.a,4);
  let body='';
  if(sel===0)body=qualTiles(r);
  else if(sel===1)body=`<div class="squads">${r.field.map(q=>{const sg=r.squads.get(q.k),all=GM.get(q.k).songs.filter(i=>R.fn.mins(i,pa,r.a)>0),mv=Math.max(...all.map(i=>R.fn.mins(i,pa,r.a))),mt=Math.max(0,...all.map(i=>R.fn.mins(i,pc[3],pc[4])));
      return`<div class="card sq"><p class="kicker sqh">${gLink(r,q.k)}</p>${sg.map(i=>{const v=R.fn.mins(i,pa,r.a)/mv,t=mt>0?R.fn.mins(i,pc[3],pc[4])/mt:0;return`<div class="sqs">${line(i,D,{noArt:true})}<span class="bars" title="Volume ${Math.round(v*100)}%, trajectory ${Math.round(t*100)}%"><i style="width:${(v*100).toFixed(0)}%"></i><i class="t" style="width:${(t*100).toFixed(0)}%"></i></span></div>`}).join('')}</div>`}).join('')}</div><p class="legend"><span class="lk vol"></span>Volume (80%) <span class="lk trj"></span>Trajectory (20%), both from last season</p>`;
  else if(sel===2){const ri=LG.atr!=null&&LG.atr<rounds.length?LG.atr:rounds.length-1,rd=rounds[ri];
    body=`<div class="seg sub">${rounds.map((x,j)=>`<button type="button" data-atr="${j}" aria-selected="${j===ri}">Round ${j+1}${x.live?' · live':''}</button>`).join('')}</div><p class="note">${dShort(rd.w[0])}–${dShort(rd.w[1]-1)} · this round only: all 48 songs placed by minutes${rd.live?' so far':''}; points 50, 42, 36 … down to 1 for 24th.</p>
      <div class="cols2">${[0,24].map(f=>`<table class="tbl compact"><tbody>${rd.songs.slice(f,f+24).map((s,j)=>`<tr><td class="rk">${f+j+1}</td><td>${line(s.i,D)}</td><td class="n">${mm(s.min)}</td><td class="n">${fmtPts(s.pts)}</td></tr>`).join('')}</tbody></table>`).join('')}</div>`}
  else{const cum=squadCum(r,rounds,sc),k=LG.atk!=null&&LG.atk<cum.length?LG.atk:cum.length-1,C=cum[k],P=k>0?cum[k-1]:null,pg=P?posMap(P.go):null,ps=P?posMap(P.so):null,last=fin&&k===3;
    const owner=new Map();r.field.forEach(q=>r.squads.get(q.k).forEach(i=>owner.set(i,q.k)));
    body=afterTabs(rounds,k)+`<p class="note">Running totals after round ${k+1}${rounds[k].live?' (so far)':''}. Arrows show places gained or lost since the round before.</p>
      <div class="cols2 cum"><div class="card"><h3 class="lname">Songs<small>all 48</small></h3><table class="tbl compact"><thead><tr><th></th><th></th><th>Song</th><th class="n">Pts</th></tr></thead><tbody>${C.so.map((i,j)=>`<tr class="${j===0&&last&&!alb?'champ':''}"><td class="rk">${j+1}</td>${mvCell(ps,i,j+1)}<td>${line(i,D,{noArt:alb})}<small class="own">${esc(alb?albName(owner.get(i)):'')}</small></td><td class="n">${fmtPts(C.sp.get(i))}</td></tr>`).join('')}</tbody></table></div>
      <div class="card"><h3 class="lname">${noun}<small>squad totals</small></h3><table class="tbl compact"><thead><tr><th></th><th></th><th>${alb?'Album':'Artist'}</th><th class="n">Pts</th></tr></thead><tbody>${C.go.map((g,j)=>`<tr class="${j===0&&last?'champ':''}"><td class="rk">${j+1}</td>${mvCell(pg,g,j+1)}<td>${gLink(r,g)}<small>${r.squads.get(g).map(i=>esc(R.B.name[i])).join(' · ')}</small></td><td class="n">${fmtPts(C.gp.get(g))}</td></tr>`).join('')}</tbody></table></div></div>`}
  const head=fin?`<div class="podium3">${[1,0,2].map(j=>`<div class="pd p${j+1}"><span class="md">${['Champion','Second','Third'][j]}</span>${gLink(r,sc.royale[j])}</div>`).join('')}</div>${alb?'':`<p class="note center">Top song: ${song(sc.topSong,D)}</p>`}`:'';
  return head+artistTabs(sel,stage,['Qualification','Squads','Rounds','Standings'])+`<div class="stagebody">${body}</div>`;
}
function royalePage(r,D){const R=results();if(!r)return`<div class="card quiet"><p class="note">The artist competitions start in ${R.AC[0]?esc(R.AC[0].label):'the second season of your history'}.</p></div>`;return squadPage(r,D)}
function albumRoyalePage(r,D){const R=results();
  if(!R.ALB.size)return albumsMissing();
  if(!r)return`<div class="card quiet"><p class="note">The Album Royale starts once 16 albums with 3 or more played songs have had a full season${R.ALR[0]?`: the first is ${esc(R.ALR[0].label)}`:''}.</p></div>`;return squadPage(r,D)}
function albumsMissing(){return`<div class="card quiet"><p class="note">Album names come from your Spotify files, and the copy saved here is from before albums were tracked. Import your Spotify zip again to fill this in; nothing else changes.</p><button type="button" class="btn brass small" data-go="import" style="margin-top:10px">Import again</button></div>`}
function repertoirePage(r,D){
  const R=results();if(!r)return`<div class="card quiet"><p class="note">The artist competitions start in ${R.AC[0]?esc(R.AC[0].label):'the second season of your history'}.</p></div>`;
  const rounds=artistRounds(r,D),fin=r.b<=D,stage=rounds.length?2:0,sel=LG.ats!=null&&LG.ats<=stage?LG.ats:(fin?2:rounds.length?1:0);
  const sc=fin?r:Object.assign({},r,R.fn.scoreArtists(r,D));
  let body='';
  if(sel===0)body=qualTiles(r);
  else if(sel===1){const ri=LG.atr!=null&&LG.atr<rounds.length?LG.atr:rounds.length-1,rd=rounds[ri];
    body=`<div class="seg sub">${rounds.map((x,j)=>`<button type="button" data-atr="${j}" aria-selected="${j===ri}">Round ${j+1}${x.live?' · live':''}</button>`).join('')}</div><p class="note">${dShort(rd.w[0])}–${dShort(rd.w[1]-1)} · this round only: artists placed by how many different songs reached 3+ plays${rd.live?' so far':''}. Ties go to 4+, then 5+, then total plays.</p>
      <table class="tbl compact"><thead><tr><th></th><th>Artist</th><th class="n">3+</th><th class="n">4+</th><th class="n">5+</th><th class="n">Plays</th><th class="n">Pts</th></tr></thead><tbody>${rd.arts.map((a,j)=>`<tr><td class="rk">${j+1}</td><td>${aLink(a.k)}</td><td class="n"><b>${a.v[0]}</b></td><td class="n">${a.v[1]}</td><td class="n">${a.v[2]}</td><td class="n">${a.v[3]}</td><td class="n">${fmtPts(a.pts)}</td></tr>`).join('')}</tbody></table>`}
  else{const ids=r.field.map(q=>q.k),cum=[],pts=new Map(ids.map(k=>[k,0])),tot=new Map(ids.map(k=>[k,[0,0,0,0]]));
    rounds.forEach((rd,k)=>{rd.arts.forEach(a=>{pts.set(a.k,pts.get(a.k)+a.pts);const t=tot.get(a.k);for(let j=0;j<4;j++)t[j]+=a.v[j]});
      const ord=k===rounds.length-1?sc.repertoire.slice():ids.slice().sort((a,b)=>(pts.get(b)-pts.get(a))||(()=>{const A=tot.get(a),B=tot.get(b);for(let j=0;j<4;j++)if(A[j]!==B[j])return B[j]-A[j];return 0})());
      cum.push({ord,pts:new Map(pts),tot:new Map([...tot].map(([k,v])=>[k,v.slice()]))})});
    const k=LG.atk!=null&&LG.atk<cum.length?LG.atk:cum.length-1,C=cum[k],pm=k>0?posMap(cum[k-1].ord):null,last=fin&&k===3;
    body=afterTabs(rounds,k)+`<p class="note">Running totals after round ${k+1}${rounds[k].live?' (so far)':''}: points, and songs at 3+, 4+ and 5+ plays added up over the rounds. Arrows show places gained or lost since the round before.</p>
      <div class="card"><table class="tbl compact"><thead><tr><th></th><th></th><th>Artist</th><th class="n">3+</th><th class="n">4+</th><th class="n">5+</th><th class="n">Pts</th></tr></thead><tbody>${C.ord.map((a,j)=>{const t=C.tot.get(a);return`<tr class="${j===0&&last?'champ':''}"><td class="rk">${j+1}</td>${mvCell(pm,a,j+1)}<td>${aLink(a)}</td><td class="n"><b>${t[0]}</b></td><td class="n">${t[1]}</td><td class="n">${t[2]}</td><td class="n">${fmtPts(C.pts.get(a))}</td></tr>`}).join('')}</tbody></table></div>`}
  const head=fin?`<div class="podium3">${[1,0,2].map(j=>`<div class="pd p${j+1}"><span class="md">${['Champion','Second','Third'][j]}</span>${aLink(sc.repertoire[j])}</div>`).join('')}</div>`:'';
  return head+artistTabs(sel,stage,['Qualification','Rounds','Standings'])+`<div class="stagebody">${body}</div>`;
}
function qualTiles(r){const alb=r.group==='album';return`<p class="note">The 16 ${alb?'albums':'artists'} with the biggest single month last season, one spot each${alb?' (albums need 3 songs played last season)':''}.</p><div class="qgrid">${r.field.map((q,j)=>{const a=alb?results().ALB.get(q.k):null;return`<a class="qtile art" href="#artist/${encodeURIComponent(alb?a.artist.toLowerCase():q.k)}"><span class="rk">${j+1}</span><b>${esc(alb?a.name:artistName(q.k))}</b><small>${alb?esc(a.artist)+' · ':''}${esc(E_().monthLabel(q.month))} · ${fmtN(q.ms/60000)} min</small></a>`}).join('')}</div>`}
// ---------- Album of the Month ----------
function aotmPage(r,D){
  const R=results();if(!R.ALB.size)return albumsMissing();if(!r)return`<div class="card quiet"><p class="note">No months yet.</p></div>`;
  const live=r.b>D,t=live?R.fn.albumMonth(r.a,D).slice(0,10):r.table;
  if(!t.length)return`<div class="card quiet"><p class="note">No album with 7 or more songs played was played ${live?'yet this month':'this month'}.</p></div>`;
  const w=t[0],a=R.ALB.get(w.k);
  const tbl=`<table class="tbl compact"><thead><tr><th></th><th>Album</th><th class="n">Per song</th><th class="n">Plays</th><th class="n">Songs</th></tr></thead><tbody>${t.map((x,j)=>`<tr class="${j===0&&!live?'champ':''}"><td class="rk">${j+1}</td><td>${albLink(x.k)}</td><td class="n"><b>${x.score.toFixed(1)}</b></td><td class="n">${fmtN(x.streams)}</td><td class="n">${x.n}</td></tr>`).join('')}</tbody></table>`;
  return(live?`<p class="note leadnote">Leading so far · ${daysLeft(D,r.b)}. Decided when the month ends.</p>`:`<div class="aotmw card">${trophySVG('album',{size:72})}<div><p class="kicker">Album of the Month · ${esc(r.label)}</p><h2>${esc(w.name)}</h2><p>${a?`<a class="al" href="#artist/${encodeURIComponent(a.artist.toLowerCase())}">${esc(a.artist)}</a>`:''}</p><p class="note">${w.score.toFixed(1)} plays per song: ${fmtN(w.streams)} plays across the ${w.n} songs you've played from it.</p></div></div>`)
    +`<div class="card"><h3 class="lname">${live?'Leading so far':'Top 10'}<small>plays this month ÷ songs ever played from the album</small></h3>${tbl}</div>`;
}
function aotyPage(Y,D){
  const R=results(),a=E_().dmk(Y-1,12,1),endY=E_().dmk(Y,12,1),e=Math.min(D,endY),fin=endY<=D;
  const t=[...R.ART].map(([k,ar])=>[k,ar.songs.reduce((s,i)=>s+(genreOfEnt(i,D)?R.fn.strm(i,a,e):0),0)]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]).slice(0,20);
  const col=(f,to)=>`<table class="tbl compact"><tbody>${t.slice(f,to).map(([k,v],j)=>`<tr class="${f+j===0&&fin?'champ':''}"><td class="rk">${f+j+1}</td><td>${aLink(k)}</td><td class="n">${fmtN(v)} plays</td></tr>`).join('')}</tbody></table>`;
  return(fin?'':`<p class="note leadnote">Leading so far · the award is decided on November 30.</p>`)+`<div class="cols2">${col(0,10)}${col(10,20)}</div>`;
}

// ---------- rankings: a monthly top 25 ----------
SCREENS.rankings=m=>{
  const R=results(),VD=viewDay(),polls=R.POLLS.filter(p=>p.d<=VD),[d]=parts(),P=d?R.POLLS.find(p=>p.d===+d):polls[polls.length-1],i=P?polls.indexOf(P):-1,h=x=>`#rankings/${x.d}`;
  explore(m,{kind:'rankings',kicker:'',title:P&&P.final?`Final Rankings ${P.year}`:'Rankings',info:'rankings',icon:'<span class="bignum">#1</span>',sub:P?`${esc(P.label)} · published ${esc(P.published)}`:'',right:P?arrows(i>0?h(polls[i-1]):null,P.label,i>=0&&i<polls.length-1?(i+1===polls.length-1?'#rankings':h(polls[i+1])):null):'',at:d&&P?P.d:null,label:P?`Rankings, ${P.label}`:'',back:'#rankings',
    body:D=>{if(!P)return`<div class="card quiet"><p class="note">The first Rankings come out at the end of the first month.</p></div>`;
      const k=R.POLLS.indexOf(P),prev=k>0?R.POLLS[k-1]:null;
      const col=(f,t)=>`<table class="tbl compact"><tbody>${P.top.slice(f,t).map((x,j)=>`<tr style="--i:${j}" class="${f+j===0?'champ':''}"><td class="rk">${f+j+1}</td><td>${line(x,P.d)}</td><td class="n">${move(prev,x,f+j+1)}</td><td class="n sc">${P.score.get(x).toFixed(1)}</td></tr>`).join('')}</tbody></table>`;
      return`<p class="note">The month's hottest songs: 90% recent minutes, 10% recent days played, with older listening fading by half each month. A ranked song carries its rank until the next list.</p><div class="cols2">${col(0,13)}${col(13,25)}</div>`}});
};

// ---------- overview ----------
function overviewPage(D){
  const R=results(),reign=R.GEN.map(g=>{const s=R.SEAS[g].filter(s=>s.complete&&s.b<=D).pop();return[g,s]});
  const lastSC=R.SC.filter(r=>r.complete&&r.b<=D).pop(),lastM=R.MAS.filter(r=>r.complete&&r.end<=D).pop(),lastSt=R.STED.filter(r=>r.complete&&r.b<=D).pop();
  const card=(href,svg,kick,x)=>`<a class="card trc" href="${href}">${svg}<span><p class="kicker">${esc(kick)}</p><b>${esc(R.B.name[x])}</b><small>${esc(R.B.artist[x])}</small></span></a>`;
  return`<div class="ov2">
  <div class="ov-l"><div class="card"><p class="kicker">What's on</p>${timelineBody(D,yearOf(D)[2],true)}</div>
    <div class="ov-tr">${lastM?card(`#masters/${lastM.year}`,trophySVG('masters',{size:56}),lastM.name,lastM.top[0]):''}${lastSC?card(`#seasonal/${lastSC.a}`,trophySVG('seasonal',{season:lastSC.name.split(' ')[0],size:56}),lastSC.name+' Laureate',lastSC.top[0]):''}${lastSt?card(`#awards/stedefast/${lastSt.year}`,trophySVG('stedefast',{size:56}),lastSt.name,lastSt.table[0][0]):''}</div></div>
  <div class="ov-r card"><p class="kicker">Reigning Premier champions</p><div class="clist">${reign.map(([g,s])=>{const none=s&&s.empty&&s.empty[0][0],x=s&&!none?s.res[0][0][0]:null;
    return`<a class="crow" href="#league/${encodeURIComponent(g)}" style="--gc:${GCOL[g]}"><span class="cg">${gicon(g,18)}</span><span class="cn"><small>${esc(gname(g))}${s?' · '+esc(s.label):''}</small>${x!=null?`<b>${esc(R.B.name[x])}</b><small>${esc(R.B.artist[x])}</small>`:`<b class="muted">${!s?(R.LAUNCH[g]&&R.LAUNCH[g]<D?'First season under way':'Not started yet'):'No champion'}</b>`}</span><span class="go">›</span></a>`}).join('')}</div></div></div>`;
}

// ---------- in-page controls ----------
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-tier]');if(t){LG.tier=+t.dataset.tier;render();return}
  const s=e.target.closest('[data-scs]');if(s&&!s.disabled){LG.scStage=+s.dataset.scs;render();return}
  const a=e.target.closest('[data-ats]');if(a&&!a.disabled){LG.ats=+a.dataset.ats;render();return}
  const r=e.target.closest('[data-atr]');if(r){LG.atr=+r.dataset.atr;render();return}
  const k=e.target.closest('[data-atk]');if(k){LG.atk=+k.dataset.atk;render();return}
  const l=e.target.closest('[data-lcs]');if(l){LG.lcs=+l.dataset.lcs;render();return}
  const ms=e.target.closest('[data-mst]');if(ms&&!ms.disabled){LG.mst=+ms.dataset.mst;render();return}
});
window.addEventListener('hashchange',()=>{LG.scStage=null;LG.tier=null;LG.ats=null;LG.atr=null;LG.atk=null;LG.lcs=null;LG.mst=null});

// ---------- where-am-I timeline ----------
function yearOf(D){const[y,m]=E_().ymd(D-1);const Y=m===12?y+1:y;return[E_().dmk(Y-1,12,1),E_().dmk(Y,12,1),Y]}
function strip(Y,VD,slim){
  const ys=E_().dmk(Y-1,12,1),ye=E_().dmk(Y,12,1),inY=VD>ys&&VD<=ye,[,lm]=E_().ymd(VD-1),mi=inY?(lm===12?0:lm):-1,si=mi<0?-1:Math.floor(mi/3);
  const mark=inY?(100*(VD-ys)/(ye-ys)).toFixed(2):null;
  return`<div class="strip${slim?' slim':''}"><div class="sseas">${['Winter','Spring','Summer','Autumn'].map((s,k)=>`<span class="${k===si?'on':''}">${slim?s[0]+s.slice(1,3):s}</span>`).join('')}</div>
    <div class="smon">${['D','J','F','M','A','M','J','J','A','S','O','N'].map((m,k)=>`<span class="${k===mi?'m':Math.floor(k/3)===si?'s':''}">${m}</span>`).join('')}</div>${mark!=null?`<i class="smark" style="left:${mark}%"></i>`:''}</div>`;
}
function timelineBody(VD,Y,inline){
  const R=results(),ys=E_().dmk(Y-1,12,1),ye=E_().dmk(Y,12,1),pct=d=>Math.max(0,Math.min(100,100*(d-ys)/(ye-ys)));
  const g=LG.g&&R.GEN.includes(LG.g)?LG.g:firstGenre();
  const seg=(a,b,href,title,o={})=>{const st=b<=VD?'done':a<VD?'cur':'fut',f=st==='cur'?100*(VD-a)/(b-a):st==='done'?100:0;
    const inner=`${o.dn?`<i class="sdn" style="width:${o.dn}%"></i>`:''}<i class="sf" style="width:${f}%"></i>${(o.ticks||[]).map(t=>`<i class="stk" style="left:${100*(t-a)/(b-a)}%"></i>`).join('')}`;
    const style=`left:${pct(a)}%;width:${pct(b)-pct(a)}%`;
    return st==='fut'?`<span class="sg fut" style="${style}" title="${esc(title)}">${inner}</span>`:`<a class="sg ${st}" style="${style}" href="${href}" title="${esc(title)}">${inner}</a>`};
  const rows=[];
  const gs=R.SEAS[g].filter(s=>s.a>=ys&&s.a<ye);
  if(gs.length){rows.push(['Leagues',g,gs.map(s=>seg(s.a,s.b,s.b<=VD?`#league/${encodeURIComponent(g)}/${s.a}`:`#league/${encodeURIComponent(g)}`,`${g}, ${s.label}`,{ticks:R.fn.cuts(s.a,s.b,4).slice(1,4)})).join('')]);
    rows.push(['League Cup',g,gs.filter(s=>s.lc).map(s=>seg(s.a,s.b,s.b<=VD?`#cup/${encodeURIComponent(g)}/${s.a}`:`#cup/${encodeURIComponent(g)}`,`${R.cupName(g)}, ${s.label}`)).join('')])}
  const sc=R.SC.filter(r=>r.a>=ys&&r.a<ye);if(sc.length)rows.push(['Seasonal Cup','',sc.map(r=>seg(r.a,r.b,r.b<=VD?`#seasonal/${r.a}`:'#seasonal',r.name,{ticks:r.windows?[r.windows.w1[1],r.windows.w2[1]]:[]})).join('')]);
  const ma=R.MAS.find(r=>r.year===Y&&r.stage!=='Qualifying');if(ma){const lp=E_().dmk(Y,2,1);rows.push(['The Masters',String(Y),seg(ma.start,ma.end,ma.end<=VD?`#masters/${Y}`:'#masters',ma.name,{dn:VD>lp?100*(lp-ma.start)/(ma.end-ma.start):0,ticks:[lp]})])}
  if(R.STED.some(r=>r.year===Y)||ys<VD)rows.push(['The Stedefast','',seg(ys,ye,ye<=VD?`#awards/stedefast/${Y}`:'#awards/stedefast',`The Stedefast ${Y}`)]);
  rows.push(['Song of the Month','',R.SOTM.filter(r=>r.a>=ys&&r.a<ye).map(r=>seg(r.a,r.b,r.b<=VD?`#awards/sotm/${r.a}`:'#awards/sotm',r.label)).join('')]);
  const ac=R.AC.filter(r=>r.a>=ys&&r.a<ye&&r.squads);if(ac.length)rows.push(['Artist comps','',ac.map(r=>seg(r.a,r.b,r.b<=VD?`#awards/royale/${r.a}`:'#awards/royale',r.label,{ticks:R.fn.cuts(r.a,r.b,4).slice(1,4)})).join('')]);
  const pl=R.POLLS.filter(p=>p.d>ys&&p.d<=ye);if(pl.length)rows.push(['Rankings','',pl.map(p=>p.d<=VD?`<a class="pdot" style="left:${pct(p.d)}%" href="#rankings/${p.d}" title="Rankings, ${esc(p.label)}"></a>`:`<span class="pdot fut" style="left:${pct(p.d)}%"></span>`).join('')]);
  const mark=VD>ys&&VD<=ye?pct(VD):null;
  return`<div class="tlb">${inline?'':`<div class="tlyr">${Y>E_().yearOfDay(R.firstDay)?`<button type="button" class="arr" data-tly="-1" aria-label="Previous year">‹</button>`:'<span class="arr off">‹</span>'}<b>${Y}</b><span class="note">Dec ${Y-1} – Nov ${Y}</span>${Y<yearOf(VD)[2]?`<button type="button" class="arr" data-tly="1" aria-label="Next year">›</button>`:'<span class="arr off">›</span>'}
    <label class="tlg">Genre <select id="tlGenre">${R.GEN.map(x=>`<option value="${esc(x)}" ${x===g?'selected':''}>${esc(gname(x))}</option>`).join('')}</select></label></div>`}
    <div class="tlgrid2"><span></span>${strip(Y,VD,false)}
    ${rows.map(([l,sub,html],j)=>`<span class="tll" style="--i:${j}">${esc(l)}${sub?`<small>${esc(sub)}</small>`:''}</span><div class="tlt" style="--i:${j}">${html}</div>`).join('')}
    ${mark!=null?`<i class="tlline" style="--x:${mark.toFixed(2)}"></i>`:''}</div>
    <p class="note tlhint">Tap a finished segment to see its final standings.</p></div>`;
}
function drawTimeline(){
  const el=$('#tl');if(!el)return;
  const show=RESULT_PAGES.has(page())&&!(page()==='league'&&!param())&&LG.R&&ST.meta&&!backlog().length&&(!unseen()||ST.replay)&&!(page()==='replay'&&ST.replay&&(ST.replay.mode==='present'||ST.replay.idx>=ST.replay.months.length));
  el.hidden=!show;document.body.classList.toggle('hastl',!!show);if(!show){closeSheet(true);return}
  if(page()!=='league'&&page()!=='cup'&&!RESULT_PAGES.has(page()))return;
  const VD=viewDay(),PD=LG.PD||VD;
  el.innerHTML=`<button type="button" class="tlslim" data-tlopen aria-expanded="false"><span class="tld">${PD<VD?'Archive · ':''}<b>${dShort(PD-1)}, ${E_().ymd(PD-1)[0]}</b></span>${strip(yearOf(PD)[2],PD,true)}<span class="tlc">What's on ▴</span></button>`;
}
function openSheet(){
  const VD=viewDay();LG.tlY=LG.tlY||yearOf(LG.PD||VD)[2];
  let back=$('#tlBack'),sh=$('#tlSheet');
  if(!back){back=document.createElement('div');back.id='tlBack';back.className='tlback';document.body.appendChild(back);sh=document.createElement('div');sh.id='tlSheet';sh.className='tlsheet';sh.setAttribute('role','dialog');sh.setAttribute('aria-label',"What's on");document.body.appendChild(sh)}
  sh.innerHTML=`<div class="grab"></div><div class="tlsh"><b>What's on</b><span class="note">${dLong(VD-1)}</span><button type="button" class="btn ghost small" data-tlclose>Close</button></div>${timelineBody(VD,LG.tlY,false)}`;
  requestAnimationFrame(()=>{back.classList.add('on');sh.classList.add('on')});document.body.classList.add('sheet');
}
function closeSheet(now){const back=$('#tlBack'),sh=$('#tlSheet');if(!sh)return;back.classList.remove('on');sh.classList.remove('on');document.body.classList.remove('sheet');LG.tlY=null}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-tlopen]')){openSheet();return}
  if(e.target.closest('[data-tlclose]')||e.target.id==='tlBack'){closeSheet();return}
  const y=e.target.closest('[data-tly]');if(y){LG.tlY+=+y.dataset.tly;const sh=$('#tlSheet');const body=sh.querySelector('.tlb');body.classList.add('swap');setTimeout(()=>{openSheet()},120);return}
  if(e.target.closest('.tlsheet a')){closeSheet()}
});
document.addEventListener('change',e=>{if(e.target.id==='tlGenre'){LG.g=e.target.value;openSheet()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
// swipe the sheet down to close
(()=>{let y0=null;document.addEventListener('touchstart',e=>{if(e.target.closest('.tlsheet .grab,.tlsheet .tlsh'))y0=e.touches[0].clientY},{passive:true});
  document.addEventListener('touchend',e=>{if(y0!=null&&e.changedTouches[0].clientY-y0>60)closeSheet();y0=null},{passive:true})})();

// ---------- in-page controls ----------
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-tier]');if(t){LG.tier=+t.dataset.tier;render();return}
  const er=e.target.closest('[data-er]');if(er){LG.er=+er.dataset.er;render();return}
  const s=e.target.closest('[data-scs]');if(s&&!s.disabled){LG.scStage=+s.dataset.scs;render();return}
});
window.addEventListener('hashchange',()=>{LG.scStage=null;LG.tier=null;LG.er=null});
