/* Song League views: page frames, the league, cup, award and rankings pages, and the where-am-I timeline.
   Loaded after league.js and before pages.js. */

// ---------- page frame ----------
// cfg: {kind, kicker, title, color, icon, sub, right, at (end day of an archived item), label (archive label), back (href of the live page), body(PD,R)}
function explore(m,cfg){
  if(!ST.meta){go('home');return}
  if(backlog().length){m.innerHTML=`<div class="card"><h2>Sort first</h2><p class="note" style="margin:6px 0 12px">The league opens once every eligible song has a genre.</p><button type="button" class="btn brass" data-go="sort">Go to sorting</button></div>`;return}
  if(unseen()&&!ST.replay){m.innerHTML=`<div><p class="kicker">New results</p><h1>How do you want to see them?</h1></div>${waysIn()}`;return}
  const R=results(),VD=viewDay(),PD=cfg.at!=null?Math.min(VD,cfg.at):VD,rp=ST.replay,inReplay=rp&&rp.mode!=='present'&&rp.idx<rp.months.length;
  const archive=cfg.at!=null&&cfg.at<VD;
  LG.PD=PD;document.body.classList.toggle('past',PD<R.C);
  const ribbon=archive?`<div class="ribbon"><span><b>Archive</b> · ${esc(cfg.label||'')}${PD<R.C?`, final as of ${dLong(PD-1)}`:''}</span>${cfg.back?`<a class="btn ghost small" href="${cfg.back}">Back to ${inReplay?E_().monthLabel(rp.months[rp.idx]):'the present'}</a>`:''}</div>`
    :inReplay?`<div class="ribbon"><span><b>Replay</b> · the league as it stood at the end of ${E_().monthLabel(rp.months[rp.idx])}</span><a class="btn ghost small" href="#replay">Back to the month</a></div>`:'';
  m.innerHTML=`${ribbon}<header class="hero hero-${cfg.kind||'plain'}" style="--hc:${cfg.color||'var(--brass)'}">${cfg.icon?`<div class="hero-ic">${cfg.icon}</div>`:''}<div class="hero-t"><p class="kicker">${cfg.kicker?esc(cfg.kicker)+' · ':''}${archive?'Archive':'As of '+dLong(PD-1)}</p><h1>${cfg.title}</h1>${cfg.sub?`<p class="hero-sub">${cfg.sub}</p>`:''}</div>${cfg.right?`<div class="hero-r">${cfg.right}</div>`:''}</header>
  <div class="lgbody">${cfg.body(PD,R)}</div>`;
}
const firstGenre=()=>{const R=results();return R.GEN.slice().sort((a,b)=>(R.LAUNCH[a]||1e9)-(R.LAUNCH[b]||1e9))[0]};
const parts=()=>param().split('/');
const gicon=(g,s)=>`<svg viewBox="0 0 24 24" width="${s||28}" height="${s||28}" aria-hidden="true"><path d="${(typeof GICON!=='undefined'&&GICON[g])||''}" fill="currentColor"/></svg>`;
function arrows(prev,label,next){return`<div class="arrows">${prev?`<a class="arr" href="${prev}" aria-label="Earlier">‹</a>`:'<span class="arr off">‹</span>'}<span class="arrl">${esc(label)}</span>${next?`<a class="arr" href="${next}" aria-label="Later">›</a>`:'<span class="arr off">›</span>'}</div>`}
function genreRail(cur,to,suffix){const R=results();return`<nav class="rail" aria-label="Genres">${R.GEN.map(x=>`<a href="#${to}/${encodeURIComponent(x)}${suffix||''}" aria-current="${x===cur?'page':'false'}" style="--gc:${GCOL[x]}"><span class="gd"></span><span class="rn">${esc(x)}</span><span class="rl">${esc(R.LETTER[x])}</span></a>`).join('')}</nav>`}
function line(x,D,o){return song(x,D,Object.assign({line:true},o||{}))}

