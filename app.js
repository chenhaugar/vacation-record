const STORAGE_KEY = 'farjourney-trips-v1';
const form = document.querySelector('#tripForm');
const list = document.querySelector('#tripList');
const dialog = document.querySelector('#tripDialog');
let trips = readTrips();
let activeFilter = 'all';
let selectedFlights = { outbound: null, return: null };

const AIRPORTS = {
  TPE:[25.08,121.23],TSA:[25.07,121.55],NRT:[35.77,140.39],HND:[35.55,139.78],KIX:[34.43,135.24],ITM:[34.79,135.44],NGO:[34.86,136.81],CTS:[42.78,141.69],FUK:[33.59,130.45],OKA:[26.20,127.65],ICN:[37.46,126.44],GMP:[37.56,126.79],PUS:[35.18,128.94],HKG:[22.31,113.91],MFM:[22.15,113.59],SIN:[1.36,103.99],BKK:[13.69,100.75],KUL:[2.75,101.71],PVG:[31.14,121.81],SHA:[31.20,121.34],PEK:[40.08,116.58],CAN:[23.39,113.30],LAX:[33.94,-118.41],SFO:[37.62,-122.38],JFK:[40.64,-73.78],LHR:[51.47,-.45],CDG:[49.01,2.55],SYD:[-33.94,151.18],MEL:[-37.67,144.84],YVR:[49.20,-123.18],SEA:[47.45,-122.31],HNL:[21.32,-157.92],DXB:[25.25,55.36],DOH:[25.27,51.61],AMS:[52.31,4.77],FRA:[50.03,8.57],MUC:[48.35,11.79],IST:[41.28,28.75],DEL:[28.56,77.10],BOM:[19.09,72.87],MNL:[14.51,121.02],CEB:[10.31,123.98],DPS:[-8.75,115.17]
};

