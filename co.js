/* Панель координатора: вихідні людей, свята для всіх і склад людей магазинів 1, 2 та змін продукції A, B, C.
   Дані бере й записує через сервер (co_load / co_off / co_hol / co_w); лідерам бот надсилає повідомлення. */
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
let P=[],DEFS={},cur='m1',sel=null,mo=td().slice(0,7);
const wOf=p=>p.w!==null?p.w:(DEFS[p.id]||'');
async function api(b){const j=await LW.api(b);if(j.error)throw new Error(j.error);return j}
async function load(){
if(!Object.keys(DEFS).length){try{const t=await (await fetch('prod.js?v=3')).text(),m=t.match(/const DEFS=(\{.*?\});\n/);if(m)DEFS=JSON.parse(m[1])}catch(e){}}
const j=await api({kind:'co_load'});P=j.places;render()}
/* Усі люди з усіх місць */
function people(){const M=new Map();P.forEach(p=>groups(wOf(p)).forEach(g=>g.p.forEach(x=>{let o=M.get(x.key);if(!o){o={key:x.key,name:x.name,pl:[]};M.set(x.key,o)}if(!o.pl.includes(p.id))o.pl.push(p.id)})));return[...M.values()].sort((a,b)=>a.name.localeCompare(b.name))}
const pname=id=>(P.find(p=>p.id===id)||{}).name||id;
const plTags=L=>L.map(id=>'<span class="pl2">'+esc(pname(id).replace('Продукція · ','Прод. '))+'</span>').join('');
function ranges(L){L=[...new Set(L)].sort();const R=[];L.forEach(d=>{const r=R[R.length-1];if(r&&dAdd(r[1],1)===d)r[1]=d;else R.push([d,d])});return R}
function busy(b,on,t){b.disabled=on;if(on){b.dataset.t=b.textContent;b.textContent=t||'Зберігаю…'}else if(b.dataset.t)b.textContent=b.dataset.t}
const sentT=j=>j.sent?' · повідомлено лідерам: '+j.sent:'';

