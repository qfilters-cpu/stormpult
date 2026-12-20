/* Лаборатория стихий: ураган, вулкан, землетрясение, торнадо (3D), пожар, наводнение, град, цунами, сияние, молния */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=Math.random, PI=Math.PI;
function toast(t){const el=$('#toast');if(!el)return;el.textContent=t;el.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>el.style.display='none',5000)}
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}

/* ---------- стили и разметка ---------- */
const css=`
.labtabs{margin:14px 0;display:grid!important;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:8px}
.labtabs .lt{flex-direction:column;gap:6px;aspect-ratio:1/1;min-height:0;padding:6px;font-size:13px;font-weight:600}
.labtabs .lt svg{width:32px;height:32px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
@media(min-width:900px){.labtabs{grid-template-columns:repeat(10,minmax(0,1fr))}}
.labgrid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px}
@media(max-width:960px){.labgrid{grid-template-columns:minmax(0,1fr)}}
.labstage{position:relative;height:min(70vh,600px);min-height:380px;border-radius:24px;overflow:hidden;border:1px solid var(--line);background:radial-gradient(circle at 50% 35%,#103644 0,#041015 75%);touch-action:none}
html.hc .labstage{background:#000}
#labCanvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}
#labCanvas:active{cursor:grabbing}
#lab2d{position:absolute;inset:0;display:none}
#lab2d svg,#lab2d canvas{width:100%;height:100%;display:block}
#labLabels{position:absolute;inset:0;pointer-events:none}
.l3{position:absolute;transform:translate(-50%,-110%);background:rgba(6,17,23,.86);border:1.5px solid var(--acc);color:var(--ink);border-radius:10px;padding:3px 9px;font:500 13px Onest,system-ui,sans-serif;white-space:nowrap}
.l3::after{content:"";position:absolute;left:50%;bottom:-7px;width:2px;height:7px;background:var(--acc)}
.l3.w{border-color:var(--warn)}.l3.w::after{background:var(--warn)}
.lctl{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:8px;z-index:4}
.lctl .btn{background:rgba(6,20,26,.85)}
.lctl .btn[aria-pressed=true]{background:var(--acc)}
.lhint{position:absolute;left:12px;bottom:12px;right:80px;z-index:4;background:rgba(6,20,26,.86);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:14px}
.lstat{position:absolute;left:12px;top:12px;z-index:4;background:rgba(6,20,26,.86);border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:14px;max-width:60%}
#labSide h3{font-size:22px;margin-bottom:8px}
#labSide ol,#labSide ul{padding-left:20px;margin:8px 0}
#labSide li{margin:6px 0}
.labctl{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.tri text{font:600 15px Onest,sans-serif;fill:var(--ink)}
@media(max-width:600px){.l3{font-size:11px;padding:2px 6px}}
`;
const sec=document.getElementById('lab');
if(!sec)return;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const TOPICS=[
 {id:'hurricane',t:'Ураган',d3:true,layer:'storm'},
 {id:'volcano',t:'Вулкан',d3:true,layer:'volcano'},
 {id:'quake',t:'Землетрясение',d3:true,layer:'quake'},
 {id:'fire',t:'Пожар',layer:'fire'},
 {id:'flood',t:'Наводнение',layer:'flood'},
 {id:'hail',t:'Гроза и град',layer:null},
 {id:'tornado',t:'Торнадо',d3:true,layer:'storm'},
 {id:'tsunami',t:'Цунами',layer:'quake'},
 {id:'aurora',t:'Сияние',layer:null,find:'aurora'},
 {id:'lightning',t:'Молния',layer:null}
];
const LIC={
 hurricane:'<circle cx="12" cy="12" r="2"/><path d="M12 4a8 8 0 0 1 8 8M12 20a8 8 0 0 1-8-8M17 5.5A9 9 0 0 0 6 4M7 18.5A9 9 0 0 0 18 20"/>',
 volcano:'<path d="M3 20h18L15 9h-6Z"/><path d="M9 9l1.5-2h3L15 9M11 5c0-1.5 1-2 2-2M13 4c1 0 2 .5 2 1.5"/>',
 quake:'<path d="M2 12h3l2-5 3 10 3-12 3 9 2-2h4"/>',
 fire:'<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 2-2 2-3 2 2 2 5 2 7 0 3-2 6-6 6Z"/>',
 flood:'<path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2.5-1.5 4.5-1.5S19 15 21 15M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2.5-1.5 4.5-1.5S19 19 21 19"/><path d="M8 11V6l4-3 4 3v5"/>',
 hail:'<path d="M7 14a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 7a3.5 3.5 0 0 1 0 7Z"/><circle cx="8" cy="18" r="1.3"/><circle cx="12" cy="20" r="1.3"/><circle cx="16" cy="18" r="1.3"/>',
 tornado:'<path d="M3 4h18M5 8h14M7 12h9M9 16h5M11 20h2"/>',
 tsunami:'<path d="M2 18c3 0 4-2 6-2s3 2 6 2 5-2 8-2"/><path d="M3 13c0-5 4-8 9-8 2 0 4 .5 5 2-3-1-6 0-6 3 0 2 2 3 4 3"/>',
 aurora:'<path d="M3 20c2-6 4-12 6-14M8 20c1-5 3-10 6-13M13 20c1-4 3-8 7-11"/><path d="M2 21h20"/>',
 lightning:'<path d="M13 2 5 13h6l-1 9 8-12h-6Z"/>'};
const INFO={
 hurricane:{title:'Как устроен ураган',
  intro:'Ураган — огромный тепловой насос. Внизу тёплый влажный воздух со всего океана стекается к центру, в стене глаза взлетает на 15 км, а наверху растекается обратно. Включи «Разрез», чтобы заглянуть внутрь.',
  steps:['Тёплая вода (от 26,5 °C) испаряется, и воздух над ней насыщается паром.','Влажный воздух стекается к центру по спирали у самой поверхности — оранжевые частицы.','В стене глаза он взлетает вверх (жёлтые), пар конденсируется, и выделяется тепло. Это главное топливо урагана.','Наверху холодный сухой воздух растекается от центра (голубые) и закручивается в обратную сторону.','В самом глазе воздух медленно опускается и нагревается, облака тают — там тихо.'],
  facts:['За сутки ураган выделяет столько тепла, что это в сотни раз больше всей электроэнергии, которую вырабатывают электростанции мира.','Облака в стене глаза поднимаются до 15 км — выше, чем летают пассажирские самолёты.','Спиральные полосы дождя тянутся на сотни километров. Между ними бывают почти спокойные промежутки.','Если смотреть сверху, в Северном полушарии ураган крутится против часовой стрелки, а наверху отток уходит по часовой.']},
 volcano:{title:'Как устроен вулкан',
  intro:'Под вулканом на глубине нескольких километров лежит магматический очаг. Когда давление газов в магме становится больше, чем может выдержать порода сверху, магма прорывается по жерлу. Переключай типы вулканов: они извергаются совсем по-разному.',
  steps:['Глубоко под землёй порода плавится и собирается в магматический очаг.','Магма легче окружающей породы и медленно поднимается вверх.','В ней растворены газы — как углекислый газ в газировке. Чем ближе к поверхности, тем сильнее они рвутся наружу.','Вязкая магма держит газы, пока не взорвётся: так рождается пепловая колонна стратовулкана.','Жидкая базальтовая магма отпускает газы спокойно и течёт рекой — так растут щитовые вулканы.'],
  facts:['Конус стратовулкана — это слоёный пирог из пепла и застывшей лавы, накопленный за тысячи извержений. Его видно в разрезе.','Мауна-Кеа на Гавайях, если считать от подножия на дне океана, выше Эвереста — около 10 км.','Самый высокий вулкан в Солнечной системе — Олимп на Марсе, почти 22 км.','После извержения Тамбора в 1815 году пепел закрыл солнце, и 1816-й назвали «годом без лета».','Ключевская Сопка на Камчатке — самый высокий действующий вулкан Евразии, около 4,75 км.']},
 quake:{title:'Как случается землетрясение',
  intro:'Две плиты земной коры трутся друг о друга, но зацепились. Напряжение копится годами, пока порода не лопнет. Нажми «Землетрясение!» и посмотри на дорогу, пересекающую разлом.',
  steps:['Плиты движутся навстречу или вдоль друг друга — на несколько сантиметров в год.','На разломе они сцеплены, и порода изгибается, как сжатая пружина.','В очаге (гипоцентре) порода лопается, и плиты за секунды сдвигаются на сантиметры или метры.','От очага бегут волны. P-волны быстрые и приходят первыми, S-волны медленнее, зато трясут сильнее.','Точка на поверхности прямо над очагом называется эпицентром.'],
  facts:['Каждая ступень магнитуды — это примерно в 32 раза больше энергии. M7 мощнее M5 примерно в 1000 раз.','P-волны в земной коре бегут около 6 км/с, S-волны около 3,5 км/с. Умножь разницу в секундах на 8 и получишь расстояние до очага в километрах.','Плиты двигаются со скоростью роста ногтей — несколько сантиметров в год.','Самое сильное землетрясение за историю наблюдений — Чили, 1960 год, магнитуда 9,5.','В среднем на Земле бывает около 15 землетрясений магнитудой 7 и больше за год.']},
 fire:{title:'Почему распространяется пожар',
  intro:'Огню нужны три вещи сразу: топливо, кислород и жар. Это «огненный треугольник». Подожги лес и попробуй изменить ветер, склон и влажность. Можно нажать прямо на карту, чтобы поджечь в другом месте.',
  steps:['Искра или молния нагревает сухую траву до температуры воспламенения.','Пламя подогревает соседнее топливо, и оно тоже загорается.','Ветер приносит свежий кислород и наклоняет пламя к новой траве.','Вверх по склону огонь бежит быстрее: пламя заранее сушит и греет траву выше себя.','Влажная растительность сначала тратит жар на испарение воды, поэтому горит хуже.'],
  facts:['Убери любую сторону треугольника — и огонь погаснет. Поэтому пожарные делают просеки (убирают топливо) и льют воду (убирают жар).','Каждые 10° крутизны склона примерно удваивают скорость огня вверх по склону.','Ветер переносит горящие угольки на сотни метров, и новые очаги вспыхивают впереди фронта.','Большие пожары создают свою погоду: огромные дымовые облака, в которых даже бывают молнии.','NASA замечает пожары со спутников по инфракрасному излучению — так они попадают на глобус.']},
 flood:{title:'Откуда берётся наводнение',
  intro:'Река переполняется, когда воды приходит больше, чем русло успевает унести. Выбери сценарий и посмотри, что станет с домами в пойме и на холме. Переключи «Лес» и «Город»: от этого зависит, сколько воды впитается.',
  steps:['Вода приходит с дождём, тающим снегом или с моря.','Часть впитывается в почву. Лес работает как губка, асфальт не впитывает почти ничего.','Остальное стекает в реку, и уровень поднимается.','Когда вода выходит из русла, она заливает пойму — низкую ровную долину вдоль реки.','Дома на возвышенности остаются сухими, поэтому строиться в пойме опасно.'],
  facts:['Всего 15 см быстро текущей воды могут сбить с ног взрослого, а 60 см — унести машину. Никогда не заходи в поток.','Весеннее половодье от таяния снега — обычное дело для рек России: уровень может подняться на несколько метров.','Ливневый паводок опаснее: вода поднимается за минуты и часы, а не за дни.','Штормовой нагон при урагане — это тоже наводнение, только вода приходит с моря.']},
 tornado:{title:'Как рождается торнадо',
  intro:'Торнадо — самый быстрый ветер на Земле, но маленький: воронка обычно шириной от десятков до сотен метров. Он опускается из особого грозового облака — суперячейки, которое само медленно вращается.',
  steps:['Тёплый влажный воздух у земли и холодный сухой наверху — атмосфера становится неустойчивой, как пружина.','Ветер внизу и на высоте дует с разной скоростью и в разные стороны, и воздух закручивается горизонтальным валом.','Мощный восходящий поток грозы поднимает этот вал и ставит вертикально — облако начинает вращаться. Это мезоциклон.','Вращение сжимается и ускоряется, как фигуристка, прижавшая руки, и из облака опускается воронка.','Когда воронка касается земли, это уже торнадо. Он поднимает облако обломков и пыли.'],
  facts:['Силу торнадо оценивают по шкале Фудзиты (EF0–EF5) — по разрушениям, потому что приборы редко переживают встречу с воронкой.','Больше всего торнадо в США, на Великих равнинах. Это место называют «Аллеей торнадо».','Торнадо бывают и в России: в 1984 году под Ивановом прошли сильнейшие смерчи в истории страны.','Над водой торнадо называют смерчем. Летом их нередко видно у побережья Чёрного моря, в том числе у Сочи и Батуми.','Радар видит торнадо по «крючку» на краю грозы и по ветру, который в соседних точках дует в противоположные стороны.']},
 tsunami:{title:'Как идёт цунами',
  intro:'Цунами — волна, которая захватывает всю толщу океана от дна до поверхности. Её рождает землетрясение под водой, оползень или извержение. Посмотри, как она мчится через океан и вырастает у берега.',
  steps:['Под дном океана плиты резко сдвигаются, и участок дна подскакивает на метры вверх.','Над ним поднимается вся вода — на поверхности появляется пологий холм шириной в сотню километров.','Холм расползается волнами. В открытом океане они бегут со скоростью около 700–800 км/ч, но высотой меньше метра.','У берега глубина падает, волна тормозит, задние части нагоняют передние — и она растёт в высоту.','Часто перед волной море отступает от берега. Это сигнал: нужно сразу уходить повыше.'],
  facts:['Скорость цунами зависит только от глубины: на 4 км глубины — как у пассажирского самолёта.','Цунами 2004 года в Индийском океане за 7 часов дошло до Африки.','В 1952 году цунами разрушило город Северо-Курильск на Курилах. После этого в СССР создали службу предупреждения о цунами.','Цунами — это серия волн с промежутками в 10–60 минут. Первая часто не самая большая.','Японское слово «цунами» значит «волна в гавани»: рыбаки в море её не замечали, а на берегу находили разрушения.']},
 aurora:{title:'Откуда берётся полярное сияние',
  intro:'Солнце всё время выдувает поток заряженных частиц — солнечный ветер. Магнитное поле Земли ловит их и направляет к полюсам. Там они врезаются в воздух на высоте 100–300 км и заставляют его светиться.',
  steps:['На Солнце происходит вспышка или выброс плазмы, и в сторону Земли летит облако частиц.','Через 1–3 дня оно долетает и раскачивает магнитное поле Земли — начинается магнитная буря.','Частицы скользят вдоль линий магнитного поля к полярным районам.','Они сталкиваются с атомами кислорода и азота, а те отдают энергию светом: зелёным и красным — кислород, синим и фиолетовым — азот.','Чем сильнее буря (индекс Kp), тем шире овал сияния и тем южнее его видно.'],
  facts:['Индекс Kp от 0 до 9 показывает силу магнитной бури. При Kp 7–8 сияние бывает видно даже под Москвой.','В мае и октябре 2024 года сильные бури показали сияние в Москве и даже на юге России.','Зелёный цвет даёт кислород на высоте около 100–150 км, красный — кислород выше 200 км.','Камера телефона видит сияние ярче, чем глаз: попробуй снять северную часть неба при Kp от 6.','Сияние бывает и на других планетах: на Юпитере и Сатурне оно огромное.']},
 lightning:{title:'Как работает молния',
  intro:'В грозовом облаке ледяные крупинки и градинки трутся и сталкиваются, и облако заряжается, как гигантская батарейка: низ отрицательно, верх положительно. Когда напряжение становится слишком большим, проскакивает искра длиной в километры.',
  steps:['Восходящие потоки поднимают капли и лёд. При столкновениях лёгкие кристаллики уносят вверх плюс, а тяжёлая крупа — минус вниз.','Между облаком и землёй накапливается напряжение в сотни миллионов вольт.','Из облака вниз ступеньками ползёт слабый «лидер», а навстречу ему с высоких предметов тянутся искры.','Когда они встречаются, по каналу проходит главный удар — ток в десятки тысяч ампер.','Воздух в канале за миг нагревается до 30 000 °C и взрывообразно расширяется. Этот хлопок мы слышим как гром.'],
  facts:['Свет молнии приходит мгновенно, а звук идёт около 3 секунд на километр. Посчитай секунды и раздели на 3 — получишь расстояние в км.','Правило 30/30: если гром пришёл меньше чем через 30 секунд, пора в укрытие. Выходить можно через 30 минут после последнего грома.','На Земле бьёт около 40–50 молний каждую секунду.','Молния может ударить в одно место дважды: в Останкинскую башню она попадает десятки раз в год.','Больше всего гроз над озером Маракайбо в Венесуэле: там молнии сверкают почти каждую ночь.']},
 hail:{title:'Как растёт градина',
  intro:'В грозовом облаке мощный восходящий поток подбрасывает ледяные крупинки вверх и вниз. Каждый круг добавляет новый слой льда. Сделай поток сильнее — и градина вырастет больше, прежде чем упадёт.',
  steps:['Летом тёплый влажный воздух поднимается, и вырастает высокое грозовое облако.','Наверху холоднее нуля даже летом, и капли превращаются в ледяные крупинки.','Восходящий поток снова и снова подбрасывает крупинку через слой переохлаждённых капель.','Капли намерзают на неё слоями, как кольца у дерева. Это видно на разрезе градины.','Когда градина становится слишком тяжёлой и поток больше не может её держать, она падает.'],
  facts:['Чтобы удержать градину размером с мяч для гольфа, восходящий поток должен дуть вверх примерно со скоростью 90 км/ч.','Самая большая официально измеренная градина — 20 см в диаметре, она выпала в Южной Дакоте (США) в 2010 году.','Если разрезать крупную градину, видно чередование прозрачных и белых слоёв: белые намерзали быстро и захватили пузырьки воздуха.','Молния нагревает воздух до 30 000 °C — в пять раз горячее поверхности Солнца.']}
};

