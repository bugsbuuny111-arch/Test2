/* Панель координатора: вихідні людей, склад людей і дані BHP магазинів 1, 2 та змін продукції A, B, C.
   Дані бере й записує через сервер (co_load / co_off / co_w / co_p); лідерам бот надсилає повідомлення. */
const $=s=>document.querySelector(s),esc=LW.esc;
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),td=()=>iso(new Date());
const fd=d=>+d.slice(8)+'.'+d.slice(5,7);
const dAdd=(d,n)=>{const x=new Date(d+'T00:00');x.setDate(x.getDate()+n);return iso(x)};
const NUM=/^\s*(\d+)\s*[.)]\s*(.+)$/,DRE=/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g;
/* Ключ людини — такий самий, як у застосунках лідерів (ім’я без дат і позначок, малими літерами) */
function pw(x){let s=x.replace(DRE,' ');const lider=/[-–—]\s*lider\b/i.test(s);
s=s.replace(/[-–—]\s*lider\b/i,' ').replace(/[-–—]\s*ранков\S*/i,' ').replace(/[-–—]\s*(?:приписан|приписк)\S*\s+\S+/i,' ').replace(/\b(zwr|skaner|pal|fg)\b/ig,' ').replace(/[,;]+/g,' ').replace(/\s+/g,' ').trim();
return{name:s,lider,key:s.toLowerCase()}}
/* Список місця: групи (заголовки) і люди */
function groups(w){const G=[];let g=null;(w||'').split('\n').forEach((raw,i)=>{const l=raw.trim();if(!l)return;const m=l.match(NUM);
if(m){if(!g){g={h:'',i:-1,p:[]};G.push(g)}const p=pw(m[2]);if(p.key)g.p.push({...p,line:i,x:m[2]})}else{g={h:l,i,p:[]};G.push(g)}});return G}
function renum(w){let c=0;return w.split('\n').map(l=>{const m=l.match(NUM);return m?(++c)+'. '+m[2]:l}).join('\n')}
let P=[],DEFS={},cur='m1',sel=null,mo=td().slice(0,7),cmo=mo,rg={a:null,b:null};
const wOf=p=>p.w!==null?p.w:(DEFS[p.id]||'');
async function api(b){const j=await LW.api(b);if(j.error)throw new Error(j.error);return j}
async function load(){
if(!Object.keys(DEFS).length){try{const t=await (await fetch('prod.js?v=18')).text(),m=t.match(/const DEFS=(\{.*?\});\n/);if(m)DEFS=JSON.parse(m[1])}catch(e){}}
const j=await api({kind:'co_load'});P=j.places;if(sel)sel=people().find(x=>x.key===sel.key)||null;render()}
/* Усі люди з усіх місць */
function people(){const M=new Map();P.forEach(p=>groups(wOf(p)).forEach(g=>g.p.forEach(x=>{let o=M.get(x.key);if(!o){o={key:x.key,name:x.name,pl:[]};M.set(x.key,o)}if(!o.pl.includes(p.id))o.pl.push(p.id)})));return[...M.values()].sort((a,b)=>a.name.localeCompare(b.name))}
const pname=id=>(P.find(p=>p.id===id)||{}).name||id;
const plTags=L=>L.map(id=>'<span class="pl2">'+esc(pname(id).replace('Продукція · ','Прод. '))+'</span>').join('');
function ranges(L){L=[...new Set(L)].sort();const R=[];L.forEach(d=>{const r=R[R.length-1];if(r&&dAdd(r[1],1)===d)r[1]=d;else R.push([d,d])});return R}
function busy(b,on,t){b.disabled=on;if(on){b.dataset.t=b.textContent;b.textContent=t||'Зберігаю…'}else if(b.dataset.t)b.textContent=b.dataset.t}
const sentT=j=>j.sent?' · повідомлено лідерам: '+j.sent:'';

