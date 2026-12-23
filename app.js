(()=>{
const q=s=>document.querySelector(s),el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
document.head.append(el(`<style>
body{padding:16px 16px 100px}
h1{font-size:1.6rem;font-weight:800}
section h2:first-child{margin-top:0}
#login{margin-top:12vh;background:var(--card);padding:20px;border-radius:24px;box-shadow:0 12px 32px #0003}
#login label{flex-direction:column;gap:6px;background:var(--bg)}
#login input{width:100%!important;text-align:left;box-sizing:border-box}
#zona{margin:12px 0}
#hist label{flex-direction:column;gap:4px;box-shadow:0 2px 8px #0001}
nav{position:fixed;left:0;right:0;bottom:0;display:flex;background:var(--card);z-index:1000;box-shadow:0 -4px 16px #0002;padding-bottom:env(safe-area-inset-bottom)}
nav button{margin:6px;background:none;color:var(--fg);padding:10px 0;font-size:.85rem}
nav button.on{background:var(--ac);color:var(--on)}
.off{display:none!important}
</style>`));
const tabs=['🏃 Entrenar','📊 Historial','⚖️ Peso','👤 Perfil'].map(n=>({b:el(`<button>${n}</button>`),s:document.createElement('section')}));
const [ent,his,pes,per]=tabs.map(t=>t.s);
const h2=t=>el(`<h2>${t}</h2>`),lab=i=>q(i).closest('label');
q('.g').append(el('<div>Velocidad media<b id="vm">0.0</b></div>'));
ent.append(q('.vel'),q('#modo').parentNode,q('.g'),q('#con'),q('#est'),lab('#man'),q('#guardar'),q('#reset'));
his.append(h2('Historial'),q('#hist'));
pes.append(h2('Mi peso'),lab('#kg'),q('#gpeso'),q('#resumen'));
per.append(h2('Mis datos'),lab('#peso'),lab('#alto'),h2('Recordatorio diario'),
  el('<label>Hora<input id="hora" type="time" value="18:00" style="width:130px"></label>'),
  el('<button id="rec">Activar notificación</button>'),
  el('<p>Recibirás un aviso cada día a esa hora.</p>'),q('#salir'));
const nav=document.createElement('nav');
const ir=n=>{tabs.forEach((t,i)=>{t.s.classList.toggle('off',i!==n);t.b.classList.toggle('on',i===n)});dispatchEvent(new Event('resize'))};
tabs.forEach((t,i)=>{t.b.onclick=()=>ir(i);nav.append(t.b);document.body.append(t.s)});
document.body.append(nav);ir(0);

const panel=q('#panel');
const vista=()=>{const dentro=!panel.hidden;nav.classList.toggle('off',!dentro);tabs.forEach(t=>t.s.hidden=!dentro);if(dentro)dispatchEvent(new Event('resize'))};
new MutationObserver(vista).observe(panel,{attributes:true});vista();

setInterval(()=>q('#vm').textContent=(seg?km/seg*3600:0).toFixed(1),500);
const VAPID='BMlc-gnGHC3MMqALK8I5HfNXVnRYTe_R3TTm5_7aEX9A44JGxnM-SyR7ikXyHkSAeCj27gSzqww7XDiKf9aPUy8';
q('#rec').onclick=async()=>{
  const msg=t=>q('#msg').textContent=t;
  try{
    if(await Notification.requestPermission()!=='granted')return msg('Permite las notificaciones en Chrome.');
    await navigator.serviceWorker.register('sw.js');
    const reg=await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:VAPID});
    const db=supabase.createClient(SB_URL,SB_KEY);
    const {error}=await db.from('recordatorios').upsert({hora:q('#hora').value,zona:Intl.DateTimeFormat().resolvedOptions().timeZone,sub:sub.toJSON(),ultimo:null});
    msg(error?error.message:'Recordatorio activado a las '+q('#hora').value);
  }catch(e){msg('No se pudo activar: '+e.message)}
};
q('#rec').after(el('<p id="msg"></p>'));
q('h1').innerHTML='<img src="icono-192.png" alt=""><span>Deck fit</span>';
document.head.append(el(`<style>
:root{color-scheme:dark;--bg:#050914;--fg:#e8f6ff;--card:#0c1630;--ac:#00c8ff;--on:#02101c}
h1{display:flex;align-items:center;justify-content:center;gap:10px;font-style:italic;text-shadow:0 0 14px #00c8ff}
h1 img{width:48px;border-radius:14px;box-shadow:0 0 18px #00c8ff}
body>h2{display:none}
.vel{background:radial-gradient(circle at 50% 0,#0b3a75,#08112a);border:2px solid #00c8ff;border-bottom:0;text-shadow:0 0 22px #00e5ff}
.vel+p{background:#08112a;border:2px solid #00c8ff;border-top:0;box-shadow:0 10px 24px #00c8ff44}
.g div,label,#login{border:1px solid #00c8ff55;box-shadow:0 0 12px #00c8ff22}
.g b{color:#00e5ff}
input{background:#050914;color:var(--fg);border:1px solid #00c8ff66;border-radius:8px;padding:6px}
button{box-shadow:0 0 14px #00c8ff88}
nav button{box-shadow:none}
nav button.on{box-shadow:0 0 14px #00c8ff}
#mapa{border:2px solid #00c8ff;box-shadow:0 0 18px #00c8ff66}
.leaflet-tile{filter:invert(1) hue-rotate(180deg) brightness(.95)}
</style>`));
})();
