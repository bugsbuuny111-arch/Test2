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
let P=[],DEFS={},cur='m1',sel=null,hk='off';
const wOf=p=>p.w!==null?p.w:(DEFS[p.id]||'');
async function api(b){const j=await LW.api(b);if(j.error)throw new Error(j.error);return j}
async function load(){
if(!Object.keys(DEFS).length){try{const t=await (await fetch('prod.js?v=4')).text(),m=t.match(/const DEFS=(\{.*?\});\n/);if(m)DEFS=JSON.parse(m[1])}catch(e){}}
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

/* ───── Свята ───── */
function rs(){const H={};P.forEach(p=>Object.entries((p.co||{}).hol||{}).forEach(([d,v])=>{H[d]=v}));const T=dAdd(td(),-3),L=Object.keys(H).filter(d=>d>=T).sort();
$('#slist').innerHTML=L.length?L.map(d=>'<div class="pp"><div><b>'+fd(d)+' · '+esc(H[d].t)+'</b><small>'+(H[d].k==='part'?'Скорочений день':'Вихідний у всіх')+'</small></div><button class="x" data-sx="'+d+'">×</button></div>').join(''):'<div class="empty">Поки немає</div>';
$('#sk').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===hk))}
$('#sk').onclick=e=>{const b=e.target.closest('[data-k]');if(b){hk=b.dataset.k;rs()}};
$('#sadd').onclick=async()=>{const b=$('#sadd'),d=$('#sd').value;if(!d)return LW.toast('Обери дату');
busy(b,true);try{const j=await api({kind:'co_hol',date:d,t:$('#st').value.trim()||(hk==='part'?'Скорочений день':'Вихідний'),k:hk});LW.toast('✓ Свято додано всім'+sentT(j),3500);$('#sd').value='';$('#st').value='';await load()}catch(err){LW.toast(err.message,4000)}busy(b,false)};
$('#slist').onclick=async e=>{const x=e.target.closest('[data-sx]');if(!x)return;
if(!x.dataset.s){x.dataset.s=1;x.textContent='✓?';setTimeout(()=>{delete x.dataset.s;x.textContent='×'},3000);return}
x.disabled=true;try{const j=await api({kind:'co_hol',date:x.dataset.sx,del:true});LW.toast('Свято скасовано'+sentT(j),3500);await load()}catch(err){LW.toast(err.message,4000);x.disabled=false}};

