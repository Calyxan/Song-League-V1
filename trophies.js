/* Song League trophy set: one simple, matching style. trophySVG(kind, opts) returns inline SVG.
   kinds: masters, seasonal (opts.season), leaguecup (opts.color), title (opts.color), stedefast,
          royale, repertoire, medal (opts.metal: gold|silver|bronze, or opts.color for a genre award) */
(function(root){
const METAL={gold:['#e9cf86','#c9a54a','#8f7128'],silver:['#e6e6e2','#bdbdb7','#85857f'],bronze:['#e6b48c','#bf8250','#86542c']};
const SEASON={Winter:'#7d97b5',Spring:'#7ea36a',Summer:'#d1a243',Autumn:'#b8683a'};
const base=(c)=>`<rect x="22" y="86" width="56" height="10" rx="2" fill="#5b4a36"/><rect x="28" y="78" width="44" height="9" rx="2" fill="#7a6448"/>${c?`<rect x="28" y="81" width="44" height="3" fill="${c}"/>`:''}`;
function cup(m,band,{tall,handles=true,star,crown,lines}={}){
  const[l,mid,d]=METAL[m]||METAL.gold,top=tall?10:18,h=tall?48:40;
  return`${base(band)}
  <path d="M44 78h12l-2-12h-8z" fill="${d}"/><rect x="40" y="64" width="20" height="4" rx="2" fill="${mid}"/>
  <path d="M26 ${top}h48c0 ${h*0.55} -10 ${h*0.95} -24 ${h*0.95}s-24 ${-h*0.4} -24 ${-h*0.95}z" fill="${mid}"/>
  <path d="M30 ${top}h16c0 ${h*0.5} 2 ${h*0.85} 6 ${h*0.93}c-12 -1 -22 -14 -22 ${-h*0.93}z" fill="${l}" opacity=".75"/>
  <rect x="24" y="${top-4}" width="52" height="5" rx="2.5" fill="${d}"/>
  ${handles?`<path d="M26 ${top+6}c-12 0 -12 18 2 20" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/><path d="M74 ${top+6}c12 0 12 18 -2 20" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`:''}
  ${band?`<rect x="30" y="${top+12}" width="40" height="6" fill="${band}" opacity=".9"/>`:''}
  ${lines?[0,1,2].map(k=>`<rect x="32" y="${top+10+k*7}" width="36" height="3" fill="${band||d}" opacity=".85"/>`).join(''):''}
  ${star?`<path d="M50 ${top-16}l3 6 6.5 1-4.7 4.6 1.1 6.4-5.9-3.1-5.9 3.1 1.1-6.4-4.7-4.6 6.5-1z" fill="${mid}" stroke="${d}" stroke-width="1"/>`:''}
  ${crown?`<path d="M36 ${top-4}l3-12 6 7 5-10 5 10 6-7 3 12z" fill="${mid}" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/>`:''}`;
}
function trophySVG(kind,o={}){
  let body='';
  if(kind==='masters')body=cup('gold','#2b2620',{tall:true,star:true});
  else if(kind==='seasonal')body=cup('silver',SEASON[o.season]||'#999');
  else if(kind==='leaguecup')body=cup('silver',o.color);
  else if(kind==='title')body=`${base(o.color)}<path d="M38 78h24l-4-10h-16z" fill="#8f7128"/><circle cx="50" cy="38" r="26" fill="#c9a54a"/><circle cx="50" cy="38" r="20" fill="${o.color||'#b08d57'}"/><path d="M40 30a14 14 0 0 1 14-8" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="50" cy="38" r="26" fill="none" stroke="#8f7128" stroke-width="2"/>`;
  else if(kind==='stedefast')body=`${base('#6b4f2a')}<path d="M40 78l3-60 7-8 7 8 3 60z" fill="#d9d2c4"/><path d="M50 10l7 8 3 60h-10z" fill="#b9b0a0"/><rect x="38" y="70" width="24" height="8" fill="#c9a54a"/><path d="M45 30h10M45 40h10M45 50h10" stroke="#8f8676" stroke-width="2"/>`;
  else if(kind==='royale')body=cup('gold','#6b2b4a',{crown:true});
  else if(kind==='repertoire')body=cup('gold','#2f5d62',{lines:true});
  else if(kind==='medal'){const[l,mid,d]=METAL[o.metal]||METAL.gold,rib=o.color||(o.metal==='gold'?'#6b4f2a':o.metal==='silver'?'#56606b':'#7a4b2b');
    body=`<path d="M36 6h12l6 34h-12zM64 6h-12l-6 34h12z" fill="${rib}"/><path d="M48 6h4l-2 30z" fill="#fff" opacity=".25"/><circle cx="50" cy="62" r="26" fill="${mid}"/><circle cx="50" cy="62" r="19" fill="${l}"/><circle cx="50" cy="62" r="26" fill="none" stroke="${d}" stroke-width="2.5"/>
    ${o.color&&!o.metal?`<circle cx="50" cy="62" r="9" fill="${o.color}"/>`:`<path d="M50 50l3.4 7 7.6 1.1-5.5 5.3 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6-5.5-5.3 7.6-1.1z" fill="${d}" opacity=".7"/>`}`}
  const s=o.size||64;
  return`<svg class="trophy" viewBox="0 0 100 100" width="${s}" height="${s}" role="img" aria-label="${o.label||kind}">${body}</svg>`;
}
root.trophySVG=trophySVG;root.SEASON_COLOR=SEASON;
})(window);
