/* Song League — stage 1: import your Spotify Extended Streaming History and sort songs into genres.
   Everything stays in this browser (IndexedDB). Nothing is uploaded anywhere. */
'use strict';

// ---------- constants ----------
const PADKEY=[7,8,9,4,5,6,1,2,3];// screen order → number-pad key (top row 7 8 9)
const GENRES=['Christian','Worship','Soundtrack','Instrumental','Pop','Reflective Pop','Country','Country Folk','Folk/Indie'];
const GCOL={'Christian':'#b08a2e','Worship':'#6f56b0','Soundtrack':'#2f5f9e','Instrumental':'#2a8579','Pop':'#c4507f','Reflective Pop':'#5f7bc9','Country':'#b05a2c','Country Folk':'#7d6140','Folk/Indie':'#4d7d3a'};
const GICON={
  'Christian':'M10.5 2h3v6h5.5v3h-5.5v11h-3V11H5V8h5.5z',
  'Worship':'M3 13c3 0 5-1 7-4 1-2 3-4 6-4l3 1-2 1c1 3-1 7-5 9l-3 4-1-3c-2 0-4-1-5-4z',
  'Soundtrack':'M3 4h18v16H3z M5 6v2h2V6z M5 10v2h2v-2z M5 14v2h2v-2z M17 6v2h2V6z M17 10v2h2v-2z M17 14v2h2v-2z M9 7v10h6V7z',
  'Instrumental':'M2 5h20v14H2z M6 5v8h1.6V5z M10.2 5v8h1.6V5z M14.4 5v8H16V5z',
  'Pop':'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z',
  'Reflective Pop':'M15 2a10 10 0 1 0 7 15A8 8 0 0 1 15 2z',
  'Country':'M19 2l3 3-3 1-5 5 1 1c1 4-3 9-8 9-3 0-5-2-5-5 0-5 5-9 9-8l1 1 5-5z',
  'Country Folk':'M1 21L9 7l4 6 3-4 7 12z',
  'Folk/Indie':'M20 4C10 4 4 9 4 16c0 2 1 4 2 4 1-6 5-10 10-12-4 3-7 7-8 12 9 0 12-7 12-16z'
};
const MIN_STREAM_MS=30000, SORT_LIFETIME_MIN=30, SORT_MONTH_MIN=10, TZ='America/New_York';
const DAY_BASE=32768; // song key packing: song*DAY_BASE+day (days since 1970)

const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtN=n=>Math.round(n).toLocaleString('en-US');
const dayToDate=d=>new Date(d*86400000);
const fmtDay=d=>dayToDate(d).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});
const genreIcon=(g,size=18,fill='#fff')=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${GICON[g]||''}" fill="${fill}" fill-rule="evenodd"/></svg>`;
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),2800)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// Same song = title + artist, with "Remastered" tags merged into the original.
function normTitle(t){
  t=String(t).toLowerCase().trim();
  t=t.replace(/\s*[-–]\s*(\d{4}\s+)?remaster(ed)?(\s+\d{4})?(\s+version)?\s*$/,'');
  t=t.replace(/\s*[\(\[](\d{4}\s+)?remaster(ed)?(\s+\d{4})?(\s+version)?[\)\]]\s*$/,'');
  return t.trim();
}
const songKey=(t,a)=>normTitle(t)+'|'+String(a).trim().toLowerCase();

// ---------- storage (IndexedDB, this browser only) ----------
const DB={
  db:null,
  open(){return new Promise((res,rej)=>{const r=indexedDB.open('song-league',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv')};r.onsuccess=()=>{this.db=r.result;res()};r.onerror=()=>rej(r.error)})},
  req(mode,fn){return new Promise((res,rej)=>{const tx=this.db.transaction('kv',mode);const st=tx.objectStore('kv');const r=fn(st);tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)})},
  get(k){return this.req('readonly',s=>s.get(k))},
  set(k,v){return this.req('readwrite',s=>s.put(v,k))},
  clear(){return this.req('readwrite',s=>s.clear())}
};

// ---------- state ----------
// Raw songs come straight from Spotify's export (one per title + artist). You can link them:
//  merges   rawKey -> rootKey  (counted as one song; the root's name is shown)
//  versions groupId -> [rawKeys]  (alternate versions: counted separately, tagged together)
//  reviewed baseTitle -> signature of the songs you've already looked at as possible matches
const ST={meta:null,songs:[],daily:null,sorts:{},artistDefaults:{},skipped:{},merges:{},versions:{},reviewed:{},freeze:{},replay:null,prefs:{},undo:[]};
// freeze: what the league looked like when you last viewed it, so later changes only apply going forward
const KEYS=['meta','songs','daily','sorts','artistDefaults','skipped','merges','versions','reviewed','freeze','replay','prefs'];
let D={};

async function loadAll(){
  await DB.open();
  const v=await Promise.all(KEYS.map(k=>DB.get(k)));
  KEYS.forEach((k,i)=>{ST[k]=v[i]||(k==='meta'||k==='replay'?null:k==='songs'?[]:k==='daily'?null:{})});
  if(ST.daily&&!ST.daily.ms&&ST.daily.min){ST.daily.ms=Float64Array.from(ST.daily.min,x=>Math.round(x*60000));delete ST.daily.min;DB.set('daily',ST.daily)}
  derive();
}
let saveT={};
const RESULT_KEYS=new Set(['sorts','artistDefaults','merges','daily','songs']);
const SYNC_KEYS=new Set(['meta','songs','daily','sorts','artistDefaults','skipped','merges','versions','reviewed','freeze','replay','prefs']);
function saveSoon(k){if(RESULT_KEYS.has(k)&&window.LG)LG.R=null;if(SYNC_KEYS.has(k))try{localStorage.setItem('sl_dirty',String(Date.now()))}catch(e){}clearTimeout(saveT[k]);saveT[k]=setTimeout(()=>DB.set(k,ST[k]).catch(()=>toast('Could not save. Is storage full?')),250)}
const titleOf=k=>k.slice(0,k.lastIndexOf('|'));
// Looser title for spotting possible matches: drops (feat. …), [Live], " - Acoustic" and the like.
function baseTitle(t){let x=normTitle(t).replace(/[’‘]/g,"'");x=x.replace(/\s*[\(\[][^\)\]]*[\)\]]/g,'');x=x.split(' - ')[0];return x.replace(/\s+/g,' ').trim()||normTitle(t)}

function rootOf(k){let r=k,n=0;while(ST.merges[r]&&n++<20)r=ST.merges[r];return r}
function derive(){
  const idx=new Map();ST.songs.forEach((s,i)=>idx.set(s.k,i));
  // effective songs
  const groups=new Map();
  ST.songs.forEach((s,i)=>{let r=rootOf(s.k);if(!idx.has(r))r=s.k;let g=groups.get(r);if(!g)groups.set(r,g=[]);g.push(i)});
  const eff=[],byKey=new Map(),rawEff=new Int32Array(ST.songs.length);
  for(const[r,mem]of groups){
    mem.sort((a,b)=>(ST.songs[a].k===r?-1:ST.songs[b].k===r?1:ST.songs[b].min-ST.songs[a].min));
    const R=ST.songs[idx.get(r)]||ST.songs[mem[0]];
    const e={k:R.k,t:R.t,a:R.a,u:R.u,min:0,st:0,f:R.f,l:R.l,mm:R.mm,members:mem.map(i=>ST.songs[i].k)};
    let best=-1;
    for(const i of mem){const s=ST.songs[i];e.min+=s.min;e.st+=s.st;if(s.f<e.f)e.f=s.f;if(s.l>e.l)e.l=s.l;if(s.min>best&&s.u){best=s.min;e.u=s.u}}
    const ei=eff.length;eff.push(e);byKey.set(e.k,e);for(const i of mem)rawEff[i]=ei;
  }
  // monthly peak for merged songs (needed for the sorting threshold)
  if(ST.daily&&eff.some(e=>e.members.length>1)){
    const multi=new Set(eff.map((e,i)=>e.members.length>1?i:-1).filter(i=>i>=0)),mon=new Map(),d=ST.daily;
    for(let j=0;j<d.song.length;j++){const ei=rawEff[d.song[j]];if(!multi.has(ei))continue;const dt=dayToDate(d.day[j]);const mk=ei*10000+(dt.getUTCFullYear()-2000)*12+dt.getUTCMonth();mon.set(mk,(mon.get(mk)||0)+d.ms[j]/60000)}
    for(const ei of multi)eff[ei].mm=0;
    for(const[mk,m]of mon){const e=eff[Math.floor(mk/10000)];if(m>e.mm)e.mm=m}
  }
  // titles shared by different artists (raw)
  const arts={};ST.songs.forEach(s=>{const t=titleOf(s.k);(arts[t]=arts[t]||new Set()).add(s.a.toLowerCase())});
  const shared=new Set();for(const t in arts)if(arts[t].size>1)shared.add(t);
  // alternate-version groups, by effective song
  const verOf=new Map();
  for(const[gid,ks]of Object.entries(ST.versions)){const roots=[...new Set(ks.map(k=>byKey.has(rootOf(k))?rootOf(k):k).filter(k=>byKey.has(k)))];for(const r of roots)verOf.set(r,{gid,roots})}
  const byArtist={},byBase=new Map();
  eff.forEach((e,i)=>{(byArtist[e.a.toLowerCase()]=byArtist[e.a.toLowerCase()]||[]).push(i);const b=baseTitle(e.t);let l=byBase.get(b);if(!l)byBase.set(b,l=[]);l.push(i)});
  D={eff,byKey,shared,byArtist,byBase,verOf,rawEff};
  if(window.LG)LG.R=null;
}
function ownSort(e){if(ST.sorts[e.k])return ST.sorts[e.k];for(const k of e.members)if(ST.sorts[k])return ST.sorts[k];return null}
// Genre order: your sort → artist default → Unsorted. A title shared with another artist's song never falls back to the artist default.
function sortSource(e){
  if(ownSort(e))return'yours';
  if(e.members.some(k=>D.shared.has(titleOf(k))))return'shared';
  if(ST.artistDefaults[e.a.toLowerCase()])return'artist';
  return'none';
}
function genreOf(e){const src=sortSource(e);return src==='yours'?ownSort(e):src==='artist'?ST.artistDefaults[e.a.toLowerCase()]:null}
const eligible=e=>e.min>=SORT_LIFETIME_MIN||e.mm>=SORT_MONTH_MIN;
function backlog(){
  const b=D.eff.filter(e=>eligible(e)&&!genreOf(e));
  b.sort((x,y)=>(ST.skipped[x.k]?1:0)-(ST.skipped[y.k]?1:0)||y.min-x.min);
  return b;
}
function suggest(e){
  const ids=D.byArtist[e.a.toLowerCase()]||[],cnt={},mins={};
  for(const i of ids){const o=D.eff[i];if(o===e)continue;const g=genreOf(o);if(g){cnt[g]=(cnt[g]||0)+1;mins[g]=(mins[g]||0)+o.min}}
  const best=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||mins[b]-mins[a])[0];
  if(best)return{g:best,why:`${cnt[best]} of ${e.a}'s other sorted songs ${cnt[best]===1?'is':'are'} ${best}`};
  const ad=ST.artistDefaults[e.a.toLowerCase()];
  if(ad)return{g:ad,why:`${e.a}'s default genre`};
  return null;
}

