const STORAGE_KEY = 'farjourney-trips-v1';
const list = document.querySelector('#tripList');
const dialog = document.querySelector('#tripDialog');
const form = document.querySelector('#tripForm');
let trips = readTrips();
let activeFilter = 'all';
let selectedFlights = { outbound: null, return: null };

function readTrips(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]')}catch{return []}}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(trips));render()}
function dateLabel(value){if(!value)return '';const d=new Date(value+'T12:00:00');return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`}
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function getTripLegs(trip){if(trip.flights){return ['outbound','return'].map(direction=>{const leg=trip.flights[direction]||{};return {direction,date:leg.date||'',flightNumber:leg.flightNumber||leg.info?.flightNumber||'',route:leg.route||'',info:leg.info||null}}).filter(leg=>leg.flightNumber||leg.route||leg.info)}if(trip.flight||trip.flightNumber||trip.route)return [{direction:'outbound',date:trip.start,flightNumber:trip.flight?.flightNumber||trip.flightNumber||'',route:trip.route||'',info:trip.flight||null}];return []}
function legRoute(leg){return leg.route||(leg.info?.departure?.iata&&leg.info?.arrival?.iata?`${leg.info.departure.iata} → ${leg.info.arrival.iata}`:'')}
function render(){
  trips.sort((a,b)=>b.start.localeCompare(a.start));
  const filtered=trips.filter(t=>activeFilter==='all'||(activeFilter==='other'&&!['Japan','Taiwan'].includes(t.country))||t.country===activeFilter);
  list.innerHTML=filtered.map(t=>{const cities=t.cities.split(/[,，、]/).map(x=>x.trim()).filter(Boolean);const legs=getTripLegs(t);const flag=t.country==='Japan'?'🇯🇵':t.country==='Taiwan'?'🇹🇼':t.country==='Korea'?'🇰🇷':'✦';const legTags=legs.map(leg=>`${leg.direction==='outbound'?'去':'回'} ${leg.flightNumber||legRoute(leg)}`).filter(Boolean).join('　·　');const routeMarkup=legs.map(leg=>{const route=legRoute(leg);if(!route)return '';const parts=route.split(/[→>-]/).map(x=>x.trim());return `<div class="leg-route-line"><small>${leg.direction==='outbound'?'去':'回'}</small><span>${escapeHtml(parts[0])}</span><span class="dash"></span><span>${escapeHtml(parts.at(-1))}</span></div>`}).join('')||'<div class="route-pending">航線尚未填寫</div>';return `<article class="trip-card"><div class="trip-cover"><span class="flag">${flag}</span><span class="cover-text">${escapeHtml(cities[0]||t.country)}</span></div><div class="trip-info"><h3>${escapeHtml(t.name)}</h3><p>${flag} ${escapeHtml(t.country)}　·　${escapeHtml(cities.join('、'))}</p>${legTags?`<p class="flight-tag">✈ ${escapeHtml(legTags)}</p>`:''}${t.memo?`<p class="memo">${escapeHtml(t.memo)}</p>`:''}</div><div class="trip-route"><div class="trip-date">${dateLabel(t.start)} — ${dateLabel(t.end)}</div>${routeMarkup}<div class="trip-transport">⌁　${escapeHtml(t.transport||'旅行')}</div></div><button class="trip-more" data-delete="${t.id}" title="刪除旅程">···</button></article>`}).join('');
  document.querySelector('#emptyState').classList.toggle('show',trips.length===0);
  document.querySelector('#journeyTotal').textContent=trips.length;
  document.querySelector('#allCount').textContent=trips.length;
  document.querySelector('#tripCount').innerHTML=`${trips.length} <small>趟</small>`;
  const routes=trips.flatMap(getTripLegs);document.querySelector('#flightCount').innerHTML=`${routes.length} <small>段</small>`;
  const latestFlight=routes[0];const routeStatus=document.querySelector('#routeStatus');const readoutFlight=document.querySelector('#readoutFlight');
  if(latestFlight){routeStatus.textContent=latestFlight.info?'航班航線':latestFlight.direction==='return'?'回程航線':'去程航線';readoutFlight.textContent=latestFlight.flightNumber||legRoute(latestFlight)}else{routeStatus.textContent='地球航線';readoutFlight.textContent='還沒有航班'}
  document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===activeFilter));
}
function openForm(){form.reset();selectedFlights={outbound:null,return:null};document.querySelectorAll('.flight-preview').forEach(preview=>{preview.hidden=true;preview.innerHTML=''});const today=new Date().toISOString().slice(0,10);form.elements.start.value=today;form.elements.end.value=today;dialog.showModal()}
['#addTop','#addInline','#emptyAdd','#heroAdd'].forEach(s=>document.querySelector(s).addEventListener('click',openForm));
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{activeFilter=b.dataset.filter;render()}));
form.elements.end.addEventListener('input',()=>form.elements.end.setCustomValidity(''));
document.querySelectorAll('[data-lookup-leg]').forEach(button=>button.addEventListener('click',async()=>{
  const direction=button.dataset.lookupLeg,numberInput=form.elements[`${direction}FlightNumber`],routeInput=form.elements[`${direction}Route`],preview=document.querySelector(`#${direction}FlightPreview`),number=numberInput.value.trim().toUpperCase();
  if(!number){numberInput.focus();return}
  button.disabled=true;button.textContent='查詢中…';preview.hidden=false;preview.className='flight-preview loading';preview.textContent=`正在查詢 ${number} 航班目前的航線…`;
  try{const response=await fetch(`/api/flight?${new URLSearchParams({number})}`);const result=await response.json();if(!response.ok)throw new Error(result.error||'查詢失敗');selectedFlights[direction]=result;const departure=result.departure?.iata||'???',arrival=result.arrival?.iata||'???';preview.className='flight-preview found';preview.innerHTML=`<b>✈ ${escapeHtml(result.flightNumber)}</b><span>${escapeHtml(result.airline||'航班')}　·　${escapeHtml(result.status||'航線已載入')}</span><strong>${escapeHtml(departure)} <i>→</i> ${escapeHtml(arrival)}</strong><small>${result.flightDate?`資料日期：${escapeHtml(result.flightDate)}`:'航線已加入地球圖層'}</small>`;routeInput.value=`${departure} → ${arrival}`}catch(error){selectedFlights[direction]=null;preview.className='flight-preview error';preview.textContent=error.message}finally{button.disabled=false;button.textContent='查航班'}
}));
['outbound','return'].forEach(direction=>form.elements[`${direction}FlightNumber`].addEventListener('input',()=>{selectedFlights[direction]=null;document.querySelector(`#${direction}FlightPreview`).hidden=true}));
form.elements.end.addEventListener('input',()=>form.elements.end.setCustomValidity(''));
form.addEventListener('submit',e=>{if(e.submitter?.id!=='saveTrip')return;e.preventDefault();const data=Object.fromEntries(new FormData(form));if(data.end<data.start){form.elements.end.setCustomValidity('回程日期需晚於出發日期');form.elements.end.reportValidity();return}const flights={outbound:{date:data.start,flightNumber:data.outboundFlightNumber,route:data.outboundRoute,info:selectedFlights.outbound},return:{date:data.end,flightNumber:data.returnFlightNumber,route:data.returnRoute,info:selectedFlights.return}};delete data.outboundFlightNumber;delete data.outboundRoute;delete data.returnFlightNumber;delete data.returnRoute;trips.unshift({...data,flights,id:crypto.randomUUID()});save();dialog.close()});
list.addEventListener('click',e=>{const button=e.target.closest('[data-delete]');if(button&&confirm('確定刪除這趟旅程？')){trips=trips.filter(t=>t.id!==button.dataset.delete);save()}});
document.querySelector('#today').textContent=new Intl.DateTimeFormat('zh-TW',{year:'numeric',month:'long',day:'numeric',weekday:'short'}).format(new Date());
render();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