/* ───── Вихідні: календар, як у лідерів (тапни перший і останній день) ───── */
const MN0=['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
function rgDays(){const o=[];if(!rg.a)return o;for(let d=rg.a;d<=(rg.b||rg.a);d=dAdd(d,1))o.push(d);return o}
function selOffs(){const O=new Set();if(!sel)return O;P.forEach(p=>{if(!sel.pl.includes(p.id))return;((p.o||{})[sel.key]||[]).forEach(d=>O.add(d));
groups(wOf(p)).forEach(g=>g.p.forEach(x=>{if(x.key!==sel.key)return;(x.x.match(DRE)||[]).forEach(t=>{const[d,m,y]=t.split('.').map(Number);const Y=y?(y<100?2000+y:y):+cmo.slice(0,4);if(m>=1&&m<=12&&d>=1&&d<=31)O.add(Y+'-'+pad(m)+'-'+pad(d))})}))});return O}
function vcal(){const[y,m]=cmo.split('-').map(Number),n=new Date(y,m,0).getDate(),lead=(new Date(y,m-1,1).getDay()+6)%7,O=selOffs(),R=new Set(rgDays());
let h=['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].map(x=>'<span>'+x+'</span>').join('')+'<i></i>'.repeat(lead);
for(let i=1;i<=n;i++){const c=y+'-'+pad(m)+'-'+pad(i);h+='<b data-c="'+c+'" class="'+(R.has(c)?'s':O.has(c)?'o':'')+(c===td()?' t':'')+'">'+i+'</b>'}
return '<div class="cal"><div class="ch2"><button data-cm="-1">‹</button><b>'+MN0[m-1]+' '+y+'</b><button data-cm="1">›</button></div><div class="cg">'+h+'</div>'+(rg.a?'<div class="cb2"><button class="btn" style="flex:1" data-ac="1">Вихідні · '+R.size+' дн.</button><button class="btn sec" style="flex:1" data-ac="0">Зняти</button></div>':'<div class="empty">Тапни перший і останній день вихідних</div>')+'</div>'}
function rv(){
$('#vsel').innerHTML=sel?'<div class="sel"><div><b>'+esc(sel.name)+'</b><br>'+plTags(sel.pl)+'</div><button class="x" data-vx style="border:0;background:none;color:var(--mu);font-size:20px;cursor:pointer">×</button></div>':'';
$('#vq').hidden=!!sel;$('#vcal').innerHTML=sel?vcal():'';
const q=$('#vq').value.trim().toLowerCase();
$('#vsug').innerHTML=sel||!q?'':people().filter(x=>x.key.includes(q)).slice(0,30).map(x=>'<div class="pp" data-vp="'+esc(x.key)+'"><div><b>'+esc(x.name)+'</b><small>'+plTags(x.pl)+'</small></div></div>').join('')||'<div class="empty">Нікого не знайдено</div>';
/* записи координатора з усіх місць: людина → дати → місця */
const M=new Map(),old=dAdd(td(),-7),names=new Map(people().map(x=>[x.key,x.name]));
P.forEach(p=>Object.entries((p.co||{}).o||{}).forEach(([k,L])=>{let o=M.get(k);if(!o){o={key:k,d:new Set(),pl:new Set()};M.set(k,o)}L.forEach(d=>{if(d>=old)o.d.add(d)});o.pl.add(p.id)}));
const rows=[];M.forEach(o=>ranges([...o.d]).forEach(r=>rows.push({...o,r})));rows.sort((a,b)=>a.r[0].localeCompare(b.r[0]));
$('#vlist').innerHTML=rows.length?rows.map(x=>'<div class="pp"><div><b>'+esc(names.get(x.key)||x.key)+'</b> · '+fd(x.r[0])+(x.r[1]!==x.r[0]?'–'+fd(x.r[1]):'')+'<small>'+plTags([...x.pl])+'</small></div><button class="x" data-vd="'+esc(x.key)+'|'+x.r[0]+'|'+x.r[1]+'|'+[...x.pl].join(',')+'">×</button></div>').join(''):'<div class="empty">Поки немає. Знайди людину вище й обери дати.</div>';
}
$('#vq').oninput=rv;
$('#v').addEventListener('click',async e=>{
const p=e.target.closest('[data-vp]');if(p){sel=people().find(x=>x.key===p.dataset.vp);$('#vq').value='';rg={a:null,b:null};cmo=td().slice(0,7);rv();return}
if(e.target.closest('[data-vx]')){sel=null;rg={a:null,b:null};rv();$('#vq').focus();return}
const t=e.target;
if(t.dataset.c){const c=t.dataset.c;rg=(!rg.a||rg.b)?{a:c,b:null}:(c<rg.a?{a:c,b:rg.a}:{a:rg.a,b:c});rv();return}
if(t.dataset.cm){cmo=(()=>{const x=new Date(+cmo.slice(0,4),+cmo.slice(5)-1+(+t.dataset.cm),1);return x.getFullYear()+'-'+pad(x.getMonth()+1)})();rv();return}
if(t.dataset.ac&&sel&&rg.a){const del=t.dataset.ac==='0',f=rg.a,to=rg.b||rg.a;if(rgDays().length>62)return LW.toast('Не більше 62 днів за раз');
t.disabled=true;t.textContent='Зберігаю…';try{const j=await api({kind:'co_off',del,key:sel.key,name:sel.name,from:f,to,places:sel.pl});LW.toast((del?'Вихідні знято':'✓ Вихідні збережено')+sentT(j),3500);rg={a:null,b:null};await load()}catch(err){LW.toast(err.message,4000);rv()}return}
const d=e.target.closest('[data-vd]');if(d){const[k,a,b,pl]=d.dataset.vd.split('|'),nm=(people().find(x=>x.key===k)||{}).name||k;
if(!d.dataset.s){d.dataset.s=1;d.textContent='✓?';d.title='Тапни ще раз, щоб скасувати';setTimeout(()=>{delete d.dataset.s;d.textContent='×'},3000);return}
d.disabled=true;try{const j=await api({kind:'co_off',del:true,key:k,name:nm,from:a,to:b,places:pl.split(',')});LW.toast('Вихідний скасовано'+sentT(j),3500);await load()}catch(err){LW.toast(err.message,4000);d.disabled=false}}
});

/* ───── Люди: повна інформація, як у лідерів ───── */
const isPr=p=>p.id.startsWith('pr-');
const MN=['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
const mlabel=m=>MN[+m.slice(5)-1]+' '+m.slice(0,4);
const shiftM=(m,d)=>{const x=new Date(+m.slice(0,4),+m.slice(5)-1+d,1);return x.getFullYear()+'-'+pad(x.getMonth()+1)};
const f=n=>(Math.round(n*100)/100).toLocaleString('uk-UA');
const DL=d=>new Date(d+'T00:00').toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'short'});
const RGX=/(\d{1,2})(?::(\d{2}))?\s*[-–—]\s*(\d{1,2})(?::(\d{2}))?/;
const hrsOf=h=>{const m=h.match(RGX);if(!m)return 0;const a=+m[1]+(+m[2]||0)/60,b=+m[3]+(+m[4]||0)/60;if(a>24||b>24)return 0;let d=b-a;if(d<=0)d+=24;return d};
const sideOfH=t=>/зелен|🟩/i.test(t)?'z':/червон|🟥/i.test(t)?'w':'';
const mins=v=>{const[a,b]=String(v).split(':').map(Number);return a*60+(b||0)},hm=m=>{m=((m%1440)+1440)%1440;return Math.floor(m/60)+':'+pad(m%60)};
/* Розбір списку зміни — так само, як у застосунках лідерів (ключі мають збігатися з відмітками впущання) */
function parseN(t,mt){const out=[];let prev=false,h='',hr=0,hl='';
(t||'').split('\n').forEach(raw=>{const l=raw.trim();if(!l){prev=false;return}const m=l.match(NUM);
if(m){const x=m[2].trim();out.push({x,key:h+'|'+x.toLowerCase(),hh:hr,sl:hl});prev=true;return}
if(prev&&l.split(/\s+/).length<=4&&!/[\d:]/.test(l)&&!/\p{Extended_Pictographic}/u.test(l)){out.push({x:l,key:h+'|'+l.toLowerCase(),hh:hr,sl:hl});return}
h=l;prev=false;let t2=hrsOf(l),s2='';if(t2)s2=l.match(RGX)[0].replace(/\s+/g,'');
else if(mt){const m0=mt[sideOfH(l)];if(m0){const dm=((mins(m0.e)-mins(m0.s))+1440)%1440;t2=(dm||1440)/60;s2=hm(mins(m0.s))+'-'+hm(mins(m0.e))}}
if(t2){hr=t2;hl=s2}});return out}
const ndOf=n=>n.d||iso(new Date(n.id));
/* Статистика місця за місяць: години, зміни, вихідні дні тижня, прогули */
function pstats(p,m){const M={},al=p.al||{},cano=k=>al[k]||k;
(p.n||[]).forEach(n=>{const D=ndOf(n);if(D.slice(0,7)!==m)return;const A=n.a||{},H=n.h||{},C=n.c||{},wd=new Date(D+'T00:00').getDay();
parseN(n.t,n.mt).forEach(r=>{const k=cano(pw(r.x).key),o=M[k]||(M[k]={h:0,days:new Set(),sa:new Set(),su:new Set(),sh:[],ab:[]});
if(C[r.key]){const hx=H[r.key]!=null?H[r.key]:r.hh;o.h+=hx;o.days.add(D);const z=o.sh.find(q=>q.d===D);if(z){z.h+=hx;z.sl=(z.sl||'—')+' + '+(r.sl||'—')}else o.sh.push({d:D,sl:r.sl,h:hx});if(wd===6)o.sa.add(D);if(wd===0)o.su.add(D)}
else if(A[r.key])o.ab.push({d:D,sl:r.sl})})});
if(p.id==='dur')durAuto(p,m,M);return M}
/* DUR: години рахуються самі — кожен робочий день (DURW), крім вихідних від координатора, з дати додавання до сьогодні */
const DURH=10,DURW=[1,2,3,4,5];
function durAuto(p,m,M){const T=td(),y=+m.slice(0,4),mm=+m.slice(5),n=new Date(y,mm,0).getDate();
groups(wOf(p)).forEach(g=>g.p.forEach(x=>{const off=new Set(poffs(p,x,m)),st=(p.ad||{})[x.key]||((p.bhp||{})[x.key]||{}).nw||'';
const o=M[x.key]||(M[x.key]={h:0,days:new Set(),sa:new Set(),su:new Set(),sh:[],ab:[]});
for(let d=1;d<=n;d++){const D=m+'-'+pad(d);if(D>T)break;if(st&&D<st)continue;const wd=new Date(D+'T00:00').getDay();
if(!DURW.includes(wd)||off.has(D)||o.days.has(D))continue;o.h+=DURH;o.days.add(D);o.sh.push({d:D,sl:'авто',h:DURH});if(wd===6)o.sa.add(D);if(wd===0)o.su.add(D)}
o.sh.sort((a,b)=>a.d<b.d?-1:1)}))}
function poffs(p,x,m){const y=+m.slice(0,4),mm=+m.slice(5),O=new Set(((p.o||{})[x.key]||[]).filter(d=>d.slice(0,7)===m));
(x.x.match(/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g)||[]).forEach(t=>{const[d,mo,yy]=t.split('.').map(Number);const Y=yy?(yy<100?2000+yy:yy):0;if(mo===mm&&(!Y||Y===y))O.add(m+'-'+pad(d))});
return[...O].sort()}
const ejeT=v=>v===1?'є':v===0?'нема':'—';
function info(p,x,m,ST){const s=ST[x.key]||{h:0,days:new Set(),sa:new Set(),su:new Set(),sh:[],ab:[]},off=poffs(p,x,m);
return{s,off,vest:(p.vest||{})[x.key]||'',ky:(p.ky||{})[x.key]||'',eje:(p.eje||{})[x.key],ad:(p.ad||{})[x.key]||'',ls:(p.ls||{})[x.key]||'',b:(p.bhp||{})[x.key]||{}}}
/* Вкладки: місця + вікендові зміни (люди змін A і C з позначкою WB / WA) + DUR (лише координатор) */
const VIEWS=[['m1','Магазин 1'],['m2','Магазин 2'],['pr-a','Продукція A'],['pr-b','Продукція B'],['pr-c','Продукція C'],['wb','Вікенд WB','pr-a','WB'],['wa','Вікенд WA','pr-c','WA'],['dur','DUR']];
const vOf=id=>{const v=VIEWS.find(x=>x[0]===id)||VIEWS[0];return{id:v[0],name:v[1],pl:v[2]||v[0],wk:v[3]||''}};
const WKP={'pr-a':'WB','pr-c':'WA'};
const wkHd=h=>/вікенд|weekend/i.test(h)||/(^|[^\p{L}])W[AB]([^\p{L}]|$)/u.test(h)?((h.match(/W[AB]/)||[])[0]||'WK'):'';
const wkG=new Map();
const wkGrp=p=>{const w=wOf(p),c=wkG.get(p.id);if(c&&c.w===w)return c.m;const m={};groups(w).forEach(g=>{const l=g.h?wkHd(g.h):'';if(l)g.p.forEach(x=>m[x.key]=l==='WK'?(WKP[p.id]||'WK'):l)});wkG.set(p.id,{w,m});return m};
const wkx=(p,k)=>{const b=(p.bhp||{})[k]||{};return b.wk||(/^W[AB]$/.test(b.zm||'')?b.zm:'')||wkGrp(p)[k]||''};
const isNewx=(p,k)=>{const n=((p.bhp||{})[k]||{}).nw;return !!n&&(Date.now()-new Date(n+'T00:00').getTime())/864e5<3};
const kindOf=p=>p.id==='dur'?'dur':isPr(p)?'pr':'mag';
const badges=(p,k)=>(isNewx(p,k)?' <span class="pl2" style="background:#34c759;color:#fff">NEW</span>':'')+(wkx(p,k)?' <span class="pl2" style="color:#fff;background:#ff9500;font-weight:800">'+wkx(p,k)+'</span>':'');
function rl(){const v=vOf(cur),p=P.find(x=>x.id===v.pl);if(!p)return;cur=v.id;
$('#lp').innerHTML=VIEWS.map(x=>'<button data-lp="'+x[0]+'"'+(x[0]===cur?' class="on"':'')+'>'+esc(x[1])+'</button>').join('');
$('#lmon').innerHTML='<button data-lmo="-1">‹</button><b>'+mlabel(mo)+'</b><button data-lmo="1">›</button>';
let G=groups(wOf(p));const ST=pstats(p,mo);
if(v.wk)G=G.map(g=>({...g,p:g.p.filter(x=>wkx(p,x.key)===v.wk)})).filter(g=>g.p.length);
$('#ll').innerHTML=G.length?G.map(g=>'<div class="card">'+(g.h?'<h2>'+esc(g.h)+'<span class="hb">'+g.p.length+'</span></h2>':'')+(g.p.length?g.p.map(x=>{const I=info(p,x,mo,ST);
return '<div class="pp" data-li="'+x.line+'" style="cursor:pointer"><div><b'+(wkx(p,x.key)?' style="color:#4da3ff"':'')+'>'+esc(x.name)+'</b>'+(x.lider?' <span class="pl2">Lider</span>':'')+badges(p,x.key)+(tagOf(x.x)?' <span class="pl2">📍 '+esc(tagOf(x.x))+'</span>':'')+'<small>'+f(I.s.h)+' год · '+I.s.days.size+' зм · вих. '+I.off.length+(I.s.ab.length?' · <span style="color:var(--rd)">★'+I.s.ab.length+'</span>':'')+(I.vest?' · 🦺 '+esc(I.vest):'')+(I.ky?' · 🗄 '+esc(I.ky):'')+(I.b.pc?' · 🔖 '+esc(I.b.pc):'')+(I.eje!==undefined?' · EJE '+ejeT(I.eje):'')+'</small></div><span class="chv">›</span></div>'}).join(''):'<div class="empty">Порожньо</div>')+'</div>').join('')+(v.id==='dur'?'<div class="pr" style="margin:-4px 4px 14px">⏱ Години DUR рахуються самі: '+DURH+' год щодня пн–пт, крім вихідних. Познач вихідний у «📅 Вихідні» — ці дні не рахуються.</div>':''):'<div class="card"><div class="empty">'+(v.wk?'На вікендовій зміні '+v.wk+' ще нікого. Познач людину зі зміни '+(v.wk==='WB'?'A':'C')+' (BHP → «Вікендова зміна») або додай нового.':'Список порожній. Додай першу людину.')+'</div></div>';
}
function detail(p,i){const x=groups(wOf(p)).flatMap(g=>g.p.map(z=>({...z,g:g.h}))).find(z=>z.line===i);if(!x)return;
const ST=pstats(p,mo),I=info(p,x,mo,ST),s=I.s,box=$('#ntm');box.hidden=false;
const sec=(t,L,e)=>'<div class="card"><h2>'+t+'<span class="hb">'+L.length+'</span></h2>'+(L.length?L.join(''):'<div class="empty">'+e+'</div>')+'</div>';
box.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">'+esc(x.name)+(x.lider?' <span class="pl2">Lider</span>':'')+'</b><button data-dx>×</button></div>'
+'<div style="color:var(--mu);font-size:14px;margin:-4px 0 10px">'+esc(p.name)+(x.g?' · '+esc(x.g):'')+'</div>'
+'<div class="mon"><button data-dmo="-1">‹</button><b>'+mlabel(mo)+'</b><button data-dmo="1">›</button></div>'
+'<div class="grid" style="grid-template-columns:repeat(4,1fr)"><div><b>'+f(s.h)+'</b>годин</div><div><b>'+s.days.size+'</b>змін</div><div><b>'+I.off.length+'</b>вихідних</div><div><b style="color:var(--rd)">'+s.ab.length+'</b>не вийшов</div></div>'
+'<div class="grid"><div><b>'+s.sa.size+'</b>субот</div><div><b>'+s.su.size+'</b>неділь</div><div><b>'+(I.eje===1?'є':I.eje===0?'нема':'—')+'</b>EJE</div></div>'
+'<div class="card"><h2>BHP<button class="btn sec" data-de style="margin-left:auto;padding:6px 12px;font-size:13px">✎ Змінити</button></h2>'+bhpRows(p,x,I).map(r=>'<div class="it"><div>'+r[0]+'</div><div class="r">'+esc(r[1]||'—')+'</div></div>').join('')+'</div>'
+'<div class="card">'+[['📅 Додано',I.ad?fd(I.ad)+'.'+I.ad.slice(0,4):'—'],['⏹ Остання зміна',I.ls?fd(I.ls)+'.'+I.ls.slice(0,4):'—']].map(r=>'<div class="it"><div>'+r[0]+'</div><div class="r">'+esc(r[1])+'</div></div>').join('')+'</div>'
+sec('Робочі зміни',s.sh.slice().sort((a,b)=>a.d.localeCompare(b.d)).map(z=>'<div class="it"><div>'+DL(z.d)+'<small>'+esc(z.sl||'—')+'</small></div><div class="r">'+f(z.h)+' год</div></div>'),'Змін за цей місяць немає')
+sec('Не вийшов <span style="color:var(--rd)">★</span>',s.ab.map(z=>'<div class="it"><div>'+DL(z.d)+'<small>'+esc(z.sl||'')+'</small></div><span style="color:var(--rd)">★</span></div>'),'Прогулів немає')
+'<div class="card"><h2>Вихідні<span class="hb">'+I.off.length+'</span></h2>'+(I.off.length?'<div class="chips">'+I.off.map(d=>'<span class="chip rd">'+DL(d)+'</span>').join('')+'</div>':'<div class="empty">Вихідних за цей місяць немає</div>')+'</div>'
+(isPr(p)?(()=>{const ln=wOf(p).split('\n')[i]||'',m=ln.match(NUM),sd=sideOfLine(wOf(p),i),t=m?tagOf(m[2]):'';return '<button class="btn sec full" data-das style="margin-bottom:8px">📍 Приписка: '+(sd?SDN[sd][1]+' '+SDN[sd][0]:'без сторони')+(t?' · '+esc(t):'')+' ✎</button>'})():'')+(WKP[p.id]?'<button class="btn sec full" data-dwk style="margin-bottom:8px;'+(wkx(p,x.key)?'color:#4da3ff;border-color:#0a84ff':'')+'">'+(wkx(p,x.key)?'🔵 На вікендовій зміні '+WKP[p.id]+' · прибрати':'➕ Додати на вікендову зміну '+WKP[p.id])+'</button>':'')+'<button class="btn sec full" data-dm style="margin-bottom:8px">⇄ Перевести в інше місце</button><button class="btn sec full" data-dd style="color:var(--rd)">Видалити зі списку</button></div>';
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-dx]')){box.hidden=true;return}
const mb=e.target.closest('[data-dmo]');if(mb){mo=shiftM(mo,+mb.dataset.dmo);rl();detail(p,i);return}
if(e.target.closest('[data-dm]')){moveSheet(p,i);return}
if(e.target.closest('[data-das]')){asgSheet(p,i);return}
if(e.target.closest('[data-de]')){editBhp(p,x,i);return}
const wb=e.target.closest('[data-dwk]');if(wb){const on=!!wkx(p,x.key),cb=(p.bhp||{})[x.key]||{},bh={wk:on?'':WKP[p.id]};if(/^W[AB]$/.test(cb.zm||''))bh.zm='';busy(wb,true);try{const W0=wOf(p),ln=(W0.split('\n')[i]||'').match(NUM),gh=(groups(W0).find(g=>g.p.some(z=>z.line===i))||{}).h,inW=isWkH(gh);let nw=null;if(ln){const rest=delLine(W0,i);if(!on&&!inW)nw=wkAdd(rest,WKP[p.id],lineName(ln[2]));else if(on&&inW)nw=addTo(p,rest,-1,lineName(ln[2]))}if(nw!==null)await api({kind:'co_w',place:p.id,w:renum(nw),base:p.w,note:on?'Прибрано з вікенду: '+x.name:'📅 На вікенд '+WKP[p.id]+': '+x.name,p:{key:x.key,bhp:bh}});else await api({kind:'co_p',place:p.id,p:{key:x.key,bhp:bh}});LW.toast(on?'Прибрано з вікендової зміни':'✓ Додано на вікендову зміну '+WKP[p.id]);await load();detail(P.find(z=>z.id===p.id),i)}catch(err){LW.toast(err.message,4500);busy(wb,false)}return}
const d=e.target.closest('[data-dd]');if(d){if(!d.dataset.s){d.dataset.s=1;d.textContent='Точно видалити? Тапни ще раз';return}
d.disabled=true;try{const j=await saveW(p,delLine(wOf(p),i),'Видалено зі списку: '+x.name);LW.toast('Видалено'+sentT(j),3500);box.hidden=true;await load()}catch(err){LW.toast(err.message,4500);d.disabled=false}}}}
async function saveW(p,w,note){return api({kind:'co_w',place:p.id,w:renum(w),base:p.w,note})}
const NEWH='Нові 🆕';
function addLine(w,gi,name){const L=w.split('\n');if(gi<0||!L[gi]){while(L.length&&!L[L.length-1].trim())L.pop();L.push('0. '+name);return L.join('\n')}
let at=gi+1;while(at<L.length&&L[at].trim()&&NUM.test(L[at]))at++;L.splice(at,0,'0. '+name);return L.join('\n')}
/* Продукція: у групу «Нові» (сторону й час обирає лідер) */
function addTo(p,w,gi,name){if(isPr(p)){const g=groups(w).find(z=>z.h===NEWH);if(g)return addLine(w,g.i,name);const t=w.replace(/\s+$/,'');return(t?t+'\n\n':'')+NEWH+'\n0. '+name}
return addLine(w,gi,name)}
const delLine=(w,i)=>{const L=w.split('\n');L.splice(i,1);return L.join('\n')};
/* Вікенд WA/WB — окрема спільна група «Вікенд X» в кінці списку (сервер синхронізує її між змінами A/B/C) */
const isWkH=h=>/вікенд|weekend/i.test(h||'')||/^W[AB]\b/.test(h||'');
function wkAdd(w,lab,name){const g=groups(w).find(z=>z.h&&isWkH(z.h)&&new RegExp('\\b'+lab+'\\b').test(z.h));if(g)return addLine(w,g.i,name);const t=w.replace(/\s+$/,'');return(t?t+'\n\n':'')+'Вікенд '+lab+'\n0. '+name}
const lineName=raw=>raw.replace(/\s+/g,' ').trim();
$('#lp').onclick=e=>{const b=e.target.closest('[data-lp]');if(b){cur=b.dataset.lp;rl()}};
$('#lmon').onclick=e=>{const b=e.target.closest('[data-lmo]');if(b){mo=shiftM(mo,+b.dataset.lmo);rl()}};
/* Новий працівник: окреме вікно */
function newSheet(){const box=$('#ntm');box.hidden=false;
box.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">➕ Новий працівник</b><button data-nx>×</button></div>'
+'<label>Прізвище та ім’я</label><input type="text" id="nn" placeholder="Напр. Kowalski Jan" maxlength="80" autocomplete="off" style="margin-bottom:10px">'
+'<label>Куди</label><select id="nv" style="margin-bottom:10px">'+VIEWS.map(x=>'<option value="'+x[0]+'"'+(x[0]===cur?' selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select>'
+'<div id="ngw"><label>Група</label><select id="ng" style="margin-bottom:10px"></select></div><div id="nbf"></div><p class="hint" id="nh"></p><button class="btn full" data-ns style="margin-top:8px">Додати</button></div>';
const upd=()=>{const v=vOf($('#nv').value),p=P.find(x=>x.id===v.pl),k=kindOf(p),G=groups(wOf(p));
$('#ngw').hidden=k!=='mag';$('#ng').innerHTML=G.filter(g=>g.h).map(g=>'<option value="'+g.i+'">'+esc(g.h)+'</option>').join('')+'<option value="-1">(в кінець списку)</option>';
$('#nbf').innerHTML=bhpForm(p,{wkf:!!v.wk},false);
$('#nh').textContent=k==='mag'?'Лідер магазину отримає повідомлення в боті й допише решту (камізелька, шафка…). Біля людини 3 дні буде позначка NEW.':k==='pr'?'Лідер зміни отримає повідомлення в боті: людина з’явиться в групі «Нові 🆕» з позначкою NEW (3 дні); сторону, час і печатку дає лідер.'+(v.wk?' Позначка вікендової зміни '+v.wk+'.':''):'DUR бачить лише координатор.'};
$('#nv').onchange=upd;upd();setTimeout(()=>$('#nn').focus(),50);
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-nx]')){box.hidden=true;return}
const b=e.target.closest('[data-ns]');if(!b)return;const nm=$('#nn').value.trim().replace(/\s+/g,' ');if(!nm)return LW.toast('Впиши прізвище та ім’я');
const v=vOf($('#nv').value),p=P.find(x=>x.id===v.pl),k0=kindOf(p),w=wOf(p),k=pw(nm).key;if(groups(w).some(g=>g.p.some(x=>x.key===k)))return LW.toast('Ця людина вже є в '+p.name);
const gi=+$('#ng').value,gh=k0==='pr'?NEWH:(groups(w).find(g=>g.i===gi)||{}).h,bp=readBhp('#nbf');bp.key=k;bp.bhp.nw=td();
const note=k0==='mag'?'🆕 Новий працівник (NEW): '+nm+(gh?' ('+gh+')':'')+'.\nВпиши номер камізельки, шафку, EJE й дати навчань (картка працівника → BHP → «Заповнити»).'
:k0==='pr'?'🆕 Новий працівник (NEW): '+nm+(bp.bhp.wk?' · вікендова зміна '+bp.bhp.wk:'')+'.\nОбери сторону й час, видай печатку (за потреби ключ від шафки) — картка працівника → BHP → «Заповнити».':'';
busy(b,true,'Додаю…');try{const j=await api({kind:'co_w',place:p.id,w:renum(k0==='pr'&&bp.bhp.wk?wkAdd(w,bp.bhp.wk,nm):addTo(p,w,gi,nm)),base:p.w,note,p:bp});LW.toast('✓ Додано'+sentT(j),3500);box.hidden=true;cur=v.id;await load()}catch(err){LW.toast(err.message,4500);busy(b,false)}}}
$('#lnew').onclick=newSheet;
$('#ll').onclick=e=>{const r=e.target.closest('[data-li]');if(r)detail(P.find(x=>x.id===vOf(cur).pl),+r.dataset.li)};
/* Приписка людини зміни: сторона (група списку) і машина (« - приписка BGR2» у рядку) */
const TGR=/\s*[-–—]\s*(?:приписан|приписк)\S*\s+(\S+)/i,SDN={z:['Зелена','🟩','Зелена сторона 🟩'],w:['Червона','🟥','Червона сторона 🟥']};
const MCD=['BGR2','BGR3','BGR6','BGR8','BG12','BG13','IG07','IG19','PAL1'];
const tagOf=raw=>((raw||'').match(TGR)||[])[1]||'';
function sideOfLine(w,i){let s='';w.split('\n').slice(0,i).forEach(l=>{const t=l.trim();if(t&&!NUM.test(t))s=sideOfH(t)});return s}
function asgText(w,i,side,tag){tag=(tag||'').trim().replace(/\s+/g,'');let L=w.split('\n');const m=L[i].match(NUM);if(!m)return w;
const line='0. '+m[2].replace(TGR,'').trim()+(tag?' - приписка '+tag:''),cs=sideOfLine(w,i);
if(!side||side===cs){L[i]=line;return L.join('\n')}
L.splice(i,1);const isH=l=>l.trim()&&!NUM.test(l.trim());const hs=L.findIndex(l=>isH(l)&&sideOfH(l)===side);
if(hs<0){while(L.length&&!L[L.length-1].trim())L.pop();L.push('',SDN[side][2],line)}
else{let j=hs+1,last=hs;while(j<L.length&&!isH(L[j])){if(NUM.test(L[j].trim()))last=j;j++}L.splice(last+1,0,line)}
return L.join('\n')}
function asgSheet(p,i,st){const w=wOf(p),m=w.split('\n')[i].match(NUM);if(!m)return;const nm=pw(m[2]).name;
st=st||{s:sideOfLine(w,i)||'w',t:tagOf(m[2])};const ms=new Set(MCD);groups(w).forEach(g=>g.p.forEach(x=>{const t=tagOf(x.x);if(t)ms.add(t)}));
const box=$('#ntm');box.hidden=false;
box.innerHTML='<div class="sh"><h3>📍 Приписка: '+esc(nm)+'</h3><label>Сторона</label><div class="row">'+['z','w'].map(s=>'<button class="btn '+(st.s===s?'':'sec')+'" data-as="'+s+'" style="flex:1">'+SDN[s][1]+' '+SDN[s][0]+'</button>').join('')+'</div><label style="margin-top:12px">Машина / приписка</label><input type="text" id="asi" value="'+esc(st.t)+'" placeholder="напр. BGR2"><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">'+[...ms].sort().map(t=>'<span class="pl2" data-ac="'+esc(t)+'" style="cursor:pointer;font-size:14px;padding:6px 10px">'+esc(t)+'</span>').join('')+'</div><div class="row" style="margin-top:12px"><button class="btn sec" data-ax style="flex:1">Скасувати</button><button class="btn" data-av style="flex:1">Зберегти</button></div></div>';
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-ax]')){detail(p,i);return}
const a=e.target.closest('[data-as]');if(a){asgSheet(p,i,{s:a.dataset.as,t:$('#asi').value});return}
const c=e.target.closest('[data-ac]');if(c){$('#asi').value=c.dataset.ac;return}
const b=e.target.closest('[data-av]');if(!b)return;const t=$('#asi').value.trim().replace(/\s+/g,'');busy(b,true);
try{const j=await saveW(p,asgText(w,i,st.s,t),'📍 Приписка: '+nm+' — '+(st.s?SDN[st.s][2]:'')+(t?', '+t:''));LW.toast('✓ Збережено'+sentT(j),3500);box.hidden=true;await load()}catch(err){LW.toast(err.message,4500);busy(b,false)}}}
function moveSheet(p,i){const x=wOf(p).split('\n')[i].match(NUM);if(!x)return;const nm=pw(x[2]).name,raw=x[2];
const box=$('#ntm');box.hidden=false;
box.innerHTML='<div class="sh"><h3>Перевести: '+esc(nm)+'</h3><div class="pr" style="color:var(--mu);margin-bottom:10px">Зараз: '+esc(p.name)+'. Обери, куди перевести:</div>'+P.filter(q=>q.id!==p.id).map(q=>'<button class="opt" data-mt="'+q.id+'" style="text-align:left">'+esc(q.name)+'</button>').join('')+'<button class="btn sec full" data-mx>Скасувати</button></div>';
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-mx]')){box.hidden=true;return}
const b=e.target.closest('[data-mt]');if(!b)return;const q=P.find(z=>z.id===b.dataset.mt),qw=wOf(q),k=pw(nm).key;
box.querySelectorAll('button').forEach(z=>z.disabled=true);b.textContent='Переводжу…';
try{if(!groups(qw).some(g=>g.p.some(z=>z.key===k))){const line=raw.replace(/[-–—]\s*lider\b/i,'').replace(/[-–—]\s*ранков\S*/i,'').replace(/[-–—]\s*(?:приписан|приписк)\S*\s+\S+/i,'').replace(/\s+/g,' ').trim();
const g0=groups(qw).find(g=>g.h),gh=(groups(wOf(p)).find(g=>g.p.some(z=>z.line===i))||{}).h;
const nw=isPr(q)?addTo(q,qw,-1,line):g0?addLine(qw,g0.i,line):(qw.trim()?qw.trim()+'\n':'')+(gh&&!qw.trim()&&!isPr(p)?gh+'\n':'')+'0. '+line;
await saveW(q,nw,'Переведено до вас: '+nm+' (з '+p.name+')'+(isPr(q)?' — обери сторону й час':''))}
await saveW(p,delLine(wOf(p),i),nm+' переведено в '+q.name);LW.toast('✓ '+nm+' → '+q.name,3500)}catch(err){LW.toast(err.message,4500)}
box.hidden=true;await load()}}

