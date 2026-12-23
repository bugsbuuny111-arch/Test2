/* Lider Work у Telegram: вхід, завантаження даних акаунта, синхронізація з сервером. Сам застосунок — app.js */
// Заставка при відкритті: назва й автор, 1 с, лише раз на день
(()=>{const st=document.createElement('style');st.textContent='#lw-sp{position:fixed;inset:0;z-index:500;background:var(--bg,#111315);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;transition:opacity .35s}#lw-sp.go{opacity:0;pointer-events:none}#lw-sp .t{font-size:40px;font-weight:800;letter-spacing:-.02em;color:var(--tx,#fff);animation:lwsp .7s ease-out}#lw-sp .t span{color:var(--ac,#ff7a1a)}#lw-sp .ic{font-size:54px;animation:lwsp .6s ease-out}#lw-sp .by{position:absolute;bottom:calc(34px + env(safe-area-inset-bottom,0px));font-size:14px;color:var(--mu,#9aa4aa);letter-spacing:.02em;animation:lwsp 1s ease-out}#lw-sp .by b{color:var(--tx,#fff);font-weight:700}#lw-sp .bar{width:120px;height:4px;border-radius:9px;background:var(--c2,#242a2e);overflow:hidden}#lw-sp .bar i{display:block;height:100%;width:0;background:var(--ac,#ff7a1a);border-radius:9px;animation:lwbar .9s ease-in-out forwards}@keyframes lwsp{from{opacity:0;transform:translateY(8px)}}@keyframes lwbar{to{width:100%}}.lw-by{text-align:center;font-size:12px;color:var(--mu,#9aa4aa);margin:14px 0 2px}';document.head.appendChild(st);
const day=new Date().toDateString();try{if(localStorage.getItem('lw_sp')===day)return;localStorage.setItem('lw_sp',day)}catch(e){}
const d=document.createElement('div');d.id='lw-sp';d.innerHTML='<div class="ic">⏱️</div><div class="t">Lider <span>Work</span></div><div class="bar"><i></i></div><div class="by">By <b>Shevchuk Ivan</b> · Lider</div>';document.body.appendChild(d);
setTimeout(()=>{d.classList.add('go');setTimeout(()=>d.remove(),400)},1000)})();
const LW=(()=>{
const FN='https://qoqajsupdkyfmslxjvxy.supabase.co/functions/v1/lider';
const KEY='sb_publishable_7j7mv4qvFtpkJShY8SDJwg_Z-hfZSu2';
const TG=window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initData?Telegram.WebApp:null;
const el=s=>document.querySelector(s);
const APP=['pr','co'].includes(document.body.dataset.app)?document.body.dataset.app:'lw';   // pr — L produkcja (produkcja.html), co — панель координатора (koordynator.html), lw — Lider Work (index.html)
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let tok=localStorage.getItem('lw_token')||'',me=null,rev=0,dirty=false,timer=null,busy=false,again=false;
const metaK=()=>'lw_meta_'+me.acc;
const meta=()=>{try{return JSON.parse(localStorage.getItem(metaK())||'{}')}catch(e){return{}}};
const setMeta=()=>{try{localStorage.setItem(metaK(),JSON.stringify({rev,dirty}))}catch(e){}};

async function call(body,keep){
const r=await fetch(FN,{method:'POST',keepalive:!!keep,headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify(body)});
const j=await r.json().catch(()=>({}));
if(!r.ok&&r.status!==409){const e=new Error(j.error||('HTTP '+r.status));e.status=r.status;throw e}
return Object.assign(j,{_s:r.status});
}

/* ───── Повідомлення внизу ───── */
function toast(t,ms){let b=el('#lwt');if(!b){b=document.createElement('div');b.id='lwt';document.body.appendChild(b)}
b.textContent=t;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),ms||2600)}

/* ───── Екран входу ───── */
let ACC=null,ROLES=[],SW=false;   // SW — перемикання акаунта з меню (після входу перезавантажуємо сторінку)
const swDone=j=>{setTok(j.token);if(SW){el('#lw-login').querySelector('.lgb').innerHTML='<p class="lgp">Переходжу в <b>'+esc(j.label||'акаунт')+'</b>…</p>';location.reload();return true}return false};
function lgShow(html){const b=el('#lw-login');b.hidden=false;el('#lw-load').hidden=true;b.querySelector('.lgb').innerHTML=html+'<div class="lw-by">By Shevchuk Ivan · Lider</div>'}
async function loginScreen(msg){
if(!ACC){try{const j=await call({kind:'accounts',initData:TG?TG.initData:''});ACC=j.accounts;ROLES=j.roles}catch(e){return lgShow('<p class="lge">Немає зʼєднання з сервером.</p><button class="btn full" data-lg="retry">Спробувати ще раз</button>')}}
lgShow((msg?'<p class="lge">'+esc(msg)+'</p>':'')+'<p class="lgp">Увійди в свій акаунт. Хто ти?</p>'+ROLES.map(r=>'<button class="opt" data-role="'+r[0]+'">'+esc(r[1])+'</button>').join('')+(TG?'':'<p class="lgn">Найзручніше — через Telegram-бота: там застосунок відкривається одразу з твоїми даними.</p>')+(SW?'<button class="btn sec full" data-lg="cancel" style="margin-top:8px">Скасувати</button>':''));
}
function roleScreen(role){
const L=ACC.filter(a=>a.role===role),t=(ROLES.find(r=>r[0]===role)||[])[1]||'';
lgShow('<p class="lgp"><b>'+esc(t)+'</b><br>'+(role==='pr'?'Обери свою зміну:':'Обери акаунт:')+'</p>'+(role==='pr'?'<div class="lgr">':'')+L.map(a=>'<button class="opt" data-acc="'+a.id+'">'+(a.trusted?'🔓 ':'')+esc(a.short)+'</button>').join('')+(role==='pr'?'</div>':'')+'<button class="btn sec full" data-lg="back">← Назад</button>');
}
async function passScreen(id,err){
const a=ACC.find(x=>x.id===id);
if(a.trusted&&TG&&!err){lgShow('<p class="lgp">Входжу в <b>'+esc(a.label)+'</b>…</p>');try{const j=await call({kind:'tg_pick',initData:TG.initData,acc:id});if(swDone(j))return;setTok(j.token);me=j;return start()}catch(e){a.trusted=false}}
if(!a.has_pass){lgShow('<p class="lgp"><b>'+esc(a.label)+'</b></p><p class="lgn">Пароль для цього акаунта ще не створено. Перший вхід — через Telegram-бота: натисни «Start», обери цей акаунт і придумай пароль.</p>'+(TG?'<button class="btn full" data-lg="close">Перейти в чат з ботом</button>':'')+'<button class="btn sec full" data-role="'+a.role+'" style="margin-top:8px">← Назад</button>');return}
lgShow('<p class="lgp"><b>'+esc(a.label)+'</b></p>'+(err?'<p class="lge">'+esc(err)+'</p>':'')+'<form id="lgf"><label>Пароль</label><input type="password" id="lgpw" autocomplete="current-password" required><button class="btn full" style="margin-top:12px">Увійти</button></form><button class="btn sec full" data-role="'+a.role+'" style="margin-top:8px">← Назад</button>');
const f=el('#lgf');f.dataset.id=id;setTimeout(()=>el('#lgpw').focus(),60);
}
document.addEventListener('click',e=>{
if(!e.target.closest('#lw-login'))return;
const r=e.target.closest('[data-role]'),a=e.target.closest('[data-acc]'),g=e.target.closest('[data-lg]');
if(r)roleScreen(r.dataset.role);else if(a)passScreen(a.dataset.acc);
else if(g){const v=g.dataset.lg;if(v==='back')loginScreen();else if(v==='retry'){ACC=null;loginScreen()}else if(v==='close'&&TG)TG.close();else if(v==='cancel'){SW=false;el('#lw-login').hidden=true}}
});
document.addEventListener('submit',async e=>{
if(e.target.id!=='lgf')return;e.preventDefault();
const id=e.target.dataset.id,pw=el('#lgpw').value,b=e.target.querySelector('button');b.disabled=true;b.textContent='Перевіряю…';
try{const j=await call({kind:'login',acc:id,pass:pw,initData:TG?TG.initData:''});if(swDone(j))return;setTok(j.token);me=j;await start()}
catch(err){passScreen(id,err.message)}
});
const setTok=t=>{tok=t;if(t)localStorage.setItem('lw_token',t);else localStorage.removeItem('lw_token')};

