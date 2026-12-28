"use strict";
/* WearCast prototype. Everything is saved on this device only.
   Weather: open-meteo.com. City name from your position: bigdatacloud.net. */
const $=(id)=>document.getElementById(id);
const esc=(s)=>String(s).replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const deg=(n)=>(Math.round(n)<0?"\u2212"+Math.abs(Math.round(n)):Math.abs(Math.round(n)))+"\u00b0";
const INDEX=new Map(LOOKS.map((k)=>[k.id,k])),byId=(id)=>INDEX.get(id);
const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;


/* ---------- icons ---------- */
const P={sun:"M12 7.5a4.5 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9M12 4V2.500M12 21.500V20M4 12H2.500M21.500 12H20M6.300 6.300 5.300 5.300M18.700 18.700l-1-1M17.700 6.300l1-1M5.300 18.700l1-1",moon:"M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z",cloud:"M7 15.500a4 4 0 0 1 .3-8 5.600 5.600 0 0 1 10.700 1.300 3.400 3.400 0 0 1-.5 6.700Z",rain:"M8 18.500l-1 3M12.500 18.500l-1 3M17 18.500l-1 3",snow:"M8 19.500h.01M12.500 21.500h.01M17 19.500h.01",hanger:"M12 9V8a2.500 2.500 0 1 0-2.500-2.500M12 9 2.500 16.500c-1 1-.5 2.500 1 2.500h17c1.500 0 2-1.500 1-2.500Z",locate:"M12 5V2M12 22v-3M5 12H2M22 12h-3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",down:"M6 9l6 6 6-6",back:"M15 5l-7 7 7 7",pen:"M4 20h4L19 9l-4-4L4 16Z",x:"M6 6l12 12M18 6L6 18",next:"M9 5l7 7-7 7",search:"M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13M15.500 15.500 20 20",pin:"M9 3h6l-1 6 4 4H6l4-4-1-6ZM12 13v8"};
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
const FRESH={started:false,style:"All",pins:[],groups:{},bubbles:["Office","Sport","Casual","Evening"].map((n)=>({id:n,name:n})),place:null,here:false,wx:null,sport:""};
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const S={...FRESH,...saved,tab:"Today",view:"Lookbook",show:"All",look:null,sel:null,sheet:null,seekSport:null,style2:"",trail:[],busy:false,error:"",results:null,seek:""};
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
    S.wx={at:Date.now(),key:lat+","+lon,now:d.current.temperature_2m,feels:d.current.apparent_temperature,k:kind(d.current.weather_code),code:d.current.weather_code,day:!!d.current.is_day,hrs};save();
  }catch{if(mine!==asked)return;S.error=wx()?"Couldn\u2019t refresh the weather. Showing the last one.":"The weather didn\u2019t load.";}
  S.busy=false;drawAll();
}
const wx=()=>S.wx&&S.place&&S.wx.key===S.place.lat+","+S.place.lon?S.wx:null;
const skyOf=(w)=>w.k==="clear"?(w.day?"sun":"night"):w.k;
const clock=(h)=>String(h).padStart(2,"0")+":00";
const warmth=(f)=>f<=2?{tier:0,scarf:true,say:"Warm coat and a scarf."}:f<=11?{tier:0,say:"Wear a coat."}:f<=18?{tier:-1,say:"A light jacket is enough."}:{tier:-2,say:"No jacket needed."};
function headline(w){
  const next=w.hrs.slice(1,13),say=warmth(w.feels).say;
  if(w.k==="rain"||w.k==="snow"){const end=next.find((x)=>x.k!==w.k),word=w.k==="rain"?"Raining":"Snowing";const back=end&&next.slice(next.indexOf(end)).some((x)=>x.k===w.k);return (back?(w.k==="rain"?"Rain":"Snow")+" on and off today":word+(end?" until "+clock(end.h):" all day"))+". "+(w.k==="rain"?"Take an umbrella.":say);}
  const wet=next.find((x)=>x.k==="rain"||x.k==="snow");
  if(wet)return (wet.k==="rain"?"Rain":"Snow")+" from "+clock(wet.h)+". "+(wet.k==="rain"?"Take an umbrella.":say);
  return (w.k==="cloud"?"Cloudy but dry":w.day?"Clear and dry":"Clear tonight")+". "+say;
}
function setPlace(p,here){S.place=p;S.here=!!here;S.sheet=null;S.results=null;S.seek="";save();drawSheet();drawAll();loadWeather();}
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

// when the feet are cut off in a photo, a pair that goes with the outfit is suggested
const SHOE=/shoe|boot|trainer|heel|loafer|brogue|sandal|sneaker/i;
function shoesFor(k){
  const layer=k.pieces[0]?GARMENTS[k.pieces[0]].name:"",soft=/brown|camel|beige|tan/i.test(layer),odd=mixed(k.id)%2;
  if(k.occ==="Sport")return odd?"run_blue":"white";
  if(k.style==="W")return k.t<=4?(soft?"boots_brown":"beanie_shoes"):k.occ==="Evening"?"heel_black":k.occ==="Office"?(k.t<=12?"beanie_shoes":"heel_black"):k.t>=26?"sand_brown":"white";
  return /kurta/i.test(k.name)?"loafers":k.occ==="Office"?(odd?"brogues":"rust_shoes"):k.occ==="Evening"?"rust_shoes":k.t<=4?(soft?"mustard_shoes":"rust_shoes"):odd?"white":"trainers_vans";
}