// ---------- league (genre) page ----------
SCREENS.league=m=>{
  const R=results(),[g,a]=parts();
  if(!g||!R.GEN.includes(g)){explore(m,{kind:'overview',title:'The League',body:D=>overviewPage(D)});return}
  LG.g=g;const VD=viewDay(),s=a?R.SEAS[g].find(s=>s.a===+a):R.SEAS[g].filter(s=>s.a<VD).pop();
  const ss=R.SEAS[g].filter(x=>x.a<VD),i=s?ss.indexOf(s):-1,h=x=>`#league/${encodeURIComponent(g)}/${x.a}`;
  const right=s?arrows(i>0?h(ss[i-1]):null,s.label,i>=0&&i<ss.length-1?(i+1===ss.length-1?`#league/${encodeURIComponent(g)}`:h(ss[i+1])):null):'';
  explore(m,{kind:'genre',kicker:'Leagues',title:esc(g),color:GCOL[g],icon:gicon(g,34),sub:s?esc(s.label):'',right,at:a&&s?s.b:null,label:s?`${g}, ${s.label}`:'',back:`#league/${encodeURIComponent(g)}`,body:D=>genrePage(g,s,D)});
};
function leagueTable(s,ti,li,D,cls){
  const R=results(),g=s.g,cfg=E_().PRC[g],t=tableAt(s,ti,li,D),final=t.final,N=t.rows.length;
  const up=final?new Set([].concat(...s.moves.up)):null,down=final?new Set([].concat(...s.moves.down)):null;
  const a=ti>0?cfg[ti-1].a:0,cc=ti>0?cfg[ti-1].c:0,r=cfg[ti].r;
  return`<div class="ltable ${cls||''}"><h3 class="lname">${esc(tierLabel(g,ti,li))}<small>${esc(R.LEAGUE_NAMES[g][ti][li])}</small></h3><table class="tbl compact"><thead><tr><th></th><th>Song</th><th class="n">Pts</th><th class="n">Min</th></tr></thead><tbody>${t.rows.map((row,p)=>{
    let c='';if(final){if(up.has(row.i))c='up';else if(down.has(row.i))c='dn'}else{if(p<a)c='up';else if(p<a+cc)c='po';else if(p>=N-r)c='dn'}
    if(ti===0&&p===0&&final)c='champ';
    return`<tr class="${c}" style="--i:${p}"><td class="rk">${p+1}</td><td>${line(row.i,D)}</td><td class="n">${fmtPts(row.pts)}</td><td class="n">${mm(row.min)}</td></tr>`}).join('')}</tbody></table></div>`;
}
function genrePage(g,s,D){
  const R=results(),k=R.GEN.indexOf(g),rail=genreRail(g,'league');
  if(!s){const L=R.LAUNCH[g];return rail+`<div class="card quiet"><p class="note">${L?`The ${esc(g)} leagues start in ${E_().monthLabel(L)}, once there are enough songs to fill them.`:`The ${esc(g)} leagues haven't started yet: there aren't enough ${esc(g)} songs to fill them.`}</p></div>`}
  const cfg=E_().PRC[g],c=R.fn.cuts(s.a,s.b,4),final=s.complete&&s.b<=D,done=final?4:c.slice(1).filter(x=>x<=D).length;
  const prog=`<div class="rounds">${[0,1,2,3].map(r=>`<span class="${r<done?'on':r===done&&!final?'cur':''}">R${r+1}</span>`).join('')}</div><p class="note">${final?`Final tables · ended ${dLong(s.b-1)}`:`${done} of 4 rounds played · ends ${dLong(s.b-1)}`}</p>
    <p class="legend"><span class="lk up"></span>Up <span class="lk po"></span>Play-in <span class="lk dn"></span>Down</p>`;
  const inL=new Set([].concat(...s.tiers.map(t=>[].concat(...t)))),upN=cfg[cfg.length-1].a,end=Math.min(s.b,D),pool=[];
  for(const x of R.fn.sorted){if(inL.has(x)||R.fn.first[x]>=end||R.fn.genreAt(x,end-1)!==k)continue;const v=R.fn.mins(x,s.a,end);if(v>0)pool.push([x,v])}
  pool.sort((a,b)=>b[1]-a[1]);
  const lower=s.tiers.slice(2),tierIdx=Math.min(LG.tier||2,s.tiers.length-1);
  const lowerHtml=lower.length?`<section class="lower"><div class="seg" role="tablist">${lower.map((t,j)=>`<button type="button" role="tab" data-tier="${j+2}" aria-selected="${j+2===tierIdx}">${esc(TIERW[j+2])}${t.length>1?` · ${t.length} leagues`:''}</button>`).join('')}</div>
    <div class="swipe">${s.tiers[tierIdx].map((_,li)=>leagueTable(s,tierIdx,li,D,'snap')).join('')}</div></section>`:'';
  return rail+`<div class="gl">
    <div class="gl-main">${leagueTable(s,0,0,D,'prem')}${leagueTable(s,1,0,D)}</div>
    <aside class="gl-side"><div class="card">${prog}</div>${lcStatus(s,D)}
      <div class="card"><p class="kicker">The Pool · top ${upN} go up</p><div class="list compact tight">${pool.slice(0,upN).map(([x,v],j)=>`<div class="item"><span class="rk">${j+1}</span>${line(x,D)}<span class="num">${mm(v)}</span></div>`).join('')||'<p class="note">No Pool minutes yet.</p>'}</div></div></aside>
  </div>${lowerHtml}`;
}
function lcStatus(s,D){const R=results(),lc=s.lc;if(!lc)return'';const rounds=lc.rounds.filter(r=>r.w[0]<D),won=lc.top&&s.b<=D;
  return`<a class="card linkcard" href="#cup/${encodeURIComponent(s.g)}${s.b<=viewDay()&&s!==R.SEAS[s.g].filter(x=>x.a<viewDay()).pop()?'/'+s.a:''}"><span>${trophySVG('leaguecup',{color:GCOL[s.g],size:44})}</span><span><p class="kicker">${esc(R.cupName(s.g))}</p><b>${won?'Won by '+esc(R.B.name[lc.top[0]]):rounds.length?esc(rounds[rounds.length-1].label)+(rounds[rounds.length-1].w[1]>D?' in progress':''):'Not started'}</b></span><span class="go">›</span></a>`}