// ---------- possible matches ----------
// A group of songs whose titles match once tags like (Live) or - Acoustic are dropped, where at least one
// needs sorting. Songs under 10 minutes are left out unless they need sorting themselves.
function matchGroups(){
  const out=[];
  for(const[b,list]of D.byBase){
    if(list.length<2)continue;
    const mem=list.map(i=>D.eff[i]).filter(e=>e.min>=10||eligible(e));
    if(mem.length<2)continue;
    if(!mem.some(e=>eligible(e)&&!genreOf(e)))continue;
    const sig=mem.flatMap(e=>e.members).sort().join('\n');
    const rev=ST.reviewed[b];
    if(rev){const seen=new Set(rev.split('\n'));if(mem.every(e=>e.members.every(k=>seen.has(k))))continue}
    mem.sort((x,y)=>y.min-x.min);
    out.push({b,mem,sig});
  }
  out.sort((x,y)=>y.mem[0].min-x.mem[0].min);
  return out;
}
function snapshot(){return{t:'snap',merges:{...ST.merges},versions:JSON.parse(JSON.stringify(ST.versions)),sorts:{...ST.sorts},skipped:{...ST.skipped},reviewed:{...ST.reviewed}}}
function pushUndo(u){ST.undo.push(u);if(ST.undo.length>200)ST.undo.shift()}
function saveLinks(){['merges','versions','sorts','skipped','reviewed'].forEach(saveSoon)}
// Treat several songs as one. The most-played one gives its name and stays the main ID.
function mergeSongs(keys){
  const es=[...new Set(keys.map(k=>rootOf(k)))].map(k=>D.byKey.get(k)).filter(Boolean);
  if(es.length<2)return false;
  pushUndo(snapshot());
  es.sort((x,y)=>y.min-x.min);const T=es[0];
  let sort=ownSort(T);
  for(const e of es.slice(1)){
    if(!sort)sort=ownSort(e);
    for(const k of e.members){ST.merges[k]=T.k}
    if(ST.skipped[e.k])delete ST.skipped[e.k];
  }
  delete ST.merges[T.k];
  if(sort&&!ST.sorts[T.k])ST.sorts[T.k]=sort;
  tidyVersions();saveLinks();derive();return true;
}
// Alternate versions: each keeps its own stats; they're tagged as one family.
function versionSongs(keys){
  const roots=[...new Set(keys.map(k=>rootOf(k)))];if(roots.length<2)return false;
  pushUndo(snapshot());
  const gids=new Set();for(const r of roots){const v=D.verOf.get(r);if(v)gids.add(v.gid)}
  const all=new Set(roots);for(const g of gids)for(const k of ST.versions[g])all.add(rootOf(k));
  for(const g of gids)delete ST.versions[g];
  ST.versions['v'+Date.now().toString(36)]=[...all];
  tidyVersions();saveLinks();derive();return true;
}
// Undo any links: merged IDs become separate songs again, and the song leaves its version family.
function unlinkSong(k){
  const r=rootOf(k),e=D.byKey.get(r);if(!e)return;
  pushUndo(snapshot());
  const sort=ownSort(e);
  for(const m of e.members){delete ST.merges[m];if(sort&&!ST.sorts[m])ST.sorts[m]=sort}
  for(const[g,ks]of Object.entries(ST.versions)){ST.versions[g]=ks.filter(x=>rootOf(x)!==r&&!e.members.includes(x))}
  tidyVersions();saveLinks();derive();
}
function tidyVersions(){for(const[g,ks]of Object.entries(ST.versions)){const u=[...new Set(ks.map(rootOf))];if(u.length<2)delete ST.versions[g];else ST.versions[g]=u}}
function linkLabel(e){
  const bits=[];
  if(e.members.length>1)bits.push(`counted as one with ${e.members.length-1} other ID${e.members.length>2?'s':''}`);
  const v=D.verOf.get(e.k);if(v)bits.push(`${v.roots.length-1} alternate version${v.roots.length>2?'s':''}`);
  return bits.join(' · ');
}