/* ───── Запуск ───── */
async function boot(){
if(TG){try{TG.ready();TG.expand();TG.setHeaderColor('#111315');TG.setBackgroundColor('#111315');TG.disableVerticalSwipes&&TG.disableVerticalSwipes()}catch(e){}}
try{
if(TG){const j=await call({kind:'tg_login',initData:TG.initData});if(j.linked){setTok(j.token);me=j;return start()}setTok('');return loginScreen()}
if(tok){try{me=await call({kind:'me',token:tok});return start()}catch(e){if(e.status===401)setTok('');else throw e}}
loginScreen();
}catch(e){el('#lw-load').innerHTML='<p class="lge">Немає зʼєднання з сервером.</p><button class="btn" onclick="location.reload()">Спробувати ще раз</button>'}
}
function freshState(){return APP==='pr'?{n:[]}:{rate:0,e:[],n:[],w:'',vest:{},o:{},ad:{},ky:{},eje:{},me2:1}}
/* Лідер продукції — у L produkcja, решта — у Lider Work */
const pageFor=r=>r==='pr'||r==='co'?r:'lw';
const PAGE={pr:'produkcja.html',co:'koordynator.html',lw:'./'};
async function start(){
el('#lw-login').hidden=true;el('#lw-load').hidden=false;
if(pageFor(me.role)!==APP){location.replace(PAGE[pageFor(me.role)]+location.hash);return}
if(APP==='co'){el('#lw-load').hidden=true;const s=document.createElement('script');s.src='co.js?v=60';s.onload=accBtn;document.body.appendChild(s);return}
const j=await call({kind:'load',token:tok}),m=meta(),K=LW.key;
shared=!!j.shared;if(shared)PERS=new Set(j.pers||[]);
if(m.dirty&&m.rev===j.rev&&localStorage.getItem(K)){rev=j.rev;dirty=true;            // незбережені зміни з цього телефона
if(shared){const o=getSnap();if(o){snap=o.s;srev=o.r}else{snap=mkSnap(j.data);srev=j.srev||0}}}
else{localStorage.setItem(K,JSON.stringify(j.data||freshState()));rev=j.rev;dirty=false;if(shared){snap=mkSnap(j.data);srev=j.srev||0}}
setMeta();setSnap();
el('#lw-load').hidden=true;
const s=document.createElement('script');s.src=APP==='pr'?'prod.js?v=55':'app.js?v=40';s.onload=()=>{accBtn();if(dirty)flush()};document.body.appendChild(s);
}

/* ───── Синхронізація ───── */
let last=null,seq=0;
/* Магазин 1 / магазин 2: «Впущання» і «Працівники» спільні для двох акаунтів магазину, «Мої години» (PERS) — свої.
   На сервер іде лише те, що змінилось у спільному відтоді, як цей телефон бачив його востаннє (snap),
   а нотатки впущання — поштучно за id, тож два лідери не затирають зміни одне одного. */