sec.innerHTML=`<h2 style="font-size:clamp(24px,4vw,34px);margin-bottom:8px">Лаборатория стихий</h2>
<p class="mute" style="margin:0;max-width:72ch">Как устроены и почему случаются ураганы, торнадо, извержения, землетрясения, цунами, пожары, наводнения, град, молнии и полярное сияние. Ураган, вулкан, землетрясение и торнадо — объёмные модели: их можно крутить пальцем или мышкой и приближать. Модели упрощены, а высота для наглядности увеличена.</p>
<div class="labtabs row" id="labTabs" role="group" aria-label="Темы лаборатории">${TOPICS.map(t=>`<button class="btn lt" data-lt="${t.id}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">${LIC[t.id]}</svg><span>${t.t}</span></button>`).join('')}</div>
<div class="labgrid">
 <div class="labstage" id="labStage">
  <canvas id="labCanvas" aria-label="Трёхмерная модель. Описание есть рядом."></canvas>
  <div id="lab2d"></div>
  <div id="labLabels" aria-hidden="true"></div>
  <div class="lstat" id="labStat" hidden></div>
  <div class="lctl" id="labCam" role="group" aria-label="Камера">
   <button class="btn sq" id="lzIn" aria-label="Приблизить">+</button>
   <button class="btn sq" id="lzOut" aria-label="Отдалить">−</button>
   <button class="btn sq" id="lzReset" aria-label="Сброс вида"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button>
   <button class="btn sq" id="lzRot" aria-label="Автоповорот" aria-pressed="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg></button>
  </div>
  <div class="lhint" id="labHint">Загружаю 3D…</div>
 </div>
 <div class="card" id="labSide" aria-live="polite"></div>
</div>`;

/* ---------- общий 3D-движок ---------- */
let simOpt=null;
let T=null,R=null,cam=null,cur=null,curId=null,visible=false,raf=0,last=0,t0=0,threeFail=false;
const orb={th:0.5,ph:1.05,r:22,tr:22,target:[0,1,0],auto:true,shake:0};
const canvas=$('#labCanvas'),stage=$('#labStage'),labelsEl=$('#labLabels');
async function ensureThree(){
  if(T)return true;if(threeFail)return false;
  try{const c=document.createElement('canvas');if(!(c.getContext('webgl2')||c.getContext('webgl')))throw 0;
    if(!window.THREE)await loadScript('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js');
    T=window.THREE;if(!T)throw 0;
    R=new T.WebGLRenderer({canvas,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.localClippingEnabled=true;
    cam=new T.PerspectiveCamera(45,1,0.1,400);
    new ResizeObserver(size).observe(stage);size();bindOrbit();return true;
  }catch(e){threeFail=true;return false}
}
function size(){if(!R)return;const w=stage.clientWidth,h=stage.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function placeCam(){const s=orb.shake>0?(rnd()-0.5)*orb.shake:0;const [tx,ty,tz]=orb.target;
  cam.position.set(tx+orb.r*Math.sin(orb.ph)*Math.sin(orb.th)+s,ty+orb.r*Math.cos(orb.ph)+s*0.6,tz+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));cam.lookAt(tx,ty,tz)}
function bindOrbit(){
  const pts=new Map();let pd=0;
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const a=[...pts.values()];pd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}setAuto(false)});
  canvas.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);
    if(pts.size===1){orb.th-=(e.clientX-p[0])*0.008;orb.ph=Math.min(cur?.phMax||1.5,Math.max(0.12,orb.ph-(e.clientY-p[1])*0.006))}
    pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){const a=[...pts.values()];const d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd)orb.tr=clampR(orb.tr*pd/d);pd=d}});
  const up=e=>{pts.delete(e.pointerId);pd=0};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();orb.tr=clampR(orb.tr*(e.deltaY>0?1.1:0.9))},{passive:false});
}
const clampR=r=>Math.min(cur?.rMax||45,Math.max(cur?.rMin||6,r));
function setAuto(v){orb.auto=v;$('#lzRot').setAttribute('aria-pressed',v)}
$('#lzIn').onclick=()=>{orb.tr=clampR(orb.tr*0.75)};
$('#lzOut').onclick=()=>{orb.tr=clampR(orb.tr/0.75)};
$('#lzReset').onclick=()=>{if(cur)Object.assign(orb,{th:cur.view.th,ph:cur.view.ph,tr:cur.view.r,target:cur.view.target.slice()})};
$('#lzRot').onclick=()=>setAuto(!orb.auto);

let labelEls=[];
function makeLabels(list){labelsEl.innerHTML='';labelEls=list.map(l=>{const d=document.createElement('div');d.className='l3'+(l.warm?' w':'');d.textContent=l.t;labelsEl.appendChild(d);return d})}
function drawLabels(){if(!cur||!cur.labels)return;const w=stage.clientWidth,h=stage.clientHeight;const v=new T.Vector3();
  cur.labels.forEach((l,i)=>{const el=labelEls[i];const show=!l.when||l.when();const p=typeof l.p==='function'?l.p():l.p;
    if(!show||!p){el.style.display='none';return}v.set(p[0],p[1],p[2]).project(cam);
    if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1){el.style.display='none';return}
    el.style.display='block';el.style.left=((v.x+1)/2*w)+'px';el.style.top=((1-v.y)/2*h)+'px'})}
function loop(now){
  raf=requestAnimationFrame(loop);if(!visible||!cur||!cur.scene)return;
  const dt=Math.min(0.05,(now-(last||now))/1000);last=now;const t=(now-t0)/1000;
  if(orb.auto)orb.th+=dt*0.12;orb.r+=(orb.tr-orb.r)*Math.min(1,dt*6);orb.shake=Math.max(0,orb.shake-dt*1.2);
  cur.update&&cur.update(dt,t);placeCam();R.render(cur.scene,cam);drawLabels();
}
function sprite(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.4,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const tx=new T.CanvasTexture(c);return tx}
function pointsObj(n,size,opacity,clip){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));
  const m=new T.PointsMaterial({size,map:sprite(),transparent:true,opacity,depthWrite:false,vertexColors:true,sizeAttenuation:true});if(clip)m.clippingPlanes=clip;return new T.Points(g,m)}
