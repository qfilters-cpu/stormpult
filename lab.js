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
.labtabs .lt{flex-direction:column;gap:6px;aspect-ratio:1/1;min-height:0;padding:6px;font-size:13px;font-weight:600;text-align:center;line-height:1.15;hyphens:auto;overflow-wrap:anywhere}
@media(max-width:420px){.labtabs{grid-template-columns:repeat(3,minmax(0,1fr))}.labtabs .lt{aspect-ratio:auto;min-height:84px;font-size:12px}}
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
@media(max-width:600px){.l3{font-size:11px;padding:2px 6px}.lstat{max-width:50%;font-size:13px}.lhint{font-size:13px}}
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
  intro:'Под вулканом на глубине нескольких километров лежит магматический очаг. Когда давление газов в магме становится больше, чем может выдержать порода сверху, магма прорывается по жерлу. Сравни два типа извержения: взрывное с колонной пепла и спокойное, когда лава течёт по склонам, остывает и превращается в новый камень.',
  steps:['Глубоко под землёй порода плавится и собирается в магматический очаг.','Магма легче окружающей породы и медленно поднимается вверх.','В ней растворены газы — как углекислый газ в газировке. Чем ближе к поверхности, тем сильнее они рвутся наружу.','Вязкая магма держит газы, пока не взорвётся: так рождается пепловая колонна стратовулкана.','Жидкая базальтовая магма отпускает газы спокойно и течёт рекой — так растут щитовые вулканы.'],
  facts:['Конус стратовулкана — это слоёный пирог из пепла и застывшей лавы, накопленный за тысячи извержений. Его видно в разрезе.','Мауна-Кеа на Гавайях, если считать от подножия на дне океана, выше Эвереста — около 10 км.','Самый высокий вулкан в Солнечной системе — Олимп на Марсе, почти 22 км.','После извержения Тамбора в 1815 году пепел закрыл солнце, и 1816-й назвали «годом без лета».','Ключевская Сопка на Камчатке — самый высокий действующий вулкан Евразии, около 4,75 км.','Лава снаружи быстро покрывается коркой, а внутри потока может оставаться жидкой неделями. Когда поток вытекает, остаются пустые лавовые трубы-пещеры.','В пепловой колонне частицы трутся друг о друга и электризуются — поэтому над извергающимся вулканом бьют молнии.','Тепловизоры на спутниках видят горячую лаву даже сквозь дым — так NASA замечает извержения, которые ты видишь на глобусе.']},
 quake:{title:'Землетрясение: магнитуда и баллы',
  intro:'Под городом или рядом с ним лопается порода, и от очага бегут волны. Выбери силу землетрясения, расстояние и глубину очага — и посмотри, какие дома выстоят. В городе пять разных домов: от старого кирпичного до сейсмостойкой башни.',
  steps:['Плиты земной коры сцеплены и годами копят напряжение, как сжатая пружина.','В очаге — гипоцентре — порода лопается. Точка на поверхности прямо над ним называется эпицентром.','Магнитуда показывает, сколько энергии выделилось в очаге. У землетрясения она одна.','Баллы показывают, как сильно трясёт в конкретном месте. Чем дальше от эпицентра и чем глубже очаг, тем меньше баллов.','Первой приходит быстрая P-волна — дрожат окна. Потом S-волна, она раскачивает дома сильнее всего.'],
  facts:['Старые кирпичные дома без армирования — самые хрупкие: кладка трескается уже при 6–7 баллах.','Деревянные дома лёгкие и гибкие, поэтому часто переживают сильные толчки лучше кирпичных.','Сейсмостойкие небоскрёбы ставят на резиновые опоры-сейсмоизоляторы, а наверху вешают огромный маятник-демпфер. В башне Тайбэй 101 он весит 660 тонн.','Каждая ступень магнитуды — это примерно в 32 раза больше энергии. M7 мощнее M5 примерно в 1000 раз.','В России сейсмоопасные районы — Камчатка, Курилы, Байкал, Кавказ и Алтай. Там действуют особые правила строительства.']},
 fire:{title:'Какие бывают лесные пожары',
  intro:'Огню нужны топливо, кислород и жар. Выбери тип пожара, поверни джойстиком ветер и посмотри, как меняется огонь. Можно поджигать пальцем, рубить просеки и сбрасывать воду с самолёта.',
  steps:['Низовой пожар — самый частый: горят трава, хвоя, сухие ветки под деревьями. Деревья часто выживают.','При сильном ветре и засухе низовой огонь может забраться по стволам вверх и стать верховым.','Верховой пожар бежит по кронам, очень быстро. Ветер уносит горящие угольки и зажигает новые очаги впереди.','Торфяной пожар тлеет под землёй. Сверху почти не видно пламени, но идёт густой дым, и потушить его очень трудно.','Степной пожар идёт по сухой траве и при ветре мчится быстрее бегущего человека.'],
  facts:['Огонь бежит быстрее вверх по склону и по направлению ветра: пламя заранее сушит и греет топливо впереди.','Просека и минерализованная полоса — вспаханная земля — останавливают низовой огонь: ему нечего есть.','Самолёт-амфибия Бе-200 набирает 12 тонн воды за 14 секунд, скользя по озеру.','Летом 2010 года горели торфяники под Москвой, и город несколько недель стоял в дыму.','Почти все лесные пожары в России начинаются из-за людей: костры, окурки, палы травы.']},
 flood:{title:'Откуда берётся наводнение',
  intro:'Река выходит из берегов, когда воды приходит больше, чем русло успевает унести. Запусти сценарий или двигай ползунок дождя сам. Смотри на график: жёлтая линия — край берега. Попробуй разные склоны — лес, поле, город — и построй дамбу.',
  steps:['Вода приходит с дождём или с тающим снегом.','Часть впитывается в землю. Лес впитывает много, как губка, а асфальт города почти ничего.','Остальное стекает в реку, и через несколько часов уровень поднимается.','Когда вода выше края берега, она заливает пойму — низину вдоль реки, где стоят дома.','Дамба держит воду в русле. Но если вода поднимется выше дамбы, она хлынет разом — это опаснее всего.'],
  facts:['Половодье бывает каждую весну, когда тает снег. Паводок — это быстрый подъём воды после ливня.','В городе ливень превращается в наводнение быстрее: вода не впитывается и сразу бежит в реку.','В 2012 году город Крымск затопило за одну ночь: за сутки выпало больше осадков, чем обычно за несколько месяцев.','Санкт-Петербург от наводнений с Финского залива защищает дамба длиной около 25 км с воротами для кораблей.','Мутная коричневая вода при наводнении — это смытая почва и песок.']},
 tornado:{title:'Как рождается торнадо',
  intro:'Торнадо — самый быстрый ветер на Земле, но маленький: воронка обычно шириной от десятков до сотен метров. Он опускается из особого грозового облака — суперячейки, которое само медленно вращается.',
  steps:['Тёплый влажный воздух у земли и холодный сухой наверху — атмосфера становится неустойчивой, как пружина.','Ветер внизу и на высоте дует с разной скоростью и в разные стороны, и воздух закручивается горизонтальным валом.','Мощный восходящий поток грозы поднимает этот вал и ставит вертикально — облако начинает вращаться. Это мезоциклон.','Вращение сжимается и ускоряется, как фигуристка, прижавшая руки, и из облака опускается воронка.','Когда воронка касается земли, это уже торнадо. Он поднимает облако обломков и пыли.'],
  facts:['Силу торнадо оценивают по шкале Фудзиты (EF0–EF5) — по разрушениям, потому что приборы редко переживают встречу с воронкой.','Больше всего торнадо в США, на Великих равнинах. Это место называют «Аллеей торнадо».','Торнадо бывают и в России: в 1984 году под Ивановом прошли сильнейшие смерчи в истории страны.','По-русски торнадо называют смерчем, а над водой — водяным смерчем. Летом водяные смерчи нередко видно у побережья Чёрного моря, в том числе у Сочи и Батуми.','Радар видит торнадо по «крючку» на краю грозы и по ветру, который в соседних точках дует в противоположные стороны.']},
 tsunami:{title:'Как идёт цунами',
  intro:'Цунами — волна, которая захватывает всю толщу океана от дна до поверхности. Её рождает землетрясение под водой, оползень или извержение. Посмотри, как она мчится через океан и вырастает у берега.',
  steps:['Под дном океана плиты резко сдвигаются, и участок дна подскакивает на метры вверх.','Над ним поднимается вся вода — на поверхности появляется пологий холм шириной в сотню километров.','Холм расползается волнами. В открытом океане они бегут со скоростью около 700–800 км/ч, но высотой меньше метра.','У берега глубина падает, волна тормозит, задние части нагоняют передние — и она растёт в высоту.','Часто перед волной море отступает от берега. Это сигнал: нужно сразу уходить повыше.'],
  facts:['Скорость цунами зависит только от глубины: на 4 км глубины — как у пассажирского самолёта.','Цунами 2004 года в Индийском океане за 7 часов дошло до Африки.','В 1952 году цунами разрушило город Северо-Курильск на Курилах. После этого в СССР создали службу предупреждения о цунами.','Цунами — это серия волн с промежутками в 10–60 минут. Первая часто не самая большая.','Японское слово «цунами» значит «волна в гавани»: рыбаки в море её не замечали, а на берегу находили разрушения.']},
 aurora:{title:'Откуда берётся полярное сияние',
  intro:'Солнце всё время выдувает поток заряженных частиц — солнечный ветер. Магнитное поле Земли ловит их и направляет к полюсам. Там они врезаются в воздух на высоте 100–300 км и заставляют его светиться.',
  steps:['На Солнце происходит вспышка или выброс плазмы, и в сторону Земли летит облако частиц.','Через 1–3 дня оно долетает и раскачивает магнитное поле Земли — начинается магнитная буря.','Частицы скользят вдоль линий магнитного поля к полярным районам.','Они сталкиваются с атомами кислорода и азота, а те отдают энергию светом: зелёным и красным — кислород, синим и фиолетовым — азот.','Чем сильнее буря (индекс Kp), тем шире овал сияния и тем южнее его видно.'],
  facts:['Индекс Kp от 0 до 9 показывает силу магнитной бури. При Kp 7–8 сияние бывает видно даже под Москвой.','В мае и октябре 2024 года сильные бури показали сияние в Москве и даже на юге России.','Зелёный цвет даёт кислород на высоте около 100–150 км, красный — кислород выше 200 км.','Камера телефона видит сияние ярче, чем глаз: попробуй снять северную часть неба при Kp от 6.','Сияние бывает и на других планетах: на Юпитере и Сатурне оно огромное.']},
 lightning:{title:'Как работает молния',
  intro:'Грозовое облако заряжается, как гигантская батарейка. Когда напряжение становится слишком большим, проскакивает искра длиной в километры. Посмотри, как молния выбирает, куда ударить, и попробуй посчитать расстояние до грозы по грому.',
  steps:['В облаке льдинки и крупа трутся и сталкиваются: низ облака заряжается минусом, верх — плюсом.','Из облака вниз ступеньками ползёт слабый светящийся канал — ступенчатый лидер.','Навстречу ему с высоких и острых предметов поднимаются искры. Где они встретятся с лидером — туда и ударит молния.','По готовому каналу проходит главный удар — ток в десятки тысяч ампер.','Воздух в канале за миг нагревается до 30 000 °C и взрывается. Это и есть гром.'],
  facts:['Свет приходит мгновенно, а звук — около 3 секунд на километр. Посчитай секунды до грома и раздели на 3.','Правило 30/30: если гром пришёл меньше чем через 30 секунд, пора в укрытие. Выходить можно через 30 минут после последнего грома.','Громоотвод не притягивает беду, а безопасно отводит ток по проводу в землю.','Большинство молний бьют внутри облака и до земли не долетают.','В Останкинскую башню молния попадает десятки раз в год.']},
 hail:{title:'Как растёт градина',
  intro:'Град рождается в мощном грозовом облаке. Восходящий поток воздуха подбрасывает ледяные крупинки вверх, они обрастают льдом, падают и снова взлетают. Двигай ползунок силы потока и смотри, какого размера град упадёт на землю.',
  steps:['Тёплый влажный воздух у земли поднимается вверх со скоростью десятки метров в секунду.','Выше уровня 0 °C в облаке много переохлаждённой воды: она жидкая, хотя холоднее нуля.','Ледяная крупинка сталкивается с этими каплями, и они намерзают на неё слоем льда.','Поток снова подбрасывает градину — и она обрастает ещё одним слоем. Поэтому градина в разрезе похожа на луковицу.','Когда градина становится слишком тяжёлой для потока, она падает на землю.'],
  facts:['Самая большая официально измеренная градина упала в США в 2010 году: 20 см в диаметре.','Для града размером с мяч для гольфа нужен восходящий поток около 30 м/с — больше 100 км/ч.','Если разрезать градину, по слоям можно посчитать, сколько раз она летала вверх-вниз.','Чаще всего град бывает летом, в жару: нужна очень сильная гроза.','На юге России по градовым облакам стреляют ракетами с реагентом, чтобы градины не успевали вырасти.']}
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
  cur.labels.forEach((l,i)=>{const el=labelEls[i];const show=!l.when||l.when();const p=typeof l.p==='function'?l.p():l.p;if(l.dyn&&show){const tx=l.dyn();if(el.textContent!==tx)el.textContent=tx}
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
/* ---------- 3D: вулкан (рельеф, пепел, лава, которая течёт и застывает) ---------- */
function noiseGen(seed){const p=new Uint8Array(512);const pm=[...Array(256).keys()];let s=seed;const r=()=>((s=(s*16807)%2147483647)/2147483647);
  for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[pm[i],pm[j]]=[pm[j],pm[i]]}for(let i=0;i<512;i++)p[i]=pm[i&255];
  const v=(ix,iy)=>p[(p[ix&255]+(iy&255))&511]/255;
  const n=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);const a=v(ix,iy),b=v(ix+1,iy),c=v(ix,iy+1),d=v(ix+1,iy+1);return (a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy)*2-1};
  return (x,y,o=4)=>{let t=0,a=0.5,f=1;for(let i=0;i<o;i++){t+=a*n(x*f,y*f);f*=2.03;a*=0.5}return t}}
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function puffTex(soft){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  if(soft){const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
  else for(let i=0;i<26;i++){const a=rnd()*6.28,d=rnd()*30,r=16+rnd()*26,cx=64+Math.cos(a)*d,cy=64+Math.sin(a)*d;const g=x.createRadialGradient(cx,cy,0,cx,cy,r);const b=200+Math.floor(rnd()*55);
    g.addColorStop(0,`rgba(${b},${b},${b},.55)`);g.addColorStop(1,`rgba(${b},${b},${b},0)`);x.fillStyle=g;x.fillRect(0,0,128,128)}
  return new T.CanvasTexture(c)}
function spriteCloud(n,tex,additive){
  const g=new T.BufferGeometry(),pos=new Float32Array(n*3),col=new Float32Array(n*4),siz=new Float32Array(n);
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('rgba',new T.BufferAttribute(col,4));g.setAttribute('size',new T.BufferAttribute(siz,1));
  const m=new T.ShaderMaterial({uniforms:{map:{value:tex},scale:{value:600}},transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
    vertexShader:'attribute float size;attribute vec4 rgba;varying vec4 vC;uniform float scale;void main(){vC=rgba;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*scale/max(0.1,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);float a=vC.a*t.a;if(a<0.004)discard;gl_FragColor=vec4(vC.rgb*t.rgb,a);}'});
  const o=new T.Points(g,m);o.frustumCulled=false;
  const S={x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),r:new Float32Array(n),g:new Float32Array(n),b:new Float32Array(n),a:new Float32Array(n),s:new Float32Array(n)};
  const idx=new Uint32Array(n).map((_,i)=>i),dep=new Float32Array(n);
  function flush(sort){m.uniforms.scale.value=R.domElement.height/(2*Math.tan(cam.fov*PI/360));
    if(sort){const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;for(let i=0;i<n;i++){const dx=S.x[i]-cx,dy=S.y[i]-cy,dz=S.z[i]-cz;dep[i]=dx*dx+dy*dy+dz*dz}idx.sort((a,b)=>dep[b]-dep[a])}
    for(let k=0;k<n;k++){const i=idx[k];pos[k*3]=S.x[i];pos[k*3+1]=S.y[i];pos[k*3+2]=S.z[i];col[k*4]=S.r[i];col[k*4+1]=S.g[i];col[k*4+2]=S.b[i];col[k*4+3]=S.a[i];siz[k]=S.s[i]}
    g.attributes.position.needsUpdate=true;g.attributes.rgba.needsUpdate=true;g.attributes.size.needsUpdate=true}
  return {o,S,flush,n}}