// ---------- brackets ----------
const KO_LABELS=new Set(['Round of 32','Round of 16','Quarterfinals','Semifinals','Final','Knockout round 1','Round 1']);
function bracket(rounds,D,o={}){
  // rounds: knockout rounds in order; future rounds shown as empty slots
  const cols=rounds.map(r=>{const live=r.w[1]>D,started=r.w[0]<D,end=Math.min(r.w[1],D);
    const ms=r.m.filter(m=>!m.third),third=r.m.find(m=>m.third);
    const box=(mt)=>{const dec=!live&&started&&mt.win!=null,v=i=>started?(o.cat?catLine(i,r.w[0],end):mm(results().fn.mins(i,r.w[0],end))):'';
      return`<div class="bm">${[mt.x,mt.y].map(i=>i==null?'<div class="bs l"><span class="note">Bye</span></div>':`<div class="bs ${dec?(mt.win===i?'w':'l'):''}">${started?line(i,D,{noArt:true}):`<span class="tbd">${esc(results().B.name[i])}</span>`}<span class="num">${v(i)}</span></div>`).join('')}</div>`};
    return`<div class="bcol"><p class="bh">${esc(r.label)}<small>${dShort(r.w[0])}–${dShort(r.w[1]-1)}${live&&started?' · live':''}</small></p><div class="bms">${ms.map(box).join('')}</div>${third?`<p class="bh sm">Third place</p><div class="bms third">${box(third)}</div>`:''}</div>`});
  let n=rounds.length?rounds[rounds.length-1].m.filter(m=>!m.third).length:0;const extra=[],names={8:'Quarterfinals',4:'Semifinals',2:'Final',1:'Champion'};
  while(n>1&&o.future){n=n/2;extra.push(`<div class="bcol fut"><p class="bh">${names[n*2]||'Next round'}</p><div class="bms">${Array.from({length:n}).map(()=>`<div class="bm"><div class="bs"><span class="tbd">To be decided</span></div><div class="bs"><span class="tbd">To be decided</span></div></div>`).join('')}</div></div>`)}
  return`<div class="bracket">${cols.join('')}${extra.join('')}</div>`;
}
function catLine(i,a,b){const f=results().fn;return`${mm(f.mins(i,a,b))}·${f.days(i,a,b)}d·${mm(f.peak(i,a,b))}`}
function earlyRounds(rounds,D){
  const R=results(),sel=LG.er!=null&&LG.er<rounds.length?LG.er:rounds.length-1,r=rounds[sel],live=r.w[1]>D,end=Math.min(r.w[1],D);
  const tabs=`<div class="seg" role="tablist">${rounds.map((x,j)=>`<button type="button" role="tab" data-er="${j}" aria-selected="${j===sel}">${esc(x.label)}${x.w[1]>D?' · live':''}</button>`).join('')}</div>`;
  let body;
  if(r.kind==='heats')body=`<div class="heats wide">${r.h.map((h,j)=>{const order=live||!r.ranked?h.slice().sort((a,b)=>R.fn.mins(b,r.w[0],end)-R.fn.mins(a,r.w[0],end)):r.ranked[j];return`<div class="heat"><p class="kicker">Heat ${j+1}</p>${order.map((x,p)=>`<div class="hrow ${p<2?'thru':''}">${line(x,D,{noArt:true})}<span class="num">${mm(R.fn.mins(x,r.w[0],end))}</span></div>`).join('')}</div>`}).join('')}</div>`;
  else body=`<div class="mgrid">${r.m.map(mt=>{const dec=!live&&mt.win!=null;return`<div class="bm">${[mt.x,mt.y].map(i=>i==null?'':`<div class="bs ${dec?(mt.win===i?'w':'l'):''}">${line(i,D,{noArt:true})}<span class="num">${mm(R.fn.mins(i,r.w[0],end))}</span></div>`).join('')}</div>`}).join('')}</div>`;
  return`${tabs}<p class="note">${dShort(r.w[0])}–${dShort(r.w[1]-1)} · minutes in the round${live?' so far':''}</p><div class="stagebody">${body}</div>`;
}
// ---------- League Cup page ----------
SCREENS.cup=m=>{
  const R=results(),[gp,a]=parts(),g=R.GEN.includes(gp)?gp:firstGenre(),VD=viewDay();
  const s=a?R.SEAS[g].find(s=>s.a===+a):R.SEAS[g].filter(s=>s.a<VD).pop(),ss=R.SEAS[g].filter(x=>x.a<VD&&x.lc),i=s?ss.indexOf(s):-1,h=x=>`#cup/${encodeURIComponent(g)}/${x.a}`;
  explore(m,{kind:'cup',kicker:'Cups',title:esc(R.cupName(g)),color:GCOL[g],icon:trophySVG('leaguecup',{color:GCOL[g],size:64}),sub:s?esc(s.label):'',
    right:s?arrows(i>0?h(ss[i-1]):null,s.label,i>=0&&i<ss.length-1?(i+1===ss.length-1?`#cup/${encodeURIComponent(g)}`:h(ss[i+1])):null):'',at:a&&s?s.b:null,label:s?`${R.cupName(g)}, ${s.label}`:'',back:`#cup/${encodeURIComponent(g)}`,
    body:D=>{const rail=genreRail(g,'cup');if(!s||!s.lc)return rail+`<div class="card quiet"><p class="note">The ${esc(R.cupName(g))} starts with the first ${esc(g)} league season${R.LAUNCH[g]?`, in ${E_().monthLabel(R.LAUNCH[g])}`:''}.</p></div>`;
      const lc=s.lc,rs=lc.rounds.filter(r=>r.w[0]<D),won=lc.top&&s.b<=D,ko=lc.rounds.filter(r=>r.w[0]<=D&&r.kind!=='heats'&&/Round of|Quarter|Semi|Final/.test(r.label)),early=rs.filter(r=>!ko.includes(r));
      return rail+(won?podium(lc.top,D,['Winner','Runner-up','Third','Fourth']):'')+`<section class="sect"><h2 class="sech">Knockout bracket</h2>${ko.length?bracket(ko,D,{future:!won}):'<p class="note">The bracket is drawn once the early rounds finish.</p>'}</section>
        ${early.length?`<section class="sect"><h2 class="sech">Early rounds</h2>${earlyRounds(early,D)}</section>`:''}`}});
};
function podium(top,D,labels){return`<div class="podium3">${[1,0,2].map(j=>top[j]==null?'':`<div class="pd p${j+1}"><span class="md">${esc(labels[j])}</span>${song(top[j],D)}</div>`).join('')}</div>`}

