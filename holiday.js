/* Штормовой пульт: праздничные квесты (Новый год и 10 января) */
(function(){
const SP=window.SP;if(!SP)return;
const {esc,store,go,toast}=SP;
const $=s=>document.querySelector(s);
const preview=/[?&]quest=preview/.test(location.search);
const KEY=preview?'hqPreview':'hq';
const now=()=>new Date();
const Q={
 ny:{icon:'🎄',title:'Новогодний квест «Снежный циклон»',from:new Date(2026,11,31,0,0,0),
  hello:'Наступает Новый год! Для тебя приготовлен праздничный квест. Пройди три шага — и откроется новогоднее письмо.',
  steps:[
   {t:'Узнай, какая сейчас погода в Солнечногорске',a:'wx:Солнечногорск',go(){go('radar');setTimeout(()=>SP.weather('Солнечногорск',56.18,36.98),80)}},
   {t:'Найди в Лаборатории полярное сияние',a:'lab:aurora',go(){go('lab');setTimeout(()=>{const b=document.querySelector('[data-lt="aurora"]');if(b)b.click()},200)}},
   {t:'Пройди любой раунд квиза',a:'quiz-round',go(){go('quiz')}}],
  letter:"Артём, с Новым годом!\n\nЭто твой собственный штормовой пульт. Здесь живые шторма и землетрясения со всей планеты, архив великих ураганов, лаборатория стихий и симулятор, в котором можно самому собрать циклон из тёплой воды и ветра.\n\nПусть в новом году у тебя будет попутный ветер, давление только нормальное, а все бури — интересные и на экране.\n\nПапа"},
 bd:{icon:'🎂',title:'Квест «Ураган Артём»',from:new Date(2027,0,10,0,0,0),
  hello:'Сегодня 10 января — день рождения! Над Подмосковьем снова набирает силу ураган твоего имени. Пройди праздничный квест, и откроется секретное послание.',
  steps:[
   {t:'Найди на глобусе золотой маршрут урагана Артём (режим «Архив»)',a:'artem-globe',go(){go('globe');setTimeout(()=>{const b=$('#mArch');if(b&&b.getAttribute('aria-pressed')!=='true')b.click()},300)}},
   {t:'Ответь на секретный вопрос в теме квиза «Шторма и ураганы»',a:'egg',pre:()=>!!(store.get('quizDone',{})['storm:egg']),go(){go('quiz');setTimeout(()=>{const b=document.querySelector('[data-t="storm"]');if(b)b.click()},150)}},
   {t:'Собери в Симуляторе ураган 5-й категории',a:'sim5',go(){go('sim')}}],
  letter:"Артём, с днём рождения!\n\nУраган твоего имени снова набрал силу. Он не берёт энергию из тёплого океана — ему хватает любопытства, упорства и чувства юмора. Метеорологи не могут предсказать его маршрут, но точно знают: он будет интересным.\n\nПусть в новом году жизни всё задуманное получается, рядом будут хорошие люди, а любые шторма проходят стороной или становятся приключением.\n\nЯ тобой горжусь и очень тебя люблю.\n\nПапа"}
};
const S=store.get(KEY,{});
const save=()=>store.set(KEY,S);
const open_=id=>preview||now()>=Q[id].from;
const prog=id=>(S[id]=S[id]||{done:[],seen:false,read:false});
function isDone(id,i){const p=prog(id),s=Q[id].steps[i];return p.done.includes(i)||(s.pre&&s.pre())}
const allDone=id=>Q[id].steps.every((_,i)=>isDone(id,i));
const active=()=>Object.keys(Q).filter(open_);

const css=`.gdot{position:absolute;top:6px;right:6px;width:12px;height:12px;border-radius:50%;background:var(--hot);box-shadow:0 0 0 2px var(--bg)}
#giftBtn{position:relative;border-color:var(--gold)}
.hqo{position:fixed;inset:0;z-index:60;background:rgba(2,8,11,.78);display:flex;align-items:center;justify-content:center;padding:16px}
.hqo .card{max-width:560px;width:100%;max-height:90vh;overflow:auto;border-color:var(--gold);background:linear-gradient(160deg,#211c08,var(--panel) 60%)}
.hqs{display:grid;gap:8px;margin:14px 0}.hqs .st{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--panel2);border:1px solid var(--line)}
.hqs .st .ck{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--line);font-weight:700}
.hqs .st.ok .ck{background:var(--acc);border-color:var(--acc);color:var(--accInk)}
.hqs .st .btn{margin-left:auto;min-height:44px;font-size:14px;padding:0 12px;flex:none}
#hqConf{position:fixed;inset:0;pointer-events:none;z-index:61}`;
const stl=document.createElement('style');stl.textContent=css;document.head.appendChild(stl);

function badge(){const a=active();const b=$('#giftBtn');if(!b)return;b.hidden=!a.length;
  $('#giftDot').hidden=!a.some(id=>!prog(id).read);const cur=a[a.length-1];if(cur){$('#giftTxt').textContent=cur==='bd'?'Квест 10 января':'Новогодний квест'}}
let ov=null;
function close(){if(ov){ov.remove();ov=null}}
function modal(html){close();ov=document.createElement('div');ov.className='hqo';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.innerHTML=`<div class="card">${html}</div>`;document.body.appendChild(ov);ov.addEventListener('click',e=>{if(e.target===ov)close()});const f=ov.querySelector('.btn');if(f)f.focus();return ov}
function hello(id){const q=Q[id];prog(id).seen=true;save();
  modal(`<p style="font-size:44px;margin:0">${q.icon}</p><h2 style="font-size:26px;margin:6px 0 10px">${esc(q.title)}</h2><p style="margin:0">${esc(q.hello)}</p><div class="row" style="margin-top:16px"><button class="btn pri" id="hqGo">Начать квест</button><button class="btn" id="hqLater">Позже</button></div><p class="mute" style="font-size:14px;margin:10px 0 0">Квест всегда можно открыть кнопкой 🎁 вверху.</p>`);
  $('#hqGo').onclick=()=>panel(id);$('#hqLater').onclick=close}
function panel(id){
  const a=active();if(!id)id=a.find(x=>!prog(x).read)||a[a.length-1];if(!id)return;const q=Q[id];const done=allDone(id);
  modal(`${a.length>1?`<div class="row" style="margin-bottom:10px">${a.map(x=>`<button class="btn" data-q="${x}" aria-pressed="${x===id}" style="min-height:44px">${Q[x].icon} ${x==='bd'?'10 января':'Новый год'}</button>`).join('')}</div>`:''}
   <h2 style="font-size:24px;margin:0 0 4px">${q.icon} ${esc(q.title)}</h2>
   <div class="hqs">${q.steps.map((s,i)=>{const ok=isDone(id,i);return `<div class="st${ok?' ok':''}"><span class="ck">${ok?'✓':i+1}</span><span>${esc(s.t)}</span>${ok?'':`<button class="btn" data-go="${i}">Перейти</button>`}</div>`}).join('')}</div>
   ${done?`<button class="btn pri" id="hqRead" style="width:100%">${prog(id).read?'Перечитать письмо':'Открыть письмо'}</button>`:`<p class="mute" style="margin:0">🔒 Письмо откроется, когда будут выполнены все шаги.</p>`}
   <div class="row" style="margin-top:12px"><button class="btn" id="hqClose">Закрыть</button></div>`);
  ov.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>panel(b.dataset.q));
  ov.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{close();q.steps[+b.dataset.go].go()});
  $('#hqClose').onclick=close;const r=$('#hqRead');if(r)r.onclick=()=>letter(id)}
