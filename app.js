const $=s=>document.querySelector(s);
let S={rate:0,e:[],n:[]};
try{const r=localStorage.getItem(LW.key);if(r)S=Object.assign(S,JSON.parse(r))}catch(e){}
if(typeof S.w!=='string')S.w='';
S.n=S.n||[];S.e=S.e||[];S.o=S.o||{};S.ad=S.ad||{};S.ky=S.ky||{};S.eje=S.eje||{};
S.vest=S.vest||{};
const save=()=>{zdUpd();zhUpd();try{localStorage.setItem(LW.key,JSON.stringify(S))}catch(e){};LW.push(S)};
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
$('#dt').value=td();$('#rate').value=S.rate||'';
$('#wd').value=td();let wdAuto=true;$('#wd').addEventListener('change',()=>{wdAuto=false});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&wdAuto&&$('#wd').value!==td()){$('#wd').value=td();if(typeof rw==='function')rw()}});
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));
window.scrollTo(0,0);
});

/* Мої години */
const CALI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
const open={};
$('#rate').oninput=e=>{S.rate=parseFloat(e.target.value)||0;save();rh()};
$('#off').onchange=e=>{$('#hr').disabled=e.target.checked};
$('#add').onclick=()=>{
const d=$('#dt').value,off=$('#off').checked,h=parseFloat($('#hr').value);
if(!d||(!off&&!(h>0)))return;
S.e.push({id:Date.now(),d,h:off?0:h,off,me:S.me||''});save();open[d.slice(0,7)]=1;
$('#hr').value='12';$('#off').checked=false;$('#hr').disabled=false;rh();
};
$('#qb').onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;const q=b.dataset.q;$('#off').checked=q==='off';$('#hr').disabled=false;if(q!=='off')$('#hr').value=q;$('#add').click();const t=b.textContent;b.textContent='✓';setTimeout(()=>{b.textContent=t},900)};
const mine=e=>!S.me||(e.me||'')===S.me;
function rh(){
const ms=[...new Set([cm,...S.e.map(e=>e.d.slice(0,7)),...(S.me?S.n.map(n=>nd(n).slice(0,7)):[])])].sort().reverse();
$('#ml').innerHTML=ms.map(m=>{
const oth=S.me?S.e.filter(e=>e.d.slice(0,7)===m&&!mine(e)):[],man=S.e.filter(e=>e.d.slice(0,7)===m&&mine(e)),mds=new Set(man.map(e=>e.d)),AE=autoE(m),AM={};AE.forEach(a=>AM[a.d]=a);const L=man.concat(AE.filter(a=>!mds.has(a.d))).sort((a,b)=>b.d.localeCompare(a.d)||(typeof a.id==='number'&&typeof b.id==='number'?b.id-a.id:0));
/* ручні записи, які розходяться з впущанням (ручний запис має пріоритет) */
const MH={};man.forEach(e=>{MH[e.d]=MH[e.d]||{h:0,off:true};MH[e.d].h+=e.h;if(!e.off)MH[e.d].off=false});
const CF=Object.keys(MH).filter(d=>AM[d]&&(AM[d].off!==MH[d].off||Math.abs(AM[d].h-MH[d].h)>.01)),cfM=CF.reduce((x,d)=>x+MH[d].h,0),cfA=CF.reduce((x,d)=>x+AM[d].h,0);
const hrs=L.reduce((s,e)=>s+e.h,0),o=open[m];
const dw=new Set(L.filter(e=>!e.off).map(e=>e.d)).size,dof=new Set(L.filter(e=>e.off).map(e=>e.d)).size;
let b='';
if(o){
b='<div class="grid"><div><b>'+f(hrs)+'</b>годин</div><div><b>'+dw+'</b>робочих днів</div><div><b>'+dof+'</b>вихідних</div></div>'
+(oth.length?'<div class="empty rd" style="text-align:left;margin-top:10px">⚠ '+oth.length+' ручн. '+(oth.length===1?'запис':'записів')+' ('+f(oth.reduce((x,e)=>x+e.h,0))+' год) '+(oth.some(e=>e.me)?'іншої людини або ':'')+'без прив’язки до людини — <b>не враховані</b> в «Мої години» для '+esc((wfind(S.me)||{name:S.me}).name)+'.<div class="row" style="margin-top:8px"><button class="btn sec" style="flex:1" data-ubd="'+m+'">Це мої — врахувати</button><button class="btn sec" style="flex:1;color:var(--rd)" data-udl="'+m+'">Видалити</button></div></div>':'')
+(CF.length?'<div class="empty rd" style="text-align:left;margin-top:10px">⚠ '+CF.length+' '+(CF.length===1?'день вписано':'дн. вписано')+' вручну інакше, ніж у впущанні'+(S.me&&wfind(S.me)?' ('+esc(wfind(S.me).name)+')':'')+':<br>вручну <b>'+f(cfM)+' год</b>, у впущанні <b>'+f(cfA)+' год</b>. Ручний запис має пріоритет.<button class="btn sec full" data-uam="'+m+'" style="margin-top:8px">Взяти ці дні з впущання</button></div>':'')
+(L.length?L.map(e=>{
const dt=new Date(e.d+'T00:00').toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'});
const cf=!e.auto&&CF.includes(e.d)?AM[e.d]:null;
return '<div class="it"><div>'+dt+(e.off?'<small class="off">Вихідний'+(e.auto?' · з впущання':'')+'</small>':'<small>'+f(e.h)+' год'+(e.auto?' · з впущання':'')+'</small>')+(cf?'<small style="color:var(--rd)">⚠ у впущанні: '+(cf.off?'вихідний':f(cf.h)+' год')+' · <u data-ua="'+e.d+'" style="cursor:pointer">взяти</u></small>':'')+'</div><div class="r">'+(e.off?'':f(e.h*S.rate)+' zł')+(e.auto?'':'<button class="x" data-d="'+e.id+'">×</button>')+'</div></div>';
}).join(''):'<div class="empty">Записів поки немає</div>');
}
return '<div class="card"><div class="mt" data-m="'+m+'"><span class="mi">'+CALI+'</span><div><b>'+mlabel(m)+'</b><small>'+f(hrs)+' год</small></div><span class="e">'+f(hrs*S.rate)+' zł</span><span class="chv'+(o?' o':'')+'">›</span></div>'+b+'</div>';
}).join('');
}
$('#ml').onclick=e=>{
const ub=e.target.dataset.ubd,ul=e.target.dataset.udl;if(ub||ul){const m=ub||ul;if(ub)S.e.forEach(x=>{if(x.d.slice(0,7)===m&&!mine(x))x.me=S.me});else S.e=S.e.filter(x=>!(x.d.slice(0,7)===m&&!mine(x)));save();rh();return}
const ua=e.target.dataset.ua;if(ua){S.e=S.e.filter(x=>!(x.d===ua&&mine(x)));save();rh();return}
const um=e.target.dataset.uam;if(um){const A=new Set(autoE(um).map(a=>a.d));S.e=S.e.filter(x=>!(x.d.slice(0,7)===um&&A.has(x.d)&&mine(x)));save();rh();LW.toast&&LW.toast('✓ Години взято з впущання');return}
const d=e.target.dataset.d;
if(d){S.e=S.e.filter(x=>x.id!=d);save();rh();return}
const t=e.target.closest('.mt');if(!t)return;
open[t.dataset.m]=!open[t.dataset.m];rh();
};

/* Розбір списків */
const NUM=/^\s*(\d+)\s*[.)]\s*(.+)$/;
const hrsOf=h=>{const m=h.match(/(\d{1,2})(?::(\d{2}))?\s*[-–—]\s*(\d{1,2})(?::(\d{2}))?/);if(!m)return 0;const a=+m[1]+(+m[2]||0)/60,b=+m[3]+(+m[4]||0)/60;if(a>24||b>24)return 0;let d=b-a;if(d<=0)d+=24;return d};
const RGX=/(\d{1,2})(?::(\d{2}))?\s*[-–—]\s*(\d{1,2})(?::(\d{2}))?/;
const ST=['zwr','Skaner','pal','Fg','Продукція'];
function parse(t,st){
const out=[];let prev=false,h='',hr=0,hl='',pr=false;
t.split('\n').forEach(raw=>{
const l=raw.trim();
if(!l){out.push({k:'g'});prev=false;return}
const m=l.match(NUM);
if(m){const x=m[2].trim();out.push({k:'i',n:m[1],x,key:h+'|'+x.toLowerCase(),hh:hr,sl:hl,pr});prev=true;return}
if(prev&&!st&&l.split(/\s+/).length<=4&&!/[\d:]/.test(l)&&!/\p{Extended_Pictographic}/u.test(l)){out.push({k:'i',n:'',x:l,key:h+'|'+l.toLowerCase(),hh:hr,sl:hl,pr});return}
h=l;prev=false;pr=/продукц/i.test(l);const t2=hrsOf(l);if(t2){hr=t2;hl=l.match(RGX)[0].replace(/\s+/g,'')}out.push({k:'h',x:l,hh:t2,pr});
});
return out;
}
const DRE=/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g;
/* Фіксовані години людини: «Ivanov Petro (14-22)» */
const FXR=/\(\s*(\d{1,2}(?::\d{2})?)\s*[-–]\s*(\d{1,2}(?::\d{2})?)\s*\)/;
function pw(x){
const dates=[];
const fm=x.match(FXR),fx=fm?fm[1]+'-'+fm[2]:'';
let s=x.replace(FXR,' ').replace(DRE,(m,d,mo,y)=>{dates.push({d:+d,m:+mo,y:y?(+y<100?2000+ +y:+y):0,t:d+'.'+mo});return ' '});
const lider=/[-–—]\s*lider\b/i.test(s);
const sm=s.match(/\b(zwr|skaner|pal|fg)\b/i),st=sm?ST.find(v=>v.toLowerCase()===sm[1].toLowerCase()):'';s=s.replace(/\b(zwr|skaner|pal|fg)\b/ig,' ').replace(/[-–—]\s*lider\b/i,' ').replace(/[,;]+/g,' ').replace(/\s+/g,' ').trim();
return{name:s,lider,dates,st,fx,key:s.toLowerCase()};
}

