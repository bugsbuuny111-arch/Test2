/* L produkcja — застосунок лідерів продукції (з артефакту «L produkcja»). Дані: LW.key, синхронізація: LW.push */
const $=s=>document.querySelector(s);
const SKEY=LW.key;
let S={n:[]};
try{const r=localStorage.getItem(SKEY);if(r)S=Object.assign(S,JSON.parse(r))}catch(e){}
if(typeof S.w!=='string')S.w='Зелена сторона 🟩\n\nЧервона сторона 🟥';
S.n=S.n||[];S.o=S.o||{};S.ad=S.ad||{};S.vest=S.vest||{};S.ls=S.ls||{};S.rot=S.rot||{z:0,w:0};
const save=()=>{try{localStorage.setItem(SKEY,JSON.stringify(S))}catch(e){};LW.push(S)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f=n=>(Math.round(n*100)/100).toLocaleString('uk-UA');
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const td=()=>iso(new Date());
const fd=s=>{const[,m,d]=s.split('-');return +d+'.'+m};
const MN=['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
const mlabel=m=>{const[y,mm]=m.split('-').map(Number);return MN[mm-1]+' '+y};
const cm=td().slice(0,7);
const shiftM=(m,d)=>{const[y,mm]=m.split('-').map(Number);const n=new Date(y,mm-1+d,1);return n.getFullYear()+'-'+pad(n.getMonth()+1)};
const DAY=864e5,dd=x=>new Date(x+'T00:00');
const wdAdd=(D,n)=>{const d=dd(D);d.setDate(d.getDate()+n);return iso(d)};
$('#hdt').value=td();
$('#wd').value=td();
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));
if(b.dataset.t==='h')rhome();
if(b.dataset.t==='t'){tpE='';tpB='';rtpl()}
window.scrollTo(0,0);
});

/* Сторони, зміни і ротація */
const SIDE={z:{n:'Зелена сторона',k:'Зелена',e:'🟩',s:'Z'},w:{n:'Червона сторона',k:'Червона',e:'🟥',s:'W'}};
const SHN={m:'Ранкова',d:'Полуднева',n:'Нічна',e:'До 12 год',p:'12 год до нічної',q:'12 год до полудневої',f:'Після полудневої до 12',wd:'Субота · ранок',wn:'Субота · ніч',ud:'Неділя · ранок',un:'Неділя · ніч'};
/* Вікенд: wd/wn — субота ранок/ніч, ud/un — неділя ранок/ніч */
const WKT=['wd','wn','ud','un'],isWkT=t=>WKT.includes(t),wkDay=t=>t==='wd'||t==='wn'?'s':t==='ud'||t==='un'?'u':'';
const wkSat=D=>{const d=dd(D),g=d.getDay();d.setDate(d.getDate()+(g===0?-1:6-g));return iso(d)},wkDate=(D,t)=>wkDay(t)==='u'?wdAdd(wkSat(D),1):wkDay(t)==='s'?wkSat(D):D;
const TM={z:{m:['05:30','13:30'],d:['13:30','21:30'],n:['21:30','05:30'],e:['13:30','17:30'],p:['17:30','21:30'],q:['09:30','13:30'],f:['21:30','01:30'],wd:['06:00','18:00'],wn:['18:00','06:00'],ud:['06:00','18:00'],un:['18:00','06:00']},w:{m:['06:00','14:00'],d:['14:00','22:00'],n:['22:00','06:00'],e:['14:00','18:00'],p:['18:00','22:00'],q:['10:00','14:00'],f:['22:00','02:00'],wd:['06:00','18:00'],wn:['18:00','06:00'],ud:['06:00','18:00'],un:['18:00','06:00']}};
/* 12-годинна зміна: e — ранкова лишається до 17:30/18:00, p — нічна виходить раніше з 17:30/18:00;
   q — полуднева виходить раніше з 9:30/10:00, f — полуднева лишається до 1:30/2:00 */
const LNK={m:['e'],e:['m'],p:['n'],n:['p'],d:['q','f'],q:['d'],f:['d']},lnk=(a,b)=>(LNK[a]||[]).includes(b);
/* Коло по тижнях: ранкова → нічна → полуднева → ранкова. Тиждень з пн 16.11.2026 = ранкова */
const ROT=['m','n','d'];
const RBASE='2026-11-16';
const monOf=D=>{const d=dd(D);d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)};
const wIdx=D=>Math.round((dd(monOf(D))-dd(RBASE))/(7*DAY));
const shOf=(D,s)=>ROT[(((wIdx(D)+(S.rot[s]||0))%3)+3)%3];
function setRot(s,t,D){S.rot[s]=ROT.indexOf(t)-(((wIdx(D))%3)+3)%3}
const sideOfH=t=>/зелен|🟩/i.test(t)?'z':/червон|🟥/i.test(t)?'w':'';
const tl=v=>{const[h,m]=v.split(':').map(Number);return m?h+':'+pad(m):''+h};
const rng=(s,t)=>SHN[t]+' '+tl(TM[s][t][0])+'–'+tl(TM[s][t][1]);

/* Розбір списків */
const NUM=/^\s*(\d+)\s*[.)]\s*(.+)$/;
const hrsOf=h=>{const m=h.match(/(\d{1,2})(?::(\d{2}))?\s*[-–—]\s*(\d{1,2})(?::(\d{2}))?/);if(!m)return 0;const a=+m[1]+(+m[2]||0)/60,b=+m[3]+(+m[4]||0)/60;if(a>24||b>24)return 0;let d=b-a;if(d<=0)d+=24;return d};
const RGX=/(\d{1,2})(?::(\d{2}))?\s*[-–—]\s*(\d{1,2})(?::(\d{2}))?/;
/* mt — час змін по сторонах, що зберігається окремо від тексту списку (щоб заголовок був чистий: «Зелена сторона 🟩») */
function parse(t,st,mt){
const out=[];let prev=false,h='',hr=0,hl='';
t.split('\n').forEach(raw=>{
const l=raw.trim();
if(!l){out.push({k:'g'});prev=false;return}
const m=l.match(NUM);
if(m){const x=m[2].trim();out.push({k:'i',n:m[1],x,key:h+'|'+x.toLowerCase(),hh:hr,sl:hl});prev=true;return}
if(prev&&!st&&l.split(/\s+/).length<=4&&!/[\d:]/.test(l)&&!/\p{Extended_Pictographic}/u.test(l)){out.push({k:'i',n:'',x:l,key:h+'|'+l.toLowerCase(),hh:hr,sl:hl});return}
h=l;prev=false;let t2=hrsOf(l),sl2='';
if(t2)sl2=l.match(RGX)[0].replace(/\s+/g,'');
else if(mt){const m0=mt[sideOfH(l)];if(m0){const dm=((ms(m0.e)-ms(m0.s))+1440)%1440;t2=(dm||1440)/60;sl2=hmf(ms(m0.s))+'-'+hmf(ms(m0.e))}}
if(t2){hr=t2;hl=sl2}
out.push({k:'h',x:l,hh:t2});
});
return out;
}
const pn=n=>parse(n.t,0,n.mt);
const DRE=/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g;
function pw(x){
const dates=[];
let s=x.replace(/\(\s*\d{1,2}(?::\d{2})?\s*[-–]\s*\d{1,2}(?::\d{2})?\s*\)/,' ').replace(DRE,(m,d,mo,y)=>{dates.push({d:+d,m:+mo,y:y?(+y<100?2000+ +y:+y):0,t:d+'.'+mo});return ' '});
const lider=/[-–—]\s*lider\b/i.test(s);
const mo=/[-–—]\s*ранков\S*/i.test(s);
const tg=s.match(/[-–—]\s*(?:приписан|приписк)\S*\s+(\S+)/i);
s=s.replace(/[-–—]\s*lider\b/i,' ').replace(/[-–—]\s*mag\b/i,' ').replace(/[-–—]\s*ранков\S*/i,' ').replace(/[-–—]\s*(?:приписан|приписк)\S*\s+\S+/i,' ').replace(/[,;]+/g,' ').replace(/\s+/g,' ').trim();
return{name:s,lider,mo,tag:tg?tg[1]:'',dates,key:s.toLowerCase()};
}
const cano=k=>(S.al||{})[k]||k;
const wfind=k=>parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).find(x=>x.key===k);
const widx=k=>parse(S.w,1).findIndex(r=>r.k==='i'&&pw(r.x).key===k);
function sidesOf(k){const out=[];let s='';parse(S.w,1).forEach(r=>{if(r.k==='h')s=sideOfH(r.x);else if(r.k==='i'&&s&&pw(r.x).key===k&&!out.includes(s))out.push(s)});return out}
const sideOfKey=k=>sidesOf(k)[0]||'';
/* Ранкова працівниця, записана в обох сторонах, лишається тільки в червоній */
if(!S.mg4){S.mg4=1;const ls=S.w.split('\n'),red=new Set();let a='';
ls.forEach(l=>{const m=l.match(NUM);if(!m){const x=sideOfH(l);if(x)a=x;return}if(a==='w'&&/ранков/i.test(l))red.add(pw(m[2]).key)});
let b='';S.w=ls.filter(l=>{const m=l.match(NUM);if(!m){const x=sideOfH(l);if(x)b=x;return true}return!(b==='z'&&/ранков/i.test(l)&&red.has(pw(m[2]).key))}).join('\n');save()}

/* Впущання */
let cur=null,ed=false,nsy=0;
const isoId=id=>iso(new Date(id));
const nd=n=>n.d||isoId(n.id);
const title=n=>{const l=n.t.split('\n').find(x=>x.trim());return l?l.trim():'Без назви'};
const lh=(n,r)=>{const v=(n.h||{})[r.key];return v!=null?v:r.hh};
const stats=n=>{const it=pn(n).filter(r=>r.k==='i'),A=n.a||{},X=n.x||{};let c=0,a=0,h=0,x=0;it.forEach(r=>{if(n.c[r.key]){c++;h+=lh(n,r)}else if(A[r.key])a++;else if(X[r.key])x++});return{c,a,h,x,t:it.length}};
/* Рядок зі зміни «До 12 год» — можна відмітити «не залишився» */
const isE=(n,r)=>{const m=n.mt&&n.mt[sideOfH(r.key.split('|')[0])];return !!m&&(m.t==='e'||m.t==='f')};
const note=()=>S.n.find(n=>n.id===cur);
const startOf=n=>{if(n.mt){const v=Object.values(n.mt).map(x=>ms(x.s)/60);if(v.length)return Math.min(...v)}const m=title(n).match(RGX);return m?+m[1]+(+m[2]||0)/60:99};
const secStart=(n,hx)=>{const m0=n.mt&&n.mt[sideOfH(hx)];if(m0)return ms(m0.s)/60;const m=hx.match(RGX);return m?+m[1]+(+m[2]||0)/60:99};
const ntitle=n=>{if(!n.mt)return title(n);const ks=['z','w'].filter(k=>n.mt[k]),ty=[...new Set(ks.map(k=>n.mt[k].t))];return ty.map(t=>SHN[t]).join('/')+' · '+ks.map(k=>SIDE[k].e+' '+hmf(ms(n.mt[k].s))+'-'+hmf(ms(n.mt[k].e))).join(' · ')};
const sib=D=>S.n.filter(n=>nd(n)===D).sort((a,b)=>startOf(a)-startOf(b)||a.id-b.id);
function noteSide(n){if(n.mt){const ks=Object.keys(n.mt);if(ks.length===1)return ks[0]}const m=title(n).match(/^\s*([zw])\b/i);if(m)return m[1].toLowerCase();for(const r of pn(n)){if(r.k==='i'){const ss=sidesOf(cano(pw(r.x).key));if(ss.length===1)return ss[0]}}return ''}
const plabel=n=>{if(n.mt){const ks=['z','w'].filter(k=>n.mt[k]);return ks.map(k=>SIDE[k].e).join('')+' '+[...new Set(ks.map(k=>n.mt[k].t))].map(t=>SHN[t]).join('/')}const m=title(n).match(RGX),r=m?m[0].replace(/\s+/g,''):title(n),s=noteSide(n);return (s?SIDE[s].s+' ':'')+r};
function rn(){
/* нотатку щойно видалили (інший акаунт / синхронізація) — повертаємось до списку */
if(cur!==null&&!note()){cur=null;ed=false}
$('#nl').hidden=cur!==null;$('#nv').hidden=cur===null;
if(cur===null){
const D=[...new Set(S.n.map(nd))].sort().reverse();
$('#notes').innerHTML=D.length?D.map(d=>{
const L=sib(d);let c=0,t=0,a=0;L.forEach(n=>{const s=stats(n);c+=s.c;t+=s.t;a+=s.a});
const dl=new Date(d+'T00:00').toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'long'});
return '<div class="card nc" data-g="'+d+'"><div><b>'+dl+'</b><small>'+L.map(n=>esc(plabel(n))).join(' · ')+'</small></div><small>'+(t?c+' / '+t:'')+(a?' · <span class="rd">★'+a+'</span>':'')+'</small></div>';
}).join(''):'<div class="empty">Нотаток поки немає. Створи першу й встав список людей.</div>';
return;
}
const n=note();if(!n){cur=null;return rn()}
$('#nt').textContent=ntitle(n);$('#nd').value=nd(n);
$('#sg').innerHTML=sib(nd(n)).map(x=>'<button data-p="'+x.id+'"'+(x.id===n.id?' class="on"':'')+'>'+esc(plabel(x))+'</button>').join('')+'<button data-p="+">+</button>';
$('#ed').textContent=ed?'Готово':'Редагувати';
$('#ta').hidden=!ed;$('#nb').hidden=ed;$('#pg').hidden=ed;$('#bt').hidden=ed;
if(ed)return;
const s=stats(n),A=n.a||{};
$('#pg').innerHTML=s.t?'Впущено '+s.c+' з '+s.t+(s.a?' · не вийшли <span class="rd">★'+s.a+'</span>':'')+(s.x?' · не залишились <span style="color:#ffd60a">🚶'+s.x+'</span>':'')+' · '+f(s.h)+' год':'';
const WM=wstats(nd(n).slice(0,7));
$('#nb').innerHTML=n.t.trim()?pn(n).map(r=>{
if(r.k==='g')return '<div style="height:8px"></div>';
if(r.k==='h')return '<div class="hd">'+esc(r.x)+(r.hh?'<span class="hb">'+f(r.hh)+' год</span>':'')+'</div>';
const d=n.c[r.key],a=A[r.key],xx=(n.x||{})[r.key],LV=(n.l||{})[r.key],ie=isE(n,r),wh=(WM[cano(pw(r.x).key)]||{h:0}).h;
return '<div class="ni'+(d?' dn':'')+(a?' ab':'')+(xx?' xn':'')+'" data-k="'+esc(r.key)+'"><span class="cb">'+(d?'✓':'')+'</span><span class="tx">'+(r.n?'<i>'+r.n+'.</i> ':'')+(bwk(cano(pw(r.x).key))?'<span class="wkn">'+esc(r.x)+'</span>'+wkB(cano(pw(r.x).key)):esc(r.x))+' <span style="color:var(--mu);font-size:13px">· '+f(wh)+' год</span></span>'+(ie?'<button class="nx'+(xx?' on':'')+'" aria-label="Не залишився на 12 год">'+(xx?'🚶 не залишився':'🚶 пішов?')+'</button>':'')+(d?'<button class="nx lvb'+(LV?' on':'')+'" aria-label="Пішов раніше">'+(LV?'🏠 '+esc(LV.t):'🏠')+'</button>':'')+'<button class="st'+(a?' on':'')+'">'+(a?'★':'☆')+'</button></div>';
}).join(''):'<div class="empty">Нотатка порожня. Натисни «Редагувати» і встав список.</div>';
}
$('#nn').onclick=()=>{const n={id:Date.now(),t:'',c:{},a:{},d:td()};S.n.push(n);save();cur=n.id;ed=true;$('#ta').value='';rn();$('#ta').focus()};
$('#notes').onclick=e=>{const o=e.target.closest('[data-g]');if(!o)return;nsy=window.scrollY;cur=sib(o.dataset.g)[0].id;ed=false;rn();window.scrollTo(0,0)};
$('#sg').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;
if(b.dataset.p==='+'){const n={id:Date.now(),t:'',c:{},a:{},d:nd(note())};S.n.push(n);save();cur=n.id;ed=true;$('#ta').value='';rn();$('#ta').focus();return}
cur=+b.dataset.p;ed=false;rn()};
const backNote=()=>{cur=null;ed=false;rn();rw();window.scrollTo(0,nsy)};
$('#bk').onclick=backNote;
$('#ed').onclick=()=>{if(!note()){cur=null;ed=false;rn();return}ed=!ed;if(ed)$('#ta').value=note().t;rn();if(ed)$('#ta').focus();else rw()};
$('#ta').oninput=e=>{(note()||{}).t=e.target.value;save()};
$('#nd').onchange=e=>{if(e.target.value){(note()||{}).d=e.target.value;save();rn()}};
$('#nb').onclick=e=>{
const o=e.target.closest('.ni');if(!o)return;
const n=note(),k=o.dataset.k;
if(e.target.closest('.lvb')){lvOpen(n,k);return}
n.a=n.a||{};n.x=n.x||{};
if(e.target.closest('.nx')){if(n.x[k])delete n.x[k];else{n.x[k]=1;delete n.c[k];delete n.a[k]}}
else if(e.target.closest('.st')){if(n.a[k])delete n.a[k];else{n.a[k]=1;delete n.c[k];delete n.x[k]}}
else{if(n.c[k])delete n.c[k];else{n.c[k]=1;delete n.a[k];delete n.x[k]}}
if(!Object.keys(n.x).length)delete n.x;
if(!n.c[k]&&n.l&&n.l[k]){delete n.l[k];if(n.h)delete n.h[k]}if(n.l&&!Object.keys(n.l).length)delete n.l;
save();rn();
};
function lvOpen(n,k){const r=pn(n).find(x=>x.k==='i'&&x.key===k);if(!r)return;const L=(n.l||{})[k]||{};
LW.leave({name:pw(r.x).name,plan:r.sl,hh:r.hh,t:L.t,w:L.w,save:(t,w,h)=>{n.l=n.l||{};n.l[k]=w?{t,w}:{t};if(h!=null){n.h=n.h||{};n.h[k]=h}save();rn()},clear:()=>{if(n.l){delete n.l[k];if(!Object.keys(n.l).length)delete n.l}if(n.h)delete n.h[k];save();rn()}})
};
function ntext(n){
const A=n.a||{};let q=0;
return pn(n).map(r=>{
if(r.k==='g')return '';
if(r.k==='h'){q=0;return r.x}
if(A[r.key])return null;
const w=pw(r.x);
if(r.n)q++;
return (r.n?q+'. ':'')+w.name+(w.lider?' -Lider':'');
}).filter(x=>x!==null).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
async function cpy(t){
try{await navigator.clipboard.writeText(t);return true}catch(e){}
try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}
}
async function cpBtn(b,t,l){const ok=await cpy(t);b.textContent=ok?'Скопійовано ✓':'Не вдалося скопіювати';setTimeout(()=>{b.textContent=l},1800)}
$('#cp').onclick=e=>cpBtn(e.target,ntext(note()),'Скопіювати');
$('#cd').onclick=e=>cpBtn(e.target,sib(nd(note())).map(ntext).join('\n\n'),'Весь день');
$('#rm').onclick=()=>{const n=note();n.a=n.a||{};pn(n).forEach(r=>{if(r.k==='i'&&!n.c[r.key]&&!(n.x||{})[r.key])n.a[r.key]=1});save();rn()};
$('#rs').onclick=()=>{const n=note();n.c={};n.a={};save();rn()};
$('#dl').onclick=e=>{
const b=e.target;
if(!b.dataset.s){b.dataset.s=1;b.textContent='Точно видалити?';setTimeout(()=>{delete b.dataset.s;b.textContent='Видалити'},3000);return}
const D=nd(note());S.n=S.n.filter(n=>n.id!==cur);save();delete b.dataset.s;b.textContent='Видалити';const L=sib(D);cur=L.length?L[0].id:null;ed=false;rn();rw();
};