function buildVolcano(){
  const s=new T.Scene();
  const N=129,SZ=34,CELL=SZ/(N-1),YB=-9;
  const st={kind:'strato',cut:false,erupt:true,night:false,thermal:false,pyro:null,bolt:0,boltT:1.5,tick:0,rockCells:0,front:null,newRock:null};
  const amb=new T.AmbientLight(0xffffff,0.35),sun=new T.DirectionalLight(0xfff0dc,1.6),hemi=new T.HemisphereLight(0xbcd8ff,0x3b2d22,0.5);sun.position.set(-20,14,10);s.add(amb,sun,hemi);
  const vent=new T.PointLight(0xff4a12,0,36,2);s.add(vent);const flashL=new T.PointLight(0xbfd8ff,0,60,1.2);s.add(flashL);
  const sky=c=>{const cv=document.createElement('canvas');cv.width=4;cv.height=256;const x=cv.getContext('2d');const g=x.createLinearGradient(0,0,0,256);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t};
  const SKY={day:sky(['#5d8fc0','#a9c6de','#dfe6e4']),night:sky(['#02040a','#0a1424','#1c2230'])};
  const cut=new T.Plane(new T.Vector3(0,0,-1),0);
  const root=new T.Group();s.add(root);
  const G=new Float32Array(N*N),G0=new Float32Array(N*N),L=new Float32Array(N*N),TT=new Float32Array(N*N),rock=new Float32Array(N*N),heat=new Float32Array(N*N),dL=new Float32Array(N*N),dQ=new Float32Array(N*N);
  const base=new Float32Array(N*N*3),crk=new Float32Array(N*N);let terrain,lavaM,skirt,plane,trees,treeCell=[],treeBurn,fountain,plume,bombs,pyro,boltLine;
  const ix=(i,j)=>j*N+i,X=i=>-SZ/2+i*CELL;
  const gAt=(x,z)=>{const i=Math.max(0,Math.min(N-2,(x+SZ/2)/CELL)),j=Math.max(0,Math.min(N-2,(z+SZ/2)/CELL));const i0=Math.floor(i),j0=Math.floor(j),fx=i-i0,fz=j-j0;
    const a=G[ix(i0,j0)]+L[ix(i0,j0)],b=G[ix(i0+1,j0)]+L[ix(i0+1,j0)],c=G[ix(i0,j0+1)]+L[ix(i0,j0+1)],d=G[ix(i0+1,j0+1)]+L[ix(i0+1,j0+1)];return a+(b-a)*fx+(c-a)*fz+(a-b-c+d)*fx*fz};
  function height(x,z,kind,nz){const r=Math.hypot(x,z),a=Math.atan2(z,x);const w=nz(x*0.18,z*0.18,3);const rr=r*(1+0.13*w);let h;
    if(kind==='strato'){h=11/(1+Math.pow(rr/4.3,2.2));
      const gul=Math.pow(Math.abs(Math.sin(a*9+nz(x*0.25,z*0.25,2)*3+r*0.2)),0.7);h*=1-0.1*gul*sstep(1.4,3,r)*(1-sstep(9,13,r));
      h-=2.4*Math.max(0,1-Math.pow(r/1.3,2));h+=0.2*Math.exp(-Math.pow((r-1.3)/0.35,2));
      h+=nz(x*0.55,z*0.55,4)*0.32*sstep(0.8,2.5,r);
      h+=Math.max(0,nz(x*0.11+7,z*0.11-3,3))*2.2*sstep(8,14,r);
    }else{h=4.6*Math.exp(-Math.pow(rr/8.5,1.45));
      h-=1.25*Math.exp(-Math.pow(r/1.75,6));
      const gul=Math.pow(Math.abs(Math.sin(a*5+nz(x*0.2,z*0.2,2)*1.5)),0.5);h-=0.55*(1-gul)*sstep(1.8,3.5,r)*(1-sstep(10,14,r));
      const br=Math.atan2(Math.sin(a-0.95),Math.cos(a-0.95));h-=0.5*Math.exp(-br*br/0.08)*sstep(0.8,1.8,r)*(1-sstep(2.4,4,r));
      h+=0.45*Math.exp(-Math.pow((z+0.35*x)/1.2,2))*sstep(1.5,3,r)*(1-sstep(8,13,r));
      h+=nz(x*0.6,z*0.6,4)*0.16;h+=Math.max(0,nz(x*0.1+3,z*0.1,3))*1.6*sstep(9,16,r)}
    const e=Math.max(Math.abs(x),Math.abs(z));h*=1-sstep(17,20,e)*0.6;return h+0.25}
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  function baseColor(i,j,kind,nz){const k=ix(i,j),h=G0[k],x=X(i),z=X(j),r=Math.hypot(x,z);
    const sl=Math.hypot(G0[ix(Math.min(N-1,i+1),j)]-G0[ix(Math.max(0,i-1),j)],G0[ix(i,Math.min(N-1,j+1))]-G0[ix(i,Math.max(0,j-1))])/(2*CELL);
    const n=nz(x*0.9,z*0.9,3),n2=nz(x*3.1+9,z*3.1,2);let c;
    const grass=mix([0.2,0.31,0.14],[0.33,0.4,0.2],0.5+0.5*n),forest=[0.12,0.22,0.1],rockC=mix([0.33,0.29,0.26],[0.46,0.41,0.36],0.5+0.5*n2),ash=mix([0.2,0.185,0.18],[0.3,0.27,0.25],0.5+0.5*n2);
    if(kind==='strato'){c=mix(n>0.1?forest:grass,rockC,sstep(1.4,3.2,h+n*0.8)+sstep(0.7,1.3,sl)*0.6);c=mix(c,ash,sstep(4.5,6.2,h+n));
      const snow=sstep(6.3,7.1,h+n*0.9-0.6*Math.max(0,n2))*(1-sstep(2.2,3.2,sl))*(r>1.6?1:0);c=mix(c,[0.93,0.95,0.98],snow);
      if(r<1.4)c=mix([0.32,0.17,0.12],[0.18,0.14,0.13],sstep(0.4,1.3,r));
    }else{const flowLines=0.5+0.5*Math.sin(Math.atan2(z,x)*23+nz(x*0.4,z*0.4,2)*6);
      c=mix([0.36,0.26,0.19],[0.52,0.37,0.26],flowLines*0.6+0.3*n2);c=mix(c,[0.36,0.2,0.14],0.25*Math.max(0,n));c=mix(c,mix(grass,forest,0.5+0.5*n2),(1-sstep(1.2,2.6,h+n))*sstep(4,7,r));if(r<1.9)c=mix([0.24,0.13,0.1],c,sstep(1.2,1.9,r))}
    const v=0.92+0.16*n2;return [c[0]*v,c[1]*v,c[2]*v]}
  function sectionTexture(kind){const W=1024,H=512,Y1=13,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
    const px=v=>(v+SZ/2)/SZ*W,py=v=>(Y1-v)/(Y1-YB)*H,row=Math.floor(N/2),prof=i=>G0[ix(i,row)];
    for(let yy=0;yy<H;yy++){const y=Y1-yy/H*(Y1-YB);const band=Math.floor((y-YB)*1.6);x.fillStyle=y<0?['#4a3a2c','#56442f','#3f3226','#5e4a35'][band&3]:'#000';x.fillRect(0,yy,W,1)}
    for(let i=0;i<N-1;i++){const x0=px(X(i)),x1=px(X(i+1)),top=prof(i);for(let y=0;y<top;y+=0.06){const d=top-y;let c;
        if(kind==='strato')c=Math.floor(d/0.42)%2?'#7d6c5a':'#3d3532';else c=Math.floor(d/0.22)%2?'#2b2624':'#3a322e';if(d<0.1)c=kind==='strato'?'#5a5049':'#1d1a19';
        x.fillStyle=c;x.fillRect(x0,py(y+0.06),x1-x0+1,py(y)-py(y+0.06)+1)}}
    const glow=(cx,cy,rx,ry)=>{const g=x.createRadialGradient(px(cx),py(cy),2,px(cx),py(cy),rx/SZ*W);g.addColorStop(0,'#fff3b0');g.addColorStop(0.35,'#ff9a2a');g.addColorStop(0.8,'#c2310b');g.addColorStop(1,'#5a1405');x.fillStyle=g;x.beginPath();x.ellipse(px(cx),py(cy),rx/SZ*W,ry/(Y1-YB)*H,0,0,7);x.fill()};
    if(kind==='strato'){glow(0,-6.2,5.2,1.9);const topY=prof(Math.floor(N/2))-0.2;const gr=x.createLinearGradient(0,py(-5),0,py(topY));gr.addColorStop(0,'#ff8a1f');gr.addColorStop(1,'#ffd66b');x.fillStyle=gr;
      x.beginPath();x.moveTo(px(-0.45),py(-4.6));x.lineTo(px(-0.3),py(topY));x.lineTo(px(0.3),py(topY));x.lineTo(px(0.45),py(-4.6));x.fill();
      x.strokeStyle='#ff7a1f';x.lineWidth=5;x.beginPath();x.moveTo(px(0.2),py(1.5));x.lineTo(px(3),py(3.2));x.lineTo(px(3.5),py(2.6));x.stroke();x.beginPath();x.moveTo(px(-0.2),py(-2.5));x.lineTo(px(-4),py(-2.3));x.stroke()}
    else{const g=x.createLinearGradient(0,py(YB),0,py(-3));g.addColorStop(0,'rgba(255,120,30,.9)');g.addColorStop(1,'rgba(255,120,30,.2)');x.fillStyle=g;x.beginPath();x.moveTo(px(-4),py(YB));x.quadraticCurveTo(px(-1),py(-4),px(-0.6),py(-3.2));x.lineTo(px(0.6),py(-3.2));x.quadraticCurveTo(px(1),py(-4),px(4),py(YB));x.fill();
      glow(0,-2.6,3.2,0.9);const topY=prof(Math.floor(N/2))-0.1;x.fillStyle='#ffb347';x.fillRect(px(-0.28),py(topY),px(0.28)-px(-0.28),py(-2)-py(topY));x.strokeStyle='#ff8a1f';x.lineWidth=4;x.beginPath();x.moveTo(px(0.1),py(-1));x.lineTo(px(5),py(0.4));x.stroke()}
    x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(0,0);x.lineTo(0,py(prof(0)));for(let i=0;i<N;i++)x.lineTo(px(X(i)),py(prof(i)));x.lineTo(W,0);x.closePath();x.fill();x.globalCompositeOperation='source-over';
    const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;return {tx,w:SZ,h:Y1-YB,cy:(Y1+YB)/2}}
  function build(){
    root.clear();const nz=noiseGen(st.kind==='strato'?11:29);const clip=st.cut?[cut]:[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=ix(i,j);G0[k]=G[k]=height(X(i),X(j),st.kind,nz);L[k]=0;TT[k]=0;rock[k]=0;heat[k]=0}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=baseColor(i,j,st.kind,nz),k=ix(i,j);crk[k]=0.5+0.5*nz(X(i)*1.7+40,X(j)*1.7,2);base[k*3]=Math.pow(c[0],2.2);base[k*3+1]=Math.pow(c[1],2.2);base[k*3+2]=Math.pow(c[2],2.2)}
    const geo=new T.PlaneGeometry(SZ,SZ,N-1,N-1);geo.rotateX(-PI/2);const P=geo.attributes.position.array;for(let k=0;k<N*N;k++)P[k*3+1]=G[k];
    geo.setAttribute('color',new T.BufferAttribute(new Float32Array(N*N*3),3));geo.computeVertexNormals();
    terrain=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0,clippingPlanes:clip,side:T.DoubleSide}));root.add(terrain);
    const lg=new T.PlaneGeometry(SZ,SZ,N-1,N-1);lg.rotateX(-PI/2);lg.setAttribute('color',new T.BufferAttribute(new Float32Array(N*N*3),3));
    lavaM=new T.Mesh(lg,new T.MeshBasicMaterial({vertexColors:true,clippingPlanes:clip}));lavaM.visible=st.kind==='shield';root.add(lavaM);
    /* бока «диорамы» */
    const sk=[];const edge=(i,j)=>G[ix(i,j)];const push=(ax,az,ay,bx,bz,by)=>{sk.push(ax,ay,az,bx,by,bz,ax,YB,az, bx,by,bz,bx,YB,bz,ax,YB,az)};
    for(let i=0;i<N-1;i++){push(X(i),-SZ/2,edge(i,0),X(i+1),-SZ/2,edge(i+1,0));push(X(i+1),SZ/2,edge(i+1,N-1),X(i),SZ/2,edge(i,N-1));push(-SZ/2,X(i+1),edge(0,i+1),-SZ/2,X(i),edge(0,i));push(SZ/2,X(i),edge(N-1,i),SZ/2,X(i+1),edge(N-1,i+1))}
    const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(sk),3));sg.computeVertexNormals();
    skirt=new T.Mesh(sg,new T.MeshStandardMaterial({color:0x4d3c2c,roughness:1,side:T.DoubleSide,clippingPlanes:clip}));root.add(skirt);
    const sec=sectionTexture(st.kind);plane=new T.Mesh(new T.PlaneGeometry(sec.w,sec.h),new T.MeshBasicMaterial({map:sec.tx,transparent:true,side:T.DoubleSide}));plane.position.set(0,sec.cy,0.002);plane.visible=st.cut;root.add(plane);
    /* лес */
    const TN=420,cone=new T.ConeGeometry(0.22,0.75,6);cone.translate(0,0.37,0);trees=new T.InstancedMesh(cone,new T.MeshStandardMaterial({roughness:1,clippingPlanes:clip}),TN);treeCell=[];treeBurn=new Uint8Array(TN);
    const m4=new T.Matrix4(),col=new T.Color();let n=0,tries=0;while(n<TN&&tries<20000){tries++;const x=(rnd()-0.5)*SZ*0.92,z=(rnd()-0.5)*SZ*0.92,i=Math.round((x+SZ/2)/CELL),j=Math.round((z+SZ/2)/CELL),k=ix(i,j),h=G[k];
      const lim=st.kind==='strato'?3.0:1.3;if(h>lim||Math.hypot(x,z)<(st.kind==='strato'?5:7)||nz(x*0.35,z*0.35,2)<-0.05)continue;const sc=0.7+rnd()*0.8;
      m4.makeScale(sc,sc*(0.9+rnd()*0.5),sc);m4.setPosition(x,h-0.05,z);trees.setMatrixAt(n,m4);col.setRGB(0.1+rnd()*0.06,0.24+rnd()*0.1,0.1);trees.setColorAt(n,col);treeCell.push([k,x,z,sc,h]);n++}
    trees.count=n;root.add(trees);
    plume=spriteCloud(st.kind==='strato'?1500:260,puffTex(false),false);root.add(plume.o);
    bombs=spriteCloud(st.kind==='strato'?120:520,puffTex(true),false);root.add(bombs.o);
    pyro=spriteCloud(700,puffTex(false),false);root.add(pyro.o);
    const PS=plume.S;for(let i=0;i<plume.n;i++){PS.a[i]=0}plume.seed=Float32Array.from({length:plume.n},()=>rnd());plume.u=Float32Array.from({length:plume.n},()=>rnd());
    bombs.v=new Float32Array(bombs.n*4);for(let i=0;i<bombs.n;i++){resetBomb(i);bombs.v[i*4+3]=rnd()*2}
    boltLine=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xe6f0ff,transparent:true,opacity:0,blending:T.AdditiveBlending}));root.add(boltLine);
    st.pyro=null;st.rockCells=0;st.front=null;st.newRock=null;recolor();updateTerrain(false);applyLook();
  }
  const top=()=>gAt(0,0);
  function resetBomb(i){const S=bombs.S,v=bombs.v,a=rnd()*6.28;const strato=st.kind==='strato';const sp=strato?0.6+rnd()*2.2:0.12+rnd()*0.5,up=strato?7+rnd()*7:3+rnd()*4.5;
    v[i*4]=Math.cos(a)*sp;v[i*4+1]=up;v[i*4+2]=Math.sin(a)*sp;v[i*4+3]=0;S.x[i]=(rnd()-0.5)*0.5;S.z[i]=(rnd()-0.5)*0.5;S.y[i]=top()+0.2}
  function lavaColor(t){if(t>0.92)return [1,0.88,0.45];if(t>0.6)return mix([1,0.42,0.04],[1,0.88,0.45],(t-0.6)/0.32);if(t>0.35)return mix([0.62,0.07,0.02],[1,0.5,0.06],(t-0.35)/0.25);return mix([0.09,0.075,0.07],[0.62,0.07,0.02],Math.max(0,(t-0.15)/0.2))}
  function thermal(v){return v<0.25?mix([0.05,0.03,0.25],[0.45,0.05,0.55],v/0.25):v<0.5?mix([0.45,0.05,0.55],[0.95,0.25,0.1],(v-0.25)/0.25):v<0.8?mix([0.95,0.25,0.1],[1,0.85,0.2],(v-0.5)/0.3):mix([1,0.85,0.2],[1,1,1],(v-0.8)/0.2)}
  function recolor(){const C=terrain.geometry.attributes.color.array;for(let k=0;k<N*N;k++){let c;
      if(st.thermal)c=thermal(Math.min(1,0.08+heat[k]*0.7+(G0[k]>0?0:0)));
      else if(rock[k]>0){const f=Math.min(1,rock[k]);c=mix([base[k*3],base[k*3+1],base[k*3+2]],[0.012,0.011,0.011],f);if(heat[k]>0.05)c=mix(c,[0.35,0.05,0.02],Math.min(1,heat[k]*0.6))}
      else c=[base[k*3],base[k*3+1],base[k*3+2]];C[k*3]=c[0];C[k*3+1]=c[1];C[k*3+2]=c[2]}
    terrain.geometry.attributes.color.needsUpdate=true}
  function updateTerrain(normals){const P=terrain.geometry.attributes.position.array;for(let k=0;k<N*N;k++)P[k*3+1]=G[k];terrain.geometry.attributes.position.needsUpdate=true;if(normals)terrain.geometry.computeVertexNormals()}
  function updateLava(t){const P=lavaM.geometry.attributes.position.array,C=lavaM.geometry.attributes.color.array;
    for(let k=0;k<N*N;k++){if(L[k]>0.004){P[k*3+1]=G[k]+Math.max(L[k],0.04)+0.03;const gl=sstep(0.5,0.95,TT[k]+0.5*crk[k]-0.38+0.05*Math.sin(t*2+crk[k]*25));const cr=0.012+0.02*crk[k];const c=st.thermal?thermal(0.55+TT[k]*0.45):mix([cr,cr*0.92,cr*0.9],lavaColor(TT[k]),gl);const f=0.9+0.1*Math.sin(t*3+crk[k]*40);C[k*3]=c[0]*f;C[k*3+1]=c[1]*f;C[k*3+2]=c[2]*f}else{P[k*3+1]=G[k]-0.08;C[k*3]=C[k*3+1]=C[k*3+2]=0.01}}
    lavaM.geometry.attributes.position.needsUpdate=true;lavaM.geometry.attributes.color.needsUpdate=true}
  function applyLook(){const nt=st.night;s.background=nt?SKY.night:SKY.day;s.fog=new T.Fog(nt?0x0a1220:0xc9d6dc,60,140);
    amb.intensity=nt?0.1:0.35;sun.intensity=nt?0.18:1.6;sun.color.set(nt?0x9db4ff:0xfff0dc);hemi.intensity=nt?0.08:0.5}
  /* симуляция лавы */
  let lavaOn=false;
  function lavaStep(h){const src=st.kind==='shield'&&st.erupt;let any=false;dL.fill(0);dQ.fill(0);
    if(src){const R0=1.0/CELL,c=(N-1)/2;for(let j=Math.floor(c-R0);j<=Math.ceil(c+R0);j++)for(let i=Math.floor(c-R0);i<=Math.ceil(c+R0);i++){if(Math.hypot(i-c,j-c)>R0)continue;const k=ix(i,j);const add=0.3*h;TT[k]=(TT[k]*L[k]+add)/(L[k]+add);L[k]+=add}}
    for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=ix(i,j);const l=L[k];if(l<=0.0005)continue;any=true;if(TT[k]<0.2)continue;
      const H0=G[k]+l;const nb=[k-1,k+1,k-N,k+N];let S=0;const d=[0,0,0,0];for(let q=0;q<4;q++){const dd=H0-G[nb[q]]-L[nb[q]];if(dd>0){d[q]=dd;S+=dd}}
      if(S<=0)continue;const mob=16*TT[k]*TT[k]*TT[k];const out=Math.min(l*0.24,mob*S*h);for(let q=0;q<4;q++)if(d[q]>0){const f=out*d[q]/S;dL[nb[q]]+=f;dQ[nb[q]]+=f*TT[k]}dL[k]-=out;dQ[k]-=out*TT[k]}
    for(let k=0;k<N*N;k++){if(dL[k]!==0){const q=TT[k]*L[k]+dQ[k];L[k]+=dL[k];TT[k]=L[k]>1e-6?Math.max(0,Math.min(1,q/L[k])):0}
      if(L[k]>0.0005){const cool=(0.009+0.011/(L[k]+0.08))*h;TT[k]-=cool;heat[k]=Math.max(heat[k],TT[k]);
        if(TT[k]<0.17){G[k]+=L[k];rock[k]=1;L[k]=0;TT[k]=0;st.dirty=true;st.rockCells++;st.newRock=k}}
      else if(L[k]>0){L[k]=0}
      if(heat[k]>0&&L[k]<=0.0005)heat[k]=Math.max(0,heat[k]-h*0.01)}
    lavaOn=any||src}
  function burnTrees(test){const m4=new T.Matrix4(),col=new T.Color();let ch=false;for(let n=0;n<treeCell.length;n++){if(treeBurn[n])continue;const [k,x,z,sc]=treeCell[n];if(test(k,x,z)){treeBurn[n]=1;ch=true;
      m4.makeScale(sc*0.5,sc*0.45,sc*0.5);m4.setPosition(x,G[k]-0.05,z);trees.setMatrixAt(n,m4);col.setRGB(0.05,0.045,0.04);trees.setColorAt(n,col)}}
    if(ch){trees.instanceMatrix.needsUpdate=true;trees.instanceColor.needsUpdate=true}}
  function startPyro(){if(st.kind!=='strato'){toast('Пирокластические потоки бывают у взрывных вулканов. Включи «Взрывное».');return}
    const a0=orb.th+(rnd()-0.5)*0.5;const path=[];let x=Math.sin(a0)*1.6,z=Math.cos(a0)*1.6;for(let q=0;q<400;q++){path.push([x,z]);const e=0.3,hx=(gAt(x+e,z)-gAt(x-e,z))/(2*e),hz=(gAt(x,z+e)-gAt(x,z-e))/(2*e);
      const g=Math.hypot(hx,hz)||1;const rx=x/Math.hypot(x,z),rz=z/Math.hypot(x,z);const dx=-hx/g*0.6+rx*0.4,dz=-hz/g*0.6+rz*0.4,dn=Math.hypot(dx,dz);x+=dx/dn*0.12;z+=dz/dn*0.12;if(Math.max(Math.abs(x),Math.abs(z))>18)break}
    st.pyro={t:0,path};pyro.q1=Float32Array.from({length:pyro.n},()=>rnd());pyro.q2=Float32Array.from({length:pyro.n},()=>rnd()-0.5);pyro.q3=Float32Array.from({length:pyro.n},()=>rnd());orb.shake=0.5}
  function updPlume(dt,t){const S=plume.S,n=plume.n,strato=st.kind==='strato',T0=top();
    for(let i=0;i<n;i++){let u=plume.u[i]+=dt*(strato?0.075:0.12)*(0.8+0.4*plume.seed[i]);if(u>1)u=plume.u[i]=u-1;const sd=plume.seed[i],a=sd*61.7;
      if(strato){const y=T0+16*(1-Math.pow(1-u,1.7));const spread=0.35+3.2*Math.pow(u,1.2)+(y>T0+12?(y-T0-12)*1.5:0);const ang=a+u*2.5;
        S.x[i]=Math.cos(ang)*spread*Math.sqrt(sd)+7*u*u*u;S.z[i]=Math.sin(ang)*spread*Math.sqrt(sd)*0.9;S.y[i]=y+Math.sin(t*0.8+a)*0.25*u;
        S.s[i]=1.1+6.5*Math.pow(u,0.8);const fade=sstep(0,0.04,u)*(1-sstep(0.78,1,u));S.a[i]=(st.erupt?1:0)*fade*(st.thermal?0.35:0.62);
        const hot=1-sstep(0.0,0.07,u),b=0.24+0.3*u+0.12*sd;let c=[b,b*0.95,b*0.9];if(st.night)c=[c[0]*0.35,c[1]*0.35,c[2]*0.4];c=mix(c,[1,0.45,0.1],hot*0.8);if(st.thermal)c=mix([0.25,0.05,0.4],[1,0.6,0.15],hot);
        S.r[i]=c[0];S.g[i]=c[1];S.b[i]=c[2];
      }else{const y=T0+0.3+u*4;S.x[i]=Math.cos(a)*0.4*u+u*u*2;S.z[i]=Math.sin(a)*0.4*u;S.y[i]=y;S.s[i]=0.8+2.5*u;S.a[i]=(st.erupt?1:0)*sstep(0,0.1,u)*(1-sstep(0.6,1,u))*0.35;const b=st.night?0.25:0.85;S.r[i]=b;S.g[i]=b;S.b[i]=b*1.02}}
    plume.flush(true)}
  function updBombs(dt){const S=bombs.S,v=bombs.v,T0=top();for(let i=0;i<bombs.n;i++){if(v[i*4+3]>0){v[i*4+3]-=dt;S.a[i]=0;continue}
      v[i*4+1]-=9.8*dt;S.x[i]+=v[i*4]*dt;S.y[i]+=v[i*4+1]*dt;S.z[i]+=v[i*4+2]*dt;const gy=gAt(S.x[i],S.z[i]);
      if(S.y[i]<gy&&v[i*4+1]<0){resetBomb(i);v[i*4+3]=rnd()*(st.kind==='strato'?1:0.2)}
      const hgt=S.y[i]-T0;S.s[i]=st.kind==='strato'?0.6:0.45;S.a[i]=st.erupt?1:0;const c=st.thermal?[1,0.9,0.4]:[1,0.5+0.35*Math.max(0,Math.min(1,hgt/8)),0.12];S.r[i]=c[0];S.g[i]=c[1];S.b[i]=c[2]}
    bombs.flush(false)}
  function updPyro(dt){const S=pyro.S,p=st.pyro;if(!p){if(pyro.live){for(let i=0;i<pyro.n;i++)S.a[i]=0;pyro.flush(false);pyro.live=false}return}pyro.live=true;p.t+=dt;
    const front=Math.min(p.path.length-1,Math.floor(p.t*22));for(let i=0;i<pyro.n;i++){const back=pyro.q1[i]*Math.min(front,90);const q=Math.max(0,front-Math.floor(back));const [x,z]=p.path[q];
      const age=back/90,spread=0.8+age*3;S.x[i]=x+pyro.q2[i]*spread*2;S.z[i]=z+(pyro.q3[i]-0.5)*spread*2;S.y[i]=gAt(S.x[i],S.z[i])+0.4+age*4*pyro.q3[i];S.s[i]=2.2+age*6;
      const fade=p.t>5?Math.max(0,1-(p.t-5)/3):1;S.a[i]=0.72*fade;const glow=(1-sstep(0,0.08,age))*(1-pyro.q3[i]);let c=mix([0.66,0.62,0.57],[0.9,0.42,0.14],glow*0.6);c=mix(c,[0.42,0.39,0.36],pyro.q3[i]*0.4);if(st.night)c=mix([0.12,0.11,0.1],[0.9,0.3,0.08],glow);if(st.thermal)c=mix([0.5,0.1,0.5],[1,0.8,0.2],glow+0.3);
      S.r[i]=c[0];S.g[i]=c[1];S.b[i]=c[2]}
    st.front=p.path[front];burnTrees((k,x,z)=>Math.hypot(x-p.path[front][0],z-p.path[front][1])<1.6&&front>4);
    if(p.t>8)st.pyro=null;pyro.flush(true)}
  function bolt(){const T0=top(),pts=[];let x=1+rnd()*2,y=T0+8+rnd()*5,z=(rnd()-0.5)*2;const y1=y-3-rnd()*4;while(y>y1){const nx=x+(rnd()-0.5)*0.9,ny=y-0.4-rnd()*0.4,nz=z+(rnd()-0.5)*0.6;pts.push(x,y,z,nx,ny,nz);if(rnd()<0.2)pts.push(nx,ny,nz,nx+(rnd()-0.5)*1.5,ny-0.6,nz);x=nx;y=ny;z=nz}
    boltLine.geometry.dispose();boltLine.geometry=new T.BufferGeometry();boltLine.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(pts),3));st.bolt=0.18;flashL.position.set(x,y+2,z)}
  build();
  function lavaFront(){let best=null,bd=0;for(let k=0;k<N*N;k+=2){if(L[k]>0.01&&TT[k]>0.3){const i=k%N,j=Math.floor(k/N),d=Math.hypot(X(i),X(j));if(d>bd){bd=d;best=[X(i),G[k]+L[k]+0.3,X(j),TT[k]]}}}return best}
  function stat(){const el=$('#labStat');el.hidden=false;
    if(st.kind==='strato')el.textContent=st.pyro?'Пирокластический поток: раскалённая лавина газа и пепла мчится вниз быстрее 100 км/ч и сжигает всё на пути.':`Колонна пепла поднимается примерно на ${st.erupt?'15':'0'} км, ветер сносит «зонтик» в сторону. Бомбы — куски лавы — летят на сотни метров.`;
    else{const f=st.front;const ha=Math.round(st.rockCells*2.4);el.textContent=`Лава у жерла ≈ 1150 °C${f?` · на краю потока ≈ ${Math.round(700+450*f[3])} °C`:''} · застыла новая земля: ${ha} га`}}
  const asp=stage.clientWidth/Math.max(1,stage.clientHeight);
  return {scene:s,view:{th:0.6,ph:1.02,r:asp<0.8?78:asp<1.2?58:48,target:[0,6,0]},rMin:12,rMax:110,phMax:1.62,
    hint:'Крути и приближай. «Взрывное» — стратовулкан с колонной пепла, «Лавовое» — лава течёт по склонам и застывает новым камнем. Включи «Ночь», чтобы увидеть свечение.',
    controls:[{t:'Извержение',get:()=>st.erupt,set:v=>{st.erupt=v}},{t:'Разрез',get:()=>st.cut,set:v=>{st.cut=v;build()}},{t:'Ночь',get:()=>st.night,set:v=>{st.night=v;applyLook()}},{t:'Тепловизор',get:()=>st.thermal,set:v=>{st.thermal=v;recolor()}}],
    buttons:[{t:'Взрывное',on:()=>st.kind==='strato',fn:()=>{st.kind='strato';build();stat()}},{t:'Лавовое',on:()=>st.kind==='shield',fn:()=>{st.kind='shield';build();stat()}},
      {t:'Пирокластический поток',fn:startPyro,when:()=>st.kind==='strato'},{t:'Новый рельеф',fn:()=>{build();stat()},when:()=>st.kind==='shield'}],
    labels:[{t:'Кратер',p:()=>[0,top()+0.8,0],when:()=>!st.cut},{t:'Пепловая колонна',p:()=>[1.5,top()+9,0],when:()=>st.kind==='strato'&&st.erupt},{t:'Зонтик пепла сносит ветер',p:()=>[8,top()+15.5,0],when:()=>st.kind==='strato'&&st.erupt},
      {t:'Вулканическая молния',p:()=>[flashL.position.x,flashL.position.y,flashL.position.z],warm:1,when:()=>st.bolt>0},
      {t:'Пирокластический поток',p:()=>st.pyro&&st.front?[st.front[0],gAt(st.front[0],st.front[1])+1.5,st.front[1]]:null,warm:1,when:()=>!!st.pyro},
      {t:'Лавовый фонтан',p:()=>[0,top()+3,0],warm:1,when:()=>st.kind==='shield'&&st.erupt},
      {t:'Лава течёт: сверху корка, внутри жидко',p:()=>st.kind==='shield'&&st.front?[st.front[0],st.front[1],st.front[2]]:null,warm:1,when:()=>st.kind==='shield'&&!st.cut},
      {t:'Застывшая лава — новый камень',p:()=>{if(st.kind!=='shield'||st.newRock==null||st.rockCells<40)return null;const k=st.newRock;return [X(k%N),G[k]+0.3,X(Math.floor(k/N))]},when:()=>!st.thermal},
      {t:'Магматический очаг',p:()=>st.kind==='strato'?[0,-6.2,0.05]:[0,-2.6,0.05],warm:1,when:()=>st.cut},{t:'Жерло',p:()=>[0.4,st.kind==='strato'?1.5:-1,0.05],warm:1,when:()=>st.cut},
      {t:'Слои пепла и лавы',p:[5.5,1.2,0.05],when:()=>st.cut&&st.kind==='strato'},{t:'Горячая точка мантии',p:[0,-7.5,0.05],warm:1,when:()=>st.cut&&st.kind==='shield'}],
    update(dt,t){
      vent.position.set(0,top()+0.8,0);vent.intensity=st.erupt?(st.kind==='strato'?(st.night?80:30):(st.night?28:14))*(0.75+0.25*Math.sin(t*9)+0.1*Math.sin(t*23)):0;
      const steps=st.kind==='shield'?2:0;for(let q=0;q<steps;q++)lavaStep(Math.min(dt,0.033));
      if(st.kind==='shield'){burnTrees(k=>L[k]>0.02&&TT[k]>0.3);updateLava(t)}
      st.tick+=dt;if(st.tick>0.5){st.tick=0;if(st.dirty){st.dirty=false;updateTerrain(true);recolor()}else if(st.thermal)recolor();if(st.kind==='shield')st.front=lavaFront();stat()}
      updPlume(dt,t);updBombs(dt);updPyro(dt);
      if(st.kind==='strato'&&st.erupt){st.boltT-=dt;if(st.boltT<0){st.boltT=0.8+rnd()*2.2;bolt()}}
      st.bolt=Math.max(0,st.bolt-dt);boltLine.material.opacity=st.bolt>0?1:0;flashL.intensity=st.bolt>0?(st.night?220:80):0;
      plane.visible=st.cut;
    }};
}