// A lightweight canvas globe: an animated orthographic projection with a dotted land mask,
// orbital rings and a curved Taipei–Tokyo route. It keeps the experience dependency-free.
const canvas=document.querySelector('#globeCanvas');
const ctx=canvas.getContext('2d');
const landPolygons=[
 [[72,10],[68,30],[61,54],[51,66],[44,58],[35,70],[24,64],[12,57],[7,43],[18,34],[27,27],[34,12],[46,7],[58,12]],
 [[37,-17],[31,-5],[19,10],[5,10],[-12,14],[-34,20],[-35,8],[-25,-4],[-11,-14],[4,-18],[15,-8],[27,-12]],
 [[83,-168],[70,-145],[62,-130],[52,-125],[48,-112],[30,-105],[15,-96],[8,-82],[20,-76],[31,-81],[45,-66],[54,-60],[62,-75],[70,-90],[75,-110]],
 [[12,-81],[7,-72],[-4,-77],[-15,-75],[-25,-70],[-39,-69],[-54,-65],[-50,-74],[-34,-80],[-18,-78],[-3,-81]],
 [[57,130],[50,142],[44,136],[38,128],[32,121],[22,111],[8,105],[-6,112],[-9,125],[0,138],[10,143],[20,139],[28,132],[39,141],[47,151],[58,160],[66,170],[72,155],[70,138]],
 [[-11,112],[-17,122],[-26,132],[-34,137],[-39,148],[-30,153],[-18,146],[-11,132]],
 [[70,-52],[60,-45],[58,-54],[64,-62]]
];
function insidePolygon(lat,lon,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [yi,xi]=poly[i],[yj,xj]=poly[j];if(((xi>lon)!==(xj>lon))&&(lat<(yj-yi)*(lon-xi)/(xj-xi)+yi))inside=!inside}return inside}
const land=[];for(let lat=-58;lat<=78;lat+=3.2)for(let lon=-180;lon<180;lon+=3.2)if(landPolygons.some(p=>insidePolygon(lat,lon,p)))land.push([lat,lon]);
const stars=Array.from({length:125},(_,i)=>({x:((i*73)%997)/997,y:((i*191)%991)/991,r:.35+(i%4)*.22,a:.15+(i%5)*.09}));
const AIRPORTS={TPE:[25.08,121.23],TSA:[25.07,121.55],NRT:[35.77,140.39],HND:[35.55,139.78],KIX:[34.43,135.24],ITM:[34.79,135.44],NGO:[34.86,136.81],CTS:[42.78,141.69],FUK:[33.59,130.45],OKA:[26.20,127.65],ICN:[37.46,126.44],GMP:[37.56,126.79],PUS:[35.18,128.94],HKG:[22.31,113.91],MFM:[22.15,113.59],SIN:[1.36,103.99],BKK:[13.69,100.75],KUL:[2.75,101.71],PVG:[31.14,121.81],SHA:[31.20,121.34],PEK:[40.08,116.58],CAN:[23.39,113.30],LAX:[33.94,-118.41],SFO:[37.62,-122.38],JFK:[40.64,-73.78],LHR:[51.47,-.45],CDG:[49.01,2.55],SYD:[-33.94,151.18],MEL:[-37.67,144.84],YVR:[49.20,-123.18],SEA:[47.45,-122.31],HNL:[21.32,-157.92],DXB:[25.25,55.36],DOH:[25.27,51.61],AMS:[52.31,4.77],FRA:[50.03,8.57],MUC:[48.35,11.79],IST:[41.28,28.75],DEL:[28.56,77.10],BOM:[19.09,72.87],MNL:[14.51,121.02],CEB:[10.31,123.98],DPS:[-8.75,115.17]};
let globeW=0,globeH=0,dpr=1,rotation=0,last=0;
function resizeGlobe(){const box=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);globeW=box.width;globeH=box.height;canvas.width=globeW*dpr;canvas.height=globeH*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
function drawGlobe(now){if(!globeW)resizeGlobe();const dt=Math.min((now-last)/1000,.05)||0;last=now;rotation+=dt*.055;ctx.clearRect(0,0,globeW,globeH);for(const s of stars){ctx.fillStyle=`rgba(179,216,213,${s.a})`;ctx.fillRect(s.x*globeW,s.y*globeH,s.r,s.r)}
 const mobile=globeW<650,cx=mobile?globeW*.70:globeW*.715,cy=globeH*.52,R=Math.min(globeH*(mobile?.46:.56),globeW*(mobile?.49:.30));
 // orbital ellipses around the globe
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-.26);ctx.setLineDash([2,9]);ctx.strokeStyle='rgba(111,210,202,.18)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,R*1.32,R*.45,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.restore();
 const grd=ctx.createRadialGradient(cx-R*.28,cy-R*.34,R*.08,cx,cy,R*1.17);grd.addColorStop(0,'rgba(31,77,84,.55)');grd.addColorStop(.72,'rgba(10,29,42,.9)');grd.addColorStop(1,'rgba(8,19,30,0)');ctx.fillStyle=grd;ctx.beginPath();ctx.arc(cx,cy,R*1.18,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.clip();const ocean=ctx.createRadialGradient(cx-R*.35,cy-R*.4,R*.1,cx,cy,R*1.2);ocean.addColorStop(0,'#123744');ocean.addColorStop(.66,'#0a2634');ocean.addColorStop(1,'#061722');ctx.fillStyle=ocean;ctx.fillRect(cx-R,cy-R,R*2,R*2);
 const project=(lat,lon,alt=0)=>{const p=lat*Math.PI/180,l=lon*Math.PI/180+rotation;const cos=Math.cos(p),z=cos*Math.cos(l);return {x:cx+R*(1+alt)*cos*Math.sin(l),y:cy-R*(1+alt)*Math.sin(p),z}};
 // curved latitude and longitude graticule
 ctx.lineWidth=.65;for(let lat=-60;lat<=60;lat+=20){ctx.beginPath();let active=false;for(let lon=-180;lon<=180;lon+=3){const p=project(lat,lon);if(p.z>0){if(!active){ctx.moveTo(p.x,p.y);active=true}else ctx.lineTo(p.x,p.y)}else active=false}ctx.strokeStyle='rgba(111,204,199,.15)';ctx.stroke()}
 for(let lon=-180;lon<180;lon+=20){ctx.beginPath();let active=false;for(let lat=-88;lat<=88;lat+=3){const p=project(lat,lon);if(p.z>0){if(!active){ctx.moveTo(p.x,p.y);active=true}else ctx.lineTo(p.x,p.y)}else active=false}ctx.strokeStyle='rgba(111,204,199,.13)';ctx.stroke()}
 // dotted continental silhouettes
 for(const [lat,lon] of land){const p=project(lat,lon);if(p.z<=0)continue;const shimmer=(Math.sin(now*.001+lat+lon)+1)*.5;ctx.fillStyle=`rgba(120,220,193,${.35+shimmer*.35})`;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.65,R*.004),0,Math.PI*2);ctx.fill()}
 // Saved flight routes: a gliding marker replays each path; live coordinates are used when available.
 let routeIndex=0;const savedRoutes=trips.flatMap(trip=>getTripLegs(trip).map(leg=>{const info=leg.info;const supplied=info?.departure?.iata&&info?.arrival?.iata?[info.departure.iata,info.arrival.iata]:(legRoute(leg)||'').toUpperCase().match(/[A-Z]{3}/g);return supplied?.length>=2?{trip,leg,info,index:routeIndex++,from:AIRPORTS[supplied[0]],to:AIRPORTS[supplied[1]],fromCode:supplied[0],toCode:supplied[1]}:null})).filter(route=>route?.from&&route?.to);
 for(const {trip,leg,info,index,from,to,fromCode,toCode} of savedRoutes){const a=[from[0]*Math.PI/180,from[1]*Math.PI/180],b=[to[0]*Math.PI/180,to[1]*Math.PI/180];const va=[Math.cos(a[0])*Math.cos(a[1]),Math.cos(a[0])*Math.sin(a[1]),Math.sin(a[0])],vb=[Math.cos(b[0])*Math.cos(b[1]),Math.cos(b[0])*Math.sin(b[1]),Math.sin(b[0])];const dot=Math.max(-1,Math.min(1,va.reduce((s,v,i)=>s+v*vb[i],0))),omega=Math.acos(dot);const pointAt=t=>{const s=Math.sin((1-t)*omega)/Math.sin(omega||1),q=Math.sin(t*omega)/Math.sin(omega||1);let v=va.map((value,j)=>value*s+vb[j]*q),norm=Math.hypot(...v);v=v.map(value=>value/norm);return [Math.asin(v[2])*180/Math.PI,Math.atan2(v[1],v[0])*180/Math.PI]};ctx.beginPath();let active=false;for(let i=0;i<=58;i++){const t=i/58,[lat,lon]=pointAt(t),p=project(lat,lon,.09*Math.sin(Math.PI*t));if(p.z>0){if(!active){ctx.moveTo(p.x,p.y);active=true}else ctx.lineTo(p.x,p.y)}else active=false}ctx.strokeStyle=index===0?'rgba(105,247,218,.94)':'rgba(105,199,185,.57)';ctx.lineWidth=index===0?1.8:1.1;ctx.shadowColor='#54ffdd';ctx.shadowBlur=index===0?8:3;ctx.stroke();ctx.shadowBlur=0;
   const pulse=3+Math.sin(now*.004+index)*1.2;for(const [coords,code] of [[from,fromCode],[to,toCode]]){const p=project(coords[0],coords[1]);if(p.z<=0)continue;ctx.beginPath();ctx.arc(p.x,p.y,pulse+3,0,Math.PI*2);ctx.fillStyle='rgba(78,248,217,.11)';ctx.fill();ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fillStyle='#a4ffe8';ctx.fill();ctx.font='600 8px DM Sans, sans-serif';ctx.fillStyle='rgba(188,240,229,.86)';ctx.fillText(code,p.x+7,p.y-5)}
   const flightTime=((now/16000+index*.27)%1);const pos=info?.position?[info.position.latitude,info.position.longitude]:pointAt(flightTime);const plane=project(pos[0],pos[1],.12);if(plane.z>0){const next=project(...pointAt(Math.min(.99,flightTime+.008)),.12);ctx.save();ctx.translate(plane.x,plane.y);ctx.rotate(Math.atan2(next.y-plane.y,next.x-plane.x));ctx.fillStyle='#dbfff4';ctx.shadowColor='#68ffe0';ctx.shadowBlur=11;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-3.4);ctx.lineTo(-2,-.6);ctx.lineTo(-2,.6);ctx.lineTo(-5,3.4);ctx.closePath();ctx.fill();ctx.restore()}}
 ctx.restore();ctx.strokeStyle='rgba(101,209,199,.28)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
 requestAnimationFrame(drawGlobe)}
if(canvas){new ResizeObserver(resizeGlobe).observe(canvas);requestAnimationFrame(drawGlobe)}