/* ---------- choosing outfits ---------- */
const has=(g)=>S.bubbles.some((b)=>b.id===g);
const groupOf=(id)=>has(S.groups[id])?S.groups[id]:has(byId(id).occ)?byId(id).occ:null;
const groupName=(id)=>S.bubbles.find((b)=>b.id===groupOf(id))?.name||"All";
const suits=(k)=>S.style==="All"||k.style==="B"||k.style===(S.style==="Women"?"W":"M");
const near=(k,n)=>Math.abs(k.t-wx().feels)<=n;
const words=(t)=>(t||"").split(" ").filter(Boolean);
const band=(f)=>f<=11?"cold":f<=18?"mild":"warm";
const styles=()=>S.style==="All"?["M","W"]:S.style==="Women"?["W"]:["M"];
// what each slot can be filled with, for one style
function poolFor(st,sport,f=wx().feels){
  const b=band(f),k=SPORTS[sport],w=(n)=>st==="W"&&k[n+"W"]!==undefined?k[n+"W"]:k[n],long=!k.indoor&&f<=11&&k.long;
  return {layer:words(k.indoor||b==="warm"?"":k.layer),top:words(w("top")),bottom:words(long?w("long"):w("bottom")),shoes:words(k.shoes),extra:words(b==="cold"&&k.cold!==undefined?k.cold:k.extra)};
}
// walk through every mix, changing top and bottom each time so neighbours look different
function mix(pool,max){
  const {layer,top,bottom,shoes,extra}=pool,out=[],seen=new Set(),at=(l,n)=>l.length?l[n%l.length]:null;
  for(let n=0;n<top.length*48&&out.length<max;n++){
    const round=Math.floor(n/top.length),t=n%top.length,p=[at(layer,t+round),top[t],at(bottom,t+round),at(shoes,t+round+Math.floor(round/2)),at(extra,t+round)],key=p.join();
    if(!seen.has(key)){seen.add(key);out.push(p);}
  }
  return out;
}
const made=(sport)=>mix(poolFor(styles()[0],sport),1);
// outfit ideas for every sport, laid out from the clothes themselves: they open and save just like photos
const BOARDS=[];
Object.keys(SPORTS).forEach((sport)=>["M","W"].forEach((style)=>(SPORTS[sport].indoor?[["any",15]]:[["cold",5],["mild",15],["warm",25]]).forEach(([b,t])=>mix(poolFor(style,sport,t),12).forEach((p,n)=>{
  const name=p.filter(Boolean).map((x)=>GARMENTS[x].name.toLowerCase()).join(", "),k={id:`b-${sport}-${style}-${b}-${n}`,board:sport,band:b,style,occ:"Sport",t,name:name[0].toUpperCase()+name.slice(1),tags:"",pieces:p,at:[],ratio:[4,5]};
  BOARDS.push(k);INDEX.set(k.id,k);
}))));
const boardsFor=(sport,style)=>BOARDS.filter((k)=>k.board===sport&&(style?k.style===style:suits(k))&&(k.band==="any"||k.band===(wx()?band(wx().feels):"mild")));
const picture=(k)=>k.board?`<span class="board">${k.pieces.filter(Boolean).map((x)=>`<img alt="" src="${GARMENTS[x].src}">`).join("")}</span>`:`<img alt="" loading="lazy" decoding="async" onerror="this.closest('.pin').remove()" src="${k.src}" width="${k.ratio[0]}" height="${k.ratio[1]}">`;
// the main page: plain clothes for this weather, no styling. Each row is [what to call it, picture for men, picture for women]
const WEAR=[
  {to:2,wear:[["Warm coat","puffer_black","puffer_black"],["Thick jumper","jumper","jumper"],["Warm trousers","blackjeans","blackjeans"],["Boots","mustard_shoes","mustard_shoes"]]},
  {to:11,wear:[["Coat","peacoat","beige"],["Jumper","foldnavy","foldnavy"],["Trousers","jeansnavy","jeansnavy"],["Closed shoes","rust_shoes","rust_shoes"]]},
  {to:18,wear:[["Light jacket","bomber_navy","denim"],["T-shirt","tee","tee"],["Trousers","jeanslight","blackjeans"],["Trainers","white","white"]]},
  {to:25,wear:[["T-shirt","tee","tee"],["Light trousers","joggers","joggers"],["Trainers","white","white"]]},
  {to:99,wear:[["Light top","tee","tank_white"],["Shorts","shorts_navy","shorts_white"],["Open or light shoes","white","sand_brown"]]}
];
const SMART={top:["Shirt","foldblue","foldblue"],bottom:["Smart trousers","greytr","greytr"],shoes:["Smart shoes","brogues","loafers"]};
function wearNow(){
  const f=Math.round(wx().feels),n=S.style==="Women"?2:1;
  if(S.plan==="Sport"){const o=S.sport&&made(S.sport)[0];return o?o.filter(Boolean).map((x)=>[GARMENTS[x].name,GARMENTS[x].src]):[];}
  let list=WEAR.find((b)=>f<=b.to).wear;
  if(S.plan==="Office"||S.plan==="Evening")list=list.map((x)=>/shirt|top/i.test(x[0])?SMART.top:/trousers|Shorts/.test(x[0])&&f>2?SMART.bottom:/shoes|Trainers/i.test(x[0])?SMART.shoes:x);
  return list.map((x)=>[x[0],GARMENTS[x[n]].src]);
}
// only what the next 12 hours really call for
function takeLater(){
  const w=wx(),f=Math.round(w.feels),next=w.hrs.slice(0,13),out=[],low=next.reduce((a,b)=>b.feels<a.feels?b:a),lo=Math.round(low.feels),when=`Feels ${deg(lo)} at ${clock(low.h)}`,add=(name,src,note)=>out.push([name,src,note]);
  const wet=next.slice(1).find((x)=>x.k==="rain");
  if(w.k==="rain")add("Umbrella","img/umbrella.png","Raining now");else if(wet)add("Umbrella","img/umbrella.png","Rain at "+clock(wet.h));
  if(f<=2)add("Scarf and hat",GARMENTS.mustard_scarf.src,"Feels "+deg(f)+" now");
  else if(lo<=4)add("Scarf",GARMENTS.mustard_scarf.src,lo<f?when:"Feels "+deg(f)+" now");
  else if(f>11&&lo<=11)add("Warm layer",GARMENTS.foldnavy.src,when);
  else if(f>18&&lo<=18)add("Light jacket",GARMENTS.denim.src,when);
  if(w.k==="clear"&&w.day&&f>=24)add("Cap",GARMENTS.cap.src,"Strong sun");
  return out.slice(0,2);
}
const isReal=(piece,look)=>piece.startsWith(look+"_");
function findSport(t){
  const q=t.trim().toLowerCase();if(q.length<2)return null;const all=Object.entries(SPORTS),n=(a)=>[a[0].toLowerCase(),...a[1].also];
  return (all.find((a)=>n(a).includes(q))||(all.find((a)=>n(a).some((w)=>w.startsWith(q)||q.startsWith(w+" ")||q.endsWith(" "+w))))||[null])[0];
}