let shared=false,PERS=new Set(),snap=null,srev=0;
const snapK=()=>'lw_snap_'+me.acc;
function getSnap(){try{return JSON.parse(localStorage.getItem(snapK())||'null')}catch(e){return null}}
function setSnap(){if(!shared)return;try{localStorage.setItem(snapK(),JSON.stringify({s:snap,r:srev}))}catch(e){}}
function mkSnap(d){const o={k:{},n:null};d=d||{};
Object.keys(d).forEach(k=>{if(PERS.has(k))return;
if(k==='n'&&Array.isArray(d.n)&&d.n.every(x=>x&&x.id!=null)){o.n={};d.n.forEach(x=>{o.n[x.id]=JSON.stringify(x)});return}
o.k[k]=JSON.stringify(d[k])});return o}
function split(d){
const p={},sp={},set={},del=[],ns=mkSnap(d);
Object.keys(d).forEach(k=>{if(PERS.has(k))p[k]=d[k]});
Object.keys(ns.k).forEach(k=>{if(snap.k[k]!==ns.k[k])set[k]=d[k]});
Object.keys(snap.k).forEach(k=>{if(!(k in ns.k)&&!(k==='n'&&ns.n))del.push(k)});
if(ns.n){if(!snap.n)set.n=d.n;else{const nu=[],nd=[];
Object.keys(ns.n).forEach(id=>{if(snap.n[id]!==ns.n[id])nu.push(JSON.parse(ns.n[id]))});
Object.keys(snap.n).forEach(id=>{if(!(id in ns.n))nd.push(JSON.parse(snap.n[id]).id)});
if(nu.length)sp.nu=nu;if(nd.length)sp.nd=nd}}
else if(snap.n&&!('n' in ns.k))del.push('n');
if(Object.keys(set).length)sp.set=set;if(del.length)sp.del=del;
return{p,sp:Object.keys(sp).length?sp:null,ns}}
/* Інший лідер магазину щось змінив: кнопка «Оновити» */
function staleChip(){if(el('#lwup'))return;const b=document.createElement('button');b.id='lwup';b.type='button';b.textContent='🔄 Є нові зміни — оновити';
b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));z-index:150;border:0;border-radius:999px;padding:10px 16px;background:linear-gradient(135deg,#ff7a1a,#ff5a0f);color:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer;max-width:92vw';
b.onclick=async()=>{b.disabled=true;b.textContent='Оновлюю…';await flush();location.reload()};document.body.appendChild(b)}
function push(S){last=S;seq++;dirty=true;setMeta();clearTimeout(timer);timer=setTimeout(flush,700)}
async function flush(keep){
clearTimeout(timer);if(!dirty)return;
if(busy){again=true;return}busy=true;
try{
const data=last||JSON.parse(localStorage.getItem(LW.key)||'null');if(!data)return;
const sent=seq,body={kind:'save',token:tok,data,rev,force:true};let x=null;
if(shared){x=split(data);body.data=x.p;body.v=2;body.srev=srev;if(x.sp)body.sp=x.sp}
const j=await call(body,keep);
rev=j.rev;dirty=seq!==sent;setMeta();if(dirty)again=true;
if(shared){if(j.sprev!==undefined&&j.sprev!==srev)staleChip();snap=x.ns;srev=j.srev;setSnap()}
else if(j.reload&&!dirty){toast('Координатор вніс зміни — оновлюю…');setTimeout(()=>location.reload(),900)}
}catch(e){if(e.status===401){toast('Сесія закінчилась — увійди знову',4000);setTimeout(()=>location.reload(),1500)}else toast('Немає зʼєднання — збережу, щойно зʼявиться інтернет',3000)}
finally{busy=false;if(again){again=false;flush()}}
}
document.addEventListener('visibilitychange',async()=>{
if(!me)return;
if(document.hidden){flush(true);return}
if(dirty){flush();return}
try{const j=await call({kind:'rev',token:tok});if((j.rev>rev||(shared&&j.srev>srev))&&!dirty){toast('Оновлюю дані…');setTimeout(()=>location.reload(),600)}}catch(e){}
});
/* Поки застосунок відкритий — раз на 30 с перевіряємо, чи не змінив чогось інший лідер магазину */
setInterval(async()=>{if(!me||!shared||document.hidden||el('#lwup'))return;
try{const j=await call({kind:'rev',token:tok});if(j.srev>srev)staleChip()}catch(e){}},30000);
addEventListener('online',()=>flush());
addEventListener('pagehide',()=>flush(true));