function fields(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');const cols=['#3f6b3a','#4c7a3f','#5d8a46','#3a5f35','#6f8f4a'];
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){x.fillStyle=cols[(i*3+j)%5];x.fillRect(i*64,j*64,64,64)}x.strokeStyle='rgba(0,0,0,.15)';for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,256);x.stroke()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
/* ---------- 3D: землетрясение — город с разными домами ---------- */
function stripes(){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');['#6e5844','#5b4636','#7d6a55','#4e3c2f','#66513f'].forEach((col,i)=>{x.fillStyle=col;x.fillRect(0,i*13,256,13)});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const BALLS=['','не ощущается','очень слабое','слабое','умеренное','довольно сильное','сильное','очень сильное','разрушительное','опустошительное','уничтожающее','катастрофа','сильная катастрофа'];
function facadeTex(kind,cracked){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');
  const P={brick:['#9c5a3c','#c9c2b2'],wood:['#8a5f3b','#d7c7a3'],panel:['#c9c6bd','#7f8c95'],mono:['#d9d6cf','#5a7380'],tower:['#9fb7c4','#2e4f63']}[kind];
  x.fillStyle=P[0];x.fillRect(0,0,128,64);
  if(kind==='brick'){x.fillStyle='rgba(0,0,0,.12)';for(let y=0;y<64;y+=6){x.fillRect(0,y,128,1);for(let i=(y/6)%2?0:8;i<128;i+=16)x.fillRect(i,y,1,6)}}
  if(kind==='wood'){x.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<64;y+=8)x.fillRect(0,y,128,2)}
  if(kind==='panel'){x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=1;for(let i=0;i<=128;i+=32)x.strokeRect(i,0,32,64)}
  if(kind==='tower'){x.fillStyle=P[1];x.fillRect(0,0,128,64);x.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<128;i+=16)x.fillRect(i,0,2,64);x.fillRect(0,0,128,3)}
  else{const n=kind==='wood'?2:4,w=kind==='wood'?26:18;for(let i=0;i<n;i++){const wx=(i+0.5)*128/n-w/2;x.fillStyle=kind==='wood'?'#f2ead6':'#e8e4da';x.fillRect(wx-2,16,w+4,32);x.fillStyle=cracked?'#1c2228':P[1];x.fillRect(wx,18,w,28);x.fillStyle='rgba(255,255,255,.25)';x.fillRect(wx+2,20,w/3,10)}}
  if(cracked){x.strokeStyle='rgba(20,15,10,.85)';x.lineWidth=1.6;for(let k=0;k<5;k++){let px=10+rnd()*108,py=rnd()*20;x.beginPath();x.moveTo(px,py);for(let s=0;s<6;s++){px+=(rnd()-0.5)*14;py+=6+rnd()*6;x.lineTo(px,py)}x.stroke()}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function buildQuake(){
  const s=new T.Scene();
  const amb=new T.AmbientLight(0xffffff,0.55),sun=new T.DirectionalLight(0xfff2e0,1.5),hemi=new T.HemisphereLight(0xcfe4ff,0x4a3a2a,0.5);sun.position.set(-10,18,12);s.add(amb,sun,hemi);
  const sky=document.createElement('canvas');sky.width=4;sky.height=128;{const x=sky.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#6f9fcc');g.addColorStop(1,'#dfe8ea');x.fillStyle=g;x.fillRect(0,0,4,128)}
  const skyT=new T.CanvasTexture(sky);skyT.colorSpace=T.SRGBColorSpace;s.background=skyT;
  const TYPES=[
   {k:'brick',sh:'Кирпич',t:'Старый кирпичный дом',n:3,w:3.2,d:2.6,fh:1,th:[6,7,8],f:2.8,roof:'gable',col:0x7a2e1f},
   {k:'wood',sh:'Дерево',t:'Деревянный дом',n:2,w:2.6,d:2.4,fh:0.95,th:[7,9,10],f:3.2,roof:'gable',col:0x5b4a3a},
   {k:'panel',sh:'Панель',t:'Панельная пятиэтажка',n:5,w:4.2,d:2.4,fh:0.9,th:[7,8,9],f:2.2,roof:'flat'},
   {k:'mono',sh:'Монолит',t:'Монолитный каркас',n:9,w:3,d:3,fh:0.85,th:[8,9,11],f:1.4,roof:'flat'},
   {k:'tower',sh:'Башня',t:'Сейсмостойкая башня',n:15,w:2.8,d:2.8,fh:0.8,th:[10,11,12],f:0.7,roof:'flat',iso:true}];
  const XS=[0,4.6,9.2,14,18.8];
  const st={M:7,dist:1,depth:0,phase:'idle',tt:0,xray:false,I:0,dur:8,shake:0,quakeT:0};
  const DIST=[0,30,100,300],DEPTH=[10,70];
  /* земля и разрез */
  const clip=[new T.Plane(new T.Vector3(0,0,-1),6)];
  const block=new T.Mesh(new T.BoxGeometry(48,10,12),[0,1,2,3,4,5].map(i=>i===2?new T.MeshStandardMaterial({color:0x6d8a55,roughness:1,transparent:true}):new T.MeshStandardMaterial({map:stripes(),roughness:1,transparent:true})));block.position.set(-2,-5,0);s.add(block);
  const city=new T.Mesh(new T.BoxGeometry(25,0.12,12),new T.MeshStandardMaterial({color:0x7d8574,roughness:1}));city.position.set(9.4,0.06,0);s.add(city);
  const road=new T.Mesh(new T.BoxGeometry(48,0.05,1.6),new T.MeshStandardMaterial({color:0x2f3236,roughness:0.9}));road.position.set(-2,0.14,2.2);s.add(road);
  for(let i=0;i<24;i++){const m=new T.Mesh(new T.BoxGeometry(0.9,0.02,0.1),new T.MeshBasicMaterial({color:0xf2f2f2}));m.position.set(-25+i*2,0.18,2.2);s.add(m)}
  const ground=new T.Group();s.add(ground);
  const treeG=new T.ConeGeometry(0.35,1.1,7);treeG.translate(0,0.55,0);
  for(let i=0;i<26;i++){const tr=new T.Mesh(treeG,new T.MeshStandardMaterial({color:0x2f5a2c}));tr.position.set(-25+i*1.8+(i%2)*0.4,0.1,4.4+(i%3)*0.4);(i>13?ground:s).add(tr)}
  /* здания */
  const B=TYPES.map((tp,bi)=>{const g=new T.Group();g.position.set(XS[bi],0.12,-2);ground.add(g);const floors=[];
    const okTex=facadeTex(tp.k,false),crTex=facadeTex(tp.k,true);
    if(tp.iso){for(let i=0;i<4;i++){const p=new T.Mesh(new T.CylinderGeometry(0.28,0.28,0.25,16),new T.MeshStandardMaterial({color:0x333333}));p.position.set((i%2?1:-1)*0.9,0.12,(i<2?1:-1)*0.9);g.add(p)}}
    const y0=tp.iso?0.25:0;
    for(let k=0;k<tp.n;k++){const fg=new T.Group();const mat=new T.MeshStandardMaterial({map:okTex,roughness:0.85});const sideM=new T.MeshStandardMaterial({map:okTex,roughness:0.85});
      const box=new T.Mesh(new T.BoxGeometry(tp.w,tp.fh,tp.d),[sideM,sideM,new T.MeshStandardMaterial({color:0x8a8a86}),new T.MeshStandardMaterial({color:0x555}),mat,mat]);box.position.y=tp.fh/2;fg.add(box);
      fg.position.y=y0+k*tp.fh;fg.userData={k,base:y0+k*tp.fh,mats:[mat,sideM],rz:0,vy:0,fall:0,dx:0};g.add(fg);floors.push(fg)}
    const topY=y0+tp.n*tp.fh;let roof=null;
    if(tp.roof==='gable'){const geo=new T.CylinderGeometry(0.01,tp.w*0.62,1.1,4,1);geo.rotateY(PI/4);roof=new T.Mesh(geo,new T.MeshStandardMaterial({color:tp.col,roughness:0.9,flatShading:true}));roof.scale.set(1,1,tp.d/tp.w);roof.position.y=0.55;floors[floors.length-1].add(roof);roof.position.y=tp.fh+0.55}
    if(tp.k==='tower'){const dm=new T.Mesh(new T.SphereGeometry(0.45,16,12),new T.MeshStandardMaterial({color:0xffd166,metalness:0.6,roughness:0.3}));dm.position.y=tp.fh*0.5;floors[tp.n-2].add(dm);g.userData.damper=dm}
    return {tp,g,floors,okTex,crTex,state:0,target:0,res:null,topY}});
  /* очаг, эпицентр, волны */
  const hypo=new T.Mesh(new T.SphereGeometry(0.35,24,16),new T.MeshBasicMaterial({color:0xffd166}));s.add(hypo);
  const epi=new T.Group();const star=new T.Mesh(new T.RingGeometry(0.4,0.65,40),new T.MeshBasicMaterial({color:0xff4d6d,side:T.DoubleSide}));star.rotation.x=-PI/2;epi.add(star);
  const pole=new T.Mesh(new T.CylinderGeometry(0.05,0.05,2.5,8),new T.MeshBasicMaterial({color:0xff4d6d}));pole.position.y=1.25;epi.add(pole);s.add(epi);
  const dline=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffd166,dashSize:0.3,gapSize:0.2}));s.add(dline);
  const wave=(col)=>{const m=new T.Mesh(new T.SphereGeometry(1,40,24,0,PI*2,0,PI),new T.MeshBasicMaterial({color:col,transparent:true,opacity:0.25,wireframe:true}));m.visible=false;s.add(m);return m};
  const wP=wave(0xffe066),wS=wave(0xff4d6d);
  const dust=spriteCloud(500,puffTex(false),false);s.add(dust.o);const dS=dust.S;for(let i=0;i<dust.n;i++)dS.a[i]=0;const dLife=new Float32Array(dust.n),dV=new Float32Array(dust.n*3);let dIdx=0;
  function puff(x,y,z,n,size){for(let q=0;q<n;q++){const i=dIdx=(dIdx+1)%dust.n;dS.x[i]=x+(rnd()-0.5)*2;dS.y[i]=y+rnd()*0.8;dS.z[i]=z+(rnd()-0.5)*2;dV[i*3]=(rnd()-0.5)*1.5;dV[i*3+1]=0.4+rnd()*1.2;dV[i*3+2]=(rnd()-0.5)*1.5;dLife[i]=1;dS.s[i]=size*(0.6+rnd()*0.8);const b=0.55+rnd()*0.2;dS.r[i]=b;dS.g[i]=b*0.95;dS.b[i]=b*0.88}}
  const UNIT=0.1; /* 1 км = 0.1 единицы сцены по глубине; по горизонтали масштаб сжат */
  const epiX=()=>[9,-6,-15,-23][st.dist],hypoY=()=>st.depth?-7.5:-2.2;
  function place(){hypo.position.set(epiX(),hypoY(),0);epi.position.set(epiX(),0.15,0);
    const pts=[new T.Vector3(epiX(),0.2,0),new T.Vector3(epiX(),hypoY(),0)];dline.geometry.dispose();dline.geometry=new T.BufferGeometry().setFromPoints(pts);dline.computeLineDistances()}
  place();
  function intensity(){const R=Math.sqrt(DIST[st.dist]**2+DEPTH[st.depth]**2);return Math.max(1,Math.min(12,1.5*st.M-3.5*Math.log10(R)+3))}
  function setX(){block.material.forEach(m=>{m.opacity=st.xray?0.28:1;m.depthWrite=!st.xray})}
  function resultName(r){return ['цел','трещины','сильно повреждён','обрушился'][r]}
  function stat(){const el=$('#labStat');el.hidden=false;const I=Math.round(intensity());
    el.textContent=st.phase==='idle'?`Магнитуда ${st.M} · до эпицентра ${DIST[st.dist]} км · глубина очага ${DEPTH[st.depth]} км → в городе будет около ${I} баллов (${BALLS[I]}).`:
      st.phase==='waves'?'Волны идут от очага. P-волна быстрее, S-волна трясёт сильнее.':st.phase==='shake'?`Трясёт: ${I} баллов — ${BALLS[I]}.`:`Землетрясение закончилось. В городе было ${I} баллов. Магнитуда одна на всё землетрясение, а баллы зависят от места.`}
  function reset(){st.phase='idle';B.forEach(b=>{b.state=0;b.target=0;b.res=null;b.g.position.x=XS[TYPES.indexOf(b.tp)];b.floors.forEach(f=>{f.position.set(0,f.userData.base,0);f.rotation.set(0,0,0);f.userData.fall=0;f.userData.mats.forEach(m=>{m.map=b.okTex;m.needsUpdate=true})})});wP.visible=wS.visible=false;stat()}
  function start(){if(st.phase==='waves'||st.phase==='shake')return;reset();st.phase='waves';st.tt=0;st.I=intensity();st.dur=4+(st.M-4)*1.6;
    B.forEach(b=>{const [c,h,f]=b.tp.th;const I=st.I+(rnd()-0.5)*0.8;b.target=I>=f?3:I>=h?2:I>=c?1:0});wP.visible=wS.visible=true;stat()}
  const cityX=9,cityD=()=>Math.hypot(epiX()-cityX,hypoY());
  const ctrlM=[{t:'Магнитуда −',fn:()=>{st.M=Math.max(4,st.M-1);stat()}},{t:'Магнитуда +',fn:()=>{st.M=Math.min(9,st.M+1);stat()}}];
  const asp=stage.clientWidth/Math.max(1,stage.clientHeight),narrow=stage.clientWidth<600;
  return {scene:s,view:{th:asp<0.8?0.5:0.15,ph:1.15,r:asp<0.8?56:asp<1.2?48:40,target:[asp<0.8?8:5,2,0]},rMin:8,rMax:80,phMax:1.9,
    hint:'Выбери магнитуду, расстояние до эпицентра и глубину очага, потом нажми «Землетрясение!». Дома разной прочности поведут себя по-разному. «Рентген» показывает очаг под землёй.',
    controls:[{t:'Рентген',get:()=>st.xray,set:v=>{st.xray=v;setX()}}],
    buttons:[{t:'Землетрясение!',fn:start,pri:1},...ctrlM,
      {t:'Под городом',on:()=>st.dist===0,fn:()=>{st.dist=0;place();stat()}},{t:'30 км',on:()=>st.dist===1,fn:()=>{st.dist=1;place();stat()}},{t:'100 км',on:()=>st.dist===2,fn:()=>{st.dist=2;place();stat()}},{t:'300 км',on:()=>st.dist===3,fn:()=>{st.dist=3;place();stat()}},
      {t:'Очаг 10 км',on:()=>st.depth===0,fn:()=>{st.depth=0;place();stat()}},{t:'Очаг 70 км',on:()=>st.depth===1,fn:()=>{st.depth=1;place();stat()}},{t:'Отстроить город',fn:reset}],
    labels:[...B.map(b=>({t:narrow?b.tp.sh:b.tp.t,p:()=>[b.g.position.x,b.topY+(b.tp.roof==='gable'?1.4:0.4),-2],when:()=>!b.res})),
      ...B.map(b=>({t:'',p:()=>[b.g.position.x,b.state===3?1.2:b.topY+0.5,-2],when:()=>!!b.res,warm:1,dyn:()=>(narrow?b.tp.sh:b.tp.t)+': '+b.res})),
      {t:'Эпицентр',p:()=>[epiX(),2.9,0],warm:1},{t:'Гипоцентр (очаг)',p:()=>[epiX(),hypoY(),0.4],warm:1,when:()=>st.xray},
      {t:'Сейсмоизоляторы',p:()=>[XS[4],0.3,-0.6],when:()=>!narrow&&st.phase!=='shake'},{t:'Демпфер гасит качание',p:()=>[XS[4],TYPES[4].fh*13.8,-2],when:()=>!narrow&&(st.phase==='shake'||st.phase==='done')}],
    update(dt,t){st.tt+=dt;stat.t=(stat.t||0)+dt;
      hypo.scale.setScalar(st.phase==='waves'||st.phase==='shake'?1.2+0.3*Math.sin(t*20):1);star.material.color.setHex(st.phase==='idle'?0xff4d6d:0xffffff);
      let gx=0,gz=0;
      if(st.phase==='waves'){const rP=st.tt*7,rS=st.tt*4.2;wP.scale.setScalar(rP);wS.scale.setScalar(rS);wP.position.copy(hypo.position);wS.position.copy(hypo.position);
        if(rP>cityD()){gx=Math.sin(t*40)*0.015*Math.min(1,st.I/6)}
        if(rS>cityD()){st.phase='shake';st.tt=0;wP.visible=wS.visible=false}}
      else if(st.phase==='shake'){const env=Math.sin(Math.min(1,st.tt/st.dur)*PI)**0.7,A=Math.min(0.6,0.02*Math.pow(1.55,st.I-4))*env;
        gx=A*(Math.sin(t*2*PI*1.8)+0.4*Math.sin(t*2*PI*3.1+1));gz=A*0.5*Math.sin(t*2*PI*2.3+0.5);orb.shake=Math.max(orb.shake,A*0.6);
        const prog=st.tt/st.dur;
        B.forEach((b,bi)=>{const want=Math.min(b.target,Math.floor(prog*4.2*(b.target||1)/Math.max(1,b.target)*b.target/1.4));if(prog>0.25&&b.state<b.target&&rnd()<dt*1.5){b.state++;
            if(b.state===1)b.floors.forEach(f=>f.userData.mats.forEach(m=>{m.map=b.crTex;m.needsUpdate=true}));
            if(b.state===2){puff(b.g.position.x,b.topY*0.6,-2,30,1.4);b.floors.slice(-2).forEach(f=>{f.userData.rz=(rnd()-0.5)*0.25;f.userData.dx=(rnd()-0.5)*0.4})}
            if(b.state===3){puff(b.g.position.x,0.5,-2,80,2.4);b.floors.forEach((f,k)=>{f.userData.fall=1;f.userData.rz=(rnd()-0.5)*0.35;f.userData.dx=(rnd()-0.5)*0.8})}}});
        if(st.tt>st.dur){st.phase='done';B.forEach(b=>{b.res=resultName(b.state)})}}
      ground.position.set(gx,0,gz);
      B.forEach(b=>{const tp=b.tp,n=tp.n;b.floors.forEach(f=>{const u=f.userData,k=u.k;
        if(u.fall){const tgt=(tp.iso?0.25:0)+k*tp.fh*0.22;f.position.y+=(tgt-f.position.y)*Math.min(1,dt*(3+k*0.3));f.rotation.z+=(u.rz-f.rotation.z)*dt*3;f.position.x+=(u.dx-f.position.x)*dt*2;return}
        const iso=tp.iso?0.25:1,sway=(st.phase==='shake'?1:0)*Math.min(0.5,0.025*Math.pow(1.5,st.I-4))*(k+1)/n*(tp.iso?0.6:1.2)*Math.sin(t*2*PI*tp.f-1.2);
        f.position.x=-gx*(1-iso)+sway*(n>6?2.2:1)+u.dx*0.5;f.rotation.z=(u.rz||0)*0.6+(st.phase==='shake'?-sway*0.04:0)});
        if(b.g.userData.damper)b.g.userData.damper.position.x=-(st.phase==='shake'?Math.min(0.5,0.025*Math.pow(1.5,st.I-4))*Math.sin(t*2*PI*tp.f-1.2)*1.4:0)});
      for(let i=0;i<dust.n;i++){if(dLife[i]<=0){dS.a[i]=0;continue}dLife[i]-=dt*0.25;dS.x[i]+=dV[i*3]*dt;dS.y[i]+=dV[i*3+1]*dt;dS.z[i]+=dV[i*3+2]*dt;dV[i*3+1]*=0.98;dS.s[i]+=dt*1.2;dS.a[i]=Math.max(0,dLife[i])*0.6}
      dust.flush(true);if(stat.t>0.4){stat.t=0;stat()}}};
}