function readTrips(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]')}catch{return []}}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(trips));render()}
function dateLabel(value){if(!value)return '';const d=new Date(value+'T12:00:00');return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`}
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function getTripLegs(trip){if(trip.flights)return ['outbound','return'].map(direction=>{const leg=trip.flights[direction]||{};return {direction,date:leg.date||'',flightNumber:leg.flightNumber||leg.info?.flightNumber||'',route:leg.route||'',info:leg.info||null}}).filter(leg=>leg.flightNumber||leg.route||leg.info);if(trip.flight||trip.flightNumber||trip.route)return [{direction:'outbound',date:trip.start,flightNumber:trip.flight?.flightNumber||trip.flightNumber||'',route:trip.route||'',info:trip.flight||null}];return []}
function legRoute(leg){if(!leg)return '';return leg.route||(leg.info?.departure?.iata&&leg.info?.arrival?.iata?`${leg.info.departure.iata} → ${leg.info.arrival.iata}`:'')}
function airportPair(leg){if(leg.info?.departure?.iata&&leg.info?.arrival?.iata)return [leg.info.departure.iata,leg.info.arrival.iata];const codes=(legRoute(leg)||'').toUpperCase().match(/[A-Z]{3}/g);return codes?.length>=2?codes.slice(0,2):null}

function render(){
  trips.sort((a,b)=>(b.start||'').localeCompare(a.start||''));
  const visible=trips.filter(t=>activeFilter==='all'||(activeFilter==='other'&&!['Japan','Taiwan'].includes(t.country))||t.country===activeFilter);
  list.innerHTML=visible.map(t=>{
    const cities=(t.cities||'').split(/[,，、]/).map(x=>x.trim()).filter(Boolean),legs=getTripLegs(t);
    const flag=t.country==='Japan'?'🇯🇵':t.country==='Taiwan'?'🇹🇼':t.country==='Korea'?'🇰🇷':'✦';
    const legTags=legs.map(leg=>`${leg.direction==='outbound'?'去程':'回程'} ${leg.flightNumber||legRoute(leg)}`).filter(Boolean).join('　·　');
    const routeLines=legs.map(leg=>{const route=legRoute(leg);if(!route)return '';const p=route.split(/[→>-]/).map(x=>x.trim());return `<div class="leg-route-line"><small>${leg.direction==='outbound'?'去':'回'}</small><b>${escapeHtml(p[0])}</b><i></i><b>${escapeHtml(p.at(-1))}</b></div>`}).join('')||'<div class="route-pending">航線尚未填寫</div>';
    return `<article class="trip-card"><div class="trip-cover"><span>${flag}</span><b>${escapeHtml(cities[0]||t.country||'旅行')}</b></div><div class="trip-info"><h3>${escapeHtml(t.name)}</h3><p>${flag} ${escapeHtml(t.country||'')}　·　${escapeHtml(cities.join('、'))}</p>${legTags?`<p class="flight-tag">✈ ${escapeHtml(legTags)}</p>`:''}${t.memo?`<p class="memo">${escapeHtml(t.memo)}</p>`:''}</div><div class="trip-route"><div class="trip-date">${dateLabel(t.start)} — ${dateLabel(t.end)}</div>${routeLines}<div class="trip-transport">${escapeHtml(t.transport||'旅行')}</div></div><button class="trip-delete" data-delete="${t.id}" title="刪除旅程">×</button></article>`;
  }).join('');
  document.querySelector('#emptyState').classList.toggle('show',trips.length===0);
  document.querySelector('#journeyTotal').textContent=trips.length;
  document.querySelector('#allCount').textContent=trips.length;
  document.querySelector('#tripCount').innerHTML=`${trips.length} <small>趟</small>`;
  const routeCount=trips.flatMap(getTripLegs).length;
  document.querySelector('#flightCount').innerHTML=`${routeCount} <small>段</small>`;
  const latest=trips.flatMap(getTripLegs)[0];
  document.querySelector('#routeStatus').textContent=latest?(latest.direction==='return'?'最近回程':'最近去程'):'地球航線';
  document.querySelector('#readoutFlight').textContent=latest?.flightNumber||legRoute(latest)||'還沒有航線';
  document.querySelectorAll('.filter').forEach(button=>button.classList.toggle('active',button.dataset.filter===activeFilter));
}

function openForm(){
  form.reset();selectedFlights={outbound:null,return:null};
  document.querySelectorAll('.flight-preview').forEach(preview=>{preview.hidden=true;preview.textContent=''});
  const today=new Date().toISOString().slice(0,10);form.elements.start.value=today;form.elements.end.value=today;dialog.showModal();
}
['#addTop','#addInline','#emptyAdd'].forEach(selector=>document.querySelector(selector).addEventListener('click',openForm));
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{activeFilter=button.dataset.filter;render()}));
form.elements.end.addEventListener('input',()=>form.elements.end.setCustomValidity(''));

document.querySelectorAll('[data-lookup-leg]').forEach(button=>button.addEventListener('click',async()=>{
  const direction=button.dataset.lookupLeg,numberInput=form.elements[`${direction}FlightNumber`],routeInput=form.elements[`${direction}Route`],preview=document.querySelector(`#${direction}FlightPreview`),number=numberInput.value.trim().toUpperCase();
  if(!number){numberInput.focus();return}
  button.disabled=true;button.textContent='查詢中';preview.hidden=false;preview.className='flight-preview loading';preview.textContent=`正在查 ${number} 的目前航線…`;
  try{
    const response=await fetch(`/api/flight?${new URLSearchParams({number})}`),result=await response.json();
    if(!response.ok)throw new Error(result.error||'查詢失敗');
    selectedFlights[direction]=result;
    const departure=result.departure?.iata||'???',arrival=result.arrival?.iata||'???';
    preview.className='flight-preview found';
    preview.innerHTML=`<b>${escapeHtml(result.flightNumber)}</b><span>${escapeHtml(result.airline||'航班')}　·　${escapeHtml(result.status||'航線已載入')}</span><strong>${escapeHtml(departure)} <i>→</i> ${escapeHtml(arrival)}</strong><small>${result.flightDate?`資料日期：${escapeHtml(result.flightDate)}`:'航線已加入地球'}</small>`;
    routeInput.value=`${departure} → ${arrival}`;
  }catch(error){selectedFlights[direction]=null;preview.className='flight-preview error';preview.textContent=error.message}
  finally{button.disabled=false;button.textContent='查航班'}
}));
['outbound','return'].forEach(direction=>form.elements[`${direction}FlightNumber`].addEventListener('input',()=>{selectedFlights[direction]=null;document.querySelector(`#${direction}FlightPreview`).hidden=true}));
form.addEventListener('submit',event=>{
  if(event.submitter?.id!=='saveTrip')return;
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form));
  if(data.end<data.start){form.elements.end.setCustomValidity('回程日期要晚於去程日期');form.elements.end.reportValidity();return}
  const flights={outbound:{date:data.start,flightNumber:data.outboundFlightNumber,route:data.outboundRoute,info:selectedFlights.outbound},return:{date:data.end,flightNumber:data.returnFlightNumber,route:data.returnRoute,info:selectedFlights.return}};
  delete data.outboundFlightNumber;delete data.outboundRoute;delete data.returnFlightNumber;delete data.returnRoute;
  trips.unshift({...data,flights,id:crypto.randomUUID()});save();dialog.close();
});
list.addEventListener('click',event=>{const button=event.target.closest('[data-delete]');if(button&&confirm('確定刪除這趟旅程？')){trips=trips.filter(trip=>trip.id!==button.dataset.delete);save()}});
document.querySelector('#today').textContent=new Intl.DateTimeFormat('zh-TW',{year:'numeric',month:'long',day:'numeric',weekday:'short'}).format(new Date());
render();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