function lights(s,warm){s.add(new T.AmbientLight(0xffffff,0.75));const d=new T.DirectionalLight(warm?0xffe6c8:0xffffff,1.1);d.position.set(6,12,9);s.add(d)}
const hex=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]};

/* ---------- 3D: ураган ---------- */
function buildHurricane(o){
  o=o||{st:5,hemi:'N'};const SG=o.st,hs=[0.45,0.55,0.7,0.85,1,1][SG],eyeOn=SG>=3,eyeR=SG>=5?1.0:SG===4?1.2:1.45;
  const s=new T.Scene();lights(s);
  const cut=new T.Plane(new T.Vector3(0,0,-1),0);const st={cut:false,flow:true,clip:[]};
  const ocean=new T.Mesh(new T.CircleGeometry(15,72),new T.MeshStandardMaterial({color:0x0b4f6c,roughness:.55,metalness:.15}));ocean.rotation.x=-PI/2;s.add(ocean);
  const ring=new T.Mesh(new T.RingGeometry(14.7,15,72),new T.MeshBasicMaterial({color:0x38e2c6,transparent:true,opacity:.4}));ring.rotation.x=-PI/2;ring.position.y=0.01;s.add(ring);
  const N=9000,clouds=pointsObj(N,0.62,0.5,[]);const P=clouds.geometry.attributes.position.array,C=clouds.geometry.attributes.color.array;
  for(let i=0;i<N;i++){let r,th,y,b;const k=rnd();
    if(SG===0){const c=i%5,ca=c*1.3+0.4,cr=2.5+c*1.4;r=Math.sqrt(rnd())*2.2;th=rnd()*2*PI;const px=cr*Math.cos(ca)+r*Math.cos(th),pz=cr*Math.sin(ca)+r*Math.sin(th);r=Math.hypot(px,pz);th=Math.atan2(pz,px);y=0.3+rnd()*1.6;b=0.85}
    else if(k<0.24){r=(eyeOn?eyeR:0.05)+rnd()*(eyeOn?0.75:1.8);th=rnd()*2*PI;y=rnd()**0.8*3.1;b=0.97}
    else if(k<0.72){const arm=i%(SG<=1?2:4),sN=rnd();th=arm*2*PI/(SG<=1?2:4)-sN*(SG<=2?1.4:2.4)*PI+(rnd()-0.5)*(SG<=2?0.9:0.4);r=1.9+sN*8.6+(rnd()-0.5)*0.9;y=0.25+rnd()*(2.1*(1-sN)+0.45);b=0.82}
    else{r=(eyeOn?eyeR:0.1)+Math.sqrt(rnd())*6.2;th=rnd()*2*PI;y=2.75+rnd()*0.45-r*0.04;b=1}
    if(SG<5)y*=hs;
    P[i*3]=r*Math.cos(th);P[i*3+1]=y;P[i*3+2]=r*Math.sin(th);const v=b*(0.82+0.18*rnd());C[i*3]=v;C[i*3+1]=v;C[i*3+2]=Math.min(1,v*1.04)}
  const cg=new T.Group();cg.add(clouds);s.add(cg);const sgn=o.hemi==='S'?-1:1;cg.scale.z=-sgn;
  const F=900,flow=pointsObj(F,0.32,0.95,null);const FP=flow.geometry.attributes.position.array,FC=flow.geometry.attributes.color.array;
  const fu=Float32Array.from({length:F},()=>rnd()),fa=Float32Array.from({length:F},()=>rnd()*2*PI),fy=Float32Array.from({length:F},()=>rnd());
  const cIn=hex('#ff9a4d'),cUp=hex('#ffe27a'),cOut=hex('#7fdcff'),cEye=hex('#b7e6ff');
  s.add(flow);flow.scale.z=-sgn;flow.visible=SG>0;st.flow=SG>0;
  function setFlow(i,dt){let u=(fu[i]+=dt*0.045);if(u>=1)u=fu[i]=u-1;const a=fa[i];let r,th,y,c;
    if(i<80){const yy=3-((fy[i]+u*2)%1)*3;r=0.55*Math.sqrt((i%10)/10+0.05);th=a;y=yy;c=cEye}
    else if(u<0.45){const q=u/0.45;r=10.8-9.2*q;th=a+q*2.2*PI;y=0.14+0.05*fy[i];c=cIn}
    else if(u<0.62){const q=(u-0.45)/0.17;r=1.55+0.2*q;th=a+2.2*PI+q;y=0.15+q*3.0;c=cUp}
    else{const q=(u-0.62)/0.38;r=1.75+9.6*q;th=a+2.2*PI+1-q*1.2*PI;y=3.2+0.2*q;c=cOut}
    FP[i*3]=r*Math.cos(th);FP[i*3+1]=y;FP[i*3+2]=r*Math.sin(th);FC[i*3]=c[0];FC[i*3+1]=c[1];FC[i*3+2]=c[2]}
  for(let i=0;i<F;i++)setFlow(i,0);
  function applyCut(){clouds.material.clippingPlanes=st.cut?[cut]:[];clouds.material.needsUpdate=true}
  return {scene:s,view:{th:0.55,ph:1.0,r:31,target:[0,1.2,0]},rMin:7,rMax:45,phMax:1.5,
    hint:o.sim?['Из симулятора: облака без вращения — шторм не родился.','Из симулятора: тропическая депрессия, облака только начинают закручиваться.','Из симулятора: тропический шторм, глаза пока нет.','Из симулятора: ураган 1–2 категории.','Из симулятора: сильный ураган 3–4 категории.','Из симулятора: ураган 5 категории.'][SG]+(o.hemi==='S'?' Южное полушарие — крутится по часовой.':''):'Крути модель пальцем или мышкой. Высота урагана увеличена в 10 раз, иначе он был бы тонким, как блин.',
    controls:[{t:'Разрез',get:()=>st.cut,set:v=>{st.cut=v;applyCut()}},{t:'Потоки воздуха',get:()=>st.flow,set:v=>{st.flow=v;flow.visible=v}}],
    labels:[{t:'Глаз — здесь тихо',p:[0,0.6,0],when:()=>eyeOn},{t:'Стена глаза: самый сильный ветер',p:[1.4,2.4,0.2],warm:1},{t:'Спиральные полосы дождя',p:[5.5,1.1,4.5]},
      {t:'Облачная крышка',p:[-3.5,3.4,-2.5],when:()=>!st.cut},{t:'Тёплый влажный воздух стекается к центру',p:[9.5,0.25,-3.5],warm:1,when:()=>st.flow},
      {t:'Наверху холодный воздух уходит от центра',p:[-8,3.6,4],when:()=>st.flow},{t:'В глазе воздух опускается',p:[0,2.9,0.3],when:()=>st.flow&&st.cut}],
    update(dt){cg.rotation.y+=dt*(0.06+0.024*SG)*sgn;if(st.flow){for(let i=0;i<F;i++)setFlow(i,dt);flow.geometry.attributes.position.needsUpdate=true}}};
}

/* ---------- 3D: вулкан ---------- */
const PROF={strato:[[0.01,3.3],[0.35,3.35],[0.7,3.95],[1.05,3.75],[2.0,2.6],[3.2,1.6],[4.6,0.8],[6.2,0.25],[8,0.02]],
            shield:[[0.01,1.25],[0.3,1.3],[0.6,1.52],[1.4,1.42],[3,1.05],[4.8,0.6],[6.5,0.25],[8,0.02]]};