function letter(id){const q=Q[id];prog(id).read=true;save();badge();
  if(id==='bd')SP.ARTEM.letter=q.letter;
  modal(`<p style="font-size:44px;margin:0">${q.icon}</p><div class="letter" style="margin-top:8px;font-size:18px;line-height:1.55">${esc(q.letter)}</div><div class="row" style="margin-top:14px"><button class="btn pri" id="hqClose">Спасибо!</button></div>`);
  $('#hqClose').onclick=close;confetti()}
function confetti(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const c=document.createElement('canvas');c.id='hqConf';document.body.appendChild(c);const x=c.getContext('2d');const W=c.width=innerWidth,H=c.height=innerHeight;
  const cols=['#ffd166','#38e2c6','#ff4d6d','#6ec6ff','#e040fb','#ffffff'];const P=Array.from({length:160},()=>({x:Math.random()*W,y:-20-Math.random()*H*0.6,vx:(Math.random()-0.5)*2,vy:2+Math.random()*3,r:Math.random()*6.28,s:4+Math.random()*5,c:cols[Math.floor(Math.random()*cols.length)]}));
  const t0=performance.now();(function f(t){x.clearRect(0,0,W,H);P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.r+=0.1;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);x.restore()});if(t-t0<5000)requestAnimationFrame(f);else c.remove()})(t0)}
addEventListener('sp:act',e=>{const a=e.detail;active().forEach(id=>{const q=Q[id];q.steps.forEach((s,i)=>{if(s.a===a&&!isDone(id,i)){prog(id).done.push(i);save();const n=q.steps.filter((_,k)=>isDone(id,k)).length;
  toast(n===q.steps.length?`${q.icon} Все шаги квеста выполнены! Нажми 🎁 вверху, чтобы открыть письмо.`:`${q.icon} Шаг квеста выполнен: ${n} из ${q.steps.length}`);badge()}})})});
const gb=$('#giftBtn');if(gb)gb.onclick=()=>panel();
window.HOLIDAY={open(id,check){if(check)return open_(id);if(open_(id))panel(id)},panel};
badge();
const first=active().filter(id=>!prog(id).seen).pop();
if(first)setTimeout(()=>hello(first),900);
/* смена даты, пока приложение открыто (например, в полночь) */
setInterval(()=>{const f=active().filter(id=>!prog(id).seen).pop();badge();if(f&&!ov)hello(f)},60e3);
})();