/* ───── Акаунт: кнопка в шапці ───── */
/* Новорічний логотип: «o» у назві — ялинкова кулька, що гойдається, і дві зірочки (1 грудня — 14 січня) */
/* Підпис автора під логотипом */
function byline(){const h=el('header h1');if(!h||el('#lwby'))return;const b=document.createElement('div');b.id='lwby';b.textContent='By Shevchuk Ivan';b.style.cssText='max-width:530px;margin:2px auto 0;font-size:12px;font-weight:500;color:var(--mu,#9aa4aa);letter-spacing:.03em';h.after(b)}
function xmas(){const h=el('header h1'),sp=h&&h.querySelector('span');if(!sp||h.dataset.xm)return;const d=new Date(),m=d.getMonth(),dd=d.getDate();if(!(m===11||(m===0&&dd<=14)))return;
const t=sp.textContent,i=t.indexOf('o');if(i<0)return;h.dataset.xm=1;
sp.innerHTML=esc(t.slice(0,i))+'<span class="xo" aria-hidden="true"><i class="xs"></i><i class="xc"></i><i class="xb"></i></span><span class="xh">o</span>'+esc(t.slice(i+1));
const st='<svg class="xt" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill="#ffe0a3"/></svg>';
sp.insertAdjacentHTML('beforeend',st.replace('class="xt"','class="xt a"')+st.replace('class="xt"','class="xt b"'));sp.classList.add('xw');
const c=document.createElement('style');c.textContent='.xw{position:relative;display:inline-block}.xo{position:relative;display:inline-block;width:.56em;height:.56em;margin:0 .03em;vertical-align:-.02em;transform-origin:50% -.5em;animation:xsw 2.6s ease-in-out infinite}.xo .xb{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffd2a8,#ff7a1a 45%,#c84b00)}.xo .xc{position:absolute;left:35%;width:30%;top:-.08em;height:.1em;background:#c9a24a;border-radius:2px}.xo .xs{position:absolute;left:50%;bottom:100%;width:1.5px;margin-left:-.75px;height:.5em;background:#c9a24a}.xh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}@keyframes xsw{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}.xt{position:absolute;width:.42em;height:.42em;animation:xtw 2.2s ease-in-out infinite;pointer-events:none}.xt.a{right:-.42em;top:-.3em}.xt.b{right:-.62em;top:.35em;width:.28em;height:.28em;animation-delay:.9s}@keyframes xtw{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}@media (prefers-reduced-motion:reduce){.xo,.xt{animation:none}}';document.head.appendChild(c)}
function accBtn(){
xmas();byline();const h=el('header h1');if(!h||el('#lwa'))return;
const b=document.createElement('button');b.id='lwa';b.type='button';b.textContent='👤 '+shortLabel()+' ▾';b.onclick=accDrop;h.appendChild(b);swLoad();
}
/* Випадаючий список акаунтів під кнопкою: тап — і ти в іншому акаунті */
let SWL=null;
async function swLoad(){try{const j=await call({kind:'accounts',initData:TG?TG.initData:''});ACC=j.accounts;ROLES=j.roles;SWL=TG?ACC.filter(a=>a.trusted):[]}catch(e){}if(el('#lwdd')&&!el('#lwdd').hidden)accDrop(null,true)}
function accDrop(e,keep){let d=el('#lwdd');
if(!d){d=document.createElement('div');d.id='lwdd';d.hidden=true;document.body.appendChild(d);
const st=document.createElement('style');st.textContent='#lwdd{position:fixed;z-index:45;min-width:230px;max-width:calc(100vw - 24px);max-height:70vh;overflow-y:auto;background:var(--card);border:1px solid var(--bd);border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.5);padding:6px}#lwdd[hidden]{display:none}#lwdd button{display:block;width:100%;text-align:left;border:0;background:none;color:var(--tx);font:500 15px system-ui,sans-serif;padding:11px 12px;border-radius:10px;cursor:pointer}#lwdd button:active,#lwdd button.cur{background:var(--acs)}#lwdd button.cur{color:var(--ac);font-weight:700}#lwdd hr{border:0;border-top:1px solid var(--bd);margin:4px 6px}#lwdd small{display:block;color:var(--mu);font-size:12px;padding:4px 12px}';document.head.appendChild(st);
document.addEventListener('click',ev=>{const dd=el('#lwdd');if(!dd||dd.hidden||ev.target.closest('#lwdd,#lwa'))return;dd.hidden=true},true)}
if(!keep&&!d.hidden){d.hidden=true;return}
const L=(SWL||[]).filter(a=>a.id!==me.acc),cur=(ACC||[]).find(a=>a.id===me.acc);
d.innerHTML='<button class="cur" data-dd="x">✓ '+esc(cur?cur.label:me.label||'')+'</button>'+(SWL===null?'<small>Завантаження…</small>':L.map(a=>'<button data-dd="sw" data-a="'+esc(a.id)+'">'+esc(a.label)+'</button>').join(''))
+((isShop()||me.role==='pr')?'<hr><button data-dd="msg">📢 Написати в чати</button>':'')+'<hr><button data-dd="add">➕ Інший акаунт (пароль)</button><button data-dd="menu">⚙️ Резервна копія · вихід</button>';
const r=el('#lwa').getBoundingClientRect();d.hidden=false;d.style.top=(r.bottom+6)+'px';d.style.right=Math.max(12,innerWidth-r.right)+'px';d.style.left='auto'}
document.addEventListener('click',async e=>{const b=e.target.closest('#lwdd [data-dd]');if(!b)return;const v=b.dataset.dd,d=el('#lwdd');
if(v==='x'){d.hidden=true;return}
if(v==='menu'){d.hidden=true;accMenu();return}
if(v==='msg'){d.hidden=true;lmsg();return}
if(v==='add'){d.hidden=true;try{await flush()}catch(err){}SW=true;loginScreen();return}
if(v==='sw'){if(b.disabled)return;b.disabled=true;b.textContent='Переходжу…';try{await flush()}catch(err){}
try{const j=await call({kind:'tg_pick',initData:TG.initData,acc:b.dataset.a});setTok(j.token);location.reload()}catch(err){d.hidden=true;SW=true;passScreen(b.dataset.a,'')}}});
const shortLabel=()=>(me.label||'').replace('Лідер магазину ','Маг. ').replace('Лідер продукції','Прод.').replace(' · Акаунт ',' · ').replace(' · Зміна ',' · ');
function accMenu(){
let m=el('#lwm');if(!m){m=document.createElement('div');m.id='lwm';document.body.appendChild(m)}
m.hidden=false;
m.innerHTML='<div class="sh"><h3>👤 '+esc(me.label)+'</h3><div class="pr">Дані цього акаунта зберігаються на сервері й однакові на всіх телефонах, де ти в нього увійшов.</div>'
+((isShop()||me.role==='pr')?'<button class="opt" data-lw="msg" style="text-align:left">📢 Написати в чати</button>':'')+'<button class="opt" data-lw="exp" style="text-align:left">📤 Скопіювати всі дані (резервна копія)</button>'
+'<button class="opt" data-lw="out" style="text-align:left;color:var(--rd)">🚪 Вийти з акаунта</button>'
+'<button class="btn sec full" data-lw="x">Закрити</button><div class="lw-by">Lider Work · By Shevchuk Ivan · Lider</div></div>';
}
document.addEventListener('click',async e=>{
const m=el('#lwm');if(!m||m.hidden||!e.target.closest('#lwm'))return;
const b=e.target.closest('[data-lw]');
if(!b){if(!e.target.closest('.sh'))m.hidden=true;return}
const v=b.dataset.lw;
if(v==='x'){m.hidden=true;return}
if(v==='msg'){m.hidden=true;lmsg();return}
if(v==='exp'){const t=localStorage.getItem(LW.key)||'';let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(err){try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();ok=document.execCommand('copy');a.remove()}catch(e2){}}b.textContent=ok?'Скопійовано ✓':'Не вдалося скопіювати';return}
if(v==='out'){if(!b.dataset.s){b.dataset.s=1;b.textContent='Точно вийти? Тапни ще раз';return}
await flush();try{await call({kind:'logout',token:tok})}catch(err){}
setTok('');localStorage.removeItem(LW.key);localStorage.removeItem(metaK());localStorage.removeItem(snapK());location.reload()}
});

/* ───── PDF: у Telegram надсилаємо файлом у чат з ботом, у браузері — завантажуємо ───── */
async function savePdf(name,blob){
if(TG&&me){const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));
await call({kind:'pdf',token:tok,name,b64:btoa(s)});return 'tg'}
const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return 'dl';
}

/* ───── Генератор вікенду: лише для лідерів магазину 1 і 2 ───── */
const isShop=()=>!!me&&(me.role==='m1'||me.role==='m2');
function openWeekend(){
if(!isShop())return;
let o=el('#lwmwo');
if(!o){o=document.createElement('div');o.id='lwmwo';o.innerHTML='<div class="bar"><button class="btn sec" type="button" id="lwmwx" style="padding:10px 14px">← Назад</button><b>Генератор вікенду</b></div><iframe title="Генератор вікенду" allow="clipboard-write"></iframe>';document.body.appendChild(o);
el('#lwmwx').onclick=closeWeekend}
o.hidden=false;o.querySelector('iframe').src='wkgen.html?v=10';
if(TG&&TG.BackButton){TG.BackButton.show();TG.BackButton.onClick(closeWeekend)}
}
function closeWeekend(){const o=el('#lwmwo');if(!o)return;const f=o.querySelector('iframe');try{const w=f.contentWindow;w.WG&&w.WG.flush(true)}catch(e){}
setTimeout(()=>{o.hidden=true;f.src='about:blank'},150);if(TG&&TG.BackButton){TG.BackButton.offClick(closeWeekend);TG.BackButton.hide()}}