function profY(pr,r){if(r<=pr[0][0])return pr[0][1];for(let i=1;i<pr.length;i++){if(r<=pr[i][0]){const a=pr[i-1],b=pr[i];return a[1]+(b[1]-a[1])*(r-a[0])/(b[0]-a[0])}}return 0}
function sectionTex(kind){
  const W=1024,H=540,X0=-9,X1=9,Y0=-4.5,Y1=6;const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const px=v=>(v-X0)/(X1-X0)*W,py=v=>(Y1-v)/(Y1-Y0)*H;const pr=PROF[kind];
  for(let i=0;i<9;i++){x.fillStyle=i%2?'#5b4636':'#6e5844';x.fillRect(0,py(-i*0.5),W,py(-(i+1)*0.5)-py(-i*0.5)+1)}
  const layers=kind==='strato'?14:9;
  for(let L=0;L<layers;L++){const k=1-L/layers*0.92;x.beginPath();x.moveTo(px(-8),py(0));
    for(let i=pr.length-1;i>=0;i--){const [r,y]=pr[i];x.lineTo(px(-r),py(y*k))}for(let i=0;i<pr.length;i++){const [r,y]=pr[i];x.lineTo(px(r),py(y*k))}
    x.closePath();x.fillStyle=kind==='strato'?(L%2?'#8a7a69':'#4b3b33'):(L%2?'#3c3433':'#2f2928');x.fill()}
  const top=pr[0][1];
  const g=x.createRadialGradient(px(0),py(-2.7),5,px(0),py(-2.7),150);g.addColorStop(0,'#ffd27a');g.addColorStop(0.4,'#ff6a1f');g.addColorStop(1,'#8a1a05');
  x.fillStyle=g;x.beginPath();x.ellipse(px(0),py(-2.7),px(2.2)-px(0),py(-2.7)-py(-2.0),0,0,7);x.fill();
  const cw=kind==='strato'?0.22:0.3;const g2=x.createLinearGradient(0,py(top),0,py(-2.1));g2.addColorStop(0,'#ffb347');g2.addColorStop(1,'#ff4d1a');
  x.fillStyle=g2;x.beginPath();x.moveTo(px(-cw),py(-2.1));x.quadraticCurveTo(px(-cw*1.6),py(top*0.4),px(-cw),py(top));x.lineTo(px(cw),py(top));x.quadraticCurveTo(px(cw*1.6),py(top*0.4),px(cw),py(-2.1));x.closePath();x.fill();
  x.fillStyle='#ff7b39';[[-1.4,0.6],[1.2,1.0],[-0.6,-0.9],[0.9,-1.4]].forEach(([a,b])=>{if(kind==='strato'||b<0.4){x.fillRect(px(Math.min(0,a)),py(b),Math.abs(px(a)-px(0)),5)}});
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return {tx,w:X1-X0,h:Y1-Y0,cy:(Y1+Y0)/2};
}
function buildVolcano(){
  const s=new T.Scene();lights(s,true);const st={cut:true,erupt:true,kind:'strato'};const cut=new T.Plane(new T.Vector3(0,0,-1),0.0);
  const root=new T.Group();s.add(root);let parts={};
  const glow=new T.PointLight(0xff7a2a,0,30);s.add(glow);
  function build(){
    root.clear();const pr=PROF[st.kind];const clip=st.cut?[cut]:[];
    const cone=new T.Mesh(new T.LatheGeometry(pr.map(p=>new T.Vector2(p[0],p[1])),120),new T.MeshStandardMaterial({color:st.kind==='strato'?0x76655a:0x3e3634,roughness:.95,flatShading:true,side:T.DoubleSide,clippingPlanes:clip}));root.add(cone);
    const snow=st.kind==='strato'?new T.Mesh(new T.LatheGeometry(pr.slice(0,4).map(p=>new T.Vector2(p[0]*1.003,p[1]+0.01)),120),new T.MeshStandardMaterial({color:0xf2f5f7,roughness:.8,side:T.DoubleSide,clippingPlanes:clip})):null;if(snow)root.add(snow);
    const groundGeo=new T.BoxGeometry(18,4.5,18);const ground=new T.Mesh(groundGeo,[0,0,0,0,0,0].map((_,i)=>new T.MeshStandardMaterial({color:i===2?0x3b5a34:0x5b4636,roughness:1,clippingPlanes:clip})));ground.position.y=-2.25;root.add(ground);
    const hole=new T.Mesh(new T.CircleGeometry(7.95,96),new T.MeshStandardMaterial({color:st.kind==='strato'?0x6d5d52:0x3a3331,roughness:1,clippingPlanes:clip}));hole.rotation.x=-PI/2;hole.position.y=0.005;root.add(hole);
    const sec=sectionTex(st.kind);const plane=new T.Mesh(new T.PlaneGeometry(sec.w,sec.h),new T.MeshBasicMaterial({map:sec.tx,side:T.DoubleSide}));plane.position.set(0,sec.cy,0.002);plane.visible=st.cut;
    root.add(plane);
    /* обрезать текстуру по форме: верх над профилем прозрачный */
    const ctx=sec.tx.image.getContext('2d');const W=sec.tx.image.width,H=sec.tx.image.height;ctx.globalCompositeOperation='destination-out';ctx.beginPath();
    const px=v=>(v+9)/18*W,py=v=>(6-v)/10.5*H;ctx.moveTo(0,0);ctx.lineTo(0,py(0));ctx.lineTo(px(-8),py(0));for(let i=pr.length-1;i>=0;i--)ctx.lineTo(px(-pr[i][0]),py(pr[i][1]));
    for(let i=0;i<pr.length;i++)ctx.lineTo(px(pr[i][0]),py(pr[i][1]));ctx.lineTo(px(8),py(0));ctx.lineTo(W,py(0));ctx.lineTo(W,0);ctx.closePath();ctx.fill();
    ctx.globalCompositeOperation='source-over';sec.tx.needsUpdate=true;plane.material.transparent=true;
    /* извержение */
    const A=st.kind==='strato'?2600:0,ash=A?pointsObj(A,0.9,0.55,null):null;const B=st.kind==='strato'?90:450,bombs=pointsObj(B,st.kind==='strato'?0.28:0.22,1,null);
    const Lf=st.kind==='shield'?900:0,lava=Lf?pointsObj(Lf,0.32,0.95,null):null;
    [ash,bombs,lava].forEach(o=>o&&root.add(o));
    const au=Float32Array.from({length:A},()=>rnd()),aa=Float32Array.from({length:A},()=>rnd()*2*PI),ar=Float32Array.from({length:A},()=>rnd());
    const bv=new Float32Array(B*4);const resetB=i=>{const top=pr[0][1]+0.1;const a=rnd()*2*PI,h=st.kind==='strato'?(1.5+rnd()*3):(0.6+rnd()*1.2),sp=st.kind==='strato'?(0.4+rnd()*1.2):(0.15+rnd()*0.35);
      bv[i*4]=Math.cos(a)*sp;bv[i*4+1]=Math.sqrt(2*9.8*h)*0.5;bv[i*4+2]=Math.sin(a)*sp;bv[i*4+3]=0;const p=bombs.geometry.attributes.position.array;p[i*3]=0;p[i*3+1]=top;p[i*3+2]=0};
    for(let i=0;i<B;i++){resetB(i);bv[i*4+3]=rnd()*3}
    const lu=Float32Array.from({length:Lf},()=>rnd()),la=Float32Array.from({length:Lf},(_,i)=>[0.4,1.6,2.7,3.9,5.2][i%5]+(rnd()-0.5)*0.25);
    parts={ash,bombs,lava,au,aa,ar,bv,resetB,lu,la,pr};
  }
  build();
  const cg=hex('#9b938c'),cd=hex('#5d5650'),co=hex('#ffb347'),cr=hex('#c2310b');
  return {scene:s,view:{th:0.35,ph:1.12,r:24,target:[0,1.2,0]},rMin:7,rMax:45,phMax:1.75,
    hint:'Включай разрез, чтобы увидеть магматический очаг и жерло. Переключи тип вулкана: стратовулкан взрывается, щитовой тихо изливает лаву.',
    controls:[{t:'Разрез',get:()=>st.cut,set:v=>{st.cut=v;build()}},{t:'Извержение',get:()=>st.erupt,set:v=>{st.erupt=v}}],
    buttons:[{t:'Стратовулкан',on:()=>st.kind==='strato',fn:()=>{st.kind='strato';build()}},{t:'Щитовой вулкан',on:()=>st.kind==='shield',fn:()=>{st.kind='shield';build()}}],
    labels:[{t:'Кратер',p:()=>[0,PROF[st.kind][0][1]+0.9,0]},{t:'Магматический очаг',p:[0,-2.7,0.05],warm:1,when:()=>st.cut},{t:'Жерло',p:()=>[0.35,PROF[st.kind][0][1]*0.45,0.05],warm:1,when:()=>st.cut},
      {t:'Слои пепла и застывшей лавы',p:[2.6,1.3,0.05],when:()=>st.cut&&st.kind==='strato'},{t:'Слои застывшей базальтовой лавы',p:[3.2,0.6,0.05],when:()=>st.cut&&st.kind==='shield'},
      {t:'Пепловая колонна',p:[2.2,8.5,0],when:()=>st.erupt&&st.kind==='strato'},{t:'Лавовые потоки',p:[4.2,0.9,2.6],warm:1,when:()=>st.erupt&&st.kind==='shield'},{t:'Лавовый фонтан',p:[0,2.9,0],warm:1,when:()=>st.erupt&&st.kind==='shield'}],
    update(dt,t){const p=parts,pr=p.pr,top=pr[0][1];glow.position.set(0,top+0.5,0);glow.intensity=st.erupt?(st.kind==='strato'?40:25)*(0.8+0.2*Math.sin(t*7)):0;
      [p.ash,p.bombs,p.lava].forEach(o=>o&&(o.visible=st.erupt));if(!st.erupt)return;
      if(p.ash){const P=p.ash.geometry.attributes.position.array,C=p.ash.geometry.attributes.color.array;for(let i=0;i<p.au.length;i++){let u=(p.au[i]+=dt*0.09);if(u>1)u=p.au[i]=u-1;
        const r=0.2+u*u*3.8*(0.4+p.ar[i]),h=top+u*8.5;P[i*3]=r*Math.cos(p.aa[i])+u*u*2.6;P[i*3+1]=h+Math.sin(p.aa[i]*3+t)*0.2;P[i*3+2]=r*Math.sin(p.aa[i]);
        const k=u<0.08?1:0;const c=k?co:(u<0.5?cd:cg);C[i*3]=c[0];C[i*3+1]=c[1];C[i*3+2]=c[2]}p.ash.geometry.attributes.position.needsUpdate=true;p.ash.geometry.attributes.color.needsUpdate=true}
      {const P=p.bombs.geometry.attributes.position.array,C=p.bombs.geometry.attributes.color.array;for(let i=0;i<p.bv.length/4;i++){if(p.bv[i*4+3]>0){p.bv[i*4+3]-=dt;continue}
        p.bv[i*4+1]-=9.8*dt*0.5;P[i*3]+=p.bv[i*4]*dt*2;P[i*3+1]+=p.bv[i*4+1]*dt;P[i*3+2]+=p.bv[i*4+2]*dt*2;const rr=Math.hypot(P[i*3],P[i*3+2]);
        if(P[i*3+1]<profY(pr,rr)&&p.bv[i*4+1]<0){p.resetB(i);p.bv[i*4+3]=rnd()*0.6}C[i*3]=1;C[i*3+1]=0.45+0.3*rnd();C[i*3+2]=0.1}p.bombs.geometry.attributes.position.needsUpdate=true;p.bombs.geometry.attributes.color.needsUpdate=true}
      if(p.lava){const P=p.lava.geometry.attributes.position.array,C=p.lava.geometry.attributes.color.array;for(let i=0;i<p.lu.length;i++){let u=(p.lu[i]+=dt*0.05);if(u>1)u=p.lu[i]=u-1;
        const r=0.6+u*6.4,a=p.la[i]+Math.sin(u*6+i)*0.05;P[i*3]=r*Math.cos(a);P[i*3+1]=profY(pr,r)+0.06;P[i*3+2]=r*Math.sin(a);
        const c=u<0.6?co:cr;C[i*3]=c[0];C[i*3+1]=c[1]*(1-u*0.5);C[i*3+2]=c[2]}p.lava.geometry.attributes.position.needsUpdate=true;p.lava.geometry.attributes.color.needsUpdate=true}
    }};
}

/* ---------- 3D: землетрясение ---------- */
function stripes(){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');['#6e5844','#5b4636','#7d6a55','#4e3c2f','#66513f'].forEach((col,i)=>{x.fillStyle=col;x.fillRect(0,i*13,256,13)});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function fields(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');const cols=['#3f6b3a','#4c7a3f','#5d8a46','#3a5f35','#6f8f4a'];
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){x.fillStyle=cols[(i*3+j)%5];x.fillRect(i*64,j*64,64,64)}x.strokeStyle='rgba(0,0,0,.15)';for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,256);x.stroke()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function buildQuake(){
  const s=new T.Scene();lights(s);const st={mag:7,phase:'idle',tt:0,xray:false,off:0,rings:[]};
  const sideMat=()=>new T.MeshStandardMaterial({map:stripes(),roughness:1,transparent:true});const topMat=()=>new T.MeshStandardMaterial({map:fields(),roughness:1,transparent:true});
  const mk=z=>{const g=new T.Group();const m=[sideMat(),sideMat(),topMat(),sideMat(),sideMat(),sideMat()];const b=new T.Mesh(new T.BoxGeometry(14,3,6),m);b.position.y=-1.5;g.add(b);g.position.z=z;
    const road=new T.Mesh(new T.BoxGeometry(0.5,0.06,6),new T.MeshStandardMaterial({color:0x2b2b2b}));road.position.y=0.03;g.add(road);
    const line=new T.Mesh(new T.BoxGeometry(0.06,0.07,6),new T.MeshStandardMaterial({color:0xffe066}));line.position.y=0.04;g.add(line);
    for(let i=0;i<5;i++){const h=new T.Mesh(new T.BoxGeometry(0.5,0.45,0.5),new T.MeshStandardMaterial({color:[0xd9cbb3,0xb85c38,0xe8e2d0][i%3]}));h.position.set(-5+i*2.4+(z>0?0.8:0),0.23,(z>0?1:-1)*(1.3+(i%2)*1.4));
      const roof=new T.Mesh(new T.ConeGeometry(0.42,0.35,4),new T.MeshStandardMaterial({color:0x7a2e1f}));roof.position.set(h.position.x,0.62,h.position.z);roof.rotation.y=PI/4;g.add(h,roof)}
    g.userData.mats=m;s.add(g);return g};
  const A=mk(-3),B=mk(3);
  const faultMat=new T.MeshBasicMaterial({color:0xff4d6d,transparent:true,opacity:0.0,side:T.DoubleSide});const fault=new T.Mesh(new T.PlaneGeometry(14,3),faultMat);fault.position.y=-1.5;s.add(fault);
  const hypo=new T.Mesh(new T.SphereGeometry(0.28,24,16),new T.MeshBasicMaterial({color:0xffd166}));hypo.position.set(0,-2.1,0);s.add(hypo);
  const epi=new T.Mesh(new T.RingGeometry(0.25,0.4,32),new T.MeshBasicMaterial({color:0xff4d6d,side:T.DoubleSide}));epi.rotation.x=-PI/2;epi.position.y=0.08;s.add(epi);
  const arrowA=new T.ArrowHelper(new T.Vector3(-1,0,0),new T.Vector3(3,0.9,-3),2.4,0x38e2c6,0.6,0.4),arrowB=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(-3,0.9,3),2.4,0x38e2c6,0.6,0.4);s.add(arrowA,arrowB);
  function ring(col,speed,name){const m=new T.Mesh(new T.RingGeometry(0.9,1,96),new T.MeshBasicMaterial({color:col,transparent:true,opacity:0.9,side:T.DoubleSide}));m.rotation.x=-PI/2;m.position.y=0.1;m.visible=false;s.add(m);return {m,speed,r:0,name}}
  const rP=ring(0xffe066,5.5,'P'),rS=ring(0xff4d6d,3.2,'S');st.rings=[rP,rS];
  const OFF={5:0.06,6:0.2,7:0.55};const SLIP={5:'около 5 см',6:'около 50 см',7:'около 2–3 м'};
  function setX(){[A,B].forEach(g=>g.userData.mats.forEach(m=>{m.opacity=st.xray?0.35:1;m.depthWrite=!st.xray}))}
  function stat(t){const el=$('#labStat');el.hidden=!t;el.textContent=t||''}
  function start(){if(st.phase!=='idle'&&st.phase!=='done')return;st.phase='stress';st.tt=0;stat('Напряжение в породе растёт…')}
  function reset(){A.position.x=0;B.position.x=0;st.off=0;st.phase='idle';rP.m.visible=rS.m.visible=false;stat('')}
  const cur={scene:s,view:{th:0.75,ph:1.0,r:23,target:[0,-0.5,0]},rMin:7,rMax:45,phMax:1.85,
    hint:'Нажми «Землетрясение!» и следи за жёлтой разметкой дороги: после толчка её половинки разъедутся. Режим «Рентген» показывает очаг под землёй.',
    controls:[{t:'Рентген',get:()=>st.xray,set:v=>{st.xray=v;setX()}}],
    buttons:[{t:'Землетрясение!',fn:start,pri:1},{t:'M5',on:()=>st.mag===5,fn:()=>{st.mag=5}},{t:'M6',on:()=>st.mag===6,fn:()=>{st.mag=6}},{t:'M7',on:()=>st.mag===7,fn:()=>{st.mag=7}},{t:'Сбросить',fn:reset}],
    labels:[{t:'Разлом',p:[6.6,0.35,0]},{t:'Плиты сцеплены и давят',p:[3,1.6,-3],when:()=>st.phase==='idle'||st.phase==='stress'},
      {t:'Гипоцентр (очаг)',p:[0,-2.1,0],warm:1,when:()=>st.xray},{t:'Эпицентр',p:[0,0.4,0],warm:1,when:()=>st.phase==='waves'||st.phase==='done'},
      {t:'P-волна — приходит первой',p:()=>[rP.r*0.62,0.2,rP.r*0.78],when:()=>rP.m.visible&&rP.r>2},{t:'S-волна — трясёт сильнее',p:()=>[-rS.r*0.7,0.2,rS.r*0.7],warm:1,when:()=>rS.m.visible&&rS.r>2}],
    update(dt,t){st.tt+=dt;hypo.material.color.setHex(st.phase==='waves'?0xffffff:0xffd166);hypo.scale.setScalar(st.phase==='waves'?1.3+0.3*Math.sin(t*20):1);
      arrowA.visible=arrowB.visible=st.phase!=='waves';
      if(st.phase==='stress'){faultMat.opacity=Math.min(0.6,st.tt*0.3);const k=Math.sin(t*30)*0.01*st.tt;A.position.x=st.off/2*-1+k;B.position.x=st.off/2-k;
        if(st.tt>2){st.phase='waves';st.tt=0;st.off+=OFF[st.mag];A.position.x=-st.off/2;B.position.x=st.off/2;orb.shake={5:0.15,6:0.4,7:1.0}[st.mag];rP.r=rS.r=0.3;rP.m.visible=rS.m.visible=true;faultMat.opacity=0.5;
          stat(`Порода лопнула! Магнитуда ${st.mag}: в реальности сдвиг по разлому был бы ${SLIP[st.mag]}.`)}}
      else if(st.phase==='waves'){faultMat.opacity=Math.max(0,0.5-st.tt*0.25);st.rings.forEach(R=>{R.r+=R.speed*dt;R.m.scale.setScalar(R.r);R.m.material.opacity=Math.max(0,0.95-R.r/13);if(R.r>13)R.m.visible=false});
        if(st.tt>5){st.phase='done';stat(`Готово. Посмотри на дорогу: половинки разъехались. Можно повторить, сдвиг будет накапливаться.`)}}
      epi.visible=st.phase==='waves'||st.phase==='done';epi.scale.setScalar(1+0.2*Math.sin(t*6))}};
  return cur;
}