// ---------- import ----------
let jszipP=null;
function loadJSZip(){if(window.JSZip)return Promise.resolve(window.JSZip);if(!jszipP)jszipP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';s.onload=()=>res(window.JSZip);s.onerror=()=>rej(new Error('Could not load the zip reader. Check your connection, or unzip the file and choose the JSON files instead.'));document.head.appendChild(s)});return jszipP}
const dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
const hourCache=new Map();
function easternDay(ts){ // Eastern time zone offsets are whole hours, so the date only changes on the hour
  const h=ts.slice(0,13);let d=hourCache.get(h);
  if(d===undefined){const p=dayFmt.format(new Date(h+':00:00Z')).split('-');d=Date.UTC(+p[0],+p[1]-1,+p[2])/86400000;hourCache.set(h,d)}
  return d;
}
async function importFiles(files,progress){
  const entries=[];
  for(const f of files){
    if(/\.zip$/i.test(f.name)){
      progress('Opening the zip…',0);
      const JSZip=await loadJSZip();const z=await JSZip.loadAsync(f);
      z.forEach((p,e)=>{if(!e.dir&&/Streaming_History_Audio[^/]*\.json$/i.test(p))entries.push({name:p.split('/').pop(),get:()=>e.async('string')})});
    }else if(/\.json$/i.test(f.name)&&!/video/i.test(f.name))entries.push({name:f.name,get:()=>f.text()});
  }
  if(!entries.length)throw new Error('No listening files found. Choose the zip from Spotify, or the files named Streaming_History_Audio_….json inside it.');
  entries.sort((a,b)=>a.name.localeCompare(b.name));
  const idx=new Map(),songs=[],uriCount=[],alCount=[],agg=new Map(),month=new Map(),seen=new Set();
  let plays=0,short=0,noMeta=0,minDay=1e9,maxDay=0;
  for(let fi=0;fi<entries.length;fi++){
    progress(`Reading ${entries[fi].name}`,fi/entries.length);
    await sleep(0);
    let arr;try{arr=JSON.parse(await entries[fi].get())}catch(e){throw new Error(`${entries[fi].name} isn't valid JSON.`)}
    if(!Array.isArray(arr))continue;
    for(const p of arr){
      const t=p.master_metadata_track_name,a=p.master_metadata_album_artist_name,ms=+p.ms_played||0,ts=p.ts;
      if(!t||!a||!ts){noMeta++;continue}
      if(ms<MIN_STREAM_MS){short++;continue}
      const uri=p.spotify_track_uri||'';
      const dk=ts+'|'+uri;if(seen.has(dk))continue;seen.add(dk);
      const k=songKey(t,a);let i=idx.get(k);
      if(i===undefined){i=songs.length;idx.set(k,i);songs.push({k,t,a,u:'',al:'',min:0,st:0,f:'',l:'',mm:0});uriCount.push(new Map());alCount.push(new Map())}
      const day=easternDay(ts);
      if(uri){const uc=uriCount[i];uc.set(uri,(uc.get(uri)||0)+1)}
      const al=p.master_metadata_album_album_name;if(al){const ac=alCount[i];ac.set(al,(ac.get(al)||0)+1)}
      const key=i*DAY_BASE+day,v=agg.get(key);if(v){v[0]+=ms;v[1]++}else agg.set(key,[ms,1]);
      plays++;
    }
  }
  if(!plays)throw new Error('These files have no plays of 30 seconds or more.');
  progress('Organizing your history…',.97);await sleep(0);
  // Days you've already seen results for stay exactly as they were, so past results never change.
  const thru=ST.freeze&&ST.freeze.seen,old=ST.daily;
  if(thru!=null&&old&&old.ms){
    for(const k of [...agg.keys()])if(k%DAY_BASE<=thru)agg.delete(k);
    for(let j=0;j<old.song.length;j++){if(old.day[j]>thru)continue;const o=ST.songs[old.song[j]];let i=idx.get(o.k);
      if(i===undefined){i=songs.length;idx.set(o.k,i);songs.push({k:o.k,t:o.t,a:o.a,u:o.u,al:o.al||'',min:0,st:0,f:'',l:'',mm:0});uriCount.push(new Map());alCount.push(new Map())}
      agg.set(i*DAY_BASE+old.day[j],[old.ms[j],old.st[j]])}
  }
  const keys=[...agg.keys()].sort((a,b)=>a-b),n=keys.length;
  const daily={song:new Int32Array(n),day:new Int32Array(n),ms:new Float64Array(n),st:new Uint16Array(n)};
  plays=0;
  keys.forEach((k,j)=>{const v=agg.get(k),i=Math.floor(k/DAY_BASE),day=k%DAY_BASE;daily.song[j]=i;daily.day[j]=day;daily.ms[j]=v[0];daily.st[j]=Math.min(65535,v[1]);
    const s=songs[i],iso=dayToDate(day).toISOString().slice(0,10);s.min+=v[0]/60000;s.st+=v[1];plays+=v[1];if(!s.f||iso<s.f)s.f=iso;if(!s.l||iso>s.l)s.l=iso;
    if(day<minDay)minDay=day;if(day>maxDay)maxDay=day;const dt=dayToDate(day),mk=i*10000+(dt.getUTCFullYear()-2000)*12+dt.getUTCMonth();month.set(mk,(month.get(mk)||0)+v[0]/60000)});
  for(const[mk,m]of month){const s=songs[Math.floor(mk/10000)];if(m>s.mm)s.mm=m}
  songs.forEach((s,i)=>{let best=s.u||'',bc=-1;for(const[u,c]of uriCount[i])if(c>bc){bc=c;best=u}s.u=best;let ba=s.al||'',bn=-1;for(const[u,c]of alCount[i])if(c>bn){bn=c;ba=u}s.al=ba;s.min=Math.round(s.min*100)/100;s.mm=Math.round(s.mm*100)/100});
  const prev=ST.meta;
  const prevLast=prev?prev.lastDay:null;
  const newPlays=prevLast==null?plays:keys.reduce((c,k,j)=>c+(daily.day[j]>prevLast?daily.st[j]:0),0);
  const oldKeys=new Set(ST.songs.map(s=>s.k));
  const meta={importedAt:Date.now(),firstDay:minDay,lastDay:maxDay,plays,short,files:entries.length,prevLastDay:prevLast,prevImportedAt:prev?prev.importedAt:null,
    newPlays,newSongs:prev?songs.filter(s=>!oldKeys.has(s.k)).length:songs.length};
  ST.meta=meta;ST.songs=songs;ST.daily=daily;derive();
  progress('Saving…',.99);
  await DB.set('songs',songs);await DB.set('daily',daily);await DB.set('meta',meta);
  return meta;
}

// ---------- sorting files ----------
function mergeSorts(obj,{overwrite=false}={}){
  let added=0,ad=0;
  if(obj.songSorts)for(const[k,g]of Object.entries(obj.songSorts)){if(!GENRES.includes(g))continue;if(overwrite||!ST.sorts[k]){if(ST.sorts[k]!==g)added++;ST.sorts[k]=g}}
  if(obj.artistDefaults)for(const[a,g]of Object.entries(obj.artistDefaults)){if(!GENRES.includes(g))continue;const k=a.toLowerCase();if(overwrite||!ST.artistDefaults[k]){if(ST.artistDefaults[k]!==g)ad++;ST.artistDefaults[k]=g}}
  return{added,ad};
}
function download(name,text){
  const b=new Blob([text],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
}
function backupJSON(){return JSON.stringify({kind:'song-league-backup',version:2,saved:new Date().toISOString(),songSorts:ST.sorts,artistDefaults:ST.artistDefaults,skipped:Object.keys(ST.skipped),merges:ST.merges,versions:ST.versions,reviewed:ST.reviewed,freeze:ST.freeze,prefs:ST.prefs},null,1)}
function readJSONFile(f){return f.text().then(t=>JSON.parse(t))}

// ---------- screens ----------
let route='home';
const SCREENS={};
const RESULT_PAGES=new Set(['league','replay','cup','seasonal','masters','awards','rankings','song','artist','records','trophies','honours']);
function go(r){if(r!==route||r==='sort'||r==='match'){route=r;location.hash=r}render()}
window.addEventListener('hashchange',()=>{const r=location.hash.slice(1)||'home';if(r!==route){route=r;render();window.scrollTo(0,0)}});
const page=()=>route.split('/')[0];
const param=()=>{const i=route.indexOf('/');return i<0?'':decodeURIComponent(route.slice(i+1))};
const NAVOF={league:'leagues',replay:'leagues',cup:'cups',seasonal:'cups',masters:'cups',awards:'awards',honours:'awards',rankings:'rankings',records:'more',trophies:'more',song:'more',artist:'more',sort:'more',match:'more',library:'more',settings:'more',import:'more',arrived:'more'};
function setNav(){const cur=NAVOF[page()]||'';document.querySelectorAll('.nav [data-dd]').forEach(d=>d.querySelector('.ddb').setAttribute('aria-current',d.dataset.dd===cur?'page':'false'));document.querySelectorAll('.nav [data-nav]').forEach(b=>b.setAttribute('aria-current',b.dataset.nav===cur?'page':'false'));if(window.closeMenus)closeMenus()}
function render(){
  setNav();
  const m=$('#main');
  if(route!=='sort')SORT.mounted=false;
  if(route!=='match')MATCH.mounted=false;
  const pg=page();
  if(!LG.R&&ST.meta&&ST.daily&&(RESULT_PAGES.has(pg)||((pg==='home'||pg==='sort')&&!backlog().length&&unseen()))&&!backlog().length){
    m.innerHTML=`<div class="card loading"><h3>Working out the results…</h3><div class="bar"><i></i></div><p class="note">Replaying every season from your history. This takes a moment.</p></div>`;
    setTimeout(()=>{try{results()}catch(e){console.error(e);m.innerHTML=`<div class="card"><h3>Something went wrong working out the results</h3><p class="note">${esc(e.message)}</p></div>`;return}render()},40);return;
  }
  document.body.classList.remove('past');if(window.LG)LG.PD=null;m.classList.toggle('wide',RESULT_PAGES.has(pg));
  (SCREENS[pg]||homeScreen)(m);
  m.classList.remove('enter','go-next','go-prev');void m.offsetWidth;m.classList.add(window.LG&&LG.dir?'go-'+LG.dir:'enter');if(window.LG)LG.dir=null;
  m.focus({preventScroll:true});
  if(window.drawTimeline)drawTimeline();
}
function genreTotals(){const t={},u={min:0};for(const e of D.eff){const g=genreOf(e);if(g)t[g]=(t[g]||0)+e.min;else u.min+=e.min}return{t,u}}
const gname=g=>g==='Folk/Indie'?'Folk':g;
const tagHtml=g=>g?`<span class="tag" style="background:${GCOL[g]}">${esc(gname(g))}</span>`:`<span class="tag none">No genre</span>`;

const ghPendingCard=()=>GH.pending?`<div class="card ghpend"><p class="kicker">Saves on GitHub</p><h3 style="margin:4px 0 6px">A newer save from ${esc(GH.label(GH.pending.name))}</h3><p class="note" style="margin-bottom:12px">This device has changes made since then. Loading the save replaces everything on this device with it.</p><div class="row"><button type="button" class="btn brass" data-act="ghPull">Load the newer save</button><button type="button" class="btn ghost" data-act="ghKeep">Keep this device's</button></div></div>`:'';
function homeScreen(m){
  if(!ST.meta){const sy=GH.sync();
    m.innerHTML=`<div><p class="kicker">Welcome</p><h1>Your songs, as a league</h1><p class="lede" style="margin-top:8px">Every song is a team. To begin, bring in your Spotify listening history, then sort your songs into the nine genres.</p></div>${ghPendingCard()}${sy.name&&Object.keys(ST.sorts||{}).length?`<div class="card ghpend"><p class="kicker">Saves on GitHub</p><p class="note">Your save from <b>${esc(GH.label(sy.name))}</b> is loaded: ${fmtN(Object.keys(ST.sorts).length)} sorts, links and settled history. Import your Spotify zip and everything picks up where you left off.</p></div>`:''}
    <div class="card"><h3>1. Import your Extended Streaming History</h3><p class="note" style="margin:6px 0 12px">The zip Spotify emails you. Everything stays in this browser.</p><button type="button" class="btn" data-go="import">Import</button></div>
    <div class="card quiet"><h3>2. Check possible matches</h3><p class="note" style="margin-top:6px">Decide whether look-alike songs (a live version, a remix) are the same song, alternate versions or separate songs.</p></div>
    <div class="card quiet"><h3>3. Sort what's left</h3><p class="note" style="margin-top:6px">One song at a time, with a player so you can hear it.</p></div>`;
    return;
  }
  const M=ST.meta,mg=matchGroups(),bl=backlog(),sorted=D.eff.filter(e=>genreOf(e)).length,{t,u}=genreTotals(),tot=Object.values(t).reduce((a,b)=>a+b,0)+u.min;
  const last=new Date(M.importedAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const todo=mg.length?`<div class="card" style="border-color:var(--brass)"><p class="kicker" style="color:var(--accent)">Step 1 of 2</p><h2 style="margin:4px 0 6px">${fmtN(mg.length)} possible match${mg.length===1?'':'es'} to check</h2><p class="note" style="margin-bottom:12px">Look-alike songs among the ones you're about to sort. Decide what's the same song, what's an alternate version and what's separate. Then sort.</p><div class="row"><button type="button" class="btn brass" data-go="match">Check matches</button>${bl.length?`<button type="button" class="btn ghost" data-go="sort">Skip to sorting</button>`:''}</div></div>`
    :bl.length?`<div class="card" style="border-color:var(--brass)"><p class="kicker" style="color:var(--accent)">Sorting comes first</p><h2 style="margin:4px 0 6px">${fmtN(bl.length)} song${bl.length===1?'':'s'} to sort</h2><p class="note" style="margin-bottom:12px">These have passed 30 lifetime minutes or 10 minutes in a month and don't have a genre yet. Sort in as many sittings as you like; your progress saves as you go.</p><button type="button" class="btn brass" data-go="sort">Continue sorting</button></div>`:'';
  m.innerHTML=`<div><p class="kicker">History ${fmtDay(M.firstDay)} – ${fmtDay(M.lastDay)}</p><h1>Song League</h1><p class="lede" style="margin-top:6px">Last import ${last}.</p></div>
  ${ghPendingCard()}${todo}
  ${ST.freeze&&ST.freeze.seen!=null&&(ST.prefs.rulesSeen||'earlier')!==SLEngine.RULES_VERSION?`<div class="card rulesnote"><p class="kicker">Rules updated · results recalculated</p><ul>${SLEngine.RULES_CHANGES.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><div class="row"><button type="button" class="btn small" data-act="rulesOk">Got it</button></div></div>`:''}
  ${!bl.length&&unseen()?`<div class="card" style="border-color:var(--brass)"><p class="kicker" style="color:var(--accent)">New results are ready</p><h2 style="margin:4px 0 12px">How do you want to see them?</h2>${waysIn()}</div>`:''}
  <div class="grid2">
    ${bl.length?`<button type="button" class="big-choice" disabled><b>View the league</b><span>Opens once every eligible song is sorted.</span></button>`
      :unseen()?'':ST.replay?`<button type="button" class="big-choice" data-go="replay"><b>Continue month by month</b><span>${ST.replay.mode==='present'?'Back to the summary.':`Pick up at ${esc(SLEngine.monthLabel(ST.replay.months[ST.replay.idx]||0))}.`}</span></button>`
      :`<button type="button" class="big-choice" data-go="league"><b>Open the league</b><span>Tables, cups, awards and rankings as they stand.</span></button>`}
    <button type="button" class="big-choice" data-go="import"><b>Import new data</b><span>Bring in a newer Extended Streaming History.</span></button>
  </div>
  <div class="stats"><div class="stat"><b>${fmtN(D.eff.length)}</b><span>songs in your history</span></div><div class="stat"><b>${fmtN(M.plays)}</b><span>streams (30s or more)</span></div><div class="stat"><b>${fmtN(sorted)}</b><span>songs with a genre</span></div><div class="stat"><b>${fmtN(bl.length)}</b><span>waiting to be sorted</span></div></div>
  <div class="card"><h3 style="margin-bottom:10px">Where your listening goes</h3><div class="gbars">${GENRES.map(g=>({g,v:t[g]||0})).sort((a,b)=>b.v-a.v).map(({g,v})=>`<div class="gbar"><span>${esc(gname(g))}</span><span class="t"><i style="width:${(100*v/tot).toFixed(1)}%;background:${GCOL[g]}"></i></span><b>${(100*v/tot).toFixed(1)}%</b></div>`).join('')}<div class="gbar"><span>No genre yet</span><span class="t"><i style="width:${(100*u.min/tot).toFixed(1)}%;background:var(--faint)"></i></span><b>${(100*u.min/tot).toFixed(1)}%</b></div></div><p class="note" style="margin-top:10px">Share of all minutes played. Songs without a genre stay out of every competition until they're sorted.</p></div>`;
}

function importScreen(m){
  m.innerHTML=`<div><p class="kicker">Import</p><h1>Bring in your history</h1><p class="lede" style="margin-top:6px">Choose the zip Spotify sent you (my_spotify_data.zip), or the Streaming_History_Audio files inside it. A newer export replaces the old one, since each export covers your whole history.</p></div>
  <label class="drop" id="drop"><input type="file" id="fileIn" accept=".zip,.json,application/zip,application/json" multiple><b style="font:700 24px var(--head)">Choose your Spotify files</b><span class="note">or drop them here</span></label>
  <div class="card hidden" id="prog"><p id="progT">Starting…</p><div class="bar" style="margin-top:10px"><i id="progB"></i></div><p class="note" style="margin-top:8px">Your full history can take a minute, especially on a phone. Keep this page open.</p></div>
  <p class="note">Your files are read here in your browser and saved only on this device. Nothing is uploaded.</p>`;
  const inp=$('#fileIn'),drop=$('#drop');
  const run=async files=>{
    if(!files||!files.length)return;
    drop.classList.add('hidden');$('#prog').classList.remove('hidden');
    try{await importFiles([...files],(t,p)=>{$('#progT').textContent=t;$('#progB').style.width=(p*100).toFixed(0)+'%'});go('arrived')}
    catch(e){toast(e.message||'Import failed.');drop.classList.remove('hidden');$('#prog').classList.add('hidden')}
  };
  inp.addEventListener('change',()=>run(inp.files));
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('hover')});
  drop.addEventListener('dragleave',()=>drop.classList.remove('hover'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('hover');run(e.dataTransfer.files)});
}

function arrivedScreen(m){
  const M=ST.meta;if(!M){go('home');return}
  const bl=backlog(),mg=matchGroups(),first=M.prevLastDay==null,hasSorts=Object.keys(ST.sorts).length>0;
  m.innerHTML=`<div><p class="kicker">Import complete</p><h1>What arrived</h1><p class="lede" style="margin-top:6px">${first?`Your history runs from ${fmtDay(M.firstDay)} to ${fmtDay(M.lastDay)}.`:`New listening from ${fmtDay(M.prevLastDay+1)} to ${fmtDay(M.lastDay)}.`}</p></div>
  <div class="stats"><div class="stat"><b>${fmtN(first?M.plays:M.newPlays)}</b><span>${first?'streams':'new streams'}</span></div><div class="stat"><b>${fmtN(M.newSongs)}</b><span>${first?'songs':'new songs'}</span></div><div class="stat"><b>${fmtN(mg.length)}</b><span>possible matches</span></div><div class="stat"><b>${fmtN(bl.length)}</b><span>to sort</span></div></div>
  ${!hasSorts?`<div class="card"><h3>Have a starting-sorts file?</h3><p class="note" style="margin:6px 0 12px">Load it first so you only see what's new. You can also do this later in Settings.</p><label class="btn ghost" style="cursor:pointer">Load starting sorts<input type="file" accept=".json,application/json" id="seedIn" class="hidden"></label></div>`:''}
  <div class="row">${mg.length?`<button type="button" class="btn brass" data-go="match">Check ${fmtN(mg.length)} possible match${mg.length===1?'':'es'}</button>`:''}<button type="button" class="btn ${mg.length?'ghost':'brass'}" data-go="sort" ${bl.length?'':'disabled'}>${bl.length?(mg.length?'Skip to sorting':'Start sorting'):'Nothing to sort'}</button><button type="button" class="btn ghost" data-go="home">Home</button></div>`;
  const si=$('#seedIn');if(si)si.addEventListener('change',()=>loadSortsFile(si.files[0],()=>render()));
}

function applyBackup(o){mergeSorts(o,{overwrite:true});ST.skipped={};(o.skipped||[]).forEach(k=>ST.skipped[k]=1);
  ST.merges=o.merges||{};ST.versions=o.versions||{};ST.reviewed=o.reviewed||{};ST.freeze=o.freeze||{};if(o.prefs)ST.prefs=o.prefs;
  ['sorts','artistDefaults','skipped','merges','versions','reviewed','freeze','prefs'].forEach(saveSoon);if(window.LG)LG.R=null;derive()}
// ---------- full saves: everything in this browser (history included), zipped ----------
const TA={Int32Array,Float64Array,Uint16Array,Uint32Array,Int16Array,Float32Array,Uint8Array};
function packTA(a){const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let t='';for(let i=0;i<u.length;i+=0x8000)t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return{$ta:a.constructor.name,b:btoa(t)}}
function unpackTA(o){const bin=atob(o.b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new TA[o.$ta](u.buffer)}
function fullSaveObj(){const data={};for(const k of KEYS)data[k]=ST[k];
  if(ST.daily){const d={};for(const[k,v]of Object.entries(ST.daily))d[k]=ArrayBuffer.isView(v)?packTA(v):v;data.daily=d}
  return{kind:'song-league-full',version:3,saved:new Date().toISOString(),data}}
async function fullSaveZip(type){const Z=await loadJSZip(),z=new Z();z.file('song-league-save.json',JSON.stringify(fullSaveObj()));return z.generateAsync({type,compression:'DEFLATE',compressionOptions:{level:6}})}
async function readSaveZip(buf){const Z=await loadJSZip(),z=await Z.loadAsync(buf),f=z.file('song-league-save.json')||z.file(/\.json$/i)[0];if(!f)throw new Error("That zip doesn't hold a Song League save.");return JSON.parse(await f.async('string'))}
async function applyFull(o){const d=o.data||{};
  for(const k of KEYS){let v=d[k];if(k==='daily'&&v){const x={};for(const[kk,vv]of Object.entries(v))x[kk]=vv&&vv.$ta?unpackTA(vv):vv;v=x}
    ST[k]=v!=null?v:(k==='meta'||k==='replay'||k==='daily'?null:k==='songs'?[]:{})}
  ST.undo=[];await Promise.all(KEYS.map(k=>DB.set(k,ST[k])));try{localStorage.setItem('sl_dirty',String(Date.now()))}catch(e){}
  if(window.LG)LG.R=null;derive()}
// a save of either kind: full (zip, or its JSON inside) or the older sorts-only backup
async function applyAnySave(o){if(o.kind==='song-league-full'){await applyFull(o);return'full'}if(o.kind==='song-league-backup'){applyBackup(o);return'sorts'}throw new Error("That file isn't a Song League save.")}
// ---------- saves on GitHub: one file per save in your repo; other devices pull the newest ----------
// The token lives only in this browser (localStorage). It is never put in a save file.
const GH={pending:null,latest:null,
  cfg(){let c={};try{c=JSON.parse(localStorage.getItem('sl_gh')||'{}')}catch(e){}
    const h=location.hostname.match(/^([^.]+)\.github\.io$/i),seg=decodeURIComponent(location.pathname.split('/').filter(Boolean)[0]||'');
    return{owner:c.owner||(h?h[1]:''),repo:c.repo||(h&&seg&&!/\.html?$/.test(seg)?seg:''),folder:(c.folder||'my saves/CalyxanBackups').replace(/^\/+|\/+$/g,''),token:c.token||''}},
  setCfg(c){try{localStorage.setItem('sl_gh',JSON.stringify(c))}catch(e){}},
  ok(){const c=this.cfg();return!!(c.owner&&c.repo)},
  canWrite(){return this.ok()&&!!this.cfg().token},
  url(c,p){return`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${p.split('/').map(encodeURIComponent).join('/')}`},
  hdr(c,raw){const h={Accept:raw?'application/vnd.github.raw':'application/vnd.github+json'};if(c.token)h.Authorization='Bearer '+c.token;return h},
  why(r){return r.status===401?'GitHub rejected the token. Check it in Settings.':r.status===403?'GitHub refused (the token needs Contents: read and write on this repository, or you hit the hourly limit).':r.status===404?'GitHub couldn\'t find that repository. Check the owner and repository in Settings.':r.status===409?'GitHub was busy. Try again.':`GitHub answered ${r.status}.`},
  async list(){const c=this.cfg(),r=await fetch(this.url(c,c.folder),{headers:this.hdr(c),cache:'no-store'});if(r.status===404)return[];if(!r.ok)throw new Error(this.why(r));
    const a=await r.json();return(Array.isArray(a)?a:[]).filter(f=>f.type==='file'&&/^\d{4}-\d\d-\d\dT[\d-]+Z\.(json|zip)$/.test(f.name)).sort((x,y)=>x.name<y.name?1:-1)},
  async read(f){const c=this.cfg(),r=await fetch(this.url(c,f.path),{headers:this.hdr(c,true),cache:'no-store'});if(!r.ok)throw new Error(this.why(r));return /\.zip$/i.test(f.name)?readSaveZip(await r.arrayBuffer()):JSON.parse(await r.text())},
  b64(t){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=rej;fr.readAsDataURL(new Blob([t],{type:'application/json'}))})},
  async write(b64){const c=this.cfg(),name=new Date().toISOString().replace(/\.\d+Z$/,'Z').replace(/:/g,'-')+'.zip';
    const r=await fetch(this.url(c,c.folder+'/'+name),{method:'PUT',headers:Object.assign(this.hdr(c),{'Content-Type':'application/json'}),body:JSON.stringify({message:`Song League save ${name.replace(/\.(json|zip)$/,'')}`,content:b64})});
    if(!r.ok)throw new Error(this.why(r));this.mark(name);this.latest={name};return name},
  when(name){return new Date(name.replace(/\.(json|zip)$/,'').replace(/T(\d\d)-(\d\d)-(\d\d)Z/,'T$1:$2:$3Z'))},
  label(name){const d=this.when(name);return isNaN(d)?name:d.toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})},
  sync(){try{return JSON.parse(localStorage.getItem('sl_sync')||'{}')}catch(e){return{}}},
  mark(name){try{localStorage.setItem('sl_sync',JSON.stringify({name,at:Date.now()}))}catch(e){}},
  async pull(f){toast('Loading your save from GitHub…');const o=await this.read(f);await applyAnySave(o);this.mark(f.name);this.pending=null;render();toast(`Loaded your save from ${this.label(f.name)}.`)},
  // on opening the app: load the newest save, unless this device has changes it hasn't saved, then ask
  async check(quiet){if(!this.ok())return;let L;try{L=(await this.list())[0]}catch(e){if(!quiet)toast(e.message);return}
    this.latest=L||null;if(!L){if(!quiet)toast(GH.canWrite()?'Nothing on GitHub yet. Tap Save to GitHub to make your first save.':'Nothing on GitHub yet. Save from a device that has a token.');if(page()==='settings')render();return}
    const s=this.sync();if(s.name&&L.name<=s.name){if(!quiet)toast('Up to date: this device has your newest save.');if(page()==='settings')render();return}
    const dirty=+(localStorage.getItem('sl_dirty')||0),hasLocal=!!ST.meta||Object.keys(ST.sorts||{}).length>0;
    const changed=hasLocal&&dirty>(s.at||0)+2000; // changes on this device since it last saved or loaded
    if(!changed){try{await this.pull(L)}catch(e){toast(e.message)}}
    else{this.pending=L;if(page()==='home'||page()==='settings')render()}}
};
async function saveBackup(){
  if(GH.canWrite()){toast('Saving everything to GitHub…');try{const n=await GH.write(await fullSaveZip('base64'));toast(`Saved to GitHub: ${GH.label(n)}.`);if(page()==='settings')render();return true}catch(e){toast((e.message||'Saving failed.')+' Downloaded a copy instead.')}}
  await downloadFull();return false}
async function downloadFull(){try{const blob=await fullSaveZip('blob'),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`song-league-save-${new Date().toISOString().slice(0,10)}.zip`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast('Full save downloaded.')}catch(e){toast(e.message||'Could not make the save file.')}}
async function loadSortsFile(f,done){
  if(!f)return;
  try{const o=await readJSONFile(f);
    if(o.kind==='song-league-backup'){applyBackup(o);toast(`Backup restored: ${fmtN(Object.keys(o.songSorts||{}).length)} sorts.`)}
    else if(o.kind==='song-league-sorts'||o.songSorts){const r=mergeSorts(o);toast(`Loaded ${fmtN(r.added)} song sorts and ${fmtN(r.ad)} artist defaults. Your own sorts were kept.`)}
    else throw 0;
    saveSoon('sorts');saveSoon('artistDefaults');done&&done();
  }catch(e){toast("That file isn't a Song League sorts file.")}
}

// ---------- player (shared) ----------
const SP={api:null,ctrl:null,loading:false,failed:false,seeked:false,dur:0,uri:'',slot:null};
function loadSpotify(){
  if(SP.loading||SP.api)return;SP.loading=true;
  window.onSpotifyIframeApiReady=api=>{SP.api=api;if(SP.want)mountPlayer(SP.want)};
  const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;
  s.onerror=()=>{SP.failed=true;if(SP.want)mountPlayer(SP.want)};document.body.appendChild(s);
  setTimeout(()=>{if(!SP.api){SP.failed=true;if(SP.want&&!SP.ctrl)mountPlayer(SP.want)}},8000);
}
function trackId(uri){const m=/spotify:track:([A-Za-z0-9]+)/.exec(uri||'');return m?m[1]:''}
function mountPlayer(e,opt){
  SP.want=e;if(opt!==undefined)SP.opt=opt||{};const O=SP.opt||{};const slot=$('#player');if(!slot)return;
  const id=trackId(e.u);SP.seeked=false;SP.dur=0;
  if(!id){slot.dataset.mode='';SP.ctrl=null;slot.innerHTML=`<p class="note" style="padding:14px;color:#ddd">No Spotify link for this song.</p>`;return}
  if(SP.api&&SP.ctrl&&slot.dataset.mode==='api'&&SP.slot===slot){SP.ctrl.loadUri('spotify:track:'+id);SP.uri=id;if(O.autoplay)try{SP.ctrl.play()}catch(x){}return}
  if(SP.api){
    slot.dataset.mode='api';SP.slot=slot;slot.innerHTML='<div></div>';SP.ctrl=null;
    SP.api.createController(slot.firstChild,{uri:'spotify:track:'+id,width:'100%',height:152},c=>{
      SP.ctrl=c;SP.uri=id;if(O.autoplay){c.addListener('ready',()=>{try{c.play()}catch(x){}})}
      c.addListener('playback_update',ev=>{const d=ev&&ev.data;if(!d)return;if(d.duration>0)SP.dur=d.duration;
        if(!SP.seeked&&!O.fromStart&&d.duration>60000&&!d.isPaused&&d.position<4000){SP.seeked=true;try{c.seek(Math.floor(d.duration/2000))}catch(x){}}});
    });
    return;
  }
  if(SP.failed||!SP.loading){slot.dataset.mode='frame';slot.innerHTML=`<iframe title="Spotify player" src="https://open.spotify.com/embed/track/${id}${O.autoplay?'?autoplay=1':''}" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;return}
  slot.innerHTML=`<p class="note" style="padding:14px;color:#ddd">Loading the player…</p>`;
}
function jumpMiddle(){if(SP.ctrl&&SP.dur){SP.seeked=true;SP.ctrl.seek(Math.floor(SP.dur/2000));SP.ctrl.resume&&SP.ctrl.resume()}else toast('Press play first, then try again.')}

// ---------- possible matches screen ----------
const MATCH={mounted:false,sel:new Set(),b:null,total:0};
function matchScreen(m){
  if(!ST.meta){go('home');return}
  const mg=matchGroups();
  if(!mg.length){
    m.innerHTML=`<div><p class="kicker">Possible matches</p><h1>All checked</h1><p class="lede" style="margin-top:6px">Every look-alike song has been reviewed. You can always link or unlink songs later from the Library.</p></div><div class="row"><button type="button" class="btn brass" data-go="sort" ${backlog().length?'':'disabled'}>Start sorting</button><button type="button" class="btn ghost" data-go="home">Home</button></div>`;
    MATCH.mounted=false;return;
  }
  let G=mg.find(x=>x.b===MATCH.b)||mg[0];
  if(MATCH.b!==G.b){MATCH.b=G.b;MATCH.sel=new Set()}
  if(!MATCH.mounted){MATCH.total=Math.max(MATCH.total,mg.length)}
  const ver=e=>D.verOf.get(e.k);
  m.innerHTML=`<div class="sortwrap">
    <div class="sortfoot"><p class="kicker">${fmtN(mg.length)} group${mg.length===1?'':'s'} to check</p><button type="button" class="btn ghost small" data-act="matchSkipAll">Skip the rest</button></div>
    <div class="card"><p class="kicker">Possible matches</p><h2 style="margin:4px 0 6px">“${esc(prettyBase(G.mem))}”</h2><p class="note">Select songs, then choose what they are. Anything left unlinked stays a separate song.</p></div>
    <div class="player" id="player"></div>
    <div class="list" id="mList">${G.mem.map(e=>{const v=ver(e),ln=linkLabel(e),on=MATCH.sel.has(e.k);return`<div class="item mrow ${on?'on':''}" role="checkbox" aria-checked="${on}" tabindex="0" data-pick="${esc(e.k)}"><span class="mck" aria-hidden="true">${on?'✓':''}</span><span><b>${esc(e.t)}</b><small>${esc(e.a)} · ${fmtN(e.min)} min · ${fmtN(e.st)} plays${ln?` · ${esc(ln)}`:''}</small></span><span class="row" style="gap:6px;justify-content:flex-end">${tagHtml(genreOf(e))}<button type="button" class="btn ghost small" data-play="${esc(e.k)}" aria-label="Play ${esc(e.t)}">▶</button></span></div>`}).join('')}</div>
    <div class="row"><button type="button" class="btn" data-act="mSame" ${MATCH.sel.size>=2?'':'disabled'}>Same song</button><button type="button" class="btn ghost" data-act="mAlt" ${MATCH.sel.size>=2?'':'disabled'}>Alternate versions</button><button type="button" class="btn ghost" data-act="mApart" ${MATCH.sel.size>=1?'':'disabled'}>Separate</button></div>
    <p class="note"><b>Same song</b> combines their plays and counts them as one (the most-played name is kept). <b>Alternate versions</b> keeps them as separate songs but tags them as one family. <b>Separate</b> undoes any link.</p>
    <div class="sortfoot"><div class="row"><button type="button" class="btn ghost small" data-act="undo" ${ST.undo.length?'':'disabled'}>Undo</button></div><button type="button" class="btn brass" data-act="mDone">Done with this group</button></div></div>`;
  MATCH.mounted=true;loadSpotify();mountPlayer(G.mem[0],{});
}
function prettyBase(mem){const c=mem.map(e=>e.t.replace(/\s*[\(\[][^\)\]]*[\)\]]/g,'').split(' - ')[0].trim()).filter(Boolean).sort((a,b)=>a.length-b.length);return c[0]||mem[0].t}
function matchAct(kind){
  const keys=[...MATCH.sel];
  if(kind==='same'&&mergeSongs(keys))toast('Counted as one song.');
  if(kind==='alt'&&versionSongs(keys))toast('Tagged as alternate versions.');
  if(kind==='apart'){keys.forEach(k=>unlinkSong(k));toast('Kept as separate songs.')}
  MATCH.sel=new Set();render();
}
function matchDone(skipAll){
  const mg=matchGroups();const list=skipAll?mg:mg.filter(x=>x.b===MATCH.b);
  if(!list.length)return;
  pushUndo(snapshot());
  for(const G of list)ST.reviewed[G.b]=G.sig;
  saveSoon('reviewed');MATCH.b=null;MATCH.sel=new Set();
  if(skipAll){toast('Skipped. Unreviewed groups won\'t be shown again until new songs join them.');go('sort')}else render();
}

