/* Штормовой пульт: игра «Веди шторм» */
(function(){
const SP=window.SP;if(!SP)return;
const {esc,fmt,toast,store,sscat,catName,CATCOL}=SP;
const host=document.getElementById('steer');if(!host)return;
const LON0=-100,LON1=-10,LAT0=5,LAT1=50,W=900,H=450;
const X=lon=>(lon-LON0)/(LON1-LON0)*W,Y=lat=>(LAT1-lat)/(LAT1-LAT0)*H;
const css=`#steer .sgrid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:16px}
@media(max-width:900px){#steer .sgrid{grid-template-columns:minmax(0,1fr)}}
#steer canvas{width:100%;height:auto;display:block;border-radius:16px;border:1px solid var(--line);background:#062435;touch-action:none;cursor:crosshair}
#steer .pad{display:grid;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(3,56px);gap:6px;justify-content:center;margin-top:10px}
#steer .pad .btn{min-height:56px;padding:0;font-size:22px}
#steer .hud{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}
#steer .hud div{background:var(--panel2);border:1px solid var(--line);border-radius:14px;padding:8px 12px}
#steer .hud b{display:block;font-size:19px}#steer .hud span{font-size:13px;color:var(--mute)}`;
const stl=document.createElement('style');stl.textContent=css;document.head.appendChild(stl);
host.innerHTML=`<div class="card" style="margin-top:16px">
 <h3 style="font-size:22px;margin-bottom:6px">Игра «Веди шторм»</h3>
 <p class="mute" style="margin:0 0 12px;max-width:80ch">Ты — ветер, который подталкивает ураган. Над тёплой водой он крепнет, над холодной и над сушей — слабеет. Подталкивай стрелками или нажми на карту, куда ему двигаться. Сколько он проживёт и до какой категории дорастёт?</p>
 <div class="sgrid">
  <div><canvas id="stC" width="${W}" height="${H}" aria-label="Карта Атлантики с ураганом"></canvas>
   <div class="row" style="margin-top:10px"><span class="lbl" style="margin:0">Где начать:</span><span id="stStarts" class="row"></span></div></div>
  <div>
   <div class="row"><button class="btn pri" id="stGo">Запустить</button><button class="btn" id="stSst" aria-pressed="false">Карта воды</button><button class="btn" id="stSpd" aria-pressed="false">Быстрее ×3</button></div>
   <div class="pad" role="group" aria-label="Подтолкнуть шторм"><span></span><button class="btn" data-d="0,1" aria-label="Толкнуть на север">↑</button><span></span><button class="btn" data-d="-1,0" aria-label="Толкнуть на запад">←</button><button class="btn" data-d="0,0" aria-label="Не толкать">•</button><button class="btn" data-d="1,0" aria-label="Толкнуть на восток">→</button><span></span><button class="btn" data-d="0,-1" aria-label="Толкнуть на юг">↓</button><span></span></div>
   <div class="hud" aria-live="polite"><div><b id="hW">—</b><span>ветер, км/ч</span></div><div><b id="hC">—</b><span>категория</span></div><div><b id="hT">—</b><span>вода под штормом</span></div><div><b id="hD">—</b><span>прожил</span></div></div>
   <p id="hMsg" style="margin:12px 0 0"></p>
   <p class="mute" id="hRec" style="font-size:14px;margin:6px 0 0"></p>
  </div>
 </div></div>`;
const cv=host.querySelector('#stC'),cx=cv.getContext('2d');
const $=s=>host.querySelector(s);
let bg=null,mask=null,heat=null,visible=false,raf=0,lastT=0;
const STARTS=[['Кабо-Верде',13,-25],['Восточные Карибы',14,-58],['Мексиканский залив',23,-90]];
let startI=0;
$('#stStarts').innerHTML=STARTS.map((s,i)=>`<button class="btn" data-s="${i}" aria-pressed="${i===0}" style="min-height:44px">${s[0]}</button>`).join('');
/* модель воды (типичный сентябрь) */
function sst(lat,lon){let t=30-0.0062*(lat-10)**2;if(lat>17&&lat<31&&lon>-98&&lon<-81)t+=0.8;if(lon>-81&&lon<-66&&lat>24&&lat<40)t+=1.2*(1-Math.abs(lat-31)/10);if(lon>-32)t-=1.0*Math.min(1,(lon+32)/12);return Math.min(31,t)}
function isLand(lat,lon){
  if(mask){const i=Math.floor((LAT1-lat)/(LAT1-LAT0)*mask.h),j=Math.floor((lon-LON0)/(LON1-LON0)*mask.w);if(i<0||j<0||i>=mask.h||j>=mask.w)return false;return mask.d[i*mask.w+j]===1}
  return lon>-17.5&&lat<35||lon<-81&&lat>30||lon<-97||lat>45&&lon<-60;
}
function prep(){
  const im=new Image();im.crossOrigin='anonymous';
  im.onload=()=>{try{const iw=im.naturalWidth,ih=im.naturalHeight;const sx=(LON0+180)/360*iw,sy=(90-LAT1)/180*ih,sw=(LON1-LON0)/360*iw,sh=(LAT1-LAT0)/180*ih;
      const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(im,sx,sy,sw,sh,0,0,W,H);bg=c;
      const mw=360,mh=180,m=document.createElement('canvas');m.width=mw;m.height=mh;const mg=m.getContext('2d');mg.drawImage(im,sx,sy,sw,sh,0,0,mw,mh);
      const px=mg.getImageData(0,0,mw,mh).data;const d=new Uint8Array(mw*mh);for(let i=0;i<mw*mh;i++){const r=px[i*4],gg=px[i*4+1],b=px[i*4+2];d[i]=(b>r+6&&b>gg+4)?0:1}mask={w:mw,h:mh,d};buildHeat();draw()}catch(e){mask=null;draw()}};
  im.onerror=()=>draw();im.src=SP.EARTH;
}
function buildHeat(){const c=document.createElement('canvas');c.width=W/5;c.height=H/5;const g=c.getContext('2d');const id=g.createImageData(c.width,c.height);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const lat=LAT1-(y+0.5)/c.height*(LAT1-LAT0),lon=LON0+(x+0.5)/c.width*(LON1-LON0);const k=(y*c.width+x)*4;if(isLand(lat,lon)){id.data[k+3]=0;continue}
    const t=sst(lat,lon);const f=Math.max(0,Math.min(1,(t-22)/8));id.data[k]=255*f;id.data[k+1]=80+120*(1-Math.abs(f-0.5)*2);id.data[k+2]=255*(1-f);id.data[k+3]=110}
  g.putImageData(id,0,0);heat=c}
/* состояние */
let S=null,push=[0,0],target=null,speed=1,run=false;
function reset(){const s=STARTS[startI];S={lat:s[1],lon:s[2],v:55,h:0,trk:[[s[1],s[2],55]],max:55,land:[],dead:false,msg:''};target=null;push=[0,0];run=false;$('#stGo').textContent='Запустить';hud();draw()}
function steer(lat){if(lat<22)return [-19,3.5];if(lat<29){const f=(lat-22)/7;return [-19+f*22,3.5+f*9]}return [12+Math.min(18,(lat-29)*1.6),11]}
const PLACES=[['Флориду',24.5,31,-87.5,-80],['побережье США',29,45,-82,-66],['Кубу',19.8,23.3,-85,-74],['остров Гаити',17.5,20.3,-74.6,-68.2],['Пуэрто-Рико',17.9,18.6,-67.3,-65.5],['Ямайку',17.6,18.6,-78.5,-76],['Юкатан',17.5,21.6,-91,-86.7],['Мексику',14,30,-100,-91],['Центральную Америку',7,17.5,-92,-77],['Африку',5,35,-17.5,-10],['Канаду',43,50,-70,-52],['Багамы',21,27.3,-80,-72.5]];
function placeName(lat,lon){const p=PLACES.find(p=>lat>=p[1]&&lat<=p[2]&&lon>=p[3]&&lon<=p[4]);return p?p[0]:'сушу'}
function step(dt){ /* dt в часах */
  const [bu,bv]=steer(S.lat);let pu=push[0]*14,pv=push[1]*14;
  if(target){const dx=(target[1]-S.lon)*111*Math.cos(S.lat*Math.PI/180),dy=(target[0]-S.lat)*111;const d=Math.hypot(dx,dy);if(d<40)target=null;else{pu=dx/d*16;pv=dy/d*16}}
  const u=bu+pu,v=bv+pv;S.lat+=v*dt/111;S.lon+=u*dt/(111*Math.cos(S.lat*Math.PI/180));S.h+=dt;
  const land=isLand(S.lat,S.lon),t=sst(S.lat,S.lon);
  if(land){S.v-= (S.v-25)*(1-Math.exp(-dt/11));const n=placeName(S.lat,S.lon);if(!S.land.includes(n)){S.land.push(n);S.msg=`Шторм вышел на ${n}! Над сушей нет тёплой воды, и он быстро слабеет.`}}
  else{let pot=t<26?40:Math.min(305,70+(t-26)*55);const shear=S.lat>31?(S.lat-31)*9:0;pot=Math.max(30,pot-shear);if(S.lat<7)pot=Math.min(pot,90);
    const rate=pot>S.v?0.035:0.06;S.v+=(pot-S.v)*(1-Math.exp(-dt*rate));
    if(t<26&&S.msg.indexOf('холодн')<0)S.msg=`Вода ${fmt(t,1)} °C — холодновато. Топлива мало, шторм слабеет.`;
    else if(shear>25&&S.msg.indexOf('сдвиг')<0)S.msg='На севере дуют сильные западные ветры. Сдвиг ветра разрывает шторм.';}
  S.max=Math.max(S.max,S.v);
  const lp=S.trk[S.trk.length-1];if(Math.abs(lp[0]-S.lat)+Math.abs(lp[1]-S.lon)>0.35)S.trk.push([S.lat,S.lon,S.v]);
  const out=S.lat<LAT0||S.lat>LAT1||S.lon<LON0||S.lon>LON1;
  if(S.v<45||out){S.dead=true;run=false;$('#stGo').textContent='Ещё раз';
    const days=S.h/24,cat=sscat(S.max);const best=store.get('steerBest',{days:0,max:0});
    let rec='';if(S.max>best.max||days>best.days){store.set('steerBest',{days:Math.max(days,best.days),max:Math.max(S.max,best.max)});rec=' Новый рекорд!'}
    S.msg=(out?'Шторм ушёл за край карты.':'Шторм рассеялся.')+` Прожил ${fmt(days,1)} сут., в пике ${fmt(S.max)} км/ч — ${catName(cat).toLowerCase()}.${S.land.length?' Задел: '+S.land.join(', ')+'.':' На сушу не выходил.'}${rec}`}
}
function hud(){if(!S)return;const t=sst(S.lat,S.lon),land=isLand(S.lat,S.lon);const c=sscat(S.v);
  $('#hW').textContent=fmt(S.v);$('#hC').textContent=c>=1?c+'-я':c===0?'шторм':'депрессия';$('#hC').style.color=CATCOL[c];
  $('#hT').textContent=land?'суша':fmt(t,1)+' °C';$('#hD').textContent=fmt(S.h/24,1)+' сут.';
  $('#hMsg').textContent=S.msg||'Нажми «Запустить». Подсказка: ищи тёплую воду (кнопка «Карта воды» покажет, где она) и держись подальше от суши.';
  const b=store.get('steerBest',null);$('#hRec').textContent=b?`Твой рекорд: ${fmt(b.days,1)} сут., ${fmt(b.max)} км/ч в пике.`:''}
function draw(now){
  cx.clearRect(0,0,W,H);
  if(bg)cx.drawImage(bg,0,0);else{cx.fillStyle='#0b4f6c';cx.fillRect(0,0,W,H)}
  if(heat&&$('#stSst').getAttribute('aria-pressed')==='true'){cx.imageSmoothingEnabled=true;cx.drawImage(heat,0,0,W,H)}
  cx.strokeStyle='rgba(255,255,255,.12)';cx.lineWidth=1;cx.font='12px Onest,sans-serif';cx.fillStyle='rgba(226,246,241,.7)';
  for(let la=10;la<LAT1;la+=10){cx.beginPath();cx.moveTo(0,Y(la));cx.lineTo(W,Y(la));cx.stroke();cx.fillText(la+'° с. ш.',4,Y(la)-4)}
  if(!S)return;
  cx.lineWidth=4;cx.lineCap='round';for(let i=1;i<S.trk.length;i++){const a=S.trk[i-1],b=S.trk[i];cx.strokeStyle=CATCOL[sscat((a[2]+b[2])/2)];cx.beginPath();cx.moveTo(X(a[1]),Y(a[0]));cx.lineTo(X(b[1]),Y(b[0]));cx.stroke()}
  if(target){cx.strokeStyle='#fff';cx.setLineDash([6,6]);cx.lineWidth=2;cx.beginPath();cx.moveTo(X(S.lon),Y(S.lat));cx.lineTo(X(target[1]),Y(target[0]));cx.stroke();cx.setLineDash([]);cx.beginPath();cx.arc(X(target[1]),Y(target[0]),7,0,7);cx.stroke()}
  if(!S.dead){const r=10+S.v/12,x=X(S.lon),y=Y(S.lat),a=(now||0)/1000*(1+S.v/80);
    cx.save();cx.translate(x,y);cx.rotate(-a);cx.strokeStyle='rgba(240,250,255,.9)';cx.lineWidth=3+S.v/90;
    for(let k=0;k<3;k++){cx.beginPath();for(let tt=0;tt<=2.4;tt+=0.12){const rr=4+tt*r/2.4;const ang=k*2.094+tt*1.6;const px=rr*Math.cos(ang),py=-rr*Math.sin(ang);tt?cx.lineTo(px,py):cx.moveTo(px,py)}cx.stroke()}
    cx.fillStyle=CATCOL[sscat(S.v)];cx.beginPath();cx.arc(0,0,4,0,7);cx.fill();cx.restore()}
}
function loop(now){raf=requestAnimationFrame(loop);if(!visible)return;const dt=Math.min(0.1,(now-(lastT||now))/1000);lastT=now;
  if(run&&S&&!S.dead){let h=dt*8*speed;while(h>0&&!S.dead){const d=Math.min(1,h);step(d);h-=d}hud()}draw(now)}
$('#stGo').onclick=()=>{if(!S||S.dead){reset();run=true}else run=!run;$('#stGo').textContent=run?'Пауза':'Продолжить';hud()};
$('#stSst').onclick=e=>{const b=e.currentTarget;b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');draw()};
$('#stSpd').onclick=e=>{const b=e.currentTarget;const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);speed=on?3:1};
$('#stStarts').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;startI=+b.dataset.s;host.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-pressed',x===b));reset()};
host.querySelectorAll('[data-d]').forEach(b=>{const d=b.dataset.d.split(',').map(Number);
  b.addEventListener('pointerdown',()=>{push=d;target=null;host.querySelectorAll('[data-d]').forEach(x=>x.setAttribute('aria-pressed',x===b&&(d[0]||d[1])?'true':'false'))});
  b.addEventListener('click',()=>{push=d;target=null})});
cv.addEventListener('pointerdown',e=>{if(!S||S.dead)return;const r=cv.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;target=[LAT1-y/H*(LAT1-LAT0),LON0+x/W*(LON1-LON0)];push=[0,0];host.querySelectorAll('[data-d]').forEach(x=>x.setAttribute('aria-pressed','false'));if(!run){run=true;$('#stGo').textContent='Пауза'}});
let prepared=false;
window.STEER={show(){visible=true;if(!prepared){prepared=true;prep();reset()}if(!raf)raf=requestAnimationFrame(loop)},hide(){visible=false;run=run&&false;if(S&&!S.dead)$('#stGo').textContent='Продолжить'}};
if(!document.getElementById('sim').hidden)STEER.show();
})();