/* ───── Люди ───── */
function rl(){const p=P.find(x=>x.id===cur)||P[0];if(!p)return;cur=p.id;
$('#lp').innerHTML=P.map(x=>'<button data-lp="'+x.id+'"'+(x.id===cur?' class="on"':'')+'>'+esc(x.name)+'</button>').join('');
const G=groups(wOf(p));
$('#lg').innerHTML=G.filter(g=>g.h).map((g,i)=>'<option value="'+g.i+'">'+esc(g.h)+'</option>').join('')+'<option value="-1">(в кінець списку)</option>';
$('#ll').innerHTML=G.length?G.map(g=>'<div class="card">'+(g.h?'<h2>'+esc(g.h)+'<span class="hb">'+g.p.length+'</span></h2>':'')+(g.p.length?g.p.map(x=>'<div class="pp"><div>'+esc(x.name)+(x.lider?' <span class="pl2">Lider</span>':'')+'</div><button class="x" data-lm="'+x.line+'" title="Перевести">⇄</button><button class="x" data-ld="'+x.line+'" title="Видалити">×</button></div>').join(''):'<div class="empty">Порожньо</div>')+'</div>').join(''):'<div class="card"><div class="empty">Список порожній. Додай першу людину.</div></div>';
}
async function saveW(p,w,note){return api({kind:'co_w',place:p.id,w:renum(w),base:p.w,note})}
function addLine(w,gi,name){const L=w.split('\n');if(gi<0||!L[gi]){while(L.length&&!L[L.length-1].trim())L.pop();L.push('0. '+name);return L.join('\n')}
let at=gi+1;while(at<L.length&&L[at].trim()&&NUM.test(L[at]))at++;L.splice(at,0,'0. '+name);return L.join('\n')}
const delLine=(w,i)=>{const L=w.split('\n');L.splice(i,1);return L.join('\n')};
$('#lp').onclick=e=>{const b=e.target.closest('[data-lp]');if(b){cur=b.dataset.lp;rl()}};
$('#ladd').onclick=async()=>{const b=$('#ladd'),p=P.find(x=>x.id===cur),nm=$('#ln').value.trim().replace(/\s+/g,' ');if(!nm)return LW.toast('Впиши прізвище та ім’я');
const w=wOf(p),k=pw(nm).key;if(groups(w).some(g=>g.p.some(x=>x.key===k)))return LW.toast('Ця людина вже є в '+p.name);
const gi=+$('#lg').value,gh=(groups(w).find(g=>g.i===gi)||{}).h;
busy(b,true);try{const j=await saveW(p,addLine(w,gi,nm),'Додано: '+nm+(gh?' ('+gh+')':''));LW.toast('✓ Додано'+sentT(j),3500);$('#ln').value='';await load()}catch(err){LW.toast(err.message,4500)}busy(b,false)};
$('#ll').onclick=async e=>{const p=P.find(x=>x.id===cur),w=wOf(p);
const d=e.target.closest('[data-ld]');if(d){const i=+d.dataset.ld,x=w.split('\n')[i].match(NUM),nm=x?pw(x[2]).name:'';
if(!d.dataset.s){d.dataset.s=1;d.textContent='✓?';setTimeout(()=>{delete d.dataset.s;d.textContent='×'},3000);return}
d.disabled=true;try{const j=await saveW(p,delLine(w,i),'Видалено зі списку: '+nm);LW.toast('Видалено'+sentT(j),3500);await load()}catch(err){LW.toast(err.message,4500);d.disabled=false}return}
const m=e.target.closest('[data-lm]');if(m)moveSheet(p,+m.dataset.lm)};
function moveSheet(p,i){const x=wOf(p).split('\n')[i].match(NUM);if(!x)return;const nm=pw(x[2]).name,raw=x[2];
const box=$('#ntm');box.hidden=false;
box.innerHTML='<div class="sh"><h3>Перевести: '+esc(nm)+'</h3><div class="pr" style="color:var(--mu);margin-bottom:10px">Зараз: '+esc(p.name)+'. Обери, куди перевести:</div>'+P.filter(q=>q.id!==p.id).map(q=>'<button class="opt" data-mt="'+q.id+'" style="text-align:left">'+esc(q.name)+'</button>').join('')+'<button class="btn sec full" data-mx>Скасувати</button></div>';
box.onclick=async e=>{if(e.target===box||e.target.closest('[data-mx]')){box.hidden=true;return}
const b=e.target.closest('[data-mt]');if(!b)return;const q=P.find(z=>z.id===b.dataset.mt),qw=wOf(q),k=pw(nm).key;
box.querySelectorAll('button').forEach(z=>z.disabled=true);b.textContent='Переводжу…';
try{if(!groups(qw).some(g=>g.p.some(z=>z.key===k))){const g0=groups(qw).find(g=>g.h),line=raw.replace(/[-–—]\s*lider\b/i,'').trim(),gh=(groups(wOf(p)).find(g=>g.p.some(z=>z.line===i))||{}).h;
const nw=g0?addLine(qw,g0.i,line):(qw.trim()?qw.trim()+'\n':'')+(gh&&!qw.trim()?gh+'\n':'')+'0. '+line;await saveW(q,nw,'Переведено до вас: '+nm+' (з '+p.name+')')}
await saveW(p,delLine(wOf(p),i),nm+' переведено в '+q.name);LW.toast('✓ '+nm+' → '+q.name,3500)}catch(err){LW.toast(err.message,4500)}
box.hidden=true;await load()}}

/* ───── Вкладки ───── */
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('main section').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));window.scrollTo(0,0)});
function render(){rv();rs();rl()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load().catch(()=>{})});
load().catch(e=>{$('#vlist').innerHTML='<div class="empty">Не вдалося завантажити: '+esc(e.message)+'</div>'});