// ---------- sorting screen ----------
const SORT={mounted:false,cur:null};
function sortScreen(m){
  if(!ST.meta){go('home');return}
  const bl=backlog(),mg=matchGroups();
  if(!bl.length){
    SORT.mounted=false;SORT.cur=null;
    m.innerHTML=`<div><p class="kicker">All sorted</p><h1>Every eligible song has a genre</h1><p class="lede" style="margin-top:6px">Nice work. The league is ready.</p></div>
    ${unseen()?waysIn():`<div class="row"><button type="button" class="btn brass" data-go="league">Open the league</button></div>`}
    ${ST.undo.length?`<div class="row"><button type="button" class="btn ghost" data-act="undo">Undo the last change</button></div>`:''}`;
    return;
  }
  const s=bl[0];SORT.cur=s;
  if(!SORT.mounted){
    m.innerHTML=`<div class="sortwrap">
      <div class="card quiet hidden" id="sMatch"></div>
      <div class="sortfoot"><p class="kicker" id="sCount"></p><div class="bar" style="flex:1;max-width:220px"><i id="sBar"></i></div></div>
      <div class="card songhead"><h2 id="sTitle"></h2><p class="by" id="sArtist"></p><div class="meta" id="sMeta"></div><p class="note" id="sWhy"></p><p class="note" id="sLinks"></p></div>
      <div class="player" id="player"></div>
      <div class="row"><button type="button" class="btn ghost small" data-act="middle">Jump to the middle</button><a class="btn ghost small" id="sOpen" target="_blank" rel="noopener">Open in Spotify</a><button type="button" class="btn ghost small" data-act="linkThis">Link to another song</button></div>
      <div class="genres" id="sGenres"></div>
      <div class="sortfoot"><div class="row"><button type="button" class="btn ghost small" data-act="skip">Skip for now</button><button type="button" class="btn ghost small" data-act="undo" id="sUndo">Undo</button></div><button type="button" class="btn ghost small" data-go="home">Done for now</button></div>
      <p class="note">Tip: on a keyboard, the number keys match the grid like a number pad (7 8 9 on top, 1 2 3 on the bottom). Press 0 to skip.</p></div>`;
    SORT.mounted=true;SORT.total=bl.length+ST.undo.length;loadSpotify();
  }
  const sm=$('#sMatch');
  if(mg.length){sm.classList.remove('hidden');sm.innerHTML=`<div class="sortfoot"><span class="note"><b>${fmtN(mg.length)} possible match${mg.length===1?'':'es'}</b> still to check. Checking first can save you sorting the same song twice.</span><button type="button" class="btn ghost small" data-go="match">Check matches</button></div>`}else sm.classList.add('hidden');
  const sug=suggest(s),src=sortSource(s);
  const done=Math.max(0,(SORT.total||bl.length)-bl.length);
  $('#sCount').textContent=`${fmtN(bl.length)} to go${ST.skipped[s.k]?' · skipped earlier':''}`;
  $('#sBar').style.width=(100*done/Math.max(1,SORT.total||bl.length)).toFixed(1)+'%';
  $('#sTitle').textContent=s.t;$('#sArtist').textContent=s.a;
  $('#sMeta').innerHTML=`<span>${fmtN(s.min)} minutes</span><span>${fmtN(s.st)} plays</span><span>first played ${esc(new Date(s.f+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}))}</span>`;
  $('#sWhy').textContent=src==='shared'?'Another artist has a song with this title, so this one needs its own sort.':sug?`Suggested from ${sug.why}.`:'';
  const ln=linkLabel(s);$('#sLinks').textContent=ln?`Linked: ${ln}.`:'';
  const id=trackId(s.u);const o=$('#sOpen');if(id){o.href='https://open.spotify.com/track/'+id;o.classList.remove('hidden')}else o.classList.add('hidden');
  $('#sGenres').innerHTML=GENRES.map((g,i)=>`<button type="button" class="g ${sug&&sug.g===g?'sugg':''}" data-genre="${esc(g)}"><span class="dot" style="background:${GCOL[g]}">${genreIcon(g)}</span>${esc(gname(g))}<span class="k">${PADKEY[i]}</span></button>`).join('');
  $('#sUndo').disabled=!ST.undo.length;
  mountPlayer(s,{});
}
function assign(e,g){
  pushUndo({t:'sort',k:e.k,prev:ST.sorts[e.k]||null,sk:!!ST.skipped[e.k]});
  if(g)ST.sorts[e.k]=g;else delete ST.sorts[e.k];
  delete ST.skipped[e.k];saveSoon('sorts');saveSoon('skipped');
}
function undo(){
  const u=ST.undo.pop();if(!u){toast('Nothing to undo.');return}
  if(u.t==='snap'){ST.merges=u.merges;ST.versions=u.versions;ST.sorts=u.sorts;ST.skipped=u.skipped;ST.reviewed=u.reviewed;saveLinks();derive()}
  else{if(u.prev)ST.sorts[u.k]=u.prev;else delete ST.sorts[u.k];if(u.sk)ST.skipped[u.k]=1;else delete ST.skipped[u.k];saveSoon('sorts');saveSoon('skipped')}
  toast('Undone.');
  if(route==='sort')SORT.mounted=false;
  render();
}