/* ---------- 2D: пожар ---------- */
function buildFire(host){
  const W=90,H=56;const st={wind:1,slope:0,hum:1,run:true};
  host.innerHTML=`<canvas id="fireC" width="${W}" height="${H}" style="image-rendering:pixelated;cursor:crosshair" aria-label="Карта леса: нажми, чтобы поджечь"></canvas>
   <svg viewBox="0 0 160 150" class="tri" style="position:absolute;right:10px;top:10px;width:130px;height:auto;background:rgba(6,17,23,.86);border:1px solid var(--line);border-radius:14px;padding:6px" aria-label="Огненный треугольник">
    <polygon points="80,18 145,128 15,128" fill="rgba(255,138,61,.15)" stroke="#ff8a3d" stroke-width="3"/>
    <text x="80" y="14" text-anchor="middle">Жар</text><text x="40" y="146" text-anchor="middle">Топливо</text><text x="122" y="146" text-anchor="middle">Кислород</text>
    <text x="80" y="100" text-anchor="middle" font-size="12" style="fill:#ff8a3d">огонь</text></svg>`;
  const cv=host.querySelector('#fireC'),x=cv.getContext('2d');let g=new Uint8Array(W*H),life=new Uint8Array(W*H),seed=new Float32Array(W*H);
  function reset(){for(let i=0;i<W*H;i++){seed[i]=rnd();g[i]=rnd()<0.86?1:0;life[i]=0}const ry=Math.floor(H*0.62);for(let i=0;i<W;i++){g[ry*W+i]=4}}
  function ignite(cx,cy){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=cx+dx,Y=cy+dy;if(X>=0&&X<W&&Y>=0&&Y<H&&g[Y*W+X]===1){g[Y*W+X]=2;life[Y*W+X]=6}}}
  reset();ignite(10,Math.floor(H*0.4));
  cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();ignite(Math.floor((e.clientX-r.left)/r.width*W),Math.floor((e.clientY-r.top)/r.height*H))});
  let acc=0,burnt=0;
  function stepSim(){const ng=g.slice();const base=[0.62,0.45,0.22][st.hum];let fire=0;
    for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=y*W+X;if(g[i]!==2)continue;fire++;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=X+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(g[j]!==1)continue;
        let p=base*(Math.abs(dx)+Math.abs(dy)===2?0.6:1);p*=dx>0?1+st.wind*1.1:dx<0?Math.max(0.1,1-st.wind*0.45):1;p*=dy<0?1+st.slope*1.3:dy>0?Math.max(0.2,1-st.slope*0.4):1;
        if(rnd()<p*0.55){ng[j]=2;life[j]=5+Math.floor(rnd()*3)}}
      if(st.wind===2&&rnd()<0.004){const jx=X+6+Math.floor(rnd()*8),jy=y+Math.floor((rnd()-0.5)*6);if(jx<W&&jy>=0&&jy<H&&g[jy*W+jx]===1){ng[jy*W+jx]=2;life[jy*W+jx]=6}}
      if(--life[i]<=0)ng[i]=3}
    g=ng;return fire}
  function draw(){const img=x.createImageData(W,H);let b=0,tot=0;for(let i=0;i<W*H;i++){let c;const v=g[i],s2=seed[i];
      if(v===1){c=st.hum===2?[40+s2*25,110+s2*40,50]:st.hum===0?[110+s2*40,120+s2*30,40]:[45+s2*30,95+s2*50,40];tot++}else if(v===2){c=[255,90+s2*120,20];b++;tot++}else if(v===3){c=[38+s2*15,34+s2*10,32];b++;tot++}else if(v===4){c=[70,140,200]}else c=[85,70,50];
      img.data[i*4]=c[0];img.data[i*4+1]=c[1];img.data[i*4+2]=c[2];img.data[i*4+3]=255}x.putImageData(img,0,0);return [b,tot]}
  return {hint:'Нажми на лес, чтобы поджечь. Ветер дует вправо, склон поднимается вверх по карте. Голубая линия — ручей: огонь через него почти не проходит.',
    buttons:[{t:'Без ветра',on:()=>st.wind===0,fn:()=>{st.wind=0}},{t:'Ветер',on:()=>st.wind===1,fn:()=>{st.wind=1}},{t:'Ураганный ветер',on:()=>st.wind===2,fn:()=>{st.wind=2}},
      {t:'Ровная местность',on:()=>st.slope===0,fn:()=>{st.slope=0}},{t:'Склон вверх',on:()=>st.slope===1,fn:()=>{st.slope=1}},
      {t:'Засуха',on:()=>st.hum===0,fn:()=>{st.hum=0}},{t:'Обычно',on:()=>st.hum===1,fn:()=>{st.hum=1}},{t:'После дождя',on:()=>st.hum===2,fn:()=>{st.hum=2}},
      {t:'Новый лес',fn:()=>{reset();ignite(10,Math.floor(H*0.4))},pri:1}],
    update(dt){acc+=dt;if(acc>0.09){acc=0;const f=stepSim();const [b,tot]=draw();const el=$('#labStat');el.hidden=false;el.textContent=f?`Горит. Пройдено огнём: ${Math.round(b/tot*100)}% леса`:`Огонь погас. Сгорело ${Math.round(b/tot*100)}% леса`}}};
}

/* ---------- 2D: наводнение ---------- */
function buildFlood(host){
  const st={scen:0,land:0,level:0,target:0,rain:false};
  const prof=[[0,40],[60,44],[120,52],[160,62],[190,74],[215,92],[235,104],[250,110],[275,110],[290,104],[320,90],[360,84],[420,82],[470,80],[520,60],[560,42],[600,36]];
  const path='M0,170 L'+prof.map(p=>p.join(',')).join(' L')+' L600,170 Z';
  host.innerHTML=`<svg viewBox="0 0 600 170" preserveAspectRatio="xMidYMid meet" aria-label="Разрез речной долины">
   <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2b38"/><stop offset="1" stop-color="#123c4a"/></linearGradient></defs>
   <rect width="600" height="170" fill="url(#sky)"/><g id="fRain"></g>
   <rect id="fWater" x="0" width="600" fill="#3b8bd9" opacity=".85"/>
   <path d="${path}" fill="#4a3a2c"/><path d="${'M'+prof.map(p=>p.join(',')).join(' L')}" fill="none" stroke="#3f6b3a" stroke-width="5"/>
   <g id="fLand"></g>
   ${[[350,84],[395,83],[440,82]].map(([x,y])=>`<g><rect x="${x-9}" y="${y-16}" width="18" height="14" fill="#e8e2d0"/><polygon points="${x-11},${y-16} ${x},${y-26} ${x+11},${y-16}" fill="#b85c38"/></g>`).join('')}
   ${[[548,46],[572,39]].map(([x,y])=>`<g><rect x="${x-9}" y="${y-16}" width="18" height="14" fill="#e8e2d0"/><polygon points="${x-11},${y-16} ${x},${y-26} ${x+11},${y-16}" fill="#b85c38"/></g>`).join('')}
   <text x="262" y="128" text-anchor="middle" fill="#cfe8ff" font-size="11">русло</text><text x="400" y="100" text-anchor="middle" fill="#e2f6f1" font-size="11">пойма</text><text x="560" y="60" text-anchor="middle" fill="#e2f6f1" font-size="11">холм</text>
   <text id="fLvl" x="10" y="16" fill="#e2f6f1" font-size="12"></text></svg>`;
  const water=host.querySelector('#fWater'),rain=host.querySelector('#fRain'),land=host.querySelector('#fLand'),lvl=host.querySelector('#fLvl');
  function drawLand(){land.innerHTML=st.land===0?[30,70,110,150,480,510].map(x=>{const y=prof.find(p=>p[0]>=x)[1];return `<g><rect x="${x-1.5}" y="${y-14}" width="3" height="12" fill="#5a3d26"/><circle cx="${x}" cy="${y-17}" r="8" fill="#2f6b34"/></g>`}).join('')
    :[20,55,90,130,470,500].map(x=>{const y=prof.find(p=>p[0]>=x)[1];return `<rect x="${x-12}" y="${y-30}" width="22" height="28" fill="#6c7a86"/><rect x="${x-8}" y="${y-26}" width="5" height="5" fill="#ffe066"/>`}).join('')}
  drawLand();
  const SC=[{t:'Обычный день',target:0,rain:false},{t:'Весеннее половодье',target:24,rain:false,speed:3},{t:'Ливневый паводок',target:32,rain:true,speed:9}];
  function setScen(i){st.scen=i;st.rain=SC[i].rain;st.target=SC[i].target}
  let drops=Array.from({length:60},()=>[rnd()*600,rnd()*170]);
  return {hint:'Выбери сценарий. В режиме «Город» асфальт не впитывает воду, и при ливне река поднимется выше и быстрее.',
    buttons:SC.map((s,i)=>({t:s.t,on:()=>st.scen===i,fn:()=>setScen(i)})).concat([{t:'Лес',on:()=>st.land===0,fn:()=>{st.land=0;drawLand()}},{t:'Город',on:()=>st.land===1,fn:()=>{st.land=1;drawLand()}}]),
    update(dt){const tgt=st.target*(st.rain&&st.land===1?1.35:1)+(st.scen===1&&st.land===1?3:0);const sp=(SC[st.scen].speed||4)*(st.land===1&&st.rain?1.6:1);
      st.level+=(Math.sign(tgt-st.level)*Math.min(Math.abs(tgt-st.level),sp*dt));const wy=104-st.level;water.setAttribute('y',wy);water.setAttribute('height',170-wy);
      const flooded=wy<82?'Дома в пойме затоплены!':wy<104?'Вода вышла из берегов':'Река в своём русле';lvl.textContent=`Уровень воды: +${(st.level/10).toFixed(1)} м · ${flooded}`;
      const el=$('#labStat');el.hidden=false;el.textContent=flooded;
      rain.innerHTML=st.rain?drops.map(d=>{d[1]+=dt*220;if(d[1]>170){d[1]=-10;d[0]=rnd()*600}return `<line x1="${d[0]}" y1="${d[1]}" x2="${d[0]-3}" y2="${d[1]+10}" stroke="#9fd0ff" stroke-width="1.5" opacity=".7"/>`}).join(''):''}};
}

