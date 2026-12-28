"use strict";
/* WearCast prototype. Everything is saved on this device only.
   Weather: open-meteo.com. City name from your position: bigdatacloud.net. */
const $=(id)=>document.getElementById(id);
const esc=(s)=>String(s).replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const deg=(n)=>(Math.round(n)<0?"\u2212"+Math.abs(Math.round(n)):Math.abs(Math.round(n)))+"\u00b0";
const byId=(id)=>LOOKS.find((k)=>k.id===id);
const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const SCARVES=["tan_scarf","rust_scarf","mustard_scarf"],ORDER=[1,0,2,3],MAX=5;

/* ---------- icons ---------- */
const P={sun:"M12 7.5a4.5 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9M12 4V2.500M12 21.500V20M4 12H2.500M21.500 12H20M6.300 6.300 5.300 5.300M18.700 18.700l-1-1M17.700 6.300l1-1M5.300 18.700l1-1",moon:"M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z",cloud:"M7 15.500a4 4 0 0 1 .3-8 5.600 5.600 0 0 1 10.700 1.300 3.400 3.400 0 0 1-.5 6.700Z",rain:"M8 18.500l-1 3M12.500 18.500l-1 3M17 18.500l-1 3",snow:"M8 19.500h.01M12.500 21.500h.01M17 19.500h.01",hanger:"M12 9V8a2.500 2.500 0 1 0-2.500-2.500M12 9 2.500 16.500c-1 1-.5 2.500 1 2.500h17c1.500 0 2-1.500 1-2.500Z",locate:"M12 5V2M12 22v-3M5 12H2M22 12h-3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",down:"M6 9l6 6 6-6",back:"M15 5l-7 7 7 7",pen:"M4 20h4L19 9l-4-4L4 16Z",x:"M6 6l12 12M18 6L6 18",pin:"M9 3h6l-1 6 4 4H6l4-4-1-6ZM12 13v8"};
const icon=(d,z=22)=>`<svg aria-hidden="true" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"></path></svg>`;
const SKY={
rain:{bg:"linear-gradient(180deg,#A3BDCE,#DCE7ED)",tab:P.cloud+P.rain,fx:"cloud rain"},
snow:{bg:"linear-gradient(180deg,#A9C0D0,#DDE8EF)",tab:P.cloud+P.snow,fx:"cloud snow"},
cloud:{bg:"linear-gradient(180deg,#AFC5D3,#E4ECF1)",tab:P.cloud,fx:"cloud"},
sun:{bg:"linear-gradient(180deg,#8ACBF3,#EAF6FD)",tab:P.sun,fx:"sun"},
night:{bg:"linear-gradient(180deg,#93A9C9,#DDE5F0)",tab:P.moon,fx:"moon"}};
const FX={cloud:'<div class="c1"></div><div class="c2"></div><div class="c3"></div>',rain:'<div class="r2"></div><div class="r1"></div>',snow:'<div class="s2"></div><div class="s1"></div>',sun:'<div class="rays"></div><div class="sun"></div>',moon:'<div class="moon"></div>'};
const colourIcon=(k,z)=>`<svg aria-hidden="true" width="${z}" height="${z}" viewBox="0 0 24 24" stroke-linecap="round">${k==="sun"?`<path d="${P.sun}" fill="#F5A300" stroke="#F5A300" stroke-width="1.8"/>`:k==="night"?`<path d="${P.moon}" fill="#5B74A3"/>`:`<path d="${P.cloud}" fill="#7F9BAE"/>`}${P[k]&&(k==="rain"||k==="snow")?`<path d="${P[k]}" fill="none" stroke="#1D6FB8" stroke-width="2.200"/>`:""}</svg>`;

/* ---------- saved on this device ---------- */
const KEY="wearcast-1",weekend=[0,6].includes(new Date().getDay());
const FRESH={started:false,style:"All",pins:[],groups:{},bubbles:["Office","Sport","Casual","Evening"].map((n)=>({id:n,name:n})),place:null,here:false,wx:null};
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const S={...FRESH,...saved,tab:"Today",view:"Lookbook",show:"All",mine:false,i:0,picks:{},look:null,sel:null,sheet:null,hours:false,busy:false,error:"",results:null,seek:""};
S.plan=(S.bubbles.find((b)=>b.id===(weekend?"Casual":"Office"))||S.bubbles[0]).id;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.keys(FRESH).map((k)=>[k,S[k]]))));}catch{}};