// ---------- library ----------
const LIB={q:'',f:'all',open:null,n:60,lq:''};
function libraryScreen(m){
  if(!ST.meta){go('home');return}
  m.innerHTML=`<div><p class="kicker">Library</p><h1>Every song</h1><p class="lede" style="margin-top:6px">Find any song to see or change its genre, or to link it with another song.</p></div>
  <input type="search" class="search" id="libQ" placeholder="Search a song or artist" value="${esc(LIB.q)}" aria-label="Search songs">
  <div class="chips" id="libF">${[['all','All'],['none','No genre'],['linked','Linked'],...GENRES.map(g=>[g,gname(g)])].map(([k,l])=>`<button type="button" class="chip" data-f="${esc(k)}" aria-pressed="${LIB.f===k}">${esc(l)}</button>`).join('')}</div>
  <div id="libL"></div>`;
  const q=$('#libQ');q.addEventListener('input',()=>{LIB.q=q.value;LIB.n=60;drawLib()});
  drawLib();
}
function linkPanel(e){
  const v=D.verOf.get(e.k);
  const mem=e.members.length>1?`<p class="note"><b>Counted as one song</b> with: ${e.members.filter(k=>k!==e.k).map(k=>{const r=ST.songs.find(s=>s.k===k);return esc(r?`${r.t} (${r.a})`:k)}).join(', ')}.</p>`:'';
  const ver=v?`<p class="note"><b>Alternate versions:</b> ${v.roots.filter(k=>k!==e.k).map(k=>{const o=D.byKey.get(k);return esc(o?`${o.t} (${o.a})`:k)}).join(', ')}.</p>`:'';
  const ql=LIB.lq.trim().toLowerCase();
  let res=[];if(ql.length>=2){res=D.eff.filter(o=>o!==e&&(o.t.toLowerCase().includes(ql)||o.a.toLowerCase().includes(ql))).sort((a,b)=>b.min-a.min).slice(0,6)}
  const sp=ST.freeze&&ST.freeze.seen!=null&&genreOf(e)?`<a class="btn ghost small" href="#song/${encodeURIComponent(e.k)}">Open song page</a>`:'';
  return`<div style="margin-top:12px;display:grid;gap:8px">${sp?`<div class="row">${sp}</div>`:''}${mem}${ver}${mem||ver?`<div class="row"><button type="button" class="btn ghost small" data-unlink="${esc(e.k)}">Make it a separate song again</button></div>`:''}
    <label class="note" for="linkQ">Link with another song</label><input type="search" class="search" id="linkQ" placeholder="Search for the other song" value="${esc(LIB.lq)}">
    ${res.length?`<div class="list">${res.map(o=>`<div class="item"><span><b>${esc(o.t)}</b><small>${esc(o.a)} · ${fmtN(o.min)} min</small></span><span class="row" style="gap:6px;justify-content:flex-end"><button type="button" class="btn ghost small" data-lnk="same" data-a="${esc(e.k)}" data-b="${esc(o.k)}">Same song</button><button type="button" class="btn ghost small" data-lnk="alt" data-a="${esc(e.k)}" data-b="${esc(o.k)}">Alternate version</button></span></div>`).join('')}</div>`:ql.length>=2?'<p class="note">No songs found.</p>':''}</div>`;
}
function drawLib(){
  const q=LIB.q.trim().toLowerCase();
  let L=D.eff.filter(e=>{if(q&&!(e.t.toLowerCase().includes(q)||e.a.toLowerCase().includes(q)))return false;const g=genreOf(e);if(LIB.f==='none')return!g;if(LIB.f==='linked')return e.members.length>1||D.verOf.has(e.k);if(LIB.f!=='all')return g===LIB.f;return true});
  L.sort((a,b)=>b.min-a.min);
  const total=L.length;L=L.slice(0,LIB.n);
  const why={yours:'Sorted by you',artist:"From the artist's default",shared:'Title shared with another artist, needs your sort',none:'No genre yet'};
  $('#libL').innerHTML=`<p class="note" style="margin-bottom:8px">${fmtN(total)} song${total===1?'':'s'}${total>L.length?`, showing the top ${L.length} by minutes`:''}</p><div class="list">${L.map(e=>{const g=genreOf(e),open=LIB.open===e.k,ln=linkLabel(e);return`<button type="button" class="item" data-song="${esc(e.k)}" aria-expanded="${open}"><span><b>${esc(e.t)}</b><small>${esc(e.a)} · ${fmtN(e.min)} min${ln?` · ${esc(ln)}`:''}</small></span>${tagHtml(g)}</button>${open?`<div class="card quiet" style="border-radius:0;border-width:1px 0 0"><p class="note" style="margin-bottom:10px">${why[sortSource(e)]}.${eligible(e)?'':' Below the sorting threshold, so it can wait.'}</p><div class="genres">${GENRES.map(gg=>`<button type="button" class="g ${g===gg?'cur':''}" data-set="${esc(gg)}" data-k="${esc(e.k)}"><span class="dot" style="background:${GCOL[gg]}">${genreIcon(gg)}</span>${esc(gg)}</button>`).join('')}</div>${ownSort(e)?`<button type="button" class="btn ghost small" style="margin-top:10px" data-clear="${esc(e.k)}">Remove my sort</button>`:''}${linkPanel(e)}</div>`:''}`}).join('')}</div>
  ${total>L.length?`<div class="row" style="margin-top:10px"><button type="button" class="btn ghost" data-act="more">Show more</button></div>`:''}`;
  const lq=$('#linkQ');if(lq){lq.addEventListener('input',()=>{LIB.lq=lq.value;const pos=lq.selectionStart;drawLib();const n=$('#linkQ');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}})}
}