/* ---------- 2D: град ---------- */
function buildHail(host){
  const st={up:1,y:150,vy:0,size:2,layers:[],falling:false,flash:0,cycles:0};
  host.innerHTML=`<svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid meet" aria-label="Грозовое облако и растущая градина">
   <rect width="600" height="340" fill="#0d2430"/><rect id="hFlash" width="600" height="340" fill="#fff" opacity="0"/>
   <path d="M90,300 C70,250 120,220 150,215 C140,160 190,120 240,130 C250,70 320,40 360,70 L360,52 C420,40 520,44 560,60 C520,70 470,72 440,80 C470,100 470,140 440,160 C480,170 490,230 450,250 C470,280 430,305 390,300 Z" fill="#3c4f5c"/>
   <path d="M120,300 C110,260 160,240 190,240 C190,190 230,160 270,170 C280,120 330,100 360,120 C400,110 430,150 410,180 C440,190 450,240 410,260 C420,290 390,305 360,300 Z" fill="#53697a"/>
   <line x1="0" y1="150" x2="600" y2="150" stroke="#7fdcff" stroke-dasharray="6 6" opacity=".7"/><text x="10" y="144" fill="#7fdcff" font-size="12">0 °C: выше этой линии вода замерзает</text>
   <g id="hArrows"></g><path id="hBolt" d="M470,250 L450,285 L462,285 L440,330" fill="none" stroke="#ffe066" stroke-width="4" opacity="0"/>
   <g id="hStone"></g>
   <g transform="translate(520,250)"><circle r="44" fill="#0b1c24" stroke="#1b3a46"/><g id="hCut"></g><text y="62" text-anchor="middle" fill="#93b7b0" font-size="12">разрез градины</text></g>
   <text id="hTxt" x="10" y="330" fill="#e2f6f1" font-size="13"></text></svg>`;
  const stone=host.querySelector('#hStone'),cutG=host.querySelector('#hCut'),arrows=host.querySelector('#hArrows'),txt=host.querySelector('#hTxt'),fl=host.querySelector('#hFlash'),bolt=host.querySelector('#hBolt');
  const UP=[{t:'Слабый поток',v:110,max:5,name:'горошина'},{t:'Сильный поток',v:170,max:9,name:'вишня'},{t:'Очень сильный поток',v:240,max:15,name:'мяч для гольфа'}];
  function drawArrows(){const n=[3,5,7][st.up];arrows.innerHTML=Array.from({length:n},(_,i)=>{const x=230+i*(160/(n-1||1));return `<path d="M${x},300 L${x},110" stroke="#ff9a4d" stroke-width="${2+st.up}" opacity=".55" marker-end="url(#ah)"/>`}).join('')+`<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#ff9a4d"/></marker></defs>`}
  drawArrows();
  function reset(){Object.assign(st,{y:290,vy:-0.5,size:2,layers:[],falling:false,cycles:0})}
  reset();let phaseUp=true;
  return {hint:'Смотри, как градина ходит вверх-вниз и каждый раз обрастает новым слоем. Сильнее поток — крупнее градина.',
    buttons:UP.map((u,i)=>({t:u.t,on:()=>st.up===i,fn:()=>{st.up=i;drawArrows();reset()}})).concat([{t:'Ещё градину',fn:reset,pri:1}]),
    update(dt,t){const U=UP[st.up];
      if(!st.falling){const target=phaseUp?80:240;st.y+=(target-st.y)*dt*1.3;if(phaseUp&&st.y<95){phaseUp=false}if(!phaseUp&&st.y>225){phaseUp=true;st.cycles++;st.layers.push(st.cycles%2?'#e9f6ff':'#bfe3ff');st.size+=1.1+st.up*0.35;if(st.size>=U.max)st.falling=true}}
      else{st.y+=dt*260;if(st.y>360){reset();phaseUp=true}}
      stone.innerHTML=`<circle cx="320" cy="${st.y}" r="${st.size}" fill="#e9f6ff" stroke="#9fd0ff"/>`;
      cutG.innerHTML=[...st.layers].reverse().map((c,i,a)=>`<circle r="${4+(a.length-i)*(36/Math.max(4,U.max/1.2))}" fill="${c}" stroke="#9fd0ff" stroke-width=".6"/>`).join('')+'<circle r="3" fill="#ffffff"/>';
      txt.textContent=st.falling?`Градина стала слишком тяжёлой и падает. Размер: ${U.name}. Слоёв: ${st.layers.length}.`:`Кругов вверх-вниз: ${st.cycles}. Градина растёт…`;
      st.flash-=dt;if(st.flash<-3+rnd()*0.02){st.flash=0.15}fl.setAttribute('opacity',st.flash>0?0.25:0);bolt.setAttribute('opacity',st.flash>0?1:0);
      const el=$('#labStat');el.hidden=false;el.textContent=`Поток вверх: ${['около 40','около 60','около 90'][st.up]} км/ч`}};
}

/* ---------- 3D: торнадо ---------- */
function buildTornado(){
  const s=new T.Scene();lights(s);const st={ef:1};
  const EF=[{t:'Слабый (EF0–1)',r:0.55,spin:4,deb:0.5,wind:'105–177 км/ч'},{t:'Сильный (EF2–3)',r:0.95,spin:6,deb:1,wind:'178–265 км/ч'},{t:'Жестокий (EF4–5)',r:1.5,spin:8,deb:1.6,wind:'266–320+ км/ч'}];
  const gtex=fields();gtex.colorSpace=T.SRGBColorSpace;
  const ground=new T.Mesh(new T.CircleGeometry(16,72),new T.MeshStandardMaterial({map:gtex,roughness:1}));ground.rotation.x=-PI/2;s.add(ground);
  for(let i=0;i<7;i++){const h=new T.Mesh(new T.BoxGeometry(0.6,0.5,0.6),new T.MeshStandardMaterial({color:[0xd9cbb3,0xb85c38,0xe8e2d0][i%3]}));const a=i*0.9+0.3,r=6+(i%3)*2.2;h.position.set(r*Math.cos(a),0.25,r*Math.sin(a));s.add(h);
    const roof=new T.Mesh(new T.ConeGeometry(0.5,0.4,4),new T.MeshStandardMaterial({color:0x7a2e1f}));roof.position.set(h.position.x,0.7,h.position.z);roof.rotation.y=PI/4;s.add(roof)}
  const N=6000,cl=pointsObj(N,0.9,0.55,null),P=cl.geometry.attributes.position.array,C=cl.geometry.attributes.color.array;
  for(let i=0;i<N;i++){const k=rnd();let r,th=rnd()*2*PI,y,b;
    if(k<0.75){r=Math.sqrt(rnd())*11;y=6.6+rnd()*1.2+(r<6?0.6*(1-r/6):0);b=0.5+0.25*rnd()}
    else{r=Math.sqrt(rnd())*2.6;y=5.7+rnd()*1.0+r*0.25;b=0.42+0.15*rnd()}
    P[i*3]=r*Math.cos(th);P[i*3+1]=y;P[i*3+2]=r*Math.sin(th);C[i*3]=b;C[i*3+1]=b*1.02;C[i*3+2]=b*1.1}
  const cg=new T.Group();cg.add(cl);s.add(cg);
  const F=3200,fn=pointsObj(F,0.34,0.85,null),FP=fn.geometry.attributes.position.array,FC=fn.geometry.attributes.color.array;
  const fu=Float32Array.from({length:F},()=>rnd()),fa=Float32Array.from({length:F},()=>rnd()*2*PI);
  for(let i=0;i<F;i++){const v=0.75+0.2*rnd();FC[i*3]=v;FC[i*3+1]=v;FC[i*3+2]=v*1.05}
  s.add(fn);
  const D=900,db=pointsObj(D,0.22,0.95,null),DP=db.geometry.attributes.position.array,DC=db.geometry.attributes.color.array;const da=Float32Array.from({length:D},()=>rnd()*2*PI),dr=Float32Array.from({length:D},()=>rnd()),dy=Float32Array.from({length:D},()=>rnd());
  for(let i=0;i<D;i++){const c=hex(['#6e5844','#8a6d4c','#4e3c2f','#a08a6a'][i%4]);DC[i*3]=c[0];DC[i*3+1]=c[1];DC[i*3+2]=c[2]}s.add(db);
  const I=500,inf=pointsObj(I,0.26,0.95,null),IP=inf.geometry.attributes.position.array,IC=inf.geometry.attributes.color.array;const iu=Float32Array.from({length:I},()=>rnd()),ia=Float32Array.from({length:I},()=>rnd()*2*PI);
  const cIn=hex('#ff9a4d');for(let i=0;i<I;i++){IC[i*3]=cIn[0];IC[i*3+1]=cIn[1];IC[i*3+2]=cIn[2]}s.add(inf);
  const RN=1400,rain=pointsObj(RN,0.12,0.7,null),RP=rain.geometry.attributes.position.array,RC=rain.geometry.attributes.color.array;
  for(let i=0;i<RN;i++){RP[i*3]=-7+rnd()*4.5;RP[i*3+1]=rnd()*6.5;RP[i*3+2]=-3+rnd()*6;RC[i*3]=0.6;RC[i*3+1]=0.8;RC[i*3+2]=1}s.add(rain);
  function stat(){const el=$('#labStat');el.hidden=false;el.textContent=`Ветер в воронке: ${EF[st.ef].wind}`}
  stat();
  return {scene:s,view:{th:0.75,ph:1.28,r:24,target:[0,3,0]},rMin:8,rMax:40,phMax:1.52,
    hint:'Крути модель. Воронка опускается из вращающегося облака-гиганта. Переключай силу торнадо.',
    buttons:EF.map((e,i)=>({t:e.t,on:()=>st.ef===i,fn:()=>{st.ef=i;stat()}})),
    labels:[{t:'Суперячейка: грозовое облако-гигант',p:[-6,7.6,-3]},{t:'Мезоциклон: облако вращается',p:[1.5,6.0,1.5],warm:1},{t:'Воронка торнадо',p:[0.9,3.2,0]},{t:'Облако обломков',p:[1.8,0.6,1.2],warm:1},{t:'Тёплый влажный воздух втягивается',p:[7.5,0.3,4],warm:1},{t:'Холодный ливень и град',p:[-5.5,2.5,0]}],
    update(dt,t){const E=EF[st.ef];cg.rotation.y+=dt*0.25;
      for(let i=0;i<F;i++){let u=fu[i]+=dt*0.08;if(u>1)u=fu[i]=u-1;const y=u*5.8;const r=E.r*(0.18+Math.pow(u,1.7)*1.25)+(rnd()-0.5)*0.05;const a=(fa[i]+=dt*E.spin*(1.6-u));const wob=0.25*Math.sin(t*0.7+u*3)*u;
        FP[i*3]=r*Math.cos(a)+wob;FP[i*3+1]=y;FP[i*3+2]=r*Math.sin(a)}fn.geometry.attributes.position.needsUpdate=true;
      for(let i=0;i<D;i++){const a=(da[i]+=dt*E.spin*0.9);let y=(dy[i]+=dt*0.4);if(y>1)y=dy[i]=0;const r=E.r*(0.6+dr[i]*1.6)*E.deb;DP[i*3]=r*Math.cos(a);DP[i*3+1]=y*1.2*E.deb;DP[i*3+2]=r*Math.sin(a)}db.geometry.attributes.position.needsUpdate=true;
      for(let i=0;i<I;i++){let u=iu[i]+=dt*0.12;if(u>1)u=iu[i]=u-1;const r=12-11*u;const a=ia[i]+u*3;IP[i*3]=r*Math.cos(a);IP[i*3+1]=0.15+u*0.4;IP[i*3+2]=r*Math.sin(a)}inf.geometry.attributes.position.needsUpdate=true;
      for(let i=0;i<RN;i++){RP[i*3+1]-=dt*6;if(RP[i*3+1]<0)RP[i*3+1]=6.3}rain.geometry.attributes.position.needsUpdate=true}};
}