// ---------- Seasonal Cups ----------
SCREENS.seasonal=m=>{
  const R=results(),VD=viewDay(),[a]=parts(),list=R.SC.filter(r=>r.a<VD),r=a?R.SC.find(x=>x.a===+a):list[list.length-1],i=r?list.indexOf(r):-1,h=x=>`#seasonal/${x.a}`;
  const season=r?r.name.split(' ')[0]:'Summer';
  explore(m,{kind:'seasonal',kicker:'Cups',title:r?esc(r.name):'The Seasonal Cups',color:SEASON_COLOR[season],icon:trophySVG('seasonal',{season,size:64}),sub:'All genres · five songs from each, plus at-large spots',
    right:r?arrows(i>0?h(list[i-1]):null,r.name.replace(' Seasonal Cup',''),i>=0&&i<list.length-1?(i+1===list.length-1?'#seasonal':h(list[i+1])):null):'',at:a&&r?r.b:null,label:r?r.name:'',back:'#seasonal',
    body:D=>{if(!r)return`<div class="card quiet"><p class="note">${R.crossStart?`The Seasonal Cups begin in ${E_().monthLabel(R.crossStart)}, once every genre's leagues are running.`:`The Seasonal Cups begin once every genre's leagues are running.`}</p></div>`;
      const w=r.windows,stage=!w||D<=w.w1[1]?0:D<=w.w2[1]?1:2,sel=LG.scStage!=null&&LG.scStage<=stage?LG.scStage:stage,won=r.complete&&r.b<=D;
      const tabs=`<div class="seg" role="tablist">${['Stage 1 · consistency','Stage 2 · groups','Knockouts'].map((t,j)=>`<button type="button" role="tab" data-scs="${j}" aria-selected="${j===sel}" ${j>stage?'disabled':''}>${t}</button>`).join('')}</div>`;
      let body='';
      if(sel===0){const a0=r.a,e=Math.min(D,w?w.w1[1]:D),ord=r.Q.slice().sort((x,y)=>(R.fn.days(y,a0,e)-R.fn.days(x,a0,e))||(R.fn.strm(y,a0,e)-R.fn.strm(x,a0,e))||(R.fn.mins(y,a0,e)-R.fn.mins(x,a0,e)));
        const col=(from,to)=>`<table class="tbl compact"><thead><tr><th></th><th>Song</th><th class="n">Days</th><th class="n">Plays</th></tr></thead><tbody>${ord.slice(from,to).map((x,j)=>`<tr class="${from+j<40?'':'out'}" style="--i:${j}"><td class="rk">${from+j+1}</td><td>${line(x,D)}</td><td class="n">${R.fn.days(x,a0,e)}</td><td class="n">${R.fn.strm(x,a0,e)}</td></tr>`).join('')}</tbody></table>`;
        body=`<p class="note">All 64 ranked by days played; the top 40 go through to the groups.</p><div class="cols2">${col(0,32)}${col(32,64)}</div>`}
      else if(sel===1){const[a0]=w.w2,e=Math.min(D,w.w2[1]);body=`<p class="note">Ranked by plays. Group winners go to the round of 16; 2nd and 3rd play knockout round 1.</p><div class="heats groups">${groupsLive(r,a0,e,D)}</div>`}
      else body=bracket(r.rounds.filter(x=>x.w[0]<=D),D,{future:!won});
      return(won?podium(r.top,D,['Laureate','Runner-up','Third','Fourth']):'')+tabs+`<div class="stagebody">${body}</div>`}});
};
function groupsLive(r,a,e,D){const R=results(),gk=x=>[R.fn.strm(x,a,e),R.fn.days(x,a,e),R.fn.mins(x,a,e)];
  const groups=Array.from({length:8},()=>[]);r.stage1.slice(0,40).forEach((x,k)=>{const row=Math.floor(k/8),c=k%8;groups[row%2===0?c:7-c].push(x)});
  return groups.map((gp,j)=>{const o=gp.slice().sort((x,y)=>{const X=gk(x),Y=gk(y);return(Y[0]-X[0])||(Y[1]-X[1])||(Y[2]-X[2])});
    return`<div class="heat"><p class="kicker">Group ${'ABCDEFGH'[j]}</p>${o.map((x,p)=>`<div class="hrow ${p<3?'':'out'}">${line(x,D,{noArt:true})}<span class="num">${R.fn.strm(x,a,e)}</span></div>`).join('')}</div>`}).join('')}