/* ---------- общие 2D-помощники ---------- */
function stage2d(host,extraHtml){host.innerHTML=`<canvas class="c2d" style="position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none"></canvas>${extraHtml||''}`;
  const cv=host.querySelector('.c2d'),x=cv.getContext('2d');const o={cv,x,W:0,H:0,dpr:1};
  o.fit=()=>{const r=host.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);const w=Math.max(200,Math.round(r.width)),h=Math.max(200,Math.round(r.height));if(w!==o.W||h!==o.H||d!==o.dpr){o.W=w;o.H=h;o.dpr=d;cv.width=w*d;cv.height=h*d;o.changed=true}x.setTransform(o.dpr,0,0,o.dpr,0,0);return o};o.fit();return o}
const css2=`.joy{position:absolute;right:12px;top:12px;z-index:5;width:118px;padding:8px;border-radius:16px;background:rgba(6,20,26,.86);border:1px solid var(--line);font:600 12px Onest,sans-serif;color:var(--ink);text-align:center}
.joy .pad{position:relative;width:96px;height:96px;margin:4px auto;border-radius:50%;border:2px solid var(--line);background:radial-gradient(circle,#123341,#061217);touch-action:none;cursor:pointer}
.joy .knob{position:absolute;width:34px;height:34px;border-radius:50%;background:var(--acc);left:31px;top:31px;box-shadow:0 0 0 3px rgba(56,226,198,.25);pointer-events:none}
.joy .pad i{position:absolute;font-style:normal;font-size:10px;color:var(--mute)}
.joy{max-width:44vw}
.joy input[type=range]{width:100%;accent-color:var(--acc);margin:6px 0 0}
.tools2d{position:absolute;left:12px;bottom:60px;z-index:5;display:flex;gap:6px;flex-wrap:wrap;max-width:70%}
.tools2d .btn{min-height:40px;font-size:13px;padding:0 10px;background:rgba(6,20,26,.86)}
.tools2d .btn[aria-pressed=true]{background:var(--acc);color:var(--accInk)}
@media(max-width:600px){.joy canvas.cut{width:72px!important;height:72px!important}.joy{width:104px}.joy .pad{width:80px;height:80px}.joy .knob{left:23px;top:23px;width:30px;height:30px}.tools2d{bottom:76px}}`;
{const s2=document.createElement('style');s2.textContent=css2;document.head.appendChild(s2)}
function joystick(host,o){/* o: {dir (рад, куда дует), speed, max, onChange, label} */
  const el=document.createElement('div');el.className='joy';el.innerHTML=`<div>${o.title||'Ветер'}</div><div class="pad" aria-label="Направление ветра"><i style="left:44%;top:2px">С</i><i style="right:4px;top:42%">В</i><i style="left:44%;bottom:2px">Ю</i><i style="left:4px;top:42%">З</i><div class="knob"></div></div>
   <input type="range" min="0" max="${o.max||20}" step="1" value="${o.speed}" aria-label="Сила ветра"><div class="jv"></div>`;host.appendChild(el);
  const pad=el.querySelector('.pad'),knob=el.querySelector('.knob'),rng=el.querySelector('input'),lab=el.querySelector('.jv');
  const NAMES=['В','СВ','С','СЗ','З','ЮЗ','Ю','ЮВ'];
  function show(){const r=pad.clientWidth/2-17;const k=o.speed?1:0.25;knob.style.left=(pad.clientWidth/2-17+Math.cos(o.dir)*r*k)+'px';knob.style.top=(pad.clientHeight/2-17-Math.sin(o.dir)*r*k)+'px';
    const from=(o.dir+PI);const i=Math.round(((from%(2*PI))+2*PI)%(2*PI)/(PI/4))%8;lab.textContent=o.speed?`${o.speed} м/с, дует с ${NAMES[i]==='С'?'севера':NAMES[i]==='Ю'?'юга':NAMES[i]==='В'?'востока':NAMES[i]==='З'?'запада':NAMES[i]}`:'штиль'}
  let drag=false;const mv=e=>{const r=pad.getBoundingClientRect();const dx=e.clientX-r.left-r.width/2,dy=-(e.clientY-r.top-r.height/2);if(Math.hypot(dx,dy)<4)return;o.dir=Math.atan2(dy,dx);if(!o.speed){o.speed=5;rng.value=5}show();o.onChange&&o.onChange()};
  pad.addEventListener('pointerdown',e=>{drag=true;pad.setPointerCapture(e.pointerId);mv(e)});pad.addEventListener('pointermove',e=>{if(drag)mv(e)});pad.addEventListener('pointerup',()=>drag=false);pad.addEventListener('pointercancel',()=>drag=false);
  rng.addEventListener('input',()=>{o.speed=+rng.value;show();o.onChange&&o.onChange()});setTimeout(show,0);return {el,show}}