// ---------- settings ----------
function settingsScreen(m){
  const M=ST.meta,ns=Object.keys(ST.sorts).length,na=Object.keys(ST.artistDefaults).length,nm=Object.keys(ST.merges).length,nv=Object.keys(ST.versions).length;
  m.innerHTML=`<div><p class="kicker">Settings</p><h1>Your data</h1><p class="lede" style="margin-top:6px">${GH.canWrite()?'Your data lives in this browser. Save to GitHub to carry your sorts and links to your other devices.':'Everything lives in this browser on this device. Keep a backup so your sorts and links are safe.'}</p></div>
  <div class="card"><h3>Sorts and links</h3><p class="note" style="margin:6px 0 12px">${fmtN(ns)} songs sorted by you, ${fmtN(na)} artist defaults, ${fmtN(nm)} song ID${nm===1?'':'s'} merged into others, ${fmtN(nv)} alternate-version famil${nv===1?'y':'ies'}.</p>
    <div class="row"><button type="button" class="btn" data-act="backup">${GH.canWrite()?'Save to GitHub':'Save a backup'}</button>${GH.canWrite()?'<button type="button" class="btn ghost" data-act="backupDl">Download a copy</button>':''}<label class="btn ghost" style="cursor:pointer">Restore a save<input type="file" accept=".zip,.json,application/zip,application/json" id="restoreIn" class="hidden"></label></div>
    <p class="note" style="margin-top:12px">Starting sorts file: adds sorts you haven't made yet and never overwrites your own.</p>
    <div class="row" style="margin-top:8px"><label class="btn ghost" style="cursor:pointer">Load starting sorts<input type="file" accept=".json,application/json" id="seedIn2" class="hidden"></label></div></div>
  <div class="card"><h3>History</h3><p class="note" style="margin:6px 0 12px">${M?`${fmtN(D.eff.length)} songs and ${fmtN(M.plays)} streams from ${fmtDay(M.firstDay)} to ${fmtDay(M.lastDay)}. Imported ${new Date(M.importedAt).toLocaleString('en-US')}.`:'Nothing imported yet.'}</p>
    <div class="row"><button type="button" class="btn ghost" data-go="import">Import new data</button>${Object.keys(ST.reviewed).length?`<button type="button" class="btn ghost" data-act="rematch">Show checked matches again</button>`:''}</div></div>
  <div class="card"><h3>League</h3><p class="note" style="margin:6px 0 12px">Results are worked out fresh from your history every time the app opens.</p>
    <div class="row">${ST.freeze&&ST.freeze.seen!=null&&!backlog().length?`<button type="button" class="btn ghost" data-way="start">Replay from the start</button><button type="button" class="btn ghost" data-act="recalc">Recalculate everything</button>`:''}</div>
    ${ST.freeze&&ST.freeze.seen!=null?`<p class="note" style="margin-top:10px">Results are settled through ${fmtDay(ST.freeze.seen)}. Sorting or linking songs now only changes results from then on, so the past stays as you saw it.</p>`:''}</div>
  ${ghCard()}
  <div class="card quiet"><h3>Start over</h3><p class="note" style="margin:6px 0 12px">Erases your history, sorts and links from this browser. Save a backup first.</p><button type="button" class="btn ghost" data-act="erase" style="color:var(--down)">Erase everything</button></div>`;
  $('#restoreIn').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const o=/\.zip$/i.test(f.name)?await readSaveZip(await f.arrayBuffer()):await readJSONFile(f);if(o.kind==='song-league-full'){await applyFull(o);toast('Save restored: everything is back.');render()}else loadSortsFile(f,()=>render())}catch(err){toast(err.message||"That file isn't a Song League save.")}});
  $('#seedIn2').addEventListener('change',e=>loadSortsFile(e.target.files[0],()=>render()));
}