/* Впущання */
let cur=null,ed=false,pk=null,nsy=0;
const spOf=(P,r)=>{const v=P[r.key];return v!==undefined?(v==='-'?'':v):(pw(r.x).st||(r.pr?'Продукція':''))};
const isoId=id=>iso(new Date(id));
const nd=n=>n.d||isoId(n.id);
const title=n=>{const l=n.t.split('\n').find(x=>x.trim());return l?l.trim():'Без назви'};
const stats=n=>{const it=parse(n.t).filter(r=>r.k==='i'),A=n.a||{};let c=0,a=0,h=0;it.forEach(r=>{if(n.c[r.key]){c++;h+=ah(n,r)}else if(A[r.key])a++});return{c,a,h,t:it.length}};
const note=()=>S.n.find(n=>n.id===cur);
const startOf=n=>{const m=title(n).match(RGX);return m?+m[1]:99};
const sib=D=>S.n.filter(n=>nd(n)===D).sort((a,b)=>startOf(a)-startOf(b)||a.id-b.id);
const plabel=n=>{const m=title(n).match(RGX),r=m?m[0].replace(/\s+/g,''):title(n);return isWk(n)?'Wikend '+r:r};
function rpk(){
const b=$('#pkr');b.hidden=!pk;
if(!pk)return;
if(pk.hr){b.innerHTML=hrSheet();return}
b.innerHTML='<div class="sh"><h3>Становіско</h3>'+[...ST,''].map(v=>'<button class="opt'+(v===pk.s?' on':'')+'" data-v="'+v+'">'+(v||'Без становіска')+'</button>').join('')+'</div>';
}
$('#pkr').onclick=e=>{if(e.target.closest('[data-lvo]')&&pk&&pk.hr){const k=pk.k;pk=null;rn();lvOpen(note(),k);return}const hv=e.target.closest('[data-hv]');if(hv&&pk&&pk.hr){const n=note();n.h=n.h||{};if(hv.dataset.hv==='')delete n.h[pk.k];else n.h[pk.k]=+hv.dataset.hv;save();pk=null;rn();return}
if(e.target.closest('[data-hc]')&&pk&&pk.hr){const x=parseFloat(($('#hci').value||'').replace(',','.'));if(x>=0&&x<=24){const n=note();n.h=n.h||{};n.h[pk.k]=x;save();pk=null;rn()}return}
const o=e.target.closest('[data-v]');
if(o){const n=note();n.p=n.p||{};n.p[pk.k]=o.dataset.v||'-';save()}
else if(e.target.closest('.sh'))return;
pk=null;rn();
};
const SAB=v=>v==='Skaner'?'ska':v;
/* Фактичні години (якщо працівник йшов раніше) */
function ah(n,r){const v=(n.h||{})[r.key];return v!=null?v:r.hh}
function hrBtn(n,r,d){if(!d)return '';const L=(n.l||{})[r.key];if(L)return '<button class="sp hrb" data-lvo="1" style="margin-left:0;flex:none;white-space:nowrap;text-decoration:none;padding:4px 8px;color:#ff9f0a;border-color:#ff9f0a">🏠 '+esc(L.t)+'</button>';const v=(n.h||{})[r.key],o=v!=null&&v!==r.hh;return '<button class="sp hrb'+(o?' on':'')+'" style="margin-left:0;flex:none;white-space:nowrap;text-decoration:none;padding:4px 8px;'+(o?'color:#ff9f0a;border-color:#ff9f0a':'')+'">'+(o?f(v)+'/'+f(r.hh):'⏱')+'</button>'}
function lvOpen(n,k){const r=parse(n.t).find(x=>x.k==='i'&&x.key===k);if(!r)return;const L=(n.l||{})[k]||{};
LW.leave({name:pw(r.x).name,plan:r.sl,hh:r.hh,t:L.t,w:L.w,save:(t,w,h)=>{n.l=n.l||{};n.l[k]=w?{t,w}:{t};if(h!=null){n.h=n.h||{};n.h[k]=h}save();rn()},clear:()=>{if(n.l){delete n.l[k];if(!Object.keys(n.l).length)delete n.l}if(n.h)delete n.h[k];save();rn()}})}
function hrSheet(){const F=pk.full||0,C=pk.cur;let o='';for(let i=Math.ceil(F)-1;i>=1;i--)o+='<button class="gp'+(C===i?' on':'')+'" data-hv="'+i+'" style="margin:0 6px 6px 0">'+i+'</button>';
return '<div class="sh"><h3>Скільки годин відпрацював?</h3><div class="pr">Планувалось: '+f(F)+' год</div><button class="opt" data-lvo="1" style="color:#ff9f0a">🏠 Пішов раніше о… · повідомити координатора</button><button class="opt'+(C==null?' on':'')+'" data-hv="">Вся зміна · '+f(F)+' год</button><div style="margin:8px 0">'+o+'</div><div class="row"><input type="text" id="hci" inputmode="decimal" placeholder="Інше, напр. 5.5" style="flex:1"><button class="btn" data-hc>Задати</button></div></div>'}
function prevSt(n){
const all=S.n.slice().sort((a,b)=>nd(a).localeCompare(nd(b))||startOf(a)-startOf(b)||a.id-b.id),i=all.findIndex(x=>x.id===n.id),M={};
if(i<0)return M;
const DVc={};
all.slice(Math.max(0,i-2),i).reverse().forEach((p,pi)=>{const P=p.p||{},A=p.a||{},seen={},mo=nd(p).slice(0,7),DV=DVc[mo]||(DVc[mo]=dvAll(mo));
parse(p.t).forEach(r=>{if(r.k!=='i')return;const k=cano(pw(r.x).key);if(seen[k])return;seen[k]=1;
if(A[r.key]&&!p.c[r.key]){(M[k]=M[k]||[]).push({t:'★'+f(r.hh),c:'a'});return}
const sp=spOf(P,r);if(sp)(M[k]=M[k]||[]).push({t:SAB(sp)+'-'+f(ah(p,r)),c:pi===0?'g':'r'})});
Object.keys(DV).forEach(k=>{if(seen[k])return;const x=(DV[k]||[]).find(z=>z.d===nd(p)&&z.m.some(q=>q.id===p.id));if(x){const q=x.m.find(q=>q.id===p.id);(M[k]=M[k]||[]).push({t:f(q.h),c:'v'})}})});
Object.keys(M).forEach(k=>M[k].reverse());return M}
const CHC={g:'background:rgba(61,220,132,.16);color:#3ddc84;border-color:#3ddc84',r:'background:rgba(255,90,95,.16);color:#ff5a5f;border-color:#ff5a5f',a:'background:rgba(255,90,95,.16);color:#ff5a5f;border-color:#ff5a5f',v:'background:rgba(255,214,10,.16);color:#ffd60a;border-color:#ffd60a'};
const rb=(r,PS)=>{const w=pw(r.x),h=PS[cano(w.key)];
if(h&&h.length)return '<br><span style="display:inline-flex;flex-wrap:wrap;gap:4px;margin-top:4px;text-decoration:none">'+h.map(x=>'<em class="lb" style="white-space:nowrap;margin:0;text-decoration:none;'+(CHC[x.c]||'')+'">'+esc(x.t)+'</em>').join('')+'</span>';
return w.lider?' <em class="lb">Lider</em>':''};
function rn(){
rpk();
/* нотатку щойно видалили (інший акаунт / синхронізація) — повертаємось до списку */
if(cur!==null&&!note()){cur=null;ed=false}
$('#nl').hidden=cur!==null;$('#nv').hidden=cur===null;
if(cur===null){
const D=[...new Set(S.n.map(nd))].sort().reverse();
$('#notes').innerHTML=D.length?D.map(d=>{
const L=sib(d);let c=0,t=0,a=0;L.forEach(n=>{const s=stats(n);c+=s.c;t+=s.t;a+=s.a});
const dl=new Date(d+'T00:00').toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'long'});
return '<div class="card nc'+(isWkD(d)||holAct(d)?' wkd':'')+'" data-g="'+d+'"><div><b>'+dl+'</b><small>'+L.map(n=>esc(plabel(n))).join(' · ')+(holAct(d)?' · 🟡 '+(holGet(d).k==='part'?'скорочений день':'вихідний у всіх'):'')+'</small></div><small>'+(t?c+' / '+t:'')+(a?' · <span class="rd">★'+a+'</span>':'')+'</small></div>';
}).join(''):'<div class="empty">Нотаток поки немає. Створи першу й встав список людей.</div>';
return;
}
const n=note();if(!n){cur=null;return rn()}
$('#nt').textContent=dtl(n);$('#nt').style.color=isWk(n)?'#ffd60a':'';$('#nb').classList.toggle('wkd',isWk(n));$('#nd').value=nd(n);
$('#sg').innerHTML=sib(nd(n)).map(x=>'<button data-p="'+x.id+'"'+(x.id===n.id?' class="on"':'')+'>'+esc(plabel(x))+'</button>').join('')+'<button data-p="+">+</button>';
$('#ed').textContent=ed?'Готово':'Редагувати';
$('#ta').hidden=!ed;$('#nb').hidden=ed;$('#pg').hidden=ed;$('#bt').hidden=ed;
if(ed)return;
const s=stats(n),A=n.a||{},PS=prevSt(n);
$('#pg').innerHTML=s.t?'Впущено '+s.c+' з '+s.t+(s.a?' · не вийшли <span class="rd">★'+s.a+'</span>':'')+' · '+f(s.h)+' год':'';
$('#nb').innerHTML=n.t.trim()?parse(n.t).map(r=>{
if(r.k==='g')return '<div style="height:8px"></div>';
if(r.k==='h')return '<div class="hd">'+esc(isWk(n)?wkh(r.x):r.x)+(r.hh?'<span class="hb">'+f(r.hh)+' год</span>':'')+'</div>';
const d=n.c[r.key],a=A[r.key],P=n.p||{},sp=spOf(P,r);
return '<div class="ni'+(d?' dn':'')+(a?' ab':'')+'" data-k="'+esc(r.key)+'" data-s="'+sp+'"><span class="cb">'+(d?'✓':'')+'</span><span class="tx">'+(r.n?'<i>'+r.n+'.</i> ':'')+'<span style="display:inline-block;max-width:calc(100% - 28px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom">'+esc(r.x.replace(/\s*[-–—]\s*lider\b/i,''))+'</span>'+rb(r,PS)+'</span>'+(r.pr?(sp&&sp!=='Продукція'?'<button class="sp on tkb" data-tb="1">🏪 '+esc(sp)+'</button>':'<button class="sp tkb">↩ На магазин</button>'):'<button class="sp'+(sp?' on':'')+'">'+(sp||'—')+'</button>')+(d?hrBtn(n,r,d):'<button class="st'+(a?' on':'')+'">'+(a?'★':'☆')+'</button>')+'</div>';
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
const n=note(),k=o.dataset.k;n.a=n.a||{};
if(e.target.closest('[data-lvo]')){lvOpen(n,k);return}
if(e.target.closest('.hrb')){const r0=parse(n.t).find(x=>x.k==='i'&&x.key===k);pk={k,hr:1,full:r0?r0.hh:0,cur:(n.h||{})[k]};rn();return}
if(e.target.closest('.tkb')){tkSheet(n,k,!!e.target.closest('[data-tb]'));return}
if(e.target.closest('.sp')){pk={k,s:o.dataset.s||''};rn();return}
else if(e.target.closest('.st')){if(n.a[k])delete n.a[k];else{n.a[k]=1;delete n.c[k]}}
else{if(n.c[k])delete n.c[k];else{n.c[k]=1;delete n.a[k]}}
if(!n.c[k]&&n.l&&n.l[k]){delete n.l[k];if(n.h)delete n.h[k]}if(n.l&&!Object.keys(n.l).length)delete n.l;
save();rn();
};
/* Буфер: «↩ На магазин» — забрати людину з буфера на магазин; лідеру зміни продукції й координатору приходить сповіщення */
const TKW=['Не вистачає людей на магазині','Хтось не вийшов','Більше роботи / велике замовлення'];let tk=null;
function tkSheet(n,k,back){const r=parse(n.t).find(x=>x.k==='i'&&x.key===k);if(!r)return;tk={n,k,name:pw(r.x).name,st:'',why:'',back};const m=$('#ntm');m.hidden=false;tkR()}
function tkR(){const m=$('#ntm');if(tk.back){m.innerHTML='<div class="sh"><h3>Повернути у буфер?</h3><div class="pr">'+esc(tk.name)+' знову піде на продукцію (червона сторона, ранкова). Лідер зміни й координатор отримають сповіщення.</div><div class="row" style="margin-top:12px"><button class="btn sec" data-nx style="flex:1">Скасувати</button><button class="btn" data-tkgo style="flex:1">↩ Повернути</button></div></div>';return}
m.innerHTML='<div class="sh big"><h3>🏪 Забрати на магазин</h3><div class="pr"><b>'+esc(tk.name)+'</b> — з буфера продукції на магазин</div>'
+'<label style="margin-top:10px">Становісько</label><div class="chips">'+ST.filter(x=>x!=='Продукція').map(x=>'<button class="gp'+(tk.st===x?' on':'')+'" data-tks="'+x+'">'+x+'</button>').join('')+'</div>'
+'<label style="margin-top:10px">Причина</label>'+TKW.concat(['…']).map(x=>'<button class="opt'+(tk.why===x?' on':'')+'" data-tkr="'+esc(x)+'">'+(x==='…'?'Інше…':esc(x))+'</button>').join('')
+(tk.why==='…'?'<input type="text" id="tkw" placeholder="Напиши причину" autocomplete="off" style="margin-top:6px">':'')
+'<div class="row" style="margin-top:12px"><button class="btn sec" data-nx style="flex:1">Скасувати</button><button class="btn" data-tkgo style="flex:1">Забрати й повідомити</button></div></div>'}
$('#ntm').addEventListener('click',async e=>{if(!tk)return;const s=e.target.closest('[data-tks]');if(s){e.stopImmediatePropagation();tk.st=s.dataset.tks;tkR();return}
const r=e.target.closest('[data-tkr]');if(r){e.stopImmediatePropagation();tk.why=r.dataset.tkr;tkR();if(tk.why==='…')$('#tkw').focus();return}
const g=e.target.closest('[data-tkgo]');if(!g)return;e.stopImmediatePropagation();
const why=tk.why==='…'?($('#tkw')?$('#tkw').value.trim():''):tk.why;
if(!tk.back&&(!tk.st||!why)){LW.toast(!tk.st?'Вибери становісько':'Вкажи причину');return}
const n=tk.n;n.p=n.p||{};if(tk.back)n.p[tk.k]='Продукція';else n.p[tk.k]=tk.st;save();rn();$('#ntm').hidden=true;
const b={kind:'buf_take',d:nd(n),name:tk.name,st:tk.st,why,back:tk.back};tk=null;
try{const j=await LW.api(b);if(j.error)throw new Error(j.error);LW.toast('✓ '+(b.back?'Повернуто у буфер':'Забрано на магазин')+(j.shift?' · повідомлено '+j.shift:'')+' і координатора',4000)}catch(err){LW.toast('Збережено, але сповіщення не надіслано: '+err.message,5000)}});
async function cpy(t){
try{await navigator.clipboard.writeText(t);return true}catch(e){}
try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}
}
async function cpBtn(b,t,l){const ok=await cpy(t);b.textContent=ok?'Скопійовано ✓':'Не вдалося скопіювати';setTimeout(()=>{b.textContent=l},1800)}
$('#cp').onclick=e=>cpBtn(e.target,ntext(note()),'Скопіювати');
$('#cd').onclick=e=>cpBtn(e.target,sib(nd(note())).map(ntext).join('\n\n'),'Весь день');
$('#rm').onclick=()=>{const n=note();n.a=n.a||{};parse(n.t).forEach(r=>{if(r.k==='i'&&!n.c[r.key])n.a[r.key]=1});save();rn()};
$('#rs').onclick=()=>{const n=note();n.c={};n.a={};n.h={};save();rn()};
$('#dl').onclick=e=>{
const b=e.target;
if(!b.dataset.s){b.dataset.s=1;b.textContent='Точно видалити?';setTimeout(()=>{delete b.dataset.s;b.textContent='Видалити'},3000);return}
const D=nd(note());S.n=S.n.filter(n=>n.id!==cur);save();delete b.dataset.s;b.textContent='Видалити';const L=sib(D);cur=L.length?L[0].id:null;ed=false;rn();rw();
};