// ---------- The Masters ----------
SCREENS.masters=m=>{
  const R=results(),VD=viewDay(),[y]=parts(),list=R.MAS.filter(r=>r.start<VD&&r.stage!=='Qualifying'),r=y?R.MAS.find(x=>x.year===+y):list[list.length-1],i=r?list.indexOf(r):-1,h=x=>`#masters/${x.year}`;
  explore(m,{kind:'masters',kicker:'Cups',title:r?esc(r.name):'The Masters',icon:trophySVG('masters',{size:68}),sub:'The year\'s finest. 80 qualify, 48 play.',
    right:r?arrows(i>0?h(list[i-1]):null,String(r.year),i>=0&&i<list.length-1?(i+1===list.length-1?'#masters':h(list[i+1])):null):'',at:y&&r?r.end:null,label:r?r.name:'',back:'#masters',
    body:D=>{const out=[];
      if(!r)out.push(`<div class="card quiet"><p class="note">The Masters starts once four Seasonal Cups have run over a full year${R.MAS.length?`: the first is ${esc(R.MAS[0].name)}`:''}.</p></div>`);
      else{const won=r.complete&&r.end<=D;if(won)out.push(podium(r.top,D,['Champion','Runner-up','Third','Fourth']));
        if(!r.lp||D<=r.lp[1]){const[a]=r.lp||[r.start],e=Math.min(D,r.lp?r.lp[1]:D),scw=r.order.filter(i=>r.tier.get(i)===0),rest=r.order.filter(i=>r.tier.get(i)!==0).sort((x,z)=>R.fn.mins(z,a,e)-R.fn.mins(x,a,e)),cut=48-scw.length;
          const col=(f,t)=>`<table class="tbl compact"><tbody>${rest.slice(f,t).map((x,j)=>`<tr class="${f+j<cut?'':'out'}"><td class="rk">${f+j+1}</td><td>${line(x,D)}</td><td class="n">${mm(R.fn.mins(x,a,e))}</td></tr>`).join('')}</tbody></table>`;
          out.push(`<section class="sect"><h2 class="sech">League phase</h2><p class="note">The 4 Laureates skip it; the top ${cut} by minutes over December and January join them.</p><div class="cols2">${col(0,Math.ceil(rest.length/2))}${col(Math.ceil(rest.length/2),rest.length)}</div></section>`)}
        else out.push(`<section class="sect"><h2 class="sech">Knockouts</h2><p class="note">Each match is best of three: minutes, days played and biggest single day.</p>${bracket(r.rounds.filter(x=>x.w[0]<=D),D,{cat:true,future:!won})}</section>`);}
      const nx=R.MAS.find(x=>x!==r&&(x.start>=D||x.stage==='Qualifying'));
      if(nx){const q=nx.order.filter(i=>nx.when.get(i)<=D);if(q.length)out.push(`<details class="card quiet"><summary><b>Qualified for ${esc(nx.name)}</b> · ${q.length} of 80 so far</summary><div class="list compact cols">${q.map(i=>`<div class="item">${line(i,D)}<small class="route">${esc(nx.route.get(i))}</small></div>`).join('')}</div></details>`)}
      return out.join('')}});
};