/* ---------- weather ---------- */
const kind=(c)=>c>=71&&c<=77||c===85||c===86?"snow":c>=51?"rain":c>=2?"cloud":"clear";
async function getJSON(url){
  // the free service sometimes drops a request, so try three times before giving up
  for(let n=1;;n++){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);
    try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error("status "+r.status);return await r.json();}
    catch(e){console.warn("Request failed, try "+n+": "+(e.name==="AbortError"?"too slow":e.message)+" ("+new URL(url).host+")");if(n===3)throw e;}
    finally{clearTimeout(t);}
    await new Promise((ok)=>setTimeout(ok,n*600));
  }
}
let asked=0;
async function loadWeather(){
  if(!S.place)return;const mine=++asked,{lat,lon}=S.place;S.busy=true;S.error="";drawTop();
  try{
    const d=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,is_day&hourly=temperature_2m,apparent_temperature,weather_code&timezone=auto&forecast_days=2`);
    if(mine!==asked)return;
    const from=Math.max(0,d.hourly.time.findIndex((t)=>t.slice(0,13)===d.current.time.slice(0,13)));
    const hrs=d.hourly.time.slice(from,from+16).map((t,n)=>({h:+t.slice(11,13),t:d.hourly.temperature_2m[from+n],feels:d.hourly.apparent_temperature[from+n],k:kind(d.hourly.weather_code[from+n])}));
    S.wx={at:Date.now(),key:lat+","+lon,now:d.current.temperature_2m,feels:d.current.apparent_temperature,k:kind(d.current.weather_code),code:d.current.weather_code,day:!!d.current.is_day,hrs};S.picks={};S.i=0;save();
  }catch{if(mine!==asked)return;S.error=wx()?"Couldn\u2019t refresh the weather. Showing the last one.":"The weather didn\u2019t load.";}
  S.busy=false;drawAll();
}
const wx=()=>S.wx&&S.place&&S.wx.key===S.place.lat+","+S.place.lon?S.wx:null;
const skyOf=(w)=>w.k==="clear"?(w.day?"sun":"night"):w.k;
const clock=(h)=>String(h).padStart(2,"0")+":00";
const warmth=(f)=>f<=2?{tier:0,scarf:true,say:"Warm coat and a scarf."}:f<=11?{tier:0,say:"Wear a coat."}:f<=18?{tier:-1,say:"A light jacket is enough."}:{tier:-2,say:"No jacket needed."};
function headline(w){
  const next=w.hrs.slice(1,13),say=warmth(w.feels).say;
  if(w.k==="rain"||w.k==="snow"){const end=next.find((x)=>x.k!==w.k),word=w.k==="rain"?"Raining":"Snowing";return word+(end?" until "+clock(end.h):" all day")+". "+(w.k==="rain"?"Take an umbrella.":say);}
  const wet=next.find((x)=>x.k==="rain"||x.k==="snow");
  if(wet)return (wet.k==="rain"?"Rain":"Snow")+" from "+clock(wet.h)+". "+(wet.k==="rain"?"Take an umbrella.":say);
  return (w.k==="cloud"?"Cloudy but dry":w.day?"Clear and dry":"Clear tonight")+". "+say;
}
function setPlace(p,here){S.place=p;S.here=!!here;S.sheet=null;S.results=null;S.seek="";S.hours=false;S.i=0;save();drawSheet();drawAll();loadWeather();}
function locate(){
  const fail=(m)=>{$("spin")?.classList.remove("spin");S.sheet={type:"place",note:m};drawSheet();};
  if(!navigator.geolocation)return fail("This browser can\u2019t find your location. Search for your city.");
  $("spin")?.classList.add("spin");const b=document.querySelector("#sheet [data-a=locate]");if(b)b.textContent="Finding you\u2026";
  navigator.geolocation.getCurrentPosition(async(pos)=>{
    // two decimals is about 1 km: enough for weather, not your exact address
    const lat=+pos.coords.latitude.toFixed(2),lon=+pos.coords.longitude.toFixed(2);let name="My location";
    try{const d=await getJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);name=d.city||d.locality||name;}catch{}
    setPlace({name,lat,lon},true);
  },(e)=>fail(e.code===1?"Location is turned off for WearCast. Search for your city, or allow it in your browser.":"Couldn\u2019t find you. Search for your city."),{timeout:12000,maximumAge:600000});
}
let seekTimer,seekNo=0;
function search(q){
  S.seek=q;clearTimeout(seekTimer);const no=++seekNo;
  if(q.trim().length<2){S.results=null;return drawResults();}
  seekTimer=setTimeout(async()=>{let r;try{r=(await getJSON("https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name="+encodeURIComponent(q.trim()))).results||[];}catch{r="error";}if(no===seekNo){S.results=r;drawResults();}},250);
}

/* ---------- choosing outfits ---------- */
const has=(g)=>S.bubbles.some((b)=>b.id===g);
const groupOf=(id)=>has(S.groups[id])?S.groups[id]:has(byId(id).occ)?byId(id).occ:null;
const groupName=(id)=>S.bubbles.find((b)=>b.id===groupOf(id))?.name||"All";
const suits=(k)=>S.style==="All"||k.style==="B"||k.style===(S.style==="Women"?"W":"M");
const near=(k,n)=>Math.abs(k.t-wx().feels)<=n;
const library=()=>(S.style==="Women"?WOMEN:MEN)[S.plan]||(S.style==="Women"?WOMEN:MEN).Casual;
function outfits(){
  if(!wx())return [];
  const mine=S.pins.map(byId).filter((k)=>groupOf(k.id)===S.plan&&near(k,4)).map((k)=>k.id);
  if(S.mine)return mine.slice(0,MAX);
  const others=LOOKS.filter((k)=>!S.pins.includes(k.id)&&k.occ===S.plan&&near(k,2.500)&&suits(k)).sort((a,b)=>Math.abs(a.t-wx().feels)-Math.abs(b.t-wx().feels)).map((k)=>k.id);
  return [...[...mine,...others].slice(0,MAX-1),"pick"];
}
function basePieces(id){
  if(id!=="pick")return byId(id).pieces;
  const W=warmth(wx().feels),L=library(),p=ORDER.map((n)=>n<2?L[n][Math.min(L[n].length-1,2+W.tier)]:L[n][Math.min(n===3&&S.plan==="Office"?2:1,L[n].length-1)]);
  if(W.tier===-2)p[0]=null;if(W.scarf)p[4]=SCARVES[0];return p;
}
const wearing=(id)=>Array.from(basePieces(id),(x,n)=>S.picks[id+":"+n]??x);
const isReal=(piece,look)=>piece.startsWith(look+"_");
const caption=(id)=>id==="pick"?"Our pick for "+deg(wx().feels):S.pins.includes(id)?"From your closet":"Worn at "+deg(byId(id).t);

/* ---------- drawing ---------- */
const chip=(name,on,a,v)=>`<button class="chip" data-a="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(name)}</button>`;
let fxNow="";
function drawTop(){
  const w=wx(),k=w?skyOf(w):"cloud";
  $("today").style.background=SKY[k].bg;document.querySelector("meta[name=theme-color]").content=SKY[k].bg.match(/#\w+/)[0];
  if(fxNow!==k){fxNow=k;$("fx").innerHTML=SKY[k].fx.split(" ").map((x)=>FX[x]).join("");}
  const left=document.querySelector("#top .bar")?.scrollLeft||0;
  $("top").innerHTML=`<div class="head">${w?`<button class="wx" data-a="hours" aria-expanded="${S.hours}" aria-label="${deg(w.now)}. Show hours">${colourIcon(k,34)}${deg(w.now)}</button>`:""}<button class="city" data-a="place" aria-label="Change location"><b>${esc(S.place?S.place.name:"Choose a city")}${icon(P.down,16)}</b>${w?`<span>Feels like ${deg(w.feels)}</span>`:""}</button></div><h1>${w?esc(headline(w)):S.busy?"Checking the sky\u2026":""}</h1><div class="bar">${S.bubbles.map((b)=>chip(b.name,b.id===S.plan,"plan",b.id)).join("")}</div>`;
  document.querySelector("#top .bar").scrollLeft=left;
}
function drawStage(){
  const ids=outfits();S.i=Math.max(0,Math.min(S.i,ids.length-1));
  if(!wx()){$("stage").innerHTML=S.error?`<div class="none"><span>${esc(S.error)}</span><button class="chip" data-a="retry">Try again</button></div>`:!S.place&&S.started?`<div class="none"><span>Tell us where you are to see what to wear.</span><button class="big" data-a="locate">${icon(P.locate)}Use my location</button></div>`:"";return drawDock(ids);}
  $("stage").innerHTML=ids.length?`<div class="slides" id="slides" tabindex="0" aria-label="Outfits">${ids.map((id)=>{
    const k=byId(id),now=wearing(id),whole=k&&now.every((x,m)=>x===k.pieces[m]);
    return `<section class="slide" aria-label="${esc(k?k.name:"Our pick")}">${whole?`<button class="photo" data-a="open" data-v="${id}" aria-label="See every piece in ${esc(k.name)}"><img alt="" draggable="false" src="${k.src}" style="object-position:${k.at[0]?k.at[0][0]:50}% 50%"></button>`:""}<div class="pieces">${now.map((x,m)=>x?`<button class="piece" data-a="swap" data-v="${id}:${m}" aria-label="${esc(GARMENTS[x].name)}. Swap"><img alt="" draggable="false" src="${GARMENTS[x].src}">${esc(GARMENTS[x].name)}${whole&&!isReal(x,id)?"<small>Similar</small>":""}</button>`:"").join("")}</div></section>`;}).join("")}</div>`
  :`<div class="none"><span>Nothing in your closet suits ${deg(wx().feels)} here yet.</span><button class="chip" data-a="lookbook">Open the lookbook</button></div>`;
  const el=$("slides");if(el){el.scrollLeft=S.i*el.clientWidth;swiping(el);}
  drawDock(ids);
}
function drawDock(ids=outfits()){
  $("dock").innerHTML=`<button class="round" id="mine" data-a="mine" aria-pressed="${S.mine}" aria-label="Only show my closet">${icon(P.hanger,26)}</button><div class="cap"><span aria-live="polite">${ids.length?esc(caption(ids[S.i])):""}</span><div class="dots">${ids.length>1?ids.map((_,n)=>`<button data-a="dot" data-v="${n}" aria-label="Outfit ${n+1} of ${ids.length}" aria-current="${n===S.i}"><i></i></button>`).join(""):""}</div></div><button class="round" data-a="locate" aria-label="Go to my location" style="color:${S.here?"#1D6FB8":"inherit"}"><span id="spin">${icon(P.locate,26)}</span></button>`;
}
function swiping(el){
  el.onscroll=()=>{const n=Math.round(el.scrollLeft/el.clientWidth);if(n!==S.i){S.i=n;drawDock();}};
  // mouse drag, for trying it on a computer
  let x=null,from=0,moved=false;
  el.onpointerdown=(e)=>{if(e.pointerType==="mouse"&&e.button===0){x=e.clientX;from=el.scrollLeft;moved=false;}};
  el.onpointermove=(e)=>{if(x===null)return;if(!moved&&Math.abs(e.clientX-x)<8)return;if(!moved){moved=true;el.setPointerCapture(e.pointerId);el.classList.add("grab");}el.scrollLeft=from-(e.clientX-x);};
  el.onpointerup=el.onpointercancel=(e)=>{if(x===null)return;const dx=e.clientX-x;x=null;if(!moved)return;const start=Math.round(from/el.clientWidth);go(Math.abs(dx)>45?start+(dx<0?1:-1):start);el.addEventListener("click",(c)=>c.stopPropagation(),{capture:true,once:true});setTimeout(()=>el.classList.remove("grab"),420);};
}
function go(n){const el=$("slides");if(el)el.scrollTo({left:Math.max(0,Math.min(el.children.length-1,n))*el.clientWidth,behavior:still()?"auto":"smooth"});}
function drawHours(){
  const w=wx();if(!S.hours||!w){$("hours").innerHTML="";return;}
  const pts=w.hrs.filter((_,n)=>n%2===0),ts=pts.map((p)=>p.t),lo=Math.min(...ts),hi=Math.max(...ts),X=(n)=>24+n*44,Y=(t)=>70-(hi===lo?.5:(t-lo)/(hi-lo))*38;
  const line=pts.map((p,n)=>"L"+X(n)+" "+Y(p.t).toFixed(1)).join(""),curve="M0 "+Y(ts[0]).toFixed(1)+line+"L356 "+Y(ts.at(-1)).toFixed(1);
  $("hours").innerHTML=`<div class="card"><div class="row"><span>Next hours</span><span>${deg(lo)} to ${deg(hi)}</span></div><svg role="img" aria-label="${esc(pts.map((p)=>clock(p.h)+" "+deg(p.t)+(p.k==="rain"||p.k==="snow"?" "+p.k:"")).join(", "))}" viewBox="0 8 356 116"><path d="${curve}L356 100L0 100Z" fill="#E4F0F8"/><path d="${curve}" fill="none" stroke="#12324A" stroke-width="2" stroke-linejoin="round"/>${pts.map((p,n)=>(p.k==="rain"?`<path d="M${X(n)-3} ${Y(p.t)+11}l-3 8M${X(n)+7} ${Y(p.t)+11}l-3 8" stroke="#1D6FB8" stroke-width="2.500" stroke-linecap="round"/>`:p.k==="snow"?`<path d="M${X(n)-4} ${Y(p.t)+15}h.01M${X(n)+5} ${Y(p.t)+18}h.01" stroke="#1D6FB8" stroke-width="4.500" stroke-linecap="round"/>`:"")+`<text x="${X(n)}" y="${Y(p.t)-9}" text-anchor="middle" font-size="14" font-weight="600" fill="#12324A">${deg(p.t)}</text><text x="${X(n)}" y="118" text-anchor="middle" font-size="13" fill="#12324A">${n?p.h:"Now"}</text>`).join("")}</svg></div>`;
}
const tile=(k,temp)=>{const on=S.pins.includes(k.id);return `<div class="pin"><button data-a="open" data-v="${k.id}" aria-label="Open ${esc(k.name)}"><img alt="" src="${k.src}" width="${k.ratio[0]}" height="${k.ratio[1]}"></button>${temp?`<span class="t">${deg(k.t)}</span>`:""}<button class="round ${on?"pinned":""}" data-a="pin" data-v="${k.id}" aria-pressed="${on}" aria-label="${on?"Unpin":"Pin"} ${esc(k.name)}">${icon(P.pin)}</button></div>`;};
const columns=(list,temp)=>`<div class="cols"><div>${list.filter((_,n)=>n%2===0).map((k)=>tile(k,temp)).join("")}</div><div>${list.filter((_,n)=>n%2===1).map((k)=>tile(k,temp)).join("")}</div></div>`;
function drawWardrobe(){
  const w=wx(),book=S.view==="Lookbook",left=document.querySelector("#wardrobe .bar")?.scrollLeft||0;let body;
  if(book){
    const all=LOOKS.filter(suits),fit=w?all.filter((k)=>near(k,2.500)):[],rest=all.filter((k)=>!fit.includes(k)).sort((a,b)=>w?Math.abs(a.t-w.feels)-Math.abs(b.t-w.feels):0);
    body=`<div class="filter"><span>${fit.length?"Worn at about "+deg(w.feels):w?"Closest to "+deg(w.feels):"All looks"}</span><div role="group" aria-label="Show">${["Women","Men","All"].map((s)=>`<button data-a="style" data-v="${s}" aria-pressed="${s===S.style}">${s}</button>`).join("")}</div></div>${columns(fit.length?fit:rest,true)}`;
  }else{
    if(S.show!=="All"&&!has(S.show))S.show="All";
    const list=S.pins.map(byId).filter((k)=>S.show==="All"||groupOf(k.id)===S.show);
    body=`<div class="bar" style="padding:6px 20px 14px">${chip("All",S.show==="All","show","All")}${S.bubbles.map((b)=>chip(b.name,b.id===S.show,"show",b.id)).join("")}<button class="round" data-a="edit" aria-label="Edit groups" style="width:44px;height:44px;box-shadow:inset 0 0 0 1.5px #9DB4C4">${icon(P.pen,18)}</button></div>${list.length?columns(list):`<div class="none" style="height:300px"><span>${S.pins.length?"Nothing in this group yet.":"Pin a look you like and it shows up here."}</span>${S.pins.length?"":'<button class="chip" data-a="lookbook">Open the lookbook</button>'}</div>`}`;
  }
  $("wardrobe").innerHTML=`<div class="views" role="group" aria-label="Wardrobe view">${[["Lookbook","Lookbook"],["Closet","My closet"]].map(([v,n])=>`<button data-a="view" data-v="${v}" aria-pressed="${v===S.view}">${n}</button>`).join("")}</div>${body}`;
  const bar=document.querySelector("#wardrobe .bar");if(bar)bar.scrollLeft=left;
}
function drawTabs(){
  $("today").hidden=S.tab!=="Today";$("wardrobe").hidden=S.tab!=="Wardrobe";const w=wx();
  $("tabs").innerHTML=[["Today",SKY[w?skyOf(w):"cloud"].tab],["Wardrobe",P.hanger]].map(([n,d])=>`<button data-a="tab" data-v="${n}" aria-current="${n===S.tab?"page":"false"}">${icon(d)}${n}</button>`).join("");
}
function drawLook(){
  const k=S.look&&byId(S.look);if(!k){$("look").innerHTML="";return;}
  const on=S.pins.includes(k.id),wait=still()?0:1;
  $("look").innerHTML=`<div class="dis" role="dialog" aria-label="${esc(k.name)}"><div class="shot"><div class="frame" style="aspect-ratio:${k.ratio.join("/")}"><img alt="${esc(k.name)}" src="${k.src}"><div class="scan"></div>${k.pieces.map((x,n)=>k.at[n]?`<button class="spot pop" data-a="part" data-v="${n}" aria-pressed="false" aria-label="${esc(GARMENTS[x].name)}" style="left:${k.at[n][0]}%;top:${k.at[n][1]}%;animation-delay:${wait*(350+n*150)}ms"><i></i></button>`:"").join("")}</div><button class="round" data-a="close" aria-label="Back" style="left:12px">${icon(P.back)}</button><button class="round ${on?"pinned":""}" id="lookpin" data-a="pin" data-v="${k.id}" aria-pressed="${on}" aria-label="${on?"Unpin":"Pin"} this look" style="right:12px">${icon(P.pin)}</button></div><div class="info"><div><b>${k.pieces.length} pieces</b><small>Photo: ${esc(k.by)}, Unsplash</small></div><span id="lookgroup"></span></div><div class="bar parts">${k.pieces.map((x,n)=>`<div class="part rise" id="part${n}" style="animation-delay:${wait*(900+n*130)}ms"><button data-a="part" data-v="${n}" aria-pressed="false"><img alt="" src="${GARMENTS[x].src}">${esc(GARMENTS[x].name)}<small>${isReal(x,k.id)?"":"Similar"}</small></button><a href="${esc(GARMENTS[x].shop)}" target="_blank" rel="noopener noreferrer" aria-label="Shop for something like the ${esc(GARMENTS[x].name)}">Shop similar</a></div>`).join("")}</div></div>`;
  drawLookState();
}
function drawLookState(){
  if(!S.look||!$("lookpin"))return;const on=S.pins.includes(S.look),b=$("lookpin");
  b.classList.toggle("pinned",on);b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",(on?"Unpin":"Pin")+" this look");
  $("lookgroup").innerHTML=on?`<button data-a="name" data-v="${S.look}" aria-label="Saved in ${esc(groupName(S.look))}. Move it">${esc(groupName(S.look))}${icon(P.down,16)}</button>`:"";$("lookgroup").style.display="contents";
  document.querySelectorAll("#look [data-a=part]").forEach((e)=>e.setAttribute("aria-pressed",+e.dataset.v===S.sel));
  document.querySelectorAll("#look .part").forEach((e,n)=>e.classList.toggle("on",n===S.sel));
}
let toastTimer;
function toast(text,id){clearTimeout(toastTimer);$("toast").innerHTML=text?`<span>${esc(text)}</span>${id?`<button data-a="name" data-v="${id}">Change</button>`:""}`:"";if(text)toastTimer=setTimeout(()=>{$("toast").innerHTML="";},6000);}
function drawResults(){
  const el=$("results");if(!el)return;const r=S.results;
  el.innerHTML=r==="error"?'<p class="msg">Search didn\u2019t load. Type again to retry.</p>':!r?"":r.length?r.map((c,n)=>`<button class="place" data-a="city" data-v="${n}"><span>${esc(c.name)}</span><small>${esc([c.admin1!==c.name&&c.admin1,c.country].filter(Boolean).join(", "))}</small></button>`).join(""):'<p class="msg">No city with that name.</p>';
}
function drawSheet(){
  const s=S.sheet;if(!s){$("sheet").innerHTML="";return;}
  let label,body;
  if(s.type==="place"){label="Change location";body=`<h2>Where are you?</h2>${s.note?`<p style="margin-bottom:12px">${esc(s.note)}</p>`:""}<button class="big" data-a="locate">${icon(P.locate)}Use my location</button><input class="field" id="seek" style="margin:12px 0 6px" aria-label="Search for a city" placeholder="Search for a city" autocomplete="off" value="${esc(S.seek)}"><div id="results" style="min-height:220px"></div>`;}
  if(s.type==="swap"){const [id,n]=s.key.split(":"),m=+n,now=wearing(id)[m];label="Wear something else";const list=[...new Set([now,basePieces(id)[m],...S.pins.map((p)=>byId(p).pieces[m]),...(m<4?library()[ORDER[m]]:SCARVES)])].filter(Boolean).slice(0,6);body=`<h2>Wear something else</h2><div class="opts">${list.map((x)=>`<button data-a="wear" data-v="${x}" aria-pressed="${x===now}"><img alt="" src="${GARMENTS[x].src}">${esc(GARMENTS[x].name)}</button>`).join("")}</div>`;}
  if(s.type==="name"){const k=byId(s.id);label="Choose a group";body=`<div style="display:flex;gap:14px;align-items:center;margin-bottom:16px"><img alt="" src="${k.src}" style="width:72px;height:92px;border-radius:12px;object-fit:cover"><h2 style="margin:0">Where does this go?</h2></div><div class="wrap">${S.bubbles.map((b)=>chip(b.name,b.id===groupOf(k.id),"move",b.id)).join("")}</div><div class="line"><input class="field" id="newgroup" maxlength="24" aria-label="New group name" placeholder="Or name your own, like Gym"><button class="sq" data-a="add" style="padding:0 18px">Add</button></div><button class="big" data-a="done" style="margin-top:14px">Done</button>`;}
  if(s.type==="edit"){label="Edit groups";body=`<h2>Your groups</h2>${S.bubbles.map((b)=>`<div class="line"><input class="field" data-rename="${esc(b.id)}" maxlength="24" aria-label="Group name" value="${esc(b.name)}" style="font-weight:600">${S.bubbles.length>1?`<button class="sq" data-a="remove" data-v="${esc(b.id)}" aria-label="Remove ${esc(b.name)}">${icon(P.x,18)}</button>`:""}</div>`).join("")}<div class="line"><input class="field" id="newgroup" maxlength="24" aria-label="New group" placeholder="Add your own, like Gym"><button class="sq" data-a="add" style="padding:0 18px">Add</button></div><button class="big" data-a="done" style="margin-top:14px">Done</button>`;}
  $("sheet").innerHTML=`<div class="back"><button class="shade" data-a="done" aria-label="Close"></button><div class="panel" role="dialog" aria-label="${label}">${body}</div></div>`;
  if(s.type==="place")drawResults();
}
function drawStart(){
  $("start").innerHTML=S.started?"":`<div class="first"><h1>What should we show you?</h1>${[["Women",["teddy_coat","jeanslight","beanie_shoes"]],["Men",["trench_coat","greytr","brogues"]],["All",["beige","blackjeans","white"]]].map(([n,x])=>`<button class="pick" data-a="begin" data-v="${n}">${n}<span>${x.map((g)=>`<img alt="" src="${GARMENTS[g].src}">`).join("")}</span></button>`).join("")}</div>`;
}
function drawToday(){drawTop();drawStage();drawHours();}
function drawAll(){drawToday();drawWardrobe();drawTabs();}

/* ---------- what each tap does ---------- */
function addGroup(){
  const el=$("newgroup"),n=el?el.value.trim():"";if(!n)return null;
  const hit=S.bubbles.find((b)=>b.name.trim().toLowerCase()===n.toLowerCase());if(hit)return hit.id;
  const id="own-"+Date.now();S.bubbles.push({id,name:n});return id;
}
const DO={
  tab:(v)=>{S.tab=v;S.hours=false;toast("");drawAll();$("wardrobe").scrollTop=0;},
  plan:(v)=>{S.plan=v;S.i=0;S.hours=false;drawToday();},
  hours:()=>{S.hours=!S.hours;drawTop();drawHours();},
  place:()=>{S.sheet={type:"place"};S.hours=false;drawHours();drawSheet();},
  locate,retry:loadWeather,
  city:(v)=>{const c=S.results[+v];setPlace({name:c.name,lat:+c.latitude.toFixed(2),lon:+c.longitude.toFixed(2)},false);drawSheet();},
  mine:()=>{S.mine=!S.mine;S.i=0;drawStage();},
  dot:(v)=>go(+v),
  open:(v)=>{S.look=v;S.sel=null;toast("");drawLook();},
  close:()=>{S.look=null;drawLook();},
  part:(v)=>{S.sel=+v;drawLookState();$("part"+v).scrollIntoView({behavior:still()?"auto":"smooth",inline:"center",block:"nearest"});},
  pin:(v)=>{const on=S.pins.includes(v);S.pins=on?S.pins.filter((x)=>x!==v):[v,...S.pins];S.i=0;save();drawAll();drawLookState();toast(on?"":S.look?"":"Saved to "+groupName(v),v);},
  name:(v)=>{toast("");S.sheet={type:"name",id:v};drawSheet();},
  move:(v)=>{S.groups[S.sheet.id]=v;save();drawSheet();drawLookState();},
  swap:(v)=>{S.sheet={type:"swap",key:v};drawSheet();},
  wear:(v)=>{S.picks[S.sheet.key]=v;S.sheet=null;drawSheet();drawStage();},
  add:()=>{const id=addGroup();if(!id)return;if(S.sheet.type==="name")S.groups[S.sheet.id]=id;save();drawSheet();drawLookState();},
  remove:(v)=>{if(S.bubbles.length<2)return;S.bubbles=S.bubbles.filter((b)=>b.id!==v);if(S.plan===v)S.plan=S.bubbles[0].id;save();drawSheet();},
  done:()=>{const t=S.sheet?.type;if(t==="name"||t==="edit"){const id=addGroup();if(id&&t==="name")S.groups[S.sheet.id]=id;S.bubbles.forEach((b)=>{b.name=b.name.trim()||(b.id.startsWith("own-")?"My group":b.id);});S.i=0;save();drawAll();}S.sheet=null;S.results=null;S.seek="";drawSheet();drawLookState();},
  edit:()=>{S.sheet={type:"edit"};drawSheet();},
  view:(v)=>{S.view=v;toast("");drawWardrobe();$("wardrobe").scrollTop=0;},
  show:(v)=>{S.show=v;drawWardrobe();},
  style:(v)=>{S.style=v;S.i=0;save();drawAll();},
  lookbook:()=>{S.view="Lookbook";DO.tab("Wardrobe");},
  begin:(v)=>{S.style=v;S.started=true;save();drawStart();drawAll();if(!S.place)DO.place();}
};
document.addEventListener("click",(e)=>{
  const b=e.target.closest("[data-a]");
  if(b){DO[b.dataset.a](b.dataset.v);return;}
  if(S.hours&&!e.target.closest("#hours")){S.hours=false;drawTop();drawHours();}
});
document.addEventListener("input",(e)=>{
  if(e.target.id==="seek")search(e.target.value);
  const id=e.target.dataset.rename;if(id){S.bubbles.find((b)=>b.id===id).name=e.target.value;save();}
});
document.addEventListener("keydown",(e)=>{
  if(e.key==="Escape"){if(S.sheet)DO.done();else if(S.look)DO.close();else if(S.hours)DO.hours();}
  if(e.key==="Enter"&&e.target.id==="newgroup")DO.add();
  if(e.key==="Enter"&&e.target.id==="seek"&&Array.isArray(S.results)&&S.results.length)DO.city(0);
  if((e.key==="ArrowRight"||e.key==="ArrowLeft")&&e.target.id==="slides"){e.preventDefault();go(S.i+(e.key==="ArrowRight"?1:-1));}
});
addEventListener("resize",()=>{const el=$("slides");if(el)el.scrollLeft=S.i*el.clientWidth;});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&S.place&&(!wx()||Date.now()-wx().at>15*60000))loadWeather();});
drawAll();drawStart();
if(S.started){if(S.place)loadWeather();else DO.place();}