/* ---------- 2D: пожар ---------- */
function buildFire(host){
  const S=stage2d(host);
  const st={mode:'ground',hum:1,tool:'fire',wind:{dir:0,speed:6,max:20},acc:0,ticks:0,burnt:0,cells:0};
  const GW=150;let GH=90,cell=1;
  let terr,fuel,tree,crown,peat,wet,seed,life,clife,plife;
  /* terr: 0 луг, 1 лесная подстилка, 2 вода, 3 дорога/просека, 4 торф; fuel: 0 нет,1 есть,2 горит,3 сгорело; crown: 0 нет,1 живая,2 горит,3 сгорела,4 опалена; peat: 0,1 торф,2 тлеет,3 выгорел */
  const smoke=[];const flames=[];
  let base=null;const nz=noiseGen(7);
  function gen(){GH=Math.max(50,Math.round(GW*S.H/S.W));cell=S.W/GW;const n=GW*GH;terr=new Uint8Array(n);fuel=new Uint8Array(n);crown=new Uint8Array(n);peat=new Uint8Array(n);wet=new Float32Array(n);seed=new Float32Array(n);life=new Uint8Array(n);clife=new Uint8Array(n);plife=new Uint16Array(n);
    for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*GW+i,nv=nz(i*0.05,j*0.05,3),rv=Math.sin(i*0.06+nz(i*0.02,j*0.02,2)*3);seed[k]=rnd();
      const river=Math.abs(j-GH*0.75-8*Math.sin(i*0.05))<2.2;const roadv=Math.abs(i-GW*0.72-4*Math.sin(j*0.04))<1.2;
      if(river){terr[k]=2;continue}if(roadv&&st.mode!=='steppe'){terr[k]=3;continue}
      if(st.mode==='steppe'){terr[k]=0;fuel[k]=1;if(rnd()<0.008&&nv>0.2)crown[k]=1;continue}
      if(st.mode==='peat'){const bog=nv>-0.15;terr[k]=bog?4:0;fuel[k]=1;if(bog)peat[k]=1;if(!bog&&rnd()<0.35)crown[k]=1;else if(bog&&rnd()<0.06)crown[k]=1;continue}
      const forest=nv>-0.3;terr[k]=forest?1:0;fuel[k]=1;if(forest&&rnd()<0.55)crown[k]=1}
    paintBase();smoke.length=0;st.burnt=0;st.ticks=0;st.cDirty=true}
  function paintBase(){base=document.createElement('canvas');base.width=S.W*S.dpr;base.height=S.H*S.dpr;const b=base.getContext('2d');b.scale(S.dpr,S.dpr);
    for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*GW+i,v=seed[k],t=terr[k];let c;
      if(t===2)c=`rgb(${40+v*15},${95+v*20},${140+v*25})`;else if(t===3)c=`rgb(${120+v*15},${108+v*12},${90+v*10})`;
      else if(t===4)c=`rgb(${92+v*25},${70+v*18},${45+v*12})`;else if(t===1)c=`rgb(${62+v*20},${78+v*22},${40+v*12})`;
      else c=st.mode==='steppe'?`rgb(${168+v*30},${150+v*28},${85+v*20})`:`rgb(${92+v*30},${128+v*30},${58+v*15})`;b.fillStyle=c;b.fillRect(i*cell,j*cell,cell+0.6,cell+0.6)}}
  /* спрайты крон */
  const SPR={};function crownSprite(kind){if(SPR[kind])return SPR[kind];const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');const g=x.createRadialGradient(18,18,2,24,24,22);
    const P={alive:['#6ea84c','#2f5d25','rgba(20,40,15,0)'],steppe:['#9bb14f','#5c6e2a','rgba(40,50,15,0)'],scorch:['#7d7a3a','#4a4a22','rgba(40,40,15,0)'],burnt:['#3a3633','#1a1817','rgba(15,15,15,0)']}[kind];
    g.addColorStop(0,P[0]);g.addColorStop(0.7,P[1]);g.addColorStop(1,P[2]);x.fillStyle=g;x.beginPath();x.arc(24,24,22,0,7);x.fill();if(kind==='burnt'){x.strokeStyle='#111';x.lineWidth=2;for(let a=0;a<6;a++){x.beginPath();x.moveTo(24,24);x.lineTo(24+Math.cos(a)*18,24+Math.sin(a)*18);x.stroke()}}return SPR[kind]=c}
  const flameSpr=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,250,200,1)');g.addColorStop(0.25,'rgba(255,190,60,.9)');g.addColorStop(0.6,'rgba(230,80,20,.45)');g.addColorStop(1,'rgba(150,20,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c})();
  const smokeSpr=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');for(let i=0;i<10;i++){const a=rnd()*6.28,d=rnd()*12,cx=32+Math.cos(a)*d,cy=32+Math.sin(a)*d,r=10+rnd()*12;const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(120,115,110,.35)');g.addColorStop(1,'rgba(120,115,110,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}return c})();
  const W=st.wind;
  function windFactor(dx,dy){if(!W.speed)return 1;const l=Math.hypot(dx,dy);const dot=(dx*Math.cos(W.dir)-dy*Math.sin(W.dir))/l;const s=W.speed/10;return Math.exp(1.4*s*dot)}
  const HUM=[1.25,1,0.45];
  function ignite(i,j,r){for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const a=i+di,b=j+dj;if(a<0||b<0||a>=GW||b>=GH)continue;const k=b*GW+a;if(wet[k]>0.3)continue;
      if(st.mode==='peat'&&peat[k]===1){peat[k]=2;plife[k]=260+Math.floor(rnd()*200)}else if(fuel[k]===1){fuel[k]=2;life[k]=4}}}
  function step(){st.ticks++;const n=GW*GH,nf=fuel.slice(),nc=crown.slice(),np=peat.slice();const hm=HUM[st.hum];let burning=0;
    const crownMode=st.mode==='crown'||(st.mode==='ground'&&W.speed>=12&&st.hum===0);
    for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*GW+i;
      if(fuel[k]===2){burning++;const fast=st.mode==='steppe';
        for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=GW||b>=GH)continue;const q=b*GW+a;if(nf[q]!==1||wet[q]>0.3)continue;
          let p=(fast?0.55:0.22)*hm*windFactor(di,dj)*(terr[q]===1?1.1:1)*(di&&dj?0.7:1);if(st.mode==='peat'&&terr[q]===4)p*=0.4;if(rnd()<p){nf[q]=2;life[q]=fast?2:4+Math.floor(rnd()*3)}}
        if(crown[k]===1){if(crownMode&&rnd()<0.12*hm){nc[k]=2;clife[k]=6+Math.floor(rnd()*4)}else if(rnd()<0.25)nc[k]=4}
        if(--life[k]<=0){nf[k]=3;st.burnt++}}
      if(crown[k]===2){burning++;const reach=W.speed>=10?2:1;
        for(let dj=-reach;dj<=reach;dj++)for(let di=-reach;di<=reach;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=GW||b>=GH)continue;const q=b*GW+a;
          if(nc[q]===1&&wet[q]<0.3&&rnd()<0.2*hm*windFactor(di,dj)/(Math.abs(di)+Math.abs(dj))){nc[q]=2;clife[q]=6+Math.floor(rnd()*4)}if(nf[q]===1&&rnd()<0.05)nf[q]=2,life[q]=4}
        if(W.speed>=8&&rnd()<0.012*W.speed/10){const d=6+rnd()*14,ang=W.dir+(rnd()-0.5)*0.5;const a=Math.round(i+Math.cos(ang)*d),b=Math.round(j-Math.sin(ang)*d);if(a>=0&&b>=0&&a<GW&&b<GH){const q=b*GW+a;if(nf[q]===1&&wet[q]<0.3){nf[q]=2;life[q]=4}}}
        if(--clife[k]<=0){nc[k]=3;if(nf[k]===1)nf[k]=2,life[k]=3}}
      if(peat[k]===2){burning++;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=GW||b>=GH)continue;const q=b*GW+a;if(np[q]===1&&rnd()<0.018*(1+windFactor(di,dj)*0.15)){np[q]=2;plife[q]=260+Math.floor(rnd()*200)}}
        if(rnd()<0.0015&&nf[k]===1){nf[k]=2;life[k]=4}if(rnd()<0.004)nf[k]=3;if(--plife[k]<=0){np[k]=3;st.burnt++;nf[k]=3;if(crown[k]===1)nc[k]=3}}}
    for(let k=0;k<n;k++)if(wet[k]>0)wet[k]=Math.max(0,wet[k]-0.0015);
    fuel=nf;crown=nc;peat=np;st.cDirty=true;return burning}
  function emit(){const n=GW*GH;let c=0;for(let t=0;t<60;t++){const k=Math.floor(rnd()*n);const hot=fuel[k]===2||crown[k]===2||peat[k]===2;if(!hot)continue;c++;if(smoke.length<520)smoke.push({x:(k%GW+0.5)*cell,y:(Math.floor(k/GW)+0.5)*cell,s:cell*(crown[k]===2?4:2.5),a:peat[k]===2?0.5:0.7,l:1,pe:peat[k]===2})}}
  /* инструменты */
  let down=false;
  function act(e){const r=S.cv.getBoundingClientRect();const i=Math.floor((e.clientX-r.left)/r.width*GW),j=Math.floor((e.clientY-r.top)/r.height*GH);if(i<0||j<0||i>=GW||j>=GH)return;
    if(st.tool==='fire'){ignite(i,j,1);return}
    const rad=st.tool==='cut'?1:3;for(let dj=-rad;dj<=rad;dj++)for(let di=-rad;di<=rad;di++){const a=i+di,b=j+dj;if(a<0||b<0||a>=GW||b>=GH||Math.hypot(di,dj)>rad+0.3)continue;const k=b*GW+a;
      if(st.tool==='cut'){if(terr[k]!==2){terr[k]=3;fuel[k]=0;crown[k]=0;st.cDirty=true;if(peat[k]===1)peat[k]=0}}else{wet[k]=1;if(fuel[k]===2)fuel[k]=3;if(crown[k]===2)crown[k]=4}}
    if(st.tool==='cut')paintBase()}
  S.cv.addEventListener('pointerdown',e=>{down=true;S.cv.setPointerCapture(e.pointerId);act(e)});S.cv.addEventListener('pointermove',e=>{if(down&&st.tool!=='fire')act(e)});S.cv.addEventListener('pointerup',()=>down=false);
  const joy=joystick(host,Object.assign(W,{title:'Ветер'}));
  const img=document.createElement('canvas');let imgX,cl=null;
  function draw(t){const x=S.x;x.drawImage(base,0,0,S.W,S.H);
    if(!imgX||img.width!==GW){img.width=GW;img.height=GH;imgX=img.getContext('2d')}const id=imgX.createImageData(GW,GH),D=id.data;
    for(let k=0;k<GW*GH;k++){const f=fuel[k],v=seed[k];let r=0,g=0,b=0,a=0;
      if(wet[k]>0.3){r=60;g=110;b=170;a=Math.min(110,wet[k]*120)}
      if(f===3){r=30+v*20;g=28+v*16;b=26+v*12;a=235}if(peat[k]===3){r=18;g=14;b=12;a=250}
      if(peat[k]===2){const fl=0.6+0.4*Math.sin(t*3+v*30);r=150*fl;g=45*fl;b=10;a=150}
      if(f===2){const fl=0.75+0.25*Math.sin(t*12+v*40);r=255;g=110+120*fl*v;b=20;a=255}
      D[k*4]=r;D[k*4+1]=g;D[k*4+2]=b;D[k*4+3]=a}
    imgX.putImageData(id,0,0);x.imageSmoothingEnabled=true;x.drawImage(img,0,0,S.W,S.H);
    if(st.cDirty||!cl||cl.width!==S.W*S.dpr){st.cDirty=false;if(!cl)cl=document.createElement('canvas');cl.width=S.W*S.dpr;cl.height=S.H*S.dpr;const y=cl.getContext('2d');y.scale(S.dpr,S.dpr);
      const cs=cell*2.6;for(let k=0;k<GW*GH;k++){const c=crown[k];if(!c)continue;const px=(k%GW+0.5)*cell,py=(Math.floor(k/GW)+0.5)*cell,sz=cs*(0.7+seed[k]*0.6);
        const sp=c===1?crownSprite(st.mode==='steppe'?'steppe':'alive'):c===4?crownSprite('scorch'):crownSprite('burnt');y.drawImage(sp,px-sz/2,py-sz/2,sz,sz)}}
    x.drawImage(cl,0,0,S.W,S.H);
    x.globalCompositeOperation='lighter';for(let k=0;k<GW*GH;k++){const hot=crown[k]===2?2:fuel[k]===2?1:0;if(!hot)continue;const px=(k%GW+0.5)*cell,py=(Math.floor(k/GW)+0.5)*cell,fl=0.7+0.3*Math.sin(t*15+seed[k]*50);const sz=cell*(hot===2?5:3)*fl;
      x.globalAlpha=hot===2?0.85:0.6;x.drawImage(flameSpr,px-sz/2+Math.cos(W.dir)*W.speed*0.08*cell,py-sz/2-Math.sin(W.dir)*W.speed*0.08*cell,sz,sz)}x.globalAlpha=1;x.globalCompositeOperation='source-over';
    for(const p of smoke){x.globalAlpha=p.a*p.l;x.drawImage(smokeSpr,p.x-p.s/2,p.y-p.s/2,p.s,p.s)}x.globalAlpha=1}
  S.cv.width=S.cv.width;gen();ignite(Math.floor(GW*0.18),Math.floor(GH*0.42),1);
  const TYPES={ground:'Низовой пожар: горят трава, хвоя и валежник под деревьями. Скорость обычно 1–3 м/мин, при сильном ветре больше. Многие деревья выживают с опалённой корой.',
    crown:'Верховой пожар: огонь бежит по кронам деревьев. Самый опасный: до 100 м/мин, ветер разносит горящие угольки далеко вперёд.',
    peat:'Торфяной пожар: торф тлеет под землёй, почти без пламени. Двигается всего на несколько метров в сутки, но может гореть месяцами и вырываться наружу.',
    steppe:'Степной пожар: сухая трава сгорает очень быстро, при ветре фронт мчится со скоростью бегущего человека и быстрее.'};
  function stat(b){const el=$('#labStat');el.hidden=false;const ha=(st.burnt*0.01).toFixed(1);el.textContent=`${TYPES[st.mode]} Сгорело: ${ha} га.${!b&&st.ticks>5?' Огонь погас.':''}`}
  const setMode=m=>()=>{st.mode=m;gen();ignite(Math.floor(GW*0.18),Math.floor(GH*0.42),m==='peat'?2:1);stat(1)};
  return {hint:'Нажми на лес, чтобы поджечь. Джойстик — откуда дует ветер, ползунок — его сила. Кнопками рядом можно рубить просеки и тушить с самолёта.',
    buttons:[{t:'🔥 Палец поджигает',on:()=>st.tool==='fire',fn:()=>{st.tool='fire'}},{t:'🪓 Палец рубит просеку',on:()=>st.tool==='cut',fn:()=>{st.tool='cut'}},{t:'✈️ Палец сбрасывает воду',on:()=>st.tool==='water',fn:()=>{st.tool='water'}},
      {t:'Низовой',on:()=>st.mode==='ground',fn:setMode('ground')},{t:'Верховой',on:()=>st.mode==='crown',fn:setMode('crown')},{t:'Торфяной',on:()=>st.mode==='peat',fn:setMode('peat')},{t:'Степной',on:()=>st.mode==='steppe',fn:setMode('steppe')},
      {t:'Засуха',on:()=>st.hum===0,fn:()=>{st.hum=0}},{t:'Обычно',on:()=>st.hum===1,fn:()=>{st.hum=1}},{t:'После дождя',on:()=>st.hum===2,fn:()=>{st.hum=2}},{t:'Заново',pri:1,fn:()=>setMode(st.mode)()}],
    update(dt,t){S.fit();if(S.changed){S.changed=false;gen();ignite(Math.floor(GW*0.18),Math.floor(GH*0.42),1)}
      st.acc+=dt;const per=st.mode==='peat'?0.05:0.1;let b=1;while(st.acc>per){st.acc-=per;b=step()}if(rnd()<0.6)emit();
      for(let i=smoke.length-1;i>=0;i--){const p=smoke[i];p.x+=Math.cos(W.dir)*W.speed*0.9*dt*cell+(rnd()-0.5)*cell*0.3;p.y-=Math.sin(W.dir)*W.speed*0.9*dt*cell+(p.pe?0:0);p.s+=dt*cell*3;p.l-=dt*0.18;if(p.l<=0||p.x<-50||p.x>S.W+50||p.y<-50||p.y>S.H+50)smoke.splice(i,1)}
      draw(t);stat.t=(stat.t||0)+dt;if(stat.t>0.5){stat.t=0;stat(b)}}};
}

