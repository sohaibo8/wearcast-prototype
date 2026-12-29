"use strict";
/* WearCast prototype. Everything is saved on this device only.
   Weather: open-meteo.com. City name from your position: bigdatacloud.net. */
const $=(id)=>document.getElementById(id);
const esc=(s)=>String(s).replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
// temperatures are kept in Celsius and only shown in Fahrenheit
const inF=()=>S.unit==="F",shown=(c)=>Math.round(inF()?Math.round(c)*1.8+32:c);
const deg=(c)=>{const n=shown(c);return (n<0?"\u2212":"")+Math.abs(n)+"\u00b0";};
const INDEX=new Map(LOOKS.map((k)=>[k.id,k])),byId=(id)=>INDEX.get(id);
const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;


/* ---------- icons ---------- */
const P={sun:"M12 7.5a4.5 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9M12 4V2.500M12 21.500V20M4 12H2.500M21.500 12H20M6.300 6.300 5.300 5.300M18.700 18.700l-1-1M17.700 6.300l1-1M5.300 18.700l1-1",moon:"M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z",cloud:"M7 15.500a4 4 0 0 1 .3-8 5.600 5.600 0 0 1 10.700 1.300 3.400 3.400 0 0 1-.5 6.700Z",rain:"M8 18.500l-1 3M12.500 18.500l-1 3M17 18.500l-1 3",snow:"M8 19.500h.01M12.500 21.500h.01M17 19.500h.01",hanger:"M12 9V8a2.500 2.500 0 1 0-2.500-2.500M12 9 2.500 16.500c-1 1-.5 2.500 1 2.500h17c1.500 0 2-1.500 1-2.500Z",locate:"M12 5V2M12 22v-3M5 12H2M22 12h-3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",down:"M6 9l6 6 6-6",Women:"M12 3.500a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11M12 14.500v6.500M9 18h6",Men:"M10 8.500a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11M14 10l6-6M15 4h5v5",home:"M3.500 11.500 12 4l8.500 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20",photos:"M8.500 3.500h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2ZM6.500 14.500l4-4 4 4 2-2 4 4M16.500 8h.01M3.500 7.500v11a2 2 0 0 0 2 2h11",back:"M15 5l-7 7 7 7",pen:"M4 20h4L19 9l-4-4L4 16Z",x:"M6 6l12 12M18 6L6 18",next:"M9 5l7 7-7 7",search:"M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13M15.500 15.500 20 20",pin:"M9 3h6l-1 6 4 4H6l4-4-1-6ZM12 13v8"};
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
const FRESH={started:false,style:"All",pins:[],groups:{},bubbles:["Office","Sport","Casual","Evening"].map((n)=>({id:n,name:n})),place:null,here:false,wx:null,unit:"C"};
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const S={...FRESH,...saved,tab:"Today",view:"Lookbook",show:"All",look:null,sel:null,pick:null,sheet:null,seekSport:null,style2:"",trail:[],ask:null,askText:"",askMiss:"",askAt:0,busy:false,error:"",results:null,seek:""};
S.cat="All";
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
    const d=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,wind_gusts_10m&hourly=temperature_2m,apparent_temperature,weather_code,precipitation,precipitation_probability,wind_gusts_10m,uv_index,is_day&timezone=auto&forecast_days=8`);
    if(mine!==asked)return;
    const from=Math.max(0,d.hourly.time.findIndex((t)=>t.slice(0,13)===d.current.time.slice(0,13)));
    const H=d.hourly,sure=(i)=>{const k=kind(H.weather_code[i]);return k==="rain"&&(H.precipitation_probability[i]??100)<30&&(H.precipitation[i]??1)<.2?"cloud":k;};
    const week=H.time.slice(from).map((t,n)=>{const i=from+n;return {d:t.slice(0,10),day:H.is_day[i],code:H.weather_code[i],h:+t.slice(11,13),t:H.temperature_2m[i],feels:H.apparent_temperature[i],k:sure(i),mm:H.precipitation[i]||0,gust:H.wind_gusts_10m[i]||0,uv:H.uv_index[i]||0};}),hrs=week.slice(0,16);
    S.wx={at:Date.now(),key:lat+","+lon,now:d.current.temperature_2m,feels:d.current.apparent_temperature,k:kind(d.current.weather_code),code:d.current.weather_code,day:!!d.current.is_day,wind:d.current.wind_speed_10m||0,gust:d.current.wind_gusts_10m||0,hrs,week};save();loadAir(mine,lat,lon);
  }catch{if(mine!==asked)return;S.error=wx()?"Couldn\u2019t refresh the weather. Showing the last one.":"The weather didn\u2019t load.";}
  S.busy=false;drawAll();
}
const wx=()=>S.wx&&S.place&&S.wx.key===S.place.lat+","+S.place.lon?S.wx:null;
async function loadAir(mine,lat,lon){
  try{
    const a=(await getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=us_aqi&timezone=auto&forecast_days=7`)).hourly;
    if(mine!==asked||!S.wx)return;
    const at=new Map(a.time.map((t,n)=>[t.slice(0,13),a.us_aqi[n]]));
    for(const x of S.wx.week)x.air=at.get(x.d+"T"+String(x.h).padStart(2,"0"))??null;
    S.wx.hrs=S.wx.week.slice(0,16);save();drawToday();
  }catch{}
}
// the weather the advice is for: now, or the hour the person told the bot
function view(){
  const w=wx(),p=S.ask;if(!w||!p)return w;
  const span={sport:2,office:9}[p.id]||5,i=p.when?(w.week||[]).findIndex((x)=>x.d===p.when.d&&x.h===p.when.h):-1;
  if(i<0)return {...w,span};
  const x=w.week[i];return {...w,now:x.t,feels:x.feels,k:x.k,code:x.code,day:!!x.day,wind:x.gust*.6,gust:x.gust,hrs:w.week.slice(i,i+16),span,planned:true};
}
const skyOf=(w)=>w.k==="clear"?(w.day?"sun":"night"):w.k;
const clock=(h)=>String(h).padStart(2,"0")+":00";
/* ---------- what to wear: looks at the whole day ahead, not only this minute ---------- */
// 0 freezing, 1 cold, 2 cool, 3 mild, 4 warm, 5 very warm, 6 hot (from what it feels like)
const level=(t)=>{const n=[0,7,13,18,23,28].findIndex((x)=>Math.round(t)<=x);return n<0?6:n;};
function dayAhead(w){
  // the next 12 hours, without the middle of the night when people are asleep
  const hrs=w.span?w.hrs.slice(0,w.span+1):w.hrs.slice(0,13).filter((x,n)=>n===0||x.h>=6),nowWord=w.planned?"at "+clock(hrs[0].h):"now",later=hrs.slice(1),f=w.feels,all=[f,...later.map((x)=>x.feels)].sort((a,b)=>a-b);
  const low=later.reduce((a,b)=>b.feels<a.feels?b:a,later[0]||hrs[0]),high=later.reduce((a,b)=>b.feels>a.feels?b:a,later[0]||hrs[0]);
  const sun=(x)=>x.k==="clear"||x.k==="cloud"?x.uv||0:0,top=hrs.reduce((a,b)=>sun(b)>sun(a)?b:a),rain=w.k==="rain"?hrs[0]:later.find((x)=>x.k==="rain"),snow=w.k==="snow"?hrs[0]:later.find((x)=>x.k==="snow");
  const foul=hrs.reduce((a,b)=>(b.air||0)>(a.air||0)?b:a);
  return {air:foul.air||0,f,mid:all[all.length>>1],low,high,lo:Math.min(f,low.feels),hi:Math.max(f,high.feels),rain,snow,mm:hrs.reduce((a,x)=>a+(x.mm||0),0),gust:Math.max(w.gust||0,...hrs.map((x)=>x.gust||0)),uv:sun(top),nowWord,uvAt:top===hrs[0]?nowWord:"at "+clock(top.h),warmAt:later.find((x)=>level(x.feels)>=4)};
}
const UMBRELLA_MAX=45; // gusts in km/h above which an umbrella turns inside out
function warning(w){
  const d=dayAhead(w);
  if(S.ask?.id==="baby")return babyWarning(d,w);
  return w.code>=95?"Thunderstorm now. Stay indoors if you can.":d.f<=-15?"Dangerously cold. Cover your face and hands.":d.hi>=38?"Dangerous heat. Stay in the shade and drink water.":d.air>300?"Dangerous air. Stay indoors if you can.":d.gust>=75?"Very strong wind. Take care outside.":d.air>150&&S.ask?.id==="sport"&&!SPORTS[S.ask.sport].indoor?"Bad air outside. Better to train indoors.":"";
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

/* ---------- what is in a photo, and finding it on Google ---------- */
const PLAINWORD=[[/\b(sweater|pullover)\b/g,"jumper"],[/\bsweatshirt\b/g,"hoodie"],[/\b(pants|slacks)\b/g,"trousers"],[/\bsweatpants\b/g,"joggers"],[/\bsneakers\b/g,"trainers"],[/\bturtleneck\b/g,"roll neck"],[/\bgray\b/g,"grey"],[/\bdenim jeans\b/g,"jeans"]];
const cap1=(t)=>t[0].toUpperCase()+t.slice(1);
LOOKS.forEach((k)=>{
  // photos without their own list use their name, which was written by hand
  k.old=k.name;if(!k.parts)k.parts=k.name.split(/, /).map((x)=>x.toLowerCase());
  else k.name=cap1(k.parts.map((x)=>PLAINWORD.reduce((t,[a,b])=>t.replace(a,b),x)).join(", "));
});
const partName=(x)=>cap1(PLAINWORD.reduce((t,[a,b])=>t.replace(a,b),x));
// Google can only look at a photo that is on the internet; otherwise it gets the words
// which part of the photo to show when there is no true picture of a piece
const zoomOn=(x,n)=>n&&/jumper|sweater|neck|shirt|tee|\btop\b|tie|blouse|vest|waistcoat|polo/.test(x)?"chest":/\bhat|cap|beanie|beret|glasses/.test(x)?"high":/pants|trousers|jeans|skirt|shorts|leggings|joggers/.test(x)?"low":/shoes|boots|sneakers|heels|sandals|loafers/.test(x)?"feet":"mid";
// a piece with an exact name goes straight to products; a bare "jacket" or a whole outfit needs the photo
const shopFor=(k,what)=>"https://www.google.com/search?tbm=shop&q="+encodeURIComponent((k.style==="W"?"women\u2019s ":k.style==="M"?"men\u2019s ":"")+what);
const exact=(what)=>/\S \S/.test(what||"");
function onGoogle(k,what){
  if(exact(what))return shopFor(k,what);
  const who=k.style==="W"?"women\u2019s ":k.style==="M"?"men\u2019s ":"",pic=/^https:/.test(k.src)?k.src.split("?")[0]+(/unsplash/.test(k.src)?"?w=1000&q=80&fm=jpg&fit=max":""):"";
  if(pic)return "https://lens.google.com/uploadbyurl?url="+encodeURIComponent(pic)+"&q="+encodeURIComponent(what?`buy ${who}${what} like this`:`list every piece in this ${who}outfit and where to buy the closest match`);
  return "https://www.google.com/search?tbm=shop&q="+encodeURIComponent(who+(what||k.parts.join(", ")));
}

// any piece in the photo: the person taps it, and Google gets only that part. x, y and size are shares of the photo
const SIZES=[.09,.16,.24,.36,.52,.75],canPick=(k)=>/^https:\/\/images\.unsplash/.test(k.src);
function pickBox(){const f=SIZES[S.pick.n],c=(v)=>Math.min(1-f/2,Math.max(f/2,v));return {f,x:c(S.pick.x),y:c(S.pick.y)};}
function pickPhoto(k,w){
  const {f,x,y}=pickBox(),h=Math.round(w*k.ratio[1]/k.ratio[0]);
  return k.src.split("?")[0]+`?fm=jpg&q=85&w=${w}&h=${h}&fit=crop&crop=focalpoint&fp-x=${x.toFixed(3)}&fp-y=${y.toFixed(3)}&fp-z=${(1/f).toFixed(3)}`;
}
// the clothes themselves, cut out of the photo
const outline=(l)=>l.map((s)=>{
  const p=s.split(" ").map((x)=>x.split(",").map(Number)),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],at=(n)=>p[n%p.length];
  return "M"+mid(at(0),at(1))+p.map((_,n)=>`Q${at(n+1)} ${mid(at(n+1),at(n+2))}`).join("")+"Z";
}).join("");
function cutCards(k,wait){
  const c=CUTS[k.id],[w,h]=c.size;
  return `<div class="bar parts cuts">${c.pieces.map((whole,n)=>{const l=c.card?.[n]||whole;
    const pts=l.join(" ").split(" ").map((p)=>p.split(",").map(Number)),xs=pts.map((p)=>p[0]),ys=pts.map((p)=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
    return `<div class="part rise" style="animation-delay:${wait*(500+n*130)}ms"><button data-a="cut" data-v="${n}" aria-pressed="false"><svg viewBox="${x} ${y} ${Math.max(...xs)-x} ${Math.max(...ys)-y}" aria-hidden="true"><clipPath id="cut${n}"><path clip-rule="evenodd" d="${outline(l)}"/></clipPath><image href="${esc(k.big||k.src)}" width="${w}" height="${h}" clip-path="url(#cut${n})"/></svg>${esc(partName(k.parts[n]))}</button><a href="${esc(shopFor(k,k.parts[n]))}" target="_blank" rel="noopener noreferrer" aria-label="Find similar ${esc(k.parts[n])} online">Find similar</a></div>`;
  }).join("")}</div>`;
}
function drawCut(n){
  const k=byId(S.look),c=CUTS[k.id];if(!c)return;
  const old=$("cutshade");if(old)old.remove();
  document.querySelectorAll(".cuts button").forEach((b)=>b.setAttribute("aria-pressed",+b.dataset.v===n));
  if(n==null)return;
  const [w,h]=c.size;
  document.querySelector(".frame .tap").insertAdjacentHTML("beforebegin",`<svg id="cutshade" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path fill-rule="evenodd" d="M0,0H${w}V${h}H0Z${outline(c.pieces[n])}"/></svg>`);
}
function drawPick(){
  const k=S.look&&byId(S.look),ring=$("ring"),card=$("pickcard");if(!k||!ring)return;
  ring.hidden=card.hidden=!S.pick;$("taphint").hidden=!!S.pick;if(!S.pick)return;
  const {f,x,y}=pickBox(),who=k.style==="W"?"women\u2019s ":k.style==="M"?"men\u2019s ":"";
  ring.style.cssText=`left:${(x-f/2)*100}%;top:${(y-f/2)*100}%;width:${f*100}%;height:${f*100}%`;
  const at=`background-image:url('${k.big||k.src}');background-size:${100/f}%;background-position:${f===1?0:(x-f/2)/(1-f)*100}% ${f===1?0:(y-f/2)/(1-f)*100}%;aspect-ratio:${k.ratio.join("/")}`;
  card.innerHTML=`<i class="cut" style="${esc(at)}"></i><div><b>This piece</b><div class="size"><button data-a="size" data-v="-1" aria-label="Smaller frame" ${S.pick.n?"":"disabled"}>\u2212</button><button data-a="size" data-v="1" aria-label="Bigger frame" ${S.pick.n<SIZES.length-1?"":"disabled"}>+</button></div></div><a href="${esc("https://lens.google.com/uploadbyurl?url="+encodeURIComponent(pickPhoto(k,800))+"&q="+encodeURIComponent(`buy ${who}clothes like this piece`))}" target="_blank" rel="noopener noreferrer">Find similar</a>`;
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
const near=(k,n)=>Math.abs(k.t-view().feels)<=n;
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
const boardsFor=(sport,style)=>BOARDS.filter((k)=>k.board===sport&&(style?k.style===style:suits(k))&&(k.band==="any"||k.band===(wx()?band(view().feels):"mild")));
// a few outfits from each sport in turn
const everySport=()=>{const l=Object.keys(SPORTS).map((x)=>boardsFor(x)),out=[];for(let n=0;n<4;n++)for(const b of l)if(b[n])out.push(b[n]);return out;};
const picture=(k)=>k.board?`<span class="board">${k.pieces.filter(Boolean).map((x)=>`<img alt="" src="${GARMENTS[x].src}">`).join("")}</span>`:`<img alt="" loading="lazy" decoding="async" onerror="this.closest('.pin').remove()" src="${k.src}" width="${k.ratio[0]}" height="${k.ratio[1]}">`;
// small drawings for things there is no photo of
const drawn=(body)=>"data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 42">${body}</svg>`);
const THINGS={
  mask:drawn('<path d="M7 17C2 15 1 25 7 27M27 17c5-2 6 8 0 10" fill="none" stroke="#7F93A3" stroke-width="2"/><path d="M6 15c4 0 7-3 11-3s7 3 11 3v9c0 5-6 8-11 8S6 29 6 24z" fill="#fff" stroke="#7F93A3" stroke-width="1.500"/><path d="M10 19.500h14M10 23.500h14" stroke="#9DB4C4" stroke-width="1.500" stroke-linecap="round"/>'),
  torch:drawn('<path d="M10 4h14l-3 10v22a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3V14z" fill="#22303C"/><path d="M10 4h14l-1.500 5h-11z" fill="#FFC95C"/><circle cx="17" cy="21" r="2" fill="#fff"/>'),
  glasses:drawn('<path d="M2 17h30" stroke="#22303C" stroke-width="2.500"/><path d="M3 17h12v4a6 6 0 0 1-12 0zM19 17h12v4a6 6 0 0 1-12 0z" fill="#22303C"/><path d="M6 19l3 5M22 19l3 5" stroke="#7F93A3" stroke-width="1.500" stroke-linecap="round"/>'),
  cream:drawn('<rect x="11" y="3" width="12" height="8" rx="2" fill="#E08A2E"/><rect x="7" y="10" width="20" height="29" rx="5" fill="#FFC95C"/><circle cx="17" cy="24" r="4.500" fill="#fff"/><path d="M17 15.500v2M17 30.500v2M8.500 24h2M23.500 24h2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'),
  water:drawn('<rect x="12" y="2" width="10" height="6" rx="2" fill="#22303C"/><path d="M11 9h12c3 3 4 5 4 9v17a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V18c0-4 1-6 4-9z" fill="#BFE0F5"/><path d="M7 22h20v13a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4z" fill="#4C9FDB"/>')
};
// the main page: plain clothes for this weather, no styling. [what to call it, picture for men, picture for women]
const OUTER=[["Winter coat","puffer_black","puffer_black"],["Warm coat","peacoat","beige"],["Jacket","zip_coat","denim"],["Light jacket","bomber_navy","denim"]];
const TOP=[["Thick jumper","jumper","jumper"],["Jumper","foldnavy","foldnavy"],["Thin jumper","jump_grey","jump_grey"],["T-shirt","tee","tee"],["T-shirt","tee","tee"],["T-shirt","tee","tee"],["Loose light shirt","linen_white","linen_white"]];
const LEGS=[["Warm trousers","blackjeans","blackjeans"],["Trousers","jeansnavy","jeansnavy"],["Trousers","jeansnavy","blackjeans"],["Trousers","jeanslight","blackjeans"],["Light trousers","joggers","joggers"],["Shorts or light trousers","shorts_navy","shorts_white"],["Thin trousers or shorts","trous_white","trous_white"]];
const FEET=[["Warm boots","mustard_shoes","mustard_shoes"],["Closed shoes","brogues","brogues"],["Trainers","white","white"],["Trainers","white","white"],["Trainers","white","white"],["Light shoes","white","sand_brown"],["Open or light shoes","white","sand_brown"]];
/* ---------- the bot: "where are you going?" ---------- */
// what people write, and where it leads. photos: [category, search words]
const PLANS=[
  {id:"baby",re:/\b(baby|babies|infant|newborn|toddlers?|pram|stroller|buggy)\b/,name:"your baby",photos:null},
  {id:"trad",re:/\b(eid|mehndi|mehendi|nikah?|walima|baraat|barat|dholki|mosque|masjid|jummah?|juma|namaz|shalwar|kurta)\b/,name:"traditional wear",photos:["All","kurta"]},
  {id:"wedding",re:/\b(wedding|shaadi|shadi|marriage|engagement|reception)\b/,name:"the wedding",photos:["All","wedding"]},
  {id:"office",re:/\b(office|work|working|meeting|interview|business|conference|presentation|client|job)\b/,name:"the office",photos:["Office",""]},
  {id:"evening",re:/\b(party|dinner|date|restaurant|birthday|club|clubbing|concert|bar|drinks|theatre|opera|night out)\b/,name:"the evening",photos:["Evening",""]},
  {id:"beach",re:/\b(beach|pool|swim|swimming|seaside|lake)\b/,name:"the beach",photos:["All","beach"]},
  {id:"home",re:/\b(home|sleep|relax|relaxing|chill|chilling|nothing|nowhere)\b/,name:"home",photos:["Casual",""]},
  {id:"casual",re:/\b(shopping|shop|mall|market|groceries|errands?|coffee|cafe|lunch|brunch|breakfast|friends?|family|uni|university|college|school|class|cinema|movies?|museum|park|picnic|city|town|airport|flight|flying|travel|travell?ing|trip|train|drive|driving|road trip|out|outside|casual|walk|doctor|dentist|hospital|salon|haircut|visit|zoo|church|temple|gurdwara)\b/,name:"going out",photos:["Casual",""]}
];
const VOCAB=[...new Set([...PLANS.flatMap((p)=>(p.re.source.match(/[a-z]{4,}/g)||[]).filter((x)=>p.re.test(x))),...Object.entries(SPORTS).flatMap(([n,x])=>[n.toLowerCase(),...x.also]),"toddler","cycling","bike","tomorrow","tonight","morning","evening","afternoon","monday","tuesday","wednesday","thursday","friday","saturday","sunday","weekend"])];
const PLAIN=new Set("going want wear what with have will need like take make late talk call this that then than from some time where when about into over early today later just very good nice long cold warm dark next week should would could after before around first left right kids child children pray prayer prom baggy instant".split(" "));
// one slip in a short word, two in a long one: "ruin" is run, "ofice" is office
function slips(a,b){
  const m=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=0;j<=b.length;j++)m[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const same=a[i-1]===b[j-1];m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(same?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])m[i][j]=Math.min(m[i][j],m[i-2][j-2]+1);}
  return m[a.length][b.length];
}
const spell=(x)=>{if(x.length<4||PLAIN.has(x)||VOCAB.includes(x))return x;let best=x,least=x.length>=7?3:2;for(const v of VOCAB){if(v[0]!==x[0]&&x.length<6)continue;const n=slips(x,v);if(n<least){least=n;best=v;}}return best;};
const DAYS=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
// "5 am", "17:30", "at 7", "tomorrow morning", "friday evening", "in 2 hours"
function readTime(q,id){
  const week=wx()?.week;if(!week||!week.length)return null;
  const nowH=week[0].h,days=[...new Set(week.map((x)=>x.d))];let m,h=null,day=null;
  if(m=q.match(/\bin (an?|\d{1,2}) ?(hours?|hrs?)\b/)){const x=week[+m[1]||1];return x?{d:x.d,h:x.h}:null;}
  const am=/\bmorning\b/.test(q),pm=/\b(afternoon|evening|tonight|night)\b/.test(q);
  if(m=q.match(/\b(\d{1,2})(?:[:.](\d{2}))? ?(am|pm|a m|p m)\b/))h=+m[1]%12+(m[3][0]==="p"?12:0);
  else if((m=q.match(/\b(\d{1,2})[:.]\d{2}\b/))||(m=q.match(/\b(?:at|around|by|from) (\d{1,2})\b/))||(m=q.match(/\b(\d{1,2}) ?(?:o ?clock|baje)\b/))){
    h=+m[1];if(h<12&&h>0&&!/\b0\d/.test(m[0])){if(pm)h+=12;else if(!am&&(h<=6||id==="evening"))h+=12;}}
  if(h===null)h=/\bnoon|midday\b/.test(q)?12:/\bmidnight\b/.test(q)?0:/\bearly\b/.test(q)&&am?6:am?8:/\bafternoon\b/.test(q)?15:/\bevening\b/.test(q)?18:/\b(tonight|night)\b/.test(q)?20:/\blunch\b/.test(q)?13:null;
  if(h!==null&&h>23)h=null;
  if(/\bday after tomorrow\b/.test(q))day=2;else if(/\b(tomorrow|tmrw|tmr|kal)\b/.test(q))day=1;
  else{const n=/\bweekend\b/.test(q)?6:DAYS.findIndex((x)=>new RegExp("\\b"+x+"\\b").test(q));if(n>=0)day=days.findIndex((d,i)=>i>=0&&new Date(d+"T12:00").getDay()===n);}
  if(h===null&&day===null){if(id==="evening"&&nowH<19)h=19;else return null;}
  if(h===null)h=day===0?nowH:{sport:8,office:9,evening:19}[id]||12;
  if(day===null||day===0&&h<nowH&&!/\btoday\b/.test(q)&&day===null)day=h<nowH?1:0;
  if(day===0&&h===nowH)return null;
  // "monday 8 am" said on a Monday afternoon means next Monday
  if(day===0&&h<nowH)day=DAYS.some((x)=>q.includes(x))?7:1;
  return days[day]?{d:days[day],h}:null;
}
const whenText=(t)=>{const days=[...new Set(wx().week.map((x)=>x.d))],n=days.indexOf(t.d),name=DAYS[new Date(t.d+"T12:00").getDay()];return (n===0?"today":n===1?"tomorrow":name[0].toUpperCase()+name.slice(1))+" at "+clock(t.h);};
function readPlan(text){
  const q=text.toLowerCase().replace(/[^a-z0-9:. ]/g," ").replace(/(\d)([a-z])/g,"$1 $2").split(/\s+/).filter(Boolean).map((x)=>spell(x.replace(/[.:]+$/,""))).join(" "),said=q.split(" ");
  // a baby shower is a party for grown-ups
  const baby=PLANS[0].re.test(q)&&!/\bbaby shower\b/.test(q),sport=baby||/\berrands?\b/.test(q)?null:Object.entries(SPORTS).find(([n,x])=>[n.toLowerCase(),...x.also].some((a)=>said.includes(a)));let plan=baby?PLANS[0]:/\bbaby shower\b/.test(q)?PLANS.find((p)=>p.id==="evening"):PLANS.slice(1).find((p)=>p.re.test(q));
  // "a walk to the office" is about the office, "a run in the park" is about the run
  if(sport&&!(plan&&["trad","wedding","office","evening"].includes(plan.id)))plan={id:"sport",sport:sport[0],name:(sport[0]==="Gym"?"the ":"")+sport[0].toLowerCase(),photos:["All",sport[0].toLowerCase()]};
  else if(/\b(cycling|cycle|bike|biking|bicycle)\b/.test(q)&&!baby&&(!plan||plan.id==="casual"))plan={id:"sport",sport:"Running",name:"cycling",photos:null};
  const when=readTime(q,plan?.id);
  // only a time, like "7 pm": plain clothes for that hour
  if(!plan&&when)plan=PLANS.find((p)=>p.id==="casual");
  if(!plan)return null;
  return {...plan,when,photos:plan.id==="wedding"&&southAsia()?["All","kurta"]:plan.photos};
}
// in Pakistan, India, Bangladesh and Sri Lanka a wedding usually means traditional clothes
const southAsia=()=>S.place&&S.place.lat>5&&S.place.lat<37&&S.place.lon>60.5&&S.place.lon<93;
// babies up to 2: thin layers that come off one by one. Checked against NHS and children's hospital advice
function babyWear(d,now){
  const g=(k)=>[GARMENTS[k].name,k,k],l=[g("baby_body")];
  if(now<=3)l.push(g("baby_sleep"));else if(now===4)l.push(g("baby_light"));
  if(now<=3)l.push(g("baby_knit"));
  if(now<=1)l.push(g("baby_snow"));else if(now===2)l.push(g("baby_jacket"));
  if(now<=2)l.push(g("baby_hat"));
  if(now<=1)l.push(g("baby_mitt"));
  if(now>=3&&d.uv>=3)l.push(g("baby_sun"));
  return l;
}
function babyTake(d,now){
  const out=[],add=(k,note)=>out.push([GARMENTS[k].name,GARMENTS[k].src,note]);
  if(d.rain||d.snow)add("baby_cover","Off when it\u2019s dry");
  if(now<=4||d.lo<=18)add("baby_blanket",d.uv>=3&&now>=3?"Never over the pram":"Over the legs");
  if(d.hi>=26)add("baby_milk","More often in the heat");
  add("baby_spare","For spills");
  return out.slice(0,4);
}
function babyWarning(d,w){
  return w.code>=95?"Thunderstorm. Stay indoors.":d.air>150?"Bad air. Better to stay indoors.":d.hi>=35?"Too hot. Stay in a cool room.":d.lo<=-10?"Very cold. Better to stay indoors.":d.air>100?"Poor air. Keep it short.":"";
}
const babyTip=(d,now)=>now>=3&&d.uv>=3?"Under 6 months: always in the shade, no sunscreen. Never cover the pram with a blanket in the sun.":now<=2?"In the car seat: coat off first, blanket over the straps. Take layers off indoors.":"Feels hot or sweaty? Take a layer off.";
// clothes for the plan, still right for the weather; null keeps the plain clothes
function wearFor(plan,d,now,body){
  const wet=!!(d.rain||d.snow),coat=now<=1?OUTER[now]:wet&&now<=3?["Raincoat","trench_coat","beige"]:now===2?["Coat","trench_coat","beige"]:null,out=[],add=(...x)=>x[0]&&out.push(x[0]);
  const jumper=now<=1?["Jumper","foldnavy","foldnavy"]:null,smart=wet?["Smart boots","rust_shoes","beanie_shoes"]:["Smart shoes","brogues","loafers"];
  if(plan.id==="baby")return babyWear(d,now);
  if(plan.id==="sport"){const l=boardsFor(plan.sport,S.style==="Women"?"W":"M"),b=wet&&l.find((x)=>x.pieces.includes("anorak"))||l[0];return b?b.pieces.filter(Boolean).map((x)=>[GARMENTS[x].name,x,x]):null;}
  if(plan.id==="office"){
    add(coat||(now===3?["Blazer","navyblazer","blazer_black"]:null));add(jumper);add(body>=5?["Light shirt","shirt_soft","shirt_soft"]:["Shirt","shirt_white","shirt_white"]);add(["Smart trousers","greytr","greytr"]);add(smart);return out;
  }
  if(plan.id==="trad"||plan.id==="wedding"&&southAsia()){
    add(now<=1?OUTER[now]:null);add(["Kurta","kurta_white","kurta_pink"]);add(["Loose trousers","trous_white","trous_white"]);add(now<=3?["Warm shawl","scarf_camel","scarf_camel"]:null);add(wet?smart:["Smart shoes","loafers","sand_brown"]);return out;
  }
  if(plan.id==="wedding"||plan.id==="evening"){
    const big=plan.id==="wedding";add(coat);
    if(S.style==="Women"){add(!coat&&now===3?["Blazer","blazer_black","blazer_black"]:null);add(big?["Dress","dress_floral","dress_floral"]:["Dress","dress_dark","dress_dark"]);add(wet||now<=1?["Smart boots","beanie_shoes","beanie_shoes"]:["Heels","heel_black","heel_black"]);return out;}
    add(big||now===3&&!coat?["Blazer","navyblazer","navyblazer"]:null);add(big?["Shirt","shirt_white","shirt_white"]:["Dark shirt","shirt_black","shirt_black"]);add(big?["Smart trousers","greytr","greytr"]:["Dark jeans","jeansnavy","jeansnavy"]);add(smart);return out;
  }
  if(plan.id==="beach"&&now>=4)return [["Light top","tee","tank_white"],["Shorts","shorts_navy","shorts_white"],["Sandals","sand_brown","sand_brown"]];
  if(plan.id==="home")return [body<=3?["Hoodie","hoodie","hoodie"]:["T-shirt","tee","tee"],body<=4?["Joggers","joggers","joggers"]:["Shorts","shorts_navy","shorts_white"]];
  return null;
}
const PARTY=["trad","wedding"]; // worn with a shawl or coat, so the temperature matters less
function savedFor(p){
  const w=view();if(!p||!w||p.id==="baby")return [];
  const [cat,q]=p.photos||["",""],want=q&&findStyle(q),own=(k)=>(groupName(k.id)||"").trim().toLowerCase();
  const fits=(k)=>k.board?k.board===p.sport&&(k.band==="any"||k.band===band(w.feels)):(PARTY.includes(p.id)||near(k,7))&&(p.sport?want&&want(k)||own(k)===p.sport.toLowerCase():want?want(k)||own(k)===p.id:groupOf(k.id)===cat||own(k)===p.id);
  return S.pins.map(byId).filter((k)=>k&&fits(k)).sort((a,b)=>Math.abs(a.t-w.feels)-Math.abs(b.t-w.feels));
}
// three complete outfits for the plan, shown on Home: saved looks first, then inspiration for the same weather
const FITS=3;
function outfitsFor(p){
  if(!p||!p.photos||["baby","home"].includes(p.id))return [];
  const w=view(),mine=savedFor(p).filter(suits),party=PARTY.includes(p.id),day=Math.floor(Date.now()/864e5);
  if(p.id==="sport"){
    const wet=w.k==="rain",l=boardsFor(p.sport).filter((k)=>!mine.includes(k)).sort((a,b)=>wet?b.pieces.includes("anorak")-a.pieces.includes("anorak"):0);
    return [...mine,...l];
  }
  const [cat,q]=p.photos,want=q&&findStyle(q),pool=LOOKS.filter((k)=>suits(k)&&!mine.includes(k)&&(want?want(k):k.occ===cat));
  let close=[];for(const n of party?[99]:[4,8,12]){close=pool.filter((k)=>near(k,n));if(close.length>=FITS*2)break;}
  const text=(k)=>(k.parts.join(" ")+" "+k.tags).toLowerCase(),value=(k)=>Math.min(k.parts.length,3)*2+(party&&/embroider|lehenga|dupatta|sherwani|waistcoat|suit|dress|elegant/.test(text(k))?4:0)-(/\bbrid(e|al)\b/.test(text(k))?8:0)-Math.abs(k.t-w.feels)*(party?.1:.4)+(mixed(k.id+day)%100)/30;
  // not three photos from one photographer, and not three times the same clothes
  const ranked=close.map((k)=>[value(k),k]).sort((a,b)=>b[0]-a[0]).map((x)=>x[1]),out=[],later=[],by={},same={};
  for(const k of ranked){const n=k.parts[0];if(by[k.by]||same[n])later.push(k);else{by[k.by]=same[n]=1;out.push(k);}}
  // one or two photos are no real choice: the plain clothes are better then
  return mine.length||close.length>=FITS?[...mine,...out,...later]:[];
}
function fitCards(all){
  const start=(S.fits||0)%Math.ceil(all.length/FITS)*FITS,some=all.slice(start,start+FITS);
  return `<ul class="fits" aria-label="Outfits for ${esc(S.ask.name)}">${some.map((k)=>{const mine=S.pins.includes(k.id);return `<li class="fit"><button data-a="open" data-v="${k.id}" aria-label="Open ${esc(k.name)}">${k.board?picture(k):`<img alt="" src="${k.src}" onerror="this.closest('.fit').remove()">`}</button>${credit(k)}<p>${mine?`<i>${icon(P.hanger,14)}My closet</i>`:""}<span>${esc(k.name)}</span></p></li>`;}).join("")}</ul>${all.length>FITS?`<button class="chip others" data-a="others">Show 3 others</button>`:""}`;
}
function drawBot(){
  const el=$("bot"),p=S.ask;el.hidden=!wx();
  const face=`<svg class="face" aria-hidden="true" viewBox="0 0 40 40"><path d="M20 9V5" stroke="#12324A" stroke-width="2.500" stroke-linecap="round"/><circle cx="20" cy="4.500" r="2.500" fill="#F5A300"/><rect x="6" y="9" width="28" height="23" rx="9" fill="#12324A"/><g class="eyes" fill="#fff"><circle cx="15" cy="19.500" r="2.800"/><circle cx="25" cy="19.500" r="2.800"/></g><path d="M16 26q4 2.500 8 0" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;
  if(p){
        const w=view(),d=dayAhead(w),sky=w.k==="rain"?"rain":w.k==="snow"?"snow":d.rain?"rain from "+clock(d.rain.h):d.snow?"snow from "+clock(d.snow.h):"dry",dark=p.when&&w.hrs[0].day===0?", dark":"";
    el.innerHTML=`<div class="say told"><span class="bot">${face}</span><p role="status"><b>For ${esc(p.name)}${p.when?", "+whenText(p.when):""}</b><small>${esc(warning(w)||`${deg(w.now)}, feels like ${deg(w.feels)}, ${sky}${dark}`)}</small>${p.id==="baby"?`<small class="tip">${esc(babyTip(d,level(d.f)))}</small>`:""}</p><button class="again" data-a="again" aria-label="Ask about something else">${icon(P.x,18)}</button></div>`;
  }else el.innerHTML=`<form class="say" id="askform"><label class="bot ring" for="askbox">${face}</label><input id="askbox" aria-label="Where are you going today?" placeholder="Where are you going today?" autocomplete="off" enterkeyhint="send" maxlength="80" value="${esc(S.askText)}"><button class="send" aria-label="Send">${icon("M12 19V5M6 11l6-6 6 6",20)}</button></form>${S.askMiss?`<p class="miss" role="status">I don\u2019t know that one yet. Try \u201crun at 5 am\u201d, \u201coffice tomorrow\u201d or \u201cwalk with my baby\u201d.</p>`:""}`;
}
function ask(text){
  S.askText=text.trim();if(!S.askText)return $("askbox").focus();
  S.ask=readPlan(S.askText);S.fits=0;S.askMiss=S.ask?"":S.askText;S.askAt=Date.now();
  if(S.ask)document.activeElement?.blur();
  drawBot();drawTop();drawStage();if(!S.ask){const b=$("askbox");b.focus();b.select();}
}
function wearNow(){
  const w=view(),d=dayAhead(w),now=level(d.f),n=S.style==="Women"?2:1,out=[],add=(x,why)=>out.push([x[0],GARMENTS[x[n]].src,why||""]);
  // under the coat: right for most of the day, but never too thin for this moment
  const body=Math.max(now,Math.min(level(d.mid),now+1));
  const list=S.ask&&wearFor(S.ask,d,now,body);if(list){list.forEach((x)=>add(x));return out;}
  if(now<=3){
    const why=d.warmAt&&level(d.hi)>=now+2?"Until about "+clock(d.warmAt.h):w.now-d.f>=3&&w.wind>=15?"Cold wind":"";
    add(d.rain&&now>=2?["Rain jacket","anorak","anorak"]:OUTER[now],d.rain?(now>=2?"":"Waterproof is best"):why);
  }
  add(TOP[body]);add(LEGS[body]);
  if(d.snow)add(["Waterproof boots","mustard_shoes","mustard_shoes"],"Snow today");
  else if(w.k==="rain"||d.mm>=1)add(body>=5?["Shoes that dry fast","sand_brown","sand_brown"]:["Waterproof shoes","mustard_shoes","mustard_shoes"],"Wet ground");
  else add(FEET[body]);
  return out;
}
// what to carry, most needed first
function takeLater(){
  const w=view(),d=dayAhead(w),now=level(d.f),sport=S.ask?.id==="sport",out=[],add=(name,src,note)=>out.push([name,src,note]);
  if(d.air>100&&S.ask?.id!=="home")add("Mask",THINGS.mask,d.air>200?"Very bad air":d.air>150?"Bad air":"If you\u2019re sensitive");
  const cold=d.f<=d.low.feels?"Feels "+deg(d.f)+" "+d.nowWord:"Feels "+deg(d.low.feels)+" at "+clock(d.low.h),later=level(d.low.feels);
  if(S.ask?.id==="baby")return babyTake(d,now);
  if(d.rain){const when=w.k==="rain"&&!w.planned?"Raining now":"Rain at "+clock(d.rain.h);if(d.gust<UMBRELLA_MAX)add("Umbrella","img/umbrella.png",when);else if(now>=4)add("Rain jacket",GARMENTS.anorak.src,when);}
  if(d.lo<=(sport&&!SPORTS[S.ask.sport].indoor?5:2))add("Hat and gloves",GARMENTS.beanie_black.src,cold);
  const dressy=S.ask&&["trad","wedding","office","evening"].includes(S.ask.id),shawl=S.ask&&now<=3&&(S.ask.id==="trad"||S.ask.id==="wedding"&&southAsia());
  // the outfits are photos, so what goes over them in this cold is named here
  const over=S.ask&&PARTY.includes(S.ask.id)&&now<=3&&outfitsFor(S.ask).length&&(wearFor(S.ask,d,now,now)||[]).find((x)=>/coat|shawl/i.test(x[0]));
  if(over)add(over[0],GARMENTS[over[S.style==="Women"?2:1]].src,"Over the outfit");
  if(d.lo<=6&&!shawl&&!sport)add("Scarf",GARMENTS.mustard_scarf.src,cold);
  if(sport&&w.hrs[0].day===0&&["Running","Hiking","Walking"].includes(S.ask.sport)){const sun=w.hrs.find((x)=>x.day);add("Small light",THINGS.torch,sun&&w.hrs[0].h<12?"Dark until "+clock(sun.h):"It\u2019s dark");}
  if(sport){}
  else if(now>=4&&later<=3)add(later===3?"Light jacket":"Warm jacket",(later===3?GARMENTS.denim:GARMENTS.zip_coat).src,cold);
  else if(dressy&&!over&&now>=2&&later<now)add(later<=1?"Warm coat":"Coat",GARMENTS[S.style==="Women"?"beige":later<=1?"peacoat":"trench_coat"].src,cold);
  else if(now===3&&later<=2)add("Jumper",GARMENTS.foldnavy.src,cold);
  else if(now===2&&later<=1)add("Thicker jumper",GARMENTS.jumper.src,cold);
  if(S.ask&&S.ask.id==="home")return [];
  if(S.ask&&S.ask.sport&&SPORTS[S.ask.sport].indoor&&now<=2)add(OUTER[now][0],GARMENTS[OUTER[now][S.style==="Women"?2:1]].src,"For the way there");
  if(sport&&d.hi<30)add("Water",THINGS.water,"For "+S.ask.name);
  if(d.hi>=30)add("Water",THINGS.water,"Feels "+deg(d.hi)+(d.f>=d.high.feels?" "+d.nowWord:" at "+clock(d.high.h)));
  // 3 is the UV level from which skin needs protection
  if(d.uv>=3)add("Sunscreen",THINGS.cream,"Strong sun "+d.uvAt);
  if(d.uv>=3)add(d.uv>=6?"Cap, sunglasses":"Sunglasses",d.uv>=6?GARMENTS.cap.src:THINGS.glasses,d.uv>=6?"Very strong sun":"Bright "+d.uvAt);
  return out.slice(0,4);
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

  $("top").innerHTML=`<div class="head">${w?`<div class="wx">${colourIcon(k,34)}${deg(w.now)}</div>`:""}<button class="city" data-a="place" aria-label="Change location"><b>${esc(S.place?S.place.name:"Choose a city")}${icon(P.down,16)}</b>${w?`<span>Feels like ${deg(w.feels)}</span>`:""}</button><button class="round" data-a="locate" aria-label="Go to my location" style="color:${S.here?"#1D6FB8":"inherit"}"><span id="spin">${icon(P.locate,24)}</span></button></div>${w?(warning(w)?`<h1>${esc(warning(w))}</h1>`:""):`<h1>${S.busy?"Checking the sky\u2026":""}</h1>`}${w?timeline(view()):""}`;
}
function timeline(w){
  const pts=w.hrs.filter((_,n)=>n%2===0),ts=pts.map((p)=>p.t),lo=Math.min(...ts),hi=Math.max(...ts),X=(n)=>24+n*44,Y=(t)=>42-(hi===lo?.5:(t-lo)/(hi-lo))*20;
  const curve="M0 "+Y(ts[0]).toFixed(1)+pts.map((p,n)=>"L"+X(n)+" "+Y(p.t).toFixed(1)).join("")+"L356 "+Y(ts.at(-1)).toFixed(1);
  return `<svg class="line-up" role="img" aria-label="Next hours: ${esc(pts.map((p)=>clock(p.h)+" "+deg(p.t)+(p.k==="rain"||p.k==="snow"?" "+p.k:"")).join(", "))}" viewBox="0 0 356 86"><path d="${curve}L356 66L0 66Z" fill="#CFE4F2"/><path d="${curve}" fill="none" stroke="#12324A" stroke-width="2" stroke-linejoin="round"/>${pts.map((p,n)=>(p.k==="rain"?`<path d="M${X(n)-3} ${Y(p.t)+8}l-3 8M${X(n)+6} ${Y(p.t)+8}l-3 8" stroke="#1D6FB8" stroke-width="2.500" stroke-linecap="round"/>`:p.k==="snow"?`<path d="M${X(n)-4} ${Y(p.t)+11}h.01M${X(n)+5} ${Y(p.t)+15}h.01" stroke="#1D6FB8" stroke-width="4.500" stroke-linecap="round"/>`:"")+`<text x="${X(n)}" y="${Y(p.t)-7}" text-anchor="middle" font-size="14" font-weight="600" fill="#12324A">${deg(p.t)}</text><text x="${X(n)}" y="81" text-anchor="middle" font-size="13" fill="#12324A">${n||w.planned?clock(p.h).slice(0,2):"Now"}</text>`).join("")}</svg>`;
}
function drawStage(){
  if(!wx()){$("stage").innerHTML=S.error?`<div class="none"><span>${esc(S.error)}</span><button class="chip" data-a="retry">Try again</button></div>`:!S.place&&S.started?`<div class="none"><span>Tell us where you are to see what to wear.</span><button class="big" data-a="locate">${icon(P.locate)}Use my location</button></div>`:"";return drawDock();}
  const fits=outfitsFor(S.ask);
  if(fits.length){$("stage").innerHTML=`<div class="choose">${fitCards(fits)}</div>`;return drawDock();}
  const list=wearNow();
  $("stage").innerHTML=`<ul class="wear${list.length===3||list.length>4?" three":""}" aria-label="What to wear now">${list.map(([name,src,why])=>`<li class="piece"><img alt="" src="${src}"><span>${esc(name)}</span>${why?`<small>${esc(why)}</small>`:""}</li>`).join("")}</ul>`;
  drawDock();
}
function drawDock(){
  const take=wx()?takeLater():[];
  $("dock").hidden=!wx();
  $("dock").innerHTML=`<div class="take">${take.length?`<b>Take with you</b><ul>${take.map(([name,src,note])=>`<li><img alt="" src="${src}"><span>${esc(name)}<small>${esc(note)}</small></span></li>`).join("")}</ul>`:"<b>Nothing extra to carry</b>"}</div>`;
}
// the tag's colour shows cold to hot; a tap compares it with the weather now
const tone=(t)=>t<=4?"t1":t<=11?"t2":t<=18?"t3":t<=25?"t4":"t5";
const versus=(t)=>{const w=wx();if(!w)return ["cold","cool","mild","warm","hot"][tone(t)[1]-1];const d=t-Math.round(w.feels);return Math.abs(d)<=2?"Right for now":`${Math.abs(shown(t)-shown(w.feels))}\u00b0 ${d>0?"warmer":"colder"} than now`;};
// every photo names its photographer and links to them, as Unsplash asks
const REF="?utm_source=wearcast&utm_medium=referral";
const credit=(k)=>k.board?"":`<a class="by" href="https://unsplash.com/${k.user?"@"+esc(k.user):esc(k.by)}${REF}" target="_blank" rel="noopener noreferrer" aria-label="Photo by ${esc(k.by)} on Unsplash"><span>${esc(k.by.replace(/^@/,""))}</span><span>Unsplash</span></a>`;
const tile=(k,temp)=>{const on=S.pins.includes(k.id);return `<div class="pin"><button data-a="open" data-v="${k.id}" aria-label="Open ${esc(k.name)}">${picture(k)}</button>${temp&&!k.board?`<button class="t ${tone(k.t)}" data-a="temp" data-v="${k.id}" aria-label="${deg(k.t)}${S.unit}, ${versus(k.t)}"><i></i><b>${deg(k.t)}${S.unit}</b><span>${versus(k.t)}</span></button>`:""}<button class="round ${on?"pinned":""}" data-a="pin" data-v="${k.id}" aria-pressed="${on}" aria-label="${on?"Remove":"Save"} ${esc(k.name)}">${icon(P.hanger)}</button>${credit(k)}</div>`;};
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
const ALSO={salwar:"kurta",eid:"kurta",shaadi:"kurta",mehndi:"kurta",dupatta:"kurta",lehenga:"kurta",sneakers:"trainers",sneaker:"trainers",shoes:"shoes trainers boots heels loafers",sweater:"jumper roll",sweatshirt:"jumper hoodie",turtleneck:"roll",pants:"trousers",pant:"trousers",trouser:"trousers",chinos:"trousers",sweatpants:"joggers","t-shirt":"tee",tshirt:"tee",tshirts:"tee","t-shirts":"tee",jacket:"jacket bomber puffer blazer",coat:"coat trench parka raincoat",suit:"blazer suit",suits:"blazer suit",formal:"elegant business suit",smart:"elegant business classic",business:"business office",work:"office business",party:"party elegant night",date:"evening",dinner:"evening elegant",wedding:"wedding suit elegant",street:"streetwear",skater:"streetwear grunge",y2k:"streetwear vintage",retro:"vintage",old:"vintage classic",money:"classic elegant",preppy:"classic",simple:"minimal",clean:"minimal",basic:"minimal",modern:"minimal",colourful:"bright colourful",colorful:"bright colourful",cozy:"cosy",warm:"cosy puffer fur",sport:"sport sporty",sports:"sport sporty",athletic:"sporty",jogging:"running",desi:"pakistan india",indian:"india",pakistani:"pakistan",shalwar:"kurta",kameez:"kurta",ethnic:"traditional",cultural:"traditional",african:"africa",nigeria:"africa",nigerian:"africa",korean:"seoul",korea:"seoul",japanese:"tokyo",japan:"tokyo",asia:"seoul tokyo india pakistan singapore",asian:"seoul tokyo india pakistan singapore",french:"paris",france:"paris",italian:"milan italy",italy:"milan italy",german:"berlin",germany:"berlin",british:"london",english:"london",england:"london",uk:"london",american:"york",america:"york",usa:"york",nyc:"york",brazilian:"brazil",mexican:"mexico",spanish:"spain",greek:"greece",europe:"paris milan london berlin amsterdam",european:"paris milan london berlin amsterdam",muslim:"hijab modest",headscarf:"hijab",abaya:"modest",fall:"autumn",cold:"winter",hot:"summer",beanie:"beanie",tan:"beige camel",cream:"beige white",gray:"grey",gold:"yellow",mustard:"yellow",burgundy:"red",maroon:"red",lilac:"purple",khaki:"green beige",olive:"green",guy:"men",guys:"men",boys:"men",girls:"women",girl:"women",lady:"women",ladies:"women",man:"men",woman:"women",male:"men",female:"women",couples:"couple",rainy:"rain umbrella",snowy:"snow",fur:"fur",sundress:"dress"};
const COLOURS=new Set("black white grey navy blue green red orange yellow brown beige camel pink purple".split(" "));
const WORDS=new Map(),wordsOf=(t)=>{let w=WORDS.get(t);if(!w)WORDS.set(t,w=t.toLowerCase().split(/[^a-z0-9]+/));return w;};
const has2=(text,q)=>{const w=wordsOf(text);return (ALSO[q]||q).split(" ").some((o)=>w.some((x)=>x===o||(o.length>2&&x.startsWith(o))||(o.length>3&&o.endsWith("s")&&x===o.slice(0,-1))||(o.length>3&&o.endsWith("es")&&x===o.slice(0,-2))));};
const season=(t)=>(t<=6?"winter ":"")+(t>=6&&t<=14?"autumn ":"")+(t>=12&&t<=20?"spring ":"")+(t>=22?"summer ":"");
function findStyle(text){
  const q=text.toLowerCase().replace(/[^a-z0-9\- ]/g," ").split(/\s+/).filter((x)=>x&&!SKIP.has(x));if(!q.length)return null;
  const colour=(x)=>COLOURS.has(x)||["tan","cream","gray","gold","mustard","burgundy","maroon","lilac","khaki","olive"].includes(x);
  const pair=q.map((x,n)=>{const next=q[n+1];return colour(x)&&next&&!colour(next)&&LOOKS.some((l)=>has2(l.name,next))?next:null;});
  return (k)=>{const items=(k.name+","+(k.old||"")).split(/,|\band\b/),all=[k.name,k.old||"",k.tags||"",k.occ,season(k.t),k.style==="M"?"men":"women"].join(" ");
    return q.every((x,n)=>pair[n]?items.some((i)=>has2(i,x)&&has2(i,pair[n])):has2(all,x));};
}
// same temperature first; neighbours are shuffled the same way every time so the wall looks mixed
const mixed=(id)=>{let h=7;for(const c of id)h=(h*31+c.charCodeAt(0)*17)%9973;return h;};
LOOKS.forEach((k)=>{if(k.pieces.some((x)=>x&&SHOE.test(GARMENTS[x].name)))return;while(k.pieces.length<3)k.pieces.push(null);if(k.pieces[3])k.pieces.push(null);const n=k.pieces[3]?k.pieces.length-1:3;k.pieces[n]=shoesFor(k);k.guess=n;});
function drawFeed(){
  const el=$("feed");if(!el)return;const w=view(),want=findStyle(S.style2),cat=S.cat,gap=(k)=>w?Math.abs(k.t-w.feels):0;
  const sport=want&&findSport(S.style2);let found=LOOKS.filter((k)=>suits(k)&&(!want||want(k))&&(sport||cat==="All"||k.occ===cat));const boards=sport?boardsFor(sport):cat==="Sport"&&!want?everySport():[],none=sport&&!found.length;
  const mine=S.ask&&S.ask.photos&&S.cat===S.ask.photos[0]&&S.style2===S.ask.photos[1]?savedFor(S.ask):[];found=found.filter((k)=>!mine.includes(k));
  const order=(l)=>l.sort((a,b)=>Math.floor(gap(a)/2)-Math.floor(gap(b)/2)||mixed(a.id)-mixed(b.id));
  const all=order(found),more=(want||cat!=="All")&&found.length&&found.length<(sport?10:6)||none?order(LOOKS.filter((k)=>suits(k)&&(!sport||k.occ==="Sport")&&!found.includes(k)&&(sport||!w||near(k,8)))):[];
  const fit=w?all.filter((k)=>near(k,4)):all,rest=w?all.filter((k)=>!near(k,4)):[];
  $("noq").hidden=!S.style2;
  if(!all.length&&!boards.length&&!mine.length){delete WALLS.wardrobe;el.innerHTML=`<div class="none" style="height:260px"><span>No looks for \u201c${esc(S.style2.trim())}\u201d yet. Try leather jacket, vintage or streetwear.</span></div>`;return;}
  const ideas={list:boards,title:none?`No ${(sport||"").toLowerCase()} photos yet. Here are ${(sport||"").toLowerCase()} outfits.`:sport?`${sport} outfits`:"Outfits by sport"};
  const yours={list:mine,title:`You saved ${mine.length===1?"this":"these"} for ${S.ask?.name||""}`};
  wall(el,"wardrobe",none?[yours,ideas,{list:more,title:"People in other sports"}]:[yours,{list:fit,title:mine.length?"More ideas":""},ideas,{list:rest,title:fit.length||boards.length?"For warmer or colder days":""},{list:more,title:sport?"People in other sports":"More looks for this weather"}]);
}
function drawWardrobe(){
  const w=wx(),book=S.view==="Lookbook",left=document.querySelector("#wardrobe .bar")?.scrollLeft||0;let body;
  if(book){
    body=`<label class="which small">${icon(P.search,18)}<input id="styleq" aria-label="Search a style" placeholder="${S.cat==="Sport"?"Which sport? Type padel":"Search a style"}" autocomplete="off" autocorrect="off" enterkeyhint="search" maxlength="40" value="${esc(S.style2)}"><button data-a="noq" id="noq" aria-label="Clear and search again">${icon(P.x,16)}</button></label><div class="bar cats" role="group" aria-label="Category">${chip("All",S.cat==="All","cat","All")}${S.bubbles.filter((b)=>FRESH.bubbles.some((x)=>x.id===b.id)).map((b)=>chip(b.name,S.cat===b.id,"cat",b.id)).join("")}</div><div class="filter"><div class="units" role="group" aria-label="Temperature in">${[["C","Celsius"],["F","Fahrenheit"]].map(([u,n])=>`<button data-a="unit" data-v="${u}" aria-label="${n}" aria-pressed="${u===S.unit}"><span>°${u}</span></button>`).join("")}</div><div role="group" aria-label="Show">${["Women","Men","All"].map((s)=>`<button data-a="style" data-v="${s}" aria-label="${s}" aria-pressed="${s===S.style}"><span>${P[s]?icon(P[s],24):s}</span></button>`).join("")}</div></div><div id="feed"></div>`;
  }else{
    if(S.show!=="All"&&!has(S.show))S.show="All";
    const list=S.pins.map(byId).filter((k)=>S.show==="All"||groupOf(k.id)===S.show);
    body=`<div class="bar" style="padding:6px 20px 14px">${chip("All",S.show==="All","show","All")}${S.bubbles.map((b)=>b.id===S.show?`<button class="chip pencil" data-a="edit" data-v="${esc(b.id)}" aria-pressed="true" aria-label="Rename ${esc(b.name)}">${esc(b.name)}${icon(P.pen,16)}</button>`:chip(b.name,false,"show",b.id)).join("")}<button class="chip plain" data-a="edit">${icon(P.pen,16)}Edit</button></div>${list.length?columns(list):`<div class="none" style="height:300px"><span>${S.pins.length?"Nothing in this group yet.":"Tap the hanger on a look you like and it shows up here."}</span>${S.pins.length?"":'<button class="chip" data-a="lookbook">Open the lookbook</button>'}</div>`}`;
  }
  $("wardrobe").innerHTML=`<div class="views" role="group" aria-label="Looks">${[["Lookbook","Lookbook",P.search],["Closet","My closet",P.hanger]].map(([v,n,d])=>`<button data-a="view" data-v="${v}" aria-pressed="${v===S.view}">${icon(d,20)}${n}</button>`).join("")}</div>${body}`;
  if(book)drawFeed();
  const bar=document.querySelector("#wardrobe .bar");if(bar)bar.scrollLeft=left;
}
function drawTabs(){
  $("today").hidden=S.tab!=="Today";$("wardrobe").hidden=S.tab!=="Wardrobe";
  $("tabs").innerHTML=[["Today",P.home,"Home"],["Wardrobe",P.photos,"Looks and my closet"]].map(([n,d,label])=>`<button data-a="tab" data-v="${n}" aria-label="${label}" aria-current="${n===S.tab?"page":"false"}"><i>${icon(d,28)}</i></button>`).join("");
}
function drawLook(){
  const k=S.look&&byId(S.look);if(!k){$("look").innerHTML="";return;}
  const on=S.pins.includes(k.id),wait=still()?0:1;
  $("look").innerHTML=`<div class="dis" id="lookbox" role="dialog" aria-label="${esc(k.name)}"><div class="shot"><div class="frame" style="aspect-ratio:${k.ratio.join("/")}">${k.board?picture(k):`<img alt="${esc(k.name)}" src="${k.big||k.src}" style="background:#234257 url('${k.src}') center/cover"><div class="scan"></div>`}${canPick(k)?`<button class="tap" data-a="pick" aria-label="Choose a piece in the photo"></button><i id="ring" hidden></i><span id="taphint">${CUTS[k.id]?"Tap any piece":"Tap any piece to find it"}</span>`:""}${k.pieces.map((x,n)=>x&&k.at[n]?`<button class="spot pop" data-a="part" data-v="${n}" aria-pressed="false" aria-label="${esc(GARMENTS[x].name)}" style="left:${k.at[n][0]}%;top:${k.at[n][1]}%;animation-delay:${wait*(350+n*150)}ms"><i></i></button>`:"").join("")}</div><button class="round" data-a="close" aria-label="Back" style="left:12px">${icon(P.back)}</button><button class="round ${on?"pinned":""}" id="lookpin" data-a="pin" data-v="${k.id}" aria-pressed="${on}" aria-label="${on?"Remove":"Save"} this look" style="right:12px">${icon(P.hanger)}</button></div><div class="info"><div><b>${esc(k.name)}</b><small>${k.board?`${esc(k.board)} outfit idea`:`Photo by <a href="https://unsplash.com/${k.user?"@"+esc(k.user):esc(k.by)}${REF}" target="_blank" rel="noopener noreferrer">${esc(k.by.replace(/^@/,""))}</a> on <a href="https://unsplash.com/${REF}" target="_blank" rel="noopener noreferrer">Unsplash</a>`}</small></div><span id="lookgroup"></span></div>${canPick(k)?'<div id="pickcard" hidden></div>':""}${k.board||k.at.length?`<div class="bar parts">${k.pieces.map((x,n)=>x&&n!==k.guess&&`<div class="part rise" id="part${n}" style="animation-delay:${wait*(900+n*130)}ms"><button data-a="part" data-v="${n}" aria-pressed="false"><img alt="" src="${GARMENTS[x].src}">${esc(GARMENTS[x].name)}<small>${k.board||isReal(x,k.id)?"":"Similar"}</small></button><a href="${esc(GARMENTS[x].shop)}" target="_blank" rel="noopener noreferrer" aria-label="Find similar to ${esc(GARMENTS[x].name)} on Google">Find similar</a></div>`).filter(Boolean).join("")}</div>`:CUTS[k.id]?cutCards(k,wait):`<div class="bar parts">${[["",k.src,"Whole outfit",true],...k.parts.map((x,n)=>{const g=(canPick(k)?"":k.pics?.[n]),src=g==="sunglasses"?THINGS.glasses:GARMENTS[g]?.src;return [x,src||k.src,partName(x),!src,zoomOn(x,n)];})].map(([x,src,name,shot,zoom],n)=>`<div class="part rise" style="animation-delay:${wait*(500+n*130)}ms"><a class="card" href="${esc(onGoogle(k,x))}" target="_blank" rel="noopener noreferrer" aria-label="Find similar to ${esc(name)} on Google">${shot?`<i class="closeup"><img alt="" class="shotpic ${zoom||""}" src="${esc(src)}"></i>`:`<img alt="" src="${esc(src)}">`}<b>${esc(name)}</b><span>Find similar</span></a></div>`).join("")}</div>`}${on?"":'<h2 class="alike">More like this</h2><div id="alike"></div>'}</div>`;
  if(on)delete WALLS.lookbox;else wall($("alike"),"lookbox",[{list:k.board?boardsFor(k.board,k.style).filter((o)=>o.id!==k.id):similar(k)}]);
  drawPick();drawLookState();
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
  $("start").innerHTML=S.started?"":`<div class="first"><h1>What should we show you?</h1>${[["Women",["teddy_coat","jeanslight","beanie_shoes"]],["Men",["trench_coat","greytr","brogues"]],["All",["beige","blackjeans","white"]]].map(([n,x])=>`<button class="pick" data-a="begin" data-v="${n}">${n}<span>${x.map((g)=>`<img alt="" src="${GARMENTS[g].src}">`).join("")}</span></button>`).join("")}<a class="legal" href="privacy.html">Privacy</a></div>`;
}
function drawToday(){drawTop();if(document.activeElement?.id!=="askbox")drawBot();drawStage();}
function drawAll(){drawToday();drawWardrobe();drawTabs();}