/* ---------- drawing ---------- */
const chip=(name,on,a,v)=>`<button class="chip" data-a="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(name)}</button>`;
let fxNow="";
function drawTop(){
  const w=wx(),k=w?skyOf(w):"cloud";
  $("today").style.background=SKY[k].bg;document.querySelector("meta[name=theme-color]").content=SKY[k].bg.match(/#\w+/)[0];
  if(fxNow!==k){fxNow=k;$("fx").innerHTML=SKY[k].fx.split(" ").map((x)=>FX[x]).join("");}
  const left=document.querySelector("#top .bar")?.scrollLeft||0;
  $("top").innerHTML=`<div class="head">${w?`<div class="wx">${colourIcon(k,34)}${deg(w.now)}</div>`:""}<button class="city" data-a="place" aria-label="Change location"><b>${esc(S.place?S.place.name:"Choose a city")}${icon(P.down,16)}</b>${w?`<span>Feels like ${deg(w.feels)}</span>`:""}</button><button class="round" data-a="locate" aria-label="Go to my location" style="color:${S.here?"#1D6FB8":"inherit"}"><span id="spin">${icon(P.locate,24)}</span></button></div><h1>${w?esc(headline(w)):S.busy?"Checking the sky\u2026":""}</h1>${w?timeline(w):""}<div class="bar">${S.bubbles.map((b)=>chip(b.name,b.id===S.plan,"plan",b.id)).join("")}</div>`;
  document.querySelector("#top .bar").scrollLeft=left;drawSport();
}
function timeline(w){
  const pts=w.hrs.filter((_,n)=>n%2===0),ts=pts.map((p)=>p.t),lo=Math.min(...ts),hi=Math.max(...ts),X=(n)=>24+n*44,Y=(t)=>42-(hi===lo?.5:(t-lo)/(hi-lo))*20;
  const curve="M0 "+Y(ts[0]).toFixed(1)+pts.map((p,n)=>"L"+X(n)+" "+Y(p.t).toFixed(1)).join("")+"L356 "+Y(ts.at(-1)).toFixed(1);
  return `<svg class="line-up" role="img" aria-label="Next hours: ${esc(pts.map((p)=>clock(p.h)+" "+deg(p.t)+(p.k==="rain"||p.k==="snow"?" "+p.k:"")).join(", "))}" viewBox="0 0 356 86"><path d="${curve}L356 66L0 66Z" fill="#CFE4F2"/><path d="${curve}" fill="none" stroke="#12324A" stroke-width="2" stroke-linejoin="round"/>${pts.map((p,n)=>(p.k==="rain"?`<path d="M${X(n)-3} ${Y(p.t)+8}l-3 8M${X(n)+6} ${Y(p.t)+8}l-3 8" stroke="#1D6FB8" stroke-width="2.500" stroke-linecap="round"/>`:p.k==="snow"?`<path d="M${X(n)-4} ${Y(p.t)+11}h.01M${X(n)+5} ${Y(p.t)+15}h.01" stroke="#1D6FB8" stroke-width="4.500" stroke-linecap="round"/>`:"")+`<text x="${X(n)}" y="${Y(p.t)-7}" text-anchor="middle" font-size="14" font-weight="600" fill="#12324A">${deg(p.t)}</text><text x="${X(n)}" y="81" text-anchor="middle" font-size="13" fill="#12324A">${n?clock(p.h).slice(0,2):"Now"}</text>`).join("")}</svg>`;
}
// the box is only rebuilt when needed, so typing is never interrupted
function drawSport(){
  const el=$("sport"),show=S.plan==="Sport"&&!!wx();el.hidden=!show;if(!show)return;
  if(!$("which"))el.innerHTML=`<label class="which">${icon(P.search,20)}<input id="which" aria-label="Which sport?" placeholder="Which sport? Type padel" autocomplete="off" autocorrect="off" enterkeyhint="done" maxlength="30"><button data-a="nosport" id="clear" aria-label="Clear and search again">${icon(P.x,18)}</button></label>`;
  const box=$("which");if(document.activeElement!==box)box.value=S.seekSport??S.sport;
  $("clear").hidden=!box.value;
}
function drawStage(){
  if(!wx()){$("stage").innerHTML=S.error?`<div class="none"><span>${esc(S.error)}</span><button class="chip" data-a="retry">Try again</button></div>`:!S.place&&S.started?`<div class="none"><span>Tell us where you are to see what to wear.</span><button class="big" data-a="locate">${icon(P.locate)}Use my location</button></div>`:"";return drawDock();}
  const list=wearNow();
  $("stage").innerHTML=list.length?`<ul class="wear ${list.length>4?"three":""}" aria-label="What to wear now">${list.map(([name,src])=>`<li class="piece"><img alt="" src="${src}">${esc(name)}</li>`).join("")}</ul>`
  :`<div class="none"><span>${S.seekSport&&S.seekSport.trim().length>1?`We don\u2019t have clothes for \u201c${esc(S.seekSport.trim())}\u201d yet. Try padel, tennis, running or gym.`:S.seekSport?"Keep typing your sport.":"Type your sport to see what to wear."}</span></div>`;
  drawDock();
}
function drawDock(){
  const take=wx()?takeLater():[];
  $("dock").hidden=!wx();
  $("dock").innerHTML=`<div class="take">${take.length?`<b>Take with you</b><ul>${take.map(([name,src,note])=>`<li><img alt="" src="${src}"><span>${esc(name)}<small>${esc(note)}</small></span></li>`).join("")}</ul>`:"<b>Nothing extra to carry today</b>"}</div><button class="ideas" data-a="ideas" aria-label="See how people dress for ${esc((S.plan==="Sport"&&S.sport)||S.bubbles.find((b)=>b.id===S.plan).name)}">${icon(P.hanger,26)}Ideas</button>`;
}
const tile=(k,temp)=>{const on=S.pins.includes(k.id);return `<div class="pin"><button data-a="open" data-v="${k.id}" aria-label="Open ${esc(k.name)}">${picture(k)}</button>${temp&&!k.board?`<span class="t">${deg(k.t)}</span>`:""}<button class="round ${on?"pinned":""}" data-a="pin" data-v="${k.id}" aria-pressed="${on}" aria-label="${on?"Remove":"Save"} ${esc(k.name)}">${icon(P.hanger)}</button></div>`;};
// a wall of photos in two columns: each photo goes to the shorter one, and more load as you scroll
const columns=(list,temp)=>{const c=[[],[]],h=[0,0];for(const k of list){const n=h[0]<=h[1]?0:1;c[n].push(tile(k,temp));h[n]+=k.ratio[1]/k.ratio[0]+.05;}return `<div class="cols"><div>${c[0].join("")}</div><div>${c[1].join("")}</div></div>`;};
const WALLS={};
function wall(el,box,parts){
  const w=WALLS[box]={el,parts:parts.filter((p)=>p.list.length),part:0,at:0,cols:null,h:[0,0]};el.innerHTML="";grow(w);
}
function grow(w,count=30){
  while(count>0&&w.part<w.parts.length){
    const p=w.parts[w.part];
    if(!w.cols){if(p.title)w.el.insertAdjacentHTML("beforeend",`<p class="more">${esc(p.title)}</p>`);w.el.insertAdjacentHTML("beforeend",'<div class="cols"><div></div><div></div></div>');w.cols=w.el.lastElementChild.children;w.h=[0,0];}
    const some=p.list.slice(w.at,w.at+count),add=["",""];
    for(const k of some){const n=w.h[0]<=w.h[1]?0:1;add[n]+=tile(k,true);w.h[n]+=k.ratio[1]/k.ratio[0]+.05;}
    w.cols[0].insertAdjacentHTML("beforeend",add[0]);w.cols[1].insertAdjacentHTML("beforeend",add[1]);
    w.at+=some.length;count-=some.length;
    if(w.at>=p.list.length){w.part++;w.at=0;w.cols=null;}
  }
}
document.addEventListener("scroll",(e)=>{const w=WALLS[e.target.id];if(w&&w.el.isConnected&&e.target.scrollHeight-e.target.scrollTop-e.target.clientHeight<1800)grow(w);},true);
// how alike two looks are: same clothes count most, then style words, colours and temperature
const typeOf=(x)=>{const n=GARMENTS[x].name.toLowerCase();return (n.match(/puffer|leather|denim|fur|linen|hiking|football/)||[n.split(" ").pop()])[0];};
function similar(k){
  const words=(x)=>new Set((x.tags||"").split(" ").filter(Boolean)),mine=words(k),names=new Set(wordsOf(k.name)),per={};
  const value=(o)=>{let v=o.occ===k.occ?1.5:0;
    o.pieces.forEach((x,n)=>{const y=k.pieces[n];if(!x||!y||o.guess===n||k.guess===n)return;const big=n===0?1.6:n===1?1.2:n===2?.9:.6;v+=x===y?4*big:typeOf(x)===typeOf(y)?2.4*big:0;});
    for(const t of words(o))if(mine.has(t))v+=1.3;
    for(const t of new Set(wordsOf(o.name)))if(names.has(t))v+=.35;
    return v-Math.abs(o.t-k.t)*.35-(k.pieces[0]&&!o.pieces[0]?2:0);};
  return LOOKS.filter((o)=>o.id!==k.id&&(o.style===k.style||o.style==="B"||k.style==="B")).map((o)=>[value(o),o]).sort((a,b)=>b[0]-a[0]||mixed(a[1].id)-mixed(b[1].id))
    .filter(([,o])=>{per[o.by]=(per[o.by]||0)+1;return per[o.by]<=3;}).slice(0,120).map((x)=>x[1]);
}
// style search: every word must fit; a colour has to belong to the piece named after it
const SKIP=new Set("a an the in on for of with and or to style styles outfit outfits look looks fashion clothes clothing wear wearing day days something".split(" "));
const ALSO={sneakers:"trainers",sneaker:"trainers",shoes:"shoes trainers boots heels loafers",sweater:"jumper roll",sweatshirt:"jumper hoodie",turtleneck:"roll",pants:"trousers",pant:"trousers",trouser:"trousers",chinos:"trousers",sweatpants:"joggers","t-shirt":"tee",tshirt:"tee",tshirts:"tee","t-shirts":"tee",jacket:"jacket bomber puffer blazer",coat:"coat trench parka raincoat",suit:"blazer suit",suits:"blazer suit",formal:"elegant business suit",smart:"elegant business classic",business:"business office",work:"office business",party:"party elegant night",date:"evening",dinner:"evening elegant",wedding:"wedding suit elegant",street:"streetwear",skater:"streetwear grunge",y2k:"streetwear vintage",retro:"vintage",old:"vintage classic",money:"classic elegant",preppy:"classic",simple:"minimal",clean:"minimal",basic:"minimal",modern:"minimal",colourful:"bright colourful",colorful:"bright colourful",cozy:"cosy",warm:"cosy puffer fur",sport:"sport sporty",sports:"sport sporty",athletic:"sporty",jogging:"running",desi:"pakistan india",indian:"india",pakistani:"pakistan",shalwar:"kurta",kameez:"kurta",ethnic:"traditional",cultural:"traditional",african:"africa",nigeria:"africa",nigerian:"africa",korean:"seoul",korea:"seoul",japanese:"tokyo",japan:"tokyo",asia:"seoul tokyo india pakistan singapore",asian:"seoul tokyo india pakistan singapore",french:"paris",france:"paris",italian:"milan italy",italy:"milan italy",german:"berlin",germany:"berlin",british:"london",english:"london",england:"london",uk:"london",american:"york",america:"york",usa:"york",nyc:"york",brazilian:"brazil",mexican:"mexico",spanish:"spain",greek:"greece",europe:"paris milan london berlin amsterdam",european:"paris milan london berlin amsterdam",muslim:"hijab modest",headscarf:"hijab",abaya:"modest",fall:"autumn",cold:"winter",hot:"summer",beanie:"beanie",tan:"beige camel",cream:"beige white",gray:"grey",gold:"yellow",mustard:"yellow",burgundy:"red",maroon:"red",lilac:"purple",khaki:"green beige",olive:"green",guy:"men",guys:"men",boys:"men",girls:"women",girl:"women",lady:"women",ladies:"women",man:"men",woman:"women",male:"men",female:"women",couples:"couple",rainy:"rain umbrella",snowy:"snow",fur:"fur",sundress:"dress"};
const COLOURS=new Set("black white grey navy blue green red orange yellow brown beige camel pink purple".split(" "));
const WORDS=new Map(),wordsOf=(t)=>{let w=WORDS.get(t);if(!w)WORDS.set(t,w=t.toLowerCase().split(/[^a-z0-9]+/));return w;};
const has2=(text,q)=>{const w=wordsOf(text);return (ALSO[q]||q).split(" ").some((o)=>w.some((x)=>x===o||(o.length>2&&x.startsWith(o))||(o.length>3&&o.endsWith("s")&&x===o.slice(0,-1))||(o.length>3&&o.endsWith("es")&&x===o.slice(0,-2))));};
const season=(t)=>(t<=6?"winter ":"")+(t>=6&&t<=14?"autumn ":"")+(t>=12&&t<=20?"spring ":"")+(t>=22?"summer ":"");
function findStyle(text){
  const q=text.toLowerCase().replace(/[^a-z0-9\- ]/g," ").split(/\s+/).filter((x)=>x&&!SKIP.has(x));if(!q.length)return null;
  const colour=(x)=>COLOURS.has(x)||["tan","cream","gray","gold","mustard","burgundy","maroon","lilac","khaki","olive"].includes(x);
  const pair=q.map((x,n)=>{const next=q[n+1];return colour(x)&&next&&!colour(next)&&LOOKS.some((l)=>has2(l.name,next))?next:null;});
  return (k)=>{const items=k.name.split(/,|\band\b/),all=[k.name,k.tags||"",k.occ,season(k.t),k.style==="M"?"men":"women"].join(" ");
    return q.every((x,n)=>pair[n]?items.some((i)=>has2(i,x)&&has2(i,pair[n])):has2(all,x));};
}
// same temperature first; neighbours are shuffled the same way every time so the wall looks mixed
const mixed=(id)=>{let h=7;for(const c of id)h=(h*31+c.charCodeAt(0)*17)%9973;return h;};
LOOKS.forEach((k)=>{if(k.pieces.some((x)=>x&&SHOE.test(GARMENTS[x].name)))return;while(k.pieces.length<3)k.pieces.push(null);if(k.pieces[3])k.pieces.push(null);const n=k.pieces[3]?k.pieces.length-1:3;k.pieces[n]=shoesFor(k);k.guess=n;});
function drawFeed(){
  const el=$("feed");if(!el)return;const w=wx(),want=findStyle(S.style2),gap=(k)=>w?Math.abs(k.t-w.feels):0;
  const sport=want&&findSport(S.style2);let found=LOOKS.filter((k)=>suits(k)&&(!want||want(k)));const boards=sport?boardsFor(sport):[],none=sport&&!found.length;
  const order=(l)=>l.sort((a,b)=>Math.floor(gap(a)/2)-Math.floor(gap(b)/2)||mixed(a.id)-mixed(b.id));
  const all=order(found),more=want&&found.length&&found.length<(sport?10:6)||none?order(LOOKS.filter((k)=>suits(k)&&(!sport||k.occ==="Sport")&&!found.includes(k)&&(sport||!w||near(k,8)))):[];
  const fit=w?all.filter((k)=>near(k,4)):all,rest=w?all.filter((k)=>!near(k,4)):[];
  $("feedname").textContent=!w?"All looks":boards.length?(SPORTS[sport].indoor?"Indoors":"For "+deg(w.feels)):fit.length||!all.length?"Worn at about "+deg(w.feels):"Closest to "+deg(w.feels);
  $("noq").hidden=!S.style2;
  if(!all.length&&!boards.length){delete WALLS.wardrobe;el.innerHTML=`<div class="none" style="height:260px"><span>No looks for \u201c${esc(S.style2.trim())}\u201d yet. Try leather jacket, vintage or streetwear.</span></div>`;return;}
  const ideas={list:boards,title:none?`No ${(sport||"").toLowerCase()} photos yet. Here are ${(sport||"").toLowerCase()} outfits.`:`${sport} outfits`};
  wall(el,"wardrobe",none?[ideas,{list:more,title:"People in other sports"}]:[{list:fit},ideas,{list:rest,title:fit.length||boards.length?"For warmer or colder days":""},{list:more,title:sport?"People in other sports":"More looks for this weather"}]);
}
function drawWardrobe(){
  const w=wx(),book=S.view==="Lookbook",left=document.querySelector("#wardrobe .bar")?.scrollLeft||0;let body;
  if(book){
    body=`<label class="which small">${icon(P.search,18)}<input id="styleq" aria-label="Search a style" placeholder="Search a style" autocomplete="off" autocorrect="off" enterkeyhint="search" maxlength="40" value="${esc(S.style2)}"><button data-a="noq" id="noq" aria-label="Clear and search again">${icon(P.x,16)}</button></label><div class="filter"><span id="feedname"></span><div role="group" aria-label="Show">${["Women","Men","All"].map((s)=>`<button data-a="style" data-v="${s}" aria-pressed="${s===S.style}">${s}</button>`).join("")}</div></div><div id="feed"></div>`;
  }else{
    if(S.show!=="All"&&!has(S.show))S.show="All";
    const list=S.pins.map(byId).filter((k)=>S.show==="All"||groupOf(k.id)===S.show);
    body=`<div class="bar" style="padding:6px 20px 14px">${chip("All",S.show==="All","show","All")}${S.bubbles.map((b)=>b.id===S.show?`<button class="chip pencil" data-a="edit" data-v="${esc(b.id)}" aria-pressed="true" aria-label="Rename ${esc(b.name)}">${esc(b.name)}${icon(P.pen,16)}</button>`:chip(b.name,false,"show",b.id)).join("")}<button class="chip plain" data-a="edit">${icon(P.pen,16)}Edit</button></div>${list.length?columns(list):`<div class="none" style="height:300px"><span>${S.pins.length?"Nothing in this group yet.":"Tap the hanger on a look you like and it shows up here."}</span>${S.pins.length?"":'<button class="chip" data-a="lookbook">Open the lookbook</button>'}</div>`}`;
  }
  $("wardrobe").innerHTML=`<div class="views" role="group" aria-label="Wardrobe view">${[["Lookbook","Lookbook",P.search],["Closet","My closet",P.hanger]].map(([v,n,d])=>`<button data-a="view" data-v="${v}" aria-pressed="${v===S.view}">${icon(d,20)}${n}</button>`).join("")}</div>${body}`;
  if(book)drawFeed();
  const bar=document.querySelector("#wardrobe .bar");if(bar)bar.scrollLeft=left;
}
function drawTabs(){
  $("today").hidden=S.tab!=="Today";$("wardrobe").hidden=S.tab!=="Wardrobe";const w=wx();
  $("tabs").innerHTML=[["Today",SKY[w?skyOf(w):"cloud"].tab],["Wardrobe",P.hanger]].map(([n,d])=>`<button data-a="tab" data-v="${n}" aria-current="${n===S.tab?"page":"false"}">${icon(d)}${n}</button>`).join("");
}
function drawLook(){
  const k=S.look&&byId(S.look);if(!k){$("look").innerHTML="";return;}
  const on=S.pins.includes(k.id),wait=still()?0:1;
  $("look").innerHTML=`<div class="dis" id="lookbox" role="dialog" aria-label="${esc(k.name)}"><div class="shot"><div class="frame" style="aspect-ratio:${k.ratio.join("/")}">${k.board?picture(k):`<img alt="${esc(k.name)}" src="${k.big||k.src}" style="background:#234257 url('${k.src}') center/cover"><div class="scan"></div>`}${k.pieces.map((x,n)=>x&&k.at[n]?`<button class="spot pop" data-a="part" data-v="${n}" aria-pressed="false" aria-label="${esc(GARMENTS[x].name)}" style="left:${k.at[n][0]}%;top:${k.at[n][1]}%;animation-delay:${wait*(350+n*150)}ms"><i></i></button>`:"").join("")}</div><button class="round" data-a="close" aria-label="Back" style="left:12px">${icon(P.back)}</button><button class="round ${on?"pinned":""}" id="lookpin" data-a="pin" data-v="${k.id}" aria-pressed="${on}" aria-label="${on?"Remove":"Save"} this look" style="right:12px">${icon(P.hanger)}</button></div><div class="info"><div><b>${esc(k.name)}</b><small>${k.board?`${esc(k.board)} outfit idea`:`Photo: ${esc(k.by)}, Unsplash`}</small></div><span id="lookgroup"></span></div><div class="bar parts">${k.pieces.map((x,n)=>x&&`<div class="part rise" id="part${n}" style="animation-delay:${wait*(900+n*130)}ms"><button data-a="part" data-v="${n}" aria-pressed="false"><img alt="" src="${GARMENTS[x].src}">${esc(GARMENTS[x].name)}<small>${k.board?"":n===k.guess?"Suggested":isReal(x,k.id)?"":"Similar"}</small></button><a href="${esc(GARMENTS[x].shop)}" target="_blank" rel="noopener noreferrer" aria-label="Shop for something like the ${esc(GARMENTS[x].name)}">Shop similar</a></div>`).filter(Boolean).join("")}</div>${on?"":'<h2 class="alike">More like this</h2><div id="alike"></div>'}</div>`;
  if(on)delete WALLS.lookbox;else wall($("alike"),"lookbox",[{list:k.board?boardsFor(k.board,k.style).filter((o)=>o.id!==k.id):similar(k)}]);
  drawLookState();
}
function drawPins(id){const on=S.pins.includes(id);document.querySelectorAll(`.pin [data-a=pin][data-v="${id}"]`).forEach((b)=>{b.classList.toggle("pinned",on);b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",(on?"Remove ":"Save ")+byId(id).name);});}
function drawLookState(){
  if(!S.look||!$("lookpin"))return;const on=S.pins.includes(S.look),b=$("lookpin");
  b.classList.toggle("pinned",on);b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",(on?"Remove":"Save")+" this look");
  $("lookgroup").innerHTML=on?`<button data-a="name" data-v="${S.look}" aria-label="Saved in ${esc(groupName(S.look))}. Move it">${esc(groupName(S.look))}${icon(P.down,16)}</button>`:"";$("lookgroup").style.display="contents";
  document.querySelectorAll("#look [data-a=part]").forEach((e)=>e.setAttribute("aria-pressed",+e.dataset.v===S.sel));
  document.querySelectorAll("#look .part").forEach((e)=>e.classList.toggle("on",e.id==="part"+S.sel));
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
  if(s.type==="name"){const k=byId(s.id);label="Choose a group";body=`<div style="display:flex;gap:14px;align-items:center;margin-bottom:16px"><span class="thumb">${picture(k)}</span><h2 style="margin:0">Where does this go?</h2></div><div class="wrap">${S.bubbles.map((b)=>chip(b.name,b.id===groupOf(k.id),"move",b.id)).join("")}</div><div class="line"><input class="field" id="newgroup" maxlength="24" aria-label="New group name" placeholder="Or name your own, like Gym"><button class="sq" data-a="add" style="padding:0 18px">Add</button></div><button class="big" data-a="done" style="margin-top:14px">Done</button>`;}
  if(s.type==="edit"){label="Edit groups";body=`<h2>Rename your buttons</h2>${S.bubbles.map((b)=>`<div class="line"><input class="field" data-rename="${esc(b.id)}" maxlength="24" aria-label="Group name" value="${esc(b.name)}" style="font-weight:600">${S.bubbles.length>1?`<button class="sq" data-a="remove" data-v="${esc(b.id)}" aria-label="Remove ${esc(b.name)}">${icon(P.x,18)}</button>`:""}</div>`).join("")}<div class="line"><input class="field" id="newgroup" maxlength="24" aria-label="New group" placeholder="Add your own, like Gym"><button class="sq" data-a="add" style="padding:0 18px">Add</button></div><button class="big" data-a="done" style="margin-top:14px">Done</button>`;}
  $("sheet").innerHTML=`<div class="back"><button class="shade" data-a="done" aria-label="Close"></button><div class="panel" role="dialog" aria-label="${label}">${body}</div></div>`;
  if(s.type==="place")drawResults();
}
function drawStart(){
  $("start").innerHTML=S.started?"":`<div class="first"><h1>What should we show you?</h1>${[["Women",["teddy_coat","jeanslight","beanie_shoes"]],["Men",["trench_coat","greytr","brogues"]],["All",["beige","blackjeans","white"]]].map(([n,x])=>`<button class="pick" data-a="begin" data-v="${n}">${n}<span>${x.map((g)=>`<img alt="" src="${GARMENTS[g].src}">`).join("")}</span></button>`).join("")}</div>`;
}
function drawToday(){drawTop();drawStage();}
function drawAll(){drawToday();drawWardrobe();drawTabs();}

/* ---------- what each tap does ---------- */
function addGroup(){
  const el=$("newgroup"),n=el?el.value.trim():"";if(!n)return null;
  const hit=S.bubbles.find((b)=>b.name.trim().toLowerCase()===n.toLowerCase());if(hit)return hit.id;
  const id="own-"+Date.now();S.bubbles.push({id,name:n});return id;
}
const DO={
  tab:(v)=>{S.tab=v;toast("");drawAll();$("wardrobe").scrollTop=0;},
  plan:(v)=>{S.plan=v;S.seekSport=null;drawToday();},
  nosport:()=>{S.sport="";S.seekSport=null;save();$("which").value="";$("which").focus();drawSport();drawStage();},
  noq:()=>{S.style2="";$("styleq").value="";$("styleq").focus();drawFeed();$("wardrobe").scrollTop=0;},
  place:()=>{S.sheet={type:"place"};drawSheet();},
  locate,retry:loadWeather,
  city:(v)=>{const c=S.results[+v];setPlace({name:c.name,lat:+c.latitude.toFixed(2),lon:+c.longitude.toFixed(2)},false);drawSheet();},
  open:(v)=>{if(S.look){S.trail.push([S.look,$("lookbox").scrollTop]);}else S.trail=[];S.look=v;S.sel=null;toast("");drawLook();},
  close:()=>{const back=S.trail.pop();S.look=back?back[0]:null;S.sel=null;drawLook();if(back){const box=$("lookbox");while(WALLS.lookbox&&box.scrollHeight-box.clientHeight<back[1]&&WALLS.lookbox.part<WALLS.lookbox.parts.length)grow(WALLS.lookbox);box.scrollTop=back[1];}},
  part:(v)=>{S.sel=+v;drawLookState();$("part"+v).scrollIntoView({behavior:still()?"auto":"smooth",inline:"center",block:"nearest"});},
  pin:(v)=>{const on=S.pins.includes(v);S.pins=on?S.pins.filter((x)=>x!==v):[v,...S.pins];save();drawToday();if(S.view!=="Lookbook")drawWardrobe();drawPins(v);drawLookState();toast(on?"":S.look===v?"":"Saved to "+groupName(v),v);},
  name:(v)=>{toast("");S.sheet={type:"name",id:v};drawSheet();},
  move:(v)=>{S.groups[S.sheet.id]=v;save();drawSheet();drawLookState();},
  add:()=>{const id=addGroup();if(!id)return;if(S.sheet.type==="name")S.groups[S.sheet.id]=id;save();drawSheet();drawLookState();},
  remove:(v)=>{if(S.bubbles.length<2)return;S.bubbles=S.bubbles.filter((b)=>b.id!==v);if(S.plan===v)S.plan=S.bubbles[0].id;save();drawSheet();},
  done:()=>{const t=S.sheet?.type;if(t==="name"||t==="edit"){const id=addGroup();if(id&&t==="name")S.groups[S.sheet.id]=id;S.bubbles.forEach((b)=>{b.name=b.name.trim()||(b.id.startsWith("own-")?"My group":b.id);});save();drawAll();}S.sheet=null;S.results=null;S.seek="";drawSheet();drawLookState();},
  edit:(v)=>{S.sheet={type:"edit"};drawSheet();const f=v&&[...document.querySelectorAll("[data-rename]")].find((x)=>x.dataset.rename===v);if(f){f.focus();f.select();}},
  view:(v)=>{S.view=v;toast("");drawWardrobe();$("wardrobe").scrollTop=0;},
  show:(v)=>{S.show=v;drawWardrobe();},
  style:(v)=>{S.style=v;save();drawAll();},
  // from "what to wear" to photos of people dressed for the same thing, in the same weather
  ideas:()=>{S.style2=S.plan==="Sport"?S.sport||"Sport":FRESH.bubbles.some((b)=>b.id===S.plan)?S.plan:"";DO.lookbook();},
  lookbook:()=>{S.view="Lookbook";DO.tab("Wardrobe");},
  begin:(v)=>{S.style=v;S.started=true;save();drawStart();drawAll();if(!S.place)DO.place();}
};
document.addEventListener("click",(e)=>{
  const b=e.target.closest("[data-a]");
  if(b)DO[b.dataset.a](b.dataset.v);
});
document.addEventListener("input",(e)=>{
  if(e.target.id==="seek")search(e.target.value);
  if(e.target.id==="styleq"){S.style2=e.target.value;drawFeed();}
  if(e.target.id==="which"){const t=e.target.value,hit=findSport(t);S.sport=hit||"";S.seekSport=hit||!t.trim()?null:t;save();drawSport();drawStage();}
  const id=e.target.dataset.rename;if(id){S.bubbles.find((b)=>b.id===id).name=e.target.value;save();}
});
document.addEventListener("keydown",(e)=>{
  if(e.key==="Escape"){if(S.sheet)DO.done();else if(S.look)DO.close();}
  if(e.key==="Enter"&&e.target.id==="styleq")e.target.blur();
  if(e.key==="Enter"&&e.target.id==="which"){e.target.blur();drawSport();}
  if(e.key==="Enter"&&e.target.id==="newgroup")DO.add();
  if(e.key==="Enter"&&e.target.id==="seek"&&Array.isArray(S.results)&&S.results.length)DO.city(0);
});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&S.place&&(!wx()||Date.now()-wx().at>15*60000))loadWeather();});
drawAll();drawStart();
if(S.started){if(S.place)loadWeather();else DO.place();}