/* ───── Список з генератора → Telegram-група магазину ───── */
let gHint=false;
async function gsend(text,key){
const pr=!!me&&me.role==='pr';if(!(isShop()||pr)||!text||!navigator.onLine)return;
try{const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({kind:'gsend',token:tok,text,key:key||''})});
const j=await r.json().catch(()=>({}));
if(j.same)toast('Цей список уже надіслано — змін немає');else if(j.ok)toast((j.changed?'📤 Зміни надіслано: ':'📤 Надіслано: ')+(j.sent||[]).join(' + ')+(j.warn?' · ⚠️ '+j.warn:''),j.warn?5000:2600);
else if(j.none){if(!pr&&!gHint){gHint=true;toast('Групу не привʼязано: додай бота в групу магазину і напиши там /group',4500)}}
else toast(j.error||'Не вдалося надіслати в групу',4000)}catch(e){toast('Не вдалося надіслати в групу',3000)}}

/* ───── «📤 Опублікувати у Вайбер»: показує, куди піде (лише канал своєї зміни / магазину), текст можна редагувати ───── */
let DEST=null;
async function dest(){if(DEST)return DEST;try{DEST=await call({kind:'gdest',token:tok})}catch(e){DEST=null}return DEST}
function pub(text,key){if(!text)return;let m=el('#lwpub');
if(!m){m=document.createElement('div');m.id='lwpub';const st=document.createElement('style');st.textContent='#lwpub{position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:60;display:flex;align-items:flex-end;justify-content:center}#lwpub[hidden]{display:none}';document.head.appendChild(st);document.body.appendChild(m);
m.addEventListener('click',async e=>{const b=e.target.closest('[data-pb]');if(!b){if(!e.target.closest('.sh'))m.hidden=true;return}const v=b.dataset.pb,tx=el('#lwpt').value.trim();
if(v==='x'){m.hidden=true;return}if(!tx){toast('Текст порожній');return}
let ok=false;try{await navigator.clipboard.writeText(tx);ok=true}catch(err){try{const a=document.createElement('textarea');a.value=tx;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();ok=document.execCommand('copy');a.remove()}catch(e2){}}
if(v==='cp'){toast(ok?'📋 Скопійовано':'Не вдалося скопіювати');m.hidden=true;return}
m.hidden=true;toast('📤 Публікую…');gsend(tx,m.dataset.key)})}
m.dataset.key=key||'';m.hidden=false;
const sh=d=>{const has=d&&(d.viber||d.tg);el('#lwpd').innerHTML=!d?'<span style="color:var(--mu)">Перевіряю канал…</span>':'Куди: '+(d.viber?'<b>🟣 Viber «'+esc(d.viber)+'»</b>':'')+(d.tg?(d.viber?' + ':'')+'<b>✈️ Telegram «'+esc(d.tg)+'»</b>':'')+(d.author&&d.viber?'<div style="margin-top:6px">Від кого у Viber: <b>'+esc(d.author)+'</b> <small style="color:var(--mu)">· призначає координатор</small></div>':'')+(has?'':'<b style="color:var(--rd)">канал не підключено</b> — текст лише скопіюється. Підключити: у боті <code>/viber ТОКЕН</code>')+'<br><small style="color:var(--mu)">Тільки '+esc(d.name||'')+' — у канали інших змін і магазинів не йде.</small>'};
m.innerHTML='<div class="sh big"><h3>📤 Опублікувати у Вайбер</h3><div class="pr" id="lwpd"></div><div class="pr">Що публікується (можна редагувати):</div><textarea id="lwpt" rows="10" style="width:100%;box-sizing:border-box;font:inherit;font-size:14px;line-height:1.35;background:var(--c2,#242a2e);color:var(--tx);border:1px solid var(--bd);border-radius:12px;padding:10px;resize:vertical"></textarea>'
+'<div class="pr" style="font-size:12px">Viber не дозволяє змінити вже опублікований пост — якщо цей список уже був, вийде новий пост з позначкою «Зміни ‼️».</div>'
+'<button class="btn full" data-pb="go" style="margin-top:6px">📤 Опублікувати у Вайбер</button><div class="row" style="margin-top:8px"><button class="btn sec" style="flex:1" data-pb="cp">📋 Лише скопіювати</button><button class="btn sec" style="flex:1" data-pb="x">Скасувати</button></div></div>';
el('#lwpt').value=text;sh(DEST);if(!DEST)dest().then(d=>{if(!m.hidden)sh(d||{name:'', viber:'',tg:''})})}

/* ───── «📢 Написати в чати»: довільне повідомлення лідера лише в його чати (які дозволив координатор) ───── */
let LCH=null;const lmSel=new Set();
async function lmsg(){let m=el('#lwmsg');
if(!m){const st=document.createElement('style');st.textContent='#lwmsg{position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:60;display:flex;align-items:flex-end;justify-content:center}#lwmsg[hidden]{display:none}#lwmsg .lc{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--bd);cursor:pointer}#lwmsg .lc small{display:block;color:var(--mu);font-size:12px;margin-top:2px}';document.head.appendChild(st);
m=document.createElement('div');m.id='lwmsg';document.body.appendChild(m);
m.addEventListener('change',e=>{const g=e.target.dataset.lg2;if(!g)return;e.target.checked?lmSel.add(g):lmSel.delete(g)});
m.addEventListener('click',async e=>{const b=e.target.closest('[data-lm]');if(!b){if(!e.target.closest('.sh'))m.hidden=true;return}
if(b.dataset.lm==='x'){m.hidden=true;return}
const tx=el('#lmt').value.trim();if(!tx)return toast('Напиши текст');if(!lmSel.size)return toast('Обери чат');
b.disabled=true;b.textContent='Надсилаю…';try{const j=await call({kind:'lsend',token:tok,text:tx,chats:[...lmSel]});
const nm=g=>((LCH||[]).find(c=>c.g===g)||{name:g}).name,R=Object.entries(j.res||{});
toast(R.map(([g,r])=>(r.ok?'✓ ':'✗ ')+nm(g)+(r.ok?(r.sent?' ('+r.sent.join(' + ')+')':''):r.none?' — канал не підключено':' — '+(r.error||'помилка'))).join(' · '),5000);if(R.some(([,r])=>r.ok)){el('#lmt').value='';m.hidden=true}}catch(err){toast(err.message,4000)}b.disabled=false;b.textContent='📢 Надіслати'})}
m.hidden=false;m.innerHTML='<div class="sh big"><h3>📢 Написати в чати</h3><div class="pr">Завантажую чати…</div></div>';
try{LCH=(await call({kind:'lchats',token:tok})).chats||[]}catch(e){LCH=[]}
if(!lmSel.size)LCH.filter(c=>c.own).forEach(c=>lmSel.add(c.g));
m.innerHTML='<div class="sh big"><h3>📢 Написати в чати</h3><div class="pr">Твої чати — інші додає координатор. У Viber пост іде від імені адміна, якого призначив координатор.</div>'
+(LCH.length?LCH.map(c=>'<label class="lc"><input type="checkbox" data-lg2="'+esc(c.g)+'"'+(lmSel.has(c.g)?' checked':'')+(c.viber||c.tg?'':' disabled')+'><span><b>'+esc(c.name)+'</b><small>'+(c.viber?'🟣 Viber «'+esc(c.viber)+'»'+(c.author?' · від: '+esc(c.author):''):'')+(c.tg?(c.viber?' + ':'')+'✈️ Telegram «'+esc(c.tg)+'»':'')+(c.viber||c.tg?'':'канал не підключено')+'</small></span></label>').join(''):'<div class="pr">Немає чатів.</div>')
+'<textarea id="lmt" rows="7" placeholder="Текст повідомлення" style="width:100%;box-sizing:border-box;margin-top:10px;font:inherit;font-size:14px;background:var(--c2,#242a2e);color:var(--tx);border:1px solid var(--bd);border-radius:12px;padding:10px"></textarea>'
+'<div class="pr" style="font-size:12px">Для груп магазину й продукції пиши двома мовами: українською, порожній рядок, 🇵🇱 і польською.</div>'
+'<button class="btn full" data-lm="go" style="margin-top:6px">📢 Надіслати</button><button class="btn sec full" data-lm="x" style="margin-top:8px">Закрити</button></div>'}