/* ───── Експорт в Excel (.xlsx) ───── */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}})();
function zip(files){const E=new TextEncoder(),parts=[],cd=[];let off=0;
files.forEach(([name,txt])=>{const nb=E.encode(name),db=E.encode(txt),crc=CRC(db),h=new DataView(new ArrayBuffer(30));
h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,crc,true);h.setUint32(18,db.length,true);h.setUint32(22,db.length,true);h.setUint16(26,nb.length,true);
parts.push(new Uint8Array(h.buffer),nb,db);
const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,crc,true);c.setUint32(20,db.length,true);c.setUint32(24,db.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
cd.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+db.length});
const cs=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const xe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const colN=i=>{let s='';i++;while(i){const r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26)}return s};
const CF=n=>{const F=[['C2:C'+n,0,'OR($C2="00.00.00",AND(ISNUMBER($C2),$C2<TODAY()),AND(LEN($C2)=10,IFERROR(DATE(VALUE(RIGHT($C2,4)),VALUE(MID($C2,4,2)),VALUE(LEFT($C2,2)))<TODAY(),FALSE)),AND(LEN($C2)=7,IFERROR(DATE(VALUE(RIGHT($C2,4)),VALUE(LEFT($C2,2))+1,1)<=TODAY(),FALSE)))'],
['F2:F'+n,1,'OR(LOWER(TRIM($F2))="ні",LOWER(TRIM($F2))="nie")'],['G2:G'+n,1,'AND($G2<>"",$G2<>"N/D",COUNTIF($G$2:$G$'+n+',$G2)>1)'],
['C2:C'+n,1,'AND(LEFT($A2,3)="Mag",TRIM($C2)="")'],['E2:E'+n,1,'AND(LEFT($A2,3)="Mag",TRIM($E2)="")'],['F2:F'+n,1,'AND(LEFT($A2,3)="Mag",TRIM($F2)="")']];
return F.map((f,i)=>'<conditionalFormatting sqref="'+f[0]+'"><cfRule type="expression" dxfId="'+f[1]+'" priority="'+(i+1)+'"><formula>'+xe(f[2])+'</formula></cfRule></conditionalFormatting>').join('')};
function sheetXml(rows){const n=Math.max(rows.length,1000),R=rows.map((r,ri)=>'<row r="'+(ri+1)+'"'+(ri===0?' ht="36" customHeight="1"':'')+'>'+r.map((v,ci)=>{const ref=colN(ci)+(ri+1),st=ri===0?' s="1"':'';
return v===''||v==null?(ri===0?'<c r="'+ref+'"'+st+'/>':''):'<c r="'+ref+'" t="inlineStr"'+st+'><is><t xml:space="preserve">'+xe(v)+'</t></is></c>'}).join('')+'</row>').join('');
return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15.75"/><cols>'+BW.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+R+'</sheetData><autoFilter ref="A1:I'+rows.length+'"/>'+CF(n)+'</worksheet>'}
function xlsx(sheets){const n=sheets.length,ws=sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheetXml(s.rows)]);
return zip([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xe(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><definedNames>'+sheets.map((s,i)=>'<definedName name="_xlnm._FilterDatabase" localSheetId="'+i+'" hidden="1">\''+xe(s.name)+'\'!$A$1:$I$'+s.rows.length+'</definedName>').join('')+'</definedNames></workbook>'],
['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="9"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD8E5F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="2"><dxf><font><b/></font><fill><patternFill patternType="solid"><bgColor rgb="FFF49999"/></patternFill></fill></dxf><dxf><fill><patternFill patternType="solid"><bgColor rgb="FFFFEA7F"/></patternFill></fill></dxf></dxfs></styleSheet>'],
...ws])}
/* Експорт — точна копія таблиці «BHP — облік» (польською) */
const BH=['Zmiana/Dział','Imię nazwisko','Data ważności -Kask','Numer Kamizelki','Numer szafki','Szkolenie EJE','Numer Pieczątki','Data szkolenia na magazynie ','Data szkolenia wózki EJE'],BW=[19.43,21.43,10.71,13.14,10.86,12,11.71,13.71,15.86];
const PLN={'m1':'Magazyn 1','m2':'Magazyn 2','pr-a':'Produkcja A','pr-b':'Produkcja B','pr-c':'Produkcja C','dur':'DUR'},ZMD={'m1':'Mag1','m2':'Mag2','pr-a':'A','pr-b':'B','pr-c':'C','dur':'DUR'},XORD=['pr-a','pr-b','pr-c','m1','m2','dur'];
function bhpRow(p,x){const b=(p.bhp||{})[x.key]||{},v=(p.vest||{})[x.key],e=(p.eje||{})[x.key],pr=isPr(p),du=p.id==='dur',nd=pr||du;
return[wkx(p,x.key)||b.zm||ZMD[p.id]||p.id,x.name,b.k||(nd?'N/D':''),v||(nd?'N/D':''),(p.ky||{})[x.key]||'',e===1?'TAK':e===0?'NIE':(nd?'N/D':''),b.pc||(pr?'':'N/D'),b.dm||(du?'N/D':''),b.dw||(du?'N/D':'')]}
function bhpRows2(p){const seen=new Set(),out=[];groups(wOf(p)).forEach(g=>g.p.forEach(x=>{if(seen.has(x.key))return;seen.add(x.key);out.push(bhpRow(p,x))}));return out.sort((a,b)=>a[1].localeCompare(b[1],'pl'))}
$('#lx').onclick=async()=>{const b=$('#lx');busy(b,true,'Готую файл…');
try{const per={};P.forEach(p=>per[p.id]=bhpRows2(p));
const sh=[{name:'Wszyscy',rows:[BH,...XORD.filter(id=>per[id]).flatMap(id=>per[id])]},...['m1','m2','pr-a','pr-b','pr-c','dur'].filter(id=>per[id]).map(id=>({name:PLN[id],rows:[BH,...per[id]]}))];
const name='BHP_ewidencja_'+td()+'.xlsx',r=await LW.savePdf(name,xlsx(sh));LW.toast(r==='tg'?'📊 Файл надіслано в чат з ботом':'📊 Файл завантажено',3500)}catch(err){LW.toast('Не вдалося: '+err.message,4500)}busy(b,false)};

