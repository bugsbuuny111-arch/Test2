/* Панель координатора: вихідні людей, склад людей і дані BHP магазинів 1, 2 та змін продукції A, B, C.
   Дані бере й записує через сервер (co_load / co_off / co_w / co_p); лідерам бот надсилає повідомлення. */
const $=s=>document.querySelector(s),esc=LW.esc;
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),td=()=>iso(new Date());
const fd=d=>+d.slice(8)+'.'+d.slice(5,7);
const dAdd=(d,n)=>{const x=new Date(d+'T00:00');x.setDate(x.getDate()+n);return iso(x)};
const NUM=/^\s*(\d+)\s*[.)]\s*(.+)$/,DRE=/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g;
/* Ключ людини — такий самий, як у застосунках лідерів (ім’я без дат і позначок, малими літерами) */
function pw(x){let s=x.replace(/\(\s*\d{1,2}(?::\d{2})?\s*[-–]\s*\d{1,2}(?::\d{2})?\s*\)/,' ').replace(DRE,' ');const lider=/[-–—]\s*lider\b/i.test(s);
s=s.replace(/[-–—]\s*lider\b/i,' ').replace(/[-–—]\s*mag\b/i,' ').replace(/[-–—]\s*ранков\S*/i,' ').replace(/[-–—]\s*(?:приписан|приписк)\S*\s+\S+/i,' ').replace(/\b(zwr|skaner|pal|fg)\b/ig,' ').replace(/[,;]+/g,' ').replace(/\s+/g,' ').trim();
return{name:s,lider,key:s.toLowerCase()}}
/* Буфер магазину: рядок у розділі «Продукція…» впущання магазину. Якщо лідер дав йому становісько (skaner, zwr, pal…) — людина лишилась на магазині */
const hSpReal=(n,r)=>{const v=(n.p||{})[r.key],sp=v!==undefined?(v==='-'?'':v):((r.x.match(/\b(zwr|skaner|pal|fg)\b/i)||[])[1]||'');return !!sp&&!/^(productcia|продукці[яї])$/i.test(sp)};
const hIsBuf=(pid,n,r)=>/^m/.test(pid)&&/продукц/i.test(r.key.split('|')[0])&&!hSpReal(n,r);
/* ключі людей, яких магазин у цей день перевів з буфера на становісько: на продукції їх не рахуємо */
function hShopKeep(D){return hC('sk'+D,()=>{const K=new Set();P.forEach(p=>{if(!/^m/.test(p.id))return;(p.n||[]).forEach(n=>{if(ndOf(n)!==D)return;parseN(n.t,n.mt).forEach(r=>{if(/продукц/i.test(r.key.split('|')[0])&&hSpReal(n,r))K.add(pw(r.x).key)})})});return K})}
/* Список місця: групи (заголовки) і люди */
function groups(w){const G=[];let g=null;(w||'').split('\n').forEach((raw,i)=>{const l=raw.trim();if(!l)return;const m=l.match(NUM);
if(m){if(!g){g={h:'',i:-1,p:[]};G.push(g)}const p=pw(m[2]);if(p.key)g.p.push({...p,line:i,x:m[2]})}else{g={h:l,i,p:[]};G.push(g)}});return G}
function renum(w){let c=0;return w.split('\n').map(l=>{const m=l.match(NUM);return m?(++c)+'. '+m[2]:l}).join('\n')}
let CX={posts:[]},hVer=0,P=[],cur='m1',sel=null,mo=td().slice(0,7),cmo=mo,rg={a:null,b:null};
const wOf=p=>p.w||'';
async function api(b){const j=await LW.api(b);if(j.error)throw new Error(j.error);return j}
async function load(){
const j=await api({kind:'co_load'});P=j.places;CX={posts:(j.posts||[]).filter(x=>!/\|tpl/.test(x.key))};hVer++;if(sel)sel=people().find(x=>x.key===sel.key)||null;render()}
/* Усі люди з усіх місць */
function people(){const M=new Map();P.forEach(p=>groups(wOf(p)).forEach(g=>g.p.forEach(x=>{let o=M.get(x.key);if(!o){o={key:x.key,name:x.name,pl:[]};M.set(x.key,o)}if(!o.pl.includes(p.id))o.pl.push(p.id)})));return[...M.values()].sort((a,b)=>a.name.localeCompare(b.name))}
const pname=id=>(P.find(p=>p.id===id)||{}).name||id;
const plTags=L=>L.map(id=>'<span class="pl2">'+esc(pname(id).replace('Продукція · ','Прод. '))+'</span>').join('');
function ranges(L){L=[...new Set(L)].sort();const R=[];L.forEach(d=>{const r=R[R.length-1];if(r&&dAdd(r[1],1)===d)r[1]=d;else R.push([d,d])});return R}
function busy(b,on,t){b.disabled=on;if(on){b.dataset.t=b.textContent;b.textContent=t||'Зберігаю…'}else if(b.dataset.t)b.textContent=b.dataset.t}
const sentT=j=>j.sent?' · повідомлено лідерам: '+j.sent:'';

