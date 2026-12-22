/* Штормовой пульт: дневник наблюдений */
(function(){
const SP=window.SP;if(!SP)return;
const {esc,fmt,toast,store,getJSON,WMO,go,norm}=SP;
const $=s=>document.querySelector(s);
const sec=document.getElementById('diary');if(!sec)return;
const APP='https://qfilters-cpu.github.io/stormpult/';
const PLACES=[['Солнечногорск',56.18,36.98],['Москва',55.76,37.62],['Зеленоград',55.99,37.21],['Батуми, у папы',41.64,41.63]];
let list=store.get('diary',[]);
const old=store.get('notes','');
if(!list.length&&old&&old.trim()){list.push({id:'n'+Date.now(),ts:Date.now(),text:old.trim(),place:'',wx:null});store.set('diary',list);store.set('notes','')}
const save=()=>store.set('diary',list);
let draft={place:PLACES[0][0],lat:PLACES[0][1],lon:PLACES[0][2],tag:'',ev:null},flt='all',q='',chartPlace=null;

const css=`#diary .dgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:16px;align-items:start}
@media(max-width:900px){#diary .dgrid{grid-template-columns:minmax(0,1fr)}}
#diary .ent{display:grid;gap:8px}
#diary .ent .top{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline}
#diary .wxc{display:flex;flex-wrap:wrap;gap:6px}
#diary .wxc span{font-size:13px;padding:3px 10px;border-radius:999px;background:var(--panel2);border:1px solid var(--line)}
#diary .evb{border-left:3px solid var(--warn);padding:6px 10px;background:rgba(255,138,61,.08);border-radius:8px;font-size:14px}
#diary .acts{display:flex;flex-wrap:wrap;gap:6px}#diary .acts .btn{min-height:42px;font-size:14px;padding:0 12px}
#diary .feed{display:grid;gap:12px;margin-top:12px}
#diary svg.ch{width:100%;height:auto;display:block;background:#04151b;border:1px solid var(--line);border-radius:14px}
#diary .tagx{display:flex;gap:8px;align-items:center;font-size:14px}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

sec.innerHTML=`<h2 style="font-size:clamp(24px,4vw,34px);margin-bottom:8px">Дневник наблюдений</h2>
<p class="mute" style="margin:0 0 16px;max-width:72ch">Записывай, что видишь: метель за окном, сильный ветер, извержение на глобусе. Пульт сам ставит дату и погоду в этом месте. Со временем получится настоящая метеостанция с графиком. Записи хранятся на этом телефоне.</p>
<div class="dgrid">
 <div class="card" id="dForm">
  <p class="lbl">Новая запись</p>
  <div id="dTag"></div>
  <label class="lbl" for="dText" style="margin-top:8px;display:block">Что заметил?</label>
  <textarea class="inp" id="dText" placeholder="Например: «С утра метель, ветер гудит в проводах. Давление падает.»"></textarea>
  <p class="lbl" style="margin-top:12px">Где</p>
  <div class="row" id="dPlaces" role="group" aria-label="Место наблюдения"></div>
  <label class="tagx" style="margin-top:12px"><input type="checkbox" id="dWx" checked style="width:22px;height:22px"> Добавить погоду в этом месте</label>
  <button class="btn pri" id="dSave" style="margin-top:14px;width:100%">Сохранить запись</button>
 </div>
 <div class="card">
  <div class="row" style="justify-content:space-between;align-items:center"><h3 style="font-size:20px;margin:0">График</h3><select class="inp" id="dChPlace" style="width:auto;min-height:44px" aria-label="Место для графика"></select></div>
  <div id="dChart" style="margin-top:10px"></div>
  <p class="mute" style="font-size:13px;margin:8px 0 0"><span style="color:#ffb347">●</span> температура, °C &nbsp; <span style="color:#6ec6ff">●</span> давление, гПа. Каждая точка — твоя запись с погодой.</p>
 </div>
</div>
<div class="card" style="margin-top:16px">
 <div class="row" style="justify-content:space-between;align-items:center">
  <h3 style="font-size:20px;margin:0" id="dCount">Записи</h3>
  <div class="row" id="dFlt" role="group" aria-label="Фильтр записей"></div>
 </div>
 <input class="inp" id="dQ" placeholder="Поиск по записям: «метель», «Батуми», «вулкан»" style="margin-top:12px" aria-label="Поиск по записям">
 <div class="feed" id="dFeed"></div>
 <div class="row" style="margin-top:16px">
  <button class="btn" id="dShareAll">Поделиться дневником</button>
  <button class="btn" id="dExport">Сохранить копию файлом</button>
  <button class="btn" id="dImport">Загрузить копию</button>
  <input type="file" id="dFile" accept="application/json,.json" hidden>
 </div>
 <p class="mute" style="font-size:13px;margin:8px 0 0">Копия-файл нужна, чтобы записи не пропали при смене телефона или очистке браузера.</p>
</div>`;

const allPlaces=()=>{const p=PLACES.map(x=>x[0]);const w=SP.lastWx;if(w&&!p.includes(w.name))p.push(w.name);if(draft.place&&!p.includes(draft.place))p.push(draft.place);return p};
function coordsOf(name){const p=PLACES.find(x=>x[0]===name);if(p)return [p[1],p[2]];const w=SP.lastWx;if(w&&w.name===name)return [w.lat,w.lon];if(draft.place===name&&draft.lat!=null)return [draft.lat,draft.lon];return null}
function renderForm(){
  $('#dPlaces').innerHTML=allPlaces().map(n=>`<button class="btn" data-pl="${esc(n)}" aria-pressed="${n===draft.place}">${esc(n)}</button>`).join('')+`<button class="btn" data-pl="" aria-pressed="${!draft.place}">Без места</button>`;
  $('#dTag').innerHTML=draft.tag?`<div class="evb"><b>Событие:</b> ${esc(draft.tag)} <button class="btn" id="dTagX" style="min-height:34px;padding:0 10px;margin-left:6px" aria-label="Убрать событие">×</button></div>`:'';
  const x=$('#dTagX');if(x)x.onclick=()=>{draft.tag='';draft.ev=null;renderForm()};
}
$('#dPlaces').onclick=e=>{const b=e.target.closest('[data-pl]');if(!b)return;const n=b.dataset.pl;const c=n?coordsOf(n):null;draft.place=n;draft.lat=c?c[0]:null;draft.lon=c?c[1]:null;renderForm()};

const when=ts=>new Date(ts).toLocaleString('ru-RU',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const sgn=v=>{const r=Math.round(v*10)/10;return (r>0?'+':r<0?'−':'')+fmt(Math.abs(r),1)};
function entText(e){const p=[when(e.ts)+(e.place?' · '+e.place:'')];if(e.wx)p.push(`${sgn(e.wx.t)} °C, ${WMO[e.wx.code]||''}, ветер ${fmt(e.wx.w)} км/ч, давление ${fmt(e.wx.p)} гПа`);if(e.ev)p.push('Событие: '+e.ev.title);if(e.text)p.push(e.text);return p.join('\n')}
function shareLinks(text){const t=encodeURIComponent(text);return {tg:`https://t.me/share/url?url=${encodeURIComponent(APP)}&text=${t}`,wa:`https://wa.me/?text=${encodeURIComponent(text+'\n'+APP)}`}}
async function share(text){if(navigator.share){try{await navigator.share({title:'Дневник «Штормового пульта»',text});return}catch(e){if(e&&e.name==='AbortError')return}}try{await navigator.clipboard.writeText(text);toast('Текст скопирован — вставь его в сообщение.')}catch(e){toast('Не получилось поделиться. Попробуй Telegram или WhatsApp.')}}

function renderFeed(){
  const qq=norm(q);
  let L=[...list].sort((a,b)=>b.ts-a.ts).filter(e=>flt==='all'||(flt==='ev'?!!e.ev||!!e.tag:!e.ev&&!e.tag)).filter(e=>!qq||norm(entText(e)+' '+(e.tag||'')).includes(qq));
  $('#dFlt').innerHTML=[['all','Все'],['ev','С событиями'],['my','Мои наблюдения']].map(([k,t])=>`<button class="btn" data-f="${k}" aria-pressed="${flt===k}" style="min-height:44px">${t}</button>`).join('');
  $('#dCount').textContent=list.length?`Записи: ${list.length}`:'Записи';
  $('#dFeed').innerHTML=L.length?L.map(e=>{const l=shareLinks(entText(e));return `<article class="card ent" style="padding:14px;background:var(--panel2)">
   <div class="top"><b>${esc(when(e.ts))}</b><span class="mute" style="font-size:14px">${esc(e.place||'')}</span></div>
   ${e.wx?`<div class="wxc"><span>${sgn(e.wx.t)} °C</span><span>${esc(WMO[e.wx.code]||'')}</span><span>ветер ${fmt(e.wx.w)} км/ч</span><span>${fmt(e.wx.p)} гПа</span>${e.wx.h!=null?`<span>влажность ${fmt(e.wx.h)}%</span>`:''}</div>`:''}
   ${e.ev||e.tag?`<div class="evb"><b>${esc(e.ev?e.ev.title:e.tag)}</b>${e.ev&&e.ev.lines&&e.ev.lines.length?'<br>'+e.ev.lines.map(x=>esc(x[0])+': '+esc(x[1])).join(' · '):''}</div>`:''}
   ${e.text?`<p style="margin:0;white-space:pre-line">${esc(e.text)}</p>`:''}
   <div class="acts"><button class="btn" data-sh="${e.id}">Поделиться</button><a class="btn" href="${l.tg}" target="_blank" rel="noopener">Telegram</a><a class="btn" href="${l.wa}" target="_blank" rel="noopener">WhatsApp</a><button class="btn" data-del="${e.id}" aria-label="Удалить запись">Удалить</button></div>
  </article>`}).join(''):`<p class="mute" style="margin:0">${list.length?'Ничего не нашлось.':'Пока пусто. Сделай первую запись — например, какая сейчас погода за окном.'}</p>`;
}
$('#dFlt').onclick=e=>{const b=e.target.closest('[data-f]');if(b){flt=b.dataset.f;renderFeed()}};
$('#dQ').addEventListener('input',e=>{q=e.target.value;renderFeed()});
$('#dFeed').onclick=e=>{const s=e.target.closest('[data-sh]'),d=e.target.closest('[data-del]');
  if(s){const x=list.find(z=>z.id===s.dataset.sh);if(x)share(entText(x)+'\n\n'+APP)}
  if(d){if(d.dataset.sure!=='1'){d.dataset.sure='1';d.textContent='Точно удалить?';setTimeout(()=>{if(d.isConnected){d.dataset.sure='';d.textContent='Удалить'}},3000);return}
    list=list.filter(z=>z.id!==d.dataset.del);save();renderFeed();renderChart();toast('Запись удалена')}};

function renderChart(){
  const pts=list.filter(e=>e.wx&&e.place);const places=[...new Set(pts.map(e=>e.place))];
  if(!chartPlace||!places.includes(chartPlace))chartPlace=places[0]||null;
  $('#dChPlace').innerHTML=places.map(p=>`<option${p===chartPlace?' selected':''}>${esc(p)}</option>`).join('');$('#dChPlace').hidden=!places.length;
  const P=pts.filter(e=>e.place===chartPlace).sort((a,b)=>a.ts-b.ts).slice(-40);
  if(P.length<2){$('#dChart').innerHTML=`<p class="mute" style="margin:0">${P.length?'Нужна ещё хотя бы одна запись с погодой в этом месте, и появится линия.':'Сделай пару записей с погодой — здесь появится график, как меняются температура и давление.'}</p>`;return}
  const W=600,H=260,l=46,r=54,t=16,b=34;const x0=P[0].ts,x1=P[P.length-1].ts||x0+1;
  const ts=P.map(e=>e.wx.t),ps=P.map(e=>e.wx.p);let tm=Math.min(...ts),tM=Math.max(...ts),pm=Math.min(...ps),pM=Math.max(...ps);if(tM-tm<4){tm-=2;tM+=2}if(pM-pm<6){pm-=3;pM+=3}
  const X=v=>l+(v-x0)/Math.max(1,x1-x0)*(W-l-r),YT=v=>t+(tM-v)/(tM-tm)*(H-t-b),YP=v=>t+(pM-v)/(pM-pm)*(H-t-b);
  const line=(f,k,c)=>`<polyline points="${P.map(e=>X(e.ts).toFixed(1)+','+f(e.wx[k]).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`+P.map(e=>`<circle cx="${X(e.ts).toFixed(1)}" cy="${f(e.wx[k]).toFixed(1)}" r="4" fill="${c}"/>`).join('');
  const d=ts=>new Date(ts).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
  $('#dChart').innerHTML=`<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="График температуры и давления: ${esc(chartPlace)}">
   ${[0,0.5,1].map(f=>{const y=t+f*(H-t-b);return `<line x1="${l}" x2="${W-r}" y1="${y}" y2="${y}" stroke="#1b3a46"/><text x="${l-6}" y="${y+4}" text-anchor="end" font-size="12" fill="#ffb347">${fmt(tM-f*(tM-tm))}</text><text x="${W-r+6}" y="${y+4}" font-size="12" fill="#6ec6ff">${fmt(pM-f*(pM-pm))}</text>`}).join('')}
   ${line(YP,'p','#6ec6ff')}${line(YT,'t','#ffb347')}
   <text x="${l}" y="${H-10}" font-size="12" fill="#93b7b0">${d(x0)}</text><text x="${W-r}" y="${H-10}" font-size="12" fill="#93b7b0" text-anchor="end">${d(x1)}</text></svg>`;
}
$('#dChPlace').onchange=e=>{chartPlace=e.target.value;renderChart()};

async function snapshot(lat,lon){const d=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,pressure_msl&timezone=auto`,9000);const c=d.current;return {t:c.temperature_2m,h:c.relative_humidity_2m,code:c.weather_code,w:c.wind_speed_10m,p:c.pressure_msl}}
$('#dSave').onclick=async()=>{
  const text=$('#dText').value.trim();if(!text&&!draft.tag){toast('Напиши хотя бы пару слов о том, что заметил.');$('#dText').focus();return}
  const e={id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ts:Date.now(),text,place:draft.place||'',tag:draft.tag||'',ev:draft.ev||null,wx:null};
  const btn=$('#dSave');btn.disabled=true;btn.textContent='Сохраняю…';
  if($('#dWx').checked&&draft.place){const c=draft.lat!=null?[draft.lat,draft.lon]:coordsOf(draft.place);if(c){try{e.wx=await snapshot(c[0],c[1])}catch(err){toast('Погоду добавить не вышло (нет связи), запись сохранена без неё.')}}}
  list.push(e);save();btn.disabled=false;btn.textContent='Сохранить запись';$('#dText').value='';draft.tag='';draft.ev=null;renderForm();renderFeed();renderChart();toast('Записано в дневник');
};
$('#dShareAll').onclick=()=>{if(!list.length){toast('Дневник пока пуст.');return}const L=[...list].sort((a,b)=>b.ts-a.ts).slice(0,8);share('Мой дневник наблюдений («Штормовой пульт»)\n\n'+L.map(entText).join('\n\n')+'\n\n'+APP)};
$('#dExport').onclick=()=>{const blob=new Blob([JSON.stringify({app:'stormpult',v:1,diary:list},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='dnevnik-shtormovoy-pult-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Файл с копией сохранён в загрузки')};
$('#dImport').onclick=()=>$('#dFile').click();
$('#dFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());const arr=Array.isArray(d)?d:d.diary;if(!Array.isArray(arr))throw 0;let n=0;arr.forEach(x=>{if(x&&x.id&&x.ts&&!list.some(z=>z.id===x.id)){list.push(x);n++}});save();renderFeed();renderChart();toast(n?`Добавлено записей: ${n}`:'Новых записей в файле нет')}catch(err){toast('Это не файл дневника пульта.')}e.target.value=''};

window.DIARY={
  show(){renderForm();renderFeed();renderChart()},
  compose(o){o=o||{};if(!o.place&&o.lat!=null&&o.ev)o.place=`Точка ${(+o.lat).toFixed(1)}, ${(+o.lon).toFixed(1)}`;if(o.place){draft.place=o.place;draft.lat=o.lat!=null?o.lat:null;draft.lon=o.lon!=null?o.lon:null;if(draft.lat==null){const c=coordsOf(o.place);if(c){draft.lat=c[0];draft.lon=c[1]}}}
    draft.tag=o.tag||'';draft.ev=o.ev||null;go('diary');setTimeout(()=>{$('#dText').value=o.text||'';$('#dForm').scrollIntoView({behavior:'smooth',block:'start'});$('#dText').focus({preventScroll:true})},60)}
};
})();
if(!document.getElementById('diary').hidden&&window.DIARY)DIARY.show();