/* ───── Дані BHP: форма (додавання й редагування) ───── */
const BL={zm:['Zmiana/Dział (kod)','напр. L000180/ К1 2050'],k:['Data ważności – Kask','DD.MM.RRRR'],vest:['Numer Kamizelki',''],ky:['Numer szafki',''],eje:['Szkolenie EJE',''],pc:['Numer Pieczątki',''],dm:['Data szkolenia na magazynie','DD.MM.RRRR'],dw:['Data szkolenia wózki EJE','DD.MM.RRRR']};
const FK={mag:['k','vest','ky','eje','dm','dw'],pr:['pc','ky'],dur:['zm','ky']};
function bhpForm(p,v,add){const wk=WKP[p.id];return FK[kindOf(p)].map(k=>{const[l,ph]=BL[k];return k==='eje'?'<label>'+l+'</label><select data-bf="eje"><option value="">—</option><option value="1"'+(v.eje===1?' selected':'')+'>TAK</option><option value="0"'+(v.eje===0?' selected':'')+'>NIE</option></select>'
:'<label>'+l+'</label><input type="text" data-bf="'+k+'" value="'+esc(v[k]||'')+'" placeholder="'+esc(ph)+'" autocomplete="off">'}).join('')
+(wk&&!add?'<label class="chk" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" data-bwk="'+wk+'"'+(v.wkf?' checked':'')+' style="width:20px;height:20px"> Вікендова зміна '+wk+'</label>':'')}
function readBhp(sel,curB){const o={bhp:{}};document.querySelectorAll(sel+' [data-bf]').forEach(el=>{const k=el.dataset.bf,v=el.value.trim();
if(k==='eje')o.eje=v===''?null:+v;else if(k==='vest'||k==='ky')o[k]=v;else o.bhp[k]=v});
const c=document.querySelector(sel+' [data-bwk]');if(c){o.bhp.wk=c.checked?c.dataset.bwk:'';if(curB&&/^W[AB]$/.test(curB.zm||''))o.bhp.zm=''}return o}
function bhpRows(p,x,I){const r=bhpRow(p,x),k=kindOf(p),Z=[['Zmiana/Dział',r[0]]];
if(k==='mag')return Z.concat([['⛑ Kask — ważny do',I.b.k],['🦺 Kamizelka',I.vest],['🗄 Szafka',I.ky],['EJE',I.eje===1?'TAK':I.eje===0?'NIE':''],['📘 Szkolenie na magazynie',I.b.dm],['🚜 Szkolenie wózki EJE',I.b.dw]]);
if(k==='pr')return Z.concat([['🔖 Pieczątka',I.b.pc],['🗄 Szafka / ключ',I.ky]].concat(WKP[p.id]?[['📅 Вікенд '+WKP[p.id],wkx(p,x.key)?'так':'']]:[]));
return Z.concat([['🗄 Szafka',I.ky]])}
function editBhp(p,x,i){const I=info(p,x,mo,{}),box=$('#ntm');box.hidden=false;
box.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">BHP · '+esc(x.name)+'</b><button data-ex>×</button></div><div id="ebf">'+bhpForm(p,{...I.b,vest:I.vest,ky:I.ky,eje:I.eje,wkf:!!wkx(p,x.key)})+'</div><button class="btn full" data-es style="margin-top:12px">Зберегти</button></div>';
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-ex]')){detail(p,i);return}
const b=e.target.closest('[data-es]');if(!b)return;const bp=readBhp('#ebf',I.b);bp.key=x.key;busy(b,true);
try{await api({kind:'co_p',place:p.id,p:bp});LW.toast('✓ Збережено');await load();const q=P.find(z=>z.id===p.id);detail(q,i)}catch(err){LW.toast(err.message,4500);busy(b,false)}}}