/* Працівники */
let wmo=cm,wed=false;
function wstats(m){
const M={};
S.n.filter(n=>nd(n).slice(0,7)===m).forEach(n=>{
const A=n.a||{};
pn(n).forEach(r=>{
if(r.k!=='i')return;
const k=cano(pw(r.x).key),o=M[k]||(M[k]={h:0,s:0,a:0,d:{},x:{},n:pw(r.x).name}),dy=+nd(n).slice(8);
if(n.c[r.key]){const hv=lh(n,r);if(!(dy in o.d))o.s++;o.h+=hv;o.d[dy]=(o.d[dy]||0)+hv}else if(A[r.key]){o.a++;o.x[dy]=1}
});
});
/* години на магазині (група «Запас») теж рахуються продукції */
Object.keys(ZAP).forEach(D=>{if(D.slice(0,7)!==m)return;const dy=+D.slice(8);ZAP[D].forEach(x=>{if(!(x.h>0))return;const k=cano(x.k),o=M[k]||(M[k]={h:0,s:0,a:0,d:{},x:{},n:x.n});if(!(dy in o.d))o.s++;o.h+=x.h;o.d[dy]=(o.d[dy]||0)+x.h;(o.mg=o.mg||{})[dy]=x.g})});
return M;
}
const gic=t=>sideOfH(t)?SIDE[sideOfH(t)].e:'💼';
function rw(){
$('#wm').textContent=mlabel(wmo);
$('#wdet').hidden=wk===null;$('#wmain').hidden=wk!==null;
if(wk!==null){wdetail(wk);return}
$('#gen').hidden=wed;$('#wt').hidden=!wed;$('#wl').hidden=wed;$('#wh').hidden=wed;$('#wq').hidden=wed;$('#aw').hidden=wed;
$('#we').textContent=wed?'Готово':'Редагувати';
if(wed)return;
const sdv=$('#wd').value||td(),sd=sdv.split('-').map(Number),M=wstats(wmo),DV=dvAll(wmo),q=$('#wq').value.trim().toLowerCase(),off=[],end=[],G=[],T={z:{t:0,o:0},w:{t:0,o:0},'':{t:0,o:0}};let g=null;
parse(S.w,1).forEach(r=>{
if(r.k==='h'){g={t:r.x,i:[]};G.push(g)}
else if(r.k==='i'){if(!g){g={t:'',i:[]};G.push(g)}g.i.push(r)}
});
$('#wl').innerHTML=G.map(g=>{
const sk=sideOfH(g.t);
const vis=g.i.filter(r=>{const x=pw(r.x),l=S.ls[x.key];return !(l&&sdv>l)});
const rows=vis.map(r=>({r,w:pw(r.x)})).sort((a,b)=>((M[b.w.key]||{h:0}).h)-((M[a.w.key]||{h:0}).h)).map((o,ix)=>{const r=o.r;
const w=pw(r.x);T[sk].t++;
const lsd=S.ls[w.key];if(lsd){const n=Math.round((dd(lsd)-dd(sdv))/DAY);if(n>=0&&n<=2)end.push({n:w.name,l:n})}
const O=S.o[w.key]||[],isOff=sd.length===3&&(w.dates.some(d=>d.d===sd[2]&&d.m===sd[1]&&(!d.y||d.y===sd[0]))||O.includes(sdv));
if(isOff)off.push(w.name);
if(isOff||(w.mo&&sk&&shOf(sdv,sk)!=='m'))T[sk].o++;
if(q&&!w.name.toLowerCase().includes(q))return '';
const st=M[w.key]||{h:0,s:0,a:0};
const vv=S.vest[w.key],ini=vv||w.name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
return '<div class="ni wr'+(isOff?' of':'')+'" data-w="'+esc(w.key)+'"><span class="av'+(vv?' v':'')+(ini.length>3?' s':'')+'">'+esc(ini)+'</span><span class="tx"><i>'+(ix+1)+'.</i> '+(bwk(w.key)?'<span class="wkn">'+esc(w.name)+'</span>':esc(w.name))+bBadges(w.key)+(ohOf(w.key,sdv)?' <em class="lb" style="color:#ffd60a;border-color:#ffd60a">−'+ohOf(w.key,sdv)+' год</em>':'')+(w.lider?' <em class="lb">Lider</em>':'')+(w.tag?' <em class="lb">'+esc(w.tag)+'</em>':'')+(w.mo?' <em class="lb" style="color:var(--yl);border-color:var(--yl)">ранкові</em>':'')+(S.ls[w.key]?' <em class="lb" style="color:var(--rd);border-color:var(--rd)">до '+fd(S.ls[w.key])+'</em>':'')+w.dates.map(d=>' <u class="rd">'+d.t+'</u>').join('')+runs(O).map(t=>' <u class="rd">'+t+'</u>').join('')+'<small>'+f(st.h)+' год · '+st.s+' змін'+(st.a?' · <span class="rd">★'+st.a+'</span>':'')+(DV[w.key]?' · <span class="vd">відоволов. '+DV[w.key].length+'</span>':'')+'</small></span><span class="chv">›</span></div>';
}).join('');
const hdr='<div class="gh"><span class="gi">'+gic(g.t)+'</span><b>'+esc(g.t||'Без групи')+(sk?'<small>'+esc(rng(sk,shOf(sdv,sk)))+'</small>':'')+'</b><em class="gb">'+vis.length+' людей</em></div>';
return rows?'<div class="card gc">'+hdr+rows+'</div>':(q?'':'<div class="card gc">'+hdr+'<div class="empty" style="padding:6px 16px 12px">Поки немає працівників. Додай їх кнопкою «+ Додати працівника».</div></div>');
}).join('');
$('#wo').innerHTML=['z','w'].map(s=>SIDE[s].e+' <b>'+SIDE[s].s+'</b> · '+esc(rng(s,shOf(sdv,s)))+' · доступно '+(T[s].t-T[s].o)+' з '+T[s].t).join('<br>')+(off.length?'<span style="display:block;margin-top:6px">Вихідні в цей день: <b class="rd">'+off.map(esc).join(', ')+'</b></span>':'')+(end.length?'<span style="display:block;margin-top:6px">Остання зміна: '+end.map(x=>'<b class="rd">'+esc(x.n)+'</b> ('+(x.l===0?'в цей день':x.l===1?'завтра':'через 2 дні')+')').join(', ')+'</span>':'');
}
let wk=null,cmo=cm,sel={a:null,b:null},wsy=0,md=null,wso=false;
function renum(){let c=0;S.w=S.w.split('\n').map(l=>{const m=l.match(NUM);return m?(++c)+'. '+m[2]:l}).join('\n')}
function addW(name,gi,lider,mo,tag){
const nw=pw(name);if(!nw.name)return;
tag=(tag||nw.tag||'').trim().split(/\s+/)[0];
const txt=nw.name+((lider||nw.lider)?' - Lider':'')+((mo||nw.mo)?' - ранкові':'')+(tag?' - приписка '+tag:'');
const L=S.w.split('\n'),P=parse(S.w,1);
let ins=L.length;
if(gi>=0){let c=-1,hs=-1;P.forEach((r,i)=>{if(r.k==='h'&&++c===gi)hs=i});
if(hs>=0){let j=hs+1,last=hs;while(j<P.length&&P[j].k!=='h'){if(P[j].k==='i')last=j;j++}ins=last+1}}
L.splice(ins,0,'0. '+txt);S.ad[nw.key]=td();
S.w=L.join('\n');renum();
}
/* Приписка: сторона (група списку) і машина (« - приписка BGR2» у рядку). Лідер і координатор */
const MCD=['BGR2','BGR3','BGR6','BGR8','BG12','BG13','IG07','IG19','PAL1'];
const mcList=()=>{const s=new Set(MCD);parse(S.w||'',1).forEach(r=>{if(r.k==='i'){const t=pw(r.x).tag;if(t)s.add(t)}});return[...s].sort()};
function asgW(key,side,tag){
tag=(tag||'').trim().replace(/\s+/g,'');
let L=S.w.split('\n');const P=parse(S.w,1);let i=-1,cs='',cur='';
P.forEach((r,j)=>{if(r.k==='h')cur=sideOfH(r.x);else if(r.k==='i'&&i<0&&pw(r.x).key===key){i=j;cs=cur}});
if(i<0)return;
const w=pw(P[i].x),ds=(P[i].x.match(/\b\d{1,2}\.\d{1,2}(?:\.\d{2,4})?\b/g)||[]).join(' ');
const line='0. '+w.name+(w.lider?' - Lider':'')+(w.mo?' - ранкові':'')+(tag?' - приписка '+tag:'')+(ds?' '+ds:'');
if(!side||side===cs)L[i]=line;
else{L.splice(i,1);const isH=l=>l.trim()&&!NUM.test(l.trim());let hs=L.findIndex(l=>isH(l)&&sideOfH(l)===side);
if(hs<0){while(L.length&&!L[L.length-1].trim())L.pop();L.push('',SIDE[side].n+' '+SIDE[side].e,line)}
else{let j=hs+1,last=hs;while(j<L.length&&!isH(L[j])){if(NUM.test(L[j].trim()))last=j;j++}L.splice(last+1,0,line)}}
S.w=L.join('\n');renum();
}
function renW(key,nn){
const nw=pw(nn.trim());if(!nw.name)return key;
const L=S.w.split('\n'),P=parse(S.w,1);
if(widx(key)<0)return key;
P.forEach((r,i)=>{if(r.k!=='i'||pw(r.x).key!==key)return;
const w=pw(r.x),ds=(r.x.match(/\b\d{1,2}\.\d{1,2}(?:\.\d{2,4})?\b/g)||[]).join(' ');
L[i]=(r.n?r.n+'. ':'')+nw.name+(w.lider?' - Lider':'')+(w.mo?' - ранкові':'')+(w.tag?' - приписка '+w.tag:'')+(ds?' '+ds:'')});
S.w=L.join('\n');
const nk=nw.key;
if(nk!==key){
S.al=S.al||{};delete S.al[nk];Object.keys(S.al).forEach(a=>{if(S.al[a]===key)S.al[a]=nk});S.al[key]=nk;
if(S.vest[key]){S.vest[nk]=S.vest[key];delete S.vest[key]}
if(S.o[key]){S.o[nk]=(S.o[nk]||[]).concat(S.o[key]);delete S.o[key]}
if(S.ls[key]){S.ls[nk]=S.ls[key];delete S.ls[key]}
if(S.ad[key]){S.ad[nk]=S.ad[key];delete S.ad[key]}
if(S.bhp&&S.bhp[key]){S.bhp[nk]=S.bhp[key];delete S.bhp[key]}
Object.values(S.bhp||{}).forEach(b=>{if(b&&b.pa===key)b.pa=nk});
if(S.ky&&S.ky[key]){S.ky[nk]=S.ky[key];delete S.ky[key]}
if(S.eje&&S.eje[key]!==undefined){S.eje[nk]=S.eje[key];delete S.eje[key]}
}
return nk;
}
const PID=LW.key.replace(/^lprodukcja_/,''),BHPE=[['pc','🔖 Печатка',''],['ky','🗄 Шафка / ключ','']],WKL={'pr-a':'WB','pr-c':'WA'}[PID]||'',BHPHINT='видай печатку (і за потреби ключ від шафки).';
/* BHP людини: спільні з координатором дані (печатка, шафка, камізелька…); NEW — 3 дні після додавання координатором */
const bget=(k,f)=>f==='vest'?(S.vest||{})[k]:f==='ky'?(S.ky||{})[k]:f==='eje'?(S.eje||{})[k]:((S.bhp||{})[k]||{})[f];
function bset(k,f,v){if(f==='vest'||f==='ky'){S[f]=S[f]||{};if(v)S[f][k]=v;else delete S[f][k];return}
if(f==='eje'){S.eje=S.eje||{};if(v==='')delete S.eje[k];else S.eje[k]=+v;return}
S.bhp=S.bhp||{};const o={...(S.bhp[k]||{})};if(v)o[f]=v;else delete o[f];if(Object.keys(o).length)S.bhp[k]=o;else delete S.bhp[k]}
const isNew=k=>{const n=((S.bhp||{})[k]||{}).nw;return !!n&&(Date.now()-new Date(n+'T00:00').getTime())/864e5<3};
/* Вікендові: позначка в BHP або група в списку з заголовком «Вікенд …» / WA / WB */
let wkS=null,wkC={};
const wkHd=h=>/вікенд|weekend/i.test(h)||/(^|[^\p{L}])W[AB]([^\p{L}]|$)/u.test(h)?((h.match(/W[AB]/)||[])[0]||WKL):'';
const wkGrp=()=>{if(wkS===S.w)return wkC;wkS=S.w;wkC={};let lab='';parse(S.w||'',1).forEach(r=>{if(r.k==='h')lab=wkHd(r.x);else if(r.k==='i'&&lab)wkC[pw(r.x).key]=lab});return wkC};
const bwk=k=>{const b=(S.bhp||{})[k]||{};return b.wk||(/^W[AB]$/.test(b.zm||'')?b.zm:'')||wkGrp()[k]||''};
/* Спільний вікенд WA/WB: група «Вікенд WB»/«Вікенд WA» однакова в змінах A, B і C (сервер синхронізує).
   Додати на вікенд — перенести людину в цю групу; прибрати — назад у свою зміну (червона сторона). */
