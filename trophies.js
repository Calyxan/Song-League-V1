/* Song League trophy set: one clean, matching style. trophySVG(kind, opts) returns inline SVG.
   kinds: masters, seasonal (opts.season), leaguecup (opts.color), title (opts.color), stedefast,
          royale, repertoire, album, albumroyale, medal (opts.metal: gold|silver|bronze, and/or opts.color for the ribbon and centre) */
(function(root){
const M={gold:{l:'#f3df9f',m:'#d6b04f',d:'#a8842c'},silver:{l:'#f4f4f1',m:'#cfcfca',d:'#9c9c96'},bronze:{l:'#f0cba8',m:'#c98a57',d:'#93592f'}};
const SEASON={Winter:'#6f8fb3',Spring:'#6f9e5e',Summer:'#d2a038',Autumn:'#b9652f'};
const base=c=>`<rect x="26" y="85" width="48" height="9" rx="3" fill="#5b4632"/><rect x="32" y="78" width="36" height="8" rx="2" fill="#7a6046"/>${c?`<rect x="32" y="81" width="36" height="2.2" fill="${c}"/>`:''}`;
const stem=(m,top=64)=>`<path d="M45 78 L47.5 ${top} H52.5 L55 78Z" fill="${m.d}"/><ellipse cx="50" cy="${top}" rx="7" ry="2.6" fill="${m.m}"/>`;
// classic two-handled cup
function cup(m,band,o={}){
  const top=o.lid?24:20;
  return`${base(o.base)}${stem(m)}
  <path d="M28 ${top+6}C15 ${top+6} 16 ${top+24} 32 ${top+26}" fill="none" stroke="${m.d}" stroke-width="4" stroke-linecap="round"/>
  <path d="M72 ${top+6}C85 ${top+6} 84 ${top+24} 68 ${top+26}" fill="none" stroke="${m.d}" stroke-width="4" stroke-linecap="round"/>
  <path d="M28 ${top}H72C72 ${top+24} 63 ${top+38} 50 ${top+40}C37 ${top+38} 28 ${top+24} 28 ${top}Z" fill="${m.m}"/>
  <path d="M33 ${top+3}C33 ${top+20} 38 ${top+31} 45 ${top+35}C40 ${top+27} 38.5 ${top+16} 38.5 ${top+3}Z" fill="${m.l}" opacity=".85"/>
  ${band?`<path d="M28.6 ${top+9}H71.4L70.6 ${top+14}H29.4Z" fill="${band}"/>`:''}
  ${o.rings?[0,1,2].map(k=>`<path d="M29.2 ${top+8+k*6}H70.8L70.3 ${top+10+k*6}H29.7Z" fill="${band||m.d}"/>`).join(''):''}
  <rect x="26" y="${top-3}" width="48" height="5" rx="2.5" fill="${m.d}"/>
  ${o.lid?`<path d="M31 ${top-3}C31 ${top-15} 69 ${top-15} 69 ${top-3}Z" fill="${m.m}"/><path d="M36 ${top-5}C37 ${top-11} 44 ${top-13} 49 ${top-13}" stroke="${m.l}" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="50" cy="${top-17}" r="4" fill="${m.d}"/>`:''}
  ${o.crown?`<path d="M35 ${top-3}L37 ${top-15}L43.5 ${top-9}L50 ${top-18}L56.5 ${top-9}L63 ${top-15}L65 ${top-3}Z" fill="${m.m}"/><circle cx="50" cy="${top-18}" r="2.2" fill="${m.d}"/>`:''}`;
}
// slim, handle-less chalice with a season emblem: the Seasonal Cups
function chalice(season){
  const m=M.silver,c=SEASON[season]||'#999',cx=50,cy=31;
  const glyph={
    Winter:`<path d="M50 24.5v13M44.4 27.8l11.2 6.4M44.4 34.2l11.2-6.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
    Spring:[0,72,144,216,288].map(a=>{const r=a*Math.PI/180;return`<circle cx="${(cx+4.2*Math.sin(r)).toFixed(2)}" cy="${(cy-4.2*Math.cos(r)).toFixed(2)}" r="2.6" fill="#fff"/>`}).join('')+`<circle cx="50" cy="31" r="1.8" fill="${c}"/>`,
    Summer:`<circle cx="50" cy="31" r="3.4" fill="#fff"/>`+[0,45,90,135,180,225,270,315].map(a=>{const r=a*Math.PI/180;return`<path d="M${(cx+5.4*Math.sin(r)).toFixed(2)} ${(cy-5.4*Math.cos(r)).toFixed(2)}L${(cx+7.2*Math.sin(r)).toFixed(2)} ${(cy-7.2*Math.cos(r)).toFixed(2)}" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`}).join(''),
    Autumn:`<path d="M50 24.5C56 27.5 56.5 34 50 38C43.5 34 44 27.5 50 24.5Z" fill="#fff"/><path d="M50 27v10" stroke="${c}" stroke-width="1.2"/>`}[season]||'';
  return`${base(c)}<path d="M46 78 L48.2 56 H51.8 L54 78Z" fill="${m.d}"/><ellipse cx="50" cy="62" rx="6" ry="2.3" fill="${m.m}"/>
  <path d="M33 12H67C67 36 60 50 50 53C40 50 33 36 33 12Z" fill="${m.m}"/>
  <path d="M37 15C37 32 41 43 46 48C42 40 41.5 28 41.5 15Z" fill="${m.l}" opacity=".9"/>
  <rect x="31" y="9" width="38" height="5" rx="2.5" fill="${m.d}"/>
  <circle cx="50" cy="31" r="10" fill="${c}"/>${glyph}`;
}
function trophySVG(kind,o={}){
  let body='';
  if(kind==='masters')body=cup(M.gold,'#2b2620',{lid:true,base:'#c9a54a'});
  else if(kind==='seasonal')body=chalice(o.season);
  else if(kind==='leaguecup')body=cup(M.silver,o.color,{base:o.color});
  else if(kind==='title'){const g=M.gold;body=`${base(o.color)}<path d="M41 78 L45 63 H55 L59 78Z" fill="${g.d}"/><circle cx="50" cy="38" r="26" fill="${g.m}"/><circle cx="50" cy="38" r="20.5" fill="${g.l}"/><circle cx="50" cy="38" r="12" fill="${o.color||'#b08d57'}"/><path d="M33 30C35 23 41 18 48 17" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>`}
  else if(kind==='stedefast')body=`${base('#a8842c')}<path d="M42 78 L45 20 L50 11 L55 20 L58 78Z" fill="#ddd5c6"/><path d="M50 11 L55 20 L58 78 H50Z" fill="#c2b8a6"/><rect x="41" y="70" width="18" height="6" fill="#d6b04f"/><path d="M47 30h6M47 40h6M47 50h6" stroke="#a99f8d" stroke-width="1.6" stroke-linecap="round"/>`;
  else if(kind==='royale')body=cup(M.gold,'#6b2b4a',{crown:true,base:'#6b2b4a'});
  else if(kind==='repertoire')body=cup(M.gold,'#2f5d62',{rings:true,base:'#2f5d62'});
  else if(kind==='album'||kind==='albumroyale'){const roy=kind==='albumroyale',g=M.gold,lab=roy?'#6b2b4a':'#2f5d62',cy=roy?44:40;
    body=`${base(lab)}<path d="M44 78 L46.5 ${cy+26} H53.5 L56 78Z" fill="${g.d}"/><circle cx="50" cy="${cy}" r="27" fill="#2b2620"/>${[23,19,15].map(r=>`<circle cx="50" cy="${cy}" r="${r}" fill="none" stroke="#4a4239" stroke-width="1"/>`).join('')}<circle cx="50" cy="${cy}" r="10" fill="${lab}"/><circle cx="50" cy="${cy}" r="8" fill="none" stroke="${g.m}" stroke-width="1.2"/><circle cx="50" cy="${cy}" r="1.8" fill="${g.l}"/><path d="M31 ${cy-12}C35 ${cy-20} 42 ${cy-24} 49 ${cy-25}" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${roy?`<path d="M36 ${cy-24}L38 ${cy-36}L44 ${cy-30}L50 ${cy-40}L56 ${cy-30}L62 ${cy-36}L64 ${cy-24}Z" fill="${g.m}" stroke="${g.d}" stroke-width="1"/><circle cx="50" cy="${cy-40}" r="2.2" fill="${g.d}"/>`:''}`}
  else if(kind==='medal'){const m=M[o.metal]||M.gold,rib=o.color||({gold:'#7a5a24',silver:'#5b6570',bronze:'#7a4b2b'}[o.metal]||'#7a5a24');
    body=`<path d="M36 4H48L56 42H44Z" fill="${rib}"/><path d="M64 4H52L44 42H56Z" fill="${rib}" opacity=".85"/><circle cx="50" cy="63" r="25" fill="${m.d}"/><circle cx="50" cy="63" r="21.5" fill="${m.m}"/><circle cx="50" cy="63" r="15.5" fill="${m.l}"/>
    ${o.color&&!o.metal?`<circle cx="50" cy="63" r="8.5" fill="${o.color}"/>`:`<path d="M50 52.5l3.2 6.6 7.2 1-5.2 5 1.2 7.1-6.4-3.4-6.4 3.4 1.2-7.1-5.2-5 7.2-1z" fill="${m.d}"/>`}`}
  const s=o.size||64;
  return`<svg class="trophy" viewBox="0 0 100 100" width="${s}" height="${s}" role="img" aria-label="${o.label||kind}">${body}</svg>`;
}
root.trophySVG=trophySVG;root.SEASON_COLOR=SEASON;
})(window);