// ---------- awards ----------
SCREENS.awards=m=>{
  const R=results(),VD=viewDay(),[p,arg]=parts(),k=p||'sotm';
  if(k==='sotm'){const done=R.SOTM.filter(r=>r.complete&&r.b<=VD),cur=R.SOTM.find(r=>r.a<VD&&r.b>VD),list=done.concat(cur?[cur]:[]),r=arg?R.SOTM.find(x=>x.a===+arg):(cur||done[done.length-1]),i=r?list.indexOf(r):-1,h=x=>`#awards/sotm/${x.a}`;
    explore(m,{kind:'awards',kicker:'Awards',title:'Song of the Month',icon:trophySVG('medal',{metal:'gold',size:60}),sub:r?esc(r.label):'',right:r?arrows(i>0?h(list[i-1]):null,r.label,i>=0&&i<list.length-1?h(list[i+1]):null):'',at:arg&&r?r.b:null,label:r?`Song of the Month, ${r.label}`:'',back:'#awards/sotm',body:D=>sotmPage(r,D)});return}
  if(k==='stedefast'){const Y=arg?+arg:E_().yearOfDay(VD-1),r=R.STED.find(x=>x.year===Y),ys=R.STED.filter(x=>x.a<VD).map(x=>x.year);
    explore(m,{kind:'awards',kicker:'Awards',title:'The Stedefast',icon:trophySVG('stedefast',{size:60}),sub:'Most weeks played, December to November',right:arrows(ys.includes(Y-1)?`#awards/stedefast/${Y-1}`:null,String(Y),ys.includes(Y+1)?`#awards/stedefast/${Y+1}`:null),at:arg&&r?r.b:null,label:`The Stedefast ${Y}`,back:'#awards/stedefast',body:D=>stedefastPage(Y,D)});return}
  if(k==='artists'){const list=R.AC.filter(r=>r.a<VD&&r.squads),r=arg?R.AC.find(x=>x.a===+arg):list[list.length-1],i=r?list.indexOf(r):-1,h=x=>`#awards/artists/${x.a}`;
    explore(m,{kind:'awards',kicker:'Awards',title:'Artist competitions',icon:trophySVG('royale',{size:60}),sub:'The Artiste Royale and The Repertoire Cup',right:r?arrows(i>0?h(list[i-1]):null,r.label,i>=0&&i<list.length-1?h(list[i+1]):null):'',at:arg&&r?r.b:null,label:r?`Artist competitions, ${r.label}`:'',back:'#awards/artists',body:D=>artistsPage(r,D)});return}
  const Y=arg?+arg:E_().yearOfDay(VD-1);
  explore(m,{kind:'awards',kicker:'Awards',title:'Artist of the Year',icon:trophySVG('medal',{metal:'gold',color:'#2f5d62',size:60}),sub:'Most streams, December to November',right:arrows(Y-1>=E_().yearOfDay(R.firstDay)+1?`#awards/aoty/${Y-1}`:null,String(Y),Y<E_().yearOfDay(VD-1)?`#awards/aoty/${Y+1}`:null),at:arg?E_().dmk(Y,12,1):null,label:`Artist of the Year ${Y}`,back:'#awards/aoty',body:D=>aotyPage(Y,D)});
};
function sotmPage(r,D){
  const R=results();if(!r)return`<div class="card quiet"><p class="note">No months yet.</p></div>`;
  const live=r.b>D,top=live?sotmLive(r.a,D).map(x=>x[0]):r.top;
  return`${live?`<p class="note">${esc(r.label)} so far.</p>`:''}${podium(top,D,['Gold','Silver','Bronze'])}
  <section class="sect"><h2 class="sech">Genre awards</h2><div class="gawards">${R.GEN.filter(g=>live||r.genre[g]!=null).map(g=>{const x=live?sotmGenreLive(g,r.a,D):r.genre[g];return x==null?'':`<div class="ga" style="--gc:${GCOL[g]}">${trophySVG('medal',{color:GCOL[g],size:40})}<div><p class="kicker">The ${esc(R.SOTM_NAME[g])}</p>${song(x,D)}</div></div>`}).join('')}</div></section>`;
}
function sotmGenreLive(g,a,D){const R=results();let best=null,bv=-1;for(const x of R.fn.sorted){if(genreOfEnt(x,D)!==g)continue;const v=R.fn.strm(x,a,D)*1e9+R.fn.mins(x,a,D);if(v>bv&&v>0){bv=v;best=x}}return best}
function stedefastPage(Y,D){
  const R=results(),a=E_().dmk(Y-1,12,1),st=[];
  for(const x of R.fn.sorted){if(!genreOfEnt(x,D))continue;const w=R.fn.weeks(x,a,D);if(w)st.push([x,w,R.fn.strm(x,a,D)])}
  st.sort((p,q)=>(q[1]-p[1])||(q[2]-p[2]));const fin=E_().dmk(Y,12,1)<=D;
  const col=(f,t)=>`<table class="tbl compact"><tbody>${st.slice(f,t).map(([x,w],j)=>`<tr class="${f+j===0&&fin?'champ':''}"><td class="rk">${f+j+1}</td><td>${line(x,D)}</td><td class="n">${w} wk</td></tr>`).join('')}</tbody></table>`;
  return(fin&&st.length?podium(st.slice(0,3).map(s=>s[0]),D,['Winner','Second','Third']):'')+`<div class="cols2">${col(0,15)}${col(15,30)}</div>`;
}
function artistsPage(r,D){
  const R=results();if(!r)return`<div class="card quiet"><p class="note">The artist competitions start in ${R.AC[0]?esc(R.AC[0].label):'the second season of your history'}.</p></div>`;
  const sc=r.b<=D?r:Object.assign({},r,R.fn.scoreArtists(r,D)),al=k=>`<a href="#artist/${encodeURIComponent(k)}"><b>${esc(artistName(k))}</b></a>`;
  return`<p class="note">${esc(r.label)}${r.b<=D?' · final':` · ${sc.rounds} of 4 rounds played`}</p><div class="cols2">
    <div class="card"><div class="trow">${trophySVG('royale',{size:44})}<h2 class="sech">The Artiste Royale</h2></div><table class="tbl compact"><tbody>${sc.royale.map((k,j)=>`<tr class="${j===0&&r.b<=D?'champ':''}"><td class="rk">${j+1}</td><td>${al(k)}<small>${r.squads.get(k).map(x=>esc(R.B.name[x])).join(' · ')}</small></td><td class="n">${fmtPts(sc.royalePts.get(k))}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><div class="trow">${trophySVG('repertoire',{size:44})}<h2 class="sech">The Repertoire Cup</h2></div><table class="tbl compact"><tbody>${sc.repertoire.map((k,j)=>`<tr class="${j===0&&r.b<=D?'champ':''}"><td class="rk">${j+1}</td><td>${al(k)}<small>${fmtN(sc.repCount.get(k))} songs at 3+ plays</small></td><td class="n">${fmtPts(sc.repPts.get(k))}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function aotyPage(Y,D){
  const R=results(),a=E_().dmk(Y-1,12,1),e=Math.min(D,E_().dmk(Y,12,1));
  const t=[...R.ART].map(([k,ar])=>[k,ar.songs.reduce((s,i)=>s+(genreOfEnt(i,D)?R.fn.strm(i,a,e):0),0)]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]).slice(0,20);
  const col=(f,to)=>`<table class="tbl compact"><tbody>${t.slice(f,to).map(([k,v],j)=>`<tr class="${f+j===0&&e<D+1&&E_().dmk(Y,12,1)<=D?'champ':''}"><td class="rk">${f+j+1}</td><td><a href="#artist/${encodeURIComponent(k)}"><b>${esc(artistName(k))}</b></a></td><td class="n">${fmtN(v)} plays</td></tr>`).join('')}</tbody></table>`;
  return`<div class="cols2">${col(0,10)}${col(10,20)}</div>`;
}

// ---------- rankings ----------
SCREENS.rankings=m=>{
  const R=results(),VD=viewDay(),polls=R.POLLS.filter(p=>p.d<=VD),[d]=parts(),P=d?R.POLLS.find(p=>p.d===+d):polls[polls.length-1],i=P?polls.indexOf(P):-1,h=x=>`#rankings/${x.d}`;
  explore(m,{kind:'rankings',kicker:'',title:P&&P.final?'Final Rankings':'Rankings',icon:'<span class="bignum">#1</span>',sub:P?esc(P.label):'',right:P?arrows(i>0?h(polls[i-1]):null,P.label,i>=0&&i<polls.length-1?(i+1===polls.length-1?'#rankings':h(polls[i+1])):null):'',at:d&&P?P.d:null,label:P?`Rankings, ${P.label}`:'',back:'#rankings',
    body:D=>{if(!P)return`<div class="card quiet"><p class="note">The first Rankings come out at the end of the first season.</p></div>`;
      const k=R.POLLS.indexOf(P),prev=k>0?R.POLLS[k-1]:null;
      const col=(f,t)=>`<table class="tbl compact"><tbody>${P.top.slice(f,t).map((x,j)=>`<tr style="--i:${j}"><td class="rk">${f+j+1}</td><td>${line(x,P.d)}</td><td class="n">${move(prev,x,f+j+1)}</td></tr>`).join('')}</tbody></table>`;
      return`<p class="note">By prestige: lifetime minutes (60%) and weeks played (40%). Published each season's end.</p><div class="cols3">${col(0,34)}${col(34,67)}${col(67,100)}</div>`}});
};

// ---------- overview ----------
function overviewPage(D){
  const R=results(),reign=R.GEN.map(g=>{const s=R.SEAS[g].filter(s=>s.complete&&s.b<=D).pop();return[g,s]});
  const lastSC=R.SC.filter(r=>r.complete&&r.b<=D).pop(),lastM=R.MAS.filter(r=>r.complete&&r.end<=D).pop(),lastSt=R.STED.filter(r=>r.complete&&r.b<=D).pop();
  return`<div class="ov">
  <div class="card ov-tl"><p class="kicker">What's on</p>${timelineBody(D,yearOf(D)[2],true)}</div>
  <div class="ov-ch"><div class="champs">${reign.map(([g,s])=>`<a class="champ-card" href="#league/${encodeURIComponent(g)}" style="--gc:${GCOL[g]}"><span class="cg">${gicon(g,20)} ${esc(g)} Premier</span>${s?`<b>${esc(R.B.name[s.res[0][0][0]])}</b><small>${esc(R.B.artist[s.res[0][0][0]])} · ${esc(s.label)}</small>`:`<small>${R.LAUNCH[g]&&R.LAUNCH[g]<D?'First season under way':'Not started yet'}</small>`}</a>`).join('')}</div></div>
  <div class="ov-tr">${lastM?`<a class="card trc" href="#masters/${lastM.year}">${trophySVG('masters',{size:64})}<span><p class="kicker">${esc(lastM.name)}</p>${esc(R.B.name[lastM.top[0]])}</span></a>`:''}
  ${lastSC?`<a class="card trc" href="#seasonal/${lastSC.a}">${trophySVG('seasonal',{season:lastSC.name.split(' ')[0],size:64})}<span><p class="kicker">${esc(lastSC.name)} Laureate</p>${esc(R.B.name[lastSC.top[0]])}</span></a>`:''}
  ${lastSt?`<a class="card trc" href="#awards/stedefast/${lastSt.year}">${trophySVG('stedefast',{size:64})}<span><p class="kicker">${esc(lastSt.name)}</p>${esc(R.B.name[lastSt.table[0][0]])}</span></a>`:''}
  <a class="card trc" href="#records"><span class="bignum sm">§</span><span><p class="kicker">Record book</p>The best seasons and streaks</span></a>
  <a class="card trc" href="#trophies">${trophySVG('title',{color:'#b08d57',size:64})}<span><p class="kicker">Trophy room</p>Every trophy and its winners</span></a></div></div>`;
}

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
  const ac=R.AC.filter(r=>r.a>=ys&&r.a<ye&&r.squads);if(ac.length)rows.push(['Artist comps','',ac.map(r=>seg(r.a,r.b,r.b<=VD?`#awards/artists/${r.a}`:'#awards/artists',r.label,{ticks:R.fn.cuts(r.a,r.b,4).slice(1,4)})).join('')]);
  const pl=R.POLLS.filter(p=>p.d>ys&&p.d<=ye);if(pl.length)rows.push(['Rankings','',pl.map(p=>p.d<=VD?`<a class="pdot" style="left:${pct(p.d)}%" href="#rankings/${p.d}" title="Rankings, ${esc(p.label)}"></a>`:`<span class="pdot fut" style="left:${pct(p.d)}%"></span>`).join('')]);
  const mark=VD>ys&&VD<=ye?pct(VD):null;
  return`<div class="tlb">${inline?'':`<div class="tlyr">${Y>E_().yearOfDay(R.firstDay)?`<button type="button" class="arr" data-tly="-1" aria-label="Previous year">‹</button>`:'<span class="arr off">‹</span>'}<b>${Y}</b><span class="note">Dec ${Y-1} – Nov ${Y}</span>${Y<yearOf(VD)[2]?`<button type="button" class="arr" data-tly="1" aria-label="Next year">›</button>`:'<span class="arr off">›</span>'}
    <label class="tlg">Genre <select id="tlGenre">${R.GEN.map(x=>`<option ${x===g?'selected':''}>${esc(x)}</option>`).join('')}</select></label></div>`}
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