const WKO=WKL?[WKL]:['WB','WA'];
function wkSet(key,lab){const w=wfind(key);if(!w)return;const b=(S.bhp||{})[key]||{};if(/^W[AB]$/.test(b.zm||''))bset(key,'zm','');
if(!lab){if(wkGrp()[key])asgW(key,'w',w.tag);bset(key,'wk','');return}
const L=S.w.split('\n'),P=parse(S.w,1),i=P.findIndex(r=>r.k==='i'&&pw(r.x).key===key);if(i<0)return;
const line=L[i].trim(),hd='Вікенд '+lab,isH=l=>l.trim()&&!NUM.test(l.trim());L.splice(i,1);
const hs=L.findIndex(l=>isH(l)&&l.trim()===hd);
if(hs<0){while(L.length&&!L[L.length-1].trim())L.pop();L.push('',hd,line)}
else{let j=hs+1,last=hs;while(j<L.length&&!isH(L[j])){if(NUM.test(L[j].trim()))last=j;j++}L.splice(last+1,0,line)}
S.w=L.join('\n');renum();bset(key,'wk',lab)}
/* Пари: bhp.pa — з ким людина виходить на роботу (зв'язок в обидва боки) */
const paOf=k=>((S.bhp||{})[k]||{}).pa||'';
function setPair(k,q){const o=paOf(k);if(o&&paOf(o)===k)bset(o,'pa','');
if(q&&q!==k){const o2=paOf(q);if(o2&&paOf(o2)===q)bset(o2,'pa','');bset(q,'pa',k);bset(k,'pa',q)}else bset(k,'pa','')}
/* Доступність на вікенд (BHP wv = заблоковані: wd,wn,ud,un), напр. «нічна лише в суботу» = un */
const WVL={wd:'Сб ранок',wn:'Сб ніч',ud:'Нд ранок',un:'Нд ніч'},wvOf=k=>String(((S.bhp||{})[k]||{}).wv||'').split(',').filter(t=>WVL[t]);
function wkB(k){return bwk(k)?' <b class="wkb">'+bwk(k)+'</b>':''}
const bBadges=k=>(paOf(k)?' <em class="lb" title="Пара">👥</em>':'')+(isNew(k)?' <em class="lb" style="color:#fff;background:#34c759;border-color:#34c759">NEW</em>':'')+wkB(k);
const bhpCard=key=>{const R=BHPE.map(([f,l])=>[l,f==='eje'?(bget(key,f)===1?'TAK':bget(key,f)===0?'NIE':''):bget(key,f)]);R.push(['📅 Вікенд',(bwk(key)||'')+(bwk(key)&&wvOf(key).length?' · не: '+wvOf(key).map(t=>WVL[t]).join(', '):'')]);
return '<div class="card"><h2>BHP'+(isNew(key)?' <em class="lb" style="color:#fff;background:#34c759;border-color:#34c759">NEW</em>':'')+'</h2>'+R.map(r=>'<div class="it"><div>'+r[0]+'</div><div class="r">'+esc(r[1]||'—')+'</div></div>').join('')+''+(bwk(key)?'<button class="btn sec full" data-wkt="" style="margin-top:10px;color:#4da3ff;border-color:#0a84ff">🔵 На вікендовій зміні '+bwk(key)+' · прибрати</button>':'<div class="row" style="margin-top:10px">'+WKO.map(l=>'<button class="btn sec" data-wkt="'+l+'" style="flex:1">➕ На вікенд '+l+'</button>').join('')+'</div>')+'<button class="btn sec full" data-bhe style="margin-top:10px">✎ Заповнити</button>'+(isNew(key)?'<div class="pr">Новий працівник від координатора: '+esc(BHPHINT)+'</div>':'')+'</div>'};
function bhpModal(k){const w=wfind(k);return '<div class="sh"><h3>BHP'+(w?' · '+esc(w.name):'')+'</h3>'+BHPE.map(([f,l,ph])=>'<label>'+l+'</label>'+(f==='eje'?'<select data-bf="eje" style="margin-bottom:10px"><option value="">—</option><option value="1"'+(bget(k,f)===1?' selected':'')+'>TAK</option><option value="0"'+(bget(k,f)===0?' selected':'')+'>NIE</option></select>':'<input type="text" data-bf="'+f+'" value="'+esc(bget(k,f)||'')+'" placeholder="'+esc(ph||'')+'" style="margin-bottom:10px">')).join('')
+(WKL?'<label class="chk"><input type="checkbox" data-bwk'+(bwk(k)?' checked':'')+'> Вікендова зміна '+WKL+'</label>':'')+(bwk(k)?'<label style="margin-top:8px">Може на вікенд</label>'+Object.keys(WVL).map(t=>'<label class="chk"><input type="checkbox" data-bwv="'+t+'"'+(wvOf(k).includes(t)?'':' checked')+'> '+WVL[t]+'</label>').join(''):'')+'<div class="row" style="margin-top:6px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="bhs" style="flex:1">Зберегти</button></div></div>'}
function bhpSave(k){document.querySelectorAll('#mdl [data-bf]').forEach(el=>bset(k,el.dataset.bf,el.value.trim()));
const wv=[...document.querySelectorAll('#mdl [data-bwv]')];if(wv.length)bset(k,'wv',wv.filter(el=>!el.checked).map(el=>el.dataset.bwv).join(','));
const c=document.querySelector('#mdl [data-bwk]');if(c&&WKL&&c.checked!==!!bwk(k))wkSet(k,c.checked?WKL:'')}
function delW(key){
let i=widx(key);
while(i>=0){const L=S.w.split('\n');L.splice(i,1);S.w=L.join('\n');i=widx(key)}
renum();
{const q=paOf(key);if(q&&paOf(q)===key)bset(q,'pa','')}delete S.vest[key];delete S.o[key];delete S.ad[key];if(S.bhp)delete S.bhp[key];if(S.ky)delete S.ky[key];if(S.eje)delete S.eje[key];if(S.ls)delete S.ls[key];
}
function rmd(fc){
const b=$('#mdl');b.hidden=!md;if(!md)return;
if(md.t==='bhp'){b.innerHTML=bhpModal(md.k);return}
if(md.t==='vest'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>Номер камізельки'+(w?' · '+esc(w.name):'')+'</h3><input type="text" id="mi" placeholder="Напр. 13 або Lider" value="'+esc(S.vest[md.k]||'')+'"><div class="row" style="margin-top:12px"><button class="btn sec" data-m="clr" style="flex:1">Очистити</button><button class="btn" data-m="ok" style="flex:1">Зберегти</button></div></div>';
}else if(md.t==='rot'){const mon=monOf(md.d);
b.innerHTML='<div class="sh"><div class="mon"><b style="text-align:left">Поточна зміна · '+fd(mon)+'–'+fd(wdAdd(mon,6))+'</b><button data-m="x">×</button></div>'+['z','w'].map(s=>{const c=shOf(md.d,s);return '<label>'+SIDE[s].e+' '+SIDE[s].n+'</label><div class="sg">'+ROT.map(t=>'<button data-m="rot" data-rs="'+s+'" data-rv="'+t+'"'+(t===c?' class="on"':'')+'>'+SHN[t]+'</button>').join('')+'</div>'}).join('')+'<div class="pr">Далі зміна рухається по колу раз на тиждень: ранкова → нічна → полуднева → ранкова.</div></div>';
}else if(md.t==='dvd'){const w=wfind(md.k),X=(dvAll(wmo)[md.k]||[]).find(x=>x.d===md.d);
b.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">Відоволовування'+(w?' · '+esc(w.name):'')+'</b><button data-m="x">×</button></div>'+(X?'<div class="pr">'+esc(dd(md.d).toLocaleDateString('uk-UA',{weekday:'long',day:'numeric',month:'long'}))+(X.h?' · '+f(X.h)+' год відоволований':'')+'</div>'+X.a.map(x=>{const miss=!x.s.has(md.k);
return '<div class="card"><h2>'+esc(x.t)+(x.h?'<span class="hb">'+f(x.h)+' год</span>':'')+'</h2><div class="'+(miss?'rd':'off')+'" style="margin-bottom:6px">'+(miss?'Немає в списку — відоволований':'У списку')+'</div>'+x.it.map(r=>'<div class="it" style="padding:7px 0"><div'+(cano(pw(r.x).key)===md.k?' class="off"':'')+'>'+(r.n?r.n+'. ':'')+esc(r.x)+'</div></div>').join('')+'</div>'}).join(''):'<div class="empty">Даних немає</div>')+'</div>';
}else if(md.t==='wsel'){const w=wfind(md.k),sel=S.wpo||CPK.map(x=>x[0]);
b.innerHTML='<div class="sh"><h3>Картка працівника'+(w?' · '+esc(w.name):'')+'</h3><div class="pr">'+mlabel(wmo)+' · що показати</div>'+CPK.map(x=>'<label class="chk"><input type="checkbox" data-ck="'+x[0]+'"'+(sel.includes(x[0])?' checked':'')+'> '+x[1]+'</label>').join('')+'<div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="wpg" style="flex:1">Відкрити</button></div></div>';
}else if(md.t==='wpg'){b.innerHTML='<div class="sh big">'+wpage(md.k,md.o)+'</div>';
}else if(md.t==='cpi'){const w=wfind(md.k),sel=S.cpo||CPK.map(x=>x[0]);
b.innerHTML='<div class="sh"><h3>Що скопіювати'+(w?' · '+esc(w.name):'')+'</h3><div class="pr">'+mlabel(wmo)+'</div>'+CPK.map(x=>'<label class="chk"><input type="checkbox" data-ck="'+x[0]+'"'+(sel.includes(x[0])?' checked':'')+'> '+x[1]+'</label>').join('')+'<div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="cpy" style="flex:1">Скопіювати</button></div></div>';
}else if(md.t==='pa'){const w=wfind(md.k),cur=paOf(md.k),P=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).filter(x=>x.key!==md.k);
b.innerHTML='<div class="sh"><h3>👥 Пара'+(w?' · '+esc(w.name):'')+'</h3><div class="pr">З ким людина виходить на роботу. У генераторі змін, коли вибираєш одного, другий додається сам (якщо не на вихідному).</div><div class="chips">'+P.map(x=>'<button class="gp'+(x.key===cur?' on':'')+'" data-m="pa" data-k="'+esc(x.key)+'">'+esc(x.name)+(paOf(x.key)&&paOf(x.key)!==md.k?' · 👥':'')+'</button>').join('')+'</div><div class="row" style="margin-top:12px">'+(cur?'<button class="btn sec" data-m="pa" data-k="" style="flex:1">Без пари</button>':'')+'<button class="btn sec" data-m="x" style="flex:1">Закрити</button></div></div>';
}else if(md.t==='asg'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>📍 Приписка'+(w?' · '+esc(w.name):'')+'</h3><label>Сторона</label><div class="row">'+['z','w'].map(s=>'<button class="gp'+(md.s===s?' on':'')+'" data-m="as" data-s="'+s+'" style="flex:1">'+SIDE[s].e+' '+SIDE[s].k+'</button>').join('')+'</div><label style="margin-top:12px">Машина / приписка</label><input type="text" id="mi" value="'+esc(md.tg||'')+'" placeholder="напр. BGR2"><div class="chips" style="margin-top:8px">'+mcList().map(c=>'<button class="gp" data-m="ac" data-c="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div><div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="asv" style="flex:1">Зберегти</button></div></div>';
}else if(md.t==='name'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>Редагувати ім’я</h3><input type="text" id="mi" value="'+esc(w?w.name:'')+'" placeholder="Ім’я та прізвище"><div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="nm" style="flex:1">Зберегти</button></div></div>';
}else if(md.t==='last'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>Остання зміна'+(w?' · '+esc(w.name):'')+'</h3><label>Дата останньої зміни</label><input type="date" id="lsd" value="'+(S.ls[md.k]||'')+'"><div class="empty" style="margin-top:8px">Наступного дня після цієї дати працівника буде видалено зі списку. За 2 дні покажу нагадування при відкритті застосунку.</div><div class="row" style="margin-top:12px"><button class="btn sec" data-m="lc" style="flex:1">Прибрати</button><button class="btn" data-m="ls" style="flex:1">Зберегти</button></div></div>';
}else{
const H=parse(S.w,1).filter(r=>r.k==='h');
b.innerHTML='<div class="sh"><h3>Новий працівник</h3><label>Ім’я та прізвище</label><input type="text" id="mi" placeholder="Напр. Ivanov Petro"><label style="margin-top:10px">Група</label><select id="mg">'+(H.length?H.map((r,i)=>'<option value="'+i+'">'+esc(r.x)+'</option>').join(''):'<option value="-1">Без групи</option>')+'</select><label class="chk" style="margin-top:10px"><input type="checkbox" id="mlz"> Lider</label><label class="chk"><input type="checkbox" id="mlm"> Тільки ранкові зміни</label><label>Приписка (необов’язково)</label><input type="text" id="mtg" placeholder="Напр. іліг, еко, бгр" style="margin-bottom:12px"><div class="row"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="add" style="flex:1">Додати</button></div></div>';
}
if(fc)setTimeout(()=>{const i=$('#mi');if(i)i.focus()},60);
}
$('#mdl').onclick=e=>{
const m=e.target.closest('[data-m]');
if(!m){if(e.target.closest('.sh')&&md.t!=='wpg')return;md=null;rmd();return}
const y=window.scrollY,v=$('#mi')?$('#mi').value.trim():'';
if(m.dataset.m==='rot'){setRot(m.dataset.rs,m.dataset.rv,md.d);save();rmd();rhome();rw();return}
if(m.dataset.m==='wpg'){const ks=[...document.querySelectorAll('#mdl [data-ck]:checked')].map(c=>c.dataset.ck);if(!ks.length)return;S.wpo=ks;save();md={t:'wpg',k:md.k,o:ks};rmd();return}
if(m.dataset.m==='cpy'){const ks=[...document.querySelectorAll('#mdl [data-ck]:checked')].map(c=>c.dataset.ck);if(!ks.length)return;S.cpo=ks;save();cpBtn(m,wtxt(md.k,ks),'Скопіювати').then(()=>setTimeout(()=>{md=null;rmd()},700));return}
if(m.dataset.m==='x'&&md.t==='bhp'){md=null;rmd();return}
if(m.dataset.m==='as'){md.tg=$('#mi').value;md.s=m.dataset.s;rmd();return}
if(m.dataset.m==='ac'){$('#mi').value=m.dataset.c;return}
if(m.dataset.m==='asv'){asgW(md.k,md.s,v)}else if(m.dataset.m==='pa'){setPair(md.k,m.dataset.k)}else
if(m.dataset.m==='bhs')bhpSave(md.k);else if(m.dataset.m==='ok'){if(v)S.vest[md.k]=v;else delete S.vest[md.k]}
else if(m.dataset.m==='clr')delete S.vest[md.k];
else if(m.dataset.m==='nm'){if(v)wk=renW(md.k,v)}
else if(m.dataset.m==='ls'){const dv=$('#lsd').value;if(dv){S.ls[md.k]=dv;const w=wfind(md.k);if(w)LW.ret.add({key:md.k,name:w.name,why:'fired',d:dv,v:(S.vest||{})[md.k]||'',k:(S.ky||{})[md.k]||'',s:((S.bhp||{})[md.k]||{}).pc||''})}}
else if(m.dataset.m==='lc')delete S.ls[md.k];
else if(m.dataset.m==='add'){if(!v)return;addW(v,+$('#mg').value,$('#mlz').checked,$('#mlm').checked,$('#mtg').value)}
md=null;save();rmd();rw();rhome();window.scrollTo(0,y);
};
$('#aw').onclick=()=>{md={t:'add'};rmd(true)};
function rangeDays(){const out=[];if(!sel.a)return out;const d=dd(sel.a),e=dd(sel.b||sel.a);for(;d<=e;d.setDate(d.getDate()+1))out.push(iso(d));return out}
function runs(O){
const A=[...O].filter(x=>x>=td()).sort(),out=[];let i=0;
while(i<A.length){let j=i;while(j+1<A.length&&Math.round((dd(A[j+1])-dd(A[j]))/DAY)===1)j++;out.push(i===j?fd(A[i]):fd(A[i])+'–'+fd(A[j]));i=j+1}
return out;
}
function calendar(key){
const[y,m]=cmo.split('-').map(Number),O=new Set(S.o[key]||[]),n=new Date(y,m,0).getDate(),lead=(new Date(y,m-1,1).getDay()+6)%7;
const w=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).find(x=>x.key===key);
const T=new Set((w?w.dates:[]).filter(d=>d.m===m&&(!d.y||d.y===y)).map(d=>d.d)),R=new Set(rangeDays());
let h=['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].map(x=>'<span>'+x+'</span>').join('')+'<i></i>'.repeat(lead);
for(let i=1;i<=n;i++){const c=y+'-'+pad(m)+'-'+pad(i);h+='<b data-c="'+c+'" class="'+(R.has(c)?'s':(O.has(c)||T.has(i))?'o':'')+(c===td()?' t':'')+'">'+i+'</b>'}
return '<div class="cal"><div class="ch2"><button data-cm="-1">‹</button><b>'+mlabel(cmo)+'</b><button data-cm="1">›</button></div><div class="cg">'+h+'</div>'+(sel.a?'<div class="cb2"><button class="btn" style="flex:1" data-ac="1">Вихідні · '+R.size+' дн.</button><button class="btn sec" style="flex:1" data-ac="0">Зняти</button></div>':'<div class="empty">Тапни перший і останній день вихідних</div>')+'</div>';
}
function wdata(key,m){
const R={sh:[],ab:[],days:new Set(),h:0};
S.n.filter(n=>nd(n).slice(0,7)===m).sort((a,b)=>nd(a).localeCompare(nd(b))||startOf(a)-startOf(b)).forEach(n=>{
const A=n.a||{};
pn(n).forEach(r=>{
if(r.k!=='i')return;const w=pw(r.x);if(cano(w.key)!==key)return;
if(n.c[r.key]){R.sh.push({d:nd(n),sl:r.sl,h:r.hh});R.days.add(nd(n));R.h+=r.hh}
else if(A[r.key])R.ab.push({d:nd(n),sl:r.sl});
});
});
return R;
}
/* Відоволовування: людина була доступна (не вихідний), а її не викликали у список своєї сторони в день, коли список уже був */
function dvAll(m){
const R={},C={},K=new Set(),W=[],SD={};let sk='';
parse(S.w,1).forEach(r=>{
if(r.k==='h')sk=sideOfH(r.x);
else if(r.k==='i'){const w=pw(r.x);K.add(w.key);if(sk){(SD[w.key]=SD[w.key]||new Set()).add(sk);if(!W.some(z=>z.key===w.key&&z.side===sk))W.push(Object.assign({side:sk},w))}}
});
S.n.forEach(n=>{
const D=nd(n);if(D.slice(0,7)!==m)return;
let c=null;const secs=[];
pn(n).forEach(r=>{
if(r.k==='h'){c={hx:r.x,it:[],s:new Set()};secs.push(c)}
else if(r.k==='i'){if(!c){c={hx:'',it:[],s:new Set()};secs.push(c)}c.it.push(r);c.s.add(cano(pw(r.x).key))}
});
secs.filter(z=>z.it.length).forEach(z=>{
const sd=sideOfH(z.hx)||noteSide(n),mm=n.mt&&n.mt[sd],st0=mm?ms(mm.s)/60:secStart(n,z.hx),st=st0<99?st0:startOf(n);
(C[D]=C[D]||[]).push({id:n.id,t:(sd?SIDE[sd].e+' ':'')+(mm?SHN[mm.t]+' '+hmf(ms(mm.s))+'-'+hmf(ms(mm.e)):z.hx||title(n)),h:z.it[0].hh||0,st,sd,mn:mm?mm.t==='m':(/ранков/i.test(z.hx)||(st>=5&&st<7)),s:z.s,it:z.it});
});
});
Object.keys(C).sort().forEach(D=>{
const A=C[D].filter(x=>x.sd&&[...x.s].some(k=>K.has(k))).sort((a,b)=>a.st-b.st||a.id-b.id);if(!A.length)return;
const sd=D.split('-').map(Number);
W.forEach(w=>{
if((S.ad[w.key]&&D<S.ad[w.key])||(S.ls[w.key]&&D>S.ls[w.key]))return;
if((S.o[w.key]||[]).includes(D)||w.dates.some(d=>d.d===sd[2]&&d.m===sd[1]&&(!d.y||d.y===sd[0])))return;
const multi=SD[w.key].size>1;
if(multi&&W.findIndex(z=>z.key===w.key)!==W.indexOf(w))return;
if(!multi&&A.some(x=>x.sd!==w.side&&x.s.has(w.key)))return;
const own=A.filter(x=>(multi||w.mo||x.sd===w.side)&&(!w.mo||x.mn));
if(multi&&own.some(x=>x.s.has(w.key)))return;
const mi=own.filter(x=>!x.s.has(w.key));if(mi.length)(R[w.key]=R[w.key]||[]).push({d:D,h:mi.reduce((a,x)=>a+x.h,0),m:mi,a:own});
});
});
return R;
}
function woffs(key,w){
const[y,m]=wmo.split('-').map(Number),o=new Set((S.o[key]||[]).filter(d=>d.slice(0,7)===wmo));
w.dates.forEach(d=>{if(d.m===m&&(!d.y||d.y===y))o.add(y+'-'+pad(m)+'-'+pad(d.d))});
return o;
}
const CPK=[['sum','Підсумок (години, зміни, вихідні)'],['sh','Робочі зміни'],['off','Вихідні'],['ab','Не вийшов'],['dv','Відоволовування']];
function wtxt(key,o){o=o||CPK.map(x=>x[0]);
const w=wfind(key);if(!w)return '';
const R=wdata(key,wmo),offs=[...woffs(key,w)].sort(),DV=dvAll(wmo)[key]||[],days={},sk=sideOfKey(key);
const DL=d=>dd(d).toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'});
R.sh.forEach(x=>{(days[x.d]=days[x.d]||[]).push(x)});
const dk=Object.keys(days).sort(),L=[(sk?SIDE[sk].e+' ':'')+w.name+(w.lider?' · Lider':'')+' · '+mlabel(wmo)],has=k=>o.includes(k);
if(has('sum'))L.push('','Годин: '+f(R.h)+' · Змін: '+dk.length+' · Вихідних: '+offs.length+' · Не вийшов: '+R.ab.length+' · Відоволовування: '+DV.length);
const sec=(t,a)=>{L.push('',t+' ('+a.length+'):');if(a.length)L.push(...a);else L.push('немає')};
if(has('sh'))sec('Робочі зміни',dk.map(d=>DL(d)+' — '+days[d].map(x=>(x.sl||'—')).join(' + ')+' — '+f(days[d].reduce((a,x)=>a+x.h,0))+' год'));
if(has('off'))sec('Вихідні',offs.map(d=>DL(d)));
if(has('ab'))sec('Не вийшов',R.ab.map(x=>DL(x.d)+(x.sl?' — '+x.sl:'')));
if(has('dv'))sec('Відоволовування',DV.map(x=>DL(x.d)+(x.h?' — '+f(x.h)+' год':'')));
return L.join('\n');
}
/* Оформлена сторінка працівника — для скріншота */
function wpage(key,o){o=o||CPK.map(x=>x[0]);const has=k=>o.includes(k);
const w=wfind(key);if(!w)return '';
const R=wdata(key,wmo),offs=[...woffs(key,w)].sort(),DV=dvAll(wmo)[key]||[],sk=sideOfKey(key),days={};
const DL=d=>dd(d).toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'});
R.sh.forEach(x=>{(days[x.d]=days[x.d]||[]).push(x)});
const dk=Object.keys(days).sort(),vv=S.vest[key],ini=vv||w.name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const tg=[w.lider?'Lider':'',w.tag,w.mo?'ранкові':''].filter(Boolean).join(' · ');
const sec=(t,rows,e)=>'<h4>'+t+'</h4>'+(rows.length?rows.join(''):'<div class="empty" style="padding:4px 0">'+e+'</div>');
return '<div class="rp"><div class="rph '+sk+'"><span class="av'+(vv?' v':'')+(ini.length>3?' s':'')+'">'+esc(ini)+'</span><div><b>'+esc(w.name)+'</b><small>'+(sk?SIDE[sk].e+' '+SIDE[sk].n+' · ':'')+esc(mlabel(wmo))+(tg?' · '+esc(tg):'')+'</small></div></div>'
+'<div class="rpb">'+(has('sum')?'<div class="grid g4"><div><b>'+f(R.h)+'</b>годин</div><div><b>'+R.days.size+'</b>змін</div><div><b>'+offs.length+'</b>вихідних</div><div><b'+(R.ab.length?' class="rd"':'')+'>'+R.ab.length+'</b>не вийшов</div></div>':'')
+(!has('sh')?'':sec('Робочі зміни',dk.map(d=>'<div class="rr"><span>'+DL(d)+'</span><span>'+days[d].map(x=>x.sl||'—').join(' + ')+' · '+f(days[d].reduce((a,x)=>a+x.h,0))+' год</span></div>'),'Змін за цей місяць немає'))
+(!has('off')?'':sec('Вихідні',offs.length?['<div class="chips">'+offs.map(d=>'<span class="chip rd">'+DL(d)+'</span>').join('')+'</div>']:[],'Вихідних немає'))
+(!has('ab')?'':sec('Не вийшов',R.ab.map(x=>'<div class="rr"><span>'+DL(x.d)+'</span><span>'+(x.sl||'')+'</span></div>'),'Прогулів немає'))
+(!has('dv')?'':sec('Відоволовування',DV.map(x=>'<div class="rr"><span>'+DL(x.d)+'</span><span>'+(x.h?f(x.h)+' год':'')+'</span></div>'),'Немає'))
+'</div><div class="rpf">L produkcja · '+esc(fd(td()))+'</div></div>';
}
function wdetail(key){
const w=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).find(x=>x.key===key);
if(!w){wk=null;return rw()}
const R=wdata(key,wmo),offs=woffs(key,w),DV=dvAll(wmo)[key]||[],sk=sideOfKey(key);
const DL=d=>dd(d).toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'}),days={};
R.sh.forEach(x=>{(days[x.d]=days[x.d]||[]).push(x)});
const vv=S.vest[key],ini=vv||w.name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
$('#wdet').innerHTML='<div class="mon"><button data-bk>‹</button><span class="av'+(vv?' v':'')+(ini.length>3?' s':'')+'" data-vk>'+esc(ini)+'</span><b style="text-align:left" data-nm>'+(sk?SIDE[sk].e+' ':'')+esc(w.name)+(w.lider?' <em class="lb">Lider</em>':'')+(w.tag?' <em class="lb">'+esc(w.tag)+'</em>':'')+(w.mo?' <em class="lb" style="color:var(--yl);border-color:var(--yl)">ранкові</em>':'')+'</b><button data-nm>✎</button></div>'
+'<div class="mon"><button data-dm="-1">‹</button><b>'+mlabel(wmo)+'</b><button data-dm="1">›</button></div>'
+'<div class="row" style="margin-bottom:14px"><button class="btn" data-cpi style="flex:1">Скопіювати інформацію</button><button class="btn sec" data-wpg style="flex:1">Картка працівника</button></div>'+'<button class="btn sec full" data-inv style="margin-bottom:14px">📦 Видати з інвентаря</button>'+'<button class="btn sec full" data-asg style="margin-bottom:14px">📍 Приписка: '+(sk?SIDE[sk].e+' '+SIDE[sk].k:'без сторони')+(w.tag?' · '+esc(w.tag):'')+' ✎</button>'+'<button class="btn sec full" data-pa style="margin-bottom:14px">👥 '+(paOf(key)?'Пара: '+esc((wfind(paOf(key))||{name:paOf(key)}).name):'Додати пару (виходять разом)')+' ✎</button>'+'<div class="card"><button class="btn sec full" data-dw style="color:var(--rd)">Видалити працівника</button></div>'
+'<div class="grid g4"><div><b>'+f(R.h)+'</b>годин</div><div><b>'+R.days.size+'</b>змін</div><div><b>'+offs.size+'</b>вихідних</div><div><b class="rd">'+R.ab.length+'</b>не вийшов</div></div>'
+'<div class="card"><h2>Відоволовування<span class="hb yl">'+DV.length+'</span></h2>'+(DV.length?'<div class="chips">'+DV.map(x=>'<span class="chip yl" data-dvd="'+x.d+'" style="cursor:pointer">'+DL(x.d)+(x.h?' · '+f(x.h)+' год':'')+' ›</span>').join('')+'</div>':'<div class="empty">Немає</div>')+'<div class="pr">'+(DV.length?'Всього '+f(DV.reduce((a,x)=>a+x.h,0))+' год. ':'')+'Рахується, коли людини немає в списку зміни її сторони. Якщо того дня її викликали на іншу сторону, не рахується. Вихідні працівника не рахуються. Тапни на день, щоб побачити списки.</div></div>'
+bhpCard(key)+'<div class="card"><h2 data-so style="cursor:pointer;margin-bottom:'+(wso?'12':'0')+'px">Робочі зміни<span class="hb">'+Object.keys(days).length+'</span><span class="chv'+(wso?' o':'')+'">›</span></h2>'+(!wso?'':Object.keys(days).length?Object.keys(days).sort().reverse().map(d=>{const L=days[d];return '<div class="it"><div>'+DL(d)+'<small>'+L.map(x=>(x.sl||'—')).join(' + ')+'</small></div><div class="r">'+f(L.reduce((a,x)=>a+x.h,0))+' год</div></div>'}).join(''):'<div class="empty">Змін за цей місяць немає</div>')+'</div>'
+'<div class="card"><h2>Не вийшов <span class="rd">★</span></h2>'+(R.ab.length?R.ab.map(x=>'<div class="it"><div>'+DL(x.d)+'<small>'+(x.sl||'')+'</small></div><span class="rd">★</span></div>').join(''):'<div class="empty">Прогулів немає</div>')+'</div>'
+'<div class="card"><h2>Вихідні</h2>'+(offs.size?'<div class="chips">'+[...offs].sort().map(d=>'<span class="chip rd">'+DL(d)+'</span>').join('')+'</div>':'<div class="empty">Вихідних за цей місяць немає</div>')+calendar(key)+'<button class="btn sec full" data-lm style="margin-top:12px">Остання зміна'+(S.ls[wk]?' · '+fd(S.ls[wk]):'')+'</button></div>';
}
$('#wl').onclick=e=>{const r=e.target.closest('[data-w]');if(!r)return;
if(e.target.closest('.av')){md={t:'vest',k:r.dataset.w};rmd(true);return}
wsy=window.scrollY;wk=r.dataset.w;wso=false;sel={a:null,b:null};cmo=wmo;rw();window.scrollTo(0,0)};
$('#wdet').onclick=e=>{if(e.target.closest('[data-inv]')){const w=wfind(wk),k=wk;if(w&&LW.inv)LW.inv(w.name,{cur:{vest:(S.vest||{})[k]||'',key:(S.ky||{})[k]||''},done:j=>{if(j.vest){S.vest=S.vest||{};S.vest[k]=j.vest}if(j.key){S.ky=S.ky||{};S.ky[k]=j.key}if(j.vest||j.key){save();rw()}}});return}
const t=e.target;
if(t.closest('[data-bhe]')){md={t:'bhp',k:wk};rmd();return}
{const x=t.closest('[data-wkt]');if(x){wkSet(wk,x.dataset.wkt);save();rw();return}}
if(t.closest('[data-pa]')){md={t:'pa',k:wk};rmd();return}
const dv=t.closest('[data-dvd]');if(dv){md={t:'dvd',k:wk,d:dv.dataset.dvd};rmd();return}
if(t.closest('[data-cpi]')){md={t:'cpi',k:wk};rmd();return}
if(t.closest('[data-wpg]')){md={t:'wsel',k:wk};rmd();return}
if(t.closest('[data-vk]')){md={t:'vest',k:wk};rmd(true);return}
if(t.closest('[data-so]')){const y=window.scrollY;wso=!wso;rw();window.scrollTo(0,y);return}
if(t.closest('[data-nm]')){md={t:'name',k:wk};rmd(true);return}
if(t.closest('[data-asg]')){const w=wfind(wk);md={t:'asg',k:wk,s:sideOfKey(wk)||'w',tg:w?w.tag:''};rmd();return}
if(t.closest('[data-lm]')){md={t:'last',k:wk};rmd(true);return}
const dw=t.closest('[data-dw]');
if(dw){if(!dw.dataset.s){dw.dataset.s=1;dw.textContent='Точно видалити?';setTimeout(()=>{if(dw.isConnected){delete dw.dataset.s;dw.textContent='Видалити працівника'}},3000);return}
delW(wk);wk=null;save();rw();window.scrollTo(0,wsy);return}
if(t.closest('[data-bk]')){wk=null;sel={a:null,b:null};rw();window.scrollTo(0,wsy);return}
const dm=t.closest('[data-dm]');if(dm){wmo=shiftM(wmo,+dm.dataset.dm);cmo=wmo;rw();return}
if(t.dataset.c){const c=t.dataset.c;sel=(!sel.a||sel.b)?{a:c,b:null}:(c<sel.a?{a:c,b:sel.a}:{a:sel.a,b:c});rw();return}
if(t.dataset.cm){cmo=shiftM(cmo,+t.dataset.cm);rw();return}
if(t.dataset.ac){const O=new Set(S.o[wk]||[]);rangeDays().forEach(d=>t.dataset.ac==='1'?O.add(d):O.delete(d));S.o[wk]=[...O].sort();save();sel={a:null,b:null};rw()}
};
document.querySelectorAll('[data-wm]').forEach(b=>b.onclick=()=>{wmo=shiftM(wmo,+b.dataset.wm);rw()});
$('#wd').onchange=rw;$('#wq').oninput=rw;
$('#we').onclick=()=>{wed=!wed;if(wed)$('#wt').value=S.w;rw();if(wed)$('#wt').focus()};
$('#wt').oninput=e=>{S.w=e.target.value;save()};

