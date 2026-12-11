/* Song League engine: leagues, cups, awards and rankings, replayed from daily listening.
   Pure code: runs in the browser (window.SLEngine) and in Node (module.exports). */
(function(root){
'use strict';

// ---------------- constants (rulebook) ----------------
const GEN=['Christian','Country','Country Folk','Folk/Indie','Instrumental','Pop','Reflective Pop','Soundtrack','Worship'];
const SETUP={'Christian':[3,[[12,1],[16,1],[18,3]]],'Country':[3,[[12,1],[16,1],[16,3],[16,6]]],'Country Folk':[3,[[10,1],[12,1],[12,2]]],
'Folk/Indie':[3,[[12,1],[16,1],[16,3],[16,6]]],'Instrumental':[6,[[10,1],[16,1],[16,1]]],'Pop':[3,[[12,1],[14,1],[16,2],[16,4]]],
'Reflective Pop':[3,[[16,1],[18,1],[18,3]]],'Soundtrack':[6,[[12,1],[16,1],[18,2]]],'Worship':[3,[[12,1],[16,1],[16,2],[16,3]]]};
const PRC={"Christian":[{"r":2,"a":2,"c":0,"tb":0},{"r":4,"a":1,"c":1,"tb":2},{"r":3,"a":9,"c":0,"tb":0}],
"Country":[{"r":2,"a":2,"c":0,"tb":0},{"r":4,"a":1,"c":1,"tb":1},{"r":4,"a":1,"c":2,"tb":1},{"r":3,"a":18,"c":0,"tb":0}],
"Country Folk":[{"r":2,"a":2,"c":0,"tb":2},{"r":2,"a":1,"c":0,"tb":2},{"r":2,"a":4,"c":0,"tb":0}],
"Folk/Indie":[{"r":2,"a":2,"c":0,"tb":0},{"r":4,"a":1,"c":2,"tb":1},{"r":3,"a":1,"c":2,"tb":1},{"r":3,"a":18,"c":0,"tb":0}],
"Instrumental":[{"r":2,"a":2,"c":0,"tb":2},{"r":3,"a":3,"c":0,"tb":2},{"r":3,"a":3,"c":0,"tb":0}],
"Pop":[{"r":2,"a":2,"c":0,"tb":2},{"r":3,"a":1,"c":1,"tb":2},{"r":3,"a":1,"c":1,"tb":2},{"r":3,"a":12,"c":0,"tb":0}],
"Reflective Pop":[{"r":3,"a":3,"c":0,"tb":2},{"r":4,"a":1,"c":1,"tb":2},{"r":4,"a":12,"c":0,"tb":0}],
"Soundtrack":[{"r":2,"a":2,"c":0,"tb":2},{"r":3,"a":1,"c":1,"tb":2},{"r":3,"a":6,"c":0,"tb":0}],
"Worship":[{"r":2,"a":2,"c":0,"tb":2},{"r":3,"a":1,"c":1,"tb":2},{"r":4,"a":2,"c":1,"tb":2},{"r":3,"a":9,"c":0,"tb":0}]};
const LEAGUE_NAMES={
 'Christian':[['Christian First League'],['Christian Championship'],['Christian Way League','Christian Truth League','Christian Life League']],
 'Country':[['Country Grand Ole League'],['Country Ryman Championship'],['Country Classics League','Country Oklahoma League','Country Blues League'],['Country Smoky Mountain League','Country Blue Ridge League','Country Cumberland Gap League','Country Sequatchie League','Country Natchez League','Country Harpeth League']],
 'Country Folk':[['Country Folk Heritage League'],['Country Folk Championship'],['Country Folk Appalachian League','Country Folk Woodland League']],
 'Folk/Indie':[['Folk and Indie Artisanal League'],['Folk and Indie Championship'],['Folk and Indie Green League','Folk and Indie Sage League','Folk and Indie Brown League'],['Folk and Indie Poetry League','Folk and Indie Drawing League','Folk and Indie Melody League','Folk and Indie Film League','Folk and Indie Opera League','Folk and Indie Theater League']],
 'Instrumental':[['Instrumental Lega Prima'],['Instrumental Lega Secondaria'],['Instrumental Lega Terziaria']],
 'Pop':[['Pop Platinum League'],['Pop Gold League'],['Pop Silver League A','Pop Silver League B'],['Pop Titanium League','Pop Copper League','Pop Brass League','Pop Aluminum League']],
 'Reflective Pop':[['Reflective Pop Transcendent League'],['Reflective Pop Championship'],['Reflective Pop Longing League','Reflective Pop Yearning League','Reflective Pop Wonder League']],
 'Soundtrack':[['Soundtrack Maestoso League'],['Soundtrack Solenne League'],['Soundtrack Prologue League','Soundtrack Epilogue League']],
 'Worship':[['Worship Sanctuary League'],['Worship Atrium League'],['Worship Hymnal League','Worship Psalter League'],['Worship Gold League','Worship Frankincense League','Worship Myrrh League']]};
const CUP_NAME={'Folk/Indie':'Folk and Indie League Cup'};
const cupName=g=>CUP_NAME[g]||g+' League Cup';
const SOTM_NAME={'Christian':'TobyMac','Worship':'Matt Redman','Soundtrack':'John Williams','Instrumental':'Cuatro Varas','Pop':'Bad Lip Reading','Reflective Pop':'AURORA','Country':'Keith Urban','Country Folk':'John Denver','Folk/Indie':'Gregory Alan Isakov'};
const LETTER={'Christian':'H','Country':'C','Country Folk':'CF','Folk/Indie':'F','Instrumental':'I','Pop':'P','Reflective Pop':'RP','Soundtrack':'S','Worship':'W'};
const F1=[25,18,15,12,10,8,6,4,2,1];
const SCALE=[50,42,36,32,30,28,26,24,22,20,18,16,14,12,10,9,8,7,6,5,4,3,2,1];
const BR16=[1,16,8,9,4,13,5,12,2,15,7,10,3,14,6,11],BR8=[1,8,4,5,2,7,3,6];
const WEEK=7;

// ---------------- dates: a day is a count of days since 1970-01-01 ----------------
const dmk=(y,m,d)=>Date.UTC(y,m-1,d||1)/864e5;
function ymd(day){const t=new Date(day*864e5);return[t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate()]}
function addMonths(day,n){const[y,m]=ymd(day);const k=m-1+n;return dmk(y+Math.floor(k/12),((k%12)+12)%12+1,1)}
function iso(day){const[y,m,d]=ymd(day);return`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function pyround(x){const f=Math.floor(x),r=x-f;if(r>0.5)return f+1;if(r<0.5)return f;return f%2===0?f:f+1}
function cuts(a,b,n){const d=b-a,o=[];for(let i=0;i<=n;i++)o.push(a+pyround(d*i/n));return o}
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const SEASON_OF={12:'Winter',3:'Spring',6:'Summer',9:'Autumn'};
function seasonLabel(a,L){const[y,m]=ymd(a);if(L===6)return(m===12?'Winter–Spring ':'Summer–Autumn ')+(m===12?y+1:y);return SEASON_OF[m]+' '+(m===12?y+1:y)}
function monthLabel(a){const[y,m]=ymd(a);return MON[m-1]+' '+y}
function yearOfDay(day){const[y,m]=ymd(day);return m===12?y+1:y} // Dec 1 starts the next year

// ---------------- Python-compatible RNG (MT19937 + shuffle), so heat draws match the Python replay ----------------
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(s){const b=new TextEncoder().encode(s);let c=0xFFFFFFFF;for(const x of b)c=CRC[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function MT(seed){
  const mt=new Uint32Array(624);let mti=625;
  const mul=(a,b)=>{const ah=a>>>16,al=a&0xffff;return(((ah*b)<<16)>>>0)+al*b>>>0};
  function init(s){mt[0]=s>>>0;for(mti=1;mti<624;mti++){const p=mt[mti-1]^(mt[mti-1]>>>30);mt[mti]=(mul(p,1812433253)+mti)>>>0}}
  init(19650218);const key=[seed>>>0];let i=1,j=0;
  for(let k=Math.max(624,key.length);k;k--){const p=mt[i-1]^(mt[i-1]>>>30);mt[i]=((mt[i]^mul(p,1664525))+key[j]+j)>>>0;i++;j++;if(i>=624){mt[0]=mt[623];i=1}if(j>=key.length)j=0}
  for(let k=623;k;k--){const p=mt[i-1]^(mt[i-1]>>>30);mt[i]=((mt[i]^mul(p,1566083941))-i)>>>0;i++;if(i>=624){mt[0]=mt[623];i=1}}
  mt[0]=0x80000000;
  function u32(){let y;if(mti>=624){let kk;for(kk=0;kk<227;kk++){y=(mt[kk]&0x80000000)|(mt[kk+1]&0x7fffffff);mt[kk]=mt[kk+397]^(y>>>1)^(y&1?0x9908b0df:0)}
    for(;kk<623;kk++){y=(mt[kk]&0x80000000)|(mt[kk+1]&0x7fffffff);mt[kk]=mt[kk-227]^(y>>>1)^(y&1?0x9908b0df:0)}
    y=(mt[623]&0x80000000)|(mt[0]&0x7fffffff);mt[623]=mt[396]^(y>>>1)^(y&1?0x9908b0df:0);mti=0}
    y=mt[mti++];y^=y>>>11;y^=(y<<7)&0x9d2c5680;y^=(y<<15)&0xefc60000;y^=y>>>18;return y>>>0}
  const bits=n=>{let k=0;while(n){k++;n=Math.floor(n/2)}return k};
  function below(n){const k=bits(n);let r=u32()>>>(32-k);while(r>=n)r=u32()>>>(32-k);return r}
  return{shuffle(x){for(let i=x.length-1;i>0;i--){const j=below(i+1);const t=x[i];x[i]=x[j];x[j]=t}return x}};
}

// ---------------- engine ----------------
function run(inp,opt={}){
  // inp: {n, name[], artist[], genre: [name|null] (fixed), gseg: {song:[[day,genre|null],...]} (optional changes over time),
  //       rows: song-major {start:Int32Array(n+1), day:Int32Array, ms:Float64Array (whole ms), st:Int32Array}, lastDay}
  const n=inp.n,{start,day:RD,ms:RMS,st:RST}=inp.rows,C=inp.lastDay+1; // C: first day with no data
  const gi=new Int8Array(n).fill(-1);inp.genre.forEach((g,i)=>{const k=GEN.indexOf(g);gi[i]=k});
  const gseg=inp.gseg||{};
  function genreAt(i,d){const s=gseg[i];if(!s)return gi[i];let g=gi[i];for(const[x,gg]of s){if(x<=d)g=gg==null?-1:GEN.indexOf(gg);else break}return g}
  // prefix sums
  const L=RD.length,PM=new Float64Array(L+1),PS=new Float64Array(L+1);
  for(let j=0;j<L;j++){PM[j+1]=PM[j]+RMS[j];PS[j+1]=PS[j]+RST[j]}
  function lb(i,x){let lo=start[i],hi=start[i+1];while(lo<hi){const m=(lo+hi)>>1;if(RD[m]<x)lo=m+1;else hi=m}return lo}
  const mins=(i,a,b)=>{if(b<=a)return 0;return PM[lb(i,b)]-PM[lb(i,a)]};
  const strm=(i,a,b)=>{if(b<=a)return 0;return PS[lb(i,b)]-PS[lb(i,a)]};
  const days=(i,a,b)=>b<=a?0:lb(i,b)-lb(i,a);
  const peak=(i,a,b)=>{let m=0;for(let j=lb(i,a),e=lb(i,b);j<e;j++)if(RMS[j]>m)m=RMS[j];return m};
  const lastplay=(i,b)=>{const h=lb(i,b);return h>start[i]?RD[h-1]:-1};
  const first=new Float64Array(n);for(let i=0;i<n;i++)first[i]=start[i+1]>start[i]?RD[start[i]]:Infinity;
  const firstDay=Math.min(...Array.from(first).filter(isFinite));
  const GIDS=GEN.map((_,k)=>{const o=[];for(let i=0;i<n;i++)if(gi[i]===k||(gseg[i]&&gseg[i].some(s=>GEN.indexOf(s[1])===k)))o.push(i);return o});
  const inGenre=(i,g,d)=>genreAt(i,d)===g;

  function beats(x,y,a,b,f){f=f||mins;let lo=a;for(let k=0;k<60;k++){const vx=f(x,lo,b),vy=f(y,lo,b);if(vx!==vy)return vx>vy;lo-=WEEK}return x<y}
  const h2h=(x,y,a,b,f)=>beats(x,y,a,b,f)?x:y;
  function rankByMins(ids,a,b,k,f){
    f=f||mins;ids=ids.slice();if(!ids.length)return[];
    const v=new Map(ids.map(i=>[i,f(i,a,b)]));
    ids.sort((x,y)=>v.get(y)-v.get(x)); // stable
    const out=[];let p=0;const N=ids.length;k=k||N;
    while(p<N&&out.length<k){
      let q=p;while(q+1<N&&v.get(ids[q+1])===v.get(ids[p]))q++;
      let grp=ids.slice(p,q+1);
      if(grp.length>1){
        if(grp.length>60){const K=new Map(grp.map(i=>[i,[-f(i,a-7,b),-f(i,a-28,b),-f(i,a-91,b),-lastplay(i,b),i]]));grp.sort((x,y)=>cmpArr(K.get(x),K.get(y)))}
        else grp.sort((x,y)=>beats(x,y,a,b,f)?-1:1);
      }
      out.push(...grp);p=q+1;
    }
    return k<N?out.slice(0,k):out;
  }
  function cmpArr(x,y){for(let j=0;j<x.length;j++){if(x[j]<y[j])return-1;if(x[j]>y[j])return 1}return 0}
  function snake(items,nl){const out=Array.from({length:nl},()=>[]);items.forEach((it,k)=>{const r=Math.floor(k/nl),c=k%nl;out[r%2===0?c:nl-1-c].push(it)});return out}
  function splitPoints(order,scale,fill,cb){ // order: [[v,i]] desc; ties split; cb(i,points,place)
    let p=0;while(p<order.length){let q=p;while(q+1<order.length&&order[q+1][0]===order[p][0])q++;
      let s=0;for(let t=p;t<=q;t++)s+=t<scale.length?scale[t]:fill;const val=s/(q-p+1);
      for(let t=p;t<=q;t++)cb(order[t][1],val,p+1);p=q+1}
  }
  // league season: 4 rounds of F1 points by minutes; asOf limits to finished rounds
  function playLeague(ids,a,b,asOf){
    const c=cuts(a,b,4),pts=new Map(),places=new Map(),rp=new Map();let done=0;
    for(const i of ids){pts.set(i,0);places.set(i,[]);rp.set(i,[0,0,0,0])}
    for(let r=0;r<4;r++){
      if(asOf!=null&&c[r+1]>asOf)break;done++;
      const order=[];for(const i of ids){const v=mins(i,c[r],c[r+1]);if(v>0)order.push([v,i])}
      order.sort((x,y)=>y[0]-x[0]||y[1]-x[1]);
      splitPoints(order,F1,1,(i,val,pl)=>{pts.set(i,pts.get(i)+val);places.get(i).push(pl);rp.get(i)[r]+=val});
    }
    const end=asOf!=null?Math.min(b,asOf):b,tot=new Map(ids.map(i=>[i,mins(i,a,end)]));
    const N=ids.length,cnt=new Map(ids.map(i=>{const a_=new Int16Array(N+2);for(const p of places.get(i))a_[p]++;return[i,a_]}));
    const st=ids.slice().sort((x,y)=>{const d=pts.get(y)-pts.get(x);if(d)return d;const cx=cnt.get(x),cy=cnt.get(y);for(let p=1;p<=N;p++){if(cx[p]!==cy[p])return cy[p]-cx[p]}const dt=tot.get(y)-tot.get(x);if(dt)return dt;for(let k=1;k<=60;k++){const vy=mins(y,a-7*k,end),vx=mins(x,a-7*k,end);if(vx!==vy)return vy-vx}return 0});
    return{st,pts,rp,places,tot,done,cuts:c};
  }

  // ---------------- state & records ----------------
  const SEED=new Map(); // song -> [moveorder,pos,-pts,-lastmins]
  const seedOf=i=>SEED.get(i)||[9,999,0,0];
  const seedTier=leagues=>[].concat(...leagues).sort((x,y)=>cmpArr(seedOf(x),seedOf(y)));
  const STATE={};                 // genre -> tiers for the season in progress
  const SEAS={};GEN.forEach(g=>SEAS[g]=[]); // genre -> [{a,b,L,label,tiers,complete,res,moves,lc}]
  const FIN=new Map();            // `${g}|${b}` -> {prem,champ,lc,deep,a}
  const HON=new Map();            // song -> [{d,t,k,w}]
  const EV=[];                    // events {d,type,...}
  const hon=(i,d,t,k,w)=>{let l=HON.get(i);if(!l)HON.set(i,l=[]);l.push({d,t,k,w:w||1})};

  // ---------------- launch (rulebook 5b) ----------------
  const S0=(()=>{let d=dmk(...ymd(firstDay).slice(0,2),1);while(![3,6,9,12].includes(ymd(d)[1])||d<firstDay)d=addMonths(d,1);return d})();
  const LAUNCH={};
  for(const g of GEN){
    const[Lm,tiers]=SETUP[g],slots=tiers.reduce((s,[sz,k])=>s+sz*k,0),need=slots+PRC[g][tiers.length-1].a,k=GEN.indexOf(g);
    for(let a=S0;a<C;a=addMonths(a,3)){
      if(Lm===6&&![6,12].includes(ymd(a)[1]))continue;
      let c=0;for(const i of GIDS[k])if(first[i]<a&&genreAt(i,a)===k)c++;
      if(c>=need){LAUNCH[g]=a;break}
    }
  }
  function launch(g,a){
    const k=GEN.indexOf(g),[,t]=SETUP[g];
    let ids=GIDS[k].filter(i=>first[i]<a&&genreAt(i,a)===k);
    const life=new Map(ids.map(i=>[i,mins(i,first[i],a)]));
    ids.sort((x,y)=>(life.get(y)-life.get(x))||(x-y));
    const tiers=[];let p=0;for(const[size,nl]of t){tiers.push(snake(ids.slice(p,p+size*nl),nl));p+=size*nl}
    STATE[g]=tiers;
    tiers.forEach((tier,ti)=>{const flat=[].concat(...tier);flat.forEach(i=>SEED.set(i,[1,ti*100+flat.indexOf(i),0,0]))});
    EV.push({d:a,type:'launch',g});
  }

  // ---------------- League Cup (rulebook 8) ----------------
  class Pending{constructor(){this.pending=true}}
  function leagueCup(g,a,b,T,rec){
    const k=GEN.indexOf(g);
    const nr={'Country Folk':7,'Instrumental':7,'Pop':7,'Soundtrack':7}[g]||8;
    const cc=cuts(a,b,nr),W=[];for(let r=0;r<nr;r++)W.push([cc[r],cc[r+1]]);
    const Lm=SETUP[g][0],pa=a-pyround(30.4*Lm);
    const rng=MT(crc32(`${g}|${iso(a)}`));
    // a song that leaves the genre mid-season forfeits its remaining matches
    const leave=new Map();for(const i of [].concat(...T.map(t=>[].concat(...t))))if(gseg[i]){for(const[x,gg]of gseg[i])if(x>a&&x<b&&GEN.indexOf(gg)!==k){leave.set(i,x);break}}
    const f=leave.size?(i,x,y)=>{const L_=leave.get(i);return L_!=null&&y>L_?-1:mins(i,x,y)}:mins;
    const lm=s=>s.slice().sort((x,y)=>mins(y,pa,a)-mins(x,pa,a));
    const TS=T.map(t=>seedTier(t));const P=TS[0],Cc=TS[1];
    const rounds=rec.rounds=[];let nextEnter=null;
    rec.seed=new Map();[].concat(...TS).forEach((i,k)=>rec.seed.set(i,k+1));
    const check=w=>{if(w[1]>C)throw new Pending()};
    function play(pairs,w,label){const r={w,label,kind:'ko',m:pairs.map(([x,y])=>({x,y,win:null})),enter:nextEnter?new Set(nextEnter):null};nextEnter=null;rounds.push(r);check(w);
      const wn=[],ls=[];for(const m of r.m){if(m.y==null){m.win=m.x;wn.push(m.x);continue}const win=h2h(m.x,m.y,w[0],w[1],f);m.win=win;wn.push(win);ls.push(win===m.x?m.y:m.x)}return[wn,ls]}
    function heats(parts,H,w,label){const hs=Array.from({length:H},()=>[]),potOf=new Map();let pn=0;
      for(const[songs,kk]of parts){if(songs.length!==H*kk)throw new Error(`${g} heat size ${songs.length} vs ${H}x${kk}`);
        for(let p=0;p<kk;p++){pn++;const pot=rng.shuffle(songs.slice(p*H,(p+1)*H));for(let h=0;h<H;h++){hs[h].push(pot[h]);potOf.set(pot[h],pn)}}}
      const r={w,label,kind:'heats',h:hs.map(x=>x.slice()),ranked:null,pot:potOf};rounds.push(r);check(w);
      r.ranked=hs.map(h=>rankByMins(h,w[0],w[1],null,f));return r.ranked}
    const qrank=(ids,w)=>rankByMins(ids,w[0],w[1],null,f);
    function enter(incoming,Q,also){nextEnter=incoming.concat(also||[]);const nn=incoming.length,rest=Q.slice(0,Q.length-nn),low=Q.slice(Q.length-nn).reverse();
      const m=incoming.map((x,j)=>[x,low[j]]);const h=rest.length>>1;for(let j=0;j<h;j++)m.push([rest[j],rest[rest.length-1-j]]);return m}
    let m,ws,q,_;
    if(g==='Country'||g==='Folk/Indie'){
      const hs=heats([[lm(TS[2]),2],[lm(TS[3]),4]],24,W[0],'Heats');
      const Wn=qrank(hs.map(h=>h[0]),W[0]),Rn=qrank(hs.map(h=>h[1]),W[0]);
      [q]=play(Wn.map((x,i)=>[x,Rn[23-i]]),W[1],'Round 2');q=qrank(q,W[1]);
      [q]=play(enter(Cc,q),W[2],'Round 3');q=qrank(q,W[2]);m=enter(P,q);ws=W.slice(3);
    }else if(g==='Christian'){
      const L1=TS[2],top=L1.slice(0,42),bot=L1.slice(42);
      const[bw]=play(Array.from({length:6},(_,j)=>[bot[j],bot[11-j]]),W[0],'Preliminary');const f_=top.concat(bw);
      nextEnter=top;[q]=play(Array.from({length:24},(_,j)=>[f_[j],f_[47-j]]),W[1],'Round 2');q=qrank(q,W[1]);
      [q]=play(enter(Cc,q),W[2],'Round 3');q=qrank(q,W[2]);m=enter(P,q);ws=W.slice(3);
    }else if(g==='Country Folk'){
      const L1=TS[2];[q]=play(Array.from({length:12},(_,j)=>[L1[j],L1[23-j]]),W[0],'Round 1');q=qrank(q,W[0]);
      [q]=play(enter(Cc,q),W[1],'Round 2');q=qrank(q,W[1]);
      [q]=play(Array.from({length:6},(_,j)=>[q[j],q[11-j]]),W[2],'Round 3');q=qrank(q,W[2]);
      m=Array.from({length:6},(_,j)=>[P[j],q[5-j]]).concat([[P[6],P[9]],[P[7],P[8]]]);nextEnter=P.slice(0,10);ws=W.slice(3);
    }else if(g==='Instrumental'){
      const L1=TS[2];[q]=play(Array.from({length:8},(_,j)=>[L1[j],L1[15-j]]),W[0],'Round 1');q=qrank(q,W[0]);
      nextEnter=Cc;[q]=play(Array.from({length:8},(_,j)=>[Cc[j],q[7-j]]).concat(Array.from({length:4},(_,j)=>[Cc[8+j],Cc[15-j]])),W[1],'Round 2');q=qrank(q,W[1]);
      [q]=play(Array.from({length:6},(_,j)=>[q[j],q[11-j]]),W[2],'Round 3');q=qrank(q,W[2]);
      m=Array.from({length:6},(_,j)=>[P[j],q[5-j]]).concat([[P[6],P[9]],[P[7],P[8]]]);nextEnter=P.slice(0,10);ws=W.slice(3);
    }else if(g==='Pop'){
      const hs=heats([[lm(TS[2]),2],[lm(TS[3]),4]],16,W[0],'Heats');
      q=qrank(hs.map(h=>h[0]),W[0]).concat(qrank(hs.map(h=>h[1]),W[0]).slice(0,10));q=qrank(q,W[0]);
      [q]=play(enter(Cc,q),W[1],'Round 2');q=qrank(q,W[1]);m=enter(P,q);ws=W.slice(2);
    }else if(g==='Reflective Pop'){
      const lg=T[2].map(l=>seedTier([l]));let byes=[].concat(...lg.map(l=>l.slice(0,2)));byes=seedTier([byes]);
      const hs=heats(lg.map(l=>[lm(l.slice(2)),2]),8,W[0],'Heats');
      const Wn=qrank(hs.map(h=>h[0]),W[0]),Rn=qrank(hs.map(h=>h[1]),W[0]);
      [q]=play(Wn.map((x,i)=>[x,Rn[7-i]]),W[1],'Round 2');q=byes.concat(qrank(q,W[1]));
      [q]=play(enter(Cc.slice(0,14),q,Cc.slice(14).concat(byes)).concat([[Cc[14],Cc[17]],[Cc[15],Cc[16]]]),W[2],'Round 3');q=qrank(q,W[2]);
      m=enter(P,q);ws=W.slice(3);
    }else if(g==='Soundtrack'){
      const hs=heats(T[2].map(l=>[lm(l),3]),6,W[0],'Heats');
      q=qrank([].concat(...hs.map(h=>h.slice(0,4))),W[0]);
      [q]=play(enter(Cc,q),W[1],'Round 2');q=qrank(q,W[1]);m=enter(P,q);ws=W.slice(2);
    }else if(g==='Worship'){
      const hs=heats([[lm(TS[2]),2],[lm(TS[3]),3]],16,W[0],'Heats');
      const Wn=qrank(hs.map(h=>h[0]),W[0]),Sn=qrank(hs.map(h=>h[1]),W[0]),Tn=qrank(hs.map(h=>h[2]),W[0]);
      [q]=play(Wn.map((x,i)=>[x,Tn[15-i]]).concat(Array.from({length:8},(_,i)=>[Sn[i],Sn[15-i]])),W[1],'Round 2');q=qrank(q,W[1]);
      [q]=play(enter(Cc,q),W[2],'Round 3');q=qrank(q,W[2]);m=enter(P,q);ws=W.slice(3);
    }
    // fixed-bracket knockout
    const nm=m.length,br=nm===16?BR16:BR8,order=br.map(s=>m[s-1]);
    const reached=rec.reached=new Map();for(const[x,y]of order){reached.set(x,2*nm);reached.set(y,2*nm)}
    const KL={16:'Round of 32',8:'Round of 16',4:'Quarterfinals',2:'Semifinals'};
    let [cur]=play(order,ws[0],KL[nm]||'Knockout');let sfl=null;
    for(const w of ws.slice(1)){
      for(const s of cur)reached.set(s,cur.length);
      if(cur.length===2){
        const r={w,label:'Final',kind:'final',m:[{x:cur[0],y:cur[1],win:null},{x:sfl[0],y:sfl[1],win:null,third:true}]};rounds.push(r);check(w);
        const win=h2h(cur[0],cur[1],w[0],w[1],f),ru=win===cur[0]?cur[1]:cur[0],th=h2h(sfl[0],sfl[1],w[0],w[1],f),fo=th===sfl[0]?sfl[1]:sfl[0];
        r.m[0].win=win;r.m[1].win=th;rec.top=[win,ru,th,fo];return rec;
      }
      [cur,sfl]=play(Array.from({length:cur.length/2},(_,j)=>[cur[2*j],cur[2*j+1]]),w,KL[cur.length/2]||'Knockout');
    }
    return rec;
  }
  function runLeagueCup(g,s){
    const rec={g,a:s.a,b:s.b,rounds:[],top:null,complete:false};
    try{leagueCup(g,s.a,s.b,s.tiers,rec);rec.complete=!!rec.top}catch(e){if(!e.pending)throw e}
    s.lc=rec;
    if(rec.top){
      const lab=`${cupName(g)} ${seasonLabel(s.a,s.L)}`,d=s.b-1,[w,ru,th,fo]=rec.top;
      hon(w,d,`${lab}: winner`,'lc',3);hon(ru,d,`${lab}: runner-up`,'lc',1);
      EV.push({d,type:'lc',g,top:rec.top,label:lab});
    }
  }

  // ---------------- season end: tables, promotion, relegation ----------------
  function metric(i,rp,a,b,tb){const r=rp.get(i)||[0,0,0,0],c=cuts(a,b,4);
    const v=[()=>mins(i,c[3],c[4]),()=>r[2]+r[3],()=>mins(i,a,b)/Math.max(1,(b-a)/7),()=>r[3],()=>(r[2]+r[3])-(r[0]+r[1]),()=>lastplay(i,b)][tb]();
    return[v,lastplay(i,b)]}
  function placeNewcomers(stay,nw,size,a,b){
    const nl=stay.length,tot=stay.map(l=>l.reduce((s,i)=>s+mins(i,a,b),0)),order=[...Array(nl).keys()].sort((x,y)=>tot[x]-tot[y]);
    const out=stay.map(l=>l.slice()),cnt=new Array(nl).fill(0),seq=[];let r=0;
    while(seq.length<nw.length){const row=r%2===0?order:order.slice().reverse();
      for(const k of row){if(out[k].length+cnt[k]<size){seq.push(k);cnt[k]++}if(seq.length>=nw.length)break}
      if(++r>500)throw new Error('cannot place newcomers')}
    nw.forEach((s,j)=>out[seq[j]].push(s));return out;
  }
  function seasonEnd(g,s){
    const{a,b}=s,k=GEN.indexOf(g),[Lm,t]=SETUP[g],tiers=s.tiers,CF=PRC[g];
    const res=[],allpts=new Map(),allrp=new Map(),vac=[];
    tiers.forEach((tier,ti)=>{const tr=[];tier.forEach((lg,li)=>{
      const keep=lg.filter(i=>inGenre(i,k,b-1));lg.filter(i=>!keep.includes(i)).forEach(i=>vac.push(i));
      const L_=playLeague(keep,a,b);tr.push(L_.st);L_.pts.forEach((v,i)=>allpts.set(i,v));L_.rp.forEach((v,i)=>allrp.set(i,v))});res.push(tr)});
    const nT=tiers.length,rel=Array.from({length:nT},()=>[]),pro=Array.from({length:nT+1},()=>[]);
    for(let ti=0;ti<nT;ti++){const r=CF[ti].r;for(const st of res[ti])rel[ti].push(...st.slice(Math.max(0,st.length-r)))}
    // how many each tier must take from below so every league is full again (vacancies cascade down)
    const cap=t.map(([sz,nl])=>sz*nl),relSet=new Set([].concat(...rel));
    let incoming=0;const need=[];
    for(let ti=0;ti<nT;ti++){const here=[].concat(...res[ti]).length,goingDown=rel[ti].length,goingUp=ti>0?need[ti-1]:0;
      need.push(cap[ti]-(here-goingDown-goingUp)-incoming);incoming=goingDown}
    for(let ti=1;ti<nT;ti++){
      const want=need[ti-1],nL=res[ti].length,au=CF[ti-1].a,cc=CF[ti-1].c,tb=CF[ti-1].tb;
      const auto=[];for(const st of res[ti])auto.push(...st.slice(0,au));
      let take=auto.slice(0,want);const left=want-take.length;
      if(left>0){
        const cand=[];for(const st of res[ti])st.forEach((i,p)=>{if(p>=au&&!relSet.has(i))cand.push([i,p-au])});
        const gs=Math.max(cc,1),M_=new Map(cand.map(([i])=>[i,metric(i,allrp,a,b,tb)]));
        cand.sort((x,y)=>{const gx=Math.floor(x[1]/gs),gy=Math.floor(y[1]/gs);if(gx!==gy)return gx-gy;return-cmpArr(M_.get(x[0]),M_.get(y[0]))});
        take=take.concat(cand.slice(0,left).map(c=>c[0]));
      }
      pro[ti]=take;
    }
    const inleague=new Set([].concat(...res.map(tr=>[].concat(...tr))));
    const poolAll=GIDS[k].filter(i=>first[i]<b&&!inleague.has(i)&&inGenre(i,k,b-1));
    const pool=rankByMins(poolAll,a,b,need[nT-1]);
    if(pool.length<need[nT-1]){ // Pool too small: the best would-be-relegated songs stay up
      const pos=new Map();for(const st of res[nT-1])st.forEach((i,p)=>pos.set(i,p));
      const short=need[nT-1]-pool.length,keep=rel[nT-1].slice().sort((x,y)=>(pos.get(x)-pos.get(y))||(allpts.get(y)-allpts.get(x))).slice(0,short);
      rel[nT-1]=rel[nT-1].filter(i=>!keep.includes(i));
    }
    const moving=new Set([].concat(...rel,...pro));
    const posof=new Map();res.forEach((tr,tj)=>tr.forEach(st=>st.forEach((i,p)=>posof.set(i,[tj,p+1]))));
    const newtiers=[],seed=new Map();
    for(let ti=0;ti<nT;ti++){
      const[size]=t[ti],stay=res[ti].map(st=>st.filter(i=>!moving.has(i)));
      const inRel=ti>0?rel[ti-1]:[],inPro=ti+1<nT?pro[ti+1]:pool;
      const nw=inRel.concat(inPro),mm=new Map(nw.map(i=>[i,mins(i,a,b)]));nw.sort((x,y)=>mm.get(y)-mm.get(x));
      // keep the original league order: stay lists follow tier order
      newtiers.push(placeNewcomers(stay,nw,size,a,b));
      for(const i of inRel)seed.set(i,[0,posof.get(i)[1],-allpts.get(i),-mins(i,a,b)]);
      for(const i of [].concat(...stay))seed.set(i,[1,posof.get(i)[1],-allpts.get(i),-mins(i,a,b)]);
      inPro.forEach((i,j)=>seed.set(i,[2,posof.has(i)?posof.get(i)[1]:100+j,-(allpts.get(i)||0),-mins(i,a,b)]));
    }
    STATE[g]=newtiers;seed.forEach((v,i)=>SEED.set(i,v));
    const empty=res.map(tr=>tr.map(st=>st.every(i=>mins(i,a,b)===0)));
    s.res=res;s.pts=allpts;s.rp=allrp;s.vacated=vac;s.complete=true;s.empty=empty;
    s.moves={up:pro.slice(1,nT),down:rel,fromPool:pool};
    // records
    const deep=[];for(const tr of res){const flat=[].concat(...tr),pos=new Map();tr.forEach(st=>st.forEach((i,p)=>pos.set(i,p)));deep.push(...flat.slice().sort((x,y)=>pos.get(x)-pos.get(y)))}
    FIN.set(`${g}|${b}`,{prem:res[0][0],premChamp:empty[0][0]?null:res[0][0][0],champ:empty[1][0]?null:res[1][0][0],lc:s.lc&&s.lc.top,deep,a});
    const d=b-1,lab=seasonLabel(a,Lm);
    res.forEach((tr,ti)=>tr.forEach((st,li)=>{if(st.length&&!empty[ti][li])hon(st[0],d,`${LEAGUE_NAMES[g][ti][li]||('Tier '+(ti+1))} champion, ${lab}`,ti===0?'title':'league',ti===0?3:1)}));
    EV.push({d,type:'season',g,a,b,label:lab,champ:empty[0][0]?null:res[0][0][0],up:pro.slice(1,nT).map(x=>x.slice()),down:rel.map(x=>x.slice()),fromPool:pool.slice()});
  }

  // ---------------- Seasonal Cups ----------------
  const SC=[];                       // [{a,b,Q,route,stage1,groups,rounds,top,complete}]
  function halfStandings(g,s){const c=cuts(s.a,s.b,4),P=s.tiers[0][0].filter(i=>inGenre(i,GEN.indexOf(g),c[2]-1));
    const pts=new Map(P.map(i=>[i,0]));
    for(let r=0;r<2;r++){const order=[];for(const i of P){const v=mins(i,c[r],c[r+1]);if(v>0)order.push([v,i])}order.sort((x,y)=>y[0]-x[0]||y[1]-x[1]);
      order.forEach(([v,i],t)=>pts.set(i,pts.get(i)+(t<10?F1[t]:1)))}
    const m2=new Map(P.map(i=>[i,mins(i,c[0],c[2])]));
    return P.slice().sort((x,y)=>(pts.get(y)-pts.get(x))||(m2.get(y)-m2.get(x)))}
  function scQualifiers(a0,a){
    const route=new Map(),tot={},lists={};
    for(const g of GEN){const k=GEN.indexOf(g);let s=0;for(const i of GIDS[k])if(inGenre(i,k,a-1))s+=mins(i,a0,a);tot[g]=s}
    for(const g of GEN){
      const Lm=SETUP[g][0],f=FIN.get(`${g}|${a}`);let u,pl;
      if(f&&(Lm===3||f.a<=a0)){pl=f.prem;u=[...f.lc,f.premChamp].filter(x=>x!=null);[...f.lc,f.premChamp].forEach((x,j)=>{if(x!=null&&!route.has(x))route.set(x,j===4?'Premier champion':(['League Cup winner','League Cup runner-up','League Cup semifinalist','League Cup semifinalist'][j])+`, ${g}`)})}
      else{
        const cur=SEAS[g].find(s=>s.a<a&&s.b>a);const lastB=Math.max(...[...FIN.keys()].filter(x=>x.startsWith(g+'|')).map(x=>+x.split('|')[1]).filter(x=>x<=a0));
        const lf=FIN.get(`${g}|${lastB}`);pl=halfStandings(g,cur);
        const guar=[lf.premChamp,lf.champ].filter(x=>x!=null);if(lf.premChamp!=null&&!route.has(lf.premChamp))route.set(lf.premChamp,`Premier champion, ${g}`);if(lf.champ!=null&&!route.has(lf.champ))route.set(lf.champ,`Championship winner, ${g}`);
        u=[];for(const x of guar)if(!u.includes(x))u.push(x);
        for(const x of pl){if(u.length>=5)break;if(!u.includes(x)){u.push(x);route.has(x)||route.set(x,`Premier standings, ${g}`)}}
      }
      const uu=[];for(const x of u)if(!uu.includes(x))uu.push(x);lists[g]=[uu,pl];
    }
    const tt=Object.values(tot).reduce((x,y)=>x+y,0),q={},al={};for(const g of GEN){q[g]=tt?19*tot[g]/tt:0;al[g]=Math.floor(q[g])}
    const extra=19-Object.values(al).reduce((x,y)=>x+y,0);GEN.slice().sort((x,y)=>-(q[x]-al[x])+(q[y]-al[y])).slice(0,extra).forEach(g=>al[g]++);
    const Q=[];
    for(const g of GEN){const[u,pl]=lists[g],need=5+al[g];for(const x of pl){if(u.length>=need)break;if(!u.includes(x)){u.push(x);route.has(x)||route.set(x,`At-large, ${g}`)}}Q.push(...u)}
    return{Q,route,al};
  }
  function seasonCup(a,b,rec){
    const D=b-a,R=D-35,s1=Math.floor((R+1)/2),w1=[a,a+s1],w2=[w1[1],b-35],kw=[0,1,2,3,4].map(j=>[w2[1]+7*j,w2[1]+7*j+7]);
    rec.windows={w1,w2,kw};const Q=rec.Q,check=w=>{if(w[1]>C)throw new Pending()};
    rec.stage='Stage 1';check(w1);
    const k1=new Map(Q.map(i=>[i,[-days(i,...w1),-strm(i,...w1),-mins(i,...w1),-lastplay(i,w1[1])]]));
    const st1=Q.slice().sort((x,y)=>cmpArr(k1.get(x),k1.get(y)));rec.stage1=st1;
    const top40=st1.slice(0,40);let grp=snake(top40,8);rec.groups=grp;
    rec.stage='Stage 2';check(w2);
    const gk=i=>[-strm(i,...w2),-days(i,...w2),-days(i,w1[0],w2[1]),-mins(i,...w2)],G_=new Map(top40.map(i=>[i,gk(i)])),gs=(x,y)=>cmpArr(G_.get(x),G_.get(y));
    grp=grp.map(gp=>gp.slice().sort(gs));rec.groups=grp;rec.gpos=new Map();grp.forEach((gp,j)=>gp.forEach((x,p)=>rec.gpos.set(x,'ABCDEFGH'[j]+(p+1))));
    const GW=grp.map(x=>x[0]).sort(gs),RU=grp.map(x=>x[1]).sort(gs),TH=grp.map(x=>x[2]).sort(gs);
    rec.stage='Knockout';const rounds=rec.rounds=[];
    function ko(pairs,w,label){const r={w,label,kind:'ko',m:pairs.map(([x,y])=>({x,y,win:null}))};rounds.push(r);check(w);const wn=[],ls=[];
      for(const m of r.m){const win=h2h(m.x,m.y,...w);m.win=win;wn.push(win);ls.push(win===m.x?m.y:m.x)}return[wn,ls]}
    const[w]=ko(RU.map((x,j)=>[x,TH[7-j]]),kw[0],'Knockout round 1');
    const r16=GW.map((x,j)=>[x,w[7-j]]),order=BR8.map(s=>r16[s-1]);
    const[qf]=ko(order,kw[1],'Round of 16');const[sf]=ko([[qf[0],qf[1]],[qf[2],qf[3]],[qf[4],qf[5]],[qf[6],qf[7]]],kw[2],'Quarterfinals');
    const[fin,sfl]=ko([[sf[0],sf[1]],[sf[2],sf[3]]],kw[3],'Semifinals');
    const r={w:kw[4],label:'Final',kind:'final',m:[{x:fin[0],y:fin[1],win:null},{x:sfl[0],y:sfl[1],win:null,third:true}]};rounds.push(r);check(kw[4]);
    const win=h2h(fin[0],fin[1],...kw[4]),ru=win===fin[0]?fin[1]:fin[0],th=h2h(sfl[0],sfl[1],...kw[4]),fo=th===sfl[0]?sfl[1]:sfl[0];
    r.m[0].win=win;r.m[1].win=th;rec.top=[win,ru,th,fo];
  }
  function scName(a){const[y,m]=ymd(a);return`${SEASON_OF[m]} Seasonal Cup ${m===12?y+1:y}`}

  // ---------------- main season loop ----------------
  let crossStart=null;
  for(let a=S0;a<C;a=addMonths(a,3)){
    const b=addMonths(a,3);
    for(const g of GEN){
      const Lm=SETUP[g][0],m=ymd(a)[1];
      if(LAUNCH[g]==null||a<LAUNCH[g])continue;
      if(Lm===6&&m!==6&&m!==12)continue;
      if(a===LAUNCH[g])launch(g,a);
      const s={g,a,b:addMonths(a,Lm),L:Lm,label:seasonLabel(a,Lm),tiers:STATE[g].map(t=>t.map(l=>l.slice())),complete:false};
      SEAS[g].push(s);runLeagueCup(g,s);
    }
    // Seasonal Cup at a, once every genre can send qualifiers
    if(crossStart==null){
      const ok=GEN.every(g=>{if(FIN.has(`${g}|${a}`))return true;const a0=addMonths(a,-3);return[...FIN.keys()].some(x=>x.startsWith(g+'|')&&+x.split('|')[1]<=a0)&&SEAS[g].some(s=>s.a<a&&s.b>a)});
      if(ok)crossStart=a;
    }
    if(crossStart!=null&&a>=crossStart){
      const a0=addMonths(a,-3),{Q,route}=scQualifiers(a0,a),rec={a,b,name:scName(a),Q,route,complete:false};
      try{seasonCup(a,b,rec);rec.complete=true}catch(e){if(!e.pending)throw e}
      SC.push(rec);
      if(rec.complete){const[w,ru]=rec.top,d=b-1;hon(w,d,`${rec.name}: Laureate`,'sc',5);hon(ru,d,`${rec.name}: runner-up`,'sc',2);EV.push({d,type:'sc',name:rec.name,top:rec.top})}
    }
    // season ends at b
    for(const g of GEN){const s=SEAS[g][SEAS[g].length-1];if(s&&s.b===b&&!s.complete&&b<=C)seasonEnd(g,s)}
  }

  // ---------------- The Masters ----------------
  const MAS=[];
  const scAt=a=>SC.find(r=>r.a===a);
  function mastersQualify(Y){ // qualifying year: Dec 1 (Y-1) to Nov 30 Y
    const tier=new Map(),order=[],rt=new Map(),when=new Map();let seasons=0;
    for(const a of [dmk(Y-1,12,1),dmk(Y,3,1),dmk(Y,6,1),dmk(Y,9,1)]){
      const b=addMonths(a,3),r=scAt(a);if(!r||!r.complete)continue;seasons++;
      const[w,ru,th,fo]=r.top;
      const ent=[[w,0,`${r.name} Laureate`],[ru,1,`${r.name} runner-up`],[th,3,`${r.name} semifinalist`],[fo,3,`${r.name} semifinalist`]];
      const elig=GEN.filter(g=>FIN.has(`${g}|${b}`));
      elig.forEach(g=>ent.push([FIN.get(`${g}|${b}`).lc[0],4,`${cupName(g)} winner`]));
      elig.forEach(g=>{const c=FIN.get(`${g}|${b}`).premChamp;if(c!=null)ent.push([c,2,`${LEAGUE_NAMES[g][0][0]} champion`])});
      let empty=0;
      for(const[i,t,lab]of ent){if(tier.has(i)){empty++;if(t<tier.get(i)){tier.set(i,t);rt.set(i,lab)}}else{tier.set(i,t);rt.set(i,lab);order.push(i);when.set(i,b)}}
      if(empty){
        const avg={};elig.forEach(g=>{const P=FIN.get(`${g}|${b}`).prem;avg[g]=P.reduce((s,i)=>s+mins(i,a,b),0)/P.length});
        const tt=elig.reduce((s,g)=>s+avg[g],0),q={},al={};elig.forEach(g=>{q[g]=empty*avg[g]/tt;al[g]=Math.floor(q[g])});
        const ex=empty-elig.reduce((s,g)=>s+al[g],0);elig.slice().sort((x,y)=>-(q[x]-al[x])+(q[y]-al[y])).slice(0,ex).forEach(g=>al[g]++);
        for(const g of elig){let c=0;for(const i of FIN.get(`${g}|${b}`).deep){if(c>=al[g])break;if(!tier.has(i)){tier.set(i,5);rt.set(i,`Extra spot, ${g}`);order.push(i);when.set(i,b);c++}}}
      }
    }
    return{order,tier,rt,when,seasons};
  }
  function catWin(x,y,a,b){let sc=0;for(const f of[mins,days,peak]){let lo=a,r=null;for(let k=0;k<80;k++){const vx=f(x,lo,b),vy=f(y,lo,b);if(vx!==vy){r=vx>vy;break}lo-=7}if(r==null)r=x<y;if(r)sc++}return sc>=2?x:y}
  if(crossStart!=null){
    let Y0=ymd(crossStart)[0]+1;while(dmk(Y0-2,12,1)<crossStart)Y0++; // first edition: a full year of Seasonal Cups behind it
    for(let Y=Y0;dmk(Y-2,12,1)<C;Y++){
      const{order,tier,rt,when,seasons}=mastersQualify(Y-1);
      const rec={year:Y,name:`The Masters ${Y}`,order,tier,route:rt,when,complete:false,rounds:[],start:dmk(Y-1,12,1),end:dmk(Y,12,1)};MAS.push(rec);
      if(seasons<4){rec.stage='Qualifying';continue}
      const lp=[dmk(Y-1,12,1),dmk(Y,2,1)];rec.lp=lp;
      if(lp[1]>C){rec.stage='League phase';continue}
      const lpm=new Map(order.map(i=>[i,[mins(i,...lp),days(i,...lp)]]));
      const scw=order.filter(i=>tier.get(i)===0);
      const rest=order.filter(i=>tier.get(i)!==0).sort((x,y)=>{const X=lpm.get(x),Yv=lpm.get(y);return(Yv[0]-X[0])||(Yv[1]-X[1])||(tier.get(x)-tier.get(y))});
      const field=scw.concat(rest.slice(0,48-scw.length));
      const seeds=field.slice().sort((x,y)=>(tier.get(x)-tier.get(y))||(lpm.get(y)[0]-lpm.get(x)[0]));rec.seeds=seeds;rec.lpRank=rest;
      const cc=cuts(dmk(Y,2,1),dmk(Y,12,1),6),W=[];for(let r=0;r<6;r++)W.push([cc[r],cc[r+1]]);
      const s=k=>seeds[k-1];rec.stage='Knockout';
      const RL=['Round 1','Round of 32','Round of 16','Quarterfinals','Semifinals','Final'];
      const playR=(pairs,ri)=>{const r={w:W[ri],label:RL[ri],kind:ri===5?'final':'ko',m:pairs.map(([x,y])=>({x,y,win:null}))};rec.rounds.push(r);if(W[ri][1]>C)return null;r.m.forEach(m=>m.win=catWin(m.x,m.y,...W[ri]));return r.m.map(m=>m.win)};
      const r1=playR(Array.from({length:16},(_,j)=>[s(17+j),s(48-j)]),0);if(!r1)continue;
      let cur=BR16.map(k=>[s(k),r1[16-k]]);let sfl=null,ri=1,done=false;
      while(ri<6){
        if(cur.length===1){const r={w:W[5],label:'Final',kind:'final',m:[{x:cur[0][0],y:cur[0][1],win:null},{x:sfl[0],y:sfl[1],win:null,third:true}]};rec.rounds.push(r);
          if(W[5][1]>C)break;const win=catWin(cur[0][0],cur[0][1],...W[5]),ru=win===cur[0][0]?cur[0][1]:cur[0][0],th=catWin(sfl[0],sfl[1],...W[5]),fo=th===sfl[0]?sfl[1]:sfl[0];
          r.m[0].win=win;r.m[1].win=th;rec.top=[win,ru,th,fo];rec.complete=true;rec.stage='Complete';done=true;break}
        const wins=playR(cur,ri);if(!wins)break;
        if(cur.length===2)sfl=cur.map(([x,y],j)=>wins[j]===x?y:x);
        cur=Array.from({length:wins.length/2},(_,j)=>[wins[2*j],wins[2*j+1]]);ri++;
      }
      if(done){const d=dmk(Y,12,1)-1;hon(rec.top[0],d,`${rec.name}: winner`,'masters',8);hon(rec.top[1],d,`${rec.name}: runner-up`,'masters',3);EV.push({d,type:'masters',name:rec.name,top:rec.top})}
    }
  }

  // ---------------- monthly and yearly awards ----------------
  const sorted=[];for(let i=0;i<n;i++)if(gi[i]>=0||gseg[i])sorted.push(i);
  const SOTM=[];
  for(let m0=dmk(...ymd(firstDay).slice(0,2),1);m0<C;m0=addMonths(m0,1)){
    const m1=addMonths(m0,1),rec={a:m0,b:m1,label:monthLabel(m0),complete:m1<=C,top:[],genre:{}};
    const key=i=>[strm(i,m0,m1),mins(i,m0,m1)];const cand=[];
    for(const i of sorted){const g=genreAt(i,Math.min(m1,C)-1);if(g<0)continue;const st=strm(i,m0,m1);if(st>0)cand.push([i,g,st,mins(i,m0,m1)])}
    cand.sort((x,y)=>(y[2]-x[2])||(y[3]-x[3])||(x[0]-y[0]));
    rec.top=cand.slice(0,3).map(c=>c[0]);
    for(const c of cand){const g=GEN[c[1]];if(rec.genre[g]==null)rec.genre[g]=c[0]}
    SOTM.push(rec);
    if(rec.complete){const d=m1-1;['Gold','Silver','Bronze'].forEach((md,j)=>{if(rec.top[j]!=null)hon(rec.top[j],d,`${md} Song of the Month, ${rec.label}`,'sotm',j===0?1:0.5)});
      for(const g of GEN)if(rec.genre[g]!=null)hon(rec.genre[g],d,`${SOTM_NAME[g]} Song of the Month, ${rec.label}`,'sotmg',0.3);
      EV.push({d,type:'sotm',label:rec.label,top:rec.top,genre:rec.genre})}
  }
  // week index: 7-day blocks from each Dec 1, the leftover days join the last block
  function weekStarts(Y){const a=dmk(Y-1,12,1),b=dmk(Y,12,1),nw=Math.floor((b-a)/7),e=[];for(let k=0;k<nw;k++)e.push(a+7*k);e.push(b);return e}
  const pmin=m=>100*m*m/(m*m+430*430),pwk=w=>100*w*w*w/(w*w*w+68*68*68);
  const weekFirst=new Array(n); // per song: sorted first-play day in each week it was played
  {const bounds=[];for(let Y=yearOfDay(firstDay);dmk(Y-1,12,1)<=C;Y++){const e=weekStarts(Y);for(let k=0;k<e.length-1;k++)bounds.push(e[k])}bounds.push(Infinity);
   for(let i=0;i<n;i++){const o=[];let wkI=-1,p=0;for(let j=start[i];j<start[i+1];j++){const d=RD[j];while(bounds[p+1]<=d)p++;if(p!==wkI){wkI=p;o.push(d)}}weekFirst[i]=o}}
  const cnt=(arr,x)=>{let lo=0,hi=arr.length;while(lo<hi){const m=(lo+hi)>>1;if(arr[m]<x)lo=m+1;else hi=m}return lo};
  const STED=[];
  for(let Y=yearOfDay(firstDay)+(ymd(firstDay)[1]===12&&ymd(firstDay)[2]===1?0:1);dmk(Y-1,12,1)<C;Y++){
    const e=weekStarts(Y),a=e[0],b=e[e.length-1],rec={year:Y,name:`The Stedefast ${Y}`,a,b,complete:b<=C,weeksPlayed:Math.max(0,e.filter(x=>x<C).length-1)};
    const wk=new Map();
    for(const i of sorted){if(genreAt(i,Math.min(b,C)-1)<0)continue;const c=cnt(weekFirst[i],b)-cnt(weekFirst[i],a);if(c)wk.set(i,c)}
    const ids=[...wk.keys()],K=new Map(ids.map(i=>[i,[-wk.get(i),-strm(i,a,b),-mins(i,a,b)]]));
    ids.sort((x,y)=>cmpArr(K.get(x),K.get(y))||(beats(x,y,a,b)?-1:1));
    rec.table=ids.slice(0,100).map(i=>[i,wk.get(i)]);STED.push(rec);
    if(rec.complete&&ids.length){const d=b-1;hon(ids[0],d,`${rec.name} (${wk.get(ids[0])} weeks)`,'sted',4);EV.push({d,type:'sted',name:rec.name,top:ids.slice(0,3),weeks:ids.slice(0,3).map(i=>wk.get(i))})}
  }

  // ---------------- prestige and rankings polls ----------------
  function prestigeAt(i,P){const m=mins(i,0,P)/60000,w=cnt(weekFirst[i],P);return{m,w,p:0.6*pmin(m)+0.4*pwk(w)}}
  const POLLS=[],HL=30;
  for(let P=addMonths(dmk(...ymd(firstDay).slice(0,2),1),1);P<=C;P=addMonths(P,1)){
    const rows=[];
    for(const i of sorted){if(first[i]>=P||genreAt(i,P-1)<0)continue;let m=0,d=0;
      for(let j=lb(i,P-365),e2=lb(i,P);j<e2;j++){const w=Math.pow(0.5,(P-1-RD[j])/HL);m+=RMS[j]*w;d+=w}
      if(m>0)rows.push([i,m,d])}
    if(!rows.length)continue;
    let mM=0,mD=0;for(const r of rows){if(r[1]>mM)mM=r[1];if(r[2]>mD)mD=r[2]}
    for(const r of rows)r.push(0.9*r[1]/mM+0.1*r[2]/mD);
    rows.sort((x,y)=>(y[3]-x[3])||(y[1]-x[1])||(x[0]-y[0]));
    const top=rows.slice(0,25),rank=new Int32Array(n);top.forEach((r,k)=>rank[r[0]]=k+1);
    const[py,pm]=ymd(P),cov=addMonths(P,-1);
    POLLS.push({d:P,label:monthLabel(cov),published:`${MON[pm-1]} 1, ${py}`,final:pm===12,year:yearOfDay(P-1),rank,top:top.map(r=>r[0]),score:new Map(top.map(r=>[r[0],Math.round(r[3]*1000)/10]))});
    EV.push({d:P-1,type:'poll',label:monthLabel(cov),final:pm===12});
  }

  // ---------------- artist competitions ----------------
  const ART=new Map();for(const i of sorted){const a=inp.artist[i],k=a.toLowerCase();if(!ART.has(k))ART.set(k,{name:a,songs:[]});ART.get(k).songs.push(i)}
  // albums: a song belongs to the album it was most often played from
  const ALB=new Map();for(const i of sorted){const al=inp.album&&inp.album[i];if(!al)continue;const k=al.toLowerCase()+'|'+inp.artist[i].toLowerCase();if(!ALB.has(k))ALB.set(k,{name:al,artist:inp.artist[i],songs:[]});ALB.get(k).songs.push(i)}
  function scoreArtists(rec,asOf){
    const{a,b,field:Q,squads}=rec,C=asOf,out={},GM=rec.group==='album'?ALB:ART;
    const c=cuts(a,b,4),songPts=new Map(),songPl=new Map(),all=[].concat(...squads.values());all.forEach(i=>{songPts.set(i,0);songPl.set(i,[])});
    const dpts=new Map(Q.map(q=>[q.k,0])),dtot=new Map(Q.map(q=>[q.k,new Float64Array(41)])),dpl=new Map(Q.map(q=>[q.k,[]]));let rdone=0;
    for(let r=0;r<4;r++){
      if(c[r+1]>C)break;rdone++;
      const order=[];for(const i of all){const v=mins(i,c[r],c[r+1]);if(v>0)order.push([v,i])}order.sort((x,y)=>y[0]-x[0]||y[1]-x[1]);
      splitPoints(order,SCALE,0,(i,v,pl)=>{songPts.set(i,songPts.get(i)+v);songPl.get(i).push(pl)});
      // Repertoire Cup: songs with 3+ streams, then 4+, 5+..., then total streams
      const vals=Q.map(q=>{const v=new Array(41).fill(0);for(const i of GM.get(q.k).songs){if(genreAt(i,c[r+1]-1)<0)continue;const s=strm(i,c[r],c[r+1]);for(let t=0;t<40;t++)if(s>=3+t)v[t]++;v[40]+=s}return[v,q.k]});
      vals.forEach(([v,k])=>{const T=dtot.get(k);v.forEach((x,j)=>T[j]+=x)});
      const ord=vals.filter(x=>x[0][0]>0).sort((x,y)=>-cmpArr(x[0],y[0]));
      let p=0;while(p<ord.length){let q=p;while(q+1<ord.length&&cmpArr(ord[q+1][0],ord[p][0])===0)q++;let s=0;for(let t=p;t<=q;t++)s+=t<SCALE.length?SCALE[t]:0;
        for(let t=p;t<=q;t++){dpts.set(ord[t][1],dpts.get(ord[t][1])+s/(q-p+1));dpl.get(ord[t][1]).push(p+1)}p=q+1}
    }
    out.rounds=rdone;
    const at=new Map(Q.map(q=>[q.k,squads.get(q.k).reduce((s,i)=>s+songPts.get(i),0)])),am=new Map(Q.map(q=>[q.k,squads.get(q.k).reduce((s,i)=>s+mins(i,a,Math.min(b,C)),0)]));
    const apl=new Map(Q.map(q=>{const cnt_=new Int16Array(50);squads.get(q.k).forEach(i=>songPl.get(i).forEach(p=>cnt_[p]++));return[q.k,cnt_]}));
    out.royale=Q.map(q=>q.k).sort((x,y)=>(at.get(y)-at.get(x))||(()=>{const X=apl.get(x),Y=apl.get(y);for(let p=1;p<50;p++)if(X[p]!==Y[p])return Y[p]-X[p];return 0})()||(am.get(y)-am.get(x)));
    out.royalePts=at;out.songPts=songPts;
    out.repertoire=Q.map(q=>q.k).sort((x,y)=>(dpts.get(y)-dpts.get(x))||-cmpArr(Array.from(dtot.get(x)),Array.from(dtot.get(y))));
    out.repPts=dpts;out.repCount=new Map(Q.map(q=>[q.k,dtot.get(q.k)[0]]));
    out.topSong=all.slice().sort((x,y)=>(songPts.get(y)-songPts.get(x))||(mins(y,a,b)-mins(x,a,b)))[0];
    return out;
  }
  const groupMin=(ar,x,y)=>ar.songs.reduce((s,i)=>s+(genreAt(i,y-1)>=0?mins(i,x,y):0),0);
  function squadComps(GM,group){
    const out=[];
    for(let a=addMonths(S0,3);a<C;a=addMonths(a,3)){
      const b=addMonths(a,3),pa=addMonths(a,-3),rec={a,b,label:seasonLabel(a,3),complete:b<=C,group};
      // albums need 3 songs played last season to field a squad (this leaves singles out)
      const ok=group==='album'?ar=>ar.songs.filter(i=>genreAt(i,a-1)>=0&&mins(i,pa,a)>0).length>=3:()=>true;
      // qualification: best single month of the previous season, one spot each
      const ent=[];for(const[k,ar]of GM){if(!ok(ar))continue;for(let m0=pa;m0<a;m0=addMonths(m0,1)){const v=groupMin(ar,m0,addMonths(m0,1));if(v>0)ent.push([v,k,m0])}}
      ent.sort((x,y)=>(y[0]-x[0])||(x[1]<y[1]?-1:1));const Q=[],seen=new Set();
      for(const[v,k,m0]of ent){if(seen.has(k))continue;seen.add(k);Q.push({k,name:GM.get(k).name,month:m0,ms:v});if(Q.length===16)break}
      rec.field=Q;if(Q.length<16)continue;
      // squads: 80% volume + 20% trajectory over the previous season
      const pc=cuts(pa,a,4);const squads=new Map();
      for(const q of Q){const sg=GM.get(q.k).songs.filter(i=>genreAt(i,a-1)>=0&&mins(i,pa,a)>0);
        const vol=new Map(sg.map(i=>[i,mins(i,pa,a)])),tr=new Map(sg.map(i=>[i,mins(i,pc[3],pc[4])]));
        const mv=Math.max(...vol.values()),mt=Math.max(0,...tr.values());
        const sc=new Map(sg.map(i=>[i,0.8*vol.get(i)/mv+0.2*(mt>0?tr.get(i)/mt:0)]));
        squads.set(q.k,sg.sort((x,y)=>(sc.get(y)-sc.get(x))||(vol.get(y)-vol.get(x))||(x-y)).slice(0,3))}
      rec.squads=squads;Object.assign(rec,scoreArtists(rec,C));
      out.push(rec);
      if(rec.complete){const d=b-1;
        if(group==='album'){EV.push({d,type:'album',label:rec.label,royale:rec.royale[0]});rec.squads.get(rec.royale[0]).forEach(i=>hon(i,d,`The Album Royale ${rec.label}: champion squad`,'alsq',0.2))}
        else{EV.push({d,type:'artist',label:rec.label,royale:rec.royale[0],repertoire:rec.repertoire[0],topSong:rec.topSong});
          hon(rec.topSong,d,`The Artiste Royale ${rec.label}: top song`,'ar',0.5);rec.squads.get(rec.royale[0]).forEach(i=>hon(i,d,`The Artiste Royale ${rec.label}: champion squad`,'arsq',0.2))}}
    }
    return out;
  }
  const AC=squadComps(ART,'artist'),ALR=squadComps(ALB,'album');
  // Album of the Month: streams that month per song you've ever played from the album (7 songs or more)
  function albumMonth(m0,m1){
    const e=Math.min(m1,C),rows=[];
    for(const[k,al]of ALB){let nS=0,st=0,ms=0;for(const i of al.songs){if(first[i]>=e||genreAt(i,e-1)<0)continue;nS++;st+=strm(i,m0,e);ms+=mins(i,m0,e)}
      if(nS>=7&&st>0)rows.push({k,name:al.name,artist:al.artist,n:nS,streams:st,ms,score:st/nS})}
    rows.sort((x,y)=>(y.score-x.score)||(y.streams-x.streams)||(y.ms-x.ms)||(x.k<y.k?-1:1));
    return rows;
  }
  const AOTM=[];
  for(let m0=dmk(...ymd(firstDay).slice(0,2),1);m0<C;m0=addMonths(m0,1)){const m1=addMonths(m0,1),t=albumMonth(m0,m1);
    const rec={a:m0,b:m1,label:monthLabel(m0),complete:m1<=C,table:t.slice(0,10)};AOTM.push(rec);
    if(rec.complete&&t.length)EV.push({d:m1-1,type:'aotm',label:rec.label,k:t[0].k,name:t[0].name,artist:t[0].artist})}
  const AOTY=[];
  for(let Y=yearOfDay(firstDay)+1;dmk(Y-1,12,1)<C;Y++){const a=dmk(Y-1,12,1),b=dmk(Y,12,1);
    const t=[...ART].map(([k,ar])=>[k,ar.songs.reduce((s,i)=>s+(genreAt(i,Math.min(b,C)-1)>=0?strm(i,a,b):0),0)]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]);
    AOTY.push({year:Y,complete:b<=C,table:t.slice(0,25).map(([k,v])=>({k,name:ART.get(k).name,streams:v}))});
    if(b<=C&&t.length)EV.push({d:b-1,type:'aoty',year:Y,name:ART.get(t[0][0]).name,streams:t[0][1]})}

  EV.sort((x,y)=>x.d-y.d);
  return{GEN,SETUP,LEAGUE_NAMES,LETTER,SOTM_NAME,cupName,LAUNCH,S0,C,firstDay,crossStart,SEAS,FIN,SC,MAS,SOTM,STED,POLLS,AC,AOTY,EV,HON,ART,ALB,ALR,AOTM,
    fn:{mins,strm,days,peak,lastplay,playLeague,prestigeAt,genreAt,cuts,first,scoreArtists,albumMonth,weeks:(i,a,b)=>cnt(weekFirst[i],b)-cnt(weekFirst[i],a),sorted,rankByMins},dates:{dmk,ymd,addMonths,iso,monthLabel,seasonLabel,yearOfDay}};
}

const RULES_VERSION='2026.12.11';
const RULES_CHANGES=['New: The Album Royale, The Artiste Royale\'s squad format with albums instead of artists.','New: Album of the Month, won by the most plays per song for albums with 7 or more songs played.','Premier leagues now show a Closeness score from 0 to 100: how evenly the minutes were shared.'];
// League Cup stages before the knockout bracket, and who joins at each one
const LC_PLAN={'Christian':[['Preliminary','Bottom 12 of the Third tier'],['Round 2','Rest of the Third tier'],['Round 3','Second tier']],'Country':[['Heats','Third and Fourth tiers'],['Round 2',''],['Round 3','Second tier']],'Folk/Indie':[['Heats','Third and Fourth tiers'],['Round 2',''],['Round 3','Second tier']],'Country Folk':[['Round 1','Third tier'],['Round 2','Second tier'],['Round 3','']],'Instrumental':[['Round 1','Third tier'],['Round 2','Second tier'],['Round 3','']],'Pop':[['Heats','Third and Fourth tiers'],['Round 2','Second tier']],'Reflective Pop':[['Heats','Third tier (all but each league\'s top two)'],['Round 2',''],['Round 3','Second tier and the Third tier\'s top two']],'Soundtrack':[['Heats','Third tier'],['Round 2','Second tier']],'Worship':[['Heats','Third and Fourth tiers'],['Round 2',''],['Round 3','Second tier']]};
const LC_ROUNDS=g=>({'Country Folk':7,'Instrumental':7,'Pop':7,'Soundtrack':7}[g]||8);
const API={RULES_VERSION,RULES_CHANGES,LC_PLAN,LC_ROUNDS,run,GEN,SETUP,PRC,LEAGUE_NAMES,LETTER,SOTM_NAME,cupName,dmk,ymd,addMonths,iso,monthLabel,seasonLabel,yearOfDay,cuts,crc32,MT};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SLEngine=API;
})(typeof window!=='undefined'?window:globalThis);