/* ---------- 2D: наводнение ---------- */
function buildFlood(host){
  const S=stage2d(host,`<div class="joy" style="width:190px"><div>Дождь, мм/ч</div><input type="range" min="0" max="60" step="1" value="0" aria-label="Сила дождя" class="rr"><div class="jv rv">0 мм/ч</div><canvas class="hg" width="360" height="150" style="width:100%;height:auto;margin-top:6px;border-radius:8px;background:#061217"></canvas><div style="font-weight:500;color:var(--mute)">уровень реки за 3 суток</div></div>`);
  const st={rain:0,land:1,levee:false,scen:null,t:0,R:0.4,snow:0,hist:[],h:1,broke:false,rainP:[]};
  const COEF=[0.22,0.5,0.85],LAND=['Лес','Поле','Город'];
  const prof=x=>{const s=(a,b,v)=>sstep(a,b,v);return 11-8*s(0.02,0.16,x)+0.4*Math.sin(x*40)*s(0.2,0.4,x)*(1-s(0.4,0.43,x))-3.1*s(0.41,0.47,x)+3.2*s(0.53,0.59,x)+0.3*s(0.6,0.75,x)+7*s(0.8,0.99,x)};
  const HOUSES=[{x:0.05,c:'#e8d9b5',r:'#8a3324'},{x:0.26,c:'#f2ead6',r:'#6b3b2a'},{x:0.34,c:'#d8c3a0',r:'#7a2e1f'},{x:0.64,c:'#eadfc8',r:'#4f4a6a'},{x:0.71,c:'#f0e6d0',r:'#8a3324'},{x:0.9,c:'#e8d9b5',r:'#6b3b2a'}];
  const rr=host.querySelector('.rr'),rv=host.querySelector('.rv'),hg=host.querySelector('.hg'),hx=hg.getContext('2d');
  rr.addEventListener('input',()=>{st.rain=+rr.value;st.scen=null;rv.textContent=st.rain+' мм/ч'});
  const MAXY=13,LEV=5.2,BANK=3.0;
  function level(){const Q=st.R;return 0.6+2.4*Math.pow(Q/6,0.5)}
  const scen={rain:{t:'Ливень',f:h=>h<4?50:0},long:{t:'Затяжные дожди',f:h=>h<30?13:0},spring:{t:'Весеннее половодье',f:()=>0,melt:true}};
  function start(k){st.scen=k;st.t=0;st.R=0.4;st.hist=[];st.broke=false;st.snow=k==='spring'?1:0;rr.value=0;st.rain=0}
  const drops=Array.from({length:260},()=>({x:rnd(),y:rnd(),s:0.6+rnd()*0.8}));
  function step(hrs){st.t+=hrs;let P=st.rain;if(st.scen){P=scen[st.scen].f(st.t);rr.value=P;rv.textContent=P+' мм/ч'}
    let melt=0;if(st.snow>0){const temp=Math.min(1,st.t/24);melt=Math.min(st.snow,0.012*temp*hrs*(st.land===2?1.3:1));st.snow-=melt;melt*=1500/hrs}
    const coef=COEF[st.land];const tau=st.land===0?10:st.land===1?6:3;st.R+=((P*coef+melt*coef+0.4)-st.R)*(1-Math.exp(-hrs/tau));
    let h=level();if(st.levee&&h>BANK&&!st.broke){h=BANK+(h-BANK)*1.2;if(h>LEV){st.broke=true}}st.h=h;st.hist.push(h);if(st.hist.length>72*4)st.hist.shift();st.P=P}
  function draw(t){const x=S.x,W=S.W,H=S.H;const top=H*0.12,bot=H*0.98;const Y=m=>bot-(m/MAXY)*(bot-top)*0.95;const P=st.P||0;
    const dark=Math.min(1,P/40);const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgb(${110-70*dark},${150-90*dark},${200-120*dark})`);g.addColorStop(1,`rgb(${210-110*dark},${220-110*dark},${215-100*dark})`);x.fillStyle=g;x.fillRect(0,0,W,H);
    if(P>0){x.fillStyle=`rgba(70,78,90,${0.35+0.5*dark})`;for(let i=0;i<9;i++){x.beginPath();x.ellipse(W*(i/8)+Math.sin(t*0.1+i)*20,H*0.05,W*0.12,H*0.07,0,0,7);x.fill()}}
    /* земля */
    x.beginPath();x.moveTo(0,H);for(let i=0;i<=200;i++){const u=i/200;x.lineTo(u*W,Y(prof(u)))}x.lineTo(W,H);x.closePath();const sg=x.createLinearGradient(0,top,0,H);sg.addColorStop(0,'#6b5640');sg.addColorStop(1,'#3a2c20');x.fillStyle=sg;x.fill();
    x.lineWidth=5;x.strokeStyle=st.land===2?'#6f747a':'#5f8f3e';x.beginPath();for(let i=0;i<=200;i++){const u=i/200;const yy=Y(prof(u));i?x.lineTo(u*W,yy):x.moveTo(u*W,yy)}x.stroke();
    if(st.snow>0.02){x.lineWidth=6*st.snow+1;x.strokeStyle='rgba(245,248,252,.95)';x.beginPath();for(let i=0;i<=200;i++){const u=i/200;const yy=Y(prof(u))-2;i?x.lineTo(u*W,yy):x.moveTo(u*W,yy)}x.stroke()}
    /* лес / поле / город на склонах */
    for(let i=0;i<26;i++){const u=i<13?0.005+i*0.011:0.8+(i-13)*0.015;if(Math.abs(u-0.05)<0.022||Math.abs(u-0.9)<0.022)continue;const gy=Y(prof(u));
      if(st.land===0){x.fillStyle='#2f5a2c';x.beginPath();x.moveTo(u*W-9,gy);x.lineTo(u*W,gy-28);x.lineTo(u*W+9,gy);x.fill()}
      else if(st.land===2){x.fillStyle=['#9aa3ab','#b8bec4','#7d868e'][i%3];const bh=18+(i*7)%22;x.fillRect(u*W-7,gy-bh,14,bh);x.fillStyle='rgba(255,240,180,.7)';for(let q=4;q<bh-4;q+=6)x.fillRect(u*W-4,gy-bh+q,3,2)}
      else{x.strokeStyle='#c8b45a';x.lineWidth=2;x.beginPath();x.moveTo(u*W-6,gy);x.lineTo(u*W-4,gy-9);x.moveTo(u*W+2,gy);x.lineTo(u*W+4,gy-9);x.stroke()}}
    /* дамба */
    if(st.levee){x.fillStyle=st.broke?'#7a6a55':'#8d7b62';[[0.425],[0.565]].forEach(([u],ii)=>{const gy=Y(prof(u)),ly=Y(LEV);x.beginPath();x.moveTo(u*W-14,gy);x.lineTo(u*W-5,ly);x.lineTo(u*W+5,ly);x.lineTo(u*W+14,gy);x.fill();if(st.broke&&ii===0){x.fillStyle='#6b5640';x.fillRect(u*W-6,ly,12,gy-ly)}})}
    /* дома */
    let wetN=0;HOUSES.forEach(hh=>{const gy=Y(prof(hh.x)),wv=W*0.045,hv=wv*0.85,X0=hh.x*W-wv/2;x.fillStyle=hh.c;x.fillRect(X0,gy-hv,wv,hv);x.fillStyle=hh.r;x.beginPath();x.moveTo(X0-4,gy-hv);x.lineTo(hh.x*W,gy-hv-wv*0.5);x.lineTo(X0+wv+4,gy-hv);x.fill();
      x.fillStyle='#5d7f9a';x.fillRect(X0+wv*0.15,gy-hv*0.75,wv*0.25,hv*0.3);x.fillRect(X0+wv*0.6,gy-hv*0.75,wv*0.25,hv*0.3);x.fillStyle='#5a3a26';x.fillRect(X0+wv*0.4,gy-hv*0.45,wv*0.2,hv*0.45);hh.wet=st.h>prof(hh.x)+0.15&&(!st.levee||st.broke||hh.x<0.1||hh.x>0.85);if(hh.wet)wetN++});
    /* вода */
    const wl=st.h,inside=u=>!st.levee||st.broke||wl<=BANK?true:(u>0.425&&u<0.565);
    const pts=[];for(let i=0;i<=400;i++){const u=i/400;if(prof(u)<wl&&inside(u))pts.push(u)}
    if(pts.length){const wy=Y(wl);const muddy=st.h>BANK+0.3;
      const wg=x.createLinearGradient(0,wy,0,Y(0));wg.addColorStop(0,muddy?'rgba(140,124,92,.93)':'rgba(80,135,155,.92)');wg.addColorStop(1,muddy?'rgba(92,78,55,.96)':'rgba(35,70,90,.96)');x.fillStyle=wg;
      for(const u of pts){const gy=Y(prof(u));const yy=wy+Math.sin(t*3+u*60)*1.2;x.fillRect(u*W,yy,W/400+1,gy-yy)}
      x.strokeStyle='rgba(230,240,245,.7)';x.lineWidth=1.5;x.beginPath();for(let i=0;i<=400;i+=2){const u=i/400;if(!(prof(u)<wl&&inside(u)))continue;const yy=wy+Math.sin(t*3+u*60)*1.2;x.moveTo(u*W,yy);x.lineTo(u*W+W/200,yy)}x.stroke()}
    /* дождь */
    if(P>0){x.strokeStyle='rgba(210,225,240,.5)';x.lineWidth=1;x.beginPath();const n=Math.min(drops.length,Math.round(P*6));for(let i=0;i<n;i++){const d=drops[i];d.y+=0.02*d.s;if(d.y>1)d.y=0,d.x=rnd();x.moveTo(d.x*W,d.y*H);x.lineTo(d.x*W-3,d.y*H+12)}x.stroke()}
    /* подписи уровней */
    x.setLineDash([6,6]);x.strokeStyle='rgba(255,209,102,.8)';x.lineWidth=1.5;x.beginPath();x.moveTo(W*0.38,Y(BANK));x.lineTo(W*0.62,Y(BANK));x.stroke();x.setLineDash([]);
    x.fillStyle='#ffd166';x.font='600 12px Onest,sans-serif';x.fillText('край берега',W*0.47,Y(BANK)-6);
    return wetN}
  function drawHG(){const w=hg.width,h=hg.height;hx.clearRect(0,0,w,h);const Yh=v=>h-8-(v/7)*(h-16);
    hx.strokeStyle='#1b3a46';for(let v=1;v<7;v++){hx.beginPath();hx.moveTo(0,Yh(v));hx.lineTo(w,Yh(v));hx.stroke()}
    hx.strokeStyle='#ffd166';hx.setLineDash([6,5]);hx.beginPath();hx.moveTo(0,Yh(BANK));hx.lineTo(w,Yh(BANK));hx.stroke();if(st.levee){hx.strokeStyle='#c8a46a';hx.beginPath();hx.moveTo(0,Yh(LEV));hx.lineTo(w,Yh(LEV));hx.stroke()}hx.setLineDash([]);
    hx.strokeStyle='#38e2c6';hx.lineWidth=3;hx.beginPath();st.hist.forEach((v,i)=>{const X=i/(72*4)*w;i?hx.lineTo(X,Yh(v)):hx.moveTo(X,Yh(v))});hx.stroke();hx.fillStyle='#93b7b0';hx.font='20px Onest,sans-serif';hx.fillText(`${st.h.toFixed(1)} м`,w-80,24)}
  for(let i=0;i<20;i++)step(0.25);
  return {hint:'Выбери, что растёт вокруг реки, и запусти сценарий — или двигай ползунок дождя сам. Попробуй построить дамбу.',
    buttons:[{t:'Ливень',pri:1,fn:()=>start('rain')},{t:'Затяжные дожди',fn:()=>start('long')},{t:'Весеннее половодье',fn:()=>start('spring')},
      ...LAND.map((l,i)=>({t:l,on:()=>st.land===i,fn:()=>{st.land=i}})),{t:'Дамба',on:()=>st.levee,fn:()=>{st.levee=!st.levee;st.broke=false}}],
    update(dt,t){S.fit();step(dt*1.5);const wet=draw(t);drawHG();st.sT=(st.sT||0)+dt;if(st.sT>0.4){st.sT=0;const el=$('#labStat');el.hidden=false;
      const d=Math.floor(st.t/24)+1,hh=Math.floor(st.t%24);el.textContent=`${st.scen?scen[st.scen].t+' · ':''}сутки ${d}, ${String(hh).padStart(2,'0')}:00 · уровень ${st.h.toFixed(1)} м · ${LAND[st.land].toLowerCase()} впитывает ${Math.round((1-COEF[st.land])*100)}% дождя · затоплено домов: ${wet} из 6${st.broke?' · вода перелилась через дамбу!':''}`}}};
}

/* ---------- 2D: гроза и град ---------- */
function cloudShape(x,cx,base,topY,W,anvil){/* рисует силуэт кучево-дождевого облака */
  const bw=W*0.34;x.beginPath();x.moveTo(cx-bw,base);
  for(let i=0;i<=10;i++){const u=i/10;const px=cx-bw+u*bw*0.9;const py=base-(base-topY)*Math.pow(Math.sin(u*PI/2),0.8)*0.75-Math.sin(u*9)*8;x.lineTo(px,py)}
  x.lineTo(cx-bw*0.25,topY+20);x.quadraticCurveTo(cx-anvil*0.6,topY-10,cx-anvil,topY+6);x.lineTo(cx-anvil*0.9,topY+22);x.quadraticCurveTo(cx-bw*0.2,topY+40,cx-bw*0.15,topY+46);
  x.lineTo(cx+bw*0.15,topY+46);x.quadraticCurveTo(cx+anvil*0.5,topY+34,cx+anvil*1.25,topY+18);x.lineTo(cx+anvil*1.3,topY+4);x.quadraticCurveTo(cx+anvil*0.6,topY-16,cx+bw*0.25,topY+20);
  for(let i=10;i>=0;i--){const u=i/10;const px=cx+bw-u*bw*0.9;const py=base-(base-topY)*Math.pow(Math.sin(u*PI/2),0.8)*0.72-Math.cos(u*8)*9;x.lineTo(px,py)}x.lineTo(cx+bw,base);x.closePath()}
function cbCloud(W,H,cxp,base,topY,dpr){const c=document.createElement('canvas');c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);
  const puff=(px,py,r,l)=>{const g=x.createRadialGradient(px-r*0.35,py-r*0.4,r*0.1,px,py,r);g.addColorStop(0,`rgb(${l},${l+2},${l+4})`);g.addColorStop(0.75,`rgb(${l-35},${l-30},${l-24})`);g.addColorStop(1,`rgba(${l-55},${l-50},${l-44},0)`);x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill()};
  const rr=()=>Math.random();const aY=topY+H*0.05;
  for(let i=0;i<70;i++){const u=i/69;const px=cxp-W*0.4+u*W*0.92;const edge=Math.min(u,1-u);const r=W*(0.025+0.05*Math.min(1,edge*3.5));puff(px,aY+(rr()-0.5)*H*0.03-edge*H*0.03,r,236)}
  for(let i=0;i<90;i++){const v=rr();const py=base-v*(base-aY-H*0.02);const half=W*(0.17-0.06*v);const px=cxp+(rr()-0.5)*2*half;puff(px,py,W*(0.05+0.035*rr())*(1-0.3*v),220+Math.round(v*25))}
  for(let i=0;i<26;i++){const px=cxp-W*0.2+rr()*W*0.4;puff(px,base-H*0.03,W*0.05,205)}
  x.globalCompositeOperation='source-atop';const g=x.createLinearGradient(0,aY,0,base+H*0.02);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(0.55,'rgba(60,70,85,.15)');g.addColorStop(1,'rgba(35,42,52,.8)');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.globalCompositeOperation='destination-over';const rg=x.createLinearGradient(0,base,0,H*0.88);rg.addColorStop(0,'rgba(70,80,95,.55)');rg.addColorStop(1,'rgba(70,80,95,.15)');x.fillStyle=rg;x.beginPath();x.moveTo(cxp+W*0.02,base);x.lineTo(cxp+W*0.2,base);x.lineTo(cxp+W*0.24,H*0.88);x.lineTo(cxp+W*0.05,H*0.88);x.fill();return c}
function buildHail(host){
  const S=stage2d(host,`<div class="joy" style="width:170px"><div>Восходящий поток</div><input type="range" min="5" max="50" step="1" value="25" aria-label="Скорость восходящего потока" class="ur"><div class="jv uv"></div><canvas class="cut" width="200" height="200" style="width:120px;height:120px;margin-top:6px"></canvas><div class="cv" style="font-weight:500;color:var(--mute)">разрез градины</div></div>`);
  const st={w:25,landed:[],dents:0,flash:0,big:null};const ur=host.querySelector('.ur'),uv=host.querySelector('.uv'),cut=host.querySelector('.cut'),cx2=cut.getContext('2d'),cvl=host.querySelector('.cv');
  const sz=w=>Math.pow(w/14,2);const SIZES=[[0.5,'горошина'],[1.5,'вишня'],[2.5,'грецкий орех'],[4.3,'мяч для гольфа'],[6.7,'теннисный мяч'],[9,'апельсин'],[20,'дыня']];
  const sizeName=d=>(SIZES.find(s=>d<=s[0])||SIZES[SIZES.length-1])[1];
  const show=()=>{uv.textContent=`${st.w} м/с → град до ${sz(st.w)<1?sz(st.w).toFixed(1):Math.round(sz(st.w))} см (${sizeName(sz(st.w))})`};ur.addEventListener('input',()=>{st.w=+ur.value;show()});show();
  const stones=Array.from({length:46},()=>newStone());function newStone(){return {u:0.35+rnd()*0.3,v:0.55+rnd()*0.1,d:0.05,layers:[],loops:0,wasUp:true,fall:false,ph:rnd()*6}}
  const drops=Array.from({length:240},()=>({x:rnd(),y:rnd()}));const air=Array.from({length:26},()=>({u:0.44+rnd()*0.12,v:rnd()}));
  function draw(t,dt){const x=S.x,W=S.W,H=S.H,cxp=W*0.45,base=H*0.62,topY=H*0.1,ground=H*0.88;
    const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3b5268');g.addColorStop(0.6,'#8798a5');g.addColorStop(1,'#a3ab9c');x.fillStyle=g;x.fillRect(0,0,W,H);
    /* облако */
    if(!st.cb||st.cb.width!==Math.round(W*S.dpr)||st.cbH!==H){st.cbH=H;st.cb=cbCloud(W,H,cxp,base,topY,S.dpr)}
    x.drawImage(st.cb,0,0,W,H);
    if(st.flash>0){x.globalCompositeOperation='lighter';x.globalAlpha=st.flash*0.5;x.drawImage(st.cb,0,0,W,H);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
    /* уровни температуры */
    const lv=[[0.55,'0 °C'],[0.36,'−20 °C'],[0.2,'−40 °C']];x.setLineDash([5,6]);x.lineWidth=1;lv.forEach(([v,tx])=>{const yy=topY+(base-topY)*v;x.strokeStyle='rgba(30,60,90,.5)';x.beginPath();x.moveTo(cxp-W*0.3,yy);x.lineTo(cxp+W*0.3,yy);x.stroke();x.fillStyle='#1d3a52';x.font='600 12px Onest,sans-serif';x.fillText(tx,cxp+W*0.3+4,yy+4)});x.setLineDash([]);
    /* восходящий поток */
    x.strokeStyle='rgba(255,150,60,.5)';x.lineWidth=2;air.forEach(a=>{a.v-=dt*st.w/200;if(a.v<0)a.v=1;const px=cxp+(a.u-0.5)*W*0.6,py=topY+(base-topY)*0.15+a.v*(ground-topY-(base-topY)*0.15);x.beginPath();x.moveTo(px,py);x.lineTo(px,py+10);x.lineTo(px-3,py+5);x.moveTo(px,py);x.lineTo(px+3,py+5);x.stroke()});
    /* ливень на краю */
    x.strokeStyle='rgba(60,80,110,.45)';x.lineWidth=1.2;x.beginPath();drops.forEach(d=>{d.y+=dt*1.2;if(d.y>1)d.y=0;const px=cxp+W*0.16+d.x*W*0.18,py=base+d.y*(ground-base);x.moveTo(px,py);x.lineTo(px-3,py+12)});x.stroke();
    /* земля, дома, машина */
    x.fillStyle='#5d7a45';x.fillRect(0,ground,W,H-ground);x.fillStyle='#3f3f44';x.fillRect(0,ground+8,W,10);
    const car=cxp+W*0.24;x.fillStyle='#c8463c';x.beginPath();x.roundRect?x.roundRect(car-28,ground-14,56,14,4):x.rect(car-28,ground-14,56,14);x.fill();x.fillStyle='#a33a32';x.fillRect(car-16,ground-24,32,11);x.fillStyle='#9cc4dd';x.fillRect(car-13,ground-22,26,8);x.fillStyle='#222';x.beginPath();x.arc(car-17,ground,5,0,7);x.arc(car+17,ground,5,0,7);x.fill();
    for(let q=0;q<Math.min(30,st.dents);q++){x.fillStyle='rgba(60,10,10,.5)';x.beginPath();x.arc(car-22+((q*37)%44),ground-18+((q*13)%10),1.6,0,7);x.fill()}
    /* градины */
    const k=W*0.6;stones.forEach(s=>{const strongCore=Math.exp(-Math.pow((s.u-0.5)/0.12,2));const up=st.w*strongCore*(s.v>0.15?1:0.3);const vt=14*Math.sqrt(s.d);
      if(!s.fall){const net=up-vt;s.v-=net*dt*0.018;s.u+=(s.v>0.42?(0.5-s.u)*0.5:(s.u-0.5)*0.35+(s.u<0.5?-0.01:0.01))*dt+(rnd()-0.5)*0.003;
        const inSuper=s.v>0.2&&s.v<0.6;if(inSuper)s.d+=dt*0.18*(0.4+st.w/25);
        const goingUp=net>0;if(!goingUp){s.low=Math.max(s.low||0,s.v)}if(goingUp&&!s.wasUp&&(s.low||0)-(s.top||0)>0.12){s.loops++;s.layers.push(s.d);s.top=s.v;s.low=0}if(goingUp)s.top=Math.min(s.top??1,s.v);s.wasUp=goingUp;
        if(s.v<0.12){s.v=0.12;s.u+=(rnd()-0.5)*0.05}
        if(vt>st.w*1.02||s.v>0.75){s.fall=true}}
      else{s.v+=dt*0.25;if(s.v>1.22){const d=Math.min(s.d,sz(st.w)*1.1);st.landed.push(d);if(st.landed.length>40)st.landed.shift();if(d>2&&Math.abs(cxp+(s.u-0.5)*k-car)<60)st.dents++;
        if(!st.big||d>st.big.d)st.big={d,layers:s.layers.concat([s.d]),loops:s.loops};Object.assign(s,newStone())}}
      const px=cxp+(s.u-0.5)*k,py=topY+s.v*(ground-topY)*0.82;const r=Math.max(2.5,Math.min(11,s.d*2.6));const hg=x.createRadialGradient(px-r*0.3,py-r*0.3,0.5,px,py,r);hg.addColorStop(0,'#ffffff');hg.addColorStop(1,'#a9c6dc');x.fillStyle=hg;x.strokeStyle='rgba(60,90,120,.7)';x.lineWidth=1;x.beginPath();x.arc(px,py,r,0,7);x.fill();x.stroke()});
    /* молния внутри облака изредка */
    if(rnd()<dt*0.25)st.flash=1;st.flash=Math.max(0,st.flash-dt*3);
    return {cxp,base,topY,ground}}
  function drawCut(){const w=cut.width;cx2.clearRect(0,0,w,w);const b=st.big;if(!b){cx2.fillStyle='#93b7b0';cx2.font='20px Onest';cx2.fillText('ждём град…',30,105);return}
    const L=b.layers.length?b.layers:[b.d];const maxd=L[L.length-1];L.slice().reverse().forEach((d,i)=>{const r=90*d/maxd;cx2.fillStyle=i%2?'rgba(240,248,255,.95)':'rgba(190,215,235,.95)';cx2.beginPath();cx2.arc(w/2,w/2,r,0,7);cx2.fill()});
    cx2.fillStyle='#ffffff';cx2.beginPath();cx2.arc(w/2,w/2,6,0,7);cx2.fill();cvl.textContent=`крупнейшая: ${b.d.toFixed(1)} см, слоёв: ${L.length}`}
  return {hint:'Двигай ползунок: чем сильнее восходящий поток, тем дольше градины кружат в облаке и тем крупнее вырастают. Каждый круг добавляет слой льда.',
    buttons:[{t:'Слабая гроза',fn:()=>{st.w=10;ur.value=10;show()}},{t:'Сильная гроза',fn:()=>{st.w=28;ur.value=28;show()}},{t:'Суперячейка',fn:()=>{st.w=48;ur.value=48;show()}},{t:'Починить машину',fn:()=>{st.dents=0}}],
    update(dt,t){S.fit();const geo=draw(t,dt);drawCut();st.sT=(st.sT||0)+dt;if(st.sT>0.5){st.sT=0;const el=$('#labStat');el.hidden=false;const L=st.landed;const mx=L.length?Math.max(...L):0;
      el.textContent=L.length?`Упало ${L.length} градин, самая большая ${mx.toFixed(1)} см — ${sizeName(mx)}.${st.dents?` Вмятин на машине: ${st.dents}.`:''}`:'Градины растут в облаке…'}}};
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

/* ---------- 2D: полярное сияние ---------- */
function buildAurora(host){
  const S=stage2d(host,`<div class="joy" style="width:200px"><div>Вид на Землю сверху</div><canvas class="pm" width="320" height="320" style="width:100%;height:auto;margin-top:4px"></canvas><input type="range" min="0" max="9" step="1" value="5" aria-label="Индекс Kp" class="kr"><div class="jv kv"></div></div>`);
  const CITIES=[['Мурманск',68.97,33.08,64],['Санкт-Петербург',59.94,30.31,56],['Солнечногорск',56.18,36.98,51.6],['Москва',55.76,37.62,51],['Батуми',41.64,41.63,37]];
  const st={kp:5,city:2,live:null,wind:0};const kr=host.querySelector('.kr'),kv=host.querySelector('.kv'),pm=host.querySelector('.pm'),px=pm.getContext('2d');
  const bound=kp=>66.5-2.05*kp;const vis=()=>{const lat=CITIES[st.city][3],b=bound(st.kp);return lat>=b?2:lat>=b-6?1:0};
  kr.addEventListener('input',()=>{st.kp=+kr.value;upd()});
  function upd(){kv.textContent=`Kp ${st.kp}${st.kp>=7?' — сильная буря':st.kp>=5?' — буря':' — спокойно'}`;const v=vis(),c=CITIES[st.city][0];const el=$('#labStat');el.hidden=false;
    el.textContent=`${v===2?`${c}: сияние высоко в небе!`:v===1?`${c}: сияние низко над северным горизонтом`:`${c}: сияния не видно`}${st.live!=null?` · сейчас Kp ≈ ${st.live} (NOAA)`:''}`;drawMap()}
  async function loadKp(){try{const d=await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json').then(r=>r.json());const last=d[d.length-1];const v=Array.isArray(last)?parseFloat(last[1]):parseFloat(last.Kp??last.kp_index??last.estimated_kp);if(isFinite(v)){st.live=Math.round(v*10)/10;upd();return st.live}}catch(e){}return null}
  /* карта сверху: проекция с Северного полюса по текстуре Земли */
  let mapImg=null;const R=150,CX=160,CY=160;
  (function(){const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const c=document.createElement('canvas');c.width=720;c.height=360;const g=c.getContext('2d');g.drawImage(im,0,0,720,360);const src=g.getImageData(0,0,720,360).data;
      const out=px.createImageData(320,320);for(let j=0;j<320;j++)for(let i=0;i<320;i++){const dx=i-CX,dy=j-CY,r=Math.hypot(dx,dy);const k=(j*320+i)*4;if(r>R){out.data[k+3]=0;continue}
        const lat=90-r/R*60,lon=Math.atan2(dx,dy)*180/PI;const sx=Math.floor((lon+180)/360*720)%720,sy=Math.floor((90-lat)/180*360);const q=(sy*720+sx)*4;const night=0.55;out.data[k]=src[q]*night;out.data[k+1]=src[q+1]*night;out.data[k+2]=src[q+2]*night+12;out.data[k+3]=255}
      mapImg=document.createElement('canvas');mapImg.width=mapImg.height=320;mapImg.getContext('2d').putImageData(out,0,0);drawMap()}catch(e){}};im.src=(window.SP&&SP.EARTH)||'https://cdn.jsdelivr.net/npm/three-globe@2.31.0/example/img/earth-day.jpg'})();
  const toXY=(lat,lon)=>{const r=(90-lat)/60*R,a=lon*PI/180;return [CX+r*Math.sin(a),CY+r*Math.cos(a)]};
  const MP=[80.7,-72.7];/* геомагнитный полюс */
  function geo(mlat,mlon){const p=MP[0]*PI/180,l0=MP[1]*PI/180,a=mlat*PI/180,b=mlon*PI/180;const sl=Math.sin(a)*Math.sin(p)+Math.cos(a)*Math.cos(p)*Math.cos(b);const lat=Math.asin(sl);
    const lon=l0+Math.atan2(Math.cos(a)*Math.sin(b),Math.sin(a)*Math.cos(p)-Math.cos(a)*Math.sin(p)*Math.cos(b));return [lat*180/PI,((lon*180/PI+540)%360)-180]}
  function drawMap(t){px.clearRect(0,0,320,320);px.fillStyle='#08121a';px.beginPath();px.arc(CX,CY,R,0,7);px.fill();if(mapImg)px.drawImage(mapImg,0,0);
    const b=bound(st.kp);[[b+4,'rgba(80,255,150,.25)',18],[b+2,'rgba(80,255,150,.55)',8]].forEach(([ml,col,w])=>{px.strokeStyle=col;px.lineWidth=w;px.beginPath();for(let i=0;i<=72;i++){const [la,lo]=geo(ml,i*5);const [X,Y]=toXY(la,lo);i?px.lineTo(X,Y):px.moveTo(X,Y)}px.stroke()});
    CITIES.forEach(([n,la,lo],i)=>{const [X,Y]=toXY(la,lo);px.fillStyle=i===st.city?'#ffd166':'#e2f6f1';px.beginPath();px.arc(X,Y,i===st.city?6:4,0,7);px.fill();if(i===st.city){px.font='600 18px Onest';px.textAlign=X>CX?'right':'left';px.fillText(n,X>CX?X-8:X+8,Y+5);px.textAlign='left'}});
    px.strokeStyle='#38e2c6';px.lineWidth=2;px.beginPath();px.arc(CX,CY,R,0,7);px.stroke()}
  /* небо */
  const stars=Array.from({length:220},()=>[rnd(),rnd()*0.7,rnd()*1.4+0.3,rnd()*6]);let low=null,lowX=null;
  function curtain(x,W,H,yb,hgt,ph,str,t,kpRed){const N=Math.ceil(W/3);for(let i=0;i<N;i++){const u=i/N;const fold=Math.sin(u*7+ph+t*0.12)*0.6+Math.sin(u*19-t*0.3+ph*2)*0.25;const yb2=yb+fold*H*0.06;
      const ray=Math.pow(0.5+0.5*Math.sin(u*160+ph*5+t*1.7+Math.sin(u*30+t*0.6)*3),3);const pulse=0.6+0.4*Math.sin(t*0.9+u*8+ph);const a=str*(0.12+0.88*ray)*pulse;
      const top=yb2-hgt*(0.75+0.25*Math.sin(u*11+ph+t*0.2));const g=x.createLinearGradient(0,yb2,0,top);g.addColorStop(0,`rgba(140,255,180,${a})`);g.addColorStop(0.08,`rgba(70,255,140,${a*0.8})`);g.addColorStop(0.55,`rgba(40,200,120,${a*0.35})`);g.addColorStop(0.8,`rgba(190,60,150,${a*0.25*kpRed})`);g.addColorStop(1,'rgba(160,40,120,0)');
      x.fillStyle=g;x.fillRect(u*W,top,3.2,yb2-top+3)}}
  function drawSky(t){const W=S.W,H=S.H,x0=S.x;const v=vis();const hor=H*0.72;
    if(!low||low.width!==Math.round(W/2)){low=document.createElement('canvas');low.width=Math.round(W/2);low.height=Math.round(H/2);lowX=low.getContext('2d')}
    const g=x0.createLinearGradient(0,0,0,hor);g.addColorStop(0,'#01030a');g.addColorStop(1,'#0b1a2b');x0.fillStyle=g;x0.fillRect(0,0,W,H);
    stars.forEach(s=>{x0.globalAlpha=0.4+0.5*Math.sin(t*1.3+s[3]);x0.fillStyle='#fff';x0.fillRect(s[0]*W,s[1]*hor,s[2],s[2])});x0.globalAlpha=1;
    if(v>0){const str=Math.min(1,0.35+st.kp/10)*(v===1?0.55:1);const yb=v===2?H*0.5:hor-H*0.04,hgt=v===2?H*0.42:H*0.22;const kpRed=st.kp>=6?1.6:0.8;
      lowX.clearRect(0,0,low.width,low.height);lowX.save();lowX.scale(0.5,0.5);lowX.globalCompositeOperation='lighter';curtain(lowX,W,H,yb,hgt,0,str,t,kpRed);curtain(lowX,W,H,yb-H*0.07,hgt*0.8,2.1,str*0.6,t,kpRed);if(st.kp>=6)curtain(lowX,W,H,yb-H*0.14,hgt*0.7,4.2,str*0.4,t,kpRed);lowX.restore();
      x0.globalCompositeOperation='lighter';x0.filter='blur(3px)';x0.drawImage(low,0,0,W,H);x0.filter='none';x0.globalAlpha=0.8;x0.drawImage(low,0,0,W,H);x0.globalAlpha=1;
      /* отражение в озере */
      x0.save();x0.beginPath();x0.rect(0,hor,W,H-hor);x0.clip();x0.translate(0,hor*2);x0.scale(1,-1);x0.globalAlpha=0.35;x0.drawImage(low,0,0,W,H);x0.restore();x0.globalAlpha=1;x0.globalCompositeOperation='source-over'}
    const lg=x0.createLinearGradient(0,hor,0,H);lg.addColorStop(0,'rgba(10,25,40,.55)');lg.addColorStop(1,'rgba(2,6,10,.9)');x0.fillStyle=lg;x0.fillRect(0,hor,W,H-hor);
    x0.fillStyle='#02060a';x0.beginPath();x0.moveTo(0,hor+2);for(let i=0;i<=W;i+=10){const tr=Math.abs(Math.sin(i*0.37))*(i%30===0?34:16);x0.lineTo(i,hor-tr*(i<W*0.35||i>W*0.7?1:0.4))}x0.lineTo(W,hor+2);x0.fill();
    x0.fillStyle='rgba(230,240,255,.9)';x0.font='600 15px Onest,sans-serif';x0.fillText('север ↑',W/2-28,hor+22)}
  setTimeout(()=>{upd();loadKp()},0);
  return {hint:'Выбери город и силу магнитной бури (ползунок Kp). Зелёное кольцо на карте — где сейчас светится сияние. Чем сильнее буря, тем шире кольцо и тем южнее видно сияние.',
    buttons:CITIES.map((c,i)=>({t:c[0],on:()=>st.city===i,fn:()=>{st.city=i;upd()}})).concat([{t:'Kp сейчас (NOAA)',pri:1,fn:async()=>{const v=st.live!=null?st.live:await loadKp();if(v!=null){st.kp=Math.min(9,Math.round(v));kr.value=st.kp;upd()}else toast('Не получилось загрузить текущий Kp. Нужен интернет.')}}]),
    update(dt,t){S.fit();drawSky(t)}};
}

/* ---------- 2D: молния и гром ---------- */
function buildLightning(host){
  const S=stage2d(host);const st={rod:true,dist:1,bolt:null,flash:0,wait:null,real:null,shake:0,mode:'cg',T:0};const DIST=[1,3,8];
  let ac=null;
  function thunder(d){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const n=ac.sampleRate*3,b=ac.createBuffer(1,n,ac.sampleRate),D=b.getChannelData(0);let l=0;
      for(let i=0;i<n;i++){l=(l+0.02*(Math.random()*2-1))/1.02;const crack=i<ac.sampleRate*0.15&&d<2?(Math.random()*2-1)*0.5*(1-i/(ac.sampleRate*0.15)):0;D[i]=l*3.5*Math.exp(-i/n*2.4)*(0.6+0.4*Math.sin(i/n*25))+crack}
      const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=180+900/(1+d*d);const gn=ac.createGain();gn.gain.value=Math.min(0.9,1.4/(0.5+d));s.connect(f).connect(gn).connect(ac.destination);s.start()}catch(e){}}
  const scene=()=>{const W=S.W,H=S.H,gy=H*0.86;return {W,H,gy,cloud:H*0.22,tower:{x:W*0.2,top:gy-H*0.45},tree:{x:W*0.52,top:gy-H*0.2},house:{x:W*0.76,top:gy-H*0.17,rod:gy-H*0.17-24}}};
  function seg(path,x0,y0,x1,y1,rough,branches,depth){/* ступенчатый лидер */const pts=[[x0,y0]];const n=Math.max(4,Math.round(Math.hypot(x1-x0,y1-y0)/14));for(let i=1;i<n;i++){const u=i/n;pts.push([x0+(x1-x0)*u+(rnd()-0.5)*rough,y0+(y1-y0)*u+(rnd()-0.5)*rough*0.3])}pts.push([x1,y1]);path.push({pts,depth});
    if(depth<2)for(let i=2;i<pts.length-2;i++)if(rnd()<branches){const [bx,by]=pts[i];const len=40+rnd()*80;seg(path,bx,by,bx+(rnd()-0.5)*len*1.4,by+len*(0.5+rnd()*0.5),rough*0.8,branches*0.4,depth+1)}}
  function strike(){if(st.bolt)return;const G=scene();
    if(st.mode==='ic'){const p=[];seg(p,G.W*0.15,G.cloud-10,G.W*0.85,G.cloud+10,40,0.25,1);st.bolt={paths:p,t:0,stage:'stroke',ic:true};st.flash=1;sched();return}
    const targets=[{n:'башню',x:G.tower.x,y:G.tower.top,w:1.0},{n:'дерево',x:G.tree.x,y:G.tree.top,w:0.75},{n:st.rod?'громоотвод на доме':'дом',x:G.house.x,y:st.rod?G.house.rod:G.house.top,w:st.rod?0.95:0.55},{n:'поле',x:G.W*(0.32+rnd()*0.1),y:G.gy,w:0.25}];
    const sx=G.W*(0.25+rnd()*0.5);let best=targets[0],bs=-1;targets.forEach(t=>{const sc=t.w*(1+rnd()*0.6)/(1+Math.abs(t.x-sx)/G.W*2);if(sc>bs){bs=sc;best=t}});
    const p=[];seg(p,sx,G.cloud+20,best.x,best.y,26,0.18,0);st.bolt={paths:p,t:0,stage:'leader',target:best,streamers:targets.slice(0,3)};st.T=0}
  function sched(){const d=DIST[st.dist];st.wait={t0:performance.now(),delay:d/0.343,d}}
  function realBtn(){if(st.real==null){st.real=performance.now();toast('Считаю… Нажми ещё раз, когда услышишь гром.')}else{const s=(performance.now()-st.real)/1000;st.real=null;const km=s*0.343;const el=$('#labStat');el.hidden=false;el.textContent=`Гром через ${s.toFixed(1)} с → гроза примерно в ${km.toFixed(1)} км.${s<30?' Меньше 30 секунд: пора в здание!':''}`}}
  function draw(t,dt){const x=S.x,G=scene(),{W,H,gy}=G;const sh=st.shake>0?(rnd()-0.5)*st.shake*12:0;x.save();x.translate(sh,0);
    const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b1420');g.addColorStop(1,'#26323c');x.fillStyle=g;x.fillRect(-20,0,W+40,H);
    for(let i=0;i<12;i++){x.fillStyle=`rgba(${46+i*4},${54+i*4},${66+i*4},.96)`;x.beginPath();x.ellipse(W*(i/11)+Math.sin(t*0.15+i)*12,G.cloud-30+(i%3)*14,W*0.13,H*0.11,0,0,7);x.fill()}
    x.strokeStyle='rgba(150,170,190,.25)';x.lineWidth=1;x.beginPath();for(let i=0;i<120;i++){const px=(i*97+t*60)%W,py=G.cloud+30+((i*53+t*300)%(gy-G.cloud-30));x.moveTo(px,py);x.lineTo(px-2,py+9)}x.stroke();
    x.fillStyle='#16201a';x.fillRect(-20,gy,W+40,H-gy);
    x.strokeStyle='#5e6670';x.lineWidth=3;x.beginPath();x.moveTo(G.tower.x-14,gy);x.lineTo(G.tower.x,G.tower.top);x.lineTo(G.tower.x+14,gy);for(let q=1;q<6;q++){const yy=gy-(gy-G.tower.top)*q/6,ww=14*(1-q/6);x.moveTo(G.tower.x-ww,yy);x.lineTo(G.tower.x+ww,yy)}x.stroke();x.fillStyle='#ff4d4d';x.beginPath();x.arc(G.tower.x,G.tower.top,3,0,7);x.fill();
    x.fillStyle='#3d2a1c';x.fillRect(G.tree.x-4,gy-30,8,30);x.fillStyle='#1f3a22';x.beginPath();x.arc(G.tree.x,G.tree.top+22,24,0,7);x.arc(G.tree.x-14,G.tree.top+34,16,0,7);x.arc(G.tree.x+14,G.tree.top+34,16,0,7);x.fill();
    const hx=G.house.x;x.fillStyle='#8a7f72';x.fillRect(hx-30,G.house.top+14,60,gy-G.house.top-14);x.fillStyle='#5a2a20';x.beginPath();x.moveTo(hx-36,G.house.top+16);x.lineTo(hx,G.house.top-8);x.lineTo(hx+36,G.house.top+16);x.fill();x.fillStyle='#ffd98a';x.fillRect(hx-18,G.house.top+26,12,10);x.fillRect(hx+6,G.house.top+26,12,10);
    if(st.rod){x.strokeStyle='#c9d2da';x.lineWidth=2;x.beginPath();x.moveTo(hx,G.house.top-8);x.lineTo(hx,G.house.rod);x.moveTo(hx+30,G.house.top+16);x.lineTo(hx+34,gy);x.stroke()}
    const b=st.bolt;if(b){b.t+=dt;
      if(b.stage==='leader'){const prog=Math.min(1,b.t/0.45);x.strokeStyle='rgba(190,170,255,.75)';x.lineWidth=1.3;b.paths.forEach(p=>{const n=Math.floor(p.pts.length*Math.min(1,prog*(p.depth?1.2:1)));x.beginPath();for(let i=0;i<n;i++){const [a,c]=p.pts[i];i?x.lineTo(a,c):x.moveTo(a,c)}x.stroke()});
        if(prog>0.7){x.strokeStyle='rgba(200,190,255,.8)';x.lineWidth=1;b.streamers.forEach(s=>{const L=(prog-0.7)/0.3*30*(s===b.target?1.4:0.8);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(s.x+(rnd()-0.5)*6,s.y-L);x.stroke()})}
        if(prog>=1){b.stage='stroke';b.t=0;st.flash=1;sched()}}
      else{const a=Math.max(0,1-b.t/0.35)+(b.t<0.5&&rnd()<0.3?0.6:0);x.shadowColor='#e8f0ff';x.shadowBlur=24;b.paths.forEach(p=>{x.strokeStyle=`rgba(255,255,255,${Math.min(1,a*(p.depth?0.55:1))})`;x.lineWidth=p.depth?1.5:(b.ic?2.5:4);x.beginPath();p.pts.forEach(([u,v],i)=>i?x.lineTo(u,v):x.moveTo(u,v));x.stroke()});x.shadowBlur=0;if(b.t>0.7)st.bolt=null}}
    x.restore();if(st.flash>0){x.fillStyle=`rgba(230,235,255,${st.flash*0.35})`;x.fillRect(0,0,W,H);st.flash=Math.max(0,st.flash-dt*3)}
    if(st.wait){const s=(performance.now()-st.wait.t0)/1000;x.fillStyle='rgba(6,17,23,.86)';const bw=Math.min(W*0.8,360);x.fillRect(W/2-bw/2,H*0.42,bw,64);x.fillStyle='#e2f6f1';x.textAlign='center';x.font=`700 ${Math.round(Math.min(28,W/18))}px Onest,sans-serif`;x.fillText(`считаем: ${s.toFixed(1)} с`,W/2,H*0.42+42);x.textAlign='left'}}
  return {hint:'Нажми «Молния!»: из облака вниз ползёт лидер, навстречу тянутся искры с высоких предметов, и где они встретятся — туда и ударит. Свет прилетает мгновенно, гром — около 3 секунд на километр.',
    buttons:[{t:'Молния!',pri:1,fn:()=>{st.mode='cg';strike()}},{t:'Внутри облака',fn:()=>{st.mode='ic';strike()}},{t:'Громоотвод на доме',on:()=>st.rod,fn:()=>{st.rod=!st.rod}},
      {t:'Гроза в 1 км',on:()=>st.dist===0,fn:()=>{st.dist=0}},{t:'3 км',on:()=>st.dist===1,fn:()=>{st.dist=1}},{t:'8 км',on:()=>st.dist===2,fn:()=>{st.dist=2}},{t:'Засечь настоящую грозу',fn:realBtn}],
    update(dt,t){S.fit();st.shake=Math.max(0,st.shake-dt*2);
      if(st.wait){const s=(performance.now()-st.wait.t0)/1000;if(s>=st.wait.delay){const d=st.wait.d;st.wait=null;st.shake=Math.max(0.25,1-d/8);thunder(d);const el=$('#labStat');el.hidden=false;
        const tg=st.bolt&&st.bolt.target?st.bolt.target.n:(st.lastT||'');el.textContent=`БАХ! Гром пришёл через ${(d/0.343).toFixed(1)} с → молния в ${d} км (секунды делим на 3).`}}
      if(st.bolt&&st.bolt.target&&st.bolt.stage==='stroke'&&!st.bolt.said){st.bolt.said=1;st.lastT=st.bolt.target.n;const el=$('#labStat');el.hidden=false;el.textContent=`Молния ударила в ${st.bolt.target.n}. ${st.bolt.target.n.includes('громоотвод')?'Ток ушёл по проводу в землю, дом цел.':st.bolt.target.n==='дом'?'Без громоотвода дом мог загореться!':''} Теперь считаем секунды до грома…`}
      draw(t,dt)}};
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
  box.innerHTML=(cur.controls||[]).map((c,i)=>`<button class="btn" data-ci="${i}" aria-pressed="${!!c.get()}">${esc(c.t)}</button>`).join('')+(cur.buttons||[]).map((b,i)=>b.when&&!b.when()?'':`<button class="btn${b.pri?' pri':''}" data-bi="${i}"${b.on?` aria-pressed="${!!b.on()}"`:''}>${esc(b.t)}</button>`).join('');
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
    if(!ok){cur=null;canvas.style.display='none';$('#labCam').style.display='none';$('#labHint').textContent='3D-модель не загрузилась: нужен интернет и браузер с поддержкой WebGL. Описание и факты — рядом.';const ip=side.querySelector('p');if(ip)ip.textContent=INFO[id].intro.replace(/\s*[^.!?]*(Включи «|Крути|Двигай|Переключай)[^.!?]*[.!?]/g,'');return}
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
