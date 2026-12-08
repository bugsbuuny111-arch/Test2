/* Тестова версія boot.js для артефакту «LiderWork Telegram»: без сервера і без входу.
   Акаунт обирається в панелі зверху (localStorage 'lwt_acc'), дані лежать тільки в цьому браузері.
   API таке саме, як у boot.js: LW.key, LW.shop, LW.push, LW.savePdf, LW.toast */
const LW=(()=>{
const ACCS={'m1-1':['m1','Лідер магазину 1 · Акаунт 1'],'m1-2':['m1','Лідер магазину 1 · Акаунт 2'],'m2-1':['m2','Лідер магазину 2 · Акаунт 1'],'m2-2':['m2','Лідер магазину 2 · Акаунт 2'],'pr-a':['pr','Лідер продукції · Зміна A'],'pr-b':['pr','Лідер продукції · Зміна B'],'pr-c':['pr','Лідер продукції · Зміна C']};
const APP=document.body.dataset.app==='pr'?'pr':'lw';
const el=s=>document.querySelector(s);
let acc='m1-1';try{acc=localStorage.getItem('lwt_acc')||acc}catch(e){}
if(!ACCS[acc])acc='m1-1';
const me={acc,role:ACCS[acc][0],label:ACCS[acc][1]};
const KEY=(APP==='pr'?'lprodukcja_':'liderwork_')+acc;

function toast(t,ms){let b=el('#lwt');if(!b){b=document.createElement('div');b.id='lwt';document.body.appendChild(b)}
b.textContent=t;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),ms||2600)}

function freshState(){return APP==='pr'?{n:[]}:{rate:0,e:[],n:[],w:'',vest:{},o:{},ad:{},ky:{},eje:{},mg2:1,me2:1}}
function start(){
const L=el('#lw-login');if(L)L.hidden=true;
try{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(freshState()))}catch(e){}
const ld=el('#lw-load');if(ld)ld.hidden=true;
const s=document.createElement('script');s.src=APP==='pr'?'prod.js':'app.js';s.onload=accBtn;document.body.appendChild(s);
}
/* У боті тут іде збереження на сервер; у тесті дані вже в localStorage */
function push(){}

function accBtn(){
const h=el('header h1');if(!h||el('#lwa'))return;
const b=document.createElement('button');b.id='lwa';b.type='button';
b.textContent='👤 '+me.label.replace('Лідер магазину ','Маг. ').replace('Лідер продукції','Прод.').replace(' · Акаунт ',' · ').replace(' · Зміна ',' · ');
b.onclick=()=>toast('Акаунт змінюється в панелі над телефоном');h.appendChild(b);
}

async function savePdf(name,blob){toast('PDF «'+name+'» готовий — у боті він прийде в чат',3500);return 'tg'}

const isShop=()=>me.role==='m1'||me.role==='m2';
function openWeekend(){
if(!isShop())return;
let o=el('#lwmwo');
if(!o){o=document.createElement('div');o.id='lwmwo';o.innerHTML='<div class="bar"><button class="btn sec" type="button" id="lwmwx" style="padding:10px 14px">← Назад</button><b>Magazyn weekend</b></div><iframe title="Magazyn weekend"></iframe>';document.body.appendChild(o);
el('#lwmwx').onclick=closeWeekend}
o.hidden=false;o.querySelector('iframe').src='weekend.html';
}
function closeWeekend(){const o=el('#lwmwo');if(!o)return;o.hidden=true;o.querySelector('iframe').src='about:blank'}
document.addEventListener('click',e=>{if(e.target.id==='lwmw')openWeekend()});

setTimeout(start,0);
return{get key(){return KEY},get shop(){return isShop()},get acc(){return acc},push,savePdf,toast};
})();