// ---------- recalculate everything: three steps ----------
function modal(html){let b=$('#mBack');if(!b){b=document.createElement('div');b.id='mBack';b.className='tlback';document.body.appendChild(b);const d=document.createElement('div');d.id='mBox';d.className='infobox';d.setAttribute('role','dialog');document.body.appendChild(d);b.addEventListener('click',closeModal)}
  $('#mBox').innerHTML=html;requestAnimationFrame(()=>{b.classList.add('on');$('#mBox').classList.add('on')})}
function closeModal(){const b=$('#mBack');if(b){b.classList.remove('on');$('#mBox').classList.remove('on')}}
function recalcStep(n){
  const steps={1:`<div class="infoh"><h2>Recalculate everything?</h2><span class="note">Step 1 of 3</span></div><p>Normally, once you've seen results, later sorts and links only count from the next day you haven't seen, so the past stays as you saw it.</p><p>Recalculating clears that. Every song's current genre and every link will count from the very start, as if they had always been that way, and every season, cup and award is worked out again. Past champions and tables may change.</p><div class="row"><button type="button" class="btn" data-act="recalc2">Continue</button><button type="button" class="btn ghost" data-act="modalClose">Cancel</button></div>`,
    2:`<div class="infoh"><h2>Save a backup first?</h2><span class="note">Step 2 of 3</span></div><p>A backup keeps your sorts, links and the settled history, so you can go back to how things are now.</p><div class="row"><button type="button" class="btn" data-act="recalcBackup">Save a backup</button><button type="button" class="btn ghost" data-act="recalc3">Skip</button><button type="button" class="btn ghost" data-act="modalClose">Cancel</button></div>`,
    3:`<div class="infoh"><h2>Recalculate now</h2><span class="note">Step 3 of 3</span></div><p>This can't be undone except by restoring a backup.</p><div class="row"><button type="button" class="btn brass" data-act="recalcGo">Recalculate everything</button><button type="button" class="btn ghost" data-act="modalClose">Cancel</button></div>`};
  modal(steps[n]);
}