setTimeout(boot,0);
async function api(body){return call(Object.assign({token:tok},body))}
/* «🏠 Пішов раніше о HH:MM»: спільне вікно для магазину й продукції; координатор отримує сповіщення з сервера після збереження */
const LVW=['Захворів','Відпросився','Сімейні обставини'];
const lvM=s=>{const m=String(s||'').trim().match(/^(\d{1,2})(?::(\d{2}))?$/);return m?+m[1]*60+(+m[2]||0):null};
const lvH=(sl,t,hh)=>{const s=lvM(String(sl||'').split('-')[0]),e=lvM(t);if(s==null||e==null)return null;return Math.round(((e-s+1440)%1440)/15)/4};
function leave(o){let el=document.getElementById('lvm');if(!el){el=document.createElement('div');el.id='lvm';el.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:30;display:flex;align-items:flex-end;justify-content:center';document.body.appendChild(el)}
const p2=n=>String(n).padStart(2,'0'),nw=new Date();let t=o.t||p2(nw.getHours())+':'+p2(Math.floor(nw.getMinutes()/5)*5),w=o.w||'',oth=!!w&&!LVW.includes(w),err='';
const close=()=>{el.hidden=true;el.style.display='none';el.innerHTML=''};
const R=()=>{el.hidden=false;el.style.display='flex';el.innerHTML='<div class="sh"><h3>🏠 Вихід раніше</h3><div class="pr"><b>'+esc(o.name)+'</b>'+(o.plan?' · зміна '+esc(o.plan):'')+'</div>'
+'<label style="margin-top:10px">Додому о</label><input type="time" id="lvt" value="'+t+'" step="300">'+(err?'<div class="pr" style="color:var(--rd);margin-top:6px">'+err+'</div>':'')
+'<label style="margin-top:10px">Причина (необовʼязково)</label>'+LVW.concat(['…']).map(x=>'<button class="opt'+((x==='…'?oth:!oth&&w===x)?' on':'')+'" data-lvw="'+esc(x)+'">'+(x==='…'?'Інше…':esc(x))+'</button>').join('')
+(oth?'<input type="text" id="lvx" value="'+esc(w)+'" placeholder="Напиши причину" autocomplete="off">':'')
+'<div class="pr" style="margin-top:8px">Координатор отримає сповіщення.</div><div class="row" style="margin-top:12px">'+(o.t?'<button class="btn sec" data-lvd style="flex:1;color:var(--rd)">Прибрати</button>':'<button class="btn sec" data-lvc style="flex:1">Скасувати</button>')+'<button class="btn" data-lvs style="flex:1">Зберегти</button></div></div>'};
el.onclick=e=>{e.stopPropagation();const ti=document.getElementById('lvt'),xi=document.getElementById('lvx');if(ti)t=ti.value;if(xi)w=xi.value;
if(e.target===el||e.target.closest('[data-lvc]'))return close();
if(e.target.closest('[data-lvd]')){close();o.clear();return}
const b=e.target.closest('[data-lvw]');if(b){const x=b.dataset.lvw;if(x==='…'){if(!oth){oth=true;w=''}}else{oth=false;w=w===x?'':x}R();return}
if(e.target.closest('[data-lvs]')){if(!/^\d{2}:\d{2}$/.test(t)){err='Вкажи час';return R()}const h=lvH(o.plan,t,o.hh);if(h!=null&&o.hh&&(h<=0||h>=o.hh)){err='Час має бути всередині зміни '+(o.plan||'');return R()}close();o.save(t,String(w||'').trim(),h)}};
R()}
/* «📦 Видати з інвентаря» (бета): лідер відмічає кілька речей одразу (розмір, кількість, № камізельки / ключа) і видає одним натиском.
   Координатор отримує в бот, у канал «Inwentaryzacja» — один пост. o.done({vest,key}) — записати номери в картку */
async function inv(name,o){o=o||{};const shop=isShop();let el=document.getElementById('lvm');if(!el){el=document.createElement('div');el.id='lvm';el.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:30;display:flex;align-items:flex-end;justify-content:center';document.body.appendChild(el)}
const close=()=>{el.hidden=true;el.style.display='none';el.innerHTML=''};el.hidden=false;el.style.display='flex';el.innerHTML='<div class="sh"><h3>📦 Видати з інвентаря</h3><div class="pr">Завантаження…</div></div>';
let I=[],C={},busy=false;/* C[id]={size,q,num} — відмічені */
const cur=o.cur||{},curOf=x=>x.t==='key'?cur.key||'':x.t==='vest'&&shop?cur.vest||'':'';
const hs=x=>!!(x&&x.sz&&Object.keys(x.sz).length),numOf=x=>x.t==='key'||x.t==='vest'&&shop;
const left=(x,c)=>x.t==='key'?99:hs(x)?(c.size in x.sz?x.sz[c.size]:0):x.q;
const okC=(x,c)=>x.t==='key'?!!c.num:numOf(x)&&!c.num?false:hs(x)?!!c.size&&left(x,c)>0:x.q>0;
const lab=(x,c)=>x.n+(c.size?' '+c.size:'')+(c.num?' №'+c.num:'')+(c.q>1?' × '+c.q:'');
const chip='height:38px;min-width:42px;padding:0 9px;border-radius:10px;border:1px solid var(--bd);background:var(--c2);color:var(--tx);font:600 14px inherit;font-family:inherit';
const btnT=n=>'Видати'+(n?' '+n+' '+(n===1?'річ':n<5?'речі':'речей'):'');
const R=()=>{const sel=I.filter(x=>C[x.id]),ok=sel.filter(x=>okC(x,C[x.id]));
el.innerHTML='<div class="sh big" style="max-height:92vh;overflow:auto"><h3>📦 Видати з інвентаря</h3><div class="pr">Кому: <b>'+esc(name)+'</b></div>'
+(I.length?I.map(x=>{const c=C[x.id],dis=x.t!=='key'&&x.q<=0;return '<div style="padding:11px 0;border-top:1px solid var(--bd)'+(dis?';opacity:.45':'')+'"><label style="display:flex;align-items:center;gap:10px;font-weight:600;margin:0;cursor:pointer"><input type="checkbox" data-ivc="'+esc(x.id)+'"'+(c?' checked':'')+(dis?' disabled':'')+' style="width:22px;height:22px;accent-color:var(--ac)">'+esc(x.n)+'<span style="margin-left:auto;font-size:12px;color:var(--mu);font-weight:400">'+(x.t==='key'?'№ ключа':x.q+' '+esc(x.u))+'</span></label>'
+(!c?'':'<div style="padding:8px 0 0 32px;display:flex;flex-direction:column;gap:8px">'
+(hs(x)?'<div style="display:flex;flex-wrap:wrap;gap:6px">'+Object.entries(x.sz).map(([k,v])=>'<button data-ivz="'+esc(x.id)+'|'+esc(k)+'"'+(v<=0?' disabled':'')+' style="'+chip+(k===c.size?';border-color:var(--ac);color:var(--ac)':'')+(v<=0?';opacity:.35':'')+'">'+esc(k)+'</button>').join('')+'</div>':'')
+(numOf(x)?'<div style="display:flex;gap:8px;align-items:center">'+(x.t==='vest'&&c.num==='Lider'?'<b style="padding:0 4px">Камізелька «Лідер»</b>':'<input type="text" inputmode="numeric" pattern="[0-9]*" data-ivn="'+esc(x.id)+'" value="'+esc(c.num||'')+'" placeholder="'+(x.t==='key'?'Номер ключа':'Номер камізельки')+'" autocomplete="off" style="margin:0;max-width:170px">')+(curOf(x)?'<span style="font-size:12px;color:var(--yl)">зараз: '+esc(curOf(x)==='Lider'?'Лідер':curOf(x))+'</span>':'')+(x.t==='vest'?'<button data-ivl="'+esc(x.id)+'" style="'+chip+(c.num==='Lider'?';border-color:var(--ac);color:var(--ac)':'')+'">'+(c.num==='Lider'?'✓ Лідер':'Лідер')+'</button>':'')+'</div>':'')
+(!numOf(x)&&(!hs(x)||c.size)?'<div style="display:flex;align-items:center;gap:8px"><button data-ivq="'+esc(x.id)+'|-1" style="'+chip+'" aria-label="Менше">−</button><b style="min-width:54px;text-align:center">'+c.q+' '+esc(x.u)+'</b><button data-ivq="'+esc(x.id)+'|1" style="'+chip+'" aria-label="Більше">+</button><span style="font-size:12px;color:var(--mu)">є '+left(x,c)+'</span></div>':'')
+'</div>')+'</div>'}).join(''):'<div class="empty">В інвентарі поки нічого немає — координатор додає позиції у вкладці «Інвентар».</div>')
+'<div class="pr" data-ivsum style="margin-top:10px;line-height:1.45">'+ok.map(x=>esc(lab(x,C[x.id]))).join(' · ')+'</div>'
+(sel.length>ok.length?'<div class="pr" style="color:var(--yl);margin-top:6px">Обери розмір'+(sel.some(x=>numOf(x))?' або впиши номер':'')+' у відмічених</div>':'')
+'<div class="row" style="margin-top:12px"><button class="btn sec" data-ivx style="flex:1">Скасувати</button><button class="btn" data-ivs style="flex:1.4"'+(ok.length&&ok.length===sel.length?'':' disabled')+'>'+btnT(ok.length)+'</button></div></div>'};
const keepNum=()=>el.querySelectorAll('[data-ivn]').forEach(i=>{if(C[i.dataset.ivn])C[i.dataset.ivn].num=i.value.trim()});
el.oninput=e=>{const n=e.target.dataset&&e.target.dataset.ivn;if(n&&C[n]){const x=I.find(y=>y.id===n);if(x&&x.t==='vest'&&/\D/.test(e.target.value))e.target.value=e.target.value.replace(/\D/g,'');C[n].num=e.target.value.trim();const b=el.querySelector('[data-ivs]'),sel=I.filter(x=>C[x.id]),ok=sel.filter(x=>okC(x,C[x.id]));if(b){b.disabled=!(ok.length&&ok.length===sel.length);b.textContent=btnT(ok.length)}const sm=el.querySelector('[data-ivsum]');if(sm)sm.textContent=ok.map(x=>lab(x,C[x.id])).join(' · ')}};
el.onchange=e=>{const id=e.target.dataset&&e.target.dataset.ivc;if(!id)return;keepNum();if(e.target.checked)C[id]={size:'',q:1,num:''};else delete C[id];R()};
el.onclick=async e=>{e.stopPropagation();if(e.target===el||e.target.closest('[data-ivx]'))return close();
const lb=e.target.closest('[data-ivl]');if(lb){keepNum();const id=lb.dataset.ivl;C[id].num=C[id].num==='Lider'?'':'Lider';R();return}
const z=e.target.closest('[data-ivz]');if(z){keepNum();const[id,k]=z.dataset.ivz.split('|');C[id].size=k;C[id].q=1;R();return}
const d=e.target.closest('[data-ivq]');if(d){keepNum();const[id,v]=d.dataset.ivq.split('|'),x=I.find(y=>y.id===id);C[id].q=Math.max(1,Math.min(left(x,C[id])||1,C[id].q+(+v)));R();return}
const s=e.target.closest('[data-ivs]');if(s&&!busy){keepNum();const rp=I.filter(x=>C[x.id]&&curOf(x)&&C[x.id].num&&C[x.id].num!==curOf(x)).map(x=>(x.t==='key'?'ключ ':'камізельку ')+(curOf(x)==='Lider'?'Лідер':'№'+curOf(x))+' → '+(C[x.id].num==='Lider'?'Лідер':'№'+C[x.id].num));if(rp.length&&!confirm(name+' вже має '+rp.join(', ')+'.\nЗамінити в картці?'))return;const L=I.filter(x=>C[x.id]).map(x=>({id:x.id,size:C[x.id].size,q:C[x.id].q,num:C[x.id].num}));busy=true;s.disabled=true;s.textContent='Видаю…';
try{const j=await api({kind:'inv_give',to:name,lines:L});close();toast('✓ Видано '+j.n+' · координатора повідомлено',3500);if(o.done)o.done(j)}catch(err){busy=false;toast(err.message,4000);R()}}};
try{I=(await api({kind:'inv'})).items||[];if(!shop)I=I.map(x=>x);R()}catch(err){close();toast(err.message,4000)}}
/* ───── Вкладка «📦 Здача речей» (магазин і продукція): після останньої зміни, звільнення чи zakaz лідер забирає речі й підтверджує ───── */
const ret=(()=>{let R=[],D=[],C={},clear=null;
const W={zakaz:'🚫 Zakaz',last:'🚶 Остання зміна (координатор)',fired:'👋 Остання зміна',del:'🗑 Видалено зі списку'};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},fd=s=>+s.slice(8,10)+'.'+s.slice(5,7);
const IT={h:()=>'🪖 Каска',v:r=>'🦺 Камізелька'+(r.v?' '+(r.v==='Lider'?'Лідер':'№'+esc(r.v)):''),k:r=>'🔑 Ключ'+(r.k?' №'+esc(r.k):''),s:r=>'🔖 Печатка'+(r.s?' №'+esc(r.s):'')};
const want=r=>r.want||['h','v','k'];
function draw(){const T=today(),now=R.filter(r=>r.due<=T).length,b=el('#rtb');if(b){b.textContent=R.length;b.hidden=!R.length;b.classList.toggle('now',now>0)}
const box=el('#ret');if(!box)return;const L=R.slice().sort((a,b)=>a.due.localeCompare(b.due));
box.innerHTML='<div class="card"><h2>📦 Здача речей'+(R.length?'<span class="hb">'+R.length+'</span>':'')+'</h2>'+(L.length?L.map(r=>{const c=C[r.id]=C[r.id]||{},w=want(r),all=w.every(k=>c[k]),late=r.due<T;
return '<div class="rti"><b>'+esc(r.n)+'</b><div class="rts">'+(W[r.why]||'')+' · <span style="color:var(--'+(late?'rd':r.due===T?'yl':'mu')+')">'+(late?'⚠ прострочено, було до ':r.due===T?'сьогодні, ':'до ')+fd(r.due)+'</span></div>'
+(r.pr?'<div class="rts" style="color:var(--yl)">🏭 Далі працює: '+esc(r.pr)+' — якщо речі залишаються в людини, тисни «Не треба»</div>':'')
+'<div class="rtg">'+w.map(k=>'<label class="chk"><input type="checkbox" data-rg="'+esc(r.id)+'|'+k+'"'+(c[k]?' checked':'')+'> '+IT[k](r)+'</label>').join('')+'</div>'
+'<div class="row" style="margin:6px 0 0"><button class="btn sec" data-rs="'+esc(r.id)+'" style="flex:1">Не треба</button><button class="btn" data-ro="'+esc(r.id)+'" style="flex:1.6"'+(all?'':' disabled')+'>'+(all?'✓ Усе здано':'Відміть усе')+'</button></div></div>'}).join(''):'<div class="empty">Зараз ніхто нічого не здає. Коли в людини буде остання зміна, zakaz або звільнення — вона зʼявиться тут.</div>')+'</div>'
+(D.length?'<div class="card"><h2>✅ Вже здали</h2>'+D.map(r=>'<div class="it"><div>'+esc(r.n)+'<small>'+(r.got||[]).map(k=>IT[k]?IT[k](r):'').filter(Boolean).join(' · ')+'</small></div><div class="r"><small>'+fd(String(r.done))+(r.by?'<br>'+esc(r.by):'')+'</small></div></div>').join('')+'</div>':'')}
const load=()=>api({kind:'ret'}).then(j=>{R=j.ret||[];D=j.done||[];draw()}).catch(()=>{});
function init(fn){clear=fn;draw();load();document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
const box=el('#ret');
box.addEventListener('change',e=>{const g=e.target.dataset.rg;if(!g)return;const[id,k]=g.split('|');(C[id]=C[id]||{})[k]=e.target.checked;draw()});
box.addEventListener('click',async e=>{const o=e.target.closest('[data-ro]'),sk=e.target.closest('[data-rs]'),b=o||sk;if(!b)return;const id=o?o.dataset.ro:sk.dataset.rs,r=R.find(x=>x.id===id);if(!r)return;
if(sk&&!sk.dataset.s){sk.dataset.s=1;sk.textContent='Точно не треба?';setTimeout(()=>{if(sk.isConnected){delete sk.dataset.s;sk.textContent='Не треба'}},3000);return}
/* остання зміна ще попереду — питаємо, чи прибирати зі списку вже зараз */
const keep=!!o&&(r.why==='last'||r.why==='fired')&&r.due>today()&&!confirm(r.n+': остання зміна аж '+fd(r.due)+'.\nПрибрати зі списку вже зараз?\n\n«Скасувати» — речі здано, але в списку лишиться до '+fd(r.due)+'.');
b.disabled=true;b.textContent='Зберігаю…';
try{const got=want(r).filter(k=>(C[id]||{})[k]);if(o)await flush();const j=await api(sk?{kind:'ret_done',id,skip:1}:{kind:'ret_done',id,got,...(keep?{keep:1}:{})});
if(o&&clear)clear(r.key,got,!!j.gone);R=R.filter(x=>x.id!==id);draw();load();toast(sk?'Закрито':'✓ Підтверджено · пішло в «Inwentaryzacja»'+(j.gone?' · зі списку прибрано':''),3500)}catch(err){toast(err.message,4000);load()}})}
/* x: {key,name,why,v,k,s,d} — d: дата останньої зміни */
const add=x=>api({kind:'ret_new',...x}).then(j=>{if(j.added)load()}).catch(()=>{});
return{init,add}})();
return{api,ret,leave,lvH,inv,get me(){return me},esc,get key(){return (APP==='pr'?'lprodukcja_':'liderwork_')+(me?me.acc:'x')},get shop(){return isShop()},wkgen:openWeekend,push,savePdf,toast,gsend,pub};
})();