/* ───── Вихідні: календар, як у лідерів (тапни перший і останній день) ───── */
const MN0=['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
const zkPl=()=>sel?sel.pl.filter(x=>x==='m1'||x==='m2'):[];
let offT=0,krPr='',vEd=null,offQm=localStorage.getItem('co_offq')==='1',OQ=[];const PRL={'pr-a':'Зміна A','pr-b':'Зміна B','pr-c':'Зміна C'};
const krPick=()=>'<div class="sg" style="margin:8px 0 0">'+Object.entries(PRL).map(([k,l])=>'<button data-kp="'+k+'"'+(krPr===k?' class="on"':'')+'>🏭 '+l+'</button>').join('')+'</div>';/* 0 — весь день, 4 — мінус 4 год (працює 8), 8 — мінус 8 год (працює 4) */
function selOh(){const M={};if(!sel)return M;P.forEach(p=>{if(!sel.pl.includes(p.id))return;Object.assign(M,(p.oh||{})[sel.key]||{})});return M}
/* Остання зміна вибраної людини */
const selLs=()=>sel?P.filter(p=>sel.pl.includes(p.id)).map(p=>(p.ls||{})[sel.key]).find(Boolean)||'':'';
function rgDays(){const o=[];if(!rg.a)return o;for(let d=rg.a;d<=(rg.b||rg.a);d=dAdd(d,1))o.push(d);return o}
function selOffs(){const O=new Set();if(!sel)return O;P.forEach(p=>{if(!sel.pl.includes(p.id))return;((p.o||{})[sel.key]||[]).forEach(d=>O.add(d));
groups(wOf(p)).forEach(g=>g.p.forEach(x=>{if(x.key!==sel.key)return;(x.x.match(DRE)||[]).forEach(t=>{const[d,m,y]=t.split('.').map(Number);const Y=y?(y<100?2000+y:y):+cmo.slice(0,4);if(m>=1&&m<=12&&d>=1&&d<=31)O.add(Y+'-'+pad(m)+'-'+pad(d))})}))});return O}
function vcal(){if((offT==='z'||offT==='k')&&!zkPl().length)offT=0;const[y,m]=cmo.split('-').map(Number),n=new Date(y,m,0).getDate(),lead=(new Date(y,m-1,1).getDay()+6)%7,O=selOffs(),R=new Set(rgDays()),OH=selOh();
let h=['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].map(x=>'<span>'+x+'</span>').join('')+'<i></i>'.repeat(lead);
for(let i=1;i<=n;i++){const c=y+'-'+pad(m)+'-'+pad(i);h+='<b data-c="'+c+'" class="'+(R.has(c)?'s':O.has(c)?'o':OH[c]?'oh':'')+(c===td()?' t':'')+'">'+i+(OH[c]&&!R.has(c)&&!O.has(c)?'<small>−'+OH[c]+'</small>':'')+'</b>'}
return '<div class="cal"><div class="ch2"><button data-cm="-1">‹</button><b>'+MN0[m-1]+' '+y+'</b><button data-cm="1">›</button></div><div class="cg">'+h+'</div>'+(rg.a?'<div class="sg" style="margin:10px 0 0;flex-wrap:wrap">'+[[0,'Весь день'],['u','🏖 Відпустка'],[4,'−4 год'],[8,'−8 год']].concat([['l','🚶 Остання зміна']],zkPl().length?[['k','⚖️ Kara'],['z','🚫 Zakaz']]:[]).map(([v,l])=>'<button data-ot="'+v+'"'+(offT===v?' class="on"':'')+'>'+l+'</button>').join('')+'</div>'+(offT==='l'?'<p class="hint" style="margin:6px 2px 0">'+(selLs()?'Зараз стоїть: <b>'+fd(selLs())+'</b>. ':'')+'Наступного дня після '+fd(rg.a)+' людина сама зникне зі списків. Лідерам прийде сповіщення, а в їхній вкладці «Здача речей» зʼявиться картка: що забрати на останній зміні.</p>':offT==='k'?krPick()+'<p class="hint" style="margin:6px 2px 0">Kara: у ці дні на магазин не можна — людина працює у вибраній зміні продукції на червоній стороні 🟥, у списку автоматично з позначкою -mag (на ту зміну, що працює того дня).</p>':offT==='z'?krPick()+'<p class="hint" style="margin:6px 2px 0">Zakaz: з '+fd(rg.a)+' людині заборонено на '+zkPl().map(x=>x==='m1'?'Магазин 1':'Магазин 2').join(' і ')+' — зникне зі списку магазину й перейде на продукцію у вибрану зміну назавжди — стане її працівником (додається в «Червона сторона 🟥», лідер може перенести). Лідеру прийде сповіщення: за 1–2 дні забрати каску, камізельку й ключ.</p>':offT==='u'?'<p class="hint" style="margin:6px 2px 0">Відпустка: людина недоступна в ці дні, як у вихідний; у канал «Informacja» піде пост «🏖 Відпустка».</p>':offT?'<p class="hint" style="margin:6px 2px 0">'+(offT===4?'Може відпрацювати 8 год, але не залишається на +4 (без 12 год). Для магазину — не ставиться на 4-годинну частину.':'Може відпрацювати лише 4 год — на 8-годинну зміну генератор не поставить.')+'</p>':'')+(offT==='z'||offT==='k'?'<div class="cb2"><button class="btn" style="flex:1;background:var(--rd)" data-ac="'+offT+'"'+(krPr?'':' disabled')+'>'+(!krPr?'Обери зміну продукції':offT==='z'?'🚫 Zakaz з '+fd(rg.a)+' → '+PRL[krPr]:'⚖️ Kara · '+R.size+' дн. → '+PRL[krPr])+'</button></div>':offT==='l'?'<div class="cb2"><button class="btn" style="flex:1" data-ac="l">🚶 Остання зміна '+fd(rg.a)+'</button>'+(selLs()?'<button class="btn sec" data-ac="lx">Скасувати її</button>':'')+'</div>':(vEd?'<div class="cb2"><button class="btn" style="flex:1" data-ac="e">✏️ Змінити на: '+(offT==='u'?'🏖 відпустка':offT?'−'+offT+' год':'вихідний')+' · '+R.size+' дн.</button><button class="btn sec" data-ac="ex">Скасувати</button></div>':'<div class="cb2"><button class="btn" style="flex:1" data-ac="1">'+(offT==='u'?'🏖 Відпустка':offT?'−'+offT+' год':'Вихідні')+' · '+R.size+' дн.</button><button class="btn sec" style="flex:1" data-ac="0">Зняти</button></div>')):'<div class="empty">Тапни перший і останній день вихідних</div>')+'</div>'}
function rv(){
$('#vsel').innerHTML=sel?'<div class="sel"><div><b>'+esc(sel.name)+'</b><br>'+plTags(sel.pl)+'</div><button class="x" data-vx style="border:0;background:none;color:var(--mu);font-size:20px;cursor:pointer">×</button></div>':'';
$('#vq').hidden=!!sel;$('#vcal').innerHTML=sel?(vEd?'<div class="hint" style="margin:4px 2px 8px;color:var(--yl)">✏️ Змінюєш: '+fd(vEd.from)+(vEd.to!==vEd.from?'–'+fd(vEd.to):'')+' · '+OTL[vEd.t]+'. Обери нові дні й тип — лідерам піде одне повідомлення «було → стало».</div>':'')+vcal():'';
$('#vmode').innerHTML='<div class="sg" style="margin:10px 0 0"><button data-qm="0"'+(offQm?'':' class="on"')+'>⚡ Повідомляти одразу</button><button data-qm="1"'+(offQm?' class="on"':'')+'>📨 Пачкою</button></div>'+(offQm?'<p class="hint" style="margin:6px 2px 0">Пачкою: зміни зберігаються одразу, а повідомлення збираються нижче — надішлеш одним постом.</p>':'');rq();
const q=$('#vq').value.trim().toLowerCase();
$('#vsug').innerHTML=sel||!q?'':people().filter(x=>x.key.includes(q)).slice(0,30).map(x=>'<div class="pp" data-vp="'+esc(x.key)+'"><div><b>'+esc(x.name)+'</b><small>'+plTags(x.pl)+'</small></div></div>').join('')||'<div class="empty">Нікого не знайдено</div>';
/* записи координатора з усіх місць: людина → дати → місця */
const M=new Map(),old=dAdd(td(),-7),names=new Map(people().map(x=>[x.key,x.name]));
const UR=new Set();P.forEach(p=>Object.entries((p.co||{}).u||{}).forEach(([k,L])=>L.forEach(d=>UR.add(k+'|'+d))));
P.forEach(p=>Object.entries((p.co||{}).o||{}).forEach(([k,L])=>{let o=M.get(k);if(!o){o={key:k,d:new Set(),pl:new Set()};M.set(k,o)}L.forEach(d=>{if(d>=old)o.d.add(d)});o.pl.add(p.id)}));
const rows=[];M.forEach(o=>ranges([...o.d]).forEach(r=>rows.push({...o,r,u:UR.has(o.key+'|'+r[0])})));
const MH=new Map();P.forEach(p=>Object.entries(p.oh||{}).forEach(([k,D])=>Object.entries(D).forEach(([d,h])=>{if(d<old)return;const g=k+'|'+h;let o=MH.get(g);if(!o){o={key:k,h,d:new Set(),pl:new Set()};MH.set(g,o)}o.d.add(d);o.pl.add(p.id)})));
MH.forEach(o=>ranges([...o.d]).forEach(r=>rows.push({...o,r})));
const ZK=new Map();P.forEach(p=>Object.entries((p.co||{}).zk||{}).forEach(([k,d])=>{const g=k+'|'+d;let o=ZK.get(g);if(!o){o={key:k,z:d,r:[d,d],pl:new Set()};ZK.set(g,o)}o.pl.add(p.id)}));ZK.forEach(o=>rows.push(o));
const KR=new Map();P.forEach(p=>Object.entries((p.co||{}).kr||{}).forEach(([k,v])=>{if(!v||v.t<old)return;const g=k+'|'+v.f;let o=KR.get(g);if(!o){o={key:k,kr:v.pr,r:[v.f,v.t],pl:new Set()};KR.set(g,o)}o.pl.add(p.id)}));KR.forEach(o=>rows.push(o));
const LSM=new Map();P.forEach(p=>Object.keys((p.co||{}).ls||{}).forEach(k=>{const d=(p.ls||{})[k];if(!d||d<old)return;let o=LSM.get(k);if(!o){o={key:k,ls:d,r:[d,d],pl:new Set()};LSM.set(k,o)}o.pl.add(p.id)}));LSM.forEach(o=>rows.push(o));/* спочатку нові — за часом, коли координатор додав запис (co.at); старі записи без часу — внизу, за датою */
const AT={};P.forEach(p=>Object.entries((p.co||{}).at||{}).forEach(([k,t])=>{if(!(AT[k]>=t))AT[k]=t}));
const atR=x=>{if(x.ls)return AT['l|'+x.key]||0;if(x.kr)return AT['k|'+x.key]||0;if(x.z)return AT['z|'+x.key]||0;const t=x.h?'h':'o';let m=0;for(let d=x.r[0];d<=x.r[1];d=dAdd(d,1))m=Math.max(m,AT[t+'|'+x.key+'|'+d]||0);return m};
rows.forEach(x=>x.at=atR(x));rows.sort((a,b)=>b.at-a.at||b.r[0].localeCompare(a.r[0])||b.r[1].localeCompare(a.r[1]));
$('#vlist').innerHTML=rows.length?rows.map(x=>'<div class="pp"><div><b>'+esc(names.get(x.key)||x.key)+'</b> · '+(x.kr?'<span class="vd" style="color:var(--rd)">⚖️ kara '+fd(x.r[0])+(x.r[1]!==x.r[0]?'–'+fd(x.r[1]):'')+' → '+(PRL[x.kr]||x.kr)+'</span>':x.z?'<span class="vd" style="color:var(--rd)">🚫 zakaz з '+fd(x.z)+'</span>':x.ls?'<span class="vd">🚶 остання зміна '+fd(x.ls)+'</span>':fd(x.r[0])+(x.r[1]!==x.r[0]?'–'+fd(x.r[1]):''))+(x.h?' · <span class="vd">−'+x.h+' год</span>':'')+(x.u?' · <span class="vd">🏖 відпустка</span>':'')+'<small>'+plTags([...x.pl])+'</small></div><button class="x" data-vd="'+esc(x.key)+'|'+x.r[0]+'|'+x.r[1]+'|'+[...x.pl].join(',')+'|'+(x.h||'')+(x.z?'|z':x.kr?'|k':x.ls?'|l':'')+'">×</button>'+(x.z||x.kr||x.ls?'':'<button class="x" title="Змінити" data-ve="'+esc(x.key)+'|'+x.r[0]+'|'+x.r[1]+'|'+[...x.pl].join(',')+'|'+(x.h||'')+'|'+(x.u?'u':'')+'" style="border:0;background:none;color:var(--mu);font-size:17px;cursor:pointer">✏️</button>')+'</div>').join(''):'<div class="empty">Поки немає. Знайди людину вище й обери дати.</div>';
}
$('#vq').oninput=rv;
$('#v').addEventListener('click',async e=>{
const p=e.target.closest('[data-vp]');if(p){sel=people().find(x=>x.key===p.dataset.vp);$('#vq').value='';rg={a:null,b:null};cmo=td().slice(0,7);rv();return}
if(e.target.closest('[data-vx]')){sel=null;rg={a:null,b:null};rv();$('#vq').focus();return}
const t=e.target;
if(t.dataset.c){const c=t.dataset.c;rg=(!rg.a||rg.b||offT==='l')?{a:c,b:null}:(c<rg.a?{a:c,b:rg.a}:{a:rg.a,b:c});rv();return}
if(t.dataset.ot!==undefined){offT=['u','z','k','l'].includes(t.dataset.ot)?t.dataset.ot:+t.dataset.ot;if(offT==='l'){rg.b=null;vEd=null}rv();return}
if(t.dataset.kp){krPr=t.dataset.kp;rv();return}
if(t.dataset.qm!==undefined){offQm=t.dataset.qm==='1';localStorage.setItem('co_offq',offQm?'1':'0');rv();return}
const ve=e.target.closest('[data-ve]');if(ve){const[k,a,b,pl,hh,uu]=ve.dataset.ve.split('|'),pp=people().find(x=>x.key===k);sel=pp||{key:k,name:k,pl:pl.split(',')};
vEd={from:a,to:b,t:uu?'u':hh?hh:'o',pl:pl.split(',')};rg={a,b:b!==a?b:null};offT=uu?'u':hh?+hh:0;cmo=a.slice(0,7);rv();$('#v').scrollIntoView({behavior:'smooth'});return}
if(t.dataset.ac==='ex'){vEd=null;sel=null;rg={a:null,b:null};offT=0;rv();return}
if(t.dataset.ac==='e'&&sel&&vEd&&rg.a){if(rgDays().length>62)return LW.toast('Не більше 62 днів за раз');const nt=offT==='u'?'u':offT?String(offT):'o',to=rg.b||rg.a;
if(nt===vEd.t&&rg.a===vEd.from&&to===vEd.to)return LW.toast('Нічого не змінено');
t.disabled=true;t.textContent='Зберігаю…';try{const j=await api({kind:'co_off_edit',key:sel.key,name:sel.name,places:[...new Set([...vEd.pl,...sel.pl])],old:{from:vEd.from,to:vEd.to,t:vEd.t},nw:{from:rg.a,to,t:nt},quiet:offQm});
LW.toast(j.queued?'✓ Змінено · 📨 у черзі на надсилання':'✏️ Змінено'+sentT(j),3500);vEd=null;sel=null;rg={a:null,b:null};offT=0;await load();oqLoad()}catch(err){LW.toast(err.message,4000);rv()}return}
if((t.dataset.ac==='l'||t.dataset.ac==='lx')&&sel&&rg.a){const del=t.dataset.ac==='lx';if(!del&&rg.a<td())return LW.toast('Ця дата вже минула');t.disabled=true;t.textContent='Зберігаю…';try{const j=await api({kind:'co_last',key:sel.key,name:sel.name,d:rg.a,del,places:sel.pl});LW.toast((del?'Останню зміну скасовано':'🚶 Остання зміна '+fd(rg.a)+' збережена')+sentT(j),3500);rg={a:null,b:null};offT=0;await load()}catch(err){LW.toast(err.message,4000);rv()}return}
if(t.dataset.ac==='k'&&sel&&rg.a&&krPr){t.disabled=true;t.textContent='Зберігаю…';try{const j=await api({kind:'co_kara',key:sel.key,name:sel.name,from:rg.a,to:rg.b||rg.a,pr:krPr,places:zkPl()});LW.toast('⚖️ Kara збережено'+sentT(j),3500);rg={a:null,b:null};offT=0;await load()}catch(err){LW.toast(err.message,4000);rv()}return}
if(t.dataset.ac==='z'&&sel&&rg.a&&krPr){if(!t.dataset.s){t.dataset.s=1;t.textContent='Точно zakaz для '+sel.name+'?';return}
t.disabled=true;t.textContent='Зберігаю…';try{const j=await api({kind:'co_zk',key:sel.key,name:sel.name,from:rg.a,pr:krPr,places:zkPl()});LW.toast('🚫 Zakaz збережено'+sentT(j),3500);rg={a:null,b:null};offT=0;await load()}catch(err){LW.toast(err.message,4000);rv()}return}
if(t.dataset.cm){cmo=(()=>{const x=new Date(+cmo.slice(0,4),+cmo.slice(5)-1+(+t.dataset.cm),1);return x.getFullYear()+'-'+pad(x.getMonth()+1)})();rv();return}
if(t.dataset.ac&&sel&&rg.a){const del=t.dataset.ac==='0',f=rg.a,to=rg.b||rg.a;if(rgDays().length>62)return LW.toast('Не більше 62 днів за раз');
t.disabled=true;t.textContent='Зберігаю…';try{const b={key:sel.key,name:sel.name,from:f,to,places:sel.pl,quiet:offQm};let j;
if(del){j=await api({kind:'co_off',del,...b});await api({kind:'co_offh',del:true,...b})}else j=await api(offT==='u'?{kind:'co_off',u:1,...b}:offT?{kind:'co_offh',h:offT,...b}:{kind:'co_off',...b});
LW.toast((del?'Вихідні знято':offT==='u'?'✓ Відпустку збережено':offT?'✓ Скорочений день −'+offT+' год збережено':'✓ Вихідні збережено')+(offQm?' · 📨 у черзі':sentT(j)),3500);rg={a:null,b:null};await load();oqLoad()}catch(err){LW.toast(err.message,4000);rv()}return}
const d=e.target.closest('[data-vd]');if(d){const[k,a,b,pl,hh,zz]=d.dataset.vd.split('|'),nm=(people().find(x=>x.key===k)||{}).name||k;
if(!d.dataset.s){d.dataset.s=1;d.textContent='✓?';d.title='Тапни ще раз, щоб скасувати';setTimeout(()=>{delete d.dataset.s;d.textContent='×'},3000);return}
d.disabled=true;try{const j=await api(zz==='l'?{kind:'co_last',del:true,key:k,name:nm,places:pl.split(',')}:zz==='k'?{kind:'co_kara',del:true,key:k,name:nm,from:a,to:b,places:pl.split(',')}:zz?{kind:'co_zk',del:true,key:k,name:nm,from:a,places:pl.split(',')}:{kind:hh?'co_offh':'co_off',del:true,key:k,name:nm,from:a,to:b,places:pl.split(','),quiet:offQm});LW.toast((zz==='l'?'Останню зміну скасовано':'Вихідний скасовано')+(offQm&&!zz?' · 📨 у черзі':sentT(j)),3500);await load();oqLoad()}catch(err){LW.toast(err.message,4000);d.disabled=false}}
});

/* ───── Одним повідомленням: черга «пачкою» + зведення (затверджені сьогодні / на дату) ───── */
const OTL={o:'📅 вихідний',u:'🏖 відпустка','4':'⏱ −4 год','8':'⏱ −8 год',h:'⏱ скорочений день'};
let dgS=null,dgD='';
const fdr=(a,b)=>fd(a)+(b&&b!==a?'–'+fd(b):'');
function oqLoad(){api({kind:'co_offq'}).then(j=>{OQ=j.q||[];rq()}).catch(()=>{})}
/* items: {key,name,from,to,t,del,was,ids} → текст у канал і окремо кожному місцю */
function dgText(items,title){const G={};items.forEach(x=>{(G[x.from]=G[x.from]||[]).push(x)});
const line=x=>x.del?'❌ '+x.name+' — скасовано '+OTL[x.t||'o'].replace(/^\S+ /,'')+' '+fdr(x.from,x.to):x.was?'✏️ '+x.name+' — було '+x.was+' → тепер '+fdr(x.from,x.to)+' · '+OTL[x.t]:'• '+x.name+' — '+OTL[x.t]+(x.to!==x.from?' '+fdr(x.from,x.to):'');
const body=ids=>Object.keys(G).sort().map(d=>{const L=G[d].filter(x=>!ids||x.ids.some(i=>ids.includes(i)));return L.length?DL(d)+':\n'+L.map(x=>line(x)+(ids?'':' ('+x.ids.map(hShort).join(', ')+')')).join('\n'):''}).filter(Boolean).join('\n\n');
const per={};[...new Set(items.flatMap(x=>x.ids))].forEach(id=>{const b=body([id]);if(b)per[id]=title+'\n\n'+b});return{text:title+'\n\n'+body(null),per}}
/* затверджені сьогодні — за часом запису координатора (co.at), на дату — усі вихідні того дня */
function dgItems(mode,D){const T=td(),M=new Map(),nm=new Map(people().map(x=>[x.key,x.name]));
P.forEach(p=>{const co=p.co||{},U=new Set(Object.entries(co.u||{}).flatMap(([k,L])=>L.map(d=>k+'|'+d)));
const add=(k,d,t)=>{const g=k+'|'+t;let o=M.get(g);if(!o){o={key:k,name:nm.get(k)||k,t,d:new Set(),ids:new Set()};M.set(g,o)}o.d.add(d);o.ids.add(p.id)};
Object.entries(co.o||{}).forEach(([k,L])=>L.forEach(d=>{const at=(co.at||{})['o|'+k+'|'+d];if(mode==='today'?(at&&iso(new Date(at))===T):d===D)add(k,d,U.has(k+'|'+d)?'u':'o')}));
Object.entries(p.oh||{}).forEach(([k,O])=>Object.entries(O).forEach(([d,h])=>{const at=(co.at||{})['h|'+k+'|'+d];if(mode==='today'?(at&&iso(new Date(at))===T):d===D)add(k,d,String(h))}))});
const out=[];M.forEach(o=>ranges([...o.d]).forEach(r=>out.push({key:o.key,name:o.name,t:o.t,from:r[0],to:r[1],ids:[...o.ids]})));return out}
function rq(){const el=$('#vdg');if(!el)return;
const qn=OQ.length;let h='<div class="card"><h2>📨 Одним повідомленням'+(qn?'<span class="hb">'+qn+'</span>':'')+'</h2>';
h+=qn?'<div class="pr">Не надіслано (пачкою) · '+qn+'</div>'+OQ.map(x=>'<div class="pp"><div><b>'+esc(x.name)+'</b> · '+(x.del?'❌ скасовано ':x.was?'✏️ ':'')+fdr(x.from,x.to)+' · '+(OTL[x.t]||'')+'<small>'+plTags(x.ids)+'</small></div><button class="x" data-qd="'+esc(x.id)+'" title="Прибрати з черги (не надсилати)">×</button></div>').join('')+'<button class="btn full" data-dg="q" style="margin-top:8px">📨 Скласти повідомлення з черги</button>':'<div class="pr">Черга порожня. Увімкни «📨 Пачкою» вище — і повідомлення збиратимуться тут.</div>';
h+='<div class="row" style="margin-top:8px;gap:8px"><button class="btn sec" style="flex:1" data-dg="today">✅ Затверджені сьогодні</button><button class="btn sec" style="flex:1" data-dg="date">📅 На дату</button></div>'+(dgS==='datepick'?'<input type="date" id="dgd" value="'+(dgD||dAdd(td(),1))+'" style="margin-top:8px">':'');
if(dgS&&dgS!=='datepick'){h+='<div class="pr" style="margin-top:10px">Піде в канал «Informacja», а лідерам кожного місця — лише їхні люди. Текст можна змінити:</div><textarea id="dgt" rows="12" style="width:100%;box-sizing:border-box">'+esc(dgS.text)+'</textarea><div class="cb2"><button class="btn" style="flex:1" data-dg="send">📤 Надіслати одним повідомленням</button><button class="btn sec" data-dg="x">Скасувати</button></div>'}
el.innerHTML=h+'</div>'}
$('#v').addEventListener('click',async e=>{const q=e.target.closest('[data-qd]');if(q){q.disabled=true;try{OQ=(await api({kind:'co_offq',drop:[q.dataset.qd]})).q||[];rq()}catch(err){LW.toast(err.message,4000)}return}
const b=e.target.closest('[data-dg]');if(!b)return;const v=b.dataset.dg;
if(v==='x'){dgS=null;rq();return}
if(v==='q'){const r=dgText(OQ,'📅 Вихідні від координатора');dgS={...r,q:OQ.map(x=>x.id)};rq();return}
if(v==='today'){const L=dgItems('today');if(!L.length){LW.toast('Сьогодні ще нічого не затверджено');return}dgS={...dgText(L,'📅 Вихідні, затверджені '+fd(td())),q:[]};rq();return}
if(v==='date'){dgS='datepick';rq();return}
if(v==='send'&&dgS&&dgS.text){const tx=$('#dgt').value.trim();if(!tx)return;busy(b,true,'Надсилаю…');try{const j=await api({kind:'co_digest',text:tx,per:tx===dgS.text?dgS.per:Object.fromEntries(Object.keys(dgS.per).map(id=>[id,tx])),q:dgS.q});LW.toast('📤 Надіслано'+(j.sent?' · лідерам: '+j.sent:''),3500);dgS=null;oqLoad()}catch(err){LW.toast(err.message,4000);busy(b,false)}}});
document.addEventListener('change',e=>{if(e.target.id!=='dgd'||!e.target.value)return;dgD=e.target.value;const L=dgItems('date',dgD);if(!L.length){LW.toast('На '+fd(dgD)+' вихідних немає');return}dgS={...dgText(L,'📅 Вихідні на '+DL(dgD)),q:[]};rq()});
oqLoad();

/* ───── 🏭 Завод не працює: день + зміна (нічна / ранкова / полуднева / усі); під кожним місцем — його зміна цього дня ───── */
let nD='',nSh='n',nSel=null,nH={},nCf=false,nOpen=false;
const NSH={n:['🌙 Нічна','nocna zmiana'],m:['☀️ Ранкова','poranna zmiana'],d:['🌇 Полуднева','popołudniowa zmiana'],all:['Усі зміни','wszystkie zmiany']};
const NTM={z:{m:['05:30','13:30'],d:['13:30','21:30'],n:['21:30','05:30']},w:{m:['06:00','14:00'],d:['14:00','22:00'],n:['22:00','06:00']}};
const hShS=(p,sd,D)=>['m','n','d'][(((hWIdx(D)+((p.rot||{})[sd]||0))%3)+3)%3];
/* магазин: тиждень нічних (18–22 + 22–6) або денних (6–14 + 14–18), Магазин 2 — навпаки */
const shopWk=(id,D)=>{const[y,m,d]=D.split('-').map(Number),n=Math.floor((Date.UTC(y,m-1,d)-Date.UTC(2026,10,9))/864e5/7)+(id==='m2'?1:0);return((n%2)+2)%2===0?'n':'m'};
function nOpts(D){const R=hDay(D),we=[0,6].includes(hDow(D)),O=[];
P.forEach(p=>{if(p.id==='dur'||!HPL.some(x=>x[0]===p.id))return;const shop=/^m/.test(p.id),G=groups(wOf(p)).filter(g=>!(g.h&&wkHd(g.h)));
const ppl=side=>{const M=new Map();G.forEach(g=>{if(side&&sideOfH(g.h||'')!==side)return;g.p.forEach(x=>{const ad=(p.ad||{})[x.key]||'',ls=(p.ls||{})[x.key]||'';if((ad&&D<ad)||(ls&&D>ls))return;M.set(x.key,{k:x.key,n:x.name})})});return[...M.values()]};
const fromNotes=sd=>{const L=R.filter(r=>r.pl===p.id&&(!sd||r.sd===sd));return L.length?[...new Set(L.map(r=>(hTN[r.t]||r.t)+' '+r.s+'–'+r.e))].join(', '):''};
if(shop){const k=we?'':shopWk(p.id,D),lab=k==='n'?'🌙 Нічна 18:00–22:00 + 22:00–6:00':k==='m'?'☀️ Ранкова 6:00–14:00 + 14:00–18:00':'вікенд — за списком',nt=fromNotes('');
O.push({id:p.id,pl:p.id,side:'',shop:1,lab:pname(p.id),k,info:lab+(nt?' · у впущанні: '+nt:''),ppl:ppl(''),
 tx:k==='n'?{ua:'нічна зміна 22:00–6:00',pl:'nocna zmiana 22:00–6:00',keep:'18:00–22:00'}:{ua:'ранкова зміна 6:00–14:00',pl:'poranna zmiana 6:00–14:00',keep:'14:00–18:00'}})}
else{/* продукція: зелена й червона — одна зміна, тож одне місце (окремо лише якщо сторони того дня на різних змінах) */
const kz=we?'':hShS(p,'z',D),kw=we?'':hShS(p,'w',D),tx=k=>k?{ua:NSH[k][0].replace(/^\S+ /,'').toLowerCase()+' зміна',pl:NSH[k][1]}:{ua:'зміна',pl:'zmiana'};
if(kz===kw){const k=kz,nt=fromNotes('');O.push({id:p.id,pl:p.id,side:'',lab:pname(p.id)+' 🟩🟥',k,info:(k?NSH[k][0]+' · 🟩 '+NTM.z[k].join('–')+' · 🟥 '+NTM.w[k].join('–'):'вікенд — за списком')+(nt?' · у впущанні: '+nt:''),ppl:ppl(''),tx:tx(k)})}
else['z','w'].forEach(sd=>{const k=sd==='z'?kz:kw,nt=fromNotes(sd);O.push({id:p.id+'|'+sd,pl:p.id,side:sd,lab:pname(p.id)+' '+(sd==='z'?'🟩':'🟥'),k,info:(k?NSH[k][0]+' '+NTM[sd][k].join('–'):'вікенд — за списком')+(nt?' · у впущанні: '+nt:''),ppl:ppl(sd),tx:tx(k)})})}});return O}
const nMatch=o=>nSh==='all'||o.k===nSh;
const nHof=o=>o.id in nH?nH[o.id]:(o.shop&&nSh!=='all'?8:0);
function rnight(){const el=$('#vnight');if(!el||!P.length)return;if(!nD)nD=dAdd(td(),1);
let h='<h2 data-nt style="cursor:pointer;display:flex;align-items:center;gap:8px;margin-bottom:'+(nOpen?6:0)+'px">🏭 Завод не працює<span class="chv" style="margin-left:auto;transition:transform .2s;transform:rotate('+(nOpen?90:0)+'deg)">›</span></h2>';
if(!nOpen){el.innerHTML=h;return}
const O=nOpts(nD);if(!nSel)nSel=new Set(O.filter(nMatch).map(o=>o.id));
const L=O.filter(o=>nSel.has(o.id)),n=L.reduce((a,o)=>a+o.ppl.length,0);
h+='<div class="pr">Вибери день і зміну — позначаться місця, які того дня на цій зміні. Піде пост у групу кожного місця (укр + пол), лідерам у бот і в «Informacja» (укр).</div><input type="date" id="nd" value="'+nD+'" style="margin-bottom:8px">'
+'<div class="sg" style="margin:0 0 8px;flex-wrap:wrap">'+Object.entries(NSH).map(([k,v])=>'<button data-nsh="'+k+'"'+(nSh===k?' class="on"':'')+'>'+v[0]+'</button>').join('')+'</div>'
+O.map(o=>{const on=nSel.has(o.id),hh=nHof(o);return '<div class="cr" style="display:block'+(nMatch(o)?'':';opacity:.6')+'"><label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-nx="'+esc(o.id)+'"'+(on?' checked':'')+'><span><b>'+esc(o.lab)+'</b><small>'+esc(o.info)+'</small><small style="color:var(--yl)">'+(nMatch(o)?'✓ на цій зміні':'інша зміна')+' · '+o.ppl.length+' люд.</small></span></label>'
+(on?'<div class="sg" style="margin:6px 0 0 30px"><button data-nh="'+esc(o.id)+'|0"'+(hh?'':' class="on"')+'>Вихідний</button>'+(o.shop?'<button data-nh="'+esc(o.id)+'|8"'+(hh?' class="on"':'')+'>−8 год · лише '+(o.tx.keep||'4 год')+'</button>':'')+'</div>':'')+'</div>'}).join('')
+'<button class="btn full" data-nn'+(n?'':' disabled')+' style="margin-top:8px">'+(nCf?'Точно? '+fd(nD)+' · '+n+' люд. — тапни ще раз':'🏭 Не працює '+fd(nD)+' · '+n+' люд.')+'</button>';
el.innerHTML=h}
document.addEventListener('change',e=>{if(e.target.id==='nd'&&e.target.value){nD=e.target.value;nSel=null;nH={};nCf=false;rnight();return}const x=e.target.dataset&&e.target.dataset.nx;if(!x)return;e.target.checked?nSel.add(x):nSel.delete(x);nCf=false;rnight()});
document.addEventListener('click',async e=>{
if(e.target.closest('[data-nt]')){nOpen=!nOpen;rnight();return}
const s=e.target.closest('[data-nsh]');if(s){nSh=s.dataset.nsh;nSel=null;nH={};nCf=false;rnight();return}
const hb=e.target.closest('[data-nh]');if(hb){const[id,v]=hb.dataset.nh.split('|');nH[id]=+v;nCf=false;rnight();return}
const b=e.target.closest('[data-nn]');if(!b)return;if(!nCf){nCf=true;rnight();return}
const items=nOpts(nD).filter(o=>nSel.has(o.id)&&o.ppl.length).map(o=>({pl:o.pl,side:o.side,h:nHof(o),tx:o.tx,ppl:o.ppl}));if(!items.length)return;
busy(b,true,'Зберігаю…');try{const j=await api({kind:'co_night',d:nD,items});const R=Object.values(j.res||{});LW.toast('🏭 Збережено · пости: '+R.filter(r=>r&&r.ok).length+'/'+R.length,4000);nCf=false;nSel=null;nH={};await load()}catch(err){LW.toast(err.message,4000);busy(b,false)}});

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
parseN(n.t,n.mt).forEach(r=>{if(hIsBuf(p.id,n,r)||/^pr-/.test(p.id)&&hShopKeep(D).has(pw(r.x).key))return;const k=cano(pw(r.x).key),o=M[k]||(M[k]={h:0,days:new Set(),sa:new Set(),su:new Set(),sh:[],ab:[]});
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
+'<div class="card">'+[['📅 Додано',I.ad?fd(I.ad)+'.'+I.ad.slice(0,4):'—'],['🚶 Остання зміна',I.ls?fd(I.ls)+'.'+I.ls.slice(0,4):'—']].map(r=>'<div class="it"><div>'+r[0]+'</div><div class="r">'+esc(r[1])+'</div></div>').join('')+'</div>'
+sec('Робочі зміни',s.sh.slice().sort((a,b)=>a.d.localeCompare(b.d)).map(z=>'<div class="it"><div>'+DL(z.d)+'<small>'+esc(z.sl||'—')+'</small></div><div class="r">'+f(z.h)+' год</div></div>'),'Змін за цей місяць немає')
+sec('Не вийшов <span style="color:var(--rd)">★</span>',s.ab.map(z=>'<div class="it"><div>'+DL(z.d)+'<small>'+esc(z.sl||'')+'</small></div><span style="color:var(--rd)">★</span></div>'),'Прогулів немає')
+'<div class="card"><h2>Вихідні<span class="hb">'+I.off.length+'</span></h2>'+(I.off.length?'<div class="chips">'+I.off.map(d=>'<span class="chip rd">'+DL(d)+'</span>').join('')+'</div>':'<div class="empty">Вихідних за цей місяць немає</div>')+'</div>'
+(isPr(p)?(()=>{const ln=wOf(p).split('\n')[i]||'',m=ln.match(NUM),sd=sideOfLine(wOf(p),i),t=m?tagOf(m[2]):'';return '<button class="btn sec full" data-das style="margin-bottom:8px">📍 Приписка: '+(sd?SDN[sd][1]+' '+SDN[sd][0]:'без сторони')+(t?' · '+esc(t):'')+' ✎</button>'})():'')+(WKP[p.id]?'<button class="btn sec full" data-dwk style="margin-bottom:8px;'+(wkx(p,x.key)?'color:#4da3ff;border-color:#0a84ff':'')+'">'+(wkx(p,x.key)?'🔵 На вікендовій зміні '+WKP[p.id]+' · прибрати':'➕ Додати на вікендову зміну '+WKP[p.id])+'</button>':'')+'<button class="btn sec full" data-dls style="margin-bottom:8px">🚶 Остання зміна'+(I.ls?': '+fd(I.ls):'')+' ✎</button><button class="btn sec full" data-dm style="margin-bottom:8px">⇄ Перевести в інше місце</button><button class="btn sec full" data-dd style="color:var(--rd)">Видалити зі списку</button></div>';
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-dx]')){box.hidden=true;return}
const mb=e.target.closest('[data-dmo]');if(mb){mo=shiftM(mo,+mb.dataset.dmo);rl();detail(p,i);return}
if(e.target.closest('[data-dls]')){box.hidden=true;sel=people().find(z=>z.key===x.key)||null;rg={a:I.ls&&I.ls>=td()?I.ls:td(),b:null};offT='l';vEd=null;cmo=rg.a.slice(0,7);document.querySelector('.tabs [data-t="v"]').click();rv();return}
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
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('main section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));window.scrollTo(0,0);if(b.dataset.t==='s')li();if(b.dataset.t==='c')lc()});
/* Чати: розсилка координатора у Viber-канали, Telegram-групи і бот лідерів */
let CH=null;const csel=new Set();
const chOn=c=>!!(c.tg||c.vb||c.leaders);
const fdt=s=>{const d=new Date(s);return d.toLocaleDateString('uk-UA',{day:'numeric',month:'2-digit'})+' '+d.toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'})};
let VF=null;
function rvf(){const el=$('#cvf');if(!el||!VF)return;const sel='font:inherit;background:var(--c2,#242a2e);color:var(--tx);border:1px solid var(--bd);border-radius:10px;padding:6px 8px';
el.innerHTML='<div class="hh2">Доступ: у які чати може писати лідер</div>'+VF.acc.map(a=>'<div style="padding:8px 0;border-top:1px solid var(--bd)"><b style="font-size:14px">'+esc(a.label)+'</b><div class="sg" style="margin:6px 0 0;flex-wrap:wrap">'+VF.all.map(c=>c.g===a.own?'<button class="on" disabled>'+esc(c.n)+' · свій</button>':'<button data-la="'+esc(a.acc)+'|'+c.g+'"'+(a.chats.includes(c.g)?' class="on"':'')+'>'+esc(c.n)+'</button>').join('')+'</div></div>').join('')
+'<div class="hh2" style="margin-top:12px">Від чийого імені у Viber</div>'+(VF.ch.length?VF.ch.map(c=>'<div style="padding:8px 0;border-top:1px solid var(--bd)"><b>'+esc(c.place)+'</b> <small style="color:var(--mu)">· Viber «'+esc(c.channel||'')+'»</small>'+(c.admins.length?c.accs.map(a=>'<div class="row" style="align-items:center;gap:8px;margin-top:6px"><span style="flex:1;font-size:14px">'+esc(a.label)+'</span><select data-vf="'+esc(a.acc)+'|'+c.g+'" style="flex:1;'+sel+'"><option value="">'+esc(((c.admins.find(m=>m.id===c.def)||c.admins.find(m=>m.sa))||{name:'творець'}).name)+' (типово)</option>'+c.admins.map(m=>'<option value="'+esc(m.id)+'"'+(m.id===a.from?' selected':'')+'>'+esc(m.name)+(m.sa?' (творець)':'')+'</option>').join('')+'</select></div>').join(''):'<div class="hint">Не вдалося прочитати адмінів каналу</div>')+'</div>').join(''):'<div class="empty">Viber-канали не підключено</div>')}
function lvf(body){return api(Object.assign({kind:'co_vfrom'},body||{})).then(j=>{VF=j;rvf()}).catch(e=>{const el=$('#cvf');if(el)el.innerHTML='<div class="empty">'+esc(e.message)+'</div>'})}
document.addEventListener('change',e=>{const s=e.target.closest('[data-vf]');if(!s)return;const[acc,g]=s.dataset.vf.split('|');s.disabled=true;lvf({acc,g,from:s.value}).then(()=>LW.toast('✓ Автора у Viber змінено'))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-la]');if(!b||!VF)return;const[acc,g]=b.dataset.la.split('|'),a=VF.acc.find(x=>x.acc===acc);if(!a)return;const L=a.chats.includes(g)?a.chats.filter(x=>x!==g):[...a.chats,g];b.disabled=true;lvf({lc:{acc,chats:L}}).then(()=>LW.toast('✓ Доступ змінено'))});
async function lc(){lvf();try{const j=await api({kind:'co_chats'});CH=j;rc()}catch(e){$('#cl').innerHTML='<div class="empty">Не вдалося завантажити: '+esc(e.message)+'</div>'}}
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
/* ───── Інвентар (бета): плитки з залишками; тап — розміри; «Додати» — прихід/списання з цифровою клавіатурою ───── */
let INV=null,ied=null,isz=null,iop=null,iad=null;
async function li(){try{INV=await api({kind:'co_inv'});ri()}catch(e){$('#sl').innerHTML='<div class="empty">Не вдалося завантажити: '+esc(e.message)+'</div>'}}
const IKL={card:'✏️ вписано в картку',clr:'🧹 прибрано з картки',ret:'↩ здано',give:'📦 видано',in:'➕ прихід',out:'➖ списано',set:'✎ залишок',new:'🆕 нова позиція',del:'🗑 видалено'};
const hasSz=x=>!!(x&&x.sz&&Object.keys(x.sz).length);
const iLow=(x,v)=>x.t!=='key'&&(v===0||x.min>0&&v<=x.min);
const iSet=j=>{const h=INV&&INV.held,rt=INV&&INV.ret;INV=j;if(!INV.held)INV.held=h;if(!INV.ret)INV.ret=rt};
const iHL=x=>!INV.held?null:x.t==='key'?INV.held.key:x.t==='vest'?INV.held.vest:null;
const IPL={m1:'Маг. 1',m2:'Маг. 2',dur:'DUR','pr-a':'Прод. A','pr-b':'Прод. B','pr-c':'Прод. C'};
function iHeldH(L){if(!L.length)return '<div class="empty" style="padding:10px 0">Ще ні в кого не записано.</div>';
const cnt={};L.forEach(h=>{if(h.num!=='Lider')cnt[h.pl+'|'+h.num]=(cnt[h.pl+'|'+h.num]||0)+1});
const nk=v=>v==='Lider'?-1:+v||0,by={};L.forEach(h=>(by[h.pl]=by[h.pl]||[]).push(h));
return Object.keys(by).sort().map(pl=>'<div class="ial" style="margin-top:10px">'+esc(IPL[pl]||pl)+' · '+by[pl].length+'</div><div class="ihl">'+by[pl].sort((a,b)=>nk(a.num)-nk(b.num)).map(h=>'<div'+(cnt[h.pl+'|'+h.num]>1?' class="dup" title="Цей номер у двох людей"':'')+'><b>'+(h.num==='Lider'?'Лідер':esc(h.num))+'</b>'+esc(h.n)+'</div>').join('')+'</div>').join('')}
const iRng=x=>{const K=Object.keys(x.sz);return K.length>1?K[0]+'–'+K[K.length-1]:K[0]};
function iRead(){const r=[...document.querySelectorAll('#sed [data-szr]')];if(isz)isz=r.map(e=>[e.querySelector('.szk').value.trim(),e.querySelector('.szq').value])}
function iTile(x){const S=hasSz(x)?Object.entries(x.sz):[],low=S.length?S.some(([,v])=>iLow(x,v)):iLow(x,x.q),op=iop===x.id;
const HL=iHL(x),kn=HL?HL.length:INV.log.filter(g=>g.kind==='give'&&g.it===x.id).length,sub=x.t==='key'?'лише номер, без залишку':x.t==='vest'?(HL?HL.length+' видано · ':'')+'№ при видачі':S.length?iRng(x)+(x.min?' · мінімум '+x.min:''):x.min?'мінімум '+x.min:'';
return '<div class="itl'+(op?' op':'')+(low?' low':'')+'"><button class="ith" data-io="'+esc(x.id)+'"><b>'+esc(x.n)+'</b><span class="itq">'+(x.t==='key'?kn+' видано':x.q+' '+esc(x.u))+'</span><small>'+esc(sub)+'</small></button>'
+(!op?'':(HL?iHeldH(HL):'')+(S.length?'<div class="szg" style="grid-template-columns:repeat('+Math.min(S.length,7)+',minmax(0,1fr))">'+S.map(([k,v])=>'<div class="szc'+(iLow(x,v)?' low':'')+'"><small>'+esc(k)+'</small>'+v+'</div>').join('')+'</div>':'')
+'<div class="row" style="gap:8px;margin-top:10px">'+(x.t==='key'?'':'<button class="btn" data-iad="in|'+esc(x.id)+'" style="flex:1;white-space:nowrap">+ Додати</button><button class="btn sec" data-iad="out|'+esc(x.id)+'" style="flex:1;white-space:nowrap">− Списати</button>')+'<button class="btn sec" data-ise="'+esc(x.id)+'" style="'+(x.t==='key'?'flex:1':'flex:none;width:52px')+'" aria-label="Налаштувати">⚙︎'+(x.t==='key'?' Налаштувати':'')+'</button></div>')+'</div>'}
const RWL={last:'🚶 остання зміна',zakaz:'🚫 zakaz',fired:'👋 звільнення',del:'🗑 видалено'},RPL={m1:'Маг. 1',m2:'Маг. 2','pr-a':'Прод. A','pr-b':'Прод. B','pr-c':'Прод. C'};
function iRet(){const R=(INV.ret||[]).filter(r=>!r.done),D=(INV.ret||[]).filter(r=>r.done&&!r.skip).slice(0,5),T=td();if(!R.length&&!D.length)return '';
return '<div class="sed" style="margin-bottom:12px"><b>📦 Здача речей'+(R.length?' · '+R.length:'')+'</b>'+R.map(r=>'<div class="lg">'+esc(r.n)+' · '+(RPL[r.pl]||esc(r.pl))+' · '+RWL[r.why]+'<small style="color:'+(r.due<T?'var(--rd)':'var(--yl)')+'">'+(r.due<T?'⚠ прострочено · було до ':'чекає до ')+fd(r.due)+(r.v?' · камізелька '+(r.v==='Lider'?'Лідер':'№'+esc(r.v)):'')+(r.k?' · ключ №'+esc(r.k):'')+(r.s?' · печатка №'+esc(r.s):'')+'</small></div>').join('')
+D.map(r=>'<div class="lg" style="opacity:.7">✅ '+esc(r.n)+' · '+(RPL[r.pl]||esc(r.pl))+' здав '+(r.all||(r.got||[]).length===3?'усе':'частково')+'<small>'+fdt(r.done)+(r.by?' · '+esc(r.by):'')+'</small></div>').join('')+'</div>'}
/* ───── 🔎 Пошук речей: номер ключа / печатки / камізельки, людина, річ або лідер → чиє це, хто й коли видав ───── */
const QT={k:['🔑','Ключ',/^(ключ|klucz|шафк|szafk)/],s:['🔖','Печатка',/^(печатк|штамп|piecz)/],v:['🦺','Камізелька',/^(камізел|kamizel|жилет)/],h:['⛑','Каска',/^(каск|kask)/]};
const qLat={а:'a',в:'b',е:'e',і:'i',к:'k',м:'m',н:'h',о:'o',р:'p',с:'c',т:'t',у:'y',х:'x'};
const qN=v=>String(v||'').toLowerCase().replace(/[№#\s.\-]/g,'').replace(/[а-яі]/g,c=>qLat[c]||c),qD=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
const qTy=n=>{const t=String(n||'').toLowerCase();return Object.keys(QT).find(k=>QT[k][2].test(t))||''};
/* хто що має зараз: з карток усіх місць, вікендова людина з кількох змін — один раз */
function qHeld(){const M=new Map();P.forEach(p=>groups(wOf(p)).forEach(g=>g.p.forEach(x=>{const b=(p.bhp||{})[x.key]||{};
[['k',(p.ky||{})[x.key]],['s',b.pc],['v',(p.vest||{})[x.key]],['h',b.k]].forEach(([t,v])=>{v=String(v||'').trim();if(!v||!/\d/.test(v)&&v!=='Lider')return;const id=t+'|'+x.key+'|'+qN(v);let o=M.get(id);if(!o){o={t,v,k:x.key,n:x.name,pl:[]};M.set(id,o)}if(!o.pl.includes(p.id))o.pl.push(p.id)})})));return[...M.values()]}
const qGive=o=>((INV&&INV.log)||[]).find(g=>(g.kind==='give'||g.kind==='card')&&qTy(g.n)===o.t&&(o.t==='h'||qN(g.num)===qN(o.v))&&[o.k,o.n.toLowerCase()].includes(String(g.to||'').toLowerCase()));
/* 3 — той самий номер, 2 — ті самі цифри (97 → EL97), 1 — частина номера */
const qSc=(v,q)=>{const a=qN(v),d=qD(q);return a===q?3:/^\d+$/.test(q)&&qD(v)===d&&d?2:a.includes(q)?1:0};
const qNum=(t,v)=>t==='h'?' · дійсна до '+esc(v):v==='Lider'?' Лідер':' №'+esc(v);
const lgRow=g=>'<div class="lg">'+(IKL[g.kind]||g.kind)+' · <b>'+esc(g.n)+(g.size?' '+esc(g.size):'')+(g.num?' №'+esc(g.num):'')+'</b>'+(g.kind==='give'?(g.q>1?' × '+g.q:''):['new','del','set','card','clr'].includes(g.kind)?(g.kind==='set'?' → '+g.q:''):' × '+g.q)+(g.to?(g.kind==='ret'||g.kind==='clr'?' ← ':' → ')+esc(g.to):'')+'<small>'+fdt(g.at)+(g.by?' · '+esc(g.by):'')+(g.pl&&g.pl!==g.by?' · '+esc(g.pl):'')+(g.note?' · '+esc(g.note):'')+(g.left!=null?' · залишок '+g.left:'')+'</small></div>';
function rq2(){const box=$('#iqr');if(!box)return;const raw=$('#iq').value.trim();if(!raw){box.innerHTML='';return}
let t='';const W=raw.toLowerCase().split(/\s+/).filter(w=>{const y=qTy(w);if(y&&!t){t=y;return false}return true}),txt=W.join(' ').replace(/[№#]/g,'').trim();let num=/\d/.test(txt);const q=qN(txt);
const H=qHeld().filter(o=>!t||o.t===t),lg=((INV&&INV.log)||[]).filter(g=>['give','ret','card','clr'].includes(g.kind)&&(!t||qTy(g.n)===t));
let A=[],B=[],G=[];
if(num){const S=H.filter(o=>o.t!=='h').map(o=>({o,s:qSc(o.v,q)})).filter(x=>x.s);A=S.filter(x=>x.s>1).sort((a,b)=>b.s-a.s).map(x=>x.o);B=S.filter(x=>x.s===1).map(x=>x.o);if(!A.length){A=B;B=[]}
G=lg.filter(g=>g.num&&qSc(g.num,q)>1);if(!A.length&&!G.length&&/[a-zа-яіїєґ]{3}/i.test(txt))num=false}
if(!num){const all=w=>txt.toLowerCase().split(' ').every(z=>w.includes(z));A=txt?H.filter(o=>all(o.k)||all(o.n.toLowerCase())):H;
G=lg.filter(g=>!txt||all([g.to,g.n,g.size,g.by,g.pl].join(' ').toLowerCase()))}
if(!num)A.sort((a,b)=>a.n.localeCompare(b.n)||a.t.localeCompare(b.t));
const cnt={};H.forEach(o=>{if(o.t!=='h'&&o.v!=='Lider'){const c=o.t+'|'+qN(o.v);cnt[c]=(cnt[c]||0)+1}});
const row=o=>{const g=qGive(o),d=cnt[o.t+'|'+qN(o.v)]>1&&o.t!=='h';return '<button class="qrw" data-qp="'+esc(o.k)+'"><span class="qi">'+QT[o.t][0]+'</span><span class="qt"><b>'+esc(o.n)+'</b><small>'+QT[o.t][1]+qNum(o.t,o.v)+' · '+o.pl.map(i=>esc(hShort(i))).join(', ')+'</small><small>'+(g?(g.kind==='card'?'вписав: ':'видав: ')+esc(g.by||'—')+' · '+fdt(g.at):'хто видав — не записано')+(d?' · <span class="rd">⚠ номер у кількох людей</span>':'')+'</small></span><span class="chv">›</span></button>'};
const sec=(h,L,n,fn)=>L.length?'<div class="ial">'+h+' · '+L.length+'</div>'+L.slice(0,n).map(fn).join('')+(L.length>n?'<div class="pr" style="margin-top:4px">…ще '+(L.length-n)+', уточни пошук</div>':''):'';
box.innerHTML=(sec('ЗАРАЗ У',A,40,row)+sec('СХОЖІ НОМЕРИ',B,8,row)+sec('ІСТОРІЯ',G,40,lgRow))||'<div class="empty">Нічого не знайдено</div>'}
document.addEventListener('input',e=>{if(e.target.id==='iq')rq2()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-qp]');if(b){hST=[];hGo('person',b.dataset.qp)}});
function ri(){if(!INV)return;rq2();const L=INV.items;
$('#sl').innerHTML='<div class="row" style="gap:8px;margin-bottom:12px"><button class="btn" data-iad="in|" style="flex:1.3">➕ Додати</button><button class="btn sec" data-ise="new" style="flex:1">Нова позиція</button></div>'
+iRet()+(L.length?'<div class="itg">'+L.map(iTile).join('')+'</div>':'<div class="empty">Ще немає позицій.</div>');
const it=ied&&ied!=='new'?INV.items.find(x=>x.id===ied):null;
if(ied&&isz===null)isz=it?(hasSz(it)?Object.entries(it.sz).map(([k,v])=>[k,v]):false):false;
const SZ=isz||[];
$('#sed').innerHTML=!ied?'':'<div class="sed"><b>'+(it?'⚙︎ '+esc(it.n):'Нова позиція')+'</b>'
+'<label style="margin-top:8px">Назва</label><input type="text" id="in_n" value="'+esc(it?it.n:'')+'" placeholder="Напр. Рукавиці" autocomplete="off">'
+(it?'':'<label>Тип</label><select id="in_t"><option value="">Звичайна (залишок)</option><option value="vest">Камізелька (№ при видачі в магазині)</option><option value="key">Ключ (лише номер, без залишку)</option></select>')
+'<div class="row"><div style="flex:1"><label>Одиниця</label><input type="text" id="in_u" value="'+esc(it?it.u:'шт')+'"></div><div style="flex:1"><label>Мінімум'+(isz?' (на розмір)':'')+'</label><input type="number" id="in_m" inputmode="numeric" min="0" value="'+(it?it.min||'':'')+'" placeholder="0"></div></div>'
+'<label>Для кого</label><div class="row" style="gap:14px;margin-bottom:6px"><label class="chk" style="margin:0"><input type="checkbox" id="in_dm"'+(!it||!it.dp||it.dp.includes('m')?' checked':'')+'> Магазин</label><label class="chk" style="margin:0"><input type="checkbox" id="in_dp"'+(!it||!it.dp||it.dp.includes('p')?' checked':'')+'> Продукція</label></div>'
+(it&&it.t==='key'?'':'<label class="chk"><input type="checkbox" id="in_hs"'+(isz?' checked':'')+'> Є розміри</label>'
+(isz?'<div id="szl">'+SZ.map(([k,v],i)=>'<div class="row" data-szr style="align-items:center"><input type="text" class="szk" value="'+esc(k)+'" placeholder="Розмір" style="flex:1"><input type="number" class="szq" inputmode="numeric" min="0" value="'+esc(String(v))+'" placeholder="К-сть" style="flex:1"><button class="btn sec" data-szd="'+i+'" style="width:46px;color:var(--rd)">×</button></div>').join('')+'</div><button class="btn sec full" data-sza style="margin-bottom:8px">➕ Розмір</button>'
:'<label>'+(it?'Залишок':'Кількість')+'</label><input type="number" id="in_q" inputmode="numeric" min="0" value="'+(it&&!hasSz(it)?it.q:'')+'">'))
+'<div class="row" style="margin-top:10px">'+(it?'<button class="btn sec" data-idel style="flex:1;color:var(--rd)">Видалити</button>':'')+'<button class="btn sec" data-ix style="flex:1">Закрити</button><button class="btn" data-isv style="flex:1">Зберегти</button></div></div>';
const G=INV.log.slice(0,60);
$('#slog').innerHTML=G.length?G.map(lgRow).join(''):'<div class="empty">Ще нічого не видавали.</div>';
ria()}
/* Вікно «Додати / Списати» */
function ria(){let el=document.getElementById('iam');if(!iad){if(el)el.hidden=true;return}
if(!el){el=document.createElement('div');el.id='iam';el.className='iam';document.body.appendChild(el);el.addEventListener('click',iaClick)}
el.hidden=false;const P=INV.items.filter(x=>x.t!=='key'),x=P.find(y=>y.id===iad.id),N=+iad.n||0,inm=iad.m==='in';
const cur=x?(hasSz(x)?(iad.size in x.sz?x.sz[iad.size]:0):x.q):0,nx=Math.max(0,cur+(inm?N:-N)),need=x&&hasSz(x)&&!iad.size;
el.innerHTML='<div class="sh" style="max-height:94vh;overflow:auto"><h3 style="margin:0 0 4px">'+(inm?'➕ Додати в інвентар':'− Списати')+'</h3>'
+(iad.done&&iad.done.length?'<div class="iadn">✓ '+iad.done.map(esc).join(' · ')+'</div>':'')
+'<div class="ial">ПОЗИЦІЯ</div><div class="iac">'+P.map(y=>'<button data-iai="'+esc(y.id)+'" class="'+(y.id===iad.id?'on':'')+'">'+esc(y.n)+'</button>').join('')+'</div>'
+(x&&hasSz(x)?'<div class="ial">РОЗМІР</div><div class="iac">'+Object.keys(x.sz).map(k=>'<button data-ias="'+esc(k)+'" class="'+(k===iad.size?'on':'')+'">'+esc(k)+'</button>').join('')+(inm?'<button data-ias="+" style="border-style:dashed">+ інший</button>':'')+'</div>':'')
+'<div class="iad"><span>'+(x?esc(x.n)+(iad.size?' '+esc(iad.size):''):'Обери позицію')+'</span><b class="'+(inm?'in':'out')+'">'+(inm?'+':'−')+N+'</b><span>'+(x?esc(x.u):'')+'</span></div>'
+'<div class="iaq">'+[1,5,10,20].map(v=>'<button data-iaq="'+v+'">+'+v+'</button>').join('')+'</div>'
+'<div class="iak">'+['1','2','3','4','5','6','7','8','9','C','0','⌫'].map(k=>'<button data-iak="'+k+'"'+(k==='⌫'?' aria-label="Стерти"':'')+'>'+k+'</button>').join('')+'</div>'
+'<div class="row" style="gap:8px;margin-top:12px"><button class="btn sec" data-iax style="flex:1">'+(iad.done&&iad.done.length?'Готово':'Закрити')+'</button><button class="btn" data-iago style="flex:2"'+(x&&N&&!need?'':' disabled')+'>'+(!x?'Обери позицію':need?'Обери розмір':(inm?'Додати':'Списати')+' · '+cur+' → '+nx)+'</button></div></div>'}
async function iaClick(e){const el=document.getElementById('iam'),t=e.target.closest('button');
if(e.target===el||(t&&t.dataset.iax!==undefined)){iad=null;ria();return}if(!t)return;const d=t.dataset;
if(d.iam){iad.m=d.iam;iad.n='';}
else if(d.iai){iad.id=d.iai;iad.size=''}
else if(d.ias){if(d.ias==='+'){const x0=INV.items.find(y=>y.id===iad.id),dig=x0&&hasSz(x0)&&Object.keys(x0.sz).every(k=>/^\d+$/.test(k));const v=(prompt(dig?'Новий розмір взуття (напр. 47)':'Новий розмір (напр. XXXL)')||'').trim().toUpperCase().slice(0,12);if(!v)return;if(dig&&!/^\d{2}$/.test(v))return LW.toast('Розмір взуття — лише цифри, напр. 47',3500);iad.size=v;const x=INV.items.find(y=>y.id===iad.id);if(x&&x.sz&&!(v in x.sz))x.sz[v]=0}else iad.size=d.ias}
else if(d.iaq){iad.n=String((+iad.n||0)+(+d.iaq));iad.qk=1}
else if(d.iak){const k=d.iak;iad.n=k==='C'?'':k==='⌫'?iad.n.slice(0,-1):((iad.qk?'':iad.n)+k).replace(/^0+/,'').slice(0,5);iad.qk=0}
else if(d.iago!==undefined){const x=INV.items.find(y=>y.id===iad.id),N=+iad.n||0;if(!x||!N)return;busy(t,true,'Зберігаю…');
try{iSet(await api({kind:'co_inv_item',id:x.id,n:x.n,u:x.u,min:x.min,add:iad.m==='in'?N:-N,size:iad.size||''}));LW.toast(iad.m==='in'?'✓ Додано':'✓ Списано',1500);iop=x.id;(iad.done=iad.done||[]).push(x.n+(iad.size?' '+iad.size:'')+' '+(iad.m==='in'?'+':'−')+N);iad.n='';iad.qk=0;ri()}catch(err){LW.toast(err.message,4000);busy(t,false)}return}
ria()}
$('#s').addEventListener('change',e=>{if(e.target.id!=='in_hs')return;const keep={n:$('#in_n').value,u:$('#in_u').value,m:$('#in_m').value,dm:$('#in_dm').checked,dp:$('#in_dp').checked};iRead();isz=e.target.checked?(isz&&isz.length?isz:[['S',0],['M',0],['L',0],['XL',0],['XXL',0]]):false;ri();$('#in_n').value=keep.n;$('#in_u').value=keep.u;$('#in_m').value=keep.m;$('#in_dm').checked=keep.dm;$('#in_dp').checked=keep.dp});
$('#s').addEventListener('click',async e=>{
const o=e.target.closest('[data-io]');if(o){iop=iop===o.dataset.io?null:o.dataset.io;ri();return}
const ad=e.target.closest('[data-iad]');if(ad){const[m,id]=ad.dataset.iad.split('|');const P=INV.items.filter(x=>x.t!=='key');iad={m,id:id||(iop&&P.some(x=>x.id===iop)?iop:(P[0]||{}).id),size:'',n:''};ria();return}
const se=e.target.closest('[data-ise]');if(se){ied=se.dataset.ise;isz=null;ri();$('#sed').scrollIntoView({block:'nearest'});const x=$('#in_n');if(x&&ied==='new')x.focus();return}
if(e.target.closest('[data-ix]')){ied=null;isz=null;ri();return}
const za=e.target.closest('[data-sza]'),zd=e.target.closest('[data-szd]');if(za||zd){const keep={n:$('#in_n').value,u:$('#in_u').value,m:$('#in_m').value,dm:$('#in_dm').checked,dp:$('#in_dp').checked};iRead();if(za)isz.push(['',0]);else isz.splice(+zd.dataset.szd,1);ri();$('#in_n').value=keep.n;$('#in_u').value=keep.u;$('#in_m').value=keep.m;$('#in_dm').checked=keep.dm;$('#in_dp').checked=keep.dp;return}
const sv=e.target.closest('[data-isv]'),dl=e.target.closest('[data-idel]');if(!sv&&!dl)return;
const b=sv||dl,id=ied==='new'?'':ied;
if(dl&&!confirm('Видалити позицію з інвентаря?'))return;
const body={kind:'co_inv_item',id,n:$('#in_n').value.trim(),u:$('#in_u').value.trim(),min:$('#in_m').value};
const tt=$('#in_t');if(tt&&tt.value)body.t=tt.value;
if(!dl){body.dp=($('#in_dm').checked?'m':'')+($('#in_dp').checked?'p':'');if(!body.dp)return LW.toast('Обери, для кого ця позиція')}
if(dl)body.del=1;
else if(isz){iRead();const o2={};for(const[k,v]of isz){if(!k)continue;if(k in o2)return LW.toast('Розмір «'+k+'» двічі');o2[k]=Math.max(0,Math.round(+v||0))}if(!Object.keys(o2).length)return LW.toast('Додай хоча б один розмір');body.sz=o2}
else if($('#in_q'))body.q=$('#in_q').value;
if(!dl&&!body.n)return LW.toast('Напиши назву');
busy(b,true,'Зберігаю…');try{iSet(await api(body));ied=null;isz=null;LW.toast(dl?'Видалено':'✓ Збережено');ri()}catch(err){LW.toast(err.message,4000);busy(b,false)}});
function render(){rv();rl();rh();rnight()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load().catch(()=>{})});
load().catch(e=>{$('#vlist').innerHTML='<div class="empty">Не вдалося завантажити: '+esc(e.message)+'</div>'});
/* ───── Сьогодні: головна координатора — усе клікабельне, деталі відкриваються знизу ───── */
let hD=td(),hST=[];
const HPL=[['pr-a','Зм А'],['pr-b','Зм Б'],['pr-c','Зм С'],['m1','Маг. 1'],['m2','Маг. 2'],['dur','DUR']];
const HCH=['m1','m2','pr-a','pr-b','pr-c'];
const hTN={m:'Ранкова',d:'Полуднева',n:'Нічна',e:'До 12 год',p:'12 год до нічної',q:'12 год до полудневої',f:'Після полудневої до 12',wd:'Сб ранок',wn:'Сб ніч',ud:'Нд ранок',un:'Нд ніч',a:'Авто (DUR)'};
const hCOL={m:'m',d:'d',n:'n',e:'d',p:'n',wd:'m',ud:'m',wn:'n',un:'n',a:'m'},hCL={m:'Ранок',d:'Полуд.',n:'Ніч'};
const hSD={z:'🟩',w:'🟥'};
const hShort=id=>(HPL.find(x=>x[0]===id)||[id,pname(id)])[1];
const hByStart=sl=>{const m=String(sl||'').match(/^(\d{1,2})/);const h=m?+m[1]:8;return h<10?'m':h<17?'d':'n'};
const hDow=D=>new Date(D+'T00:00').getDay();
const hSat=D=>{const g=hDow(D);return dAdd(D,g===0?-1:6-g)};
const hTime=s=>new Date(s).toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'});
const hFD=D=>new Date(D+'T00:00').toLocaleDateString('uk-UA',{weekday:'long',day:'numeric',month:'2-digit'});
const hDays=D=>Math.round((new Date(D+'T00:00')-new Date(hD+'T00:00'))/864e5);
/* Хто працює в день D: з впущання кожного місця (+ DUR — автоматично в робочі дні) */
const hRevC={k:'',c:{}};function hC(k,fn){const rv=P.map(p=>p.id+':'+p.rev).join(',')+'|'+hVer;if(hRevC.k!==rv){hRevC.k=rv;hRevC.c={}}return k in hRevC.c?hRevC.c[k]:(hRevC.c[k]=fn())}

const hLt=(n,r)=>{const L=(n.c||{})[r.key]&&(n.l||{})[r.key];return L&&L.t?{lt:L.t,lw:L.w||''}:{}};
function hDay(D){return hC('d'+D,()=>{const R=[];HPL.forEach(([id])=>{const p=P.find(x=>x.id===id);if(!p)return;const al=p.al||{},cano=k=>al[k]||k;
(p.n||[]).forEach(n=>{if(ndOf(n)!==D)return;const ks=n.mt?Object.keys(n.mt):[];
parseN(n.t,n.mt).forEach(r=>{const hx=r.key.split('|')[0],sd=sideOfH(hx)||(ks.length===1?ks[0]:''),mt=n.mt&&n.mt[sd];
const t=mt?mt.t:hByStart(r.sl),se=(r.sl||'').split('-'),w=pw(r.x);
if(/^pr-/.test(id)&&hShopKeep(D).has(w.key))return;const bf=hIsBuf(id,n,r),bp=bf&&hBufPl(D,w.key);if(bf&&!bp)return;
R.push(bp?{k:hCano(bp,w.key),name:w.name,pl:bp,sd:'w',t:'m',col:'m',s:'06:00',e:'14:00',buf:id,h:8,st:(n.c||{})[r.key]?'in':(n.a||{})[r.key]?'ab':'pl',...hLt(n,r)}:{k:cano(w.key),name:w.name,pl:id,sd,t,col:hCOL[t]||'m',s:mt?hm(mins(mt.s)):se[0]||'',e:mt?hm(mins(mt.e)):se[1]||'',st:(n.c||{})[r.key]?'in':(n.a||{})[r.key]?'ab':(n.x||{})[r.key]?'nx':'pl',h:r.hh||0,...hLt(n,r)})})});
if(id==='dur'&&[1,2,3,4,5].includes(hDow(D)))groups(wOf(p)).forEach(g=>g.p.forEach(x=>{if(R.some(r=>r.pl==='dur'&&r.k===x.key))return;const ls=(p.ls||{})[x.key]||'';if(ls&&D>ls)return;const ad=(p.ad||{})[x.key]||((p.bhp||{})[x.key]||{}).nw||'';if(ad&&D<ad)return;if(poffs(p,x,D.slice(0,7)).includes(D))return;R.push({k:x.key,name:x.name,pl:id,sd:'',t:'a',col:'m',s:'',e:'',st:'in',auto:1,h:10})}))});
return hMerge(R)})}
/* Буфер магазину (розділ «Продукція червона сторона 🟥») рахується на ту зміну продукції, де червона сторона того дня ранкова */
const hMonOf=D=>dAdd(D,-((hDow(D)+6)%7)),hWIdx=D=>Math.round((new Date(hMonOf(D)+'T12:00:00')-new Date('2026-11-16T12:00:00'))/(7*864e5));
const hShOf=(p,D)=>['m','n','d'][(((hWIdx(D)+((p.rot||{}).w||0))%3)+3)%3];
const hCano=(id,k)=>{const p=P.find(x=>x.id===id),al=(p&&p.al)||{};return al[k]||k};
function hBufPl(D,k){const pr=P.filter(p=>/^pr-/.test(p.id));const hit=pr.find(p=>(p.n||[]).some(n=>ndOf(n)===D&&parseN(n.t,n.mt).some(r=>pw(r.x).key===k)));if(hit)return hit.id;const m=pr.find(p=>p.rot&&hShOf(p,D)==='m')||pr.find(p=>hShOf(p,D)==='m');return m?m.id:''}
/* Одна людина = один рядок за день на місці: частини 8+4 год (18-22 і 22-6) зливаються. Якщо далі є продовження, а людини в ньому немає — пішла додому. */
const hMn=x=>{const m=String(x||'').match(/^(\d{1,2})(?:[:.](\d{2}))?/);return m?+m[1]*60+(+m[2]||0):null};
function hMerge(R){const M=new Map(),out=[],st={};R.forEach(r=>{const v=hMn(r.s);if(v!=null)(st[r.pl]=st[r.pl]||new Set).add(v);const g=r.pl+'|'+r.k,o=M.get(g);if(o)o.pt.push(r);else{const c={...r,pt:[r]};M.set(g,c);out.push(c)}});
out.forEach(o=>{const P=o.pt;if(P.length>1){P.sort((a,b)=>(hMn(a.s)??0)-(hMn(b.s)??0));const a=P[0],z=P[P.length-1],S=P.map(x=>x.st);Object.assign(o,{t:a.t,col:a.col,sd:a.sd||z.sd,s:a.s,e:z.e,h:P.reduce((q,x)=>q+(x.h||0),0),st:S.includes('in')?'in':S.includes('ab')?'ab':S.includes('pl')?'pl':'nx'});if(S.includes('nx'))o.nx=1}
{const q=P.filter(x=>x.lt).pop();if(q){o.lt=q.lt;o.lw=q.lw}}if(P.some(x=>['e','p','q','f'].includes(x.t)))o.x12=1;const e=hMn(o.e);if(/^m/.test(o.pl)&&e!=null&&st[o.pl]&&st[o.pl].has(e))o.gone=o.e});return out}
const hE12=r=>!!r.x12,hNX=r=>r.st==='nx'||!!r.nx;
/* Зараз (лише для сьогодні): хто працює, хто ще має вийти, хто вже пішов */
function hLive(){const D=td(),n=new Date(),nm=n.getHours()*60+n.getMinutes(),A=hDay(D).map(r=>({r,y:0})).concat(hDay(dAdd(D,-1)).map(r=>({r,y:1})));const L=[];
A.forEach(({r,y})=>{const P2=r.nx?r.pt.filter(x=>x.st!=='nx'):r.pt,s=hMn(r.s),e=r.lt?hMn(r.lt):hMn((P2[P2.length-1]||r).e),ov=s!=null&&e!=null&&e<=s;let w;
if(y){if(!ov||nm>=e)return;w='now'}else if(s==null||e==null)w='now';else if(nm<s)w='soon';else if(ov||nm<e)w='now';else w='done';
const k=r.st==='ab'?'ab':r.st==='nx'||w==='done'&&r.st==='in'?'done':w==='done'?'nm':r.st==='in'?'work':'wait';/* відмічений «впущено» — вже на роботі, навіть якщо зміна за графіком ще не почалась */L.push({...r,lv:k})});return L}
/* Люди зі списків + сторона, вікенд, Lider */
function hPeople(){return hC('ppl',()=>{const M=new Map();P.forEach(p=>{if(!HPL.some(x=>x[0]===p.id))return;groups(wOf(p)).forEach(g=>{const sd=sideOfH(g.h||''),wk=g.h&&wkHd(g.h);g.p.forEach(x=>{let o=M.get(x.key);if(!o){o={key:x.key,name:x.name,pl:[],sd:'',wk:'',lid:false};M.set(x.key,o)}if(!o.pl.includes(p.id))o.pl.push(p.id);if(sd&&!o.sd)o.sd=sd;const wx=wkx(p,x.key);if(wx)o.wk=wx;else if(wk&&!o.wk)o.wk='Вікенд';if(x.lider)o.lid=true})})});return M})}
/* Вдома: вихідний, відоволований (сторона працює, а людину не викликали) або вільний */
function hHome(D){return hC('h'+D,()=>{const R=hDay(D),on=new Set(R.map(r=>r.k)),out=[];
P.forEach(p=>{if(!HPL.some(x=>x[0]===p.id)||p.id==='dur')return;const sides=new Set(R.filter(r=>r.pl===p.id).map(r=>r.sd)),any=R.some(r=>r.pl===p.id);
groups(wOf(p)).forEach(g=>{const sd=sideOfH(g.h||''),wk=g.h&&wkHd(g.h);g.p.forEach(x=>{if(on.has(x.key)||out.some(o=>o.k===x.key))return;
const ad=(p.ad||{})[x.key]||'',ls=(p.ls||{})[x.key]||'';if((ad&&D<ad)||(ls&&D>ls))return;
const off=poffs(p,x,D.slice(0,7)).includes(D);
const isW=!!(wk||wkx(p,x.key)),we=[0,6].includes(hDow(D));
const why=off?'off':isW&&!we?'wk':we&&!isW?'we':we?'wf':any&&(!sd||sides.has(sd))?'dv':'free';
out.push({k:x.key,name:x.name,pl:p.id,sd,why})})})});return out})}
const hWHY={off:'🏖 Вихідний',dv:'🏠 Відоволований — не викликали',wk:'🔵 Вікендовий — у будні вдома',we:'📅 Вихідні — працює в будні',wf:'🔵 Вікендовий — не в списку на цей вікенд',free:'💤 Сторона сьогодні не працює'};
/* Мало годин: менше половини звичайної кількості годин свого місця за місяць (без вікендових, DUR і тих, хто прийшов цього місяця) */
function hLow(){const m=hD.slice(0,7),m0=m+'-01';return hC('lo'+m+hD,()=>{const T=hMonth(m),L=[];
hPeople().forEach(o=>{if(o.wk)return;const pl=o.pl.filter(id=>id!=='dur');if(!pl.length)return;
if(pl.some(id=>{const p=P.find(x=>x.id===id)||{},ad=(p.ad||{})[o.key]||((p.bhp||{})[o.key]||{}).nw||'',ls=(p.ls||{})[o.key]||'';return ad>m0||(ls&&ls<hD)}))return;
const t=T[o.key]||{h:0,s:0};L.push({...o,p0:pl[0],h:t.h,s:t.s})});
const med={};[...new Set(L.map(o=>o.p0))].forEach(id=>{const H=L.filter(o=>o.p0===id&&o.h>0).map(o=>o.h).sort((a,b)=>a-b);med[id]=H.length?H[H.length>>1]:0});
return L.filter(o=>med[o.p0]>0&&o.h<med[o.p0]/2).map(o=>({...o,med:med[o.p0]})).sort((a,b)=>a.h/a.med-b.h/b.med)})}
/* Опубліковані списки за день: ключ «дата|тип» */
function hPosts(id,D){return(CX.posts||[]).filter(x=>x.grp===id&&x.key.startsWith(D+'|')).sort((a,b)=>a.updated_at<b.updated_at?1:-1)}
const hPostFor=(id,D)=>(CX.posts||[]).filter(x=>x.grp===id&&x.key.startsWith(D+'|')).sort((a,b)=>a.updated_at<b.updated_at?1:-1)[0];
const hKT=k=>{const t=k.split('|')[1]||'';return t==='tr'?'Перехід':hTN[t]||t};
/* Документи: з BHP (каска, EJE, навчання) + свої від координатора */
const hPD=v=>{const m=String(v||'').match(/(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})/);return m?m[3]+'-'+pad(+m[2])+'-'+pad(+m[1]):(/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v:'')};
function hDocs(key){const L=[];P.forEach(p=>{const b=(p.bhp||{})[key],e=(p.eje||{})[key];if(b&&b.k&&!L.some(x=>x.t==='⛑ Kask'))L.push({t:'⛑ Kask',d:hPD(b.k),src:pname(p.id)});
if(e===0&&!L.some(x=>x.eje))L.push({t:'⚡ EJE (szkolenie)',st:'немає',eje:1,src:pname(p.id)});else if(e===1&&!L.some(x=>x.eje))L.push({t:'⚡ EJE (szkolenie)',st:'є',eje:1,src:pname(p.id)})});
return L.filter((x,i)=>!x.eje||L.findIndex(y=>y.eje)===i)}
function hDocSt(x){if(x.st==='немає')return{c:'yl',t:'немає навчання'};
if(x.d){const n=hDays(x.d);if(n<0)return{c:'rd',t:'прострочено '+fd(x.d)+'.'+x.d.slice(0,4)};if(n<=14)return{c:'yl',t:'до '+fd(x.d)+' · ще '+n+' дн.'};return{c:'ok',t:'до '+fd(x.d)+'.'+x.d.slice(0,4)}}
return x.st==='є'?{c:'ok',t:'є'}:{c:'mu',t:'—'}}
function hDocProb(){const M=hPeople(),out=[];M.forEach(o=>{const bad=hDocs(o.key).filter(x=>{const s=hDocSt(x);return s.c==='rd'||s.c==='yl'});if(bad.length)out.push({...o,bad,red:bad.some(x=>hDocSt(x).c==='rd')})});return out.sort((a,b)=>(b.red-a.red)||a.name.localeCompare(b.name))}
/* Місяць: години всіх людей */
function hMonth(m){return hC('m'+m,()=>{const T={};P.forEach(p=>{if(!HPL.some(x=>x[0]===p.id))return;const S=pstats(p,m);Object.entries(S).forEach(([k,o])=>{const t=T[k]||(T[k]={h:0,s:0});t.h+=o.h;t.s+=o.days.size})});return T})}
/* ── головний екран ── */
function rh(){const el=$('#hm');if(!el||!P.length)return;const R=hDay(hD),on=R.filter(r=>hOn(r)),ab=R.filter(r=>r.st==='ab'),home=hHome(hD),pubOk=HCH.filter(id=>hPostFor(id,hD)).length,dp=hDocProb();
const sat=hSat(hD),sun=dAdd(sat,1),RS=hDay(sat),RU=hDay(sun),cf=hCF(RS,RU);
const e12=R.filter(hE12),M=hPeople(),nw=[...M.values()].filter(o=>o.pl.some(id=>{const p=P.find(x=>x.id===id);return isNewx(p,o.key)})),lv=hLeave();
const K=(go,v,l,c)=>'<button data-hg="'+go+'"><b class="'+c+'">'+v+'</b><small>'+l+'</small></button>';
hPostLoad(hD);el.innerHTML='<div class="hday"><button data-hd="-1" aria-label="Попередній день">‹</button><div class="hdc"><b>'+(hD===td()?'Сьогодні · ':'')+esc(hFD(hD))+' ▾</b><small>'+(hD===td()?hRot(R):'<span data-hd="0" class="hto">↩ на сьогодні</span>')+'</small><input type="date" id="hdp" value="'+hD+'" aria-label="Вибрати дату"></div><button data-hd="1" aria-label="Наступний день">›</button></div>'
+'<div class="hkp">'+(hD===td()?K('lv||work',hLvSet(hD).filter(r=>r.lv==='work').length,'на роботі',''):K('tot',on.length,'на роботі',''))+K('lv||wait',hLvSet(hD).filter(r=>r.lv==='wait').length,hD===td()?'чекаємо':'без ✓','')+K('pubs',pubOk+'/'+HCH.length,'списки',pubOk===HCH.length?'ok':'yl')+K('ab',ab.length,'не вийшли',ab.length?'rd':'')+K('docs',dp.length,'докум.',dp.length?'yl':'')+'</div>'
+hLiveTb()+'<div class="hh">🔵 Вікенд '+fd(sat)+'–'+fd(sun)+(cf.length?' <span class="rd">⚠ '+cf.length+'</span>':'')+'</div><div class="hwk">'+[[sat,'m','Сб ☀️'],[sat,'n','Сб 🌙'],[sun,'m','Нд ☀️'],[sun,'n','Нд 🌙']].map(([d,c,l])=>{const L=(d===sat?RS:RU).filter(r=>c==='m'?r.col!=='n':r.col==='n');const bp=HPL.map(([id])=>{const n=new Set(L.filter(r=>r.pl===id).map(r=>r.k)).size;return n?hShort(id)+' '+n:''}).filter(Boolean);return '<button data-hg="wk|'+d+'|'+c+'"><b>'+l+'</b><small>'+(L.length?L.length+' люд.':'немає списку')+'</small>'+(bp.length?'<small class="hwp">'+bp.join(' · ')+'</small>':'')+'</button>'}).join('')+'</div>'
+'<div class="hh">⚠️ Увага</div><div class="hch">'+[['docs','📄 Документи',dp.length],['ab','★ Не вийшли',ab.length],['often','🔁 Часто не виходять',hOften().length],['home','🏠 Вдома',home.length],['e12','⏳ На 12 год',e12.length],['nx','🚶 Не залишились на 12',R.filter(hNX).length],['low','⏬ Мало годин',hLow().length],['new','🆕 Нові',nw.length],['leave','🚪 Остання зміна',lv.length],['cf','⚠ Сб ніч → Нд ранок',cf.length]].map(([g,l,n])=>'<button data-hg="'+g+'"'+(n?'':' class="z"')+'>'+l+' <b>'+n+'</b></button>').join('')+'</div>'
+'<div class="hh">🔍 Пошук</div><input type="search" id="hq" placeholder="Прізвище або ім’я — по всіх змінах і магазинах" autocomplete="off"><div id="hres"></div>'}
function hLvSet(D){if(D===td())return hLive();return hDay(D).map(r=>({...r,lv:r.st==='in'?'work':r.st==='ab'?'ab':r.st==='nx'?'done':'wait'}))}
const hLvN={work:'Працюють',wait:'Ще вийдуть',done:'Пішли додому',ab:'Не вийшли',nm:'Зміна минула, але не відмічені'},hLvP={work:'Вийшли',wait:'Не відмічені',done:'Пішли',ab:'Не вийшли'};
function hLiveTb(){const T=hD===td(),L=hLvSet(hD),C=T?['work','wait','done','ab']:['work','wait','ab'],N=T?hLvN:hLvP,cl={work:'ok',wait:'',done:'mu',ab:'rd'};
const cell=(id,k,n)=>n?'<span class="hc '+cl[k]+'" data-hg="lv|'+id+'|'+k+'">'+n+'</span>':'<span class="mu">—</span>';
return '<div class="hh">'+(T?'👥 Зараз по місцях':'👥 По місцях за день')+' <span>'+(T?'оновлюється з впущанням':'')+'</span></div><div class="htb hlv'+(T?' c4':'')+'"><div class="htr hth"><span></span>'+C.map(k=>'<span>'+N[k]+'</span>').join('')+'</div>'
+HPL.map(([id,n])=>{const A=L.filter(r=>r.pl===id);return '<div class="htr"><span class="hc" data-hg="place|'+id+'">'+esc(n)+' ›</span>'+C.map(k=>cell(id,k,A.filter(r=>r.lv===k).length)).join('')+'</div>'}).join('')
+'<div class="htr hsum"><span>Разом</span>'+C.map(k=>cell('',k,L.filter(r=>r.lv===k).length)).join('')+'</div></div>'}
/* ★ за місяць (по днях, одна людина — раз на день) */
function hOften(){const m=hD.slice(0,7);return hC('of'+m+hD,()=>{const A={};P.forEach(p=>{if(!HPL.some(x=>x[0]===p.id))return;const S=pstats(p,m);Object.entries(S).forEach(([k,o])=>{o.ab.forEach(x=>{if(x.d>hD)return;const a=A[k]||(A[k]={k,d:new Set(),pl:new Set()});a.d.add(x.d);a.pl.add(p.id)})})});
return Object.values(A).filter(a=>a.d.size>=2).map(a=>({...a,n:a.d.size,d:[...a.d].sort()})).sort((a,b)=>b.n-a.n)})}
/* Списки за давніші дні підвантажуємо з сервера (на старті є лише останні 3 дні) */
const hPL={};
function hPostLoad(D){if(hPL[D]||D>=dAdd(td(),-2))return;hPL[D]=1;api({kind:'co_posts',d:D}).then(j=>{const have=new Set(CX.posts.map(x=>x.grp+'|'+x.key));(j.posts||[]).forEach(x=>{if(!have.has(x.grp+'|'+x.key))CX.posts.push(x)});if(hD===D)rh()}).catch(()=>{hPL[D]=0})}
document.addEventListener('change',e=>{if(e.target.id==='hdp'&&e.target.value){hD=e.target.value;rh()}});
document.addEventListener('click',e=>{const i=e.target.closest('.hdc');if(!i||e.target.closest('[data-hd]'))return;const p=$('#hdp');try{p.showPicker()}catch(err){p.focus();p.click()}});
function hRot(R){const t=[...new Set(R.filter(r=>r.pl.startsWith('pr-')&&r.sd).map(r=>hSD[r.sd]+' '+(hTN[r.t]||'').toLowerCase()))];return esc(t.slice(0,4).join(' · ')||'за впущанням лідерів')}
function hCF(RS,RU){const n=new Set(RS.filter(r=>r.col==='n').map(r=>r.k));return [...new Map(RU.filter(r=>r.col==='m'&&n.has(r.k)).map(r=>[r.k,r])).values()]}
function hLeave(){const out=[];P.forEach(p=>Object.entries(p.ls||{}).forEach(([k,d])=>{const n=hDays(d);if(n>=0&&n<=7&&!out.some(o=>o.k===k))out.push({k,d,pl:p.id})}));return out.sort((a,b)=>a.d<b.d?-1:1)}
/* ── нижній аркуш зі стеком екранів ── */
const hR=(go,main,sub,right,cls)=>'<button class="hrw'+(cls?' '+cls:'')+'"'+(go?' data-hg="'+esc(go)+'"':'')+'><span class="t">'+main+(sub?'<small>'+sub+'</small>':'')+'</span>'+(right!=null&&right!==''?'<span class="n">'+right+'</span>':'')+(go?'<span class="mu">›</span>':'')+'</button>';
const hOn=r=>r.st==='in';
const hStL=r=>(r.buf||(r.pt||[]).some(x=>x.buf)?'<span class="yl">🟥 буфер з '+hShort(r.buf||r.pt.find(x=>x.buf).buf)+'</span> · ':'')+(r.auto?'<span class="ok">⚙️ авто · 10 год</span>':r.st==='ab'?'<span class="rd">★ не вийшов</span>':r.st==='nx'?'<span class="yl">🚶 не залишився на 12</span>':r.st==='in'?'<span class="ok">✓ впущено</span>'+(r.nx?' · <span class="yl">🚶 не залишився на 12</span>':'')+(r.lt?' · <span class="yl">🏠 пішов о '+esc(r.lt)+(r.lw?' ('+esc(r.lw)+')':'')+'</span>':r.gone?' · <span class="mu">🏠 пішов о '+r.gone+'</span>':''):r.t==='a'?'<span class="mu">авто</span>':'<span class="mu">у списку</span>');
const hBd=k=>{const o=hPeople().get(k)||{};return(o.sd?' <i class="hb2 '+o.sd+'">'+(o.sd==='z'?'Z':'W')+'</i>':'')+(o.wk?' <i class="hb2 wk">'+o.wk+'</i>':'')+(o.lid?' <i class="hb2 l">Lider</i>':'')};
const hTm=r=>r.s?r.s+'–'+r.e:'';
const hPR=(r,sub)=>hR('person|'+r.k,esc(r.name)+hBd(r.k),sub!=null?sub:(hTN[r.t]||'')+' '+hTm(r)+' · '+hStL(r));
const hKV=L=>'<div class="hkv">'+L.map(([v,l,c,g])=>(g?'<button data-hg="'+g+'">':'<div>')+'<b class="'+(c||'')+'">'+v+'</b><small>'+l+(g?' ›':'')+'</small>'+(g?'</button>':'</div>')).join('')+'</div>';
const hSec=t=>'<div class="hh2">'+t+'</div>';
function hNm(k){const o=hPeople().get(k);return o?o.name:k}
const HV={
often(){const L=hOften();return['Часто не виходять · '+mlabel(hD.slice(0,7)),L.map(a=>hR('person|'+a.k,esc(hNm(a.k))+hBd(a.k),[...a.pl].map(hShort).join(', ')+' · '+a.d.map(fd).join(', '),'<span class="rd">★ '+a.n+'</span>')).join('')||'<div class="empty">Ніхто не пропускав 2+ рази 👍</div>'+'<p class="hint">Люди, які цього місяця не вийшли 2 і більше разів (до вибраної дати).</p>']},
lv(id,k){const T=hD===td(),N=T?hLvN:hLvP,L=hLvSet(hD).filter(r=>(!id||r.pl===id)&&(!k||r.lv===k)),K=k?[k]:['work','wait','done','nm','ab'];
const sub=r=>(id?'':esc(hShort(r.pl))+' · ')+(hSD[r.sd]||'')+' '+(r.auto?'DUR · авто':(hTN[r.t]||'')+' '+hTm(r))+(r.lv==='wait'&&T?' · ще не відмічений':'')+(r.lv==='work'&&T&&r.e?' · до '+r.e:'')+' · '+hStL(r);
return[(id?pname(id):'Усі місця')+' · '+(T?'зараз':fd(hD))+(k?' · '+N[k]:''),K.map(c=>{const A=L.filter(r=>r.lv===c);return A.length?hSec(N[c]+' · '+A.length)+A.map(r=>hPR(r,sub(r))).join(''):''}).join('')||'<div class="empty">Нікого</div>'
+(k==='wait'?'<p class="hint">У впущанні є, але лідер ще не відмітив «впущено».</p>':'')+(!id||id==='dur'?'<p class="hint">DUR — години зараховуються автоматично в будні, крім вихідних/відпусток.</p>':'')]},
tot(){const R=hDay(hD).filter(r=>hOn(r));return['На роботі · '+R.length,hSec('По місцях')+HPL.map(([id])=>{const L=R.filter(r=>r.pl===id);return L.length?hR('place|'+id,esc(pname(id)),['m','d','n'].filter(c=>L.some(r=>r.col===c)).map(c=>hCL[c]+' '+L.filter(r=>r.col===c).length).join(' · '),L.length):''}).join('')+hSec('По змінах — усі місця')+['m','d','n'].map(c=>{const n=R.filter(r=>r.col===c).length;return n?hR('allc|'+c,hCL[c],'',n):''}).join('')]},
allc(c){const R=hDay(hD).filter(r=>r.col===c);return[hCL[c]+' · усі місця',HPL.map(([id])=>{const L=R.filter(r=>r.pl===id);return L.length?hR('col|'+id+'|'+c,esc(pname(id)),[...new Set(L.map(r=>(hSD[r.sd]||'')+' '+hTm(r)))].join(' · '),L.filter(r=>hOn(r)).length):''}).join('')]},
place(id){const R=hDay(hD).filter(r=>r.pl===id),home=hHome(hD).filter(o=>o.pl===id),ps=hPosts(id,hD);
return[pname(id)+' · '+fd(hD),hKV([[R.filter(r=>hOn(r)).length,'на роботі','','pl|'+id+'||on'],[R.filter(r=>r.st==='pl').length,'чекаємо','yl','pl|'+id+'||wait'],[R.filter(r=>r.st==='ab').length,'не вийшли','rd','pl|'+id+'||ab'],[home.length,'вдома','','homep|'+id]].concat(R.some(hNX)?[[R.filter(hNX).length,'не залишились на 12','yl','pl|'+id+'||nx']]:[]))
+['m','d','n'].map(c=>{const L=R.filter(r=>r.col===c);return L.length?hR('col|'+id+'|'+c,hCL[c],[...new Set(L.map(r=>(hTN[r.t]||'')+' '+(hSD[r.sd]||'')+' '+hTm(r)))].join(' · '),L.filter(r=>hOn(r)).length):''}).join('')
+hR('lv|'+id+'|',hD===td()?'👥 Зараз':'👥 За день',hD===td()?'працюють · ще вийдуть · пішли':'вийшли · не відмічені · не вийшли')+(home.length?hR('homep|'+id,'🏠 Вдома','вихідні, відоволовані, вільні',home.length):'')+(id==='dur'?'':hR('pub|'+id,'📤 Опубліковані списки',ps.length?ps.length+' за день · останній о '+hTime(ps[0].updated_at):'ще нічого')) ]},
col(id,c){const L=hDay(hD).filter(r=>r.pl===id&&r.col===c),grp={};L.forEach(r=>{const g=r.t+'|'+r.sd;(grp[g]=grp[g]||[]).push(r)});
return[hShort(id)+' · '+hCL[c],hKV([[L.filter(r=>hOn(r)).length+' / '+L.length,'вийшли / у списку','','pl|'+id+'|'+c+'|on'],[L.filter(r=>r.st==='pl').length,'чекаємо','yl','pl|'+id+'|'+c+'|wait'],[L.filter(r=>r.st==='ab').length,'не вийшли','rd','pl|'+id+'|'+c+'|ab'],[L.filter(r=>hE12(r)).length,'на 12 год','yl','pl|'+id+'|'+c+'|e12']])
+Object.entries(grp).map(([g,A])=>hSec((hSD[A[0].sd]||'')+' '+(hTN[A[0].t]||'')+' '+hTm(A[0])+' · '+A.length)+A.map(r=>hPR(r,'до '+(r.e||'—')+' · '+hStL(r)+' · '+f((hMonth(hD.slice(0,7))[r.k]||{h:0}).h)+' год/міс')).join('')).join('')]},
pub(id){const ps=hPosts(id,hD);return[pname(id)+' · списки',ps.length?ps.map(x=>hSec('📤 '+hKT(x.key)+' · на '+fd(x.key.slice(0,10))+' · надіслано '+hTime(x.updated_at)+(x.tg_msg?' · Telegram':''))+'<div class="hmsg">'+esc(x.text)+'</div>').join(''):'<div class="hmsg">⏳ За цей день лідер ще нічого не опублікував.</div>']},
pubs(){return['Опубліковані списки · '+fd(hD),HCH.map(id=>{const ps=hPostFor(id,hD);return hR('pub|'+id,(ps?'✅ ':'⏳ ')+esc(pname(id)),ps?hKT(ps.key)+' · '+hTime(ps.updated_at):'ще не надіслано')}).join('')]},
ab(){const L=hDay(hD).filter(r=>r.st==='ab');return['Не вийшли · '+L.length,L.map(r=>hPR(r,esc(pname(r.pl))+' · '+(hTN[r.t]||'')+' '+hTm(r))).join('')||'<div class="empty">Усі вийшли 👍</div>']},
home(){const H=hHome(hD);return['Вдома · '+H.length,Object.keys(hWHY).map(w=>{const n=H.filter(o=>o.why===w).length;return n?hR('homec|'+w,hWHY[w],'',n):''}).join('')+'<p class="hint">Відоволований — його сторона сьогодні працює, але людину не викликали.</p>']},
homec(w){const H=hHome(hD).filter(o=>o.why===w);return[hWHY[w],HPL.map(([id])=>{const L=H.filter(o=>o.pl===id);return L.length?hSec(esc(pname(id))+' · '+L.length)+L.map(o=>hR('person|'+o.k,esc(o.name)+hBd(o.k),(hSD[o.sd]||'')+' '+f((hMonth(hD.slice(0,7))[o.k]||{h:0}).h)+' год/міс')).join(''):''}).join('')]},
homep(id){const H=hHome(hD).filter(o=>o.pl===id);return[pname(id)+' · вдома',H.map(o=>hR('person|'+o.k,esc(o.name)+hBd(o.k),hWHY[o.why])).join('')]},
nx(){const L=hDay(hD).filter(hNX);return['Не залишились на 12 · '+L.length,L.map(r=>hPR(r,esc(hShort(r.pl))+' · '+(hSD[r.sd]||'')+' '+hTN[r.t]+' '+hTm(r))).join('')||'<div class="empty">Усі залишились 👍</div>'+'<p class="hint">Лідер продукції відмічає 🚶 у впущанні зміни «До 12 год», якщо людина пішла після своєї зміни.</p>']},
e12(){const L=hDay(hD).filter(r=>hE12(r));return['На 12 год · '+L.length,L.map(r=>hPR(r,esc(hShort(r.pl))+' · '+hTN[r.t]+' '+hTm(r)+' · '+hStL(r))).join('')||'<div class="empty">Нікого</div>']},
low(){const L=hLow();return['Мало годин · '+mlabel(hD.slice(0,7))+' · '+L.length,(L.map(o=>hR('person|'+o.key,esc(o.name)+hBd(o.key),o.pl.map(hShort).join(', ')+' · '+o.s+' змін · звично ~'+f(o.med)+' год',f(o.h)+' год')).join('')||'<div class="empty">У всіх нормально годин 👍</div>')+'<p class="hint">Людина має менше половини звичайних годин свого місця за місяць (медіана). Не рахуються вікендові, DUR і ті, хто прийшов цього місяця.</p>']},
new(){const M=hPeople(),L=[...M.values()].filter(o=>o.pl.some(id=>isNewx(P.find(x=>x.id===id),o.key)));return['Нові працівники',L.map(o=>hR('person|'+o.key,esc(o.name)+hBd(o.key),o.pl.map(hShort).join(', '))).join('')||'<div class="empty">Нових немає</div>']},
leave(){const L=hLeave();return['Остання зміна скоро',L.map(o=>hR('person|'+o.k,esc(hNm(o.k))+hBd(o.k),hShort(o.pl)+' · остання зміна '+fd(o.d))).join('')||'<div class="empty">Нікого</div>']},
cf(){const sat=hSat(hD),L=hCF(hDay(sat),hDay(dAdd(sat,1)));return['Сб ніч → Нд ранок',L.map(r=>hR('person|'+r.k,esc(r.name)+hBd(r.k),'<span class="rd">Субота вночі, потім неділя зранку — так не можна</span>')).join('')||'<div class="empty">Конфліктів немає 👍</div>']},
wk(d,c){const L=hDay(d).filter(r=>c==='m'?r.col!=='n':r.col==='n'),cf=new Set(hCF(hDay(hSat(d)),hDay(dAdd(hSat(d),1))).map(r=>r.k));
return[(hDow(d)===6?'Субота':'Неділя')+' '+fd(d)+' · '+(c==='m'?'☀️ ранок':'🌙 ніч'),L.length?HPL.map(([id])=>{const A=L.filter(r=>r.pl===id);return A.length?hSec(esc(pname(id))+' · '+A.length)+A.map(r=>hPR(r,(cf.has(r.k)?'<span class="rd">⚠ Сб ніч і Нд ранок</span> · ':'')+hTm(r)+' · '+hStL(r))).join(''):''}).join(''):'<div class="empty">Ще немає списків на цей вікенд</div>']},
docs(){const L=hDocProb();return['Документи · '+L.length,(L.map(o=>hR('pdoc|'+o.key,(o.red?'🔴 ':'🟡 ')+esc(o.name)+hBd(o.key),o.bad.map(x=>{const s=hDocSt(x);return '<span class="'+s.c+'">'+esc(x.t)+': '+s.t+'</span>'}).join(' · '))).join('')||'<div class="empty">Усе гаразд 👍</div>')+'<p class="hint">🔴 Прострочена каска — критично. 🟡 Каска спливає за 14 днів або немає навчання EJE. Дані з таблиці BHP лідера.</p>']},
pdoc(k){const L=hDocs(k);return['Документи · '+hNm(k),(L.length?L.map(x=>{const s=hDocSt(x);return '<div class="hrw"><span class="t">'+esc(x.t)+'<small><span class="'+s.c+'">'+s.t+'</span>'+(x.src?' · '+esc(x.src):'')+'</small></span></div>'}).join(''):'<div class="empty">У таблиці BHP немає даних про каску чи EJE</div>')+'<p class="hint">Дані з таблиці BHP лідера. Змінити — у вкладці «Люди» → людина → BHP.</p>']},
pl(id,c,k){const N={on:'На роботі',in:'Впущено',wait:'Чекаємо (не відмічені)',ab:'Не вийшли',e12:'На 12 год',nx:'Не залишились на 12'},F={on:r=>hOn(r),in:r=>r.st==='in',wait:r=>r.st==='pl',ab:r=>r.st==='ab',e12:r=>hE12(r),nx:hNX};
const L=hDay(hD).filter(r=>r.pl===id&&(!c||r.col===c)&&F[k](r)),T=hMonth(hD.slice(0,7));
return[N[k]+' · '+hShort(id)+(c?' · '+hCL[c]:'')+' · '+L.length,L.length?['m','d','n'].map(cc=>{const A=L.filter(r=>r.col===cc);return A.length?hSec(hCL[cc]+' · '+A.length)+A.map(r=>hPR(r,(hSD[r.sd]||'')+' '+(hTN[r.t]||'')+' '+hTm(r)+' · '+hStL(r)+' · '+f((T[r.k]||{h:0}).h)+' год/міс')).join(''):''}).join(''):'<div class="empty">Нікого</div>']},
person(k){const o=hPeople().get(k)||{key:k,name:k,pl:[]},R=hDay(hD).filter(r=>r.k===k),H=hHome(hD).find(x=>x.k===k),T=hMonth(hD.slice(0,7))[k]||{h:0,s:0},D=hDocs(k),bad=D.filter(x=>['rd','yl'].includes(hDocSt(x).c));
const mon=dAdd(hD,-((hDow(hD)+6)%7)),wk=[0,1,2,3,4,5,6].map(i=>dAdd(mon,i));
const offs=new Set();P.forEach(p=>{if(!o.pl.includes(p.id))return;groups(wOf(p)).forEach(g=>g.p.forEach(x=>{if(x.key===k)poffs(p,x,hD.slice(0,7)).forEach(d=>offs.add(d))}))});
const r0=R[0],ls=P.map(p=>(p.ls||{})[k]).find(Boolean),ad=P.map(p=>(p.ad||{})[k]).find(Boolean);
return[o.name,'<div class="hpl">'+plTags(o.pl)+hBd(k)+'</div>'+hKV([[r0?(r0.st==='ab'?'★':r0.e||'авто'):'вдома',r0?(r0.st==='ab'?'не вийшов':'працює до'):(H?hWHY[H.why].replace(/^\S+ /,''):'—'),r0&&r0.st==='ab'?'rd':''],[f(T.h)+' год',mlabel(hD.slice(0,7)).toLowerCase()+' · '+T.s+' змін'],[bad.length?bad.length+' ⚠':D.length?'✓ '+D.length:'—','документи',bad.length?'yl':''],[offs.size,'вихідних у місяці']])
+hSec(hD===td()?'Сьогодні':fd(hD))+(R.length?R.map(r=>hR('col|'+r.pl+'|'+r.col,(hTN[r.t]||'')+' '+(hSD[r.sd]||'')+' '+hTm(r),esc(pname(r.pl))+' · '+hStL(r))).join(''):hR('',H?hWHY[H.why]:'Не в списку','') )
+hSec('Цей тиждень')+wk.map(d=>{const A=hDay(d).filter(r=>r.k===k);return '<div class="hrw'+(d===hD?' cur':'')+'"><span class="t">'+esc(new Date(d+'T00:00').toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'2-digit'}))+'</span><small class="r">'+(A.length?A.map(r=>(hTN[r.t]||'')+' '+hTm(r)+(r.st==='ab'?' ★':'')).join(' + '):offs.has(d)?'<span class="rd">вихідний</span>':'—')+'</small></div>'}).join('')
+hSec('Документи')+hR('pdoc|'+k,D.length?D.map(x=>esc(x.t)).join(', '):'Ще немає',bad.length?'<span class="yl">'+bad.length+' потребують уваги</span>':'',null)
+((ad||ls)?hSec('Дати')+(ad?'<div class="hrw"><span class="t">📅 Додано<small>'+fd(ad)+'.'+ad.slice(0,4)+'</small></span></div>':'')+(ls?'<div class="hrw"><span class="t">🚶 Остання зміна<small>'+fd(ls)+'.'+ls.slice(0,4)+'</small></span></div>':''):'')
+'<button class="btn sec full" data-hoff="'+esc(k)+'" style="margin-top:12px">📅 Вихідний · 🚶 остання зміна</button>']}
};
function hShow(){const ov=$('#hsh');const v=hST[hST.length-1];if(!v){ov.hidden=true;return}
const fn=HV[v[0]];if(!fn){hST.pop();return hShow()}const[t,h]=fn(...v.slice(1));
ov.innerHTML='<div class="sh big"><div class="hshh"><button class="btn sec" data-hb aria-label="Назад"'+(hST.length>1?'':' style="visibility:hidden"')+'>←</button><b>'+esc(t)+'</b><button class="btn sec" data-hx aria-label="Закрити">×</button></div>'+h+'</div>';ov.hidden=false;ov.firstChild.scrollTop=0}
function hGo(...v){hST.push(v);hShow()}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-hg],[data-hd],[data-hb],[data-hx],[data-hoff]');if(!b||!b.closest('#h,#hsh'))return;
if(b.dataset.hd){hD=+b.dataset.hd?dAdd(hD,+b.dataset.hd):td();rh();return}
if(b.hasAttribute('data-hx')){hST=[];hShow();return}
if(b.hasAttribute('data-hb')){hST.pop();hShow();return}
if(b.dataset.hoff){const k=b.dataset.hoff;hST=[];hShow();sel=people().find(x=>x.key===k)||null;rg={a:null,b:null};cmo=td().slice(0,7);document.querySelector('.tabs [data-t="v"]').click();rv();return}
if(b.dataset.hg){const a=b.dataset.hg.split('|');if(b.closest('#h'))hST=[];hGo(...a)}});
document.addEventListener('input',e=>{const t=e.target;
if(t.id==='hq'){const q=t.value.trim().toLowerCase(),M=hPeople(),R=hDay(hD),T=hMonth(hD.slice(0,7));$('#hres').innerHTML=q?[...M.values()].filter(o=>o.key.includes(q)).slice(0,10).map(o=>{const r=R.find(x=>x.k===o.key);return hR('person|'+o.key,esc(o.name)+hBd(o.key),o.pl.map(hShort).join(', ')+' · '+(r?(hTN[r.t]||'')+' до '+(r.e||'—'):'вдома')+' · '+f((T[o.key]||{h:0}).h)+' год/міс')}).join('')||'<div class="empty">Нікого не знайдено</div>':''}});
$('#hsh').addEventListener('click',e=>{if(e.target.id==='hsh'){hST=[];hShow()}});
