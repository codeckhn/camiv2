(async()=>{
const cargar=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
const css=document.createElement('link');css.rel='stylesheet';css.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.append(css);
document.body.insertAdjacentHTML('beforeend',`
<h2>Mi cuenta</h2>
<div id="login"><label>Correo<input id="mail" type="email" style="width:190px"></label>
<label>Contraseña<input id="clave" type="password" style="width:190px"></label>
<button id="entrar">Entrar</button><button id="crear">Crear cuenta</button></div>
<p id="aviso"></p>
<div id="panel" hidden>
<button id="guardar">Guardar entrenamiento</button>
<div id="zona"><p id="avance">Toca el mapa: primero la salida y después la llegada.</p>
<div id="mapa" style="height:320px;border-radius:10px"></div><button id="nueva">Elegir otra ruta</button></div>
<h2>Mi peso</h2><label>Peso de esta semana (kg)<input id="kg" type="number" step="0.1"></label>
<button id="gpeso">Guardar peso</button><p id="resumen"></p>
<h2>Historial</h2><div id="hist"></div>
<button id="salir">Cerrar sesión</button></div>`);
const aviso=t=>$('aviso').textContent=t;
try{
  await cargar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js');
  await cargar('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js');
}catch(e){return aviso('No se pudo cargar. Revisa tu internet.')}
if(!SB_URL.startsWith('https'))return aviso('Falta poner los datos de Supabase en extra.js.');
const db=supabase.createClient(SB_URL,SB_KEY);
const hoy=()=>new Date().toLocaleDateString('sv');
let mapa,linea,marca,ruta=null,toques=[],estela,aqui=null;
const inicio=()=>{toques=aqui?[aqui.lng+','+aqui.lat]:[];$('avance').textContent=aqui?'Toca en el mapa a dónde quieres llegar.':'Toca la salida y después la llegada.'};

const acceso=async modo=>{
  const c={email:$('mail').value.trim(),password:$('clave').value};
  const {data,error}=modo==='crear'?await db.auth.signUp({...c,options:{emailRedirectTo:location.href}}):await db.auth.signInWithPassword(c);
  if(error)return aviso(error.message);
  if(!data.session)return aviso('Revisa tu correo para confirmar la cuenta.');
  abrir();
};
$('entrar').onclick=()=>acceso('entrar');
$('crear').onclick=()=>acceso('crear');
$('salir').onclick=async()=>{await db.auth.signOut();location.reload()};

async function abrir(){
  $('login').hidden=true;$('panel').hidden=false;aviso('');
  document.querySelector('.g').before($('zona'));
  if(!mapa){
    mapa=L.map('mapa').setView([15.4,-87.8],12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(mapa);
    mapa.on('click',tocar);
  }
  const {data}=await db.from('rutas').select().maybeSingle();
  if(data){ruta=data;dibujar()}else inicio();
  navigator.geolocation?.getCurrentPosition(g=>{
    aqui=L.latLng(g.coords.latitude,g.coords.longitude);
    L.circle(aqui,{radius:12,color:'#1e6bff'}).addTo(mapa);
    if(!ruta){mapa.setView(aqui,16);inicio()}
  },()=>aviso('No diste permiso de ubicación: marca tú la salida.'),{enableHighAccuracy:true});
  historial();
}

async function tocar(e){
  if(ruta)return;
  toques.push(e.latlng.lng+','+e.latlng.lat);
  if(toques.length<2)return $('avance').textContent='Ahora toca la llegada.';
  try{
    const r=await (await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${toques.join(';')}?overview=full&geometries=geojson`)).json();
    ruta={puntos:r.routes[0].geometry.coordinates.map(([x,y])=>[y,x]),hecho:0};
    const {error}=await db.from('rutas').upsert(ruta);
    if(error)aviso(error.message);
    dibujar();
  }catch(err){aviso('No se pudo calcular la ruta. Intenta otra vez.')}
  toques=[];
}

function dibujar(){
  linea?.remove();marca?.remove();estela?.remove();
  linea=L.polyline(ruta.puntos,{color:'#8a94a6',weight:5,dashArray:'6 8'}).addTo(mapa);
  estela=L.polyline([],{color:'#1e6bff',weight:8}).addTo(mapa);
  marca=L.circleMarker(ruta.puntos[0],{radius:9,color:'#fff',weight:3,fillColor:'#1e6bff',fillOpacity:1}).addTo(mapa);
  mapa.fitBounds(linea.getBounds());mover();
}
function mover(){
  if(!ruta)return;
  const p=ruta.puntos,rec=(+ruta.hecho+km)*1000;
  let resto=rec,total=0,pos=null;const hechos=[p[0]];
  for(let i=1;i<p.length;i++){
    const d=mapa.distance(p[i-1],p[i]);
    if(!pos&&resto<=d){const f=d?resto/d:0;pos=[p[i-1][0]+(p[i][0]-p[i-1][0])*f,p[i-1][1]+(p[i][1]-p[i-1][1])*f];hechos.push(pos)}
    else if(!pos)hechos.push(p[i]);
    resto-=d;total+=d;
  }
  marca.setLatLng(pos||p[p.length-1]);estela.setLatLngs(hechos);
  $('avance').textContent=rec>=total?'¡Llegaste a tu destino!':`Llevas ${(rec/1000).toFixed(2)} de ${(total/1000).toFixed(2)} km.`;
}
setInterval(mover,1000);

$('nueva').onclick=()=>{ruta=null;linea?.remove();marca?.remove();estela?.remove();inicio()};

$('guardar').onclick=async()=>{
  if(seg<10)return aviso('Camina al menos 10 segundos antes de guardar.');
  $('guardar').disabled=true;
  const {error}=await db.from('entrenamientos').insert({fecha:hoy(),km:+km.toFixed(3),kcal:Math.round(kcal),segundos:Math.round(seg)});
  if(error)aviso(error.message);
  else{
    if(ruta){ruta.hecho=+ruta.hecho+km;await db.from('rutas').upsert(ruta)}
    $('reset').click();aviso('Entrenamiento guardado.');historial();
  }
  $('guardar').disabled=false;
};

$('gpeso').onclick=async()=>{
  const kg=+$('kg').value;
  const {error}=await db.from('pesos').upsert({fecha:hoy(),kg});
  if(error)return aviso('Revisa el peso: '+error.message);
  aviso('Peso guardado.');historial();
};

async function historial(){
  const a=await db.from('pesos').select().order('fecha');
  const b=await db.from('entrenamientos').select().order('fecha',{ascending:false});
  if(a.error||b.error)return aviso((a.error||b.error).message);
  const p=a.data,t=b.data,cambio=x=>(x>0?'subiste ':'bajaste ')+Math.abs(x).toFixed(1)+' kg';
  if(p.length){
    const ult=+p.at(-1).kg,prom=p.reduce((s,x)=>s+ +x.kg,0)/p.length;
    $('peso').value=ult;
    $('resumen').textContent=`Actual: ${ult} kg. Promedio: ${prom.toFixed(1)} kg.`+(p.length>1?` Desde la última vez ${cambio(ult-p.at(-2).kg)}; desde el inicio ${cambio(ult-p[0].kg)}.`:'');
  }
  const dias=new Set(t.map(x=>x.fecha)),d=new Date();
  if(!dias.has(hoy()))d.setDate(d.getDate()-1);
  let racha=0;while(dias.has(d.toLocaleDateString('sv'))){racha++;d.setDate(d.getDate()-1)}
  const suma=k=>t.reduce((s,x)=>s+ +x[k],0);
  $('hist').innerHTML=`<p>Racha: ${racha} días. Total: ${suma('km').toFixed(1)} km y ${Math.round(suma('kcal'))} kcal. Velocidad media: ${(suma('segundos')?suma('km')/suma('segundos')*3600:0).toFixed(1)} km/h.</p>`
    +t.map(x=>`<label>${x.fecha}<span>${(+x.km).toFixed(2)} km, ${x.kcal} kcal, ${Math.round(x.segundos/60)} min, ${(x.km/x.segundos*3600).toFixed(1)} km/h</span></label>`).join('')
    +p.slice().reverse().map(x=>`<label>Peso ${x.fecha}<span>${x.kg} kg</span></label>`).join('');
}

if((await db.auth.getSession()).data.session)abrir();
})();