/* PDF-звіт: збирання даних і збереження */
const RPK=[['kpi','Показники (години, зміни, вихідні…)'],['ch_h','Графік: години по тижнях'],['ch_s','Діаграма: розподіл днів'],['ch_w','Графік: суботи й неділі'],['ch_p','Графік: становіска'],['ch_t','Графік: типи змін (години)'],['cmp','Порівняння з минулим місяцем (↑↓)'],['rank','Місце серед усіх'],['att','Явка, %'],['dvp','Відоволовування, %'],['cal','Календар місяця'],['sum','Підсумок словами'],['det','Деталі: списки днів']];
function rpPrev(){const pm=shiftM(wmo,-1);return{pm,DV:dvAll(pm)}}
function rpAll(){return parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).map(w=>({k:w.key,h:wdata(w.key,wmo).h})).filter(x=>x.h>0)}
function rpSt(w,m,DVx){const sv=wmo;let off=0;wmo=m;try{off=woffs(w.key,w).size}finally{wmo=sv}
const R=wdata(w.key,m),n=new Set(R.sh.map(x=>x.d)).size,dv=(DVx[w.key]||[]).length;
return{h:R.h,s:n,off,ab:R.ab.length,dv,att:n+R.ab.length?Math.round(n/(n+R.ab.length)*100):null,dvp:n+dv?Math.round(dv/(n+dv)*100):null}}
function rpX(w,R,offs,DV,O,PM,allH){
const n=new Set(R.sh.map(x=>x.d)).size,ab=R.ab.length,dv=DV.length,st={};
offs.forEach(d=>{st[+d.slice(8)]='o'});DV.forEach(x=>{st[+x.d.slice(8)]='v'});R.ab.forEach(x=>{st[+x.d.slice(8)]='a'});const hm={},dm={};R.sh.forEach(x=>{const k=+x.d.slice(8);st[k]='s';hm[k]=(hm[k]||0)+x.h});DV.forEach(x=>{dm[+x.d.slice(8)]=x.h||0});
const[y,m]=wmo.split('-').map(Number),P=PM?rpSt(w,PM.pm,PM.DV):null,av=allH.length?allH.reduce((a,x)=>a+x.h,0)/allH.length:0;
return{att:n+ab?Math.round(n/(n+ab)*100):null,dvp:n+dv?Math.round(dv/(n+dv)*100):null,pv:P&&(P.h||P.s||P.off||P.ab||P.dv)?P:null,pvl:PM?mlabel(PM.pm):'',rank:R.h>0&&allH.length?1+allH.filter(x=>x.h>R.h).length:0,rtot:allH.length,ravg:Math.round(av*10)/10,cal:{n:new Date(y,m,0).getDate(),lead:(new Date(y,m-1,1).getDay()+6)%7,st,h:hm,dh:dm}}}
function rpTy(sh){const B={};sh.forEach(x=>{const k=x.sl||'—',o=B[k]||(B[k]={h:0,c:0});o.h+=x.h;o.c++});return Object.entries(B).map(([k,v])=>[k,Math.round(v.h*100)/100,v.c]).sort((a,b)=>b[1]-a[1])}
function rpWk(sh){const[y,m]=wmo.split('-').map(Number),last=new Date(y,m,0).getDate(),B={},mn=new Date(y,m-1,1).toLocaleDateString('uk-UA',{month:'short'});
sh.forEach(x=>{const dt=dd(x.d),dw=(dt.getDay()+6)%7,k=dt.getDate()-dw;B[k]=(B[k]||0)+x.h});
const out=[];for(let s=1-((new Date(y,m-1,1).getDay()+6)%7);s<=last;s+=7){const a=Math.max(s,1),b=Math.min(s+6,last);out.push([(a===b?a:a+'–'+b)+' '+mn,Math.round((B[s]||0)*100)/100])}return out}
function rpModel(keys,O){
const PM=O&&O.cmp?rpPrev():null,allH=(O&&(O.rank||O.sum))?rpAll():[],DVm=dvAll(wmo),DLf=d=>dd(d).toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'});
const rows=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).filter(w=>keys.includes(w.key)).map(w=>{
const R=wdata(w.key,wmo),offs=[...woffs(w.key,w)].sort(),DV=DVm[w.key]||[],C=wkc(wkOf(w.key,wmo)),days={};
R.sh.forEach(x=>{(days[x.d]=days[x.d]||[]).push(x)});
const dk=Object.keys(days).sort();
return{name:w.name,lider:w.lider,ini:w.name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase(),h:R.h,s:dk.length,sb:C.s,nd:C.u,off:offs.length,ab:R.ab.length,dv:DV.length,dvh:DV.reduce((a,x)=>a+x.h,0),
shl:dk.map(d=>DLf(d)+' · '+days[d].map(x=>(x.sl||'—')+(x.sp?' '+x.sp:'')+(x.pt?' ('+f(x.h)+' з '+f(x.pt)+')':'')).join(' + ')+' ('+f(days[d].reduce((a,x)=>a+x.h,0))+' год)'),
offl:offs.map(d=>DLf(d)),wk:rpWk(R.sh),...rpX(w,R,offs,DV,O,PM,allH),ty:rpTy(R.sh),st:Object.entries(R.st||{}).map(([k,v])=>[k,Math.round(v.h*100)/100,v.c]).sort((a,b)=>b[1]-a[1]),abl:R.ab.map(x=>DLf(x.d)+(x.sl?' · '+x.sl:'')),dvl:DV.map(x=>DLf(x.d)+(x.h?' · '+f(x.h)+' год':''))}});
const n=new Date();
return{month:mlabel(wmo),gen:pad(n.getDate())+'.'+pad(n.getMonth()+1)+'.'+n.getFullYear(),rows,opts:O}}
async function rpGo(btn,ks,O){
const lab=btn.textContent;btn.disabled=true;btn.textContent='Готую звіт…';
try{
await new Promise(r=>setTimeout(r,40));
const P=rpRender(rpModel(ks,O));
md=null;rmd();rpView(P);
}catch(e){btn.disabled=false;btn.textContent='Помилка, спробуй ще раз';setTimeout(()=>{btn.textContent=lab},2600)}}
function rpView(P,fn){
const o=document.getElementById('rpv');if(o)o.remove();
const v=document.createElement('div');v.id='rpv';v.style.cssText='position:fixed;inset:0;z-index:100;background:#2a2f33;display:flex;flex-direction:column';
v.innerHTML='<div style="display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px;background:#111315;border-bottom:1px solid #2c3338"><button class="btn sec" id="rpx" style="padding:10px 14px">✕ Закрити</button><div style="flex:1;text-align:center;font-weight:700;font-size:13px;color:#9aa4aa">Звіт · '+P.length+' стор.</div><button class="btn sec" id="rpm" style="padding:10px 14px">−</button><button class="btn sec" id="rpa" style="padding:10px 14px">+</button></div><div id="rps" style="flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px"></div><div style="padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:#111315;border-top:1px solid #2c3338"><button class="btn full" id="rpd">⬇ Завантажити PDF</button></div>';
document.body.appendChild(v);
const bx=v.querySelector('#rps');let z=1;
P.forEach(cv=>{cv.style.cssText='display:block;margin:0 auto 12px;background:#fff;border-radius:4px;box-shadow:0 4px 18px rgba(0,0,0,.4);max-width:none;height:auto';bx.appendChild(cv)});
const zm=n=>{z=Math.min(3,Math.max(1,z+n));P.forEach(cv=>{cv.style.width=(z*100)+'%'})};zm(0);
v.querySelector('#rpm').onclick=()=>zm(-.5);v.querySelector('#rpa').onclick=()=>zm(.5);
v.querySelector('#rpx').onclick=()=>v.remove();
const d=v.querySelector('#rpd');
d.onclick=async()=>{const lab=d.textContent;d.disabled=true;d.textContent='Готую PDF…';
try{
const blob=await rpPdf(P);
const how=await LW.savePdf(fn||('Lider-Work-report-'+wmo+'.pdf'),blob);
d.disabled=false;d.textContent=how==='tg'?'Надіслано в чат з ботом ✓':'Збережено ✓';setTimeout(()=>{d.textContent=lab},1800);
}catch(e){d.disabled=false;const dc=e&&e.code==='declined';d.textContent=dc?lab:'Помилка, спробуй ще раз';if(!dc)setTimeout(()=>{d.textContent=lab},2600)}}}
/* Працівники */
let wmo=cm,wed=false;
/* Запас з продукції: S.zp — хто з продукції в групі «Запас»; S.zd — їхні дні й години з впущання (продукція рахує їх собі) */
const ZB='<button class="btn sec full" data-zpa style="margin-top:8px">🏭 + З продукції</button>';
const zpB=k=>{const z=(S.zp||{})[k];return z?' <em class="lb" style="color:#64d2ff;border-color:#64d2ff">🏭 '+(z.s==='z'?'🟩 ':z.s==='w'?'🟥 ':'')+'прод. '+esc(String(z.g||'').replace(/^pr-/,'').toUpperCase())+'</em>':''};
/* Zakaz → продукція: години людини на магазині до переведення (за цей і минулий місяць) — продукція додає їх у статистику */
function zhUpd(){const Z=(S.co||{}).zk||{},ks=Object.keys(Z);if(!ks.length){if(S.zh)delete S.zh;return}
const t=new Date(),from=iso(new Date(t.getFullYear(),t.getMonth()-1,1)),C=new Map(ks.map(k=>[cano(k),k])),zh={};
S.n.forEach(n=>{const D=nd(n);if(D<from)return;const A=n.a||{},c=n.c||{};parse(n.t).forEach(r=>{if(r.k!=='i'||A[r.key]||!c[r.key])return;const k=C.get(cano(pw(r.x).key));if(!k||D>=Z[k])return;const o=zh[k]=zh[k]||{};o[D]=Math.round(((o[D]||0)+(+ah(n,r)||0))*100)/100})});
if(JSON.stringify(zh)!==JSON.stringify(S.zh||{})){if(Object.keys(zh).length)S.zh=zh;else delete S.zh}}
function zdUpd(){const Z=S.zp;if(!Z||!Object.keys(Z).length){if(S.zp)delete S.zp;if(S.zd)delete S.zd;return}
const inW=new Set(parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x).key));Object.keys(Z).forEach(k=>{if(!inW.has(k))delete Z[k]});
const C=new Map(Object.keys(Z).map(k=>[cano(k),k])),from=iso(new Date(Date.now()-70*864e5)),zd={};
S.n.forEach(n=>{const D=nd(n);if(D<from)return;const A=n.a||{},c=n.c||{};parse(n.t).forEach(r=>{if(r.k!=='i'||A[r.key])return;const k=C.get(cano(pw(r.x).key));if(!k)return;const o=zd[k]=zd[k]||{};o[D]=Math.round(((o[D]||0)+(c[r.key]?+ah(n,r)||0:0))*100)/100})});
if(JSON.stringify(zd)!==JSON.stringify(S.zd||{}))S.zd=zd}
function zpAdd(){const X=Object.values(md.sel||{});if(!X.length)return false;
const hi=()=>parse(S.w,1).filter(r=>r.k==='h').findIndex(r=>/запас/i.test(r.x));
if(hi()<0)S.w=S.w.replace(/\s+$/,'')+(S.w.trim()?'\n\n':'')+'Запас';
const gi=hi(),have=new Set(parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x).key));S.zp=S.zp||{};
X.forEach(x=>{const k=pw(x.n).key;if(!have.has(k))addW(x.n,gi,false);S.zp[k]={g:x.g,n:x.n,s:x.s}});return true}
function wstats(m){
const M={};
S.n.filter(n=>nd(n).slice(0,7)===m).forEach(n=>{
const A=n.a||{};
parse(n.t).forEach(r=>{
if(r.k!=='i')return;
const k=cano(pw(r.x).key),o=M[k]||(M[k]={h:0,s:0,a:0,d:{},x:{},n:pw(r.x).name}),dy=+nd(n).slice(8);
if(n.c[r.key]){if(!(dy in o.d))o.s++;o.h+=ah(n,r);o.d[dy]=(o.d[dy]||0)+ah(n,r);if(isWk(n)){const DD=nd(n);if(new Date(DD+'T00:00').getDay()===6)(o.sb=o.sb||{})[DD]=1;else(o.nd=o.nd||{})[DD]=1}}else if(A[r.key]){o.a++;o.x[dy]=1}
});
});
return M;
}
function rw(){
$('#wm').textContent=mlabel(wmo);
$('#wdet').hidden=wk===null;$('#wmain').hidden=wk!==null;
if(wk!==null){wdetail(wk);return}
$('#gen').hidden=wed;$('#genw').hidden=wed;$('#wt').hidden=!wed;$('#wl').hidden=wed;$('#wh').hidden=wed;$('#wq').hidden=wed;$('#aw').hidden=wed;$('#kc').hidden=wed;$('#rp').hidden=wed;$('#fab').hidden=wed;
$('#we').textContent=wed?'Готово':'Редагувати';
if(wed)return;
const sd=$('#wd').value.split('-').map(Number),M=wstats(wmo),DV=dvAll(wmo),q=$('#wq').value.trim().toLowerCase(),off=[],end=[],sdv=$('#wd').value,G=[];let tot=0,rt=0,om=0,g=null;
parse(S.w,1).forEach(r=>{
if(r.k==='h'){g={t:r.x,i:[]};G.push(g)}
else if(r.k==='i'){if(!g){g={t:'',i:[]};G.push(g)}g.i.push(r)}
});
const WD=wdays(),T7=td(),s7l=[];document.querySelectorAll('#s7m [data-s7m]').forEach(b=>b.classList.toggle('on',(S.s7m==='week'?'week':'run')===b.dataset.s7m));
$('#wl').innerHTML=G.map(g=>{
const rs=/запас/i.test(g.t);
const vis=g.i.filter(r=>{const x=pw(r.x),l=lsOf(x.key);return !(l&&sdv>l)});
const rows=vis.map(r=>({r,w:pw(r.x)})).sort((a,b)=>{const ia=MAND.indexOf(a.w.key),ib=MAND.indexOf(b.w.key);if(ia>=0||ib>=0)return (ia<0?99:ia)-(ib<0?99:ib);return ((M[b.w.key]||{h:0}).h)-((M[a.w.key]||{h:0}).h)}).map((o,ix)=>{const r=o.r;
const w=pw(r.x);if(rs)rt++;else tot++;
const ws7=WD[w.key],c7=before(ws7,T7,w)+(ws7&&ws7.has(T7)?1:0),n7=sdv?before(ws7,sdv,w)+1:0;
const lsd=lsOf(w.key);if(lsd&&sdv){const n=Math.round((dd(lsd)-dd(sdv))/DAY);if(n>=0&&n<=2)end.push({n:w.name,l:n})}
const O=S.o[w.key]||[],isOff=sd.length===3&&(w.dates.some(d=>d.d===sd[2]&&d.m===sd[1]&&(!d.y||d.y===sd[0]))||O.includes($('#wd').value)||krOn(w.key,$('#wd').value));
if(isOff){off.push(w.name);if(!rs)om++}
else if(n7>=7)s7l.push(w.name+' ('+n7+'-й)');
if(q&&!w.name.toLowerCase().includes(q))return '';
const st=M[w.key]||{h:0,s:0,a:0};
const vv=S.vest[w.key],ini=vv||w.name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
return '<div class="ni wr'+(isOff?' of':'')+'" data-w="'+esc(w.key)+'"><span class="av'+(vv?' v':'')+(ini.length>3?' s':'')+'">'+esc(ini)+'</span><span class="tx"><i>'+(ix+1)+'.</i> '+esc(w.name)+(w.fx?' <em class="lb" style="color:#ffd60a;border-color:#ffd60a">('+esc(w.fx)+')</em>':'')+zpB(w.key)+bBadges(w.key)+(sdv&&krOn(w.key,sdv)?' <em class="lb" style="color:#ff453a;border-color:#ff453a">⚖️ kara → прод.</em>':'')+(ohOf(w.key,sdv)?' <em class="lb" style="color:#ffd60a;border-color:#ffd60a">−'+ohOf(w.key,sdv)+' год</em>':'')+(c7>0||n7>1?' <em class="lb" style="white-space:nowrap;display:inline-block;'+(c7>=6||n7>=7?'color:var(--rd);border-color:var(--rd);background:rgba(255,90,95,.16)':'color:var(--ac);border-color:var(--ac);background:var(--acs)')+'">'+(!n7||n7===c7?c7+'д':c7+'д→'+n7)+'</em>':'')+'<small>'+f(st.h)+' год · '+st.s+' змін · сб '+Object.keys(st.sb||{}).length+' · нд '+Object.keys(st.nd||{}).length+(st.a?' · <span class="rd">★'+st.a+'</span>':'')+(DV[w.key]?' · <span class="vd">відоволов. '+DV[w.key].length+'</span>':'')+'</small><span class="bdg">'+(w.lider?'<em class="lb">Lider</em>':'')+(S.ls[w.key]?'<em class="lb" style="color:var(--rd);border-color:var(--rd)">до '+fd(S.ls[w.key])+'</em>':'')+w.dates.map(d=>'<u class="rd">'+d.t+'</u>').join('')+runs(O).map(t=>'<u class="rd">'+t+'</u>').join('')+'<button class="ej'+(S.eje[w.key]===1?' y':S.eje[w.key]===0?' n':'')+'">EJE'+(S.eje[w.key]===1?' ✓':S.eje[w.key]===0?' ✗':'')+'</button><button class="ky'+(S.ky[w.key]?' on':'')+'">🔑'+(S.ky[w.key]?' '+esc(S.ky[w.key]):'')+'</button></span></span><span class="chv">›</span></div>';
}).join('');
return rows||rs&&!q?'<div class="card gc"><div class="gh"><span class="gi">'+gic(g.t)+'</span><b>'+esc(g.t||'Без групи')+'</b><em class="gb">'+vis.length+' людей</em></div>'+rows+(rs?ZB:'')+'</div>':'';
}).join('')+(q||G.some(g=>/запас/i.test(g.t))?'':'<div class="card gc"><div class="gh"><span class="gi">‼️</span><b>Запас</b><em class="gb">0 людей</em></div>'+ZB+'</div>');
$('#wo').innerHTML=holBanner(sdv)+(s7l.length?'<span class="rd" style="display:block;margin-bottom:6px">⚠ 7-й день '+S7W()+', якщо викликати: <b>'+s7l.map(esc).join(', ')+'</b></span>':'')+(off.length?'Вихідні в цей день: <b class="rd">'+off.map(esc).join(', ')+'</b> · доступно '+(tot-om):'Вихідних немає, доступні всі ('+tot+')')+(rt?' · запас '+rt:'')+(end.length?'<span style="display:block;margin-top:6px">Остання зміна: '+end.map(x=>'<b class="rd">'+esc(x.n)+'</b> ('+(x.l===0?'в цей день':x.l===1?'завтра':'через 2 дні')+')').join(', ')+'</span>':'');
}
let wk=null,cmo=cm,sel={a:null,b:null},wsy=0,md=null,wso=false;
const cano=k=>(S.al||{})[k]||k;
/* Дні підряд: день рахується, якщо людина є у списку впущання і не позначена ★ */
const dAdd=(D,n)=>{const d=new Date(D+'T00:00');d.setDate(d.getDate()+n);return iso(d)};
function wdays(){const M={};S.n.forEach(n=>{const D=nd(n),A=n.a||{};parse(n.t).forEach(r=>{if(r.k!=='i'||(A[r.key]&&!n.c[r.key]))return;const k=cano(pw(r.x).key);(M[k]=M[k]||new Set()).add(D)})});return M}
function streak(set,D){let c=0,d=D;while(set&&set.has(d)){c++;d=dAdd(d,-1)}return c}
const S7W=()=>S.s7m==='week'?'за тиждень':'підряд';
function monOf(D){const d=new Date(D+'T00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)}
/* скільки днів до D (без самого D): підряд або від понеділка */
const offD=(w,d)=>{const[y,mo,dy]=d.split('-').map(Number);return (S.o[w.key]||[]).includes(d)||w.dates.some(x=>x.d===dy&&x.m===mo&&(!x.y||x.y===y))};
function before(set,D,w){if(S.s7m!=='week')return streak(set,dAdd(D,-1));let c=0;const m=monOf(D);for(let d=dAdd(D,-1);d>=m;d=dAdd(d,-1)){if((w&&offD(w,d))||!(set&&set.has(d)))break;c++}return c}
const wfind=k=>parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).find(x=>x.key===k);
const widx=k=>parse(S.w,1).findIndex(r=>r.k==='i'&&pw(r.x).key===k);
function renum(){let c=0;S.w=S.w.split('\n').map(l=>{const m=l.match(NUM);return m?(++c)+'. '+m[2]:l}).join('\n')}
function addW(name,gi,lider){
const nw=pw(name),txt=nw.name+(lider?' - Lider':'');
if(!nw.name)return;
const L=S.w.split('\n'),P=parse(S.w,1);
let ins=L.length;
if(gi>=0){let c=-1,hs=-1;P.forEach((r,i)=>{if(r.k==='h'&&++c===gi)hs=i});
if(hs>=0){let j=hs+1,last=hs;while(j<P.length&&P[j].k!=='h'){if(P[j].k==='i')last=j;j++}ins=last+1}}
L.splice(ins,0,'0. '+txt);S.ad[nw.key]=td();
S.w=L.join('\n');renum();
}
function renW(key,nn){
const nw=pw(nn.trim());if(!nw.name)return key;
const L=S.w.split('\n'),P=parse(S.w,1),i=widx(key);
if(i<0)return key;
const w=pw(P[i].x),ds=(P[i].x.match(/\b\d{1,2}\.\d{1,2}(?:\.\d{2,4})?\b/g)||[]).join(' ');
L[i]=(P[i].n?P[i].n+'. ':'')+nw.name+(w.lider?' - Lider':'')+(ds?' '+ds:'')+(w.fx?' ('+w.fx+')':'');
S.w=L.join('\n');
const nk=nw.key;
if(nk!==key){
S.al=S.al||{};delete S.al[nk];Object.keys(S.al).forEach(a=>{if(S.al[a]===key)S.al[a]=nk});S.al[key]=nk;
if(S.vest[key]){S.vest[nk]=S.vest[key];delete S.vest[key]}
if(S.o[key]){S.o[nk]=(S.o[nk]||[]).concat(S.o[key]);delete S.o[key]}
if(S.ls[key]){S.ls[nk]=S.ls[key];delete S.ls[key]}
if(S.ad[key]){S.ad[nk]=S.ad[key];delete S.ad[key]}
if(S.bhp&&S.bhp[key]){S.bhp[nk]=S.bhp[key];delete S.bhp[key]}
if(S.ky[key]){S.ky[nk]=S.ky[key];delete S.ky[key]}
if(S.eje[key]!==undefined){S.eje[nk]=S.eje[key];delete S.eje[key]}
}
return nk;
}
const BHPE=[['k','⛑ Каска дійсна до','DD.MM.RRRR'],['vest','🦺 Камізелька',''],['ky','🗄 Шафка',''],['eje','EJE',''],['dm','📘 Навчання на складі','DD.MM.RRRR'],['dw','🚜 Навчання візки EJE','DD.MM.RRRR']],WKL='',BHPHINT='впиши камізельку, шафку, EJE й дати.';
/* BHP людини: спільні з координатором дані (печатка, шафка, камізелька…); NEW — 3 дні після додавання координатором */
const bget=(k,f)=>f==='vest'?(S.vest||{})[k]:f==='ky'?(S.ky||{})[k]:f==='eje'?(S.eje||{})[k]:((S.bhp||{})[k]||{})[f];
function bset(k,f,v){if(f==='vest'||f==='ky'){S[f]=S[f]||{};if(v)S[f][k]=v;else delete S[f][k];return}
if(f==='eje'){S.eje=S.eje||{};if(v==='')delete S.eje[k];else S.eje[k]=+v;return}
S.bhp=S.bhp||{};const o={...(S.bhp[k]||{})};if(v)o[f]=v;else delete o[f];if(Object.keys(o).length)S.bhp[k]=o;else delete S.bhp[k]}
const isNew=k=>{const n=((S.bhp||{})[k]||{}).nw;return !!n&&(Date.now()-new Date(n+'T00:00').getTime())/864e5<3};
const bwk=k=>{const b=(S.bhp||{})[k]||{};return b.wk||(/^W[AB]$/.test(b.zm||'')?b.zm:'')};
const bBadges=k=>(isNew(k)?' <em class="lb" style="color:#fff;background:#34c759;border-color:#34c759">NEW</em>':'')+(bwk(k)?' <em class="lb" style="color:#0a84ff;border-color:#0a84ff">'+bwk(k)+'</em>':'');
const bhpCard=key=>{const R=BHPE.map(([f,l])=>[l,f==='eje'?(bget(key,f)===1?'TAK':bget(key,f)===0?'NIE':''):bget(key,f)]);if(WKL)R.push(['📅 Вікенд '+WKL,bwk(key)?'так':'']);
return '<div class="card"><h2>BHP'+(isNew(key)?' <em class="lb" style="color:#fff;background:#34c759;border-color:#34c759">NEW</em>':'')+'</h2>'+R.map(r=>'<div class="it"><div>'+r[0]+'</div><div class="r">'+esc(r[1]||'—')+'</div></div>').join('')+'<button class="btn sec full" data-bhe style="margin-top:10px">✎ Заповнити</button>'+(isNew(key)?'<div class="pr">Новий працівник від координатора: '+esc(BHPHINT)+'</div>':'')+'</div>'};
function bhpModal(k){const w=wfind(k);return '<div class="sh"><h3>BHP'+(w?' · '+esc(w.name):'')+'</h3>'+BHPE.map(([f,l,ph])=>'<label>'+l+'</label>'+(f==='eje'?'<select data-bf="eje" style="margin-bottom:10px"><option value="">—</option><option value="1"'+(bget(k,f)===1?' selected':'')+'>TAK</option><option value="0"'+(bget(k,f)===0?' selected':'')+'>NIE</option></select>':'<input type="text" data-bf="'+f+'" value="'+esc(bget(k,f)||'')+'" placeholder="'+esc(ph||'')+'" style="margin-bottom:10px">')).join('')
+(WKL?'<label class="chk"><input type="checkbox" data-bwk'+(bwk(k)?' checked':'')+'> Вікендова зміна '+WKL+'</label>':'')+'<div class="row" style="margin-top:6px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="bhs" style="flex:1">Зберегти</button></div></div>'}
function bhpSave(k){document.querySelectorAll('#mdl [data-bf]').forEach(el=>bset(k,el.dataset.bf,el.value.trim()));
const c=document.querySelector('#mdl [data-bwk]');if(c&&WKL){const b=(S.bhp||{})[k]||{};if(/^W[AB]$/.test(b.zm||''))bset(k,'zm','');bset(k,'wk',c.checked?WKL:'')}}
function delW(key){
const i=widx(key);
if(i>=0){const L=S.w.split('\n');L.splice(i,1);S.w=L.join('\n');renum()}
delete S.vest[key];delete S.o[key];delete S.ad[key];if(S.bhp)delete S.bhp[key];delete S.ky[key];delete S.eje[key];if(S.ls)delete S.ls[key];
}
function rmd(fc){
const b=$('#mdl');b.hidden=!md;if(!md)return;
if(md.t==='bhp'){b.innerHTML=bhpModal(md.k);return}
if(md.t==='vest'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>Номер камізельки'+(w?' · '+esc(w.name):'')+'</h3><input type="text" id="mi" placeholder="Напр. 13 або Lider" value="'+esc(S.vest[md.k]||'')+'"><div class="row" style="margin-top:12px"><button class="btn sec" data-m="clr" style="flex:1">Очистити</button><button class="btn" data-m="ok" style="flex:1">Зберегти</button></div></div>';
}else if(md.t==='rp'){const O=S.rpo||{};let res=false;const W=[];parse(S.w,1).forEach(r=>{if(r.k==='h')res=/запас/i.test(r.x);else if(r.k==='i'){const w=pw(r.x);W.push({k:w.key,n:w.name,res})}});
b.innerHTML='<div class="sh big"><h3>PDF-звіт · '+mlabel(wmo)+'</h3><div class="pr">Що додати у звіт</div>'+RPK.map(x=>'<label class="chk"><input type="checkbox" data-rk="'+x[0]+'"'+(O[x[0]]!==false?' checked':'')+'> '+x[1]+'</label>').join('')+'<div class="pr" style="margin-top:6px">Працівники</div><div class="row"><button class="btn sec" data-m="rpall" style="flex:1">Усі</button><button class="btn sec" data-m="rpnone" style="flex:1">Нікого</button></div><div class="chips">'+W.map(w=>'<button class="gp'+(w.res?'':' on')+'" data-rwk="'+esc(w.k)+'">'+esc(w.n)+'</button>').join('')+'</div><div class="empty">Запас за замовчуванням не відмічений. Звіт за місяць, який вибраний у вкладці.</div><div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="rpgo" style="flex:1">Переглянути звіт</button></div></div>';
}else if(md.t==='zp'){
if(!md.L){b.innerHTML='<div class="sh"><h3>🏭 Запас з продукції</h3><div class="empty">Завантажую людей продукції…</div><button class="btn sec full" data-m="x">Закрити</button></div>';if(!md.ld){md.ld=1;const M=md;LW.api({kind:'prl'}).then(j=>{if(md===M){md.L=j.ppl||[];rmd()}}).catch(()=>{if(md===M){md.L=[];md.er=1;rmd()}})}return}
const have=new Set(parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x).key)),G=[...new Set(md.L.map(x=>x.g))].sort(),g=G.includes(md.g)?md.g:G[0]||'',L=md.L.filter(x=>x.g===g),gl=x=>(md.L.find(y=>y.g===x)||{}).gl||x,n=Object.keys(md.sel).length;
const row=x=>{const h=have.has(pw(x.n).key);return '<label class="chk" data-zn="'+esc(x.k)+'"><input type="checkbox" data-zk="'+esc(x.k)+'"'+(md.sel[x.k]||h?' checked':'')+(h?' disabled':'')+'> '+esc(x.n)+(h?' <span class="off">· вже в списку</span>':'')+'</label>'};
const sec=(t,a)=>a.length?'<div class="pr" style="margin-top:8px">'+t+'</div>'+a.map(row).join(''):'';
b.innerHTML='<div class="sh big"><h3>🏭 Запас з продукції</h3>'+(md.er?'<div class="empty rd">Не вдалося завантажити. Спробуй ще раз.</div>':'')+'<div class="chips">'+G.map(x=>'<button class="gp'+(x===g?' on':'')+'" data-zg="'+esc(x)+'">'+esc(gl(x))+'</button>').join('')+'</div><input type="text" id="zq" placeholder="🔍 Пошук" value="'+esc(md.q||'')+'" style="margin-top:8px">'+(L.length?sec('🟩 Зелена сторона',L.filter(x=>x.s==='z'))+sec('🟥 Червона сторона',L.filter(x=>x.s==='w'))+sec('Інші',L.filter(x=>x.s!=='z'&&x.s!=='w')):'<div class="empty">Людей немає</div>')+'<div class="empty">Вибрані підуть у групу «Запас». Години, які відмітиш їм у впущанні, порахуються і на продукції, а в день, коли вони на магазині, продукція побачить їх як 🏪 на магазині.</div><div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="zadd" style="flex:1">Додати'+(n?' ('+n+')':'')+'</button></div></div>';
zqF();
}else if(md.t==='fx'){const w=wfind(md.k),P=['','6-14','14-22','22-6'],cu=!P.includes(md.v);
b.innerHTML='<div class="sh"><h3>⏰ Години роботи'+(w?' · '+esc(w.name):'')+'</h3><div class="chips">'+P.map(x=>'<button class="gp'+(md.v===x?' on':'')+'" data-fxv="'+x+'">'+(x||'Будь-які')+'</button>').join('')+'</div><label style="margin-top:8px">Інші години, напр. 10-18</label><input type="text" id="mi" inputmode="numeric" placeholder="10-18" value="'+(cu?esc(md.v):'')+'"><div class="empty" style="margin-top:8px">У списках змін біля прізвища автоматично буде <b>('+esc(md.v||'14-22')+')</b>. Людина буде і в списку іншого магазину: коли ставиш її на 14-18, вона автоматично йде в 18-22 іншого магазину, а лідер отримає сповіщення.</div><div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="fxok" style="flex:1">Зберегти</button></div></div>';
}else if(md.t==='kc'){const L=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).filter(w=>S.ky[w.key]);
b.innerHTML='<div class="sh big"><h3>Скопіювати ключі</h3>'+(L.length?'<div class="row"><button class="btn sec" data-m="kall" style="flex:1">Усі</button><button class="btn sec" data-m="knone" style="flex:1">Зняти все</button></div>'+L.map(w=>'<label class="chk"><input type="checkbox" data-kk="'+esc(w.key)+'" checked> '+esc(w.name)+' · 🔑 '+esc(S.ky[w.key])+'</label>').join('')+'<div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="kcp" style="flex:1">Скопіювати</button></div>':'<div class="empty">Ключів ще не записано. Тапни 🔑 біля працівника.</div><button class="btn sec full" data-m="x">Закрити</button>')+'</div>';
}else if(md.t==='wcp'){const sel=S.wco||['v','k','e'],W=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x));
b.innerHTML='<div class="sh big"><h3>Скопіювати працівників</h3><div class="pr">Що скопіювати</div>'+WCF.map(x=>'<label class="chk"><input type="checkbox" data-wf="'+x[0]+'"'+(sel.includes(x[0])?' checked':'')+'> '+x[1]+'</label>').join('')+'<div class="pr" style="margin-top:6px">Працівники</div><div class="row"><button class="btn sec" data-m="rpall" style="flex:1">Усі</button><button class="btn sec" data-m="rpnone" style="flex:1">Нікого</button></div><div class="chips">'+W.map(w=>'<button class="gp on" data-rwk="'+esc(w.key)+'">'+esc(w.name)+'</button>').join('')+'</div><div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="wcgo" style="flex:1">Скопіювати</button></div></div>';
}else if(md.t==='fab'){
b.innerHTML='<div class="sh"><h3>Дії</h3>'+[['gen','⚡ Згенерувати зміну'],['genw','🌙 Згенерувати вікенд'],['aw','➕ Додати працівника'],['kc','📋 Скопіювати працівників'],['rp','📄 PDF-звіт по працівниках']].map(x=>'<button class="opt" data-m="f_'+x[0]+'" style="text-align:left">'+x[1]+'</button>').join('')+'<button class="btn sec full" data-m="x">Закрити</button></div>';
}else if(md.t==='key'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>Ключ'+(w?' · '+esc(w.name):'')+'</h3><input type="text" id="mi" placeholder="Номер або назва ключа" value="'+esc(S.ky[md.k]||'')+'"><div class="row" style="margin-top:12px"><button class="btn sec" data-m="kclr" style="flex:1">Очистити</button><button class="btn" data-m="kok" style="flex:1">Зберегти</button></div></div>';
}else if(md.t==='dvd'){const w=wfind(md.k),X=(dvAll(wmo)[md.k]||[]).find(x=>x.d===md.d);
b.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">Відоволовування'+(w?' · '+esc(w.name):'')+'</b><button data-m="x">×</button></div>'+(X?'<div class="pr">'+esc(dd(md.d).toLocaleDateString('uk-UA',{weekday:'long',day:'numeric',month:'long'}))+(X.h?' · '+f(X.h)+' год відоволований':'')+'</div>'+X.a.map(x=>{const n=S.n.find(z=>z.id===x.id),miss=!x.s.has(md.k);let fs=true;
return '<div class="card"><h2>'+esc(x.t)+(x.h?'<span class="hb">'+f(x.h)+' год</span>':'')+'</h2><div class="'+(miss?'rd':'off')+'" style="margin-bottom:6px">'+(miss?'Немає в списку — відоволований':'У списку')+'</div>'+(n?parse(n.t).map(r=>{if(r.k==='h'){if(fs){fs=false;return ''}return '<div class="hd">'+esc(r.x)+'</div>'}if(r.k!=='i')return '';return '<div class="it" style="padding:7px 0"><div'+(cano(pw(r.x).key)===md.k?' class="off"':'')+'>'+(r.n?r.n+'. ':'')+esc(r.x)+'</div></div>'}).join(''):'')+'</div>'}).join(''):'<div class="empty">Даних немає</div>')+'</div>';
}else if(md.t==='cpi'){const w=wfind(md.k),sel=S.cpo||CPK.map(x=>x[0]);
b.innerHTML='<div class="sh"><h3>Що скопіювати'+(w?' · '+esc(w.name):'')+'</h3><div class="pr">'+mlabel(wmo)+'</div>'+CPK.map(x=>'<label class="chk"><input type="checkbox" data-ck="'+x[0]+'"'+(sel.includes(x[0])?' checked':'')+'> '+x[1]+'</label>').join('')+'<div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="cpy" style="flex:1">Скопіювати</button></div><button class="btn sec full" data-m="cpdf" style="margin-top:8px">📄 PDF з переглядом</button><div class="empty">Ключ у PDF не додається.</div></div>';
}else if(md.t==='name'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>Редагувати ім’я</h3><input type="text" id="mi" value="'+esc(w?w.name:'')+'" placeholder="Ім’я та прізвище"><div class="row" style="margin-top:12px"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="nm" style="flex:1">Зберегти</button></div></div>';
}else if(md.t==='last'){const w=wfind(md.k);
b.innerHTML='<div class="sh"><h3>Остання зміна'+(w?' · '+esc(w.name):'')+'</h3><label>Дата останньої зміни</label><input type="date" id="lsd" value="'+(S.ls[md.k]||'')+'"><div class="empty" style="margin-top:8px">Наступного дня після цієї дати працівника буде видалено зі списку. За 2 дні покажу нагадування при відкритті застосунку.</div><div class="row" style="margin-top:12px"><button class="btn sec" data-m="lc" style="flex:1">Прибрати</button><button class="btn" data-m="ls" style="flex:1">Зберегти</button></div></div>';
}else{
const H=parse(S.w,1).filter(r=>r.k==='h');
b.innerHTML='<div class="sh"><h3>Новий працівник</h3><label>Ім’я та прізвище</label><input type="text" id="mi" placeholder="Напр. Ivanov Petro"><label style="margin-top:10px">Група</label><select id="mg">'+(H.length?H.map((r,i)=>'<option value="'+i+'">'+esc(r.x)+'</option>').join(''):'<option value="-1">Без групи</option>')+'</select><label class="chk" style="margin-top:10px"><input type="checkbox" id="mlz"> Lider</label><div class="row"><button class="btn sec" data-m="x" style="flex:1">Скасувати</button><button class="btn" data-m="add" style="flex:1">Додати</button></div></div>';
}
if(fc)setTimeout(()=>{const i=$('#mi');if(i)i.focus()},60);
}
$('#mdl').onclick=e=>{
const rk=e.target.closest('[data-rwk]');if(rk){rk.classList.toggle('on');return}
const zk=e.target.closest('[data-zk]');if(zk&&md&&md.t==='zp'){const x=md.L.find(y=>y.k===zk.dataset.zk);if(zk.checked&&x)md.sel[x.k]=x;else delete md.sel[zk.dataset.zk];const ad=$('#mdl [data-m="zadd"]'),c=Object.keys(md.sel).length;if(ad)ad.textContent='Додати'+(c?' ('+c+')':'');return}
const fv=e.target.closest('[data-fxv]');if(fv&&md&&md.t==='fx'){md.v=fv.dataset.fxv;rmd();return}
const zg=e.target.closest('[data-zg]');if(zg&&md&&md.t==='zp'){md.g=zg.dataset.zg;rmd();return}
const m=e.target.closest('[data-m]');
if(!m){if(e.target.closest('.sh'))return;md=null;rmd();return}
if(m.dataset.m.indexOf('f_')===0){const id=m.dataset.m.slice(2);md=null;rmd();$('#'+id).click();return}
const y=window.scrollY,v=$('#mi')?$('#mi').value.trim():'';
if(m.dataset.m==='rpall'||m.dataset.m==='rpnone'){document.querySelectorAll('#mdl [data-rwk]').forEach(c=>c.classList.toggle('on',m.dataset.m==='rpall'));return}
if(m.dataset.m==='rpgo'){const O={};document.querySelectorAll('#mdl [data-rk]').forEach(c=>{O[c.dataset.rk]=c.checked});const ks=[...document.querySelectorAll('#mdl [data-rwk].on')].map(c=>c.dataset.rwk);if(!ks.length||!Object.values(O).some(Boolean))return;S.rpo=O;save();rpGo(m,ks,O);return}
if(m.dataset.m==='wcgo'){const o=[...document.querySelectorAll('#mdl [data-wf]:checked')].map(c=>c.dataset.wf),ks=[...document.querySelectorAll('#mdl [data-rwk].on')].map(c=>c.dataset.rwk);if(!ks.length)return;S.wco=o;save();cpBtn(m,wctxt(ks,o),'Скопіювати').then(()=>setTimeout(()=>{md=null;rmd()},700));return}
if(m.dataset.m==='kall'||m.dataset.m==='knone'){document.querySelectorAll('#mdl [data-kk]').forEach(c=>{c.checked=m.dataset.m==='kall'});return}
if(m.dataset.m==='kcp'){const ks=[...document.querySelectorAll('#mdl [data-kk]:checked')].map(c=>c.dataset.kk);if(!ks.length)return;const tx=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).filter(w=>ks.includes(w.key)).map(w=>w.name+' — '+S.ky[w.key]).join('\n');cpBtn(m,tx,'Скопіювати').then(()=>setTimeout(()=>{md=null;rmd()},700));return}
if(m.dataset.m==='cpdf'){const ks=[...document.querySelectorAll('#mdl [data-ck]:checked')].map(c=>c.dataset.ck),h=k=>ks.includes(k),dfl=['sh','off','ab','dv'].filter(h),O={kpi:h('sum'),ch_h:h('sum'),ch_s:h('sum'),ch_t:h('sum'),ch_w:h('wk'),ch_p:h('st'),cmp:h('sum'),rank:h('sum'),att:h('sum'),dvp:h('sum'),sum:h('sum'),cal:dfl.length>0,det:dfl.length>0,dfl};if(!Object.values(O).some(x=>x===true))return;S.cpo=ks;save();const k=md.k,nm=((wfind(k)||{}).name||'').replace(/\s+/g,'-');try{const P=rpRender(rpModel([k],O));md=null;rmd();rpView(P,'Lider-Work-'+nm+'-'+wmo+'.pdf')}catch(e){m.textContent='Помилка, спробуй ще раз'}return}
if(m.dataset.m==='cpy'){const ks=[...document.querySelectorAll('#mdl [data-ck]:checked')].map(c=>c.dataset.ck);if(!ks.length)return;S.cpo=ks;save();cpBtn(m,wtxt(md.k,ks),'Скопіювати').then(()=>setTimeout(()=>{md=null;rmd()},700));return}
if(m.dataset.m==='x'&&md.t==='bhp'){md=null;rmd();return}
if(m.dataset.m==='bhs')bhpSave(md.k);else if(m.dataset.m==='ok'){if(v)S.vest[md.k]=v;else delete S.vest[md.k]}
else if(m.dataset.m==='clr')delete S.vest[md.k];
else if(m.dataset.m==='kok'){if(v)S.ky[md.k]=v;else delete S.ky[md.k]}
else if(m.dataset.m==='kclr')delete S.ky[md.k];
else if(m.dataset.m==='nm'){if(v)wk=renW(md.k,v)}
else if(m.dataset.m==='ls'){const dv=$('#lsd').value;if(dv){S.ls[md.k]=dv;retNew(md.k,'fired')}}
else if(m.dataset.m==='lc')delete S.ls[md.k];
else if(m.dataset.m==='add'){if(!v)return;addW(v,+$('#mg').value,$('#mlz').checked)}
else if(m.dataset.m==='zadd'){if(!zpAdd())return}
else if(m.dataset.m==='fxok'){const c=v.replace(/\s+/g,'').replace(/[–—]/,'-'),fx=c?c:md.v;if(fx&&!/^\d{1,2}(:\d{2})?-\d{1,2}(:\d{2})?$/.test(fx))return;fxSet(md.k,fx)}
md=null;save();rmd();rw();window.scrollTo(0,y);
};
$('#aw').onclick=()=>{md={t:'add'};rmd(true)};
$('#fab').onclick=()=>{md={t:'fab'};rmd()};
const WCF=[['n','Номер у списку'],['g','Групи (Magazyn / Запас)'],['l','Позначка Lider'],['v','Камізелька'],['k','Ключ'],['e','EJE']];
function wctxt(ks,o){const h=k=>o.includes(k),out=[];let g='',gp=null,n=0;
parse(S.w,1).forEach(r=>{if(r.k==='h'){g=r.x;return}if(r.k!=='i')return;const w=pw(r.x);if(!ks.includes(w.key))return;
if(h('g')&&gp!==g){if(out.length)out.push('');out.push(g||'Без групи');gp=g;n=0}
n++;const p=[];
if(h('l')&&w.lider)p.push('Lider');
if(h('v'))p.push('Камізелька: '+(S.vest[w.key]||'—'));
if(h('k'))p.push('Ключ: '+(S.ky[w.key]||'—'));
if(h('e'))p.push('EJE: '+(S.eje[w.key]===1?'є':S.eje[w.key]===0?'нема':'—'));
out.push((h('n')?n+'. ':'')+w.name+(p.length?' — '+p.join(' · '):''))});
return out.join('\n')}
$('#kc').onclick=()=>{md={t:'wcp'};rmd()};
$('#rp').onclick=()=>{md={t:'rp'};rmd()};
const DAY=864e5,dd=x=>new Date(x+'T00:00');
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
for(let i=1;i<=n;i++){const c=y+'-'+pad(m)+'-'+pad(i);h+='<b data-c="'+c+'" class="'+(R.has(c)?'s':(O.has(c)||T.has(i))?'o':'')+(holAct(c)&&!R.has(c)&&!O.has(c)&&!T.has(i)?' hy':'')+(c===td()?' t':'')+'">'+i+'</b>'}
return '<div class="cal"><div class="ch2"><button data-cm="-1">‹</button><b>'+mlabel(cmo)+'</b><button data-cm="1">›</button></div><div class="cg">'+h+'</div>'+(sel.a?'<div class="cb2"><button class="btn" style="flex:1" data-ac="1">Вихідні · '+R.size+' дн.</button><button class="btn sec" style="flex:1" data-ac="0">Зняти</button></div>':'<div class="empty">Тапни перший і останній день вихідних</div>')+'</div>';
}
const gic=t=>/magazyn/i.test(t)?'☠️':/запас/i.test(t)?'‼️':'💼';
function wdata(key,m){
const R={sh:[],ab:[],st:{},days:new Set(),h:0};
S.n.filter(n=>nd(n).slice(0,7)===m).sort((a,b)=>nd(a).localeCompare(nd(b))||startOf(a)-startOf(b)).forEach(n=>{
const A=n.a||{},P=n.p||{};
parse(n.t).forEach(r=>{
if(r.k!=='i')return;const w=pw(r.x);if(cano(w.key)!==key)return;
const sp=spOf(P,r);
if(n.c[r.key]){const hx=ah(n,r);R.sh.push({d:nd(n),sl:r.sl,h:hx,sp,pt:hx<r.hh?r.hh:0});R.days.add(nd(n));R.h+=hx;if(sp){const o=R.st[sp]||(R.st[sp]={c:0,h:0});o.c++;o.h+=hx}}
else if(A[r.key])R.ab.push({d:nd(n),sl:r.sl});
});
});
return R;
}
/* Відволювування: людина була доступна (не запас, не вихідний), а її не викликали в день, коли список уже був */
function dvAll(m){
const R={},C={},K=new Set(),W=[];let res=false;
parse(S.w,1).forEach(r=>{
if(r.k==='h')res=/запас/i.test(r.x);
else if(r.k==='i'){const w=pw(r.x);K.add(w.key);if(!res)W.push(w)}
});
S.n.forEach(n=>{
const D=nd(n);if(D.slice(0,7)!==m)return;
if(isWkD(D)||holOff(D))return;const s=new Set();(C[D]=C[D]||[]).push({id:n.id,t:title(n),h:hrsOf(title(n)),st:startOf(n),s});
parse(n.t).forEach(r=>{if(r.k==='i')s.add(cano(pw(r.x).key))});
});
Object.keys(C).sort().forEach(D=>{
const A=C[D].filter(x=>[...x.s].some(k=>K.has(k))).sort((a,b)=>a.st-b.st||a.id-b.id);if(!A.length)return;
const sd=D.split('-').map(Number);
W.forEach(w=>{
if((S.ad[w.key]&&D<S.ad[w.key])||(lsOf(w.key)&&D>lsOf(w.key)))return;
if((S.o[w.key]||[]).includes(D)||krOn(w.key,D)||w.dates.some(d=>d.d===sd[2]&&d.m===sd[1]&&(!d.y||d.y===sd[0])))return;
const mi=A.filter(x=>!x.s.has(w.key));if(mi.length)(R[w.key]=R[w.key]||[]).push({d:D,h:mi.reduce((a,x)=>a+x.h,0),m:mi,a:A});
});
});
return R;
}
function woffs(key,w){
const[y,m]=wmo.split('-').map(Number),o=new Set((S.o[key]||[]).filter(d=>d.slice(0,7)===wmo));
w.dates.forEach(d=>{if(d.m===m&&(!d.y||d.y===y))o.add(y+'-'+pad(m)+'-'+pad(d.d))});
return o;
}
const CPK=[['sum','Підсумок (години, зміни, вихідні)'],['sh','Робочі зміни'],['wk','Вікенди'],['off','Вихідні'],['ab','Не вийшов'],['dv','Відоволовування'],['st','Становіска'],['ky','Ключ'],['ej','EJE']];
function wtxt(key,o){o=o||CPK.map(x=>x[0]);
const w=wfind(key);if(!w)return '';
const R=wdata(key,wmo),offs=[...woffs(key,w)].sort(),DV=dvAll(wmo)[key]||[],WK=wkOf(key,wmo),days={};
const DL=d=>dd(d).toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'});
R.sh.forEach(x=>{(days[x.d]=days[x.d]||[]).push(x)});
const dk=Object.keys(days).sort(),L=[w.name+(w.lider?' · Lider':'')+' · '+mlabel(wmo)],has=k=>o.includes(k);
if(has('sum'))L.push('','Годин: '+f(R.h)+' · Змін: '+dk.length+' · Вихідних: '+offs.length+' · Не вийшов: '+R.ab.length+' · Відоволовування: '+DV.length);
const sec=(t,a)=>{L.push('',t+' ('+a.length+'):');if(a.length)L.push(...a);else L.push('немає')};
if(has('sh'))sec('Робочі зміни',dk.map(d=>DL(d)+' — '+days[d].map(x=>(x.sl||'—')+(x.sp?' '+x.sp:'')+(x.pt?' ('+f(x.h)+' з '+f(x.pt)+')':'')).join(' + ')+' — '+f(days[d].reduce((a,x)=>a+x.h,0))+' год'));
if(has('wk')){const wd=Object.values(WK).flat().map(x=>x.d),sa=[...new Set(wd.filter(d=>dd(d).getDay()===6))].sort(),su=[...new Set(wd.filter(d=>dd(d).getDay()===0))].sort();sec('Суботи',sa.map(d=>DL(d)));sec('Неділі',su.map(d=>DL(d)))}
if(has('off'))sec('Вихідні',offs.map(d=>DL(d)));
if(has('ab'))sec('Не вийшов',R.ab.map(x=>DL(x.d)+(x.sl?' — '+x.sl:'')));
if(has('dv'))sec('Відоволовування',DV.map(x=>DL(x.d)+(x.h?' — '+f(x.h)+' год':'')));
const st=Object.entries(R.st);
if(has('st')&&st.length)L.push('','Становіска: '+st.map(([k,v])=>k+' '+v.c+' зм · '+f(v.h)+' год').join(', '));
if(has('ky')&&S.ky[key])L.push('','Ключ: '+S.ky[key]);
if(has('ej')&&S.eje[key]!==undefined)L.push('','EJE: '+(S.eje[key]===1?'є':'нема'));
return L.join('\n');
}
function wdetail(key){
const w=parse(S.w,1).filter(r=>r.k==='i').map(r=>pw(r.x)).find(x=>x.key===key);
if(!w){wk=null;return rw()}
const R=wdata(key,wmo),offs=woffs(key,w),DV=dvAll(wmo)[key]||[];

const DL=d=>dd(d).toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'}),days={};
R.sh.forEach(x=>{(days[x.d]=days[x.d]||[]).push(x)});
const stC=Object.entries(R.st),vv=S.vest[key],ini=vv||w.name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
$('#wdet').innerHTML='<div class="mon"><button data-bk>‹</button><span class="av'+(vv?' v':'')+(ini.length>3?' s':'')+'" data-vk>'+esc(ini)+'</span><b style="text-align:left" data-nm>'+esc(w.name)+(w.lider?' <em class="lb">Lider</em>':'')+'</b><button data-nm>✎</button></div>'
+'<div class="mon"><button data-dm="-1">‹</button><b>'+mlabel(wmo)+'</b><button data-dm="1">›</button></div>'
+'<button class="btn full" data-cpi style="margin-bottom:14px">Скопіювати інформацію</button>'+'<button class="btn sec full" data-inv style="margin-bottom:14px">📦 Видати з інвентаря</button>'+'<div class="card"><button class="btn sec full" data-dw style="color:var(--rd)">Видалити працівника</button></div>'
+'<div class="grid g4"><div><b>'+f(R.h)+'</b>годин</div><div><b>'+R.days.size+'</b>змін</div><div><b>'+offs.size+'</b>вихідних</div><div><b class="rd">'+R.ab.length+'</b>не вийшов</div></div>'
+'<div class="card"><h2>Відоволовування<span class="hb yl">'+DV.length+'</span></h2>'+(DV.length?'<div class="chips">'+DV.map(x=>'<span class="chip yl" data-dvd="'+x.d+'" style="cursor:pointer">'+DL(x.d)+(x.h?' · '+f(x.h)+' год':'')+' ›</span>').join('')+'</div>':'<div class="empty">Немає</div>')+'<div class="pr">'+(DV.length?'Всього '+f(DV.reduce((a,x)=>a+x.h,0))+' год. ':'')+'Рахується, коли людини немає в списку зміни. Вихідні працівника та субота/неділя не рахуються. Тапни на день, щоб побачити списки.</div></div>'+wkCard(key)+'<div class="card"><h2>Становіска</h2>'+(stC.length?'<div class="chips">'+stC.map(([k,v])=>'<span class="chip"><b>'+esc(k)+'</b> '+v.c+' зм · '+f(v.h)+' год</span>').join('')+'</div>':'<div class="empty">Даних немає. У нотатці «Впущання» тапни «—» біля імені й обери становіско (zwr, Skaner, pal, Fg, Продукція).</div>')+'</div>'
+bhpCard(key)+'<div class="card"><h2 data-so style="cursor:pointer;margin-bottom:'+(wso?'12':'0')+'px">Робочі зміни<span class="hb">'+Object.keys(days).length+'</span><span class="chv'+(wso?' o':'')+'">›</span></h2>'+(!wso?'':Object.keys(days).length?Object.keys(days).sort().reverse().map(d=>{const L=days[d];return '<div class="it"><div>'+DL(d)+'<small>'+L.map(x=>(x.sl||'—')+(x.sp?' · '+esc(x.sp):'')+(x.pt?' · <span style="color:#ff9f0a">'+f(x.h)+'/'+f(x.pt)+'</span>':'')).join(' + ')+'</small></div><div class="r">'+f(L.reduce((a,x)=>a+x.h,0))+' год</div></div>'}).join(''):'<div class="empty">Змін за цей місяць немає</div>')+'</div>'
+'<div class="card"><h2>Не вийшов <span class="rd">★</span></h2>'+(R.ab.length?R.ab.map(x=>'<div class="it"><div>'+DL(x.d)+'<small>'+(x.sl||'')+'</small></div><span class="rd">★</span></div>').join(''):'<div class="empty">Прогулів немає</div>')+'</div>'
+'<div class="card"><h2>Вихідні</h2>'+(offs.size?'<div class="chips">'+[...offs].sort().map(d=>'<span class="chip rd">'+DL(d)+'</span>').join('')+'</div>':'<div class="empty">Вихідних за цей місяць немає</div>')+calendar(key)+'<button class="btn sec full" data-fxm style="margin-top:12px">⏰ Години роботи'+((wfind(wk)||{}).fx?' · тільки '+esc(wfind(wk).fx):' · будь-які')+'</button>'+'<button class="btn sec full" data-lm style="margin-top:12px">Остання зміна'+(S.ls[wk]?' · '+fd(S.ls[wk]):'')+'</button></div>';
}
function fxSet(k,fx){const L=S.w.split('\n'),i=widx(k);if(i<0)return;const P=parse(S.w,1),r=P[i];
L[i]=L[i].replace(FXR,' ').replace(/\s+$/,'').replace(/(\S)\s{2,}/g,'$1 ')+(fx?' ('+fx+')':'');S.w=L.join('\n');
const w=pw(r.x);if(LW.api)LW.api({kind:'fx_add',name:w.name,fx}).then(j=>{if(j&&(j.added||j.changed)&&LW.toast)LW.toast(j.added?'Додано і в список іншого магазину':'Оновлено і в іншому магазині')}).catch(()=>{})}
function zqF(){const q=(md&&md.q||'').toLowerCase();document.querySelectorAll('#mdl [data-zn]').forEach(l=>{l.style.display=q&&!l.dataset.zn.includes(q)?'none':''})}
$('#mdl').addEventListener('input',e=>{if(e.target.id==='zq'&&md&&md.t==='zp'){md.q=e.target.value;zqF()}});
$('#wl').onclick=e=>{if(e.target.closest('[data-zpa]')){md={t:'zp',sel:{}};rmd();return}
const r=e.target.closest('[data-w]');if(!r)return;
if(e.target.closest('.ej')){const k=r.dataset.w,v=S.eje[k];if(v===undefined)S.eje[k]=1;else if(v===1)S.eje[k]=0;else delete S.eje[k];save();const y=window.scrollY;rw();window.scrollTo(0,y);return}
if(e.target.closest('.ky')){md={t:'key',k:r.dataset.w};rmd(true);return}
if(e.target.closest('.av')){md={t:'vest',k:r.dataset.w};rmd(true);return}
wsy=window.scrollY;wk=r.dataset.w;wso=false;sel={a:null,b:null};cmo=wmo;rw();window.scrollTo(0,0)};
$('#wdet').onclick=e=>{if(e.target.closest('[data-inv]')){const w=wfind(wk),k=wk;if(w&&LW.inv)LW.inv(w.name,{cur:{vest:(S.vest||{})[k]||'',key:(S.ky||{})[k]||''},done:j=>{if(j.vest){S.vest=S.vest||{};S.vest[k]=j.vest}if(j.key){S.ky=S.ky||{};S.ky[k]=j.key}if(j.vest||j.key){save();rw()}}});return}
const t=e.target;
if(t.closest('[data-bhe]')){md={t:'bhp',k:wk};rmd();return}
const dv=t.closest('[data-dvd]');if(dv){md={t:'dvd',k:wk,d:dv.dataset.dvd};rmd();return}
if(t.closest('[data-cpi]')){md={t:'cpi',k:wk};rmd();return}
if(t.closest('[data-vk]')){md={t:'vest',k:wk};rmd(true);return}
if(t.closest('[data-so]')){const y=window.scrollY;wso=!wso;rw();window.scrollTo(0,y);return}
if(t.closest('[data-nm]')){md={t:'name',k:wk};rmd(true);return}
if(t.closest('[data-lm]')){md={t:'last',k:wk};rmd(true);return}
if(t.closest('[data-fxm]')){const w=wfind(wk);md={t:'fx',k:wk,v:w&&w.fx||''};rmd();return}
const dw=t.closest('[data-dw]');
if(dw){if(!dw.dataset.s){dw.dataset.s=1;dw.textContent='Точно видалити?';setTimeout(()=>{if(dw.isConnected){delete dw.dataset.s;dw.textContent='Видалити працівника'}},3000);return}
retNew(wk,'del');delW(wk);wk=null;save();rw();window.scrollTo(0,wsy);return}
if(t.closest('[data-bk]')){wk=null;sel={a:null,b:null};rw();window.scrollTo(0,wsy);return}
const dm=t.closest('[data-dm]');if(dm){wmo=shiftM(wmo,+dm.dataset.dm);cmo=wmo;rw();return}
if(t.dataset.c){const c=t.dataset.c;sel=(!sel.a||sel.b)?{a:c,b:null}:(c<sel.a?{a:c,b:sel.a}:{a:sel.a,b:c});rw();return}
if(t.dataset.cm){cmo=shiftM(cmo,+t.dataset.cm);rw();return}
if(t.dataset.ac){const O=new Set(S.o[wk]||[]);rangeDays().forEach(d=>t.dataset.ac==='1'?O.add(d):O.delete(d));S.o[wk]=[...O].sort();save();sel={a:null,b:null};rw()}
};
document.querySelectorAll('[data-wm]').forEach(b=>b.onclick=()=>{wmo=shiftM(wmo,+b.dataset.wm);rw()});
$('#wd').onchange=rw;
$('#s7m').onclick=e=>{const b=e.target.closest('[data-s7m]');if(!b)return;S.s7m=b.dataset.s7m;save();rw()};$('#wq').oninput=rw;
$('#we').onclick=()=>{wed=!wed;if(wed)$('#wt').value=S.w;rw();if(wed)$('#wt').focus()};
$('#wt').oninput=e=>{S.w=e.target.value;save()};
/* Генератор змін */
const MAND=['shevchuk ivan','yelkin bogdan'];
const dago=c=>Math.round((new Date(td())-new Date(c))/864e5);
S.gh=S.gh||{};
if(!S.gen||!S.gen.sh)S.gen={d:'',c:td(),sh:[]};if(!S.gen.c)S.gen.c=td();
if(dago(S.gen.c)>=2)S.gen={d:'',c:td(),sh:[]};
Object.keys(S.gh).forEach(k=>{if(!S.gh[k]||!S.gh[k].c||dago(S.gh[k].c)>=2)delete S.gh[k]});
S.ls=S.ls||{};
let gd=null;
const tl=v=>{const[h,m]=v.split(':').map(Number);return m?h+':'+pad(m):''+h};
/* Скорочений день від координатора (S.oh[людина][дата] = 4|8 год вихідних): −4 — не ставимо на 4-годинну частину й на 12 год; −8 — лише на зміну до 4 год */
const ohOf=(k,D)=>((S.oh||{})[k]||{})[D]||0,durH=(s,e)=>{const t=x=>{const[h,m]=String(x).split(':').map(Number);return h*60+(m||0)};return(((t(e)-t(s))+1440)%1440||1440)/60},ohX=(h,dur)=>!!h&&(dur>8||(h===4&&dur<=4)||(h===8&&dur>4));
/* Лідер може поставити людину з вихідним або скороченим днем — після підтвердження (S.gen.ov) */
const OVs=()=>new Set(S.gen.ov||[]),ovOn=p=>OVs().has(p.key),offB=p=>p.off&&!ovOn(p);
/* Перехід з іншого магазину: там на 14-18 людина з (14-22) — у мене автоматично на 18-22 (сервер fxh) */
let HO={};
const hhmm=t=>{const[h,m]=String(t||'').split(':').map(Number);return pad((h||0)%24)+':'+pad(m||0)};
const hoAt=(D,s)=>(HO[D]||[]).filter(x=>hhmm(x.s)===hhmm(s));
const mm=t=>{const[h,m]=String(t||'').split(':').map(Number);return((h||0)%24)*60+(m||0)};
/* чи зміна s–e в межах годин людини fx («14-22») */
const fxIn=(fx,s,e)=>{if(!fx)return true;const[a0,b0]=fx.split('-').map(mm),a=a0,b=b0<=a?b0+1440:b0;let x=mm(s),y=mm(e);if(x<a)x+=1440;if(y<=x)y+=1440;return x>=a&&y<=b};
const fxEnd=fx=>fx?fx.split('-')[1]:'';
function hoLoad(){if(!LW.api)return;LW.api({kind:'fxh'}).then(j=>{const o=JSON.stringify(HO);HO=j.ho||{};if(JSON.stringify(HO)===o)return;hoFix();if(gd)rgm()}).catch(()=>{})}
/* список уже готовий, а з іншого магазину додали / зняли людину — перебудувати цю зміну */
/* у картці зміни: хто з (14-22) після цієї зміни переходить в інший магазин */
function hoNext(h){const L=[];h.names.forEach(x=>{const m=x.match(FXR);if(!m)return;const fx=m[1]+'-'+m[2],k=gnm(x);if(!fxIn(fx,h.s,h.e)||hhmm(fxEnd(fx))===hhmm(h.e))return;
if(S.gen.sh.some(y=>y!==h&&hhmm(y.s)===hhmm(h.e)&&y.names.some(q=>gnm(q)===k)))return;L.push(esc(pw(x).name)+' → '+tl(h.e)+'-'+tl(fxEnd(fx).includes(':')?fxEnd(fx):fxEnd(fx)+':00'))});
return L.length?'<div class="pr" style="margin-top:6px">🔁 Далі в іншому магазині (лідеру прийде сповіщення): '+L.join(', ')+'</div>':''}
function hoFix(){const D=S.gen.d;if(!D||!S.gen.sh.length)return;let ch=false;
S.gen.sh=S.gen.sh.map(h=>{const want=hoAt(D,h.s).map(x=>x.k).sort().join(),had=(h.ho||[]).slice().sort().join();if(want===had||!h.par)return h;const g=gbuild(h.par,D);if(h.nid&&S.n.some(x=>x.id===h.nid))g.nid=gsync(g,h.nid);ch=true;return g});
if(ch){save();rn()}}
function gpeople(D){
const sd=D.split('-').map(Number),out=[],WD=wdays();let res=false;
parse(S.w,1).forEach(r=>{
if(r.k==='h')res=/запас/i.test(r.x);
else if(r.k==='i'){const w=pw(r.x),O=S.o[w.key]||[];if(lsOf(w.key)&&D>lsOf(w.key)||krOn(w.key,D))return;
const c7=before(WD[w.key],D,w)+1;
out.push({key:w.key,name:w.name,lider:w.lider,fx:w.fx,res,s7:c7>=7?c7:0,oh:ohOf(w.key,D),off:w.dates.some(d=>d.d===sd[2]&&d.m===sd[1]&&(!d.y||d.y===sd[0]))||O.includes(D)})}
});
const SM=wstats(wmo),hv=k=>(SM[k]||{h:0}).h,mq=k=>{const i=MAND.indexOf(k);return i<0?99:i};
return out.sort((a,b)=>mq(a.key)-mq(b.key)||hv(b.key)-hv(a.key));
}
function gbuild(par,D){
const ppl=gpeople(D),mi=k=>{const i=MAND.indexOf(k);return i<0?99:i};
const PK=par.pk||[];
const dur=durH(par.s,par.e),ox=p=>ohX(p.oh,dur)&&!ovOn(p);
const HK=hoAt(D,par.s),hk=new Set(HK.map(x=>x.k));
/* своя попередня зміна цього дня: людина з годинами (14-22) після 14-18 сама йде і на 18-22 */
if(S.gen.d===D)S.gen.sh.forEach(h=>{if(hhmm(h.e)!==hhmm(par.s))return;(h.keys||[]).forEach(k=>{const p=ppl.find(q=>q.key===k);if(p&&p.fx&&fxIn(p.fx,par.s,par.e))hk.add(k)})});
const pin=ppl.filter(p=>hk.has(p.key)||par.pin.includes(p.key)&&!PK.includes(p.key)&&!offB(p)&&!ox(p)).sort((a,b)=>mi(a.key)-mi(b.key));
const hoM=HK.filter(x=>!ppl.some(p=>p.key===x.k)).map(x=>x.n);
const prd=ppl.filter(p=>PK.includes(p.key)&&!p.off&&!ohX(p.oh,8)),pm=(par.pm||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
const offp=ppl.filter(p=>(par.pin.includes(p.key)&&!PK.includes(p.key)&&offB(p))||PK.includes(p.key)&&p.off).map(p=>p.name).concat(ppl.filter(p=>!p.off&&(par.pin.includes(p.key)&&!PK.includes(p.key)&&ox(p)||PK.includes(p.key)&&ohX(p.oh,8))).map(p=>p.name+' (−'+p.oh+' год)'));
const man=par.man.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean).concat(hoM).filter((x,i,a)=>a.findIndex(y=>gnm(y)===gnm(x))===i);
const R=pin;
return{s:par.s,e:par.e,n:R.length+man.length,par,ho:HK.map(x=>x.k),keys:R.map(p=>p.key),man,names:R.map(p=>p.name+(p.fx?' ('+p.fx+')':'')+(p.lider?' -Lider':'')).concat(man),pkeys:prd.map(p=>p.key),pn:prd.map(p=>p.name).concat(pm),miss:0,over:0,offp};
}
/* Чергування по тижнях (пн–нд), Магазин 1: тиждень 9.11.2026 = 18-22 → 22-6, наступний = 6-14 → 14-18, і так далі */
/* Магазин 2 — навпаки: коли Магазин 1 у нічну (з 21.12.2026), Магазин 2 — 6-14 → 14-18 */
const isM2=()=>!!(LW.me&&/^m2/.test(String(LW.me.acc||LW.me.role||'')));
const wkp=D=>{const[y,m,d]=D.split('-').map(Number);const n=Math.floor((Date.UTC(y,m-1,d)-Date.UTC(2026,10,9))/864e5/7)+(isM2()?1:0);return((n%2)+2)%2===0?[['18:00','22:00'],['22:00','06:00']]:[['06:00','14:00'],['14:00','18:00']]};
function gdraft(){
const L=S.gen.sh,l=L[L.length-1],P=S.gen.d?wkp(S.gen.d):[['06:00','14:00'],['14:00','18:00']];
if(!l)return{s:P[0][0],e:P[0][1],mode:'carry',pin:MAND.slice(),man:'',pk:[],pm:'',po:false};
if(L.length===1&&l.s===P[0][0]&&l.e===P[0][1])return{s:P[1][0],e:P[1][1],mode:'fresh',pin:MAND.slice(),man:'',pk:[],pm:'',po:false};
const h=+l.e.split(':')[0];
return{s:l.e,e:pad((h+4)%24)+':00',mode:'fresh',pin:MAND.slice(),man:'',pk:[],pm:'',po:false};
}
const gtxt=h=>(h.hd||'Magazyn')+' '+tl(h.s)+'-'+tl(h.e)+'\n'+h.names.map((x,i)=>(i+1)+'. '+x).join('\n')+(h.pn&&h.pn.length?'\n\nПродукція червона сторона 🟥\n'+h.pn.map((x,i)=>(i+1)+'. '+x).join('\n'):'');
const gnm=x=>x.replace(/\s*-\s*Lider\s*$/i,'').replace(FXR,' ').replace(/\s+/g,' ').trim().toLowerCase();
/* люди, яких у впущанні позначено «не вийшов» ★ на попередній зміні */
function gabs(h){const s=new Set(),n=h&&h.nid&&S.n.find(x=>x.id===h.nid);if(!n)return s;const A=n.a||{};parse(n.t).forEach(r=>{if(r.k==='i'&&A[r.key]&&!n.c[r.key])s.add(gnm(r.x))});return s}
/* хто цього дня вже пішов раніше (🏠 у впущанні) — їм «Додому йдуть» не пишемо */
function gleft(i){const s=new Set(),D=S.gen.d,ids=new Set(S.gen.sh.slice(0,i).map(h=>h.nid).filter(Boolean));S.n.forEach(n=>{if(n.l&&(ids.has(n.id)||nd(n)===D))Object.keys(n.l).forEach(k=>s.add(k.split("|").pop()))});return s}
function gdf(i){const L=S.gen.sh,h=L[i],p=L[i-1];if(!h||!p)return{home:[],come:[]};
const hp=h.names.concat(h.pn||[]),pp=p.names.concat(p.pn||[]),cur=new Set(hp.map(gnm)),prv=new Set(pp.map(gnm));
const ab=gabs(p),lf=gleft(i);return{home:pp.filter(x=>!cur.has(gnm(x))&&!ab.has(gnm(x))&&!lf.has(pw(x).key)),come:hp.filter(x=>!prv.has(gnm(x))||ab.has(gnm(x)))}}
function gcopy(h,i){const t=gtxt(h).replace('\n\nПродукція червона сторона 🟥\n','\n\nПродукція червона сторона / Produkcja czerwona strona 🟥\n'),d=gdf(i),a=[],ls=x=>x.map((q,j)=>(j+1)+'. '+q).join('\n');
if(d.home.length)a.push('Додому йдуть / Idą do domu:\n'+ls(d.home));
if(d.come.length)a.push('На роботу виходять / Do pracy przychodzą:\n'+ls(d.come));
return a.length?a.join('\n\n')+'\n\n'+t:t}
function gdh(i){const d=gdf(i),f=(t,a)=>a.length?'<div class="hd" style="margin-top:8px">'+t+'<span class="hb">'+a.length+'</span></div>'+a.map((x,j)=>'<div class="it" style="padding:7px 0"><div>'+(j+1)+'. '+esc(x)+'</div></div>').join(''):'';return f('Додому йдуть',d.home)+f('На роботу виходять',d.come)}
function gsync(g,nid,D){D=D||S.gen.d;
const t=gtxt(g);let n=nid&&S.n.find(x=>x.id===nid);
if(n){n.t=t;n.d=D}else{let id=Date.now();while(S.n.some(x=>x.id===id))id++;n={id,t,c:{},a:{},d:D};S.n.push(n)}
return n.id}
const gens=h=>{if(!h.nid||!S.n.some(x=>x.id===h.nid))h.nid=gsync(h)};
function rgm(top){
const b=$('#gm');b.hidden=!gd;if(!gd)return;
const o=b.firstChild?b.firstChild.scrollTop:0,D=S.gen.d,L=S.gen.sh,ppl=gpeople(D),first=!L.length,last=L.length-1,ed=gd.ei!==undefined;
const ovL=p=>(p.off?'вихідний':'')+(p.off&&p.oh?', ':'')+(p.oh?'−'+p.oh+' год від координатора':'');
const HOk=new Map(hoAt(D,gd.s).map(x=>[x.k,x])),hoL=hoAt(D,gd.s);
const ch=r=>ppl.filter(p=>p.res===r).map(p=>HOk.has(p.key)?'<button class="gp on" disabled style="opacity:1">'+esc(p.name)+' ('+esc(p.fx||'')+') · 🔁 з '+esc(HOk.get(p.key).g)+'</button>':'<button class="gp'+(gd.pin.includes(p.key)&&!offB(p)?' on':'')+(offB(p)?' x':'')+(p.s7&&!p.off?' r7':'')+'" data-gk="'+esc(p.key)+'"'+(offB(p)?' style="pointer-events:auto"':'')+'>'+(gd.cf==='x:'+p.key?'⚠ Точно? '+esc(p.name)+' працює тільки '+esc(p.fx)+' · тапни ще раз':gd.cf==='o:'+p.key?'⚠ Точно викликати? '+esc(p.name)+' — '+ovL(p)+' · тапни ще раз':(p.off||p.oh)&&!ovOn(p)?esc(p.name)+(p.lider?' · Lider':'')+' · '+(p.off?'🚫 вихідний':'−'+p.oh+' год'):(p.off||p.oh)&&ovOn(p)?esc(p.name)+(p.lider?' · Lider':'')+' · ✓ '+ovL(p):gd.cf==='g:'+p.key?'⚠ Точно? '+esc(p.name)+' — '+p.s7+'-й день '+S7W()+' · тапни ще раз':esc(p.name)+(p.fx?' ('+esc(p.fx)+')'+(fxIn(p.fx,gd.s,gd.e)?'':' · не його години'):'')+(p.lider?' · Lider':'')+(p.s7&&!p.off?' · '+p.s7+'-й день':''))+'</button>').join('');
const w7=ppl.filter(p=>p.s7&&!p.off&&(gd.pin.includes(p.key)||gd.pk.includes(p.key))),cnt=gd.pin.filter(k=>ppl.some(p=>p.key===k&&!offB(p))).length;
const chp=ppl.filter(p=>!gd.pin.includes(p.key)).map(p=>'<button class="gp'+(gd.pk.includes(p.key)&&!p.off?' on':'')+(p.off?' x':'')+(p.s7&&!p.off?' r7':'')+'" data-gpk="'+esc(p.key)+'"'+(p.off?' disabled':'')+'>'+(gd.cf==='p:'+p.key?'⚠ Точно? '+esc(p.name)+' — '+p.s7+'-й день '+S7W()+' · тапни ще раз':esc(p.name)+(p.s7&&!p.off?' · '+p.s7+'-й день':''))+'</button>').join('');
const pc=gd.pk.filter(k=>ppl.some(p=>p.key===k&&!p.off)).length,pt=pc+(gd.pm||'').split(/[,;\n]+/).filter(x=>x.trim()).length;
const cards=L.map((h,i)=>'<div class="card"><h2>Magazyn '+tl(h.s)+'-'+tl(h.e)+'<span class="hb">'+h.names.length+'</span></h2>'+gdh(i)+(i?'<div class="hd" style="margin-top:8px">Список зміни</div>':'')+h.names.map((x,j)=>'<div class="it" style="padding:7px 0"><div>'+(j+1)+'. '+esc(x)+'</div></div>').join('')+(h.pn&&h.pn.length?'<div class="hd" style="margin-top:8px">Продукція 🟥<span class="hb">'+h.pn.length+'</span></div>'+h.pn.map((x,j)=>'<div class="it" style="padding:7px 0"><div>'+(j+1)+'. '+esc(x)+'</div></div>').join(''):'')+(h.offp.length?'<div class="empty rd">Вихідний, не додано: '+h.offp.map(esc).join(', ')+'</div>':'')+hoNext(h)+'<div class="cb2"><button class="btn" style="flex:1" data-gc="'+i+'">📤 Опублікувати у Вайбер</button><button class="btn sec" data-ge="'+i+'">✎</button>'+(i===last?'<button class="btn sec" data-gr>↻</button><button class="btn sec" data-gd>×</button>':'')+'</div></div>').join('');
b.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">Magazyn · '+fd(D)+'</b><button data-gx>×</button></div>'+cards
+'<h3>'+(ed?'Редагувати зміну':first?'Нова зміна':'Наступна зміна')+'</h3>'
+(first||ed?'':'<div class="sg"><button data-gm="carry"'+(gd.mode==='carry'?' class="on"':'')+'>Залишити попередніх</button><button data-gm="fresh"'+(gd.mode==='fresh'?' class="on"':'')+'>Тільки Lider</button></div>')
+'<div class="row"><div style="flex:1"><label>Початок</label><input type="time" id="gs" value="'+gd.s+'"></div><div style="flex:1"><label>Кінець</label><input type="time" id="ge" value="'+gd.e+'"></div></div>'
+(hoL.length?'<div class="pr" style="margin-top:8px">🔁 Автоматично з іншого магазину: '+hoL.map(x=>'<b>'+esc(x.n)+'</b> (там '+esc(tl(x.from))+'-'+esc(tl(x.s))+')').join(', ')+'</div>':'')
+'<label style="margin-top:6px">Кого викликати'+(first?'':' / залишити')+' · відмічено '+cnt+'</label><div class="chips">'+ch(false)+'</div>'
+'<label style="margin-top:6px">Запас — тільки ті, кого відмітиш сам</label><div class="chips">'+ch(true)+'</div>'
+(w7.length?'<div class="empty rd">⚠ 7-й день '+S7W()+': '+w7.map(p=>esc(p.name)+' ('+p.s7+'-й)').join(', ')+'</div>':'')+'<label>Ім’я та прізвище вручну (через кому)</label><input type="text" id="gman" value="'+esc(gd.man)+'" placeholder="Напр. Ivanov Petro">'
+'<button class="btn '+(gd.po?'':'sec ')+'full" data-gpo style="margin-top:12px">🟥 Буфор на продукцію'+(pt?' · '+pt:'')+'</button>'
+(gd.po?'<div class="pr" style="margin-top:10px">Буфор іде на червону сторону 🟥. Ці люди автоматично додадуться в список ранкової зміни продукції на '+fd(D)+' — лідер не зможе їх забрати.</div><label>Буфор · кого відправити · відмічено '+pc+'</label><div class="chips">'+chp+'</div><label>Ім’я та прізвище вручну (через кому)</label><input type="text" id="gpm" value="'+esc(gd.pm||'')+'" placeholder="Напр. Ivanov Petro">':'')
+'<button class="btn full" data-go style="margin-top:12px">'+(ed?'Зберегти':'Згенерувати')+'</button>'
+(L.length?'<div class="row" style="margin-top:8px"><button class="btn sec" style="flex:1" data-gca>📤 Весь день у Вайбер</button><button class="btn sec" style="flex:1;color:var(--rd)" data-gz>Почати заново</button></div>':'')+'</div>';
b.firstChild.scrollTop=top?0:o;
}
$('#gen').onclick=()=>{const D=$('#wd').value;if(!D)return;if(dago(S.gen.c)>=2)S.gen={d:'',c:td(),sh:[]};if(S.gen.d!==D){if(S.gen.d&&S.gen.sh.length)S.gh[S.gen.d]=S.gen;S.gen=S.gh[D]||{d:D,c:td(),sh:[]};delete S.gh[D];save()}gd=gdraft();rgm(true);hoLoad()};
['input','change'].forEach(ev=>$('#gm').addEventListener(ev,e=>{if(!gd)return;const i=e.target.id,v=e.target.value;if(i==='gs')gd.s=v;else if(i==='ge')gd.e=v;else if(i==='gman')gd.man=v;else if(i==='gpm')gd.pm=v}));
$('#gm').onclick=e=>{
const t=e.target,b=t.closest('button');
if(!b){if(!t.closest('.sh')){gd=null;rgm()}return}
const a=n=>b.hasAttribute('data-'+n),L=S.gen.sh;let top=false;const pcf=gd.cf;gd.cf=null;
if(a('gx')){gd=null;rgm();return}
if(a('gc')){const h=L[+b.dataset.gc];gens(h);save();rn();const t=gcopy(h,+b.dataset.gc);LW.pub(t,(S.gen.d||td())+'|'+b.dataset.gc);return}
if(a('gca')){L.forEach(h=>gens(h));save();rn();const t=L.map((h,i)=>gcopy(h,i)).join('\n\n');LW.pub(t,(S.gen.d||td())+'|all');return}
if(a('gk')){const k=b.dataset.gk,i=gd.pin.indexOf(k),pp=gpeople(S.gen.d).find(p=>p.key===k);
if(i<0&&pp&&(pp.off||ohX(pp.oh,durH(gd.s,gd.e)))&&!ovOn(pp)){if(pcf!=='o:'+k){gd.cf='o:'+k;rgm();return}S.gen.ov=[...OVs(),k];save()}
if(i<0&&pp&&pp.fx&&!fxIn(pp.fx,gd.s,gd.e)&&pcf!=='x:'+k){gd.cf='x:'+k;rgm();return}
if(i>=0&&S.gen.ov&&S.gen.ov.includes(k)){S.gen.ov=S.gen.ov.filter(x=>x!==k);save()}if(i<0&&b.classList.contains('r7')&&pcf!=='g:'+k){gd.cf='g:'+k;rgm();return}if(i<0){gd.pin.push(k);const j=gd.pk.indexOf(k);if(j>=0)gd.pk.splice(j,1)}else gd.pin.splice(i,1)}
else if(a('gpk')){const k=b.dataset.gpk,i=gd.pk.indexOf(k);if(i<0&&b.classList.contains('r7')&&pcf!=='p:'+k){gd.cf='p:'+k;rgm();return}if(i<0){gd.pk.push(k);const j=gd.pin.indexOf(k);if(j>=0)gd.pin.splice(j,1)}else gd.pk.splice(i,1)}
else if(a('gpo')){gd.po=!gd.po}
else if(a('gm')){const l=L[L.length-1],c=b.dataset.gm==='carry';gd.mode=b.dataset.gm;const ab=gabs(l);gd.pin=c?l.keys.filter(k=>!ab.has(k)):MAND.slice();gd.man=c?l.man.filter(x=>!ab.has(gnm(x))).join(', '):'';gd.pk=c?(l.pkeys||[]).filter(k=>!ab.has(k)):[];gd.pm=c?((l.par&&l.par.pm)||''):'';gd.po=!!(gd.pk.length||gd.pm)}
else if(a('ge')){const h=L[+b.dataset.ge];gd={s:h.s,e:h.e,mode:'fresh',pin:h.par.pin.slice(),man:h.par.man,pk:(h.par.pk||[]).slice(),pm:h.par.pm||'',po:!!((h.par.pk||[]).length||h.par.pm),ei:+b.dataset.ge};top=true}
else if(a('go')&&gd.ei!==undefined){if(!gd.s||!gd.e)return;const o=L[gd.ei],g=gbuild({s:gd.s,e:gd.e,pin:gd.pin.slice(),man:gd.man,pk:gd.pk.slice(),pm:gd.pm},S.gen.d);if(!g.names.length)return;if(o.nid&&S.n.some(x=>x.id===o.nid))g.nid=gsync(g,o.nid);L[gd.ei]=g;save();rn();gd=gdraft();top=true}
else if(a('go')){if(!gd.s||!gd.e)return;const g=gbuild({s:gd.s,e:gd.e,pin:gd.pin.slice(),man:gd.man,pk:gd.pk.slice(),pm:gd.pm},S.gen.d);if(!g.names.length)return;L.push(g);save();gd=gdraft();top=true}
else if(a('gr')){const o=L[L.length-1],g=gbuild(o.par,S.gen.d);if(o.nid&&S.n.some(x=>x.id===o.nid))g.nid=gsync(g,o.nid);L[L.length-1]=g;save();rn();gd=gdraft()}
else if(a('gd')){L.pop();save();gd=gdraft();top=true}
else if(a('gz')){S.gen={d:S.gen.d,c:td(),sh:[]};save();gd=gdraft();top=true}
rgm(top);
};
/* Вікенд — окреме вікно «Генератор вікенду» (wkgen.html) */
$('#genw').onclick=()=>LW.wkgen();
/* Wikend у впущанні: усі нотатки на сб/нд */
const isWkD=D=>{const g=new Date(D+'T00:00').getDay();return g===0||g===6};
const isWk=n=>isWkD(nd(n));
const satOf=D=>{const d=new Date(D+'T00:00');if(d.getDay()===0)d.setDate(d.getDate()-1);return iso(d)};
const wkh=x=>x.replace(/^Magazyn/i,'Wikend');
const dtl=n=>isWk(n)?wkh(title(n)):title(n);
function wkOf(key,m){
const out={};
S.n.forEach(n=>{
if(!isWk(n)||(m&&nd(n).slice(0,7)!==m))return;
parse(n.t).forEach(r=>{
if(r.k!=='i')return;const w=pw(r.x);if(cano(w.key)!==key||!n.c[r.key])return;
const s=satOf(nd(n));(out[s]=out[s]||[]).push({d:nd(n),sl:r.sl});
});
});
return out}
const wkc=M=>{const s=new Set(),u=new Set();Object.values(M).forEach(L=>L.forEach(x=>(new Date(x.d+'T00:00').getDay()===6?s:u).add(x.d)));return{s:s.size,u:u.size}};
function wkCard(key){
const M=wkOf(key,wmo),K=Object.keys(M).sort().reverse(),C=wkc(M),CA=wkc(wkOf(key,null));
return '<div class="card"><h2>Вікенди<span class="hb yl">сб '+C.s+' · нд '+C.u+'</span></h2><div class="pr">Всього за весь час: <b>сб '+CA.s+' · нд '+CA.u+'</b></div>'+(K.length?K.map(s=>'<div class="it"><div>'+fd(s)+'–'+fd(dAdd(s,1))+'<small>'+M[s].sort((a,b)=>a.d.localeCompare(b.d)).map(x=>(new Date(x.d+'T00:00').getDay()===6?'сб':'нд')+' '+(x.sl||'—')).join(' + ')+'</small></div></div>').join(''):'<div class="empty">Вікендів за цей місяць немає</div>')+'</div>'}
/* Остання зміна */
function nfShow(gone,soon,s7,hol){s7=s7||[];hol=hol||[];window.nfA=[gone,soon,s7];
const b=$('#nf');
if(!gone.length&&!soon.length&&!s7.length&&!hol.length){b.hidden=true;return}
const w=['Сьогодні остання зміна','Завтра остання зміна','Через 2 дні остання зміна'];
b.hidden=false;
b.innerHTML='<div class="sh big"><h3>Нагадування</h3>'
+(hol.length?'<label style="color:#ffd60a">🟡 Вихідний у всіх?</label>'+hol.map(x=>'<div class="it" style="flex-wrap:wrap;background:rgba(255,214,10,.10);border-radius:14px;padding:12px;margin-bottom:8px;border:1px solid #ffd60a"><div style="flex:1 1 100%"><b style="color:#ffd60a">'+fd(x.d)+' · '+esc(x.h.t)+'</b><small>'+(x.d===td()?'Сьогодні':'Завтра')+(x.h.k==='part'?' — скорочений день. Підтверди, чи справді так буде':' — підтверди, чи справді буде вихідний у всіх')+'</small></div><div class="row" style="width:100%;margin-top:8px"><button class="btn" style="flex:1" data-hy="'+x.d+'">Так, підтверджую</button><button class="btn sec" style="flex:1" data-hn="'+x.d+'">Ні, працюємо</button></div></div>').join('')+'<div style="height:6px"></div>':'')
+(s7.length?'<label>7 днів '+S7W()+'</label>'+s7.map(x=>'<div class="it"><div><b class="rd">'+esc(x.n)+'</b><small>'+(x.t?'Сьогодні '+x.c+'-й день '+S7W()+' · завтра буде '+(x.c+1)+'-й':'Вже '+x.c+' дн. '+S7W()+' · сьогодні буде '+(x.c+1)+'-й, якщо викликати')+'</small></div></div>').join('')+'<div style="height:10px"></div>':'')
+(soon.length?'<label>Скоро закінчується умова</label>'+soon.map(x=>'<div class="it"><div><b>'+esc(x.n)+'</b><small>'+w[x.l]+' · '+fd(x.d)+'</small></div></div>').join(''):'')
+(gone.length?'<label style="margin-top:12px">Видалено зі списку</label>'+gone.map(x=>'<div class="it"><div><b>'+esc(x.n)+'</b><small>остання зміна була '+fd(x.d)+'</small></div></div>').join(''):'')
+(s7.length?'<button class="btn sec full" style="margin-top:14px" data-nf7>Не показувати сьогодні</button>':'')+'<button class="btn full" style="margin-top:'+(s7.length?'8':'14')+'px" data-nf>Зрозуміло</button></div>';
}
$('#nf').onclick=e=>{if(e.target.closest('[data-nf7]')){S.s7d=nf7sig;save();$('#nf').hidden=true;return}if(e.target.closest('[data-nf]')||!e.target.closest('.sh'))$('#nf').hidden=true};
/* Zakaz від координатора (co.zk[людина] = з якої дати): останній день — напередодні */
function zkL(k){const z=((S.co||{}).zk||{})[k];if(!z)return '';const d=new Date(z+'T12:00');d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function krOn(k,D){const r=((S.co||{}).kr||{})[k];return !!r&&D>=r.f&&D<=r.t}
function lsOf(k){const a=(S.ls||{})[k]||'',b=zkL(k);return a&&b?(a<b?a:b):a||b}
/* Здача речей: після zakaz / звільнення людина здає каску, камізельку, ключ — лідер відмічає й підтверджує */
let RET=[];const RETC={};
function retLoad(){if(!LW.api)return;LW.api({kind:'ret'}).then(j=>{RET=j.ret||[];rret()}).catch(()=>{})}
function retNew(key,why){const w=wfind(key);if(!w||!LW.api)return;LW.api({kind:'ret_new',key,name:w.name,why,v:(S.vest||{})[key]||'',k:(S.ky||{})[key]||''}).then(j=>{if(j.added)retLoad()}).catch(()=>{})}
const RETW={zakaz:'🚫 Zakaz від координатора',fired:'👋 Звільнення',del:'🗑 Видалено зі списку'};
let retOpen=false;
function rret(){const el=$('#ret');if(!el)return;if(!RET.length){el.innerHTML='';return}const T=td(),nl=RET.filter(r=>r.due<T).length,nx=RET.map(r=>r.due).sort()[0];
el.innerHTML='<div class="card"><h2 data-rtt style="margin-bottom:'+(retOpen?6:0)+'px;cursor:pointer;display:flex;align-items:center;gap:8px;white-space:nowrap">📦 Здача речей<span class="hb" style="margin-left:0">'+RET.length+'</span>'+(!retOpen?'<small style="font-weight:500;font-size:14px;color:'+(nl?'var(--rd)':'var(--mu)')+'">'+(nl?nl+' прострочено':'до '+esc(fd(nx)))+'</small>':'')+'<span class="chv" style="margin-left:auto;transition:transform .2s;transform:rotate('+(retOpen?90:0)+'deg)">›</span></h2>'+(!retOpen?'</div>':'<div class="pr" style="margin:-4px 0 6px">Забери речі протягом 1–2 днів і відміть галочками.</div>'+RET.map(r=>{const c=RETC[r.id]=RETC[r.id]||{},all=c.h&&c.v&&c.k,late=r.due<T;
const it=(k,l)=>'<label class="chk" style="margin:6px 0"><input type="checkbox" data-rg="'+esc(r.id)+'|'+k+'"'+(c[k]?' checked':'')+'> '+l+'</label>';
return '<div style="padding:10px 0;border-top:1px solid var(--bd)"><b>'+esc(r.n)+'</b><div style="font-size:12px;color:var(--mu);margin:2px 0 4px">'+(RETW[r.why]||'')+' · <span style="color:'+(late?'var(--rd)':'var(--yl)')+'">'+(late?'прострочено, було до ':'до ')+esc(fd(r.due))+'</span></div>'+(r.pr?'<div style="font-size:12px;color:var(--yl);margin:0 0 4px">🏭 Далі працює: '+esc(r.pr)+' — якщо речі залишаються в нього, тисни «Не треба»</div>':'')
+it('h','🪖 Каска')+it('v','🦺 Камізелька'+(r.v?' '+(r.v==='Lider'?'Лідер':'№'+esc(r.v)):''))+it('k','🔑 Ключ від шафки'+(r.k?' №'+esc(r.k):''))
+'<div class="row" style="margin-top:6px"><button class="btn sec" data-rs="'+esc(r.id)+'" style="flex:1">Не треба</button><button class="btn" data-ro="'+esc(r.id)+'" style="flex:1.6"'+(all?'':' disabled')+'>'+(all?'✓ Підтвердити':'Відміть усе')+'</button></div></div>'}).join('')+'</div>')}
function lsCheck(){
const T=td(),gone=[],soon=[];
Object.keys((S.co||{}).zk||{}).forEach(k=>{const w=wfind(k);if(w&&lsOf(k)<T){gone.push({n:w.name,d:lsOf(k)});delW(k)}});
Object.keys(S.ls).forEach(k=>{
const d=S.ls[k],w=wfind(k);
if(!w){delete S.ls[k];return}
if(d<T){gone.push({n:w.name,d});delW(k)}
else{const n=Math.round((dd(d)-dd(T))/DAY);if(n<=2)soon.push({n:w.name,d,l:n})}
});
if(gone.length)save();
nfShow(gone,soon,s7List(),holDue());
}
let nf7sig='';
function s7List(){const T=td(),WD=wdays(),L=[];parse(S.w,1).forEach(r=>{if(r.k!=='i')return;const w=pw(r.x),s=WD[w.key],t=!!(s&&s.has(T)),c=before(s,T,w)+(t?1:0);if(c>=6)L.push({n:w.name,c,t})});nf7sig=T+(S.s7m||'')+'|'+L.map(x=>x.n+x.c+x.t).join(',');return S.s7d===nf7sig?[]:L}
document.addEventListener('visibilitychange',()=>{if(document.hidden||!$('#nf').hidden)return;const L=s7List(),H=holDue();if(L.length||H.length)nfShow([],[],L,H)});
/* Нотатки: вікно #ntm (вибір «хто ти», закриття) */
S.nt=S.nt||'';if(S.ntP===undefined)S.ntP=false;
$('#ntm').onclick=e=>{
const me=e.target.closest('[data-me]');if(me){S.me=me.dataset.me;save();$('#ntm').hidden=true;rme();rh();return}
if(e.target.closest('[data-nx]')||!e.target.closest('.sh'))$('#ntm').hidden=true};
/* Мої години з впущання */
function autoE(m){if(!S.me)return[];const R=wdata(S.me,m),H={},T=td(),out=[];R.sh.forEach(x=>{H[x.d]=(H[x.d]||0)+x.h});
Object.keys(H).forEach(d=>out.push({id:'a'+d,d,h:H[d],off:false,auto:1}));
const w=wfind(S.me),[y,mm]=m.split('-').map(Number),O=new Set((S.o[S.me]||[]).filter(d=>d.slice(0,7)===m));
if(w)w.dates.forEach(d=>{if(d.m===mm&&(!d.y||d.y===y))O.add(y+'-'+pad(mm)+'-'+pad(d.d))});
O.forEach(d=>{if(d<=T&&!(d in H))out.push({id:'a'+d,d,h:0,off:true,auto:1})});return out}
function meEdit(){const m=$('#ntm');m.hidden=false;const W=[];parse(S.w,1).forEach(r=>{if(r.k==='i'){const w=pw(r.x);W.push(w)}});
m.innerHTML='<div class="sh big"><h3>👤 Хто ти у списку?</h3><div class="pr">Твої години й вихідні підтягнуться з вкладки «Впущання». Записи, додані вручну на певну дату, мають пріоритет.</div>'+W.map(w=>'<button class="opt'+(cano(w.key)===S.me?' on':'')+'" data-me="'+esc(cano(w.key))+'">'+esc(w.name)+'</button>').join('')+'<button class="btn sec full" data-me="" style="margin-top:4px">Не підтягувати</button></div>'}
$('#meb').onclick=e=>{if(e.target.closest('#meb1'))meEdit();else if(e.target.closest('#meb2'))nfDemo()};
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.t==='h')rh()}));
function nfDemo(){nfShow([{n:'Nowak Piotr',d:dAdd(td(),-1)}],[{n:'Kowalski Jan',d:td(),l:0},{n:'Bakun Illia',d:dAdd(td(),1),l:1},{n:'Litvinov Ivan',d:dAdd(td(),2),l:2}],[{n:'Yelkin Bogdan',c:6,t:true},{n:'Mykytenko Artem',c:6,t:false}],true)}
/* Нотатки: стікери / картки / компакт */
if(!Array.isArray(S.nts)){S.nts=S.nt?[{id:Date.now(),t:S.nt}]:[];S.nt=''}
if(!S.nst)S.nst='st';
if(!S.me2&&wfind('shevchuk ivan')){S.me='shevchuk ivan';S.me2=1;save()}
const NSN=[['st','Стікери'],['cd','Картки'],['mn','Компакт']],NTC=['#ffe36e','#ffb4c8','#b4f0c8','#b9d8ff'];
function ntList(sty,pop){
const it=S.nts.map((n,i)=>{const dt=fd(isoId(n.id))+(ntDates(n).length?' · 📅 '+ntDates(n).map(d=>fd(d)).join(', '):''),tx=esc(n.t),a=pop?'':' data-ni="'+n.id+'"',cu=pop?'':';cursor:pointer';
if(sty==='cd')return '<div class="nfc"'+a+' style="--k:#ffd60a;--kb:rgba(255,214,10,.14)'+cu+'"><i>📝</i><div><b style="font-weight:600;white-space:pre-wrap;word-break:break-word">'+tx+'</b><small>'+dt+'</small></div></div>';
if(sty==='mn')return '<div'+a+' style="--k:#ffd60a;--kb:rgba(255,214,10,.14)'+cu+'"><b style="font-weight:500;white-space:pre-wrap;word-break:break-word">'+tx+'</b><small>'+dt+'</small></div>';
return '<div class="stk"'+a+' style="background:'+NTC[i%4]+';--r:'+(i%2?1.4:-1.4)+'deg'+cu+'"><div style="white-space:pre-wrap;word-break:break-word;font-size:15px;line-height:1.35">'+tx+'</div><small>'+dt+'</small></div>'}).join('');
return sty==='st'?'<div class="nfs">'+it+'</div>':sty==='mn'?'<div class="nfm">'+it+'</div>':it}
function rnt(){const b=$('#ntc');b.className='';b.style.cssText='';b.hidden=false;
if(!S.nts.length){b.innerHTML='';return}
b.innerHTML='<div class="sg" style="margin:4px 0 0">'+NSN.map(x=>'<button data-nst="'+x[0]+'"'+(x[0]===S.nst?' class="on"':'')+'>'+x[1]+'</button>').join('')+'<button data-ntp'+(S.ntP?' class="on"':'')+'>🔔 При відкритті: '+(S.ntP?'так':'ні')+'</button></div>'+ntList(S.nst)+'<div style="height:6px"></div>'}
function ntEdit(id){const n=id?S.nts.find(x=>x.id===id):null,m=$('#ntm');m.hidden=false;
m.innerHTML='<div class="sh big"><h3>📝 '+(n?'Нотатка':'Нова нотатка')+'</h3><textarea id="nta" style="min-height:32vh" placeholder="Впиши нотатку…">'+esc(n?n.t:'')+'</textarea><label>📅 Дата (нагадаю за день до неї)</label><input type="date" id="ntr" style="width:100%;padding:12px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font:inherit;margin-bottom:12px" value="'+((n&&n.r)||'')+'"><button class="btn full" data-nsv="'+(n?n.id:'')+'">Зберегти</button><div class="row" style="margin-top:8px">'+(n?'<button class="btn sec" style="flex:1;color:var(--rd)" data-ndl="'+n.id+'">Видалити</button>':'')+'<button class="btn sec" style="flex:1" data-nx>Закрити</button></div></div>';
setTimeout(()=>{const t=$('#nta');if(t&&!n)t.focus()},50)}
function ntView(){if(!S.nts.length)return;const m=$('#ntm');m.hidden=false;
m.innerHTML='<div class="sh big"><h3>📝 Нотатки</h3><div class="sg">'+NSN.map(x=>'<button data-nsp="'+x[0]+'"'+(x[0]===S.nst?' class="on"':'')+'>'+x[1]+'</button>').join('')+'</div>'+ntList(S.nst,1)+'<button class="btn full" style="margin-top:16px" data-nx>Зрозуміло</button></div>'}
function rme(){const w=S.me?wfind(S.me):null;$('#meb').innerHTML='<button class="btn sec" id="meb1" style="flex:1;text-align:left">👤 '+(w?'Мої години з впущання: '+esc(w.name):'Я в списку: вибрати себе')+'</button>'}
$('#ntb').onclick=()=>ntEdit();
$('#ntc').onclick=e=>{const s=e.target.closest('[data-nst]');if(s){S.nst=s.dataset.nst;save();rnt();return}
if(e.target.closest('[data-ntp]')){S.ntP=!S.ntP;save();rnt();return}
const i=e.target.closest('[data-ni]');if(i)ntEdit(+i.dataset.ni)};
$('#ntm').addEventListener('click',e=>{
const sv=e.target.closest('[data-nsv]');
if(sv){const t=$('#nta').value.trim(),id=+sv.dataset.nsv,r=$('#ntr').value;if(id){const n=S.nts.find(x=>x.id===id);if(n){if(t){n.t=t;if(r)n.r=r;else delete n.r}else S.nts=S.nts.filter(x=>x.id!==id)}}else if(t)S.nts.push(r?{id:Date.now(),t,r}:{id:Date.now(),t});save();rnt();$('#ntm').hidden=true;return}
const dl=e.target.closest('[data-ndl]');if(dl){S.nts=S.nts.filter(x=>x.id!==+dl.dataset.ndl);save();rnt();$('#ntm').hidden=true;return}
const sp=e.target.closest('[data-nsp]');if(sp){S.nst=sp.dataset.nsp;save();ntView();rnt()}});
/* Копіювання нотатки: люди з продукції зі становіском (fg, pal, zwr…) йдуть у список магазину */
function ntext(n){
const P=n.p||{},A=n.a||{},B=[];let cur=null,pr=false,early=[];
parse(n.t).forEach(r=>{
if(r.k==='g'){if(cur&&!pr)cur.L.push('');return}
if(r.k==='h'){pr=!!r.pr;if(!pr){cur={h:r.x,L:[],mv:[],q:0};B.push(cur)}return}
if(A[r.key])return;
const w=pw(r.x),sp=spOf(P,r),real=sp&&sp!=='Productcia'&&sp!=='Продукція';
if((r.pr||sp==='Продукція')&&!real)return;
const tx=w.name+(w.lider?' -Lider':'')+(sp?' '+sp:'');
if(r.pr){const o={n:!!r.n,tx};if(B.length)(B.slice().reverse().find(x=>!/запас/i.test(x.h))||cur).mv.push(o);else early.push(o);return}
if(!cur){cur={h:'',L:[],mv:[],q:0};B.push(cur)}
cur.L.push((r.n?(++cur.q)+'. ':'')+tx);
});
if(early.length&&B.length)B[0].mv.unshift(...early);
return B.map(b=>{const L=b.L.slice();let t=0;while(L.length&&L[L.length-1]==='')L.pop(),t++;
b.mv.forEach(o=>L.push((o.n?(++b.q)+'. ':'')+o.tx));
return [b.h,...L].concat(t?['']:[]).join('\n')}).join('\n').replace(/\n{3,}/g,'\n\n').trim()}
function ntDates(n){const s=new Set(),T=td(),y=+T.slice(0,4);if(n.r)s.add(n.r);
const re=/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g;let m;
while((m=re.exec(n.t))){const d=+m[1],mo=+m[2];if(d<1||d>31||mo<1||mo>12)continue;const yy=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):y;let c=yy+'-'+pad(mo)+'-'+pad(d);if(!m[3]&&c<T)c=(yy+1)+'-'+pad(mo)+'-'+pad(d);s.add(c)}
return [...s].sort()}
function ntDue(){const T=td(),Y=dAdd(T,1),out=[];S.nts.forEach(n=>{ntDates(n).forEach(d=>{if(d===Y||d===T){const k=n.id+'|'+d+'|'+(d===Y?'y':'t');if(!(S.ntd||{})[k])out.push({n,d,k,tm:d===Y})}})});return out}
function ntRem(){const L=ntDue();if(!L.length)return false;const m=$('#ntm');m.hidden=false;
m.innerHTML='<div class="sh big"><h3>🔔 Нагадування з нотаток</h3><div class="nfs">'+L.map((x,i)=>'<div class="stk" style="background:'+(x.tm?'#ffe36e':'#ff9c9c')+';--r:'+(i%2?1.4:-1.4)+'deg"><b>'+(x.tm?'Завтра':'Сьогодні')+' · '+fd(x.d)+'</b><div style="white-space:pre-wrap;word-break:break-word;font-size:15px;line-height:1.35;margin-top:6px">'+esc(x.n.t)+'</div></div>').join('')+'</div><button class="btn full" style="margin-top:16px" data-nrk>Зрозуміло</button></div>';return true}
$('#ntm').addEventListener('click',e=>{if(!e.target.closest('[data-nrk]'))return;S.ntd=S.ntd||{};ntDue().forEach(x=>{S.ntd[x.k]=1});save();$('#ntm').hidden=true;if(S.ntP&&S.nts.length)ntView()});
document.addEventListener('visibilitychange',()=>{if(document.hidden||!$('#ntm').hidden)return;if(!ntRem()&&S.ntP&&S.nts.length)ntView()});
setTimeout(()=>{if(!ntRem()&&S.ntP&&S.nts.length)ntView()},0);
/* Вихідні у всіх (жовті) */
if(!S.hol2){S.hol=S.hol||{};[['2026-12-24','Вихідний','off'],['2026-12-25','Вихідний','off'],['2026-12-26','Вихідний','off'],['2026-12-31','Зазвичай працює тільки перша зміна','part'],['2027-01-01','Вихідний','off'],['2027-01-06','Вихідний (свято)','off']].forEach(x=>{if(!S.hol[x[0]])S.hol[x[0]]={t:x[1],k:x[2],st:''}});S.hol2=1;save()}
S.hol=S.hol||{};
const holGet=D=>S.hol[D],holAct=D=>!!S.hol[D]&&S.hol[D].st!=='n',holOff=D=>!!S.hol[D]&&S.hol[D].st==='y'&&S.hol[D].k!=='part';
function holDue(){const T=td(),Y=dAdd(T,1),out=[];Object.keys(S.hol).sort().forEach(d=>{const h=S.hol[d];if(!h.st&&(d===Y||d===T))out.push({d,h})});return out}
function holBanner(D){const h=S.hol[D];if(!h||h.st==='n')return '';return '<span style="display:block;margin-bottom:6px;color:#ffd60a">🟡 '+(h.k==='part'?'Скорочений день':'Вихідний у всіх')+' · '+esc(h.t)+(h.st==='y'?' · підтверджено':' · не підтверджено')+'</span>'}
let holOpen=false;
function rhol(){const T=td(),L=Object.keys(S.hol).filter(d=>d>=T).sort(),lab=h=>h.st==='y'?'✓ підтверджено':h.st==='n'?'✗ працюємо':'? не підтверджено';
const c=$('#holc');if(c)c.innerHTML='<div class="card wkd"><h2 data-hlt style="margin-bottom:'+(holOpen?6:0)+'px;cursor:pointer;display:flex;align-items:center;gap:8px;white-space:nowrap">🟡 Вихідні у всіх<span class="hb" style="margin-left:0">'+L.length+'</span>'+(!holOpen&&L.length?'<small style="font-weight:500;font-size:14px;color:var(--mu)">з '+fd(L[0])+'</small>':'')+'<span class="chv" style="margin-left:auto;transition:transform .2s;transform:rotate('+(holOpen?90:0)+'deg)">›</span></h2>'+(!holOpen?'':(L.length?L.map(d=>{const h=S.hol[d];return '<div class="it" data-hl="'+d+'" style="cursor:pointer"><div><b>'+fd(d)+' · '+esc(h.t)+'</b><small>'+(h.k==='part'?'скорочений день · ':'')+lab(h)+'</small></div><span class="chv">›</span></div>'}).join(''):'<div class="empty">Немає</div>')+'<button class="btn sec full" data-hl="" style="margin-top:10px">+ Додати вихідний</button>')+'</div>';
const m=$('#hlm');if(m){const n=L.filter(d=>S.hol[d].st!=='n'&&-dago(d)<=14);m.innerHTML=n.length?'<div class="chips" style="margin-bottom:12px">'+n.map(d=>'<span class="chip yl">🟡 '+fd(d)+' · '+esc(S.hol[d].t)+'</span>').join('')+'</div>':''}}
let hlSt='',hlOld='';
const HST=()=>[['','Не підтверджено'],['y','Підтверджено'],['n','Працюємо']].map(x=>'<button class="gp'+(x[0]===hlSt?' on':'')+'" data-hst="'+x[0]+'">'+x[1]+'</button>').join('');
function hlEdit(d){const h=d?S.hol[d]:null;hlOld=d||'';hlSt=h?h.st:'';const m=$('#ntm');m.hidden=false;
m.innerHTML='<div class="sh big"><h3>🟡 '+(h?'Вихідний у всіх':'Новий вихідний у всіх')+'</h3><label>Дата</label><input type="date" id="hld" style="width:100%;padding:12px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font:inherit;margin-bottom:10px" value="'+(d||'')+'"><label>Тип</label><select id="hlk"><option value="off"'+(h&&h.k==='part'?'':' selected')+'>Вихідний у всіх</option><option value="part"'+(h&&h.k==='part'?' selected':'')+'>Скорочений день (не всі зміни)</option></select><label style="margin-top:10px">Примітка</label><input type="text" id="hlt" placeholder="Напр. свято" value="'+esc(h?h.t:'')+'"><label style="margin-top:10px">Статус</label><div class="chips" id="hls">'+HST()+'</div><button class="btn full" data-hs style="margin-top:12px">Зберегти</button><div class="row" style="margin-top:8px">'+(h?'<button class="btn sec" style="flex:1;color:var(--rd)" data-hd>Видалити</button>':'')+'<button class="btn sec" style="flex:1" data-nx>Закрити</button></div></div>'}
$('#holc').onclick=e=>{if(e.target.closest('[data-hlt]')){holOpen=!holOpen;rhol();return}const r=e.target.closest('[data-hl]');if(r)hlEdit(r.dataset.hl)};
$('#ntm').addEventListener('click',e=>{const st=e.target.closest('[data-hst]');if(st){hlSt=st.dataset.hst;$('#hls').innerHTML=HST();return}
if(e.target.closest('[data-hs]')){const d=$('#hld').value;if(!d)return;if(hlOld&&hlOld!==d)delete S.hol[hlOld];S.hol[d]={t:$('#hlt').value.trim()||'Вихідний',k:$('#hlk').value,st:hlSt};save();$('#ntm').hidden=true;rhol();rw();return}
if(e.target.closest('[data-hd]')){delete S.hol[hlOld];save();$('#ntm').hidden=true;rhol();rw()}});
$('#nf').addEventListener('click',e=>{const y=e.target.closest('[data-hy]'),n=e.target.closest('[data-hn]');if(!y&&!n)return;const d=(y||n).dataset[y?'hy':'hn'];if(S.hol[d]){S.hol[d].st=y?'y':'n';save()}const A=window.nfA||[[],[],[]];nfShow(A[0],A[1],A[2],holDue());rhol();rw()});
lsCheck();
retLoad();document.addEventListener('visibilitychange',()=>{if(!document.hidden)retLoad()});
$('#ret').addEventListener('change',e=>{const g=e.target.dataset&&e.target.dataset.rg;if(!g)return;const[id,k]=g.split('|');(RETC[id]=RETC[id]||{})[k]=e.target.checked;rret()});
$('#ret').addEventListener('click',async e=>{if(e.target.closest('[data-rtt]')){retOpen=!retOpen;rret();return}const o=e.target.closest('[data-ro]'),sk=e.target.closest('[data-rs]');if(!o&&!sk)return;const b=o||sk,id=b.dataset.ro||b.dataset.rs;
if(sk&&!sk.dataset.s){sk.dataset.s=1;sk.textContent='Точно не треба?';setTimeout(()=>{if(sk.isConnected){delete sk.dataset.s;sk.textContent='Не треба'}},3000);return}
const c=RETC[id]||{};b.disabled=true;b.textContent='Зберігаю…';
try{await LW.api(sk?{kind:'ret_done',id,skip:1}:{kind:'ret_done',id,got:['h','v','k'].filter(k=>c[k])});const r=RET.find(x=>x.id===id);
if(o&&r){if(S.vest&&S.vest[r.key])delete S.vest[r.key];if(S.ky&&S.ky[r.key])delete S.ky[r.key];save()}
RET=RET.filter(x=>x.id!==id);rret();LW.toast(sk?'Закрито':'✓ Підтверджено · пішло в «Inwentaryzacja»',3000)}catch(err){LW.toast(err.message,4000);retLoad()}});
rh();rn();rw();rnt();rme();rhol();hoLoad();