/* ---------- цунами ---------- */
function buildTsunami(host){
  const M=[{t:'M7',a:0.3},{t:'M8',a:0.8},{t:'M9',a:2}];const st={m:2,phase:'idle',X:300,lift:0,run:0};
  host.innerHTML=`<svg viewBox="0 0 1000 340" preserveAspectRatio="xMidYMid meet" aria-label="Разрез океана: как идёт цунами">
   <defs><linearGradient id="tsSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b6f8f"/><stop offset="1" stop-color="#062a3a"/></linearGradient></defs>
   <rect width="1000" height="340" fill="#0d2430"/><path id="tsWater" fill="url(#tsSea)"/><path id="tsFloor" fill="#5b4636"/><path id="tsLift" fill="#7d6a55"/>
   <g id="tsHouses"></g><text x="16" y="96" fill="#93b7b0" font-size="22">океан, 4 км</text><text x="760" y="96" fill="#93b7b0" font-size="22" text-anchor="middle">мелко</text><text x="990" y="96" fill="#93b7b0" font-size="22" text-anchor="end">берег</text>
   <g id="tsStar" opacity="0"><circle cx="300" cy="300" r="10" fill="#ffd166"/><text x="300" y="334" text-anchor="middle" fill="#ffd166" font-size="20">очаг</text></g>
   <text id="tsTxt" x="16" y="40" fill="#e2f6f1" font-size="24"></text></svg>`;
  const SL=120,dep=x=>x<640?4000:x<840?4000-3800*(x-640)/200:x<950?200-190*(x-840)/110:10,floorY=x=>x<950?SL+dep(x)/4000*190:SL-(x-950)*0.9;
  const svg=host.querySelector('svg'),water=svg.querySelector('#tsWater'),floor=svg.querySelector('#tsFloor'),lift=svg.querySelector('#tsLift'),txt=svg.querySelector('#tsTxt'),houses=svg.querySelector('#tsHouses'),star=svg.querySelector('#tsStar');
  const HX=[968,985];houses.innerHTML=HX.map(x=>{const y=floorY(x);return `<g><rect x="${x-7}" y="${y-14}" width="14" height="14" fill="#e8e2d0"/><path d="M${x-9},${y-14} L${x},${y-22} L${x+9},${y-14}Z" fill="#b85c38"/></g>`}).join('');
  let fl='M0,340';for(let x=0;x<=1000;x+=10)fl+=` L${x},${floorY(x).toFixed(1)}`;floor.setAttribute('d',fl+' L1000,340 Z');
  const g=x=>Math.exp(-x*x);
  function eta(x){if(st.phase==='idle'||st.phase==='quake')return 0;const d=dep(Math.min(x,950));const A=M[st.m].a*Math.pow(4000/Math.max(d,10),0.25);const sg=8+70*Math.sqrt(Math.min(d,4000)/4000);return A*(g((x-st.X)/sg)-0.6*g((x-st.X-1.5*sg)/sg))}
  const vpx=m=>m*14;
  function draw(){let p='M0,340',top=[];for(let x=0;x<=1000;x+=4){let y=SL-vpx(eta(Math.min(x,955)));if(x>950){const runY=st.phase==='surge'?SL-vpx(st.run):SL;y=Math.min(Math.max(runY,floorY(x)),floorY(x))}top.push([x,y])}
    top.forEach(([x,y])=>p+=` L${x},${y.toFixed(1)}`);water.setAttribute('d',p+' L1000,340 Z');
    lift.setAttribute('d',st.lift?`M260,${floorY(260)} L340,${floorY(340)} L340,${floorY(340)-st.lift} L260,${floorY(260)-st.lift} Z`:'')}
  function info(){const d=dep(Math.min(st.X,950));const v=Math.sqrt(9.81*d)*3.6;const A=M[st.m].a*Math.pow(4000/Math.max(d,10),0.25);
    if(st.phase==='idle')txt.textContent='Нажми «Землетрясение!» и следи за скоростью и высотой волны.';
    else if(st.phase==='go')txt.textContent=`Скорость ${Math.round(v)} км/ч · высота ~${A<1?A.toFixed(1):Math.round(A*10)/10} м · глубина ${Math.round(d)} м`;
    const el=$('#labStat');el.hidden=false;el.textContent=(st.phase==='go'?`${Math.round(v)} км/ч, волна ~${A<1?A.toFixed(1):Math.round(A*10)/10} м. `:'')+(st.phase==='go'?(d>1000?'В открытом океане волна мчится со скоростью самолёта, но корабль её даже не заметит.':st.X>870?'У берега волна тормозит и растёт. Море перед ней отступает!':'Мелеет: волна замедляется и становится выше.'):st.phase==='surge'?'Вода заливает берег. Цунами — это не одна волна, а целая серия.':'Цунами рождается, когда дно океана резко поднимается или опускается.')}
  function start(){if(st.phase!=='idle'&&st.phase!=='done')return;st.phase='quake';st.lift=0;st.X=300;st.run=0;star.setAttribute('opacity',1);setTimeout(()=>{st.phase='go'},700)}
  draw();info();
  return {hint:'Это разрез океана сбоку. Высота волны на рисунке сильно увеличена — в настоящем океане она была бы невидимой на таком масштабе.',
    buttons:M.map((m,i)=>({t:'Магнитуда '+m.t.slice(1),on:()=>st.m===i,fn:()=>{st.m=i}})).concat([{t:'Землетрясение!',pri:1,fn:start}]),
    update(dt){if(st.phase==='quake'){st.lift=Math.min(10,st.lift+dt*40)}
      else if(st.phase==='go'){const d=dep(Math.min(st.X,950));st.X+=dt*(18+Math.sqrt(d)*2.3);if(st.X>960){st.phase='surge';st.run=0}}
      else if(st.phase==='surge'){const A=M[st.m].a*Math.pow(400,0.25)*1.4;st.run=Math.min(A,st.run+dt*A*0.8);if(st.run>=A){st.phase='done';st.lift=0;star.setAttribute('opacity',0);txt.textContent=`Волна у берега поднялась примерно на ${Math.round(A*10)/10} м. Нажми ещё раз.`}}
      if(st.phase!=='done')info();draw()}};
}

