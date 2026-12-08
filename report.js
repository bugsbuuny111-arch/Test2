/* ===== PDF-звіт ===== */
const RP={w:595,h:842,k:2,m:36},RF='system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
const RC={ink:'#1b1f22',mu:'#5f6a70',mu2:'#98a2a8',ln:'#e3e7ea',sf:'#f4f6f7',or:'#ff7a1a',dk:'#111315',c1:'#2a78d6',c2:'#eb6834',c3:'#1baf7a',c4:'#eda100',nt:'#3a444a'};
function rpRR(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function rpBar(c,x,y,w,h,r,col){if(w<=0)return;r=Math.min(r,w,h/2);c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x+w-r,y);c.arcTo(x+w,y,x+w,y+r,r);c.lineTo(x+w,y+h-r);c.arcTo(x+w,y+h,x+w-r,y+h,r);c.lineTo(x,y+h);c.closePath();c.fill()}
function rpLogo(c,x,y,s){
c.save();c.translate(x,y);
const g=c.createLinearGradient(0,0,s,s);g.addColorStop(0,'#ff8a2b');g.addColorStop(1,'#ff5a0f');
c.fillStyle=g;rpRR(c,0,0,s,s,s*.26);c.fill();
c.translate(s*.15,s*.15);c.scale(s*.7/64,s*.7/64);
c.strokeStyle='#fff';c.lineWidth=4.5;c.lineJoin='round';c.lineCap='round';
c.stroke(new Path2D('M6 28 32 8l26 20v26H6z'));c.stroke(new Path2D('M18 54V36h28v18M18 45h28M32 36v18'));
c.restore();
}
const rpNum=n=>(Math.round(n*100)/100).toLocaleString('uk-UA');
function rpNice(m){let b=null;[1,2,2.5,5].forEach(k=>{for(let e=0;e<=5;e++){const st=k*Math.pow(10,e);[4,5,6].forEach(n=>{if(st*n>=m-1e-9&&(!b||st*n<b.mx-1e-9||(Math.abs(st*n-b.mx)<1e-9&&n<b.n)))b={st,n,mx:st*n}})}});return b}
function rpFit(c,s,w,font){c.font=font;if(c.measureText(s).width<=w)return s;while(s.length>1&&c.measureText(s+'…').width>w)s=s.slice(0,-1);return s+'…'}
function RpDoc(o){this.o=o;this.P=[];this.np()}
RpDoc.prototype={
np(){
const cv=document.createElement('canvas');cv.width=RP.w*RP.k;cv.height=RP.h*RP.k;
const c=cv.getContext('2d');c.scale(RP.k,RP.k);c.fillStyle='#fff';c.fillRect(0,0,RP.w,RP.h);
this.cv=cv;this.c=c;this.P.push(cv);this.y=this.P.length===1?this.h1():this.h2();
},
h1(){
const c=this.c,m=RP.m;
c.fillStyle=RC.dk;c.fillRect(0,0,RP.w,76);c.fillStyle=RC.or;c.fillRect(0,76,RP.w,3);
rpLogo(c,m,14,48);c.textAlign='left';c.font='800 25px '+RF;c.fillStyle='#fff';c.fillText('Lider',m+60,42);
const w=c.measureText('Lider ').width;c.fillStyle=RC.or;c.fillText('Work',m+60+w,42);
c.font='500 11px '+RF;c.fillStyle='#c9d0d4';c.fillText('Звіт по працівниках',m+60,60);
c.textAlign='right';c.font='700 15px '+RF;c.fillStyle='#fff';c.fillText(this.o.month,RP.w-m,36);
c.font='500 10px '+RF;c.fillStyle='#c9d0d4';c.fillText('Сформовано '+this.o.gen,RP.w-m,54);c.textAlign='left';
return 96;
},
h2(){
const c=this.c,m=RP.m;
rpLogo(c,m,16,20);c.textAlign='left';c.font='800 12px '+RF;c.fillStyle=RC.ink;c.fillText('Lider',m+28,31);
const w=c.measureText('Lider ').width;c.fillStyle=RC.or;c.fillText('Work',m+28+w,31);
c.textAlign='right';c.font='600 10px '+RF;c.fillStyle=RC.mu;c.fillText((this.cur?this.cur+' · ':'')+this.o.month,RP.w-m,31);c.textAlign='left';
c.fillStyle=RC.ln;c.fillRect(m,46,RP.w-2*m,1);
return 64;
},
fin(){
const n=this.P.length;
this.P.forEach((cv,i)=>{const c=cv.getContext('2d'),m=RP.m;
c.fillStyle=RC.ln;c.fillRect(m,RP.h-34,RP.w-2*m,1);
c.font='500 8.5px '+RF;c.fillStyle=RC.mu2;c.textAlign='left';c.fillText('Lider Work · '+this.o.month,m,RP.h-20);
c.textAlign='right';c.fillText((i+1)+' / '+n,RP.w-m,RP.h-20);c.textAlign='left'});
return this.P;
},
ens(h){if(this.y+h>RP.h-46)this.np()},
sec(t,need){
this.ens(Math.max(60,(need||0)+28));const c=this.c;this.y+=8;
c.fillStyle=RC.or;rpRR(c,RP.m,this.y,4,16,2);c.fill();
c.fillStyle=RC.ink;c.font='800 13px '+RF;c.textAlign='left';c.fillText(t,RP.m+12,this.y+12.5);this.y+=28;
},
note(t){this.ens(18);const c=this.c;c.font='500 9px '+RF;c.fillStyle=RC.mu;c.textAlign='left';c.fillText(t,RP.m,this.y+9);this.y+=16},
wrap(s,w,font){
const c=this.c;c.font=font;const out=[];let ln='';
s.split(' ').forEach(wd=>{const t=ln?ln+' '+wd:wd;if(c.measureText(t).width>w&&ln){out.push(ln);ln=wd}else ln=t});
if(ln)out.push(ln);return out;
},
kpi(a){
const n=4,g=8,w=(RP.w-2*RP.m-g*(n-1))/n,h=54,rows=Math.ceil(a.length/n);
this.ens(rows*(h+g));const c=this.c;
a.forEach((k,i)=>{
const x=RP.m+(i%n)*(w+g),y=this.y+Math.floor(i/n)*(h+g);
c.fillStyle=RC.sf;rpRR(c,x,y,w,h,10);c.fill();
c.fillStyle=RC.or;rpRR(c,x,y+10,3,h-20,1.5);c.fill();
c.textAlign='left';c.fillStyle=RC.ink;c.font='800 21px '+RF;let fs=21;while(fs>13&&c.measureText(k[0]).width>w-22){fs--;c.font='800 '+fs+'px '+RF}
c.fillText(k[0],x+12,y+25);
c.fillStyle=RC.mu;c.font='500 9.5px '+RF;c.fillText(rpFit(c,k[1],w-18,'500 9.5px '+RF),x+12,y+38);
if(k[2]){c.font='700 8.5px '+RF;c.fillStyle=RC.mu;c.fillText(k[2],x+12,y+49)}
});
this.y+=rows*(h+g);
},
hbars(rows,o){
const L=o.L||128,R=o.R||44,rh=16,bx=o.x==null?RP.m:o.x,x0=bx+L,W=(o.W||RP.w-2*RP.m)-L-R,nz=rpNice(Math.max(1,...rows.map(r=>r.segs.reduce((a,s)=>a+s[0],0))));
const lg=o.legend?22:0,H=lg+rows.length*rh+26;
if(o.y==null)this.ens(H);const c=this.c;
let y=o.y==null?this.y:o.y;
if(o.legend){let x=x0;o.legend.forEach(l=>{c.fillStyle=l[1];rpRR(c,x,y+2,9,9,2);c.fill();c.fillStyle=RC.ink;c.font='500 10px '+RF;c.textAlign='left';c.fillText(l[0],x+14,y+10.5);x+=14+c.measureText(l[0]).width+16});y+=lg}
const top=y,bot=y+rows.length*rh;
c.lineWidth=.6;c.strokeStyle=RC.ln;c.font='500 8.5px '+RF;c.fillStyle=RC.mu;c.textAlign='center';
for(let i=0;i<=nz.n;i++){const gx=x0+W*i/nz.n;c.beginPath();c.moveTo(gx,top);c.lineTo(gx,bot);c.stroke();c.fillText(rpNum(nz.st*i),gx,bot+12)}
rows.forEach((r,i)=>{
const ry=top+i*rh;
c.textAlign='right';c.font='500 9.5px '+RF;c.fillStyle=RC.ink;c.fillText(rpFit(c,r.n,L-10,'500 9.5px '+RF),x0-8,ry+12);
let cx=x0,tot=0;
r.segs.forEach((s,j)=>{const last=j===r.segs.length-1,sw=s[0]/nz.mx*W;if(s[0]<=0)return;rpBar(c,cx,ry+3,Math.max(1,sw-(last?0:2)),11,last?4:0,s[1]);cx+=sw;tot+=s[0]});
c.textAlign='left';c.font='700 9px '+RF;c.fillStyle=RC.ink;c.fillText(r.lab,cx+6,ry+12);
});
c.strokeStyle=RC.mu2;c.lineWidth=.8;c.beginPath();c.moveTo(x0,top);c.lineTo(x0,bot);c.stroke();
if(o.y==null)this.y=bot+26;
},
pair(a,b){
const n=Math.max(a.rows.length,b.rows.length),W=(RP.w-2*RP.m-16)/2;
this.ens(n*16+28+34+8);const c=this.c;this.y+=8;const y=this.y;
[a,b].forEach((q,i)=>{const x=RP.m+i*(W+16);c.fillStyle=RC.or;rpRR(c,x,y,4,16,2);c.fill();c.fillStyle=RC.ink;c.font='800 13px '+RF;c.textAlign='left';c.fillText(q.t,x+12,y+12.5);
this.hbars(q.rows,{x:x,W:W,L:74,R:54,y:y+28})});
this.y=y+28+n*16+26;
},
donut(items){
const tot=items.reduce((a,i)=>a+i.v,0);this.ens(120);const c=this.c;
const cx=RP.m+62,cy=this.y+58,R=52,r=33;let a0=-Math.PI/2;
items.forEach(i=>{if(!i.v)return;const a1=a0+i.v/tot*2*Math.PI;c.beginPath();c.arc(cx,cy,R,a0,a1);c.arc(cx,cy,r,a1,a0,true);c.closePath();c.fillStyle=i.col;c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();a0=a1});
c.textAlign='center';c.fillStyle=RC.ink;c.font='800 20px '+RF;c.fillText(String(tot),cx,cy+4);c.fillStyle=RC.mu;c.font='500 9px '+RF;c.fillText('днів усього',cx,cy+16);
const lx=RP.m+150;let ly=this.y+22;
items.forEach(i=>{
c.fillStyle=i.col;rpRR(c,lx,ly-8,10,10,2.5);c.fill();
c.textAlign='left';c.fillStyle=RC.ink;c.font='500 11px '+RF;c.fillText(i.t,lx+18,ly);
c.textAlign='right';c.font='800 11px '+RF;c.fillText(String(i.v),RP.w-RP.m-52,ly);
c.font='500 10px '+RF;c.fillStyle=RC.mu;c.fillText(tot?Math.round(i.v/tot*100)+'%':'',RP.w-RP.m,ly);
ly+=22;
});
this.y+=120;
},
dcard(x,y,W,q){
const c=this.c,CT=['#2a78d6','#eb6834','#1baf7a','#eda100','#e87ba4','#008300','#6250d6','#e34948'];
let it=q.items.filter(i=>i.v>0);
if(it.length>8){const rest=it.slice(7),rv=rest.reduce((a,i)=>a+i.v,0);it=it.slice(0,7).concat([{t:'Інші',v:rv,lab:rpNum(rv)+' год',col:RC.mu2}])}
it.forEach((i,j)=>{if(!i.col)i.col=CT[j]});
const tot=it.reduce((a,i)=>a+i.v,0);
c.fillStyle=RC.or;rpRR(c,x,y,4,16,2);c.fill();c.fillStyle=RC.ink;c.font='800 13px '+RF;c.textAlign='left';c.fillText(q.t,x+12,y+12.5);
const cx=x+46,cy=y+28+44,R=42,r=26;let a0=-Math.PI/2;
it.forEach(i=>{const a1=a0+i.v/tot*2*Math.PI;c.beginPath();c.arc(cx,cy,R,a0,a1);c.arc(cx,cy,r,a1,a0,true);c.closePath();c.fillStyle=i.col;c.fill();c.strokeStyle='#fff';c.lineWidth=1.8;c.stroke();a0=a1});
c.textAlign='center';c.fillStyle=RC.ink;c.font='800 14px '+RF;c.fillText(rpNum(tot),cx,cy+3);c.fillStyle=RC.mu;c.font='500 7.5px '+RF;c.fillText(q.u,cx,cy+13);
const lx=x+104;let ly=y+28+14;
it.forEach(i=>{
const lb=i.lab||String(i.v);
c.fillStyle=i.col;rpRR(c,lx,ly-8,9,9,2.5);c.fill();
c.font='700 9px '+RF;const vw=c.measureText(lb).width;
c.textAlign='left';c.fillStyle=RC.ink;c.fillText(rpFit(c,i.t,W-104-14-vw-10,'500 9.5px '+RF),lx+14,ly);
c.textAlign='right';c.font='700 9px '+RF;c.fillText(lb,x+W,ly);
ly+=15;
});
},
dcal(x,y,W,q){
const c=this.c,cl=q.cal,cw=Math.floor(W/7),ch=19,col={s:RC.c1,o:RC.c2,a:RC.c3,v:RC.c4};
c.fillStyle=RC.or;rpRR(c,x,y,4,16,2);c.fill();c.fillStyle=RC.ink;c.font='800 13px '+RF;c.textAlign='left';c.fillText(q.t,x+12,y+12.5);
c.font='600 8px '+RF;c.fillStyle=RC.mu;c.textAlign='center';
['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].forEach((t,i)=>c.fillText(t,x+i*cw+cw/2-1,y+36));
for(let d=1;d<=cl.n;d++){
const p=cl.lead+d-1,cx=x+(p%7)*cw,cy=y+42+Math.floor(p/7)*(ch+2),st=cl.st[d];
c.fillStyle=st?col[st]:RC.sf;rpRR(c,cx,cy,cw-2,ch,4);c.fill();
c.fillStyle=!st?RC.mu:(st==='v'?RC.ink:'#fff');c.font=(st?'700':'500')+' 8.5px '+RF;c.textAlign='center';c.fillText(String(d),cx+(cw-2)/2,cy+13);
}
const ly=y+42+Math.ceil((cl.lead+cl.n)/7)*(ch+2)+10;let lx=x;
[['зміна','s'],['вихідний','o'],['не вийшов','a'],['відов.','v']].forEach(l=>{c.fillStyle=col[l[1]];rpRR(c,lx,ly-8,8,8,2);c.fill();c.fillStyle=RC.mu;c.font='500 8px '+RF;c.textAlign='left';c.fillText(l[0],lx+11,ly);lx+=11+c.measureText(l[0]).width+9});
},
dtxt(x,y,W,q){
const c=this.c;
c.fillStyle=RC.or;rpRR(c,x,y,4,16,2);c.fill();c.fillStyle=RC.ink;c.font='800 13px '+RF;c.textAlign='left';c.fillText(q.t,x+12,y+12.5);
let ly=y+32;q.lines.forEach(l=>{this.wrap(l,W-4,'500 9.5px '+RF).forEach(t=>{c.font='500 9.5px '+RF;c.fillStyle=RC.ink;c.textAlign='left';c.fillText(t,x,ly);ly+=13});ly+=3});
},
dh(q){
if(q.cal)return 42+Math.ceil((q.cal.lead+q.cal.n)/7)*21+18;
if(q.lines){let n=0;q.lines.forEach(l=>{n+=this.wrap(l,RP.w/2-RP.m-12,'500 9.5px '+RF).length*13+3});return 32+n+4}
const n=q.items.filter(i=>i.v>0).length;return 28+Math.max(84,8+Math.min(n,8)*15)+8},
dd1(x,y,W,q){if(q.cal)this.dcal(x,y,W,q);else if(q.lines)this.dtxt(x,y,W,q);else this.dcard(x,y,W,q)},
grid(cards){
const W=(RP.w-2*RP.m-16)/2;
const lay=L=>{const col=[[],[]],hh=[0,0];L.forEach(q=>{const k=hh[1]<hh[0]?1:0;col[k].push([q,hh[k]]);hh[k]+=this.dh(q)});return{col,H:Math.max(hh[0],hh[1])}};
let rest=cards.slice(),fresh=false;
while(rest.length){
let k=rest.length,g=lay(rest);
while(k>1&&g.H+8>RP.h-46-this.y){k--;g=lay(rest.slice(0,k))}
if(g.H+8>RP.h-46-this.y&&!fresh){this.np();fresh=true;continue}
this.y+=8;g.col.forEach((L,i)=>L.forEach(e=>this.dd1(RP.m+i*(W+16),this.y+e[1],W,e[0])));this.y+=g.H;
rest=rest.slice(k);fresh=false;
if(rest.length)this.np();
}
},
table(cols,rows,foot){
const th=()=>{const c=this.c,x0=RP.m,W=RP.w-2*RP.m;c.fillStyle=RC.dk;rpRR(c,x0,this.y,W,24,6);c.fill();let x=x0;cols.forEach(k=>{c.fillStyle='#fff';c.font='700 8.5px '+RF;c.textAlign=k.al==='l'?'left':'center';c.fillText(k.t,k.al==='l'?x+8:x+k.w/2,this.y+15);x+=k.w});this.y+=28};
this.ens(60);th();
const row=(r,i,bold)=>{
if(this.y+19>RP.h-46){this.np();th()}
const c=this.c,x0=RP.m,W=RP.w-2*RP.m;
if(i%2===0&&!bold){c.fillStyle=RC.sf;c.fillRect(x0,this.y,W,19)}
if(bold){c.fillStyle='#fff3e8';c.fillRect(x0,this.y,W,19)}
let x=x0;
cols.forEach((k,j)=>{
const v=r[j];c.fillStyle=(v==='–')?RC.mu2:RC.ink;c.font=(bold?'800':'500')+' 9.5px '+RF;
if(k.al==='l'){c.textAlign='left';c.fillText(rpFit(c,String(v),k.w-12,c.font),x+8,this.y+13)}
else{c.textAlign='center';c.fillText(String(v),x+k.w/2,this.y+13)}
x+=k.w});
this.y+=19;
};
rows.forEach((r,i)=>row(r,i,false));
if(foot)row(foot,1,true);
this.y+=10;
},
wh(r){
const m=RP.m,W=RP.w-2*m;this.ens(70);const c=this.c,y=this.y;
c.fillStyle=RC.sf;rpRR(c,m,y,W,58,12);c.fill();
c.fillStyle=RC.or;c.beginPath();c.arc(m+31,y+29,19,0,7);c.fill();
c.fillStyle='#fff';c.font='800 13px '+RF;c.textAlign='center';c.fillText(r.ini,m+31,y+34);
c.textAlign='left';c.fillStyle=RC.ink;c.font='800 17px '+RF;c.fillText(rpFit(c,r.name,W-170,'800 17px '+RF),m+60,y+27);
c.fillStyle=RC.mu;c.font='500 10.5px '+RF;c.fillText((r.lider?'Lider · ':'')+this.o.month+(this.o.opts.rank&&r.rank?' · місце '+r.rank+' з '+r.rtot:''),m+60,y+44);
c.textAlign='right';c.fillStyle=RC.ink;c.font='800 22px '+RF;c.fillText(rpNum(r.h),RP.w-m-14,y+30);
c.fillStyle=RC.mu;c.font='500 9.5px '+RF;c.fillText('годин за місяць',RP.w-m-14,y+45);c.textAlign='left';
this.y+=70;
},
calH(r){const cl=r.cal;return cl?14+Math.ceil((cl.lead+cl.n)/7)*41+24:0},
calBig(r){
const cl=r.cal;if(!cl)return;
const H=this.calH(r);this.ens(H+4);const c=this.c,m=RP.m,W=RP.w-2*m,cw=W/7,ch=38,y0=this.y;
const col={s:RC.c1,o:RC.c2,a:RC.c3,v:RC.c4};
c.font='600 8.5px '+RF;c.fillStyle=RC.mu;c.textAlign='center';
['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].forEach((t,i)=>c.fillText(t,m+i*cw+cw/2-1.5,y0+9));
const nm=v=>rpNum(v)+' год';
for(let d=1;d<=cl.n;d++){
const p=cl.lead+d-1,x=m+(p%7)*cw,y=y0+14+Math.floor(p/7)*(ch+3),st=cl.st[d],hv=cl.h&&cl.h[d],dv=cl.dh&&cl.dh[d],both=st==='s'&&dv!=null;
c.fillStyle=st?col[st]:RC.sf;rpRR(c,x,y,cw-3,ch,6);c.fill();
const fg=!st?RC.mu:(st==='v'?RC.ink:'#fff');
c.textAlign='left';c.fillStyle=fg;c.font='600 7.5px '+RF;c.globalAlpha=.85;c.fillText(String(d),x+5,y+10);c.globalAlpha=1;
c.textAlign='center';c.font='800 13px '+RF;
if(st==='s'){c.fillText(rpNum(hv),x+(cw-3)/2,y+(both?19:25));c.font='600 7.5px '+RF;c.fillText('год',x+(cw-3)/2,y+(both?25.5:34))}
else if(st==='v'){c.fillText(dv?rpNum(dv):'–',x+(cw-3)/2,y+22);c.font='600 7.5px '+RF;c.fillText('відов.'+(dv?' · год':''),x+(cw-3)/2,y+33)}
else if(st==='o'){c.font='800 11px '+RF;c.fillText('вихідний',x+(cw-3)/2,y+25)}
else if(st==='a'){c.font='800 10px '+RF;c.fillText('не вийшов',x+(cw-3)/2,y+25)}
if(both){c.fillStyle=col.v;rpRR(c,x+4,y+ch-10,cw-3-8,8,3);c.fill();c.fillStyle=RC.ink;c.font='700 6.5px '+RF;c.textAlign='center';c.fillText('відов. '+(dv?rpNum(dv)+' год':''),x+(cw-3)/2,y+ch-4)}
}
const ly=y0+14+Math.ceil((cl.lead+cl.n)/7)*(ch+3)+12;let lx=m;
[['зміна (години)','s'],['вихідний','o'],['не вийшов','a'],['відоволовування (години)','v']].forEach(l=>{c.fillStyle=col[l[1]];rpRR(c,lx,ly-8,9,9,2.5);c.fill();c.fillStyle=RC.mu;c.font='500 8.5px '+RF;c.textAlign='left';c.fillText(l[0],lx+13,ly);lx+=13+c.measureText(l[0]).width+14});
this.y=y0+H;
},
df(r){
const m=RP.m,W=RP.w-2*m;
const DF=this.o.opts.dfl,LW=124,fields=[['Робочі зміни',r.shl.length,r.shl,'sh'],['Вихідні',r.offl.length,r.offl,'off'],['Не вийшов',r.abl.length,r.abl,'ab'],['Відоволовування',r.dvl.length,r.dvl,'dv']].filter(f=>f[1]&&(!DF||DF.includes(f[3]))).map(f=>{const txt=f[2].map((q,i)=>q.replace(/ /g,'\u00a0')+(i<f[2].length-1?'\u00a0·':'')).join(' ');return [f[0],f[1],f[2],this.wrap(txt,W-16-LW,'500 9.5px '+RF)]});
return fields},
dn(r){return Math.min(this.df(r).reduce((a,f)=>a+f[3].length*13+5,0),200)},
det(r){
const m=RP.m,LW=124,fields=this.df(r);
this.ens(this.dn(r)+30);const c=this.c;
if(!fields.length){c.fillStyle=RC.mu;c.font='500 10px '+RF;c.fillText('За цей місяць даних немає',m+8,this.y+8);this.y+=22;return}
fields.forEach(f=>{
const ls=f[3];
this.ens(Math.min(ls.length,3)*13+8);let cc=this.c;
cc.fillStyle=RC.ink;cc.font='700 9.5px '+RF;cc.textAlign='left';cc.fillText(f[0]+' ('+f[1]+')',m+8,this.y+10);
ls.forEach((l,i)=>{if(i>0&&this.y+13>RP.h-46){this.np();cc=this.c}cc.font='500 9.5px '+RF;cc.fillStyle=RC.ink;cc.textAlign='left';cc.fillText(l,m+8+LW,this.y+10);this.y+=13});
this.y+=5;
});
this.y+=6;
}
};
function rpRender(M){
const d=new RpDoc(M),O=M.opts,R=M.rows;
R.forEach((r,i)=>{
d.cur=r.name;if(i>0)d.np();
d.wh(r);
const any=r.h>0||r.s>0||r.off>0||r.ab>0||r.dv>0;
const pv=O.cmp&&r.pv?r.pv:null,dl=(x,y,u)=>{if(!pv||x==null||y==null)return'';const q=Math.round((x-y)*10)/10;return q>0?'▲ +'+rpNum(q)+(u||''):q<0?'▼ −'+rpNum(-q)+(u||''):'= без змін'};
const kt=[];
if(O.kpi)kt.push([rpNum(r.h),'Годин відпрацьовано',dl(r.h,pv&&pv.h)],[String(r.s),'Робочих змін',dl(r.s,pv&&pv.s)],[r.sb+' / '+r.nd,'Суботи / неділі',''],[String(r.off),'Вихідні',dl(r.off,pv&&pv.off)],[String(r.ab),'Не вийшов',dl(r.ab,pv&&pv.ab)],[r.dv+(r.dvh?' · '+rpNum(r.dvh)+' год':''),'Відоволовування',dl(r.dv,pv&&pv.dv)]);
if(O.att)kt.push([r.att==null?'–':r.att+'%','Явка',dl(r.att,pv&&pv.att,' п.п.')]);
if(O.dvp)kt.push([r.dvp==null?'–':r.dvp+'%','Відоволов., % днів',dl(r.dvp,pv&&pv.dvp,' п.п.')]);
if(kt.length){d.kpi(kt);if(pv)d.note('▲▼ — зміна відносно: '+r.pvl)}
if(!any){d.note('За цей місяць даних немає');return}
const cards=[];
if(O.ch_s){const it=[{t:'Робочі зміни',v:r.s,col:RC.c1},{t:'Вихідні',v:r.off,col:RC.c2},{t:'Не вийшов',v:r.ab,col:RC.c3},{t:'Відоволовування',v:r.dv,col:RC.c4}];if(it.some(x=>x.v))cards.push({t:'Розподіл днів',u:'днів',items:it})}
if(O.ch_w&&r.sb+r.nd>0)cards.push({t:'Суботи й неділі',u:'сб + нд',items:[{t:'Субота',v:r.sb,col:RC.c1},{t:'Неділя',v:r.nd,col:RC.c2}]});
if(O.ch_h&&r.h>0&&r.wk&&r.wk.length)cards.push({t:'Години по тижнях',u:'годин',items:r.wk.map(w=>({t:w[0],v:w[1],lab:rpNum(w[1])+' год'}))});
if(O.ch_t&&r.ty&&r.ty.length)cards.push({t:'Типи змін',u:'годин',items:r.ty.map(q=>({t:q[0],v:q[1],lab:rpNum(q[1])+' год · '+q[2]}))});
if(O.ch_p&&r.st&&r.st.length)cards.push({t:'Становіска',u:'годин',items:r.st.map(q=>({t:q[0],v:q[1],lab:rpNum(q[1])+' год · '+q[2]}))});
const c2=cards;
if(O.cal&&r.cal)c2.push({t:'Календар місяця',cal:r.cal});
if(O.sum){
const L=['Відпрацьовано '+rpNum(r.h)+' год за '+r.s+' змін.','Вихідних: '+r.off+' · не вийшов: '+r.ab+' · відоволовування: '+r.dv+(r.dvh?' ('+rpNum(r.dvh)+' год)':'')+'.'];
if(r.att!=null||r.dvp!=null)L.push((r.att!=null?'Явка '+r.att+'%':'')+(r.att!=null&&r.dvp!=null?' · ':'')+(r.dvp!=null?'відоволовування '+r.dvp+'% днів':'')+'.');
if(O.rank&&r.rank)L.push('Місце '+r.rank+' з '+r.rtot+' за годинами; середнє по команді — '+rpNum(r.ravg)+' год.');
if(pv)L.push('Порівняно з минулим місяцем: години '+(dl(r.h,pv.h)||'—')+', зміни '+(dl(r.s,pv.s)||'—')+'.');
c2.push({t:'Підсумок',lines:L});
}
if(c2.length)d.grid(c2);
if(O.det){d.sec('Деталі',(r.cal&&r.cal.h?d.calH(r):0)+d.dn(r)+30);if(r.cal&&r.cal.h)d.calBig(r);d.det(r)}
});
return d.fin();
}
async function rpPdf(P){
const enc=new TextEncoder(),parts=[],xr=[];let off=0;
const add=x=>{const u=typeof x==='string'?enc.encode(x):x;parts.push(u);off+=u.length};
const ob=(n,s)=>{xr[n]=off;add(n+' 0 obj\n'+s+'\nendobj\n')};
add('%PDF-1.4\n%âãÏÓ\n');
const N=P.length,info=3+N*3;
ob(1,'<< /Type /Catalog /Pages 2 0 R >>');
ob(2,'<< /Type /Pages /Kids ['+P.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] /Count '+N+' >>');
for(let i=0;i<N;i++){
const bl=await new Promise(r=>P[i].toBlob(r,'image/jpeg',.92)),jb=new Uint8Array(await bl.arrayBuffer());
const pn=3+i*3,cn=pn+1,im=pn+2,ct='q '+RP.w+' 0 0 '+RP.h+' 0 0 cm /Im0 Do Q';
ob(pn,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+RP.w+' '+RP.h+'] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+cn+' 0 R >>');
ob(cn,'<< /Length '+ct.length+' >>\nstream\n'+ct+'\nendstream');
xr[im]=off;add(im+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+P[i].width+' /Height '+P[i].height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jb.length+' >>\nstream\n');add(jb);add('\nendstream\nendobj\n');
}
ob(info,'<< /Title (Lider Work report) /Producer (Lider Work) >>');
const xo=off;let x='xref\n0 '+(info+1)+'\n0000000000 65535 f \n';
for(let i=1;i<=info;i++)x+=String(xr[i]).padStart(10,'0')+' 00000 n \n';
add(x+'trailer\n<< /Size '+(info+1)+' /Root 1 0 R /Info '+info+' 0 R >>\nstartxref\n'+xo+'\n%%EOF');
return new Blob(parts,{type:'application/pdf'});
}