/* ───── Вкладки ───── */
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('main section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));window.scrollTo(0,0);if(b.dataset.t==='c')lc()});
/* Чати: розсилка координатора у Viber-канали, Telegram-групи і бот лідерів */
let CH=null;const csel=new Set();
const chOn=c=>!!(c.tg||c.vb||c.leaders);
const fdt=s=>{const d=new Date(s);return d.toLocaleDateString('uk-UA',{day:'numeric',month:'2-digit'})+' '+d.toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'})};
async function lc(){try{const j=await api({kind:'co_chats'});CH=j;rc()}catch(e){$('#cl').innerHTML='<div class="empty">Не вдалося завантажити: '+esc(e.message)+'</div>'}}
function rc(){if(!CH)return;
$('#cl').innerHTML=CH.chats.map(c=>{const on=chOn(c),ch=!!(c.tg||c.vb);
const d=[c.vb?'Viber: '+esc(c.vb):'',c.tg?'Telegram: '+esc(c.tg):'',c.leaders?'лідерів у боті: '+c.leaders:''].filter(Boolean).join(' · ')||'нічого не підключено';
return '<label class="cr'+(on?'':' dis')+'"><input type="checkbox" data-cp="'+c.id+'"'+(csel.has(c.id)?' checked':'')+(on?'':' disabled')+'><span><b>'+esc(c.name)+'</b><small>'+d+(on&&!ch?'<br>Каналу немає — дійде лише лідерам у бот':'')+'</small></span></label>'}).join('');
const nm=id=>(CH.chats.find(c=>c.id===id)||{name:id}).name;
const rs=r=>!r?'':r.sent?'✓ '+r.sent.join(', '):r.none?'— немає каналу':'✗ '+esc(r.error||'помилка');
$('#ch').innerHTML=CH.hist.length?CH.hist.map(h=>'<div class="chi"><small>'+(h.at?fdt(h.at):'щойно')+'</small><div class="t">'+esc(h.text.length>300?h.text.slice(0,300)+'…':h.text)+'</div><small>'+h.places.map(id=>esc(nm(id))+' '+rs(h.res[id])).join(' · ')+(h.bot?' · бот: '+h.bot+' лідерам':'')+'</small></div>').join(''):'<div class="empty">Ще не було розсилок.</div>';
csn()}
function csn(){const n=csel.size;$('#csend').textContent='📢 Надіслати'+(n?' ('+n+')':'');$('#call').textContent=CH&&CH.chats.filter(chOn).every(c=>csel.has(c.id))?'Зняти всі':'Усі чати'}
$('#cl').addEventListener('change',e=>{const k=e.target.dataset.cp;if(!k)return;e.target.checked?csel.add(k):csel.delete(k);csn()});
$('#call').onclick=()=>{if(!CH)return;const L=CH.chats.filter(chOn);if(L.every(c=>csel.has(c.id)))csel.clear();else L.forEach(c=>csel.add(c.id));rc()};
$('#csend').onclick=async()=>{const t=$('#ct').value.trim(),b=$('#csend');
if(!t){LW.toast('Напиши текст повідомлення');$('#ct').focus();return}
if(!csel.size){LW.toast('Обери, куди надіслати');return}
const bot=$('#cbot').checked,names=CH.chats.filter(c=>csel.has(c.id)).map(c=>c.name).join(', ');
if(!confirm('Надіслати повідомлення: '+names+(bot?' + лідерам у бот':'')+'?'))return;
busy(b,true,'Надсилаю…');try{const j=await api({kind:'co_bcast',text:t,places:[...csel],bot});
const ok=Object.values(j.res).filter(r=>r.sent).length,bad=Object.values(j.res).filter(r=>r.error).length;
LW.toast('✓ Надіслано в '+ok+' чат(и)'+(j.bot?', лідерам у бот: '+j.bot:'')+(bad?' · помилок: '+bad:''),4500);$('#ct').value='';csel.clear()}catch(err){LW.toast(err.message,4500)}busy(b,false);await lc()};
function render(){rv();rl()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load().catch(()=>{})});
load().catch(e=>{$('#vlist').innerHTML='<div class="empty">Не вдалося завантажити: '+esc(e.message)+'</div>'});