/* Генератор змін: сторона + зміна за ротацією тижня */
const dago=c=>Math.round((new Date(td())-new Date(c))/864e5);
S.gh=S.gh||{};
if(!S.gen||!S.gen.sh)S.gen={d:'',c:td(),sh:[]};if(!S.gen.c)S.gen.c=td();
if(dago(S.gen.c)>=2)S.gen={d:'',c:td(),sh:[]};
Object.keys(S.gh).forEach(k=>{if(!S.gh[k]||!S.gh[k].c||dago(S.gh[k].c)>=2)delete S.gh[k]});
let gd=null;
/* Скорочений день від координатора (S.oh[людина][дата] = 4|8 год вихідних): −4 — не ставимо на 4-годинну частину й на 12 год; −8 — лише на зміну до 4 год */
const ohOf=(k,D)=>((S.oh||{})[k]||{})[D]||0,durH=(s,e)=>{const t=x=>{const[h,m]=String(x).split(':').map(Number);return h*60+(m||0)};return(((t(e)-t(s))+1440)%1440||1440)/60},ohX=(h,dur)=>!!h&&(dur>8||(h===4&&dur<=4)||(h===8&&dur>4));
/* хто цього дня вже пішов раніше (🏠 у впущанні): ключ → час */
function lvMap(D){const m={};S.n.forEach(n=>{if(n.l&&nd(n)===D)Object.keys(n.l).forEach(k=>{const kk=cano(k.split('|').pop()),t=n.l[k].t||'';if(!m[kk]||t<m[kk])m[kk]=t})});return m}
function gpeople(D,T){
const sd=D.split('-').map(Number),out=[],OV=S.gen&&S.gen.d===D&&S.gen.ov||[],LVM=lvMap(D);let side='';
parse(S.w,1).forEach(r=>{
if(r.k==='h')side=sideOfH(r.x);
else if(r.k==='i'){const w=pw(r.x),O=S.o[w.key]||[];if(S.ls[w.key]&&D>S.ls[w.key])return;
const x={key:w.key,name:w.name,lider:w.lider,mo:w.mo,side,oh:ohOf(w.key,D),off:w.dates.some(d=>d.d===sd[2]&&d.m===sd[1]&&(!d.y||d.y===sd[0]))||O.includes(D)};
const lt=LVM[cano(w.key)];if(lt&&T!=null&&ms(lt)<=T){x.lvt=lt;x.off=true}
const zm=zapOn(D,w.key);if(zm){x.mg=zm.g;x.off=true}
/* лідер підтвердив: ставимо попри вихідний / скорочений день / те, що вже пішов */
if((x.off||x.oh)&&OV.includes(x.key)){x.ovl=(x.mg?'на магазині':x.lvt?'пішов о '+x.lvt:x.off?'вихідний':'')+(x.off&&x.oh?', ':'')+(x.oh?'−'+x.oh+' год':'');x.off=false;x.oh=0}
out.push(x)}
});
const SM=wstats(D.slice(0,7)),hv=k=>(SM[k]||{h:0}).h;
return out.sort((a,b)=>hv(b.key)-hv(a.key));
}
/* Люди, яких уже вибрано на іншу сторону / іншу зміну цього дня */
function gtaken(){
const t=new Set();if(!gd)return t;
S.gen.sh.forEach((h,i)=>{if(i!==gd.ei&&!lnk(h.t,gd.t)&&wkDay(h.t)===wkDay(gd.t))h.keys.forEach(k=>t.add(k))});
const dr=S.gen.dr||{};
Object.keys(dr).forEach(s=>{if(s!==gd.side)(dr[s].pin||[]).forEach(k=>t.add(k))});
return t;
}
function gall(D,side,T){
const a=gpeople(D,T),seen=new Set(),out=[];
a.filter(p=>p.side===side).concat(a.filter(p=>p.side!==side)).forEach(p=>{if(!seen.has(p.key)){seen.add(p.key);out.push(p)}});
return out;
}
/* Буфор з магазину: люди, яких магазин відправив на червону сторону 🟥 — автоматично в ранкову зміну червоної сторони, забрати не можна */
let BUF={},ZAP={};
const zapOn=(D,k)=>(ZAP[D]||[]).find(x=>cano(x.k)===cano(k));
const bufOf=(side,t,D)=>side!=='w'?[]:(BUF[D]||[]).filter(x=>!x.tk&&(x.kr?t===shOf(D,'w'):t==='m')).map(x=>x.n+(x.kr?' -mag':'')),bufTk=D=>(BUF[D]||[]).filter(x=>x.tk);
function bufLoad(){LW.api({kind:'buf'}).then(j=>{const o=JSON.stringify(BUF),oz=JSON.stringify(ZAP);BUF=j.buf||{};ZAP=j.zap||{};if(JSON.stringify(ZAP)!==oz){rhome();rw();if(gd)rgm()}if(JSON.stringify(BUF)!==o&&gd){if(S.gen.sh.some(h=>h.side==='w')){S.gen.sh=S.gen.sh.map(h=>h.side==='w'?Object.assign(gbuild(h.par,S.gen.d),{nid:h.nid}):h);gnotes();rn()}rgm()}}).catch(()=>{})}
/* Є буфор, а червону ранкову ще не складали — додаємо її сама (лише буфор) */
function bufDr(dr,D,L){if(dr.w||L.some(h=>h.side==='w'))return;const t=shOf(D,'w'),T=TM.w[t];if(!T||!(BUF[D]||[]).some(x=>!x.tk&&(x.kr||t==='m')))return;dr.w={side:'w',t,s:T[0],e:T[1],pin:[],man:''}}
function gbuild(par,D){
const ppl=gall(D,par.side,par.s?ms(par.s):null);
const nom=p=>noMo(p,par.t);
const dur=durH(par.s,par.e),ox=p=>ohX(p.oh,dur);
const pin0=ppl.filter(p=>par.pin.includes(p.key)&&!p.off&&!nom(p)&&!ox(p)),pin=[];
pin0.forEach(p=>{if(pin.includes(p))return;pin.push(p);const q=pin0.find(x=>x.key===paOf(p.key));if(q&&!pin.includes(q))pin.push(q)});
const offp=ppl.filter(p=>par.pin.includes(p.key)&&p.off).map(p=>p.name).concat(ppl.filter(p=>par.pin.includes(p.key)&&!p.off&&ox(p)).map(p=>p.name+' (−'+p.oh+' год)'));
const mop=ppl.filter(p=>par.pin.includes(p.key)&&!p.off&&nom(p)).map(p=>p.name);
const man=par.man.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
const nm0=pin.map(p=>p.name+(p.lider?' -Lider':'')).concat(man),seen=new Set(nm0.map(x=>pw(x.replace(/\s*-Lider$/,'')).key));
const buf=bufOf(par.side,par.t,D).filter(x=>{const k=pw(x).key;if(seen.has(k))return false;seen.add(k);return true});
return{side:par.side,t:par.t,s:par.s,e:par.e,par,keys:pin.map(p=>p.key),man,buf,names:nm0.concat(buf),wk:pin.map(p=>bwk(p.key)).concat(man.map(()=>''),buf.map(()=>'')),offp,mop};
}
/* Вікендові люди — завжди в кінці списку, під рядком «Вікенд WB/WA» (нумерація продовжується) */
function nl(h,hd=true){const W=h.wk||[],o=[];let pw='';
h.names.map((x,i)=>({x,i,w:W[i]||''})).sort((a,b)=>(a.w?1:0)-(b.w?1:0)||a.w.localeCompare(b.w)||a.i-b.i).forEach((z,j)=>{if(hd&&z.w&&z.w!==pw)o.push('','Вікенд / Weekend '+z.w,'');pw=z.w;o.push((j+1)+'. '+z.x)});
return o;
}
/* Чернетка зберігається окремо для кожної сторони, перемикання Z/W нічого не губить */
function gdraft(side){
const D=S.gen.d,dr=S.gen.dr||(S.gen.dr={}),used=S.gen.sh.map(x=>x.side);
side=side||S.gen.ds||['z','w'].find(s=>!used.includes(s))||'z';
const d=dr[side];if(d)return{side:d.side,t:d.t,s:d.s,e:d.e,pin:d.pin.slice(),man:d.man};
const t=shOf(D,side),T=TM[side][t];
return{side,t,s:T[0],e:T[1],pin:gpre(side,t),man:''};
}
/* Хто вже на роботі: для «До 12 год» — люди ранкової, для нічної — ті, хто вийшов раніше (12 год) */
function gpre(side,t){const from={e:'m',n:'p',f:'d',d:'q'}[t]||'';if(!from)return[];
const K=[];S.gen.sh.filter(h=>h.t===from&&h.side===side).forEach(h=>{h.keys.forEach(k=>{if(!K.includes(k))K.push(k)})});return K}
function gsaveDraft(){
if(!gd||gd.ei!==undefined)return;
S.gen.dr=S.gen.dr||{};S.gen.dr[gd.side]={side:gd.side,t:gd.t,s:gd.s,e:gd.e,pin:gd.pin.slice(),man:gd.man};S.gen.ds=gd.side;save();
}
/* Впущання: одна нотатка на тип зміни. Заголовки чисті («Зелена сторона 🟩»), час зберігається в n.mt */
function gnotes(){
const D=S.gen.d,L=S.gen.sh,nid=S.gen.nid=S.gen.nid||{},gr={};
L.forEach(h=>{(gr[h.t]=gr[h.t]||[]).push(h)});
Object.keys(nid).forEach(t=>{if(gr[t])return;const n=S.n.find(x=>x.id===nid[t]);
if(n&&!Object.keys(n.c||{}).length&&!Object.keys(n.a||{}).length)S.n.splice(S.n.indexOf(n),1);delete nid[t]});
Object.keys(gr).forEach(t=>{
const hs=gr[t].slice().sort((a,b)=>(a.side===b.side?0:a.side==='z'?-1:1)),mt={};
hs.forEach(h=>{mt[h.side]={t:h.t,s:h.s,e:h.e}});
const tx=hs.map(h=>(isWkT(h.t)?'🔵 Вікенд '+SIDE[h.side].e:SIDE[h.side].n+' '+SIDE[h.side].e)+'\n'+nl(h,false).join('\n')).join('\n\n');
let n=nid[t]&&S.n.find(x=>x.id===nid[t]);
if(n){n.t=tx;n.mt=mt;n.d=wkDate(D,t)}
else{let id=Date.now();while(S.n.some(x=>x.id===id))id++;n={id,t:tx,c:{},a:{},d:wkDate(D,t),mt};S.n.push(n);nid[t]=id}
});
save();
}
/* Чернетки + створені зміни без запису: для передперегляду повідомлення */
/* Людина вже зайнята цього дня — крім звʼязаної 12-годинної зміни (ранкова ↔ до 12 год, 12 год до нічної ↔ нічна) */
/* «Ранкові» — лише ранкова зміна; але якщо людина сьогодні вже була на ранковій, її можна залишити на 12 год («До 12 год») */
/* Хто вже на роботі цього дня в момент T (хв): з усього впущання за дату + зміни генератора. exT — тип зміни, яку зараз складаємо (її не рахуємо) */
/* до 60 хв між кінцем попередньої зміни і початком нової — людина ще на роботі (напр. 🟩 до 13:30 → 🟥 з 14:00) */
const covers=(s,e,T)=>{const a=s,b=e<=a?e+1440:e,t=T<=a?T+1440:T;return t<=b+60};
const slRe=/(\d{1,2})[:.](\d{2})\D+(\d{1,2})[:.](\d{2})/;
let dutyC={};
function duty(T,exT){const D=S.gen.d,ck=[D,T,exT,S.n.length,JSON.stringify(S.gen.sh.map(h=>[h.t,h.side,h.s,h.e,h.keys.length,h.names.length]))].join('|');
if(dutyC.k===ck)return dutyC.v;const M=new Map(),put=(k,sd)=>{if(k&&!M.has(k))M.set(k,sd)};
const LV=lvMap(D),gone=(k,st)=>{const t=LV[k];return !!t&&ms(t)<=T&&ms(t)>=st};
S.gen.sh.forEach(h=>{if(h.t===exT||!covers(ms(h.s),ms(h.e),T))return;const st=ms(h.s);h.keys.forEach(k=>{if(!gone(cano(k),st))put(cano(k),h.side)});h.names.forEach(x=>{const k=cano(pw(x.replace(/ -Lider$/,'')).key);if(!gone(k,st))put(k,h.side)})});
S.n.forEach(n=>{if(nd(n)!==D)return;let sd='',ty='';pn(n).forEach(r=>{if(r.k==='h'){sd=sideOfH(r.x)||noteSide(n)||'';ty=n.mt&&n.mt[sd]?n.mt[sd].t:'';return}
if(r.k!=='i'||ty===exT||!r.sl)return;const m=r.sl.match(slRe);if(!m)return;{const lv=(n.l||{})[r.key];if(lv&&lv.t&&ms(lv.t)<=T&&ms(lv.t)>=+m[1]*60+ +m[2])return}if(covers(+m[1]*60+ +m[2],+m[3]*60+ +m[4],T))put(cano(pw(r.x).key),sd||noteSide(n)||'')})});
dutyC={k:ck,v:M};return M}
const dOf=(M,k,x)=>{const a=k&&M.get(cano(k));if(a!==undefined)return a;const b=x&&M.get(cano(pw(String(x).replace(/ -Lider$/,'')).key));return b};
/* Ділить людей зміни: st — вже на роботі на цій стороні (залишаються), tr — на іншій стороні (переходять), nw — не працювали (виходять) */
function dsplit(h){const M=duty(ms(h.s),h.t),st=[],nw=[],tr={};h.names.forEach((x,j)=>{const k=h.keys[j],sd=dOf(M,k,x);
if(sd===undefined)nw.push(x);else if(sd&&sd!==h.side){(tr[sd]=tr[sd]||{n:[],k:[]}).n.push(x);if(k)tr[sd].k.push(k)}else st.push(x)});return{st,nw,tr}}
const mornK=()=>{const a=duty(ms(TM.z.e[0]),'e'),b=duty(ms(TM.w.e[0]),'e');return new Set([...a.keys(),...b.keys()])};
const noMo=(p,t)=>!!p.mo&&t!=='m'&&t!=='wd'&&t!=='ud'&&!(t==='e'&&mornK().has(p.key))||isWkT(t)&&wvOf(p.key).includes(t);
const ubusy=(U,k,t)=>U.some(u=>u[0]===k&&!lnk(u[1],t)&&wkDay(u[1])===wkDay(t));
function gpl(){
const D=S.gen.d,L=S.gen.sh.slice(),U=[];L.forEach(h=>h.keys.forEach(k=>U.push([k,h.t])));
const dr=Object.assign({},S.gen.dr||{});
if(gd&&gd.ei===undefined)dr[gd.side]={side:gd.side,t:gd.t,s:gd.s,e:gd.e,pin:gd.pin,man:gd.man};
if(gd&&gd.ei!==undefined)return L;
bufDr(dr,D,L);
['z','w'].forEach(sd=>{const d=dr[sd];if(!d||L.some(h=>h.side===sd&&h.t===d.t))return;
const g=gbuild({side:sd,t:d.t,s:d.s,e:d.e,pin:d.pin.filter(k=>!ubusy(U,k,d.t)),man:d.man},D);
if(g.names.length){g.keys.forEach(k=>U.push([k,g.t]));L.push(g)}});
return L;
}
/* Повідомлення для групи: обидві сторони в одному тексті */
const GIVE=15;
const ms=v=>{const[a,b]=v.split(':').map(Number);return a*60+b};
const hmf=m=>{m=((m%1440)+1440)%1440;return Math.floor(m/60)+':'+pad(m%60)};
function dayWord(D){
const n=Math.round((dd(D)-dd(td()))/DAY);
return n===0?'Сьогодні':n===1?'Завтра':'';
}
const gtype=()=>gd?gd.t:(S.gen.sh.length?S.gen.sh[S.gen.sh.length-1].t:'m');
const sideSort=(a,b)=>(a.side===b.side?0:a.side==='z'?-1:1)||ms(a.s)-ms(b.s);
const SDL={z:['зеленій стороні','зелену сторону'],w:['червоній стороні','червону сторону']};
/* Польська для повідомлень у групу: заголовки двома мовами (UA / PL) */
const SDLp={z:['zielonej stronie','zieloną stronę'],w:['czerwonej stronie','czerwoną stronę']},SDGp={z:'zielonej strony',w:'czerwonej strony'},SIDEp={z:'Zielona strona',w:'Czerwona strona'},SHNp={m:'poranna',d:'popołudniowa',n:'nocna',e:'do 12 godz.',p:'12 godz. do nocnej',q:'12 godz. do popołudniowej',f:'po popołudniowej do 12 godz.'};
const bi=(u,p)=>{const e=u.endsWith(':')&&p.endsWith(':');return (u+p).length<=56?(e?u.slice(0,-1):u)+' / '+p:u+'\n'+p};
/* Перехід зі сторони на сторону: «З зеленої сторони 🟩 на червону сторону 🟥 о 22:00 переходять:» */
const SDG={z:'зеленої сторони',w:'червоної сторони'},oSd=s=>s==='z'?'w':'z';
const trText=(fr,tm,N)=>N.length?bi('З '+SDG[fr]+' '+SIDE[fr].e+' на '+SDL[oSd(fr)][1]+' '+SIDE[oSd(fr)].e+' о '+hmf(ms(tm))+' '+(N.length>1?'переходять':'переходить')+':','Z '+SDGp[fr]+' '+SIDE[fr].e+' na '+SDLp[oSd(fr)][1]+' '+SIDE[oSd(fr)].e+' o '+hmf(ms(tm))+' '+(N.length>1?'przechodzą':'przechodzi')+':')+'\n\n'+N.map((n,j)=>(j+1)+'. '+n).join('\n'):'';
/* Автоматично: ранкова на одній стороні → «До 12 год» на іншій; «12 год до нічної» на одній → нічна на іншій */
function trAuto(L){const out={};
(L||[]).forEach(h=>{if(!['e','n','p','q','d','f'].includes(h.t))return;const R=dsplit(h);Object.keys(R.tr).forEach(fr=>{const o=out[fr+h.t]||(out[fr+h.t]={fr,tm:h.s,t:h.t,n:[],k:[]});o.n.push(...R.tr[fr].n);o.k.push(...R.tr[fr].k)})});
return Object.values(out)}
const numL=a=>a.map((x,j)=>(j+1)+'. '+x);
const plV=(a,one,many)=>a.length>1?many:one;
/* Вікенд — як пишуть лідери: «Субота 06:00-18:00 … Видача айді до 05:35‼️» */
function wkMsg(L,t){const hs=L.filter(h=>h.t===t&&h.names.length);if(!hs.length)return '';const dn=wkDay(t)==='u'?'Неділя':'Субота';
const dp=wkDay(t)==='u'?'Niedziela':'Sobota';return hs.map(h=>{const g=hmf((ms(h.s)-25+1440)%1440).padStart(5,'0');return dn+' / '+dp+' '+h.s+'-'+h.e+'\n\n'+numL(h.names).join('\n')+'\n\nВидача айді до '+g+' / Wydawanie ID do '+g+'‼️'}).join('\n\n')}
const stH=(h,a)=>bi('До '+hmf(ms(h.e))+' на '+SDL[h.side][0]+' '+SIDE[h.side].e+' '+plV(a,'залишається','залишаються')+':','Do '+hmf(ms(h.e))+' na '+SDLp[h.side][0]+' '+SIDE[h.side].e+' '+plV(a,'zostaje','zostają')+':');
function gmsg(L,t){t=t||gtype();if(isWkT(t))return wkMsg(L,t);
if(t==='e'||t==='f'){const b0=t==='e'?'m':'d',hs=L.filter(h=>h.t===t&&h.names.length).sort(sideSort);if(!hs.length)return '';const o=[];
hs.forEach(h=>{const R=dsplit(h);
if(R.st.length){o.push(stH(h,R.st),'');o.push(...numL(R.st));o.push('')}
if(R.nw.length){o.push(bi('З '+hmf(ms(h.s))+' до '+hmf(ms(h.e))+' на '+SDL[h.side][1]+' '+SIDE[h.side].e+' на роботу '+plV(R.nw,'виходить','виходять')+':','Od '+hmf(ms(h.s))+' do '+hmf(ms(h.e))+' na '+SDLp[h.side][1]+' '+SIDE[h.side].e+' do pracy '+plV(R.nw,'przychodzi','przychodzą')+':'),'');o.push(...numL(R.nw));o.push('')}});
o.push('Решта може йти додому о '+hmf(ms(TM.z[b0][1]))+' і '+hmf(ms(TM.w[b0][1]))+'.','Pozostali mogą iść do domu o '+hmf(ms(TM.z[b0][1]))+' i '+hmf(ms(TM.w[b0][1]))+'.');const tx=trAuto(hs).map(x=>trText(x.fr,x.tm,x.n));return o.join('\n')+(tx.length?'\n\n'+tx.join('\n\n'):'')}
if(t==='p'||t==='q'){const hs=L.filter(h=>h.t===t&&h.names.length).sort(sideSort);if(!hs.length)return '';const o=['Доброго дня / Dzień dobry',''];let first=true;
hs.forEach(h=>{const R=dsplit(h);
if(R.nw.length){o.push(first?bi('До праці з '+hmf(ms(h.s))+' на '+SDL[h.side][1]+' '+SIDE[h.side].e+' '+plV(R.nw,'виходить','виходять')+':','Do pracy od '+hmf(ms(h.s))+' na '+SDLp[h.side][1]+' '+SIDE[h.side].e+' '+plV(R.nw,'przychodzi','przychodzą')+':'):SIDE[h.side].n+' / '+SIDEp[h.side]+' '+SIDE[h.side].e+' '+hmf(ms(h.s)),'');first=false;o.push(...numL(R.nw));o.push('')}
if(R.st.length){o.push(stH(h,R.st),'');o.push(...numL(R.st));o.push('')}});
const tx=trAuto(hs).map(x=>trText(x.fr,x.tm,x.n));if(tx.length)o.push(...tx.join('\n\n').split('\n'),'');
{const g=hmf(Math.min(...hs.map(h=>ms(h.s)))-GIVE);o.push('Видача айді до '+g+' / Wydawanie ID do '+g+'‼️')}return o.join('\n')}
if(t!=='n'&&t!=='d')return gmsg0(L.filter(h=>h.t===t));
/* Нічна: хто вже на роботі (напр. «12 год до нічної») — залишається / переходить, решта — виходить */
const NS=L.filter(h=>h.t===t&&h.names.length),SP={},sub=(h,keep)=>{const I=h.names.map((x,i)=>i).filter(i=>keep.has(h.names[i]));return Object.assign({},h,{names:I.map(i=>h.names[i]),keys:I.map(i=>h.keys[i]).filter(Boolean),wk:I.map(i=>(h.wk||[])[i]||'')})};
NS.forEach(h=>SP[L.indexOf(h)]=dsplit(h));
const base=gmsg0(L.map((h,i)=>SP[i]?sub(h,new Set(SP[i].nw)):h).filter(h=>h.t===t&&h.names.length));
const o=[];if(base)o.push(base);else if(NS.length)o.push('Добрий день! / Dzień dobry!');
NS.sort(sideSort).forEach(h=>{const st=SP[L.indexOf(h)].st;if(st.length)o.push(stH(h,st)+'\n\n'+nl(sub(h,new Set(st))).join('\n'))});
o.push(...trAuto(NS).map(x=>trText(x.fr,x.tm,x.n)));
return NS.length||base?o.join('\n\n'):''}
function gmsg0(L){
const D=S.gen.d,hs=L.filter(h=>h.names.length).sort((a,b)=>(a.side===b.side?0:a.side==='z'?-1:1)||ms(a.s)-ms(b.s));
if(!hs.length)return '';
const same=hs.every(h=>h.t===hs[0].t),rg=h=>hmf(ms(h.s))+'-'+hmf(ms(h.e));
const GR={m:'Добрий вечір! / Dobry wieczór!',d:'Доброго ранку! / Dzień dobry!',n:'Добрий день! / Dzień dobry!'},DWp={'Сьогодні':'Dziś','Завтра':'Jutro'};
const o=[GR[hs[0].t]||GR.m,'',bi((dayWord(D)?dayWord(D)+' на роботу ':'На роботу ')+(same?rg(hs[0])+' ':'')+'виходять:',(dayWord(D)?DWp[dayWord(D)]+' do pracy ':'Do pracy ')+(same?rg(hs[0])+' ':'')+'przychodzą:'),''];
hs.forEach((h,i)=>{
o.push(SIDE[h.side].n+' / '+SIDEp[h.side]+' '+SIDE[h.side].e+(i===0&&same?'':' '+rg(h))+':','');
o.push(...nl(h));o.push('');
});
/* Видача айді — фіксовано за типом зміни, незалежно від сторони */
const IDT={m:'05:10',d:'13:10',n:'21:10'},idt=h=>IDT[h.t]?ms(IDT[h.t]):Math.min(...hs.filter(x=>x.t===h.t).map(x=>ms(x.s)))-GIVE;
const tys=[...new Set(hs.map(h=>h.t))];
if(tys.length===1)o.push('📍Видача айді до '+hmf(idt(hs[0]))+' / Wydawanie ID do '+hmf(idt(hs[0])));
else tys.forEach(t=>{const h=hs.find(x=>x.t===t);o.push('📍Видача айді ('+SHN[t].toLowerCase()+') до '+hmf(idt(h))+' / Wydawanie ID ('+(SHNp[t]||t)+') do '+hmf(idt(h)))});
return o.join('\n');
}
/* Збирає чернетки обох сторін у зміни, якщо їх ще не згенеровано */
function gflush(){
if(gd&&gd.ei===undefined)gsaveDraft();
const D=S.gen.d,dr=S.gen.dr||{},U=[];bufDr(dr,D,S.gen.sh);
S.gen.sh.forEach(h=>h.keys.forEach(k=>U.push([k,h.t])));
['z','w'].forEach(s=>{
const d=dr[s];if(!d||S.gen.sh.some(h=>h.side===s&&h.t===d.t))return;
const g=gbuild({side:s,t:d.t,s:d.s,e:d.e,pin:d.pin.filter(k=>!ubusy(U,k,d.t)),man:d.man},D);
if(g.names.length){g.keys.forEach(k=>U.push([k,g.t]));S.gen.sh.push(g);delete dr[s]}
});
S.gen.ds='';save();
}
/* Заготовлені тексти для групи: питання про 12-годинну зміну і «ніхто не залишається». Лідер може змінити текст — зберігається в S.tpl */
const TPL=[
['q_m','☀️ Ранкова · хто залишається на 12 год',()=>'Доброго ранку\n\nХто хотів би сьогодні залишитися на 12-годинну робочу зміну попрошу вподобати (лайкнути) це повідомлення.\n\nЯкщо буде робота на 12 год, то очікуйте список на роботу до 11:30!\n\n🇵🇱 Dzień dobry\n\nKto chciałby dziś zostać na 12-godzinną zmianę, proszę polubić (dać lajka) tę wiadomość.\n\nJeśli będzie praca na 12 godz., lista do pracy będzie do 11:30!'],
['no_m','☀️ Ранкова · на 12 год ніхто не залишається',()=>'На 12 год ніхто не залишається. З '+hmf(ms(TM.z.m[1]))+' і '+hmf(ms(TM.w.m[1]))+' всі можуть йти додому. Список на роботу буде до 19:00\n\n🇵🇱 Na 12 godz. nikt nie zostaje. Od '+hmf(ms(TM.z.m[1]))+' i '+hmf(ms(TM.w.m[1]))+' wszyscy mogą iść do domu. Lista do pracy będzie do 19:00'],
['q_n','🌙 Нічна · хто виходить на 12 год',()=>'Добрий ранок\nХто хотів би сьогодні вийти на 12-годинну робочу зміну попрошу вподобати це повідомлення.\n\nЯкщо буде робота на 12 год, то очікуйте список на роботу до 15:00‼️\n\n🇵🇱 Dzień dobry\nKto chciałby dziś przyjść na 12-godzinną zmianę, proszę polubić tę wiadomość.\n\nJeśli będzie praca na 12 godz., lista do pracy będzie do 15:00‼️'],
['no_n','🌙 Нічна · на 12 год ніхто не виходить',()=>'На 12 год ніхто не виходить. На роботу як завжди з '+hmf(ms(TM.z.n[0]))+' і '+hmf(ms(TM.w.n[0]))+'.\n\n🇵🇱 Na 12 godz. nikt nie przychodzi. Do pracy jak zawsze od '+hmf(ms(TM.z.n[0]))+' i '+hmf(ms(TM.w.n[0]))+'.'],
['q_dq','🌇 Полуднева · хто виходить раніше на 12 год',()=>'Доброго ранку\n\nХто хотів би сьогодні вийти на 12-годинну робочу зміну з '+hmf(ms(TM.z.q[0]))+' ('+hmf(ms(TM.w.q[0]))+') попрошу вподобати (лайкнути) це повідомлення.\n\nЯкщо буде робота на 12 год, то очікуйте список на роботу до 8:00‼️\n\n🇵🇱 Dzień dobry\n\nKto chciałby dziś przyjść na 12-godzinną zmianę od '+hmf(ms(TM.z.q[0]))+' ('+hmf(ms(TM.w.q[0]))+'), proszę polubić (dać lajka) tę wiadomość.\n\nJeśli będzie praca na 12 godz., lista do pracy będzie do 8:00‼️'],
['q_df','🌇 Полуднева · хто залишається на 12 год',()=>'Добрий день\n\nХто хотів би сьогодні залишитися на 12-годинну робочу зміну до '+hmf(ms(TM.z.f[1]))+' ('+hmf(ms(TM.w.f[1]))+') попрошу вподобати (лайкнути) це повідомлення.\n\nЯкщо буде робота на 12 год, то очікуйте список до 19:00!\n\n🇵🇱 Dzień dobry\n\nKto chciałby dziś zostać na 12-godzinną zmianę do '+hmf(ms(TM.z.f[1]))+' ('+hmf(ms(TM.w.f[1]))+'), proszę polubić (dać lajka) tę wiadomość.\n\nJeśli będzie praca na 12 godz., lista będzie do 19:00!'],
['no_d','🌇 Полуднева · на 12 год ніхто не залишається',()=>'На 12 год ніхто не залишається. З '+hmf(ms(TM.z.d[1]))+' і '+hmf(ms(TM.w.d[1]))+' всі можуть йти додому.\n\n🇵🇱 Na 12 godz. nikt nie zostaje. Od '+hmf(ms(TM.z.d[1]))+' i '+hmf(ms(TM.w.d[1]))+' wszyscy mogą iść do domu.'],
/* Перед вікендом: з понеділка — яка зміна і коли список */
...[['m','☀️','ранкову','у неділю о 19:00','porannej','w niedzielę o 19:00'],['d','🌤','полудневу','у понеділок о 11:00','popołudniowej','w poniedziałek o 11:00'],['n','🌙','нічну','у понеділок о 15:00','nocnej','w poniedziałek o 15:00']].map(([t,e,w,when,wp,whp])=>['wk_'+t,'🔵 Перед вікендом · з понеділка '+w.replace(/у$/,'а'),()=>'Доброго ранку\nЗ понеділка працюємо у '+w+' зміну '+hmf(ms(TM.z[t][0]))+'-'+hmf(ms(TM.z[t][1]))+' ('+hmf(ms(TM.w[t][0]))+'-'+hmf(ms(TM.w[t][1]))+') список на роботу буде '+when+'.\nВсім гарних вихідних ☺️\n\n🇵🇱 Dzień dobry\nOd poniedziałku pracujemy na zmianie '+wp+' '+hmf(ms(TM.z[t][0]))+'-'+hmf(ms(TM.z[t][1]))+' ('+hmf(ms(TM.w[t][0]))+'-'+hmf(ms(TM.w[t][1]))+'), lista do pracy będzie '+whp+'.\nWszystkim udanego weekendu ☺️'])];
S.tpl=S.tpl||{};S.ctpl=Array.isArray(S.ctpl)?S.ctpl:[];   // ctpl — власні тексти лідера: {k, t (заголовок), x (текст)}
const ctOf=k=>S.ctpl.find(y=>y.k===k);
const tplT=k=>{const c=ctOf(k);if(c)return c.x;const x=TPL.find(y=>y[0]===k);return S.tpl[k]!=null?S.tpl[k]:x?x[2]():''};
/* Після списку ранкової чи нічної — одразу наступне повідомлення */
const gnext=t=>t==='m'?['q_m','no_m']:t==='n'?['q_n','no_n']:t==='d'?['q_df','no_d']:[];
let tpE='';   // який текст зараз редагується
/* Перемикач блоків; сам відкривається на зміні цього тижня, а з четверга до неділі в ній є ще й текст «з понеділка …» про наступну */
const TPG=[['m','☀️<br>Ранок'],['d','🌇<br>Полуднева'],['n','🌙<br>Ніч'],['wk','🔵<br>Вікенд'],['own','✍️<br>Мої']];
const TPN={m:'☀️ Ранкова',d:'🌇 Полуднева',n:'🌙 Нічна',wk:'🔵 Перед вікендом',own:'✍️ Мої тексти'};
const tpGr=k=>k.startsWith('wk_')?'wk':/_d/.test(k)?'d':/_n$/.test(k)?'n':'m';
let tpB='';
function tpAuto(T){const sh=D=>[...new Set(['z','w'].map(s=>shOf(D,s)))],g=dd(T).getDay(),now=new Set(sh(T)),nx=g===0||g>=4?new Set(sh(wdAdd(monOf(T),7)).map(t=>'wk_'+t)):new Set();
return x=>tpGr(x[0])==='wk'?nx.has(x[0]):now.has(tpGr(x[0]))}
function rtpl(){
const ok=tpAuto(td()),cur=shOf(td(),'z');if(!tpB)tpB=cur;const row=x=>{const k=x.k,ed=tpE===k,b=x.own?'':S.tpl[k]!=null?' <span class="hb">змінено</span>':'';
return '<div class="tpr">'+(ed?(x.own?'<input class="tpt" data-tt="'+k+'" placeholder="Заголовок" value="'+esc(x.t)+'" style="width:100%;margin-bottom:8px;font-weight:700">':'<b>'+esc(x.t)+b+'</b>')
+'<textarea class="tpa" data-tk="'+k+'" rows="6" placeholder="Текст повідомлення" style="margin-top:6px">'+esc(tplT(k))+'</textarea><div class="row" style="margin-bottom:0"><button class="btn" style="flex:1" data-te="">✓ Готово</button>'+(x.own?'<button class="btn sec" data-td="'+k+'" style="color:var(--rd)">🗑 Видалити</button>':'<button class="btn sec" data-tr="'+k+'">↺ Стандартний</button>')+'</div>'
:'<div class="tpl"><b>'+esc(x.t||'Без заголовка')+b+'</b><button class="btn" data-tc="'+k+'" aria-label="Опублікувати у Вайбер">📤 Вайбер</button><button class="btn sec" data-te="'+k+'" aria-label="Редагувати">✏️</button></div>')+'</div>'};
const card=(g,L)=>L.length?'<div class="card tpc"><div class="tph">'+TPN[g]+'</div>'+L.map(row).join('')+'</div>':'';
const blk=F=>['m','d','n','wk'].map(g=>card(g,TPL.filter(x=>tpGr(x[0])===g&&F(x)).map(x=>({k:x[0],t:x[1].replace(/^[^·]*·\s*/,'').replace(/^./,c=>c.toUpperCase())})))).join('');
$('#tl').innerHTML='<div class="tpg">'+TPG.map(([k,l])=>'<button data-tb="'+k+'"'+(tpB===k?' class="on"':'')+'>'+l+'</button>').join('')+'</div>'
+(tpB==='own'?(card('own',S.ctpl.map(c=>({k:c.k,t:c.t,own:1})))||'<div class="empty" style="margin:0 4px">Своїх текстів ще немає.</div>')+'<button class="btn sec full" data-ta="1">➕ Додати свій текст</button>'
:blk(x=>tpGr(x[0])===tpB||tpB===cur&&tpGr(x[0])==='wk'&&ok(x)))
+'<div class="pr" style="margin:0 4px">📤 — покаже, куди піде (лише канал твоєї зміни), і дасть поправити перед публікацією. ✏️ — змінити текст назавжди.</div>'}
$('#tl').addEventListener('input',e=>{const t=e.target,k=t.dataset.tk||t.dataset.tt;if(!k)return;const c=ctOf(k);
if(t.dataset.tt){if(c)c.t=t.value.slice(0,80)}else if(c)c.x=t.value;else S.tpl[k]=t.value;save()});
$('#tl').onclick=e=>{const b=e.target.closest('button');if(!b)return;
if(b.dataset.tb){const c=tpE&&ctOf(tpE);if(c&&!c.t.trim()&&!c.x.trim()){S.ctpl=S.ctpl.filter(y=>y!==c);save()}tpB=b.dataset.tb;tpE='';rtpl();return}
if(b.dataset.tc){const tx=tplT(b.dataset.tc);if(!tx.trim())return;LW.pub(tx,td()+'|tpl|'+b.dataset.tc);return}
if(b.dataset.ta){const k='c'+Date.now().toString(36);S.ctpl.push({k,t:'',x:''});save();tpE=k;rtpl();const t=$('#tl .tpt');if(t)t.focus();return}
if(b.dataset.te!==undefined){const c=tpE&&ctOf(tpE);if(c&&!c.t.trim()&&!c.x.trim()){S.ctpl=S.ctpl.filter(y=>y!==c);save()}
tpE=b.dataset.te;rtpl();const t=$('#tl .tpa');if(t&&tpE){t.focus();t.setSelectionRange(t.value.length,t.value.length)}return}
if(b.dataset.td){const c=ctOf(b.dataset.td);if(c&&(c.t.trim()||c.x.trim())&&!confirm('Видалити текст «'+(c.t||'без заголовка')+'»?'))return;S.ctpl=S.ctpl.filter(y=>y.k!==b.dataset.td);save();tpE='';rtpl();return}
if(b.dataset.tr){delete S.tpl[b.dataset.tr];save();rtpl()}};
/* Блоки повідомлень: Ранок / Полуднівка / Нічна / До 12 / 12 до нічної / Вікенд — кожен зі своїм текстом */
const MTO=['m','d','n','e','p','q','f','wd','wn','ud','un'],MTL={m:'Ранок',d:'Полуднівка',n:'Нічна',e:'До 12',p:'12 до нічної',q:'12 до полуд.',f:'Після полуд.',wd:'Сб ранок',wn:'Сб ніч',ud:'Нд ранок',un:'Нд ніч'};
let gmtSel='';
function gmts(){const T=new Set(gpl().filter(h=>h.names.length).map(h=>h.t));if(gd)T.add(gd.t);return MTO.filter(t=>T.has(t))}
function gmtCur(){const a=gmts();return a.includes(gmtSel)?gmtSel:gd&&a.includes(gd.t)?gd.t:a[0]||'m'}
function rgm(top){
const b=$('#gm');b.hidden=!gd;if(!gd)return;
const o=b.firstChild?b.firstChild.scrollTop:0,D=S.gen.d,L=S.gen.sh,last=L.length-1,ed=gd.ei!==undefined,all0=gall(D,gd.side,gd.s?ms(gd.s):null),tk=gtaken(),ppl=all0.filter(p=>!tk.has(p.key)),hid=all0.length-ppl.length,own=ppl.filter(p=>p.side===gd.side),oth=ppl.filter(p=>p.side!==gd.side&&p.side),wkp=ppl.filter(p=>!p.side),os=gd.side==='z'?'w':'z';
const dis=p=>p.off||noMo(p,gd.t),hard=p=>noMo(p,gd.t);
const wkm=isWkT(gd.t),bt=shOf(D,gd.side),mts=gmts(),mt=gmtCur();
const mk=D.slice(0,7),SM=wstats(mk),DVm=dvAll(mk),cand=ppl.filter(p=>!dis(p)),avg=cand.length?cand.reduce((a,p)=>a+((SM[p.key]||{h:0}).h),0)/cand.length:0;
const hl=p=>!dis(p)&&((DVm[p.key]||[]).length>0||((SM[p.key]||{h:0}).h<avg-0.01));
const chp=p=>{const on=gd.pin.includes(p.key)&&!dis(p);return '<button class="gp'+(on?' on':'')+(bwk(p.key)?' wk':'')+(!on&&!bwk(p.key)&&hl(p)?' hl':'')+(dis(p)?' x':'')+'" data-gk="'+esc(p.key)+'"'+(hard(p)?' disabled':'')+'>'+(gd.cf==='o:'+p.key?'⚠ Точно викликати? '+esc(p.name)+' — '+(p.mg?'він на магазині ('+esc(p.mg)+')':p.lvt?'вже пішов о '+esc(p.lvt):p.off?'вихідний':'−'+p.oh+' год від координатора')+' · тапни ще раз':esc(p.name)+(p.mg&&p.off?' · 🏪 '+esc(p.mg):p.lvt&&p.off?' · 🏠 пішов о '+esc(p.lvt):p.off?' · 🚫 вихідний':p.oh?' · −'+p.oh+' год':p.ovl?' · ✓ '+esc(p.ovl):'')+wkB(p.key)+(paOf(p.key)?' 👥':'')+(p.lider?' · Lider':'')+(p.mo?' · ранкові':'')+' · '+f((SM[p.key]||{h:0}).h)+' год')+'</button>'};
const chips=own.length?own.map(chp).join(''):'<div class="empty">'+(hid?'Усіх уже вибрано':'У цій стороні немає працівників')+'</div>';
const chipsO=oth.map(chp).join(''),chipsW=wkp.map(chp).join('');
const cnt=gd.pin.filter(k=>ppl.some(p=>p.key===k&&!dis(p))).length;
const leg='<div class="pr"><span style="color:var(--ac)">●</span> Оранжеве — варто викликати: менше годин за місяць, ніж у середньому, або є відоволовування.'+(hid?' Приховано '+hid+': вже вибрані на іншу сторону чи зміну.':'')+'</div>';
const cards=L.map((h,i)=>'<div class="card"><h2>'+(isWkT(h.t)?'🔵 ':SIDE[h.side].e+' '+SIDE[h.side].s+' · ')+esc(SHN[h.t])+' '+tl(h.s)+'-'+tl(h.e)+'<span class="hb">'+h.names.length+(((S.gen.ord||{})[h.side])?' з '+S.gen.ord[h.side]:'')+'</span></h2>'+(()=>{let iw=false;return nl(h).filter(Boolean).map(x=>{const hd=!/^\d+\. /.test(x);if(hd)iw=true;return '<div class="it" style="padding:7px 0"><div'+(hd?' class="wkt"':iw?' class="wkn"':'')+'>'+esc(x)+'</div></div>'}).join('')})()+(h.offp.length?'<div class="empty rd">Вихідний, не додано: '+h.offp.map(esc).join(', ')+'</div>':'')+((()=>{const z=(h.keys||[]).map(k=>zapOn(D,k)).filter(Boolean);return z.length?'<div class="empty rd">🏪 Цього дня на магазині: '+z.map(x=>esc(x.n)+' ('+esc(x.g)+')').join(', ')+' — тапни ↻ або ✎, щоб прибрати</div>':''})())+(h.mop&&h.mop.length?'<div class="empty rd">Тільки ранкові, не додано: '+h.mop.map(esc).join(', ')+'</div>':'')+'<div class="cb2"><button class="btn" style="flex:1" data-gc="'+i+'">📤 Опублікувати у Вайбер</button><button class="btn sec" data-ge="'+i+'">✎</button>'+(i===last?'<button class="btn sec" data-gr>↻</button><button class="btn sec" data-gd>×</button>':'')+'</div></div>').join('');
b.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">Зміна · '+fd(D)+'</b><button data-gx>×</button></div>'+cards
+'<h3>'+(ed?'Редагувати зміну':L.length?'Ще одна зміна':'Нова зміна')+'</h3>'
+(wkm?'<div class="sg">'+WKT.map(t=>'<button data-gt="'+t+'"'+(gd.t===t?' class="on"':'')+'>'+(wkDay(t)==='s'?'Сб':'Нд')+' '+(t[1]==='d'?'☀️ ранок':'🌙 ніч')+'</button>').join('')+'</div><div class="pr">🔵 Вікенд '+fd(wkSat(D))+'–'+fd(wdAdd(wkSat(D),1))+' · '+esc(SHN[gd.t])+' '+gd.s+'–'+gd.e+'. Сторона не потрібна — один список.</div>'
:'<div class="sg">'+['z','w'].map(s=>'<button data-gs="'+s+'"'+(gd.side===s?' class="on"':'')+'>'+SIDE[s].e+' '+SIDE[s].s+' · '+SIDE[s].k+'</button>').join('')+'</div>'
+'<div class="sg">'+[...new Set([ROT.includes(gd.t)?gd.t:bt,...(bt==='d'?['q','f']:['e','p']),gd.t])].map(t=>'<button data-gt="'+t+'"'+(gd.t===t?' class="on"':'')+'>'+(ROT.includes(t)||t==='q'||t==='f'?SHN[t]+' · '+tl(TM[gd.side][t][0])+'–'+tl(TM[gd.side][t][1]):SHN[t])+'</button>').join('')+'</div>')
+'<div class="row"><div style="flex:1"><label>Початок</label><input type="time" id="gs" value="'+gd.s+'"></div><div style="flex:1"><label>Кінець</label><input type="time" id="ge" value="'+gd.e+'"></div></div>'
+'<label style="margin-top:6px">Кого викликати · відмічено '+cnt+'</label><div class="row"><button class="btn sec" style="flex:1" data-gall>Усіх доступних</button><button class="btn sec" style="flex:1" data-gnone>Очистити</button></div>'+leg+(wkm?(wkp.length?'<label>🔵 Вікенд WA/WB</label><div class="chips">'+chipsW+'</div>':'')+'<label>'+SIDE[gd.side].e+' '+SIDE[gd.side].k+'</label><div class="chips">'+chips+'</div>'+(oth.length?'<label>'+SIDE[os].e+' '+SIDE[os].k+'</label><div class="chips">'+chipsO+'</div>':''):'<label>'+SIDE[gd.side].e+' Своя сторона · '+SIDE[gd.side].k+'</label><div class="chips">'+chips+'</div>'+(oth.length?'<label>'+SIDE[os].e+' З іншої сторони · '+SIDE[os].k+'</label><div class="chips">'+chipsO+'</div>':'')+(wkp.length?'<label>🔵 Вікенд WA/WB · спільні для змін A, B, C</label><div class="chips">'+chipsW+'</div>':''))
+(()=>{const T=gd.side==='w'&&gd.t==='m'?bufTk(D):[];return T.length?'<label>🏪 Забрав магазин · '+T.length+'</label><div class="chips">'+T.map(x=>'<span class="gp" style="opacity:.6;text-decoration:line-through">'+esc(x.n)+'</span>').join('')+'</div><div class="pr">'+T.map(x=>esc(x.n)+' → '+esc(x.tk)+(x.why?' · '+esc(x.why):'')).join('<br>')+'</div>':''})()
+(()=>{const B=bufOf(gd.side,gd.t,D);return B.length?'<label>🔒 З магазину (буфор / kara -mag) · '+B.length+'</label><div class="chips">'+B.map(x=>'<span class="gp on bf">🔒 '+esc(x)+'</span>').join('')+'</div><div class="pr">Магазин відправив їх на червону сторону — вони додаються в цю зміну автоматично, забрати не можна.</div>':''})()
+'<label>Ім’я та прізвище вручну (через кому)</label><input type="text" id="gman" value="'+esc(gd.man)+'" placeholder="Напр. Ivanov Petro">'
+'<button class="btn full" data-go style="margin-top:12px">'+(ed?'Зберегти':'Згенерувати')+'</button>'
+'<h3 style="margin-top:16px">Повідомлення</h3>'+(mts.length>1?'<div class="sg mtb">'+mts.map(t=>'<button data-gmt="'+t+'"'+(mt===t?' class="on"':'')+'>'+MTL[t]+'</button>').join('')+'</div>':'')+'<div class="msg" id="gpv">'+esc(gmsg(gpl(),mt)||'Вибери людей — тут з’явиться повідомлення')+'</div>'
+'<div class="row"><button class="btn" style="flex:1" data-gca>📤 Опублікувати у Вайбер'+(mts.length>1?' · '+MTL[mt]:'')+'</button>'+(L.length?'<button class="btn sec" style="flex:1;color:var(--rd)" data-gz>Почати заново</button>':'')+'</div>'
+(gnext(gd.t).length?'<h3 style="margin-top:16px">Далі в групу · 12 год</h3><div class="pr">Після списку скинь питання, хто хоче на 12-годинну зміну.</div>'+gnext(gd.t).map(k=>'<button class="btn sec full" style="margin-top:8px" data-gq="'+k+'">'+esc(TPL.find(x=>x[0]===k)[1])+'</button>').join(''):'')+(wkm?'':trUI())+'</div>';
b.firstChild.scrollTop=top?0:o;
}
/* Блок «Перехід на іншу сторону» у генераторі */
function trSt(){const T=S.gen.tr=S.gen.tr||{f:'z',t:'',k:null,m:''};
if(T.k===null){const A=trAuto(gpl()).filter(x=>x.fr===T.f);T.k=[...new Set(A.flatMap(x=>x.k))]}return T}
const trTy=()=>{const t=gtype();return t==='e'||t==='m'?'e':t==='f'?'f':t==='q'||t==='d'?'d':'n'};
const trTime=T=>T.t||TM[oSd(T.f)][trTy()][0];
function trCand(T){const D=S.gen.d,seen=new Set(),out=[];
S.gen.sh.filter(h=>h.side===T.f).forEach(h=>h.keys.forEach((k,j)=>{if(!seen.has(k)){seen.add(k);out.push({key:k,name:h.names[j].replace(/ -Lider$/,''),today:1})}}));
gpeople(D).filter(p=>p.side===T.f&&!p.off&&!seen.has(p.key)).forEach(p=>{seen.add(p.key);out.push({key:p.key,name:p.name})});return out}
/* Перехід вручну: хто вже працює — «переходять», хто не працював — «на роботу виходять» */
function trMsg(T){const tm=trTime(T),M=duty(ms(tm),''),C=trCand(T),go=[],nw=[];
T.k.forEach(k=>{const c=C.find(c=>c.key===k);if(!c)return;(dOf(M,k,c.name)!==undefined?go:nw).push(c.name)});
T.m.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean).forEach(x=>(dOf(M,'',x)!==undefined?go:nw).push(x));
const to=oSd(T.f),o=[];if(go.length)o.push(trText(T.f,tm,go));
if(nw.length)o.push(bi('О '+hmf(ms(tm))+' на '+SDL[to][1]+' '+SIDE[to].e+' на роботу '+plV(nw,'виходить','виходять')+':','O '+hmf(ms(tm))+' na '+SDLp[to][1]+' '+SIDE[to].e+' do pracy '+plV(nw,'przychodzi','przychodzą')+':')+'\n\n'+numL(nw).join('\n'));return o.join('\n\n')}
function trUI(){if(!trOn)return '<button class="btn sec full" style="margin-top:12px" data-tro>↔ Перехід на іншу сторону</button>';
const T=trSt(),C=trCand(T),tdy=C.filter(c=>c.today),rest=C.filter(c=>!c.today),ch=c=>'<button class="gp'+(T.k.includes(c.key)?' on':'')+'" data-trk="'+esc(c.key)+'">'+esc(c.name)+(paOf(c.key)?' 👥':'')+wkB(c.key)+'</button>';
return '<h3 style="margin-top:16px">↔ Перехід на іншу сторону</h3><div class="pr">Хто залишається або виходить на 12 год і переходить на іншу сторону.</div>'
+'<div class="sg">'+['z','w'].map(f=>'<button data-trf="'+f+'"'+(T.f===f?' class="on"':'')+'>З '+SIDE[f].e+' на '+SIDE[oSd(f)].e+'</button>').join('')+'</div>'
+'<label>О котрій переходять</label><input type="time" id="trt" value="'+trTime(T)+'">'
+(tdy.length?'<label>Сьогодні на '+SDL[T.f][0]+' '+SIDE[T.f].e+'</label><div class="chips">'+tdy.map(ch).join('')+'</div>':'')
+(rest.length?'<label>'+(tdy.length?'Інші з ':'Працівники: ')+SDG[T.f]+'</label><div class="chips">'+rest.map(ch).join('')+'</div>':'')
+'<label>Ім’я та прізвище вручну (через кому)</label><input type="text" id="trm" value="'+esc(T.m)+'" placeholder="Напр. Ivanov Petro">'
+'<div class="msg" id="trp" style="margin-top:10px">'+esc(trMsg(T)||'Вибери, хто переходить')+'</div>'
+'<div class="row"><button class="btn" style="flex:1" data-trc>📤 Опублікувати у Вайбер</button><button class="btn sec" data-trx>Сховати</button></div>'}
let trOn=false;
$('#genwk').onclick=()=>{$('#gen').onclick();if(!gd)return;gd.side='z';gd.t='wd';const T=TM.z.wd;gd.s=T[0];gd.e=T[1];gd.pin=[];gmtSel='wd';rgm(true)};
$('#gen').onclick=()=>{const D=$('#wd').value||td();if(dago(S.gen.c)>=2)S.gen={d:'',c:td(),sh:[]};if(S.gen.d!==D){if(S.gen.d&&S.gen.sh.length)S.gh[S.gen.d]=S.gen;S.gen=S.gh[D]||{d:D,c:td(),sh:[]};delete S.gh[D];save()}gd=gdraft();rgm(true);bufLoad()};
['input','change'].forEach(ev=>$('#gm').addEventListener(ev,e=>{if(!gd)return;const i=e.target.id,v=e.target.value;if(i==='gs')gd.s=v;else if(i==='ge')gd.e=v;else if(i==='trt'||i==='trm'){const T=trSt();if(i==='trt')T.t=v;else T.m=v;save();const q=$('#trp');if(q)q.textContent=trMsg(T)||'Вибери, хто переходить';return}else if(i==='gman')gd.man=v;else if(i==='gord'){S.gen.ord=S.gen.ord||{};S.gen.ord[gd.side]=Math.max(0,parseInt(v)||0);save()}gsaveDraft();const pv=$('#gpv');if(pv)pv.textContent=gmsg(gpl(),gmtCur())||'Вибери людей — тут з’явиться повідомлення'}));
$('#gm').onclick=e=>{
const t=e.target,b=t.closest('button');
if(!b){if(!t.closest('.sh')){gd=null;rgm();rhome()}return}
const a=n=>b.hasAttribute('data-'+n),L=S.gen.sh,D=S.gen.d,tk=gtaken();let top=false;
if(a('gx')){gd=null;rgm();rhome();return}
if(a('gc')||a('gca')){
/* картка — текст саме її типу зміни; нижня кнопка — вибраного блоку */
const ty=a('gc')?(L[+b.dataset.gc]||{}).t:gmtCur(),gi=a('gc')?+b.dataset.gc:-1;
const keepT=gd?gd.t:'';gflush();gnotes();rn();
const txt=gmsg(L,ty);
if(gd&&gd.ei===undefined){gd=gdraft();if(keepT&&gd.t!==keepT&&!(S.gen.dr||{})[gd.side]){const T=TM[gd.side][keepT];gd.t=keepT;gd.s=T[0];gd.e=T[1];gd.pin=gpre(gd.side,keepT)}}
gmtSel=ty;rgm();
const nb=(gi>=0&&$('#gm [data-gc="'+gi+'"]'))||$('#gm [data-gca]')||b,lab=nb.textContent;
if(!txt){nb.textContent='Спочатку вибери людей';setTimeout(()=>{nb.textContent=lab},1800);return}
LW.pub(txt,(D||td())+'|'+ty);return}
if(a('gmt')){gmtSel=b.dataset.gmt;rgm();return}
if(a('tro')){trOn=true;trSt();rgm();setTimeout(()=>{const x=$('#trp');if(x)x.scrollIntoView({block:'center',behavior:'smooth'})},50);return}
if(a('trx')){trOn=false;rgm();return}
if(a('trf')){const T=trSt();if(T.f!==b.dataset.trf){T.f=b.dataset.trf;T.t='';T.k=null;trSt()}save();rgm();return}
if(a('trk')){const T=trSt(),k=b.dataset.trk,i=T.k.indexOf(k);if(i<0){T.k.push(k);const q=paOf(k);if(q&&!T.k.includes(q)&&trCand(T).some(c=>c.key===q)){T.k.push(q);LW.toast('👥 Разом з парою')}}else T.k.splice(i,1);save();rgm();return}
if(a('trc')){const T=trSt(),tx=trMsg(T);if(!tx){b.textContent='Спочатку вибери людей';setTimeout(()=>{b.textContent='📤 Опублікувати у Вайбер'},1800);return}LW.pub(tx,(S.gen.d||td())+'|tr|'+T.f);return}
if(a('gq')){const tx=tplT(b.dataset.gq);LW.pub(tx,td()+'|tpl|'+b.dataset.gq);return}
if(a('gk')){const k=b.dataset.gk,i=gd.pin.indexOf(k),P0=gall(D,gd.side,gd.s?ms(gd.s):null).find(p=>p.key===k),pcf=gd.cf;gd.cf=null;
if(i<0&&P0&&(P0.off||ohX(P0.oh,durH(gd.s,gd.e)))){if(pcf!=='o:'+k){gd.cf='o:'+k;rgm();return}S.gen.ov=[...new Set([...(S.gen.ov||[]),k])];save()}
if(i>=0&&S.gen.ov&&S.gen.ov.includes(k)){S.gen.ov=S.gen.ov.filter(x=>x!==k);save()}
if(i<0){gd.pin.push(k);const q=paOf(k),pp=q&&gall(D,gd.side,gd.s?ms(gd.s):null).find(p=>p.key===q);if(pp&&!gd.pin.includes(q)&&!tk.has(q)&&!pp.off&&!noMo(pp,gd.t)){gd.pin.push(q);LW.toast('👥 Разом з парою: '+pp.name)}}else gd.pin.splice(i,1)}
else if(a('gs')){
/* Тип зміни (напр. «До 12 год») зберігається при перемиканні 🟩/🟥 */
const t0=gd.t,sd=b.dataset.gs;
if(gd.ei!==undefined){gd.side=sd;const T=TM[sd][t0];gd.s=T[0];gd.e=T[1];gd.pin=[]}
else{gsaveDraft();S.gen.ds=sd;let g=gdraft(sd);if(g.t!==t0){const T=TM[sd][t0];g={side:sd,t:t0,s:T[0],e:T[1],pin:gpre(sd,t0),man:''}}gd=g}}
else if(a('gt')){gd.t=b.dataset.gt;if(isWkT(gd.t))gd.side='z';gmtSel=gd.t;const T=TM[gd.side][gd.t];gd.s=T[0];gd.e=T[1];if(gd.ei===undefined){const pre=gpre(gd.side,gd.t);if(pre.length)gd.pin=pre}}
else if(a('gall')){gd.pin=[...new Set(gpeople(D,gd.s?ms(gd.s):null).filter(p=>p.side===gd.side&&!p.off&&!noMo(p,gd.t)&&!tk.has(p.key)).map(p=>p.key))]}
else if(a('gnone')){gd.pin=[]}
else if(a('ge')){const h=L[+b.dataset.ge];gd={side:h.side,t:h.t,s:h.s,e:h.e,pin:h.par.pin.slice(),man:h.par.man,ei:+b.dataset.ge};top=true}
else if(a('go')&&gd.ei!==undefined){if(!gd.s||!gd.e)return;const g=gbuild({side:gd.side,t:gd.t,s:gd.s,e:gd.e,pin:gd.pin.filter(k=>!tk.has(k)),man:gd.man},D);if(!g.names.length)return;L[gd.ei]=g;gnotes();rn();gd=gdraft();top=true}
else if(a('go')){if(!gd.s||!gd.e)return;const n0=L.length,pt=gd.t;gflush();if(L.length===n0)return;gnotes();rn();gd=gdraft();if(gd.t!==pt&&!(S.gen.dr||{})[gd.side]){const T=TM[gd.side][pt];gd.t=pt;gd.s=T[0];gd.e=T[1];gd.pin=gpre(gd.side,pt)}top=true}
else if(a('gr')){const o=L[L.length-1],g=gbuild(o.par,D);L[L.length-1]=g;gnotes();rn();gd=gdraft()}
else if(a('gd')){L.pop();gnotes();rn();gd=gdraft();top=true}
else if(a('gz')){S.gen.sh=[];gnotes();rn();S.gen={d:D,c:td(),sh:[]};save();gd=gdraft();top=true}
gsaveDraft();rgm(top);
};
/* Здача речей — спільна вкладка (LW.ret у boot.js) */
LW.ret.init((key,got,gone)=>{if(gone&&wfind(key)){if(wk===key)wk=null;delW(key)}if(got.includes('v')&&S.vest)delete S.vest[key];if(got.includes('k')&&S.ky)delete S.ky[key];if(got.includes('s')&&(S.bhp||{})[key])delete S.bhp[key].pc;save();rw()});
/* Остання зміна */
function nfShow(gone,soon){
const b=$('#nf');
if(!gone.length&&!soon.length){b.hidden=true;return}
const w=['Сьогодні остання зміна','Завтра остання зміна','Через 2 дні остання зміна'];
b.hidden=false;
b.innerHTML='<div class="sh"><h3>Нагадування</h3>'
+(soon.length?'<label>Скоро закінчується умова</label>'+soon.map(x=>'<div class="it"><div><b>'+esc(x.n)+'</b><small>'+w[x.l]+' · '+fd(x.d)+'</small></div></div>').join(''):'')
+(gone.length?'<label style="margin-top:12px">Видалено зі списку</label>'+gone.map(x=>'<div class="it"><div><b>'+esc(x.n)+'</b><small>остання зміна була '+fd(x.d)+'</small></div></div>').join(''):'')
+'<button class="btn full" style="margin-top:14px" data-nf>Зрозуміло</button></div>';
}
$('#nf').onclick=e=>{if(e.target.closest('[data-nf]')||!e.target.closest('.sh'))$('#nf').hidden=true};
function lsCheck(){
const T=td(),gone=[],soon=[];
Object.keys(S.ls).forEach(k=>{
const d=S.ls[k],w=wfind(k);
if(!w){delete S.ls[k];return}
if(d<T){gone.push({n:w.name,d});delW(k)}
else{const n=Math.round((dd(d)-dd(T))/DAY);if(n<=2)soon.push({n:w.name,d,l:n})}
});
if(gone.length)save();
nfShow(gone,soon);
}