// ---------- events ----------
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go],[data-act],[data-genre],[data-song],[data-set],[data-clear],[data-f],[data-pick],[data-play],[data-lnk],[data-unlink]');if(!b)return;
  if(b.dataset.go){go(b.dataset.go);window.scrollTo(0,0);return}
  if(b.dataset.play){const x=D.byKey.get(b.dataset.play);if(x)mountPlayer(x,{});return}
  if(b.dataset.pick){const k=b.dataset.pick;MATCH.sel.has(k)?MATCH.sel.delete(k):MATCH.sel.add(k);render();return}
  if(b.dataset.genre){const s=SORT.cur;if(!s)return;assign(s,b.dataset.genre);toast(`${s.t} → ${b.dataset.genre}`);render();return}
  if(b.dataset.song){LIB.open=LIB.open===b.dataset.song?null:b.dataset.song;LIB.lq='';drawLib();return}
  if(b.dataset.set){pushUndo({t:'sort',k:b.dataset.k,prev:ST.sorts[b.dataset.k]||null,sk:!!ST.skipped[b.dataset.k]});ST.sorts[b.dataset.k]=b.dataset.set;delete ST.skipped[b.dataset.k];saveSoon('sorts');saveSoon('skipped');toast('Saved.');drawLib();return}
  if(b.dataset.clear){const x=D.byKey.get(b.dataset.clear);pushUndo(snapshot());delete ST.sorts[b.dataset.clear];if(x)x.members.forEach(k=>delete ST.sorts[k]);saveSoon('sorts');drawLib();return}
  if(b.dataset.lnk){const ok=b.dataset.lnk==='same'?mergeSongs([b.dataset.a,b.dataset.b]):versionSongs([b.dataset.a,b.dataset.b]);if(ok){toast(b.dataset.lnk==='same'?'Counted as one song.':'Tagged as alternate versions.');LIB.open=rootOf(b.dataset.a);LIB.lq=''}drawLib();return}
  if(b.dataset.unlink){unlinkSong(b.dataset.unlink);toast('Separate songs again.');drawLib();return}
  switch(b.dataset.act){
    case'skip':{const s=SORT.cur;if(!s)return;pushUndo({t:'sort',k:s.k,prev:ST.sorts[s.k]||null,sk:!!ST.skipped[s.k]});ST.skipped[s.k]=1;saveSoon('skipped');render();break}
    case'undo':undo();break;
    case'recalc':recalcStep(1);break;
    case'recalc2':recalcStep(2);break;
    case'recalcBackup':saveBackup().then(()=>recalcStep(3));break;
    case'recalc3':recalcStep(3);break;
    case'recalcGo':ST.freeze={};LG.R=null;freezeNow();saveSoon('freeze');closeModal();toast('Recalculated from the start.');render();break;
    case'modalClose':closeModal();break;
    case'rulesOk':ST.prefs.rulesSeen=SLEngine.RULES_VERSION;saveSoon('prefs');render();break;
    case'middle':jumpMiddle();break;
    case'linkThis':{const s=SORT.cur;if(!s)return;LIB.q=s.t;LIB.f='all';LIB.open=s.k;LIB.lq='';go('library');break}
    case'mSame':matchAct('same');break;case'mAlt':matchAct('alt');break;case'mApart':matchAct('apart');break;
    case'mDone':matchDone(false);break;case'matchSkipAll':if(confirm('Skip all the remaining possible matches? You can link songs later from the Library.'))matchDone(true);break;
    case'rematch':ST.reviewed={};saveSoon('reviewed');toast('Checked matches will be shown again.');render();break;
    case'more':LIB.n+=100;drawLib();break;
    case'backup':saveBackup();break;
    case'backupDl':downloadFull();break;
    case'ghSave':{const c={owner:$('#ghOwner').value.trim(),repo:$('#ghRepo').value.trim(),folder:$('#ghFolder').value.trim()||'my saves/CalyxanBackups',token:$('#ghToken').value.trim()||GH.cfg().token};GH.setCfg(c);toast(c.token?'Token saved on this device. Now tap Save to GitHub to make a save.':'Settings saved. Add a token to save from this device.');render();GH.check(true).then(()=>render());break}
    case'ghForget':{const c=GH.cfg();c.token='';GH.setCfg(c);toast('Token removed from this device.');render();break}
    case'ghCheck':GH.check(false);break;
    case'ghPull':if(GH.pending)GH.pull(GH.pending).catch(e=>toast(e.message));break;
    case'ghKeep':if(GH.pending){GH.mark(GH.pending.name);GH.pending=null;toast('Kept this device\'s data. Save to put it on GitHub.');render()}break;
    case'erase':if(confirm('Erase your history, sorts and links from this browser? This cannot be undone.')){DB.clear().then(()=>{KEYS.forEach(k=>ST[k]=k==='meta'||k==='daily'||k==='replay'?null:k==='songs'?[]:{});if(window.LG)LG.R=null;ST.undo=[];derive();go('home');toast('Erased.')})}break;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key===' '||e.key==='Enter'){const p=e.target.closest&&e.target.closest('[data-pick]');if(p){e.preventDefault();p.click();return}}
  if(route!=='sort'||!SORT.cur||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement&&document.activeElement.tagName))return;
  const n=+e.key;if(e.key==='0'){const s=SORT.cur;pushUndo({t:'sort',k:s.k,prev:ST.sorts[s.k]||null,sk:!!ST.skipped[s.k]});ST.skipped[s.k]=1;saveSoon('skipped');render()}
  else if(n>=1&&n<=9){const g=GENRES[PADKEY.indexOf(n)];const s=SORT.cur;assign(s,g);toast(`${s.t} → ${g}`);render()}
  else if(e.key==='z'){undo()}
});

function ghCard(){const c=GH.cfg(),s=GH.sync();
  return`<div class="card ghcard"><h3>Saves on GitHub</h3><p class="note" style="margin:6px 0 10px">Each save goes into <b>${esc(c.folder)}</b> in your repository as its own file. When you open the app on another device, it loads the newest save. Each save holds everything: your listening history, sorts, song links, settled history, replay progress and settings. Another device needs nothing else. The repository is public, so anyone can read these saves.</p>
  ${GH.pending?`<p class="note ghwarn">A newer save from ${esc(GH.label(GH.pending.name))} is waiting. See Home.</p>`:''}
  <p class="note">${c.token?'':'<b>To save from this device, paste a token below.</b> '}${s.name?`This device last synced: <b>${esc(GH.label(s.name))}</b>.`:'This device hasn\'t synced yet.'}${GH.latest?` Newest on GitHub: <b>${esc(GH.label(GH.latest.name))}</b>.`:''}</p>
  <div class="ghform"><label>Owner<input id="ghOwner" value="${esc(c.owner)}" autocomplete="off" spellcheck="false"></label><label>Repository<input id="ghRepo" value="${esc(c.repo)}" autocomplete="off" spellcheck="false"></label><label class="wide">Folder<input id="ghFolder" value="${esc(c.folder)}" autocomplete="off" spellcheck="false"></label>
  <label class="wide">Token ${c.token?'<span class="note">(saved on this device; leave blank to keep it)</span>':'<span class="note">(only needed on devices that save)</span>'}<input id="ghToken" type="password" placeholder="${c.token?'••••••••':'github_pat_…'}" autocomplete="off" spellcheck="false"></label></div>
  <div class="row" style="margin-top:10px">${c.token?'<button type="button" class="btn brass" data-act="backup">Save to GitHub now</button>':''}<button type="button" class="btn ${c.token?'ghost':''}" data-act="ghSave">${c.token?'Update settings':'Save token and settings'}</button><button type="button" class="btn ghost" data-act="ghCheck">Load newest save</button>${c.token?'<button type="button" class="btn ghost" data-act="ghForget">Remove token</button>':''}</div>
  <details class="ghhelp"><summary>How to make a token</summary><ol><li>On GitHub, open Settings → Developer settings → Personal access tokens → <b>Fine-grained tokens</b> → Generate new token.</li><li>Repository access: <b>Only select repositories</b> → ${esc(c.repo||'your Song League repository')}.</li><li>Permissions → Repository permissions → <b>Contents: Read and write</b>.</li><li>Generate it, copy it, and paste it above. It stays in this browser only and never goes into a save.</li></ol></details></div>`}
Object.assign(SCREENS,{home:homeScreen,import:importScreen,arrived:arrivedScreen,match:matchScreen,sort:sortScreen,library:libraryScreen,settings:settingsScreen});

// ---------- start ----------
(async()=>{
  try{await loadAll()}catch(e){$('#main').innerHTML=`<div class="card"><h2>This browser can't store data</h2><p class="note" style="margin-top:8px">Song League needs browser storage (IndexedDB). Private browsing modes sometimes turn it off.</p></div>`;return}
  route=location.hash.slice(1)||'home';
  render();
  GH.check(true);
})();