/* ---------- what each tap does ---------- */
function addGroup(){
  const el=$("newgroup"),n=el?el.value.trim():"";if(!n)return null;
  const hit=S.bubbles.find((b)=>b.name.trim().toLowerCase()===n.toLowerCase());if(hit)return hit.id;
  const id="own-"+Date.now();S.bubbles.push({id,name:n});return id;
}
const DO={
  tab:(v)=>{S.tab=v;toast("");drawAll();$("wardrobe").scrollTop=0;},


  noq:()=>{S.style2="";$("styleq").value="";$("styleq").focus();drawFeed();$("wardrobe").scrollTop=0;},
  place:()=>{S.sheet={type:"place"};drawSheet();},
  locate,retry:loadWeather,
  city:(v)=>{const c=S.results[+v];setPlace({name:c.name,lat:+c.latitude.toFixed(2),lon:+c.longitude.toFixed(2)},false);drawSheet();},
  open:(v)=>{if(S.look){S.trail.push([S.look,$("lookbox").scrollTop]);}else S.trail=[];S.look=v;S.sel=S.pick=null;toast("");drawLook();},
  close:()=>{const back=S.trail.pop();S.look=back?back[0]:null;S.sel=S.pick=null;drawLook();if(back){const box=$("lookbox");while(WALLS.lookbox&&box.scrollHeight-box.clientHeight<back[1]&&WALLS.lookbox.part<WALLS.lookbox.parts.length)grow(WALLS.lookbox);box.scrollTop=back[1];}},
  cut:(v,e,b)=>{const on=b.getAttribute("aria-pressed")==="true";S.pick=null;drawPick();drawCut(on?null:+v);$("taphint").hidden=!on;},
  pick:(v,e,b)=>{const q=b.getBoundingClientRect(),keys=!e.detail,c=CUTS[S.look];
    if(c){const g=document.createElement("canvas").getContext("2d"),n=keys?-1:c.pieces.findIndex((l)=>g.isPointInPath(new Path2D(outline(l)),(e.clientX-q.left)/q.width*c.size[0],(e.clientY-q.top)/q.height*c.size[1],"evenodd"));
      drawCut(n<0?null:n);$("taphint").hidden=n>=0;if(n>=0)document.querySelector(`.cuts [data-v="${n}"]`).scrollIntoView({behavior:still()?"auto":"smooth",inline:"center",block:"nearest"});return;}
    S.pick={x:keys?.5:(e.clientX-q.left)/q.width,y:keys?.5:(e.clientY-q.top)/q.height,n:S.pick?S.pick.n:3};drawPick();$("pickcard").scrollIntoView({behavior:still()?"auto":"smooth",block:"nearest"});},
  size:(v)=>{S.pick.n=Math.min(SIZES.length-1,Math.max(0,S.pick.n+ +v));drawPick();document.querySelector(`#pickcard [data-v="${v}"]`)?.focus({preventScroll:true});},
  part:(v)=>{S.sel=+v;drawLookState();$("part"+v).scrollIntoView({behavior:still()?"auto":"smooth",inline:"center",block:"nearest"});},
  pin:(v)=>{const on=S.pins.includes(v);S.pins=on?S.pins.filter((x)=>x!==v):[v,...S.pins];save();drawToday();if(S.view!=="Lookbook")drawWardrobe();drawPins(v);drawLookState();toast(on?"":S.look===v?"":"Saved to "+groupName(v),v);},
  name:(v)=>{toast("");S.sheet={type:"name",id:v};drawSheet();},
  move:(v)=>{S.groups[S.sheet.id]=v;save();drawSheet();drawLookState();},
  add:()=>{const id=addGroup();if(!id)return;if(S.sheet.type==="name")S.groups[S.sheet.id]=id;save();drawSheet();drawLookState();},
  remove:(v)=>{if(S.bubbles.length<2)return;S.bubbles=S.bubbles.filter((b)=>b.id!==v);if(S.cat===v)S.cat="All";save();drawSheet();},
  done:()=>{const t=S.sheet?.type;if(t==="name"||t==="edit"){const id=addGroup();if(id&&t==="name")S.groups[S.sheet.id]=id;S.bubbles.forEach((b)=>{b.name=b.name.trim()||(b.id.startsWith("own-")?"My group":b.id);});save();drawAll();}S.sheet=null;S.results=null;S.seek="";drawSheet();drawLookState();},
  edit:(v)=>{S.sheet={type:"edit"};drawSheet();const f=v&&[...document.querySelectorAll("[data-rename]")].find((x)=>x.dataset.rename===v);if(f){f.focus();f.select();}},
  view:(v)=>{S.view=v;toast("");drawWardrobe();$("wardrobe").scrollTop=0;},
  show:(v)=>{S.show=v;drawWardrobe();},
  style:(v)=>{S.style=v;save();drawAll();},
  // from "what to wear" to photos of people dressed for the same thing, in the same weather
  unit:(v)=>{S.unit=v;save();drawAll();},
  temp:(v)=>{const on=document.querySelector(`.pin .t[data-v="${v}"]`),was=on.classList.contains("open");document.querySelectorAll(".pin .t.open").forEach((e)=>e.classList.remove("open"));if(!was)on.classList.add("open");},
  others:()=>{S.fits=(S.fits||0)+1;drawStage();},
  again:()=>{S.ask=null;S.askText="";S.askMiss="";drawToday();$("askbox").focus();},
  cat:(v)=>{S.cat=v;S.style2="";drawWardrobe();},
  lookbook:()=>{S.view="Lookbook";DO.tab("Wardrobe");},
  begin:(v)=>{S.style=v;S.started=true;save();drawStart();drawAll();if(!S.place)DO.place();}
};
document.addEventListener("click",(e)=>{
  const b=e.target.closest("[data-a]");
  if(b)DO[b.dataset.a](b.dataset.v,e,b);
});
document.addEventListener("submit",(e)=>{if(e.target.id==="askform"){e.preventDefault();ask($("askbox").value);}});
document.addEventListener("input",(e)=>{
  if(e.target.id==="askbox")S.askText=e.target.value;
  if(e.target.id==="seek")search(e.target.value);
  if(e.target.id==="styleq"){S.style2=e.target.value;drawFeed();}

  const id=e.target.dataset.rename;if(id){S.bubbles.find((b)=>b.id===id).name=e.target.value;save();}
});
document.addEventListener("keydown",(e)=>{
  if(e.key==="Escape"){if(S.sheet)DO.done();else if(S.look)DO.close();}
  if(e.key==="Enter"&&e.target.id==="styleq")e.target.blur();
  if(e.key==="Enter"&&e.target.id==="which"){e.target.blur();drawSport();}
  if(e.key==="Enter"&&e.target.id==="newgroup")DO.add();
  if(e.key==="Enter"&&e.target.id==="seek"&&Array.isArray(S.results)&&S.results.length)DO.city(0);
});
document.addEventListener("visibilitychange",()=>{
  // back after a few hours: ask again
  if(!document.hidden&&S.ask&&Date.now()-S.askAt>4*3600000){S.ask=null;S.askText="";drawToday();}
  if(!document.hidden&&S.place&&(!wx()||Date.now()-wx().at>15*60000))loadWeather();});
drawAll();drawStart();
if(S.started){if(S.place)loadWeather();else DO.place();}