/* Головна: сьогодні, завтра, попередження */
function dayStat(D){const R={};
S.n.filter(n=>nd(n)===D).forEach(n=>{let sd=noteSide(n);
pn(n).forEach(r=>{if(r.k==='h')sd=sideOfH(r.x)||noteSide(n);else if(r.k==='i'&&sd){const o=R[sd]=R[sd]||{t:0,c:0,a:0};o.t++;if(n.c[r.key])o.c++;else if((n.a||{})[r.key])o.a++}})});
return R}
function hwarn(){
const T=td(),N=wdAdd(T,1),W=[];
if(monOf(N)!==monOf(T))W.push('З завтра нова ротація: '+['z','w'].map(s=>SIDE[s].e+' '+SHN[shOf(N,s)]).join(' · '));
if(!['z','w'].some(s=>shOf(N,s)==='m')){const seen=new Set(),nm=[];gpeople(N).forEach(p=>{if(p.mo&&!p.off&&!seen.has(p.key)){seen.add(p.key);nm.push(p.name)}});
if(nm.length)W.push(nm.join(', ')+': завтра немає ранкової зміни, а працює тільки в ранкові')}
Object.keys(S.ls||{}).sort().forEach(k=>{const l=S.ls[k];if(l&&l>=T&&l<=wdAdd(T,3)){const w=wfind(k),n=Math.round((dd(l)-dd(T))/DAY);W.push((w?w.name:k)+': остання зміна '+fd(l)+(n===0?' (сьогодні)':n===1?' (завтра)':' (через '+n+' дн.)'))}});
return W}
function rhome0(){
const T=td(),ST=dayStat(T),W=hwarn();
const dl=D=>dd(D).toLocaleDateString('uk-UA',{weekday:'long',day:'numeric',month:'long'});
const hd=(s,t,x)=>'<div class="srh">'+SIDE[s].e+' <b>'+SIDE[s].k+'</b><span class="hb '+s+'">'+esc(rng(s,t))+'</span></div>'+x;
let h=W.length?'<div class="card warn"><h2>⚠ Увага<span class="hb">'+W.length+'</span></h2>'+W.map(x=>'<div class="it" style="padding:7px 0"><div>'+esc(x)+'</div></div>').join('')+'</div>':'';
h+='<div class="card"><h2>Сьогодні<span class="hb">'+esc(dl(T))+'</span></h2>'+['z','w'].map(s=>{const o=ST[s],rest=o?o.t-o.c-o.a:0;
return '<div class="sr '+s+'">'+hd(s,shOf(T,s),o?'<div class="grid"><div><b>'+o.t+'</b>вписано</div><div><b>'+o.c+'</b>прийшли</div><div><b'+(o.a?' class="rd"':'')+'>'+o.a+'</b>не прийшли</div></div><div class="pr"'+(rest?' style="color:var(--yl)"':'')+'>'+(rest?'Ще не відмічено: '+rest:'Усіх відмічено')+'</div>':'<div class="empty">Списку на сьогодні немає</div>')+'</div>'}).join('')+'<button class="btn sec full" data-rot style="margin-top:10px">Змінити поточну зміну</button></div>';
$('#hm0').innerHTML=h;
}
$('#hm0').onclick=e=>{if(e.target.closest('[data-rot]')){md={t:'rot',d:td()};rmd()}};
let hsel=new Set();
/* Люди, відмічені у впущанні цього дня («прийшов» або «не прийшов») — недоступні */
function markedOn(D){const R=new Set();
S.n.filter(n=>nd(n)===D).forEach(n=>{const A=n.a||{};pn(n).forEach(r=>{if(r.k==='i'&&(n.c[r.key]||A[r.key]))R.add(cano(pw(r.x).key))})});
return R}
function havail(D){const mk=markedOn(D),seen=new Set(),out=[];
gpeople(D).forEach(p=>{if(seen.has(p.key)||p.off||(p.mo&&shOf(D,p.side)!=='m')||mk.has(cano(p.key)))return;seen.add(p.key);out.push(p)});
return out.sort((a,b)=>(a.side===b.side?0:a.side==='z'?-1:1))}
function rhome(){rhome0();
const D=$('#hdt').value||td(),SMh=wstats(D.slice(0,7)),hh=p=>' · '+f((SMh[p.key]||{h:0}).h)+' год';
const av=havail(D);[...hsel].forEach(k=>{if(!av.some(p=>p.key===k))hsel.delete(k)});
const nz=av.filter(p=>p.side==='z').length,nw=av.filter(p=>p.side==='w').length;
$('#hm').innerHTML='<div class="card"><h2>Доступні<span class="hb">'+av.length+'</span><span class="hb z">🟩 '+nz+'</span><span class="hb w">🟥 '+nw+'</span></h2><div class="pr">На '+esc(fd(D))+' · 🟩 '+esc(rng('z',shOf(D,'z')))+' · 🟥 '+esc(rng('w',shOf(D,'w')))+'</div>'
+(av.length?'<div class="pr">Тапни людей, яких хочеш скинути лідеру. Без вибору копіюються всі.</div><div class="chips">'+av.map(p=>'<button class="gp s'+p.side+(hsel.has(p.key)?' on':'')+'" data-hk="'+esc(p.key)+'">'+esc(p.name)+(wkB(p.key))+hh(p)+'</button>').join('')+'</div><button class="btn full" data-hcp>'+(hsel.size?'Скопіювати вибраних · '+hsel.size:'Скопіювати всіх · '+av.length)+'</button>':'<div class="empty">Немає доступних</div>')+'</div>';
}
$('#hm').onclick=e=>{const b=e.target.closest('button');if(!b)return;
if(b.hasAttribute('data-hk')){const k=b.dataset.hk;if(hsel.has(k))hsel.delete(k);else hsel.add(k);rhome();return}
if(b.hasAttribute('data-hcp')){const av=havail($('#hdt').value||td()),pick=hsel.size?av.filter(p=>hsel.has(p.key)):av;
if(!pick.length)return;cpBtn(b,pick.map((p,i)=>(i+1)+'. '+p.name).join('\n'),b.textContent)}};
$('#hdt').onchange=()=>{hsel.clear();rhome()};
$('#htd').onclick=()=>{$('#hdt').value=td();hsel.clear();rhome()};
if(!$('#hdt').value)$('#hdt').value=td();
lsCheck();
rhome();rn();rw();bufLoad();