/* ───── Вихідні ───── */
function rv(){
$('#vsel').innerHTML=sel?'<div class="sel"><div><b>'+esc(sel.name)+'</b><br>'+plTags(sel.pl)+'</div><button class="x" data-vx style="border:0;background:none;color:var(--mu);font-size:20px;cursor:pointer">×</button></div>':'';
$('#vq').hidden=!!sel;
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
const p=e.target.closest('[data-vp]');if(p){sel=people().find(x=>x.key===p.dataset.vp);$('#vq').value='';rv();return}
if(e.target.closest('[data-vx]')){sel=null;rv();$('#vq').focus();return}
const d=e.target.closest('[data-vd]');if(d){const[k,a,b,pl]=d.dataset.vd.split('|'),nm=(people().find(x=>x.key===k)||{}).name||k;
if(!d.dataset.s){d.dataset.s=1;d.textContent='✓?';d.title='Тапни ще раз, щоб скасувати';setTimeout(()=>{delete d.dataset.s;d.textContent='×'},3000);return}
d.disabled=true;try{const j=await api({kind:'co_off',del:true,key:k,name:nm,from:a,to:b,places:pl.split(',')});LW.toast('Вихідний скасовано'+sentT(j),3500);await load()}catch(err){LW.toast(err.message,4000);d.disabled=false}}
});
$('#vf').onchange=()=>{if(!$('#vt').value||$('#vt').value<$('#vf').value)$('#vt').value=$('#vf').value};
$('#vadd').onclick=async()=>{const b=$('#vadd'),f=$('#vf').value,t=$('#vt').value||f;
if(!sel)return LW.toast('Спершу знайди й обери людину');if(!f)return LW.toast('Обери дату');if(t<f)return LW.toast('«По» раніше за «З»');
busy(b,true);try{const j=await api({kind:'co_off',key:sel.key,name:sel.name,from:f,to:t,places:sel.pl});LW.toast('✓ Вихідний збережено'+sentT(j),3500);sel=null;$('#vf').value='';$('#vt').value='';await load()}catch(err){LW.toast(err.message,4000)}busy(b,false)};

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
if(C[r.key]){const hx=H[r.key]!=null?H[r.key]:r.hh;o.h+=hx;o.days.add(D);o.sh.push({d:D,sl:r.sl,h:hx});if(wd===6)o.sa.add(D);if(wd===0)o.su.add(D)}
else if(A[r.key])o.ab.push({d:D,sl:r.sl})})});return M}
function poffs(p,x,m){const y=+m.slice(0,4),mm=+m.slice(5),O=new Set(((p.o||{})[x.key]||[]).filter(d=>d.slice(0,7)===m));
(x.x.match(/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g)||[]).forEach(t=>{const[d,mo,yy]=t.split('.').map(Number);const Y=yy?(yy<100?2000+yy:yy):0;if(mo===mm&&(!Y||Y===y))O.add(m+'-'+pad(d))});
return[...O].sort()}
const ejeT=v=>v===1?'є':v===0?'нема':'—';
function info(p,x,m,ST){const s=ST[x.key]||{h:0,days:new Set(),sa:new Set(),su:new Set(),sh:[],ab:[]},off=poffs(p,x,m);
return{s,off,vest:(p.vest||{})[x.key]||'',ky:(p.ky||{})[x.key]||'',eje:(p.eje||{})[x.key],ad:(p.ad||{})[x.key]||'',ls:(p.ls||{})[x.key]||''}}
function rl(){const p=P.find(x=>x.id===cur)||P[0];if(!p)return;cur=p.id;
$('#lp').innerHTML=P.map(x=>'<button data-lp="'+x.id+'"'+(x.id===cur?' class="on"':'')+'>'+esc(x.name)+'</button>').join('');
$('#lmon').innerHTML='<button data-lmo="-1">‹</button><b>'+mlabel(mo)+'</b><button data-lmo="1">›</button>';
const G=groups(wOf(p)),ST=pstats(p,mo);
$('#lgw').hidden=isPr(p);
$('#lg').innerHTML=G.filter(g=>g.h).map(g=>'<option value="'+g.i+'">'+esc(g.h)+'</option>').join('')+'<option value="-1">(в кінець списку)</option>';
$('#lhint').textContent=isPr(p)?'На продукції людина додається в групу «Нові»: зелену чи червону сторону і час обирає лідер.':'';
$('#ll').innerHTML=G.length?G.map(g=>'<div class="card">'+(g.h?'<h2>'+esc(g.h)+'<span class="hb">'+g.p.length+'</span></h2>':'')+(g.p.length?g.p.map(x=>{const I=info(p,x,mo,ST);
return '<div class="pp" data-li="'+x.line+'" style="cursor:pointer"><div><b>'+esc(x.name)+'</b>'+(x.lider?' <span class="pl2">Lider</span>':'')+'<small>'+f(I.s.h)+' год · '+I.s.days.size+' зм · вих. '+I.off.length+(I.s.ab.length?' · <span style="color:var(--rd)">★'+I.s.ab.length+'</span>':'')+(I.vest?' · 🦺 '+esc(I.vest):'')+(I.ky?' · 🔑 '+esc(I.ky):'')+(I.eje!==undefined?' · EJE '+ejeT(I.eje):'')+'</small></div><span class="chv">›</span></div>'}).join(''):'<div class="empty">Порожньо</div>')+'</div>').join(''):'<div class="card"><div class="empty">Список порожній. Додай першу людину.</div></div>';
}
function detail(p,i){const x=groups(wOf(p)).flatMap(g=>g.p.map(z=>({...z,g:g.h}))).find(z=>z.line===i);if(!x)return;
const ST=pstats(p,mo),I=info(p,x,mo,ST),s=I.s,box=$('#ntm');box.hidden=false;
const sec=(t,L,e)=>'<div class="card"><h2>'+t+'<span class="hb">'+L.length+'</span></h2>'+(L.length?L.join(''):'<div class="empty">'+e+'</div>')+'</div>';
box.innerHTML='<div class="sh big"><div class="mon"><b style="text-align:left">'+esc(x.name)+(x.lider?' <span class="pl2">Lider</span>':'')+'</b><button data-dx>×</button></div>'
+'<div style="color:var(--mu);font-size:14px;margin:-4px 0 10px">'+esc(p.name)+(x.g?' · '+esc(x.g):'')+'</div>'
+'<div class="mon"><button data-dmo="-1">‹</button><b>'+mlabel(mo)+'</b><button data-dmo="1">›</button></div>'
+'<div class="grid" style="grid-template-columns:repeat(4,1fr)"><div><b>'+f(s.h)+'</b>годин</div><div><b>'+s.days.size+'</b>змін</div><div><b>'+I.off.length+'</b>вихідних</div><div><b style="color:var(--rd)">'+s.ab.length+'</b>не вийшов</div></div>'
+'<div class="grid"><div><b>'+s.sa.size+'</b>субот</div><div><b>'+s.su.size+'</b>неділь</div><div><b>'+(I.eje===1?'є':I.eje===0?'нема':'—')+'</b>EJE</div></div>'
+'<div class="card">'+[['🦺 Камізелька',I.vest||'—'],['🔑 Ключ',I.ky||'—'],['📅 Додано',I.ad?fd(I.ad)+'.'+I.ad.slice(0,4):'—'],['⏹ Остання зміна',I.ls?fd(I.ls)+'.'+I.ls.slice(0,4):'—']].map(r=>'<div class="it"><div>'+r[0]+'</div><div class="r">'+esc(r[1])+'</div></div>').join('')+'</div>'
+sec('Робочі зміни',s.sh.slice().sort((a,b)=>a.d.localeCompare(b.d)).map(z=>'<div class="it"><div>'+DL(z.d)+'<small>'+esc(z.sl||'—')+'</small></div><div class="r">'+f(z.h)+' год</div></div>'),'Змін за цей місяць немає')
+sec('Не вийшов <span style="color:var(--rd)">★</span>',s.ab.map(z=>'<div class="it"><div>'+DL(z.d)+'<small>'+esc(z.sl||'')+'</small></div><span style="color:var(--rd)">★</span></div>'),'Прогулів немає')
+'<div class="card"><h2>Вихідні<span class="hb">'+I.off.length+'</span></h2>'+(I.off.length?'<div class="chips">'+I.off.map(d=>'<span class="chip rd">'+DL(d)+'</span>').join('')+'</div>':'<div class="empty">Вихідних за цей місяць немає</div>')+'</div>'
+'<button class="btn sec full" data-dm style="margin-bottom:8px">⇄ Перевести в інше місце</button><button class="btn sec full" data-dd style="color:var(--rd)">Видалити зі списку</button></div>';
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-dx]')){box.hidden=true;return}
const mb=e.target.closest('[data-dmo]');if(mb){mo=shiftM(mo,+mb.dataset.dmo);rl();detail(p,i);return}
if(e.target.closest('[data-dm]')){moveSheet(p,i);return}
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
$('#lp').onclick=e=>{const b=e.target.closest('[data-lp]');if(b){cur=b.dataset.lp;rl()}};
$('#lmon').onclick=e=>{const b=e.target.closest('[data-lmo]');if(b){mo=shiftM(mo,+b.dataset.lmo);rl()}};
$('#ladd').onclick=async()=>{const b=$('#ladd'),p=P.find(x=>x.id===cur),nm=$('#ln').value.trim().replace(/\s+/g,' ');if(!nm)return LW.toast('Впиши прізвище та ім’я');
const w=wOf(p),k=pw(nm).key;if(groups(w).some(g=>g.p.some(x=>x.key===k)))return LW.toast('Ця людина вже є в '+p.name);
const gi=+$('#lg').value,gh=isPr(p)?NEWH:(groups(w).find(g=>g.i===gi)||{}).h;
busy(b,true);try{const j=await saveW(p,addTo(p,w,gi,nm),'Додано: '+nm+(gh?' ('+gh+')':'')+(isPr(p)?' — обери сторону й час':''));LW.toast('✓ Додано'+sentT(j),3500);$('#ln').value='';await load()}catch(err){LW.toast(err.message,4500)}busy(b,false)};
$('#ll').onclick=e=>{const r=e.target.closest('[data-li]');if(r)detail(P.find(x=>x.id===cur),+r.dataset.li)};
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
function sheetXml(rows,widths){const R=rows.map((r,ri)=>'<row r="'+(ri+1)+'">'+r.map((v,ci)=>{const ref=colN(ci)+(ri+1),st=ri===0?' s="1"':'';
return typeof v==='number'?'<c r="'+ref+'"'+st+'><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"'+st+'><is><t xml:space="preserve">'+xe(v==null?'':v)+'</t></is></c>'}).join('')+'</row>').join('');
return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+R+'</sheetData><autoFilter ref="A1:'+colN(widths.length-1)+rows.length+'"/></worksheet>'}
function xlsx(sheets){const n=sheets.length,ws=sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheetXml(s.rows,s.w)]);
return zip([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xe(s.name.replace(/[\[\]:*?\/\\]/g,' ').slice(0,31))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets>'+'<definedNames>'+sheets.map((s,i)=>'<definedName name="_xlnm._FilterDatabase" localSheetId="'+i+'" hidden="1">\''+xe(s.name.replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)).replace(/'/g,"''")+'\'!$A$1:$'+colN(s.w.length-1)+'$'+s.rows.length+'</definedName>').join('')+'</definedNames></workbook>'],
['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFF7A1A"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
...ws])}
const HEAD=['Місце','Група','Прізвище та ім’я','Lider','Годин','Змін','Суботи','Неділі','Вихідних','Не вийшов','Камізелька','Ключ','EJE','Додано','Остання зміна','Дні вихідних','Дні «не вийшов»'],WID=[16,18,28,7,8,7,8,8,9,10,11,10,7,11,13,40,30];
function exportRows(p,m){const ST=pstats(p,m),out=[];groups(wOf(p)).forEach(g=>g.p.forEach(x=>{const I=info(p,x,m,ST),s=I.s;
out.push([p.name,g.h,x.name,x.lider?'так':'',Math.round(s.h*100)/100,s.days.size,s.sa.size,s.su.size,I.off.length,s.ab.length,I.vest,I.ky,I.eje===1?'є':I.eje===0?'нема':'',I.ad?fd(I.ad)+'.'+I.ad.slice(0,4):'',I.ls?fd(I.ls)+'.'+I.ls.slice(0,4):'',I.off.map(fd).join(', '),s.ab.map(z=>fd(z.d)).join(', ')])}));return out}
$('#lx').onclick=async()=>{const b=$('#lx');busy(b,true,'Готую файл…');
try{const per=P.map(p=>({name:p.name,rows:[HEAD,...exportRows(p,mo)],w:WID})),all={name:'Усі',rows:[HEAD,...per.flatMap(s=>s.rows.slice(1))],w:WID};
const name='Працівники_'+mo+'.xlsx',r=await LW.savePdf(name,xlsx([all,...per]));LW.toast(r==='tg'?'📊 Файл надіслано в чат з ботом':'📊 Файл завантажено',3500)}catch(err){LW.toast('Не вдалося: '+err.message,4500)}busy(b,false)};

/* ───── Вкладки ───── */
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('main section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));window.scrollTo(0,0)});
function render(){rv();rl()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load().catch(()=>{})});
load().catch(e=>{$('#vlist').innerHTML='<div class="empty">Не вдалося завантажити: '+esc(e.message)+'</div>'});