/* ---------- полярное сияние ---------- */
function buildAurora(host){
  const CITIES=[['Мурманск',64],['Санкт-Петербург',56],['Солнечногорск',51.6],['Москва',51],['Батуми',37]];
  const st={kp:5,city:2,live:null};
  const hb=host.getBoundingClientRect(),W=Math.max(480,Math.round(hb.width*1.5)),H=Math.max(400,Math.round(hb.height*1.5));
  host.innerHTML=`<canvas width="${W}" height="${H}" aria-label="Ночное небо и полярное сияние"></canvas>`;
  const cv=host.querySelector('canvas'),x=cv.getContext('2d');
  const stars=Array.from({length:180},()=>[rnd()*W,rnd()*H*0.75,rnd()*1.4+0.3,rnd()*6]);
  const bound=kp=>66.5-2.05*kp;
  function vis(){const lat=CITIES[st.city][1],b=bound(st.kp);if(lat>=b)return 2;if(lat>=b-6)return 1;return 0}
  function stat(){const v=vis(),c=CITIES[st.city][0];const el=$('#labStat');el.hidden=false;
    el.textContent=`Kp ${st.kp}: ${v===2?`в небе над городом ${c} — сияние высоко!`:v===1?`${c}: низко над северным горизонтом, лучше за городом`:`${c}: сияния не видно`}${st.live!=null?` · сейчас по данным NOAA Kp ≈ ${st.live}`:''}`}
  async function loadKp(){try{const r=await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json');const d=await r.json();const last=d[d.length-1];const v=Array.isArray(last)?parseFloat(last[1]):parseFloat(last.Kp??last.kp_index??last.estimated_kp);if(isFinite(v)){st.live=Math.round(v*10)/10;stat();return st.live}}catch(e){}return null}
  loadKp();stat();
  function draw(t){const v=vis();x.fillStyle='#030a14';x.fillRect(0,0,W,H);
    const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#02060f');gr.addColorStop(1,'#0a2030');x.fillStyle=gr;x.fillRect(0,0,W,H);
    stars.forEach(s=>{x.globalAlpha=0.5+0.5*Math.sin(t*1.5+s[3]);x.fillStyle='#fff';x.fillRect(s[0],s[1],s[2],s[2])});x.globalAlpha=1;
    if(v>0){const base=v===2?H*0.62:H*0.78,hgt=v===2?H*0.5:H*0.2,str=Math.min(1,0.35+st.kp/9);x.globalCompositeOperation='lighter';
      for(let band=0;band<3;band++){for(let px=0;px<W;px+=3){const off=band*120;const yb=base-40*Math.sin(px*0.006+t*0.25+band)-20*Math.sin(px*0.017-t*0.4+band*2);
        const a=str*(0.25+0.75*Math.pow(0.5+0.5*Math.sin(px*0.05+t*1.3+off),2))*(v===1?0.6:1)*(band===0?1:0.55);const top=yb-hgt*(0.7+0.3*Math.sin(px*0.01+t*0.3+band));
        const g=x.createLinearGradient(0,yb,0,top);g.addColorStop(0,`rgba(80,255,150,${a*0.9})`);g.addColorStop(0.45,`rgba(60,230,140,${a*0.5})`);g.addColorStop(0.8,`rgba(200,60,140,${a*0.35*(st.kp>=6?1.6:1)})`);g.addColorStop(1,'rgba(200,40,90,0)');
        x.fillStyle=g;x.fillRect(px,top,3,yb-top+6)}}x.globalCompositeOperation='source-over'}
    x.fillStyle='#02070b';x.beginPath();x.moveTo(0,H);for(let px=0;px<=W;px+=24){const tree=(px/24)%3===0;x.lineTo(px,H-60-(tree?40:12)*Math.abs(Math.sin(px*0.37)))}x.lineTo(W,H);x.fill();
    x.fillStyle='#e2f6f1';x.font='600 20px Onest,sans-serif';x.fillText('север ↑',W/2-36,H-18);
    x.fillStyle='rgba(6,17,23,.86)';const my=Math.round(H*0.4);x.fillRect(W-250,my,234,62);x.fillStyle='#93b7b0';x.font='14px Onest,sans-serif';x.fillText('Геомагнитная буря, Kp',W-238,my+22);
    for(let k=0;k<=9;k++){x.fillStyle=k<=st.kp?(k>=7?'#ff4d6d':k>=5?'#ffb347':'#38e2c6'):'#1b3a46';x.fillRect(W-238+k*22,my+32,18,18)}}
  return {hint:'Выбери город и силу магнитной бури Kp. Чем сильнее буря, тем южнее видно сияние.',
    buttons:CITIES.map((c,i)=>({t:c[0],on:()=>st.city===i,fn:()=>{st.city=i;stat()}})).concat([{t:'Kp −',fn:()=>{st.kp=Math.max(0,st.kp-1);stat()}},{t:'Kp +',fn:()=>{st.kp=Math.min(9,st.kp+1);stat()}},{t:'Kp сейчас',pri:1,fn:async()=>{const v=st.live!=null?st.live:await loadKp();if(v!=null){st.kp=Math.min(9,Math.round(v));stat()}else toast('Не получилось загрузить текущий Kp. Нужен интернет.')}}]),
    update(dt,t){draw(t)}};
}

/* ---------- молния и гром ---------- */
function buildLightning(host){
  const hb=host.getBoundingClientRect(),W=Math.max(480,Math.round(hb.width*1.5)),H=Math.max(400,Math.round(hb.height*1.5));
  host.innerHTML=`<canvas width="${W}" height="${H}" aria-label="Гроза: молния и гром"></canvas>`;
  const cv=host.querySelector('canvas'),x=cv.getContext('2d');
  const st={bolt:null,flash:0,wait:null,dist:0,real:null,shake:0};
  let ac=null;
  function thunder(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const n=ac.sampleRate*2.5,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+0.02*(Math.random()*2-1))/1.02;d[i]=l*3.5*Math.exp(-i/n*2.2)*(0.6+0.4*Math.sin(i/n*30))}
    const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=260+400/(1+st.dist);const gn=ac.createGain();gn.gain.value=Math.min(0.9,1.6/(0.6+st.dist));s.connect(f).connect(gn).connect(ac.destination);s.start()}catch(e){}}
  function makeBolt(x0,y0,y1){const segs=[];function br(xa,ya,len,ang,w,depth){let xx=xa,yy=ya;while(yy<y1&&len>0){const nx=xx+Math.sin(ang)*14+(rnd()-0.5)*18,ny=yy+Math.cos(ang)*14;segs.push([xx,yy,nx,ny,w]);xx=nx;yy=ny;len-=14;ang+=(rnd()-0.5)*0.35;if(depth<3&&rnd()<0.06)br(xx,yy,len*0.4,ang+(rnd()<0.5?-0.7:0.7),w*0.5,depth+1)}}br(x0,y0,900,(rnd()-0.5)*0.3,4,0);return segs}
  function strike(){if(st.wait)return;st.dist=Math.round((1+rnd()*5)*10)/10;const bx=W*0.15+rnd()*W*0.7;st.bolt=makeBolt(bx,150,H-70);st.flash=1;const delay=st.dist/0.343;st.wait={t0:performance.now(),delay}}
  function realBtn(){if(st.real==null){st.real=performance.now();toast('Считаю… Нажми «Гром!», когда услышишь гром.')}else{const s=(performance.now()-st.real)/1000;st.real=null;const km=s*0.343;const el=$('#labStat');el.hidden=false;el.textContent=`Гром через ${s.toFixed(1)} с → гроза примерно в ${km.toFixed(1)} км.${km<10?' Это близко: уходи в здание!':''}`}}
  function draw(t){const sh=st.shake>0?(rnd()-0.5)*st.shake*14:0;x.save();x.translate(sh,0);
    x.fillStyle='#0a1622';x.fillRect(-20,0,W+40,H);
    for(let i=0;i<9;i++){x.fillStyle=`rgba(${60+i*6},${72+i*6},${88+i*6},.95)`;x.beginPath();x.ellipse(W*(0.1+i*0.1)+Math.sin(t*0.2+i)*10,110+(i%3)*18,150,70,0,0,7);x.fill()}
    x.fillStyle='#07110a';x.fillRect(-20,H-70,W+40,70);for(let i=0;i<6;i++){const hx=W*(0.08+i*0.16);x.fillStyle='#1a1410';x.fillRect(hx,H-100,40,30);x.beginPath();x.moveTo(hx-6,H-100);x.lineTo(hx+20,H-120);x.lineTo(hx+46,H-100);x.fill()}
    if(st.bolt&&st.flash>0){x.strokeStyle=`rgba(255,250,210,${st.flash})`;x.shadowColor='#ffe066';x.shadowBlur=24;st.bolt.forEach(s=>{x.lineWidth=s[4];x.beginPath();x.moveTo(s[0],s[1]);x.lineTo(s[2],s[3]);x.stroke()});x.shadowBlur=0;x.fillStyle=`rgba(255,255,255,${st.flash*0.25})`;x.fillRect(-20,0,W+40,H)}
    x.restore();
    if(st.wait){const s=(performance.now()-st.wait.t0)/1000;x.fillStyle='rgba(6,17,23,.86)';x.fillRect(W/2-170,H/2-40,340,80);x.fillStyle='#e2f6f1';x.font=`700 ${Math.round(W/22)}px Onest,sans-serif`;x.textAlign='center';x.fillText(`считаем: ${s.toFixed(1)} с`,W/2,H/2+10);x.textAlign='left'}}
  return {hint:'Свет долетает мгновенно, а звук идёт около 3 секунд на каждый километр. Нажми «Молния!» и дождись грома.',
    buttons:[{t:'Молния!',pri:1,fn:strike},{t:'Засечь настоящую грозу: вспышка / гром',fn:realBtn}],
    update(dt,t){st.flash=Math.max(0,st.flash-dt*2.2);st.shake=Math.max(0,st.shake-dt*2);
      if(st.wait){const s=(performance.now()-st.wait.t0)/1000;if(s>=st.wait.delay){st.wait=null;st.shake=Math.max(0.3,1-st.dist/6);thunder();const el=$('#labStat');el.hidden=false;el.textContent=`БАХ! Гром пришёл через ${(st.dist/0.343).toFixed(1)} с → молния ударила в ${st.dist} км (раздели секунды на 3).`}}
      draw(t)}};
}

/* ---------- переключение тем ---------- */
let side=$('#labSide');
function renderSide(id){const I=INFO[id],tp=TOPICS.find(t=>t.id===id);
  side.innerHTML=`<h3>${esc(I.title)}</h3><p style="margin:0">${esc(I.intro)}</p><div class="labctl" id="labCtl"></div>
   <p class="lbl" style="margin-top:12px">Шаг за шагом</p><ol>${I.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
   <details open><summary>Интересные факты</summary><ul>${I.facts.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>
   <div class="row" style="margin-top:10px">${tp.layer?`<button class="btn pri" id="labFind">Найти на глобусе сейчас</button>`:tp.find==='aurora'?`<a class="btn pri" href="https://www.swpc.noaa.gov/products/aurora-30-minute-forecast" target="_blank" rel="noopener">Прогноз сияния (NOAA)</a>`:`<button class="btn pri" id="labFind">Проверить прогноз грозы</button>`}</div>`;
  const lf=$('#labFind');if(lf)lf.onclick=()=>findLive(tp.layer)}
function renderCtl(){const box=$('#labCtl');if(!box||!cur)return;
  box.innerHTML=(cur.controls||[]).map((c,i)=>`<button class="btn" data-ci="${i}" aria-pressed="${!!c.get()}">${esc(c.t)}</button>`).join('')+(cur.buttons||[]).map((b,i)=>`<button class="btn${b.pri?' pri':''}" data-bi="${i}"${b.on?` aria-pressed="${!!b.on()}"`:''}>${esc(b.t)}</button>`).join('');
  box.onclick=e=>{const c=e.target.closest('[data-ci]'),b=e.target.closest('[data-bi]');if(c){const k=cur.controls[+c.dataset.ci];k.set(!k.get())}if(b)cur.buttons[+b.dataset.bi].fn();renderCtl()}}
function findLive(layer){
  if(!layer){document.getElementById('t-radar')?.click();toast('Выбери город: если на неделе ожидается гроза или град, пульт покажет предупреждение.');return}
  document.getElementById('t-globe')?.click();
  setTimeout(()=>{const ml=document.getElementById('mLive');if(ml&&ml.getAttribute('aria-pressed')!=='true')ml.click();
    setTimeout(()=>{const b=document.querySelector(`[data-layer="${layer}"]`);if(b&&b.getAttribute('aria-pressed')!=='true')b.click();toast('Включил этот слой. Список событий справа или ниже глобуса.')},400)},300)}
async function pick(id){
  curId=id;try{dispatchEvent(new CustomEvent('sp:act',{detail:'lab:'+id}))}catch(e){}document.querySelectorAll('[data-lt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lt===id));
  try{localStorage.setItem('stormpult:labTopic',id)}catch(e){}
  renderSide(id);const tp=TOPICS.find(t=>t.id===id);const host=$('#lab2d');$('#labStat').hidden=true;labelsEl.innerHTML='';labelEls=[];
  if(tp.d3){host.style.display='none';canvas.style.display='block';$('#labCam').style.display='flex';$('#labHint').textContent='Загружаю 3D…';
    const ok=await ensureThree();if(curId!==id)return;
    if(!ok){cur=null;canvas.style.display='none';$('#labCam').style.display='none';$('#labHint').textContent='3D-модель не загрузилась: нужен интернет и браузер с поддержкой WebGL. Описание и факты — рядом.';return}
    if(cur&&cur.scene)disposeScene(cur.scene);
    cur=id==='hurricane'?buildHurricane(simOpt):id==='volcano'?buildVolcano():id==='tornado'?buildTornado():buildQuake();simOpt=null;
    Object.assign(orb,{th:cur.view.th,ph:cur.view.ph,r:cur.view.r*1.6,tr:cur.view.r,target:cur.view.target.slice()});
    setAuto(!matchMedia('(prefers-reduced-motion:reduce)').matches);makeLabels(cur.labels);
  }else{if(cur&&cur.scene)disposeScene(cur.scene);canvas.style.display='none';$('#labCam').style.display='none';host.style.display='block';
    cur=id==='fire'?buildFire(host):id==='flood'?buildFlood(host):id==='tsunami'?buildTsunami(host):id==='aurora'?buildAurora(host):id==='lightning'?buildLightning(host):buildHail(host)}
  $('#labHint').textContent=cur.hint;renderCtl();
}
function disposeScene(s){s.traverse(o=>{o.geometry&&o.geometry.dispose();const m=o.material;(Array.isArray(m)?m:m?[m]:[]).forEach(mm=>{mm.map&&mm.map.dispose();mm.dispose()})})}
$('#labTabs').addEventListener('click',e=>{const b=e.target.closest('[data-lt]');if(b)pick(b.dataset.lt)});
/* 2D-обновление без three.js */
function loop2d(now){requestAnimationFrame(loop2d);if(!visible||!cur||cur.scene)return;const dt=Math.min(0.05,(now-(loop2d.l||now))/1000);loop2d.l=now;cur.update&&cur.update(dt,now/1000)}
requestAnimationFrame(loop2d);
window.LAB={simStorm(stage,hemi){simOpt={st:stage,hemi,sim:1};pick('hurricane')},show(){visible=true;last=0;if(!curId&&!simOpt){let id='hurricane';try{id=localStorage.getItem('stormpult:labTopic')||id}catch(e){}pick(TOPICS.some(t=>t.id===id)?id:'hurricane')}if(!raf){t0=performance.now();raf=requestAnimationFrame(loop)}if(R)size()},hide(){visible=false}};
if(location.hash==='#lab')window.LAB.show();
})();