function createShader(gl,type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));return shader}
function createProgram(gl,vertexSource,fragmentSource){const program=gl.createProgram();gl.attachShader(program,createShader(gl,gl.VERTEX_SHADER,vertexSource));gl.attachShader(program,createShader(gl,gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));return program}

function startEarth(){
  const globe=document.querySelector('#globeCanvas'),routesCanvas=document.querySelector('#routeCanvas'),routeCtx=routesCanvas.getContext('2d');
  const gl=globe.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl){document.querySelector('.earth-wrap').classList.add('fallback');return}
  const vertexSource=`attribute vec3 aPosition;attribute vec2 aUv;uniform float uRotation;uniform float uScaleX;uniform float uScaleY;uniform float uCenterY;varying vec2 vUv;varying vec3 vNormal;void main(){float c=cos(uRotation);float s=sin(uRotation);vec3 p=vec3(c*aPosition.x+s*aPosition.z,aPosition.y,-s*aPosition.x+c*aPosition.z);gl_Position=vec4(p.x*uScaleX,p.y*uScaleY+uCenterY,-p.z*0.7,1.0);vUv=aUv;vNormal=p;}`;
  const fragmentSource=`precision mediump float;uniform sampler2D uEarth;varying vec2 vUv;varying vec3 vNormal;void main(){vec3 n=normalize(vNormal);vec3 light=normalize(vec3(-0.28,0.35,0.9));float day=max(dot(n,light),0.0);float terminator=smoothstep(-0.13,0.28,day);vec3 color=texture2D(uEarth,vUv).rgb;color*=mix(0.22,1.06,terminator);float rim=pow(1.0-max(n.z,0.0),3.0);color+=vec3(0.025,0.16,0.23)*rim*0.8;gl_FragColor=vec4(color,1.0);}`;
  const program=createProgram(gl,vertexSource,fragmentSource),latSegments=60,lonSegments=120,vertices=[],indices=[];
  for(let row=0;row<=latSegments;row++){const lat=Math.PI/2-row/latSegments*Math.PI;for(let col=0;col<=lonSegments;col++){const lon=-Math.PI+col/lonSegments*Math.PI*2,cosLat=Math.cos(lat);vertices.push(cosLat*Math.sin(lon),Math.sin(lat),cosLat*Math.cos(lon),col/lonSegments,1-row/latSegments)}}
  for(let row=0;row<latSegments;row++)for(let col=0;col<lonSegments;col++){const a=row*(lonSegments+1)+col,b=a+lonSegments+1;indices.push(a,b,a+1,b,b+1,a+1)}
  const vertexBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.useProgram(program);const stride=5*4,position=gl.getAttribLocation(program,'aPosition'),uv=gl.getAttribLocation(program,'aUv');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,stride,0);gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,stride,3*4);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program,'uEarth'),0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
  const image=new Image();image.onload=()=>{const map=document.createElement('canvas');map.width=4096;map.height=2048;map.getContext('2d').drawImage(image,0,0,map.width,map.height);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,map);gl.generateMipmap(gl.TEXTURE_2D)};image.src='assets/earth-blue-marble.jpg';
  const uRotation=gl.getUniformLocation(program,'uRotation'),uScaleX=gl.getUniformLocation(program,'uScaleX'),uScaleY=gl.getUniformLocation(program,'uScaleY'),uCenterY=gl.getUniformLocation(program,'uCenterY');
  let width=0,height=0,dpr=1,rotation=-2.28,last=0,radius=0,cx=0,cy=0;
  function resize(){const rect=globe.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,1.7);width=rect.width;height=rect.height;globe.width=routesCanvas.width=Math.round(width*dpr);globe.height=routesCanvas.height=Math.round(height*dpr);gl.viewport(0,0,globe.width,globe.height);routeCtx.setTransform(dpr,0,0,dpr,0,0);cx=width/2;cy=height*.51;radius=width<600?Math.min(width*.47,height*.40):Math.min(width*.34,height*.46)}
  new ResizeObserver(resize).observe(globe);resize();
  function project(lat,lon,alt=0){const p=lat*Math.PI/180,l=lon*Math.PI/180+rotation,cl=Math.cos(p),z=cl*Math.cos(l);return {x:cx+radius*(1+alt)*cl*Math.sin(l),y:cy-radius*(1+alt)*Math.sin(p),z}}
  function drawRoutes(now){routeCtx.clearRect(0,0,width,height);const routes=trips.flatMap(trip=>getTripLegs(trip).map(leg=>{const pair=airportPair(leg);if(!pair)return null;const from=AIRPORTS[pair[0]],to=AIRPORTS[pair[1]];return from&&to?{trip,leg,from,to,fromCode:pair[0],toCode:pair[1]}:null})).filter(Boolean);
    routes.forEach(({leg,from,to,fromCode,toCode},index)=>{const start=[from[0]*Math.PI/180,from[1]*Math.PI/180],end=[to[0]*Math.PI/180,to[1]*Math.PI/180],a=[Math.cos(start[0])*Math.cos(start[1]),Math.cos(start[0])*Math.sin(start[1]),Math.sin(start[0])],b=[Math.cos(end[0])*Math.cos(end[1]),Math.cos(end[0])*Math.sin(end[1]),Math.sin(end[0])],angle=Math.acos(Math.max(-1,Math.min(1,a.reduce((sum,value,i)=>sum+value*b[i],0))));
      const pointAt=t=>{const x=Math.sin((1-t)*angle)/Math.sin(angle||1),y=Math.sin(t*angle)/Math.sin(angle||1),v=a.map((value,i)=>value*x+b[i]*y),n=Math.hypot(...v);return [Math.asin(v[2]/n)*180/Math.PI,Math.atan2(v[1],v[0])*180/Math.PI]};
      routeCtx.beginPath();let open=false;for(let i=0;i<=64;i++){const t=i/64,[lat,lon]=pointAt(t),p=project(lat,lon,.095*Math.sin(Math.PI*t));if(p.z>0){if(!open){routeCtx.moveTo(p.x,p.y);open=true}else routeCtx.lineTo(p.x,p.y)}else open=false}routeCtx.strokeStyle=index%2?'rgba(255,198,137,.88)':'rgba(143,239,255,.95)';routeCtx.lineWidth=2;routeCtx.shadowColor=routeCtx.strokeStyle;routeCtx.shadowBlur=9;routeCtx.stroke();routeCtx.shadowBlur=0;
      for(const [coords,code] of [[from,fromCode],[to,toCode]]){const p=project(coords[0],coords[1],.015);if(p.z<=0)continue;routeCtx.beginPath();routeCtx.arc(p.x,p.y,3.2,0,Math.PI*2);routeCtx.fillStyle='#eaffff';routeCtx.shadowColor='#74e7fa';routeCtx.shadowBlur=8;routeCtx.fill();routeCtx.shadowBlur=0;routeCtx.font='600 10px DM Sans, sans-serif';routeCtx.fillStyle='#e2f6f6';routeCtx.fillText(code,p.x+8,p.y-8)}
      const t=(now/18000+index*.31)%1,pos=leg.info?.position?[leg.info.position.latitude,leg.info.position.longitude]:pointAt(t),plane=project(pos[0],pos[1],.13);if(plane.z>0){const next=project(...pointAt(Math.min(.99,t+.009)),.13);routeCtx.save();routeCtx.translate(plane.x,plane.y);routeCtx.rotate(Math.atan2(next.y-plane.y,next.x-plane.x));routeCtx.fillStyle='#fff';routeCtx.shadowColor='#fff';routeCtx.shadowBlur=12;routeCtx.beginPath();routeCtx.moveTo(10,0);routeCtx.lineTo(-6,-4);routeCtx.lineTo(-2,0);routeCtx.lineTo(-6,4);routeCtx.closePath();routeCtx.fill();routeCtx.restore()}
    });return routes.length}
  function frame(now){const elapsed=Math.min((now-last)/1000,.05)||0;last=now;rotation+=elapsed*.027;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniform1f(uRotation,rotation);gl.uniform1f(uScaleX,2*radius/width);gl.uniform1f(uScaleY,2*radius/height);gl.uniform1f(uCenterY,1-2*cy/height);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);const routeCount=drawRoutes(now);document.querySelector('#routeStatus').textContent=routeCount?`${routeCount} 條航線`:'地球航線';requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
}
startEarth();
