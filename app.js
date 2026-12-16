const paths = {
  bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  training:'<path d="M6 5v14M3 8v8m15-11v14m3-11v8M6 12h12"/>',
  library:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  chart:'<path d="M4 4v16h16M8 15l4-5 4 2 4-6"/>',
  phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M10 18h4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  play:'<path d="m9 5 11 7-11 7Z"/>',
  pause:'<path d="M9 5v14m6-14v14"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  log:'<path d="M11 4H5v16h6m4-12 4 4-4 4m4-4H8"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  heart:'<path d="M20.8 8.6c0 4.2-8.8 9.3-8.8 9.3S3.2 12.8 3.2 8.6a4.5 4.5 0 0 1 8.8-1.2 4.5 4.5 0 0 1 8.8 1.2Z"/>',
  award:'<circle cx="12" cy="8" r="5"/><path d="m8 12-2 8 6-3 6 3-2-8"/>',
  repeat:'<path d="M4 11V7h4M4 7l4 4m12 2v4h-4m4 0-4-4M9 6h5a5 5 0 0 1 5 5M5 13a5 5 0 0 0 5 5h5"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
document.querySelectorAll('[data-icon-label]').forEach(el => { el.insertAdjacentHTML('afterbegin', icon(el.dataset.iconLabel)); });
const screen = document.querySelector('#screen');
const dialog = document.querySelector('#dialog');
const notice = document.querySelector('#notice');
const storageKey = 'crease-strength-log-v1';
let state = {active:null, history:[]};
let storageWarning = false;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Array.isArray(saved.history)) state = saved;
} catch { storageWarning = true; }
function trainingDays() {
  return planetFitnessDays.map((_,index)=>index===state.active?.day?sessionDay(state.active):scheduledDay(state,index));
}
function exerciseCatalog() {
  const catalog=new Map();
  const programs=[planetFitnessDays.map((_,index)=>scheduledDay(state,index)),trainingDays()];
  programs.forEach(days=>days.forEach((day,index)=>day.exercises.flatMap(plannedOptions).forEach(exercise=>{
    const entry=catalog.get(exercise[0]);
    if (entry) entry.days.add(index);
    else catalog.set(exercise[0],{exercise,days:new Set([index])});
  })));
  return [...catalog.values()];
}
let dayIndex = state.active?.day ?? 0;
let view = state.active ? 'workout' : 'training';
let currentExercise = '';
let libraryFilter = -1;
let query = '';
let weekOffset = 0;
let historyDate = null;
let trendExercise = null;
let trendMetric = 'weight';
let restEnd = state.active?.restUntil > Date.now() ? state.active.restUntil : 0;
let messageTimeout;
let animation = 0;
let installed = null;
const dateFormat = new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric'});
const timeFormat = new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
function clean(value) {
  return String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function persist() {
  try { localStorage.setItem(storageKey,JSON.stringify(state)); scheduleSync(); }
  catch {
    storageWarning=true;
    toast('Your browser could not save this change. Keep this tab open.');
  }
}
function toast(message) {
  notice.textContent = message;
  notice.classList.add('visible');
  clearTimeout(messageTimeout);
  messageTimeout=setTimeout(()=>notice.classList.remove('visible'),3400);
}
function clock(ms) {
  const seconds = Math.max(0,Math.floor(ms/1000));
  const minutes = Math.floor(seconds/60);
  return String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
function counts(session) {
  const list=baseSessionDay(session).exercises;
  return {total:list.reduce((n,e)=>n+e[3],0),done:list.reduce((n,_,i)=>n+sessionSlotDone(session,i),0)};
}
function weekDays(offset=0) {
  const start=new Date();
  start.setHours(0,0,0,0);
  start.setDate(start.getDate()-((start.getDay()+6)%7)+offset*7);
  return Array.from({length:8},(_,i)=>{
    const date=new Date(start);
    date.setDate(start.getDate()+i);
    return date;
  });
}
function sessionsBetween(start,end) {
  return state.history.filter(session=>session.start>=+start && session.start<+end);
}
function isFavorite(id) {
  return state.favorites?.includes(id) ?? false;
}
function lastSets(id) {
  return state.history.find(session=>session.sets[id]?.some(set=>set?.done&&(set.amount||set.weight)))?.sets[id]??[];
}
function personalBests() {
  const best=new Map();
  for (const session of state.history) {
    for (const [id,name] of sessionLogExercises(session)) {
      for (const set of savedSets(session,id)) {
        const weight=Number(set.weight);
        const previous=best.get(id);
        if (!Number.isFinite(weight) || weight<=0) continue;
        if (!previous || weight>previous.weight || (weight===previous.weight && Number(set.amount)>Number(previous.reps))) {
          best.set(id,{name,weight,reps:set.amount,date:session.start});
        }
      }
    }
  }
  return [...best.values()].sort((first,second)=>second.date-first.date);
}
function targetLabel(exercise) {
  if (exercise[0]==='treadmill') return treadmillTarget(exercise);
  return exercise[4]+' '+(exercise[5].startsWith('each') ? 'reps '+exercise[5] : exercise[5]);
}
function exerciseDose(exercise) {
  return exercise[0]==='treadmill'?treadmillTarget(exercise):exercise[3]+' × '+targetLabel(exercise);
}
function thumb(exercise) {
  if (exerciseStills.has(exercise[0])) return '<span class="thumb has-photo exercise-still-thumb"><img src="./media/exercise/'+exercise[0]+'.webp" alt="" loading="lazy"></span>';
  if (!poses[exercise[0]] && !equipmentGuide[exercise[0]]) return '<span class="thumb custom-thumb" aria-hidden="true">'+icon('training')+'</span>';
  const photoKey=equipmentGuide[exercise[0]]?.[0];
  if (photoKey) return '<span class="thumb has-photo"><img src="./media/equipment/'+photoKey+'.webp" alt="" loading="lazy"></span>';
  return '<span class="thumb" aria-hidden="true">'+drawing(exercise[0],.24)+'</span>';
}
function exerciseVisual(exercise) {
  const id=exercise[0];
  if (!exerciseDefinitions.has(id)) return '';
  const guide=equipmentGuide[id];
  const video=exerciseVideos[id];
  const demo=poses[id]?'<div class="demo" id="demo" role="img" aria-label="'+exercise[1]+' movement demonstration">'+drawing(id,0,true)+'</div>'+
    '<div class="demo-actions"><button class="secondary" data-action="animate" aria-pressed="false">'+icon('play')+'Play demo</button><button class="quiet" data-action="pose" data-phase="0">Start pose</button><button class="quiet" data-action="pose" data-phase="1">Finish pose</button></div>':'';
  const floor=floorGuide[id]?'<p class="equipment-location">'+floorGuide[id]+'</p>':'';
  if (!guide&&!video) return floor+demo;
  const panels=[];
  if (exerciseStills.has(id)) {
    panels.push(['photo-pane','Exercise photo','<figure class="equipment-photo exercise-still"><img src="./media/exercise/'+id+'.webp" alt="'+clean(exercise[1]+' demonstrated in the training video')+'">'+
      '<figcaption>Still from <a href="'+exerciseVideoUrl(video)+'" target="_blank" rel="noopener noreferrer">'+clean(video.channel||video.title)+'</a></figcaption></figure>']);
  }
  if (guide) {
    const [key,location]=guide;
    const photo=equipmentPhotos[key];
    panels.push(['equipment-pane','Equipment photo','<figure class="equipment-photo"><img src="./media/equipment/'+key+'.webp" alt="'+photo.alt+'">'+
      '<figcaption>Example setup · <a href="'+photo.url+'" target="_blank" rel="noopener noreferrer">'+photo.source+'</a></figcaption></figure>'+
      '<p class="equipment-location">'+location+'</p>']);
  }
  if (video) panels.push(['video-pane','Real video','<div class="video-frame" id="video-frame"></div>'+
    '<div class="video-credit"><span>'+clean(video.channel||video.title)+'</span><a href="'+exerciseVideoUrl(video)+'" target="_blank" rel="noopener noreferrer">Watch on YouTube</a></div>'+
    (video.note?'<p class="equipment-location">'+clean(video.note)+'</p>':'')]);
  if (demo) panels.push(['demo-pane','Animation',demo]);
  const first=panels[0][0];
  return floor+'<div class="visual-switch" role="group" aria-label="Exercise visual">'+panels.map(([pane,label])=>
    '<button class="secondary" data-visual="'+pane+'" aria-controls="'+pane+'" aria-pressed="'+(pane===first)+'">'+label+'</button>').join('')+
    '</div>'+panels.map(([pane,,content])=>'<div id="'+pane+'" class="exercise-visual-pane"'+(pane===first?'':' hidden')+'>'+content+'</div>').join('');
}
function exerciseVideoUrl(video) {
  return 'https://www.youtube.com/watch?v='+video.id+(video.start?'&amp;t='+video.start+'s':'');
}
function switchVisual(pane) {
  dialog.querySelectorAll('.exercise-visual-pane').forEach(panel=>{panel.hidden=panel.id!==pane;});
  dialog.querySelectorAll('[data-visual]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.visual===pane)));
  const animationButton=dialog.querySelector('[data-action="animate"]');
  if (pane!=='demo-pane' && animationButton) stopDemo(animationButton);
  const frameHost=dialog.querySelector('#video-frame');
  if (!frameHost) return;
  if (pane!=='video-pane') {
    frameHost.replaceChildren();
    return;
  }
  if (frameHost.firstElementChild) return;
  const video=exerciseVideos[currentExercise];
  const frame=document.createElement('iframe');
  frame.title=video.title;
  frame.src='https://www.youtube-nocookie.com/embed/'+video.id+'?playsinline=1&rel=0'+(video.start?'&start='+video.start:'');
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen=true;
  frameHost.append(frame);
}
function weeklyCard() {
  const dates=weekDays();
  const sessions=sessionsBetween(dates[0],dates[7]);
  const completed = new Set(sessions.filter(s=>baseSessionDay(s).exercises.every((exercise,index)=>sessionSlotDone(s,index)>=exercise[3])).map(s=>s.day)).size;
  const logged = sessions.reduce((n,s)=>n+counts(s).done,0);
  return '<aside class="hero-side panel"><div class="side-head"><span class="circle">'+icon('chart')+'</span><span>This week</span></div>'+
    '<div class="metric"><strong>'+completed+'</strong><span> / 3</span></div><p>Workout days completed</p>'+
    '<div class="segments" role="img" aria-label="'+completed+' of 3 program days completed">'+Array.from({length:3},(_,i)=>'<span class="'+(i<completed?'filled':'')+'"></span>').join('')+'</div>'+
    '<div class="weekly-totals"><span><strong>'+sessions.length+'</strong> sessions</span><span><strong>'+logged+'</strong> sets logged</span></div>'+
    '<button class="quiet" data-view="history">View progress</button></aside>';
}
function activityCalendar() {
  const dates=weekDays(weekOffset);
  const dayFormat=new Intl.DateTimeFormat(undefined,{weekday:'short'});
  const today=new Date();
  const selectedMatches=historyDate===null?[]:(state.matches??[]).filter(match=>match.date===dateKey(new Date(historyDate)));
  return '<section class="panel activity"><div class="section-title"><div><h2>Weekly activity</h2><p>'+dateFormat.format(dates[0])+' – '+dateFormat.format(dates[6])+'</p></div>'+
    '<div class="week-nav"><button class="quiet" data-week="-1" aria-label="Previous week">Prev</button><button class="quiet" data-week="1" aria-label="Next week" '+(weekOffset===0?'disabled':'')+'>Next</button></div></div>'+
    '<div class="activity-days">'+dates.slice(0,7).map((date,i)=>{
      const sessions=sessionsBetween(date,dates[i+1]);
      const sets=sessions.reduce((sum,s)=>sum+counts(s).done,0);
      const matches=(state.matches??[]).filter(match=>match.date===dateKey(date));
      return '<button class="activity-day'+(sessions.length?' has-workout':'')+(matches.length?' has-match':'')+'" data-history-date="'+(+date)+'" aria-pressed="'+(historyDate===+date)+'" aria-label="'+dateFormat.format(date)+', '+sessions.length+' sessions, '+sets+' sets'+(matches.length?', '+matches.length+' sports event'+(matches.length===1?'':'s'):'')+'"'+(today.toDateString()===date.toDateString()?' aria-current="date"':'')+'><span>'+dayFormat.format(date)+'</span><strong>'+date.getDate()+'</strong><small>'+(matches.length?matches.some(event=>event.sport==='pickleball')?'Play':'Match':sessions.length?sets+' sets':'—')+'</small></button>';
    }).join('')+'</div>'+
    (selectedMatches.length?'<p class="selected-matches">'+selectedMatches.map(match=>sportName(match)+' · '+clean(match.title)).join(' · ')+'</p>':'')+'</section>';
}
function recordsCard() {
  const records=personalBests();
  return '<section class="panel personal-bests"><div class="side-head"><span class="circle">'+icon('award')+'</span><h2>Personal bests</h2></div>'+
    (records.length?'<ul class="record-list">'+records.slice(0,4).map(r=>'<li><span><strong>'+clean(r.name)+'</strong><small>'+dateFormat.format(r.date)+(r.reps?' · '+clean(r.reps)+' reps':'')+'</small></span><strong class="record-weight">'+r.weight+' lb</strong></li>').join('')+'</ul>':'<p>Log a weighted set and check out to record your first best.</p>')+'</section>';
}
function training() {
  const days=trainingDays();
  const day=days[dayIndex];
  const active=state.active;
  const mine=active?.day===dayIndex;
  const setCount=mine?counts(active):null;
  const heroAction=active ? ['resume','Resume workout','play'] : ['checkin','Start workout','play'];
  const featureDay=active ? sessionDay(active) : day;
  return '<header class="dashboard-heading"><div><h1>Training</h1><p>Your strength plan and sports schedule</p></div>'+
    '<div class="dashboard-tools"><span class="dashboard-date">'+icon('calendar')+clean(dateFormat.format(new Date()))+'</span><button class="quiet dashboard-calendar" data-action="matches">'+icon('calendar')+'Calendar</button></div></header>'+
    '<div class="hero-grid"><section class="hero" aria-labelledby="featured-workout"><div class="hero-content">'+
    '<p class="eyebrow hero-date">'+(active?'Workout in progress':'Planet Fitness program')+'</p>'+
    '<h2 id="featured-workout">'+clean(featureDay.name)+'</h2><p>Day '+((active?.day??dayIndex)+1)+' · '+featureDay.exercises.length+' exercises</p>'+
    '<div class="hero-actions"><button class="primary" data-action="'+heroAction[0]+'">'+icon(heroAction[2])+heroAction[1]+'</button>'+
    (!active?'<button class="secondary hero-express" data-express-day="'+dayIndex+'">30-minute plan</button>':'<span class="elapsed hero-elapsed" data-elapsed>'+clock(Date.now()-active.start)+'</span>')+'</div></div></section>'+trainerCard()+'</div>'+
    '<section class="program"><div class="section-title"><h2>Training program</h2><span>'+(active && active.version !== programVersion ? 'Earlier plan in progress' : 'Planet Fitness · 3 days')+'</span></div><div class="day-grid">'+days.map((d,i)=>
      '<button class="day-card '+(i===dayIndex?'selected':'')+'" data-day="'+i+'" aria-pressed="'+(i===dayIndex)+'"><span class="day-icon">'+icon(d.icon)+'</span><span><small>Day '+(i+1)+'</small><strong>'+d.short+'</strong><span class="day-focus">'+clean(d.focus)+'</span></span>'+(active?.day===i?'<span class="live-dot" aria-label="Active session"></span>':'')+'</button>').join('')+'</div></section>'+
    '<div class="details-grid"><section class="program-exercises"><div class="section-title exercise-title"><div><h2>'+day.name+'</h2><p class="muted plan-count">'+(mine?setCount.done+' / '+setCount.total+' sets':day.exercises.length+' exercises')+'</p></div>'+
    '<button class="quiet add-exercise-button" data-schedule-add="'+dayIndex+'">Add exercise</button></div>'+
    (day.muscles?'<ul class="muscle-coverage" aria-label="Muscles trained">'+day.muscles.map(muscle=>'<li>'+muscle+'</li>').join('')+'</ul>':'')+
    (mine?'<progress class="session-progress" max="'+setCount.total+'" value="'+setCount.done+'" aria-label="Workout sets completed"></progress>':'')+
    '<div class="exercise-list">'+day.exercises.map(e=>exerciseRow(e,mine)).join('')+'</div></section>'+
    '<aside class="detail-side"><section class="panel coach"><div class="side-head"><span class="circle">'+icon('target')+'</span><span>SESSION GUIDE</span></div><h3>'+day.tip+'</h3><p>'+day.guidance+'</p></section>'+
    weeklyCard()+restPanel()+matchCard()+'</aside></div>'+(active?'<div class="active-dock"><span><strong>'+days[active.day].short+'</strong><span data-elapsed>'+clock(Date.now()-active.start)+'</span></span><button class="primary" data-action="resume">'+icon('play')+'Resume workout</button></div>':'');
}
function exerciseRow(exercise,mine) {
  const [id,name,equipment,sets] = exercise;
  const tracked = mine ? (state.active.sets[id]??[]).filter(set=>set?.done).length : 0;
  return '<button class="exercise-row" data-exercise="'+id+'">'+thumb(exercise)+'<span class="exercise-label"><strong>'+clean(name)+(isFavorite(id)?'<span class="favorite-indicator">'+icon('heart')+'</span>':'')+'</strong><small>'+clean(equipment)+'</small></span>'+
    '<span class="exercise-amount">'+exerciseDose(exercise)+(mine?'<small>'+(id==='treadmill'&&tracked?clock(treadmillDuration(state.active)*1000)+' saved':tracked+' / '+sets+' logged')+'</small>':'')+'</span>'+
    '<span class="exercise-play '+(mine&&tracked===sets?'complete':'')+'" title="'+(mine?'Log sets and view demo':'View demo')+'">'+icon(mine&&tracked===sets?'check':'play')+'</span></button>';
}
function restPanel(sprint=false) {
  return '<section class="panel rest"><div class="side-head"><span class="circle">'+icon('clock')+'</span><span>REST TIMER</span></div><div class="timer" data-rest>'+clock(restEnd ? restEnd-Date.now()+999:0)+'</div>'+
    (sprint?'<p class="muted">Rest 90–120 seconds between sprints.</p>':'')+
    '<div class="presets">'+[60,90,120].map(s=>'<button data-rest-seconds="'+s+'">'+(s/60)+' min</button>').join('')+'</div><button class="quiet" data-action="stop-rest">Reset timer</button></section>';
}
function workout() {
  const session=state.active;
  if (!session) return training();
  const day=sessionDay(session);
  const cursor=session.cursor??0;
  const exercise=day.exercises[cursor];
  const count=counts(session);
  const final=cursor===day.exercises.length-1;
  const saved=sessionSlotDone(session,cursor);
  const previousVariantSets=saved-savedSets(session,exercise[0]).length;
  return '<div class="workout-top"><button class="quiet" data-view="training">Back to plan</button><span class="workout-time">'+icon('clock')+'<span data-elapsed>'+clock(Date.now()-session.start)+'</span></span><button class="quiet" data-action="checkout">Finish workout</button></div>'+
    '<header class="workout-heading"><div><span class="eyebrow">DAY '+(session.day+1)+' · '+(session.mode==='express'?'30-MINUTE PLAN':'WORKOUT IN PROGRESS')+'</span><h1>'+day.name+'</h1></div><span class="workout-count"><strong>'+count.done+' / '+count.total+'</strong> sets saved</span></header>'+
    '<progress class="session-progress" max="'+count.total+'" value="'+count.done+'" aria-label="Workout sets saved"></progress>'+workoutWarmup(session)+
    '<div class="guided-grid"><section class="panel exercise-workbench" aria-labelledby="workout-exercise"><div class="workbench-head">'+thumb(exercise)+'<div><p>Exercise '+(cursor+1)+' of '+day.exercises.length+'</p><h2 id="workout-exercise" tabindex="-1">'+clean(exercise[1])+'</h2><span>'+clean(exercise[2])+' · '+exerciseDose(exercise)+'</span></div></div>'+
    '<div class="workbench-tools">'+(exerciseVideos[exercise[0]]||poses[exercise[0]]?'<button class="quiet workbench-demo" data-exercise="'+exercise[0]+'" data-demo-only="true">'+icon('play')+(equipmentGuide[exercise[0]]||exerciseStills.has(exercise[0])?'Photo and video':'Watch demo')+'</button>':'')+
    substitutionButton(session,cursor)+'</div>'+
    workoutCoachCue(exercise)+'<div class="section-title workbench-sets"><h3>'+(exercise[0]==='treadmill'?'Log your treadmill walk':'Log your sets')+'</h3><span>'+(exercise[0]==='treadmill'?(saved?'Saved':'Timed exercise'):saved+' / '+exercise[3]+' saved')+'</span></div>'+
    (previousVariantSets?'<p class="modal-meta">'+previousVariantSets+' saved under another variation. '+Math.max(0,exercise[3]-saved)+' planned sets left.</p>':'')+setEditor(exercise)+
    (exercise[0]==='treadmill'?'':'<div class="workbench-rest">'+restPanel(exercise[0]==='sprint')+automaticRestControls()+'</div>')+
    '<div class="workout-actions"><button class="quiet" data-workout-step="'+(cursor-1)+'"'+(cursor===0?' disabled':'')+'>Previous exercise</button>'+
    (final?'<button class="primary" data-action="checkout">Review and finish</button>':'<button class="primary" data-workout-step="'+(cursor+1)+'">Next exercise</button>')+'</div></section>'+
    '<aside class="guided-side"><section class="panel exercise-queue"><h2>Exercises</h2>'+day.exercises.map((item,i)=>{
      const done=sessionSlotDone(session,i);
      return '<button data-workout-step="'+i+'" '+(i===cursor?'aria-current="step"':'')+'><span class="queue-number">'+(done>=item[3]?icon('check'):(i+1))+'</span><span>'+clean(item[1])+'</span><small>'+done+' / '+item[3]+'</small></button>';
    }).join('')+'</section></aside></div>'+workoutDock(exercise,cursor,final);
}
function library() {
  return '<section class="page-header"><span class="eyebrow">FORM LIBRARY</span><h1>Exercises</h1><p>Find your machine and watch a real demo for every exercise.</p></section><div class="library-bar">'+
    '<label class="search">'+icon('search')+'<input type="search" id="query" aria-label="Search exercises" placeholder="Search exercises or equipment" value="'+clean(query)+'"></label>'+
    '<div class="filters" aria-label="Filter exercises">'+[-1,0,1,2,-2].map(i=>'<button data-filter="'+i+'" aria-pressed="'+(libraryFilter===i)+'">'+(i===-2?icon('heart')+'Favorites':i===-1?'All exercises':planetFitnessDays[i].short)+'</button>').join('')+'</div></div><div class="library-grid" id="library-results">'+libraryResults()+'</div>';
}
function libraryResults() {
  const matches=exerciseCatalog().filter(({exercise,days})=>(libraryFilter===-1||days.has(libraryFilter)||(libraryFilter===-2&&isFavorite(exercise[0])))&&exercise.slice(1,3).join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return matches.length ? matches.map(({exercise:e})=>'<button class="library-card" data-exercise="'+e[0]+'">'+thumb(e)+'<span class="lib-title"><span><strong>'+clean(e[1])+'</strong><small>'+clean(e[2])+'</small></span><span class="exercise-play">'+icon(exerciseVideos[e[0]]||poses[e[0]]?'play':'info')+'</span></span></button>').join('') : '<p class="muted">'+(libraryFilter===-2&&!query.trim()?'Save exercises with the heart button to find them here.':'No exercises match your search.')+'</p>';
}
function history() {
  const total=state.history.reduce((n,s)=>n+counts(s).done,0);
  const minutes=Math.floor(state.history.reduce((n,s)=>n+s.end-s.start,0)/60000);
  const treadmillTotal=state.history.reduce((n,s)=>n+treadmillDuration(s),0);
  const selectedDate=historyDate===null?null:new Date(historyDate);
  const followingDate=selectedDate&&new Date(selectedDate);
  if (followingDate) followingDate.setDate(selectedDate.getDate()+1);
  const listed=state.history.map((session,index)=>({session,index})).filter(({session})=>!selectedDate||(session.start>=+selectedDate&&session.start<+followingDate));
  return '<section class="page-header"><span class="eyebrow">WORKOUT LOG</span><h1>Your progress</h1><p>Review your sessions, weights, reps, and notes.</p></section>'+
    '<div class="stats-grid cardio-stats">'+[['Sessions',state.history.length,'calendar'],['Sets logged',total,'training'],['Minutes trained',minutes,'clock'],['Treadmill time',clock(treadmillTotal*1000),'bolt']].map(([l,n,i])=>'<div class="panel stat"><span class="circle">'+icon(i)+'</span><strong>'+n+'</strong><span>'+l+'</span></div>').join('')+'</div>'+
    '<div class="insights-grid">'+activityCalendar()+recordsCard()+'</div>'+
    weeklyTreadmillCard()+trendsCard()+matchCard()+
    '<div class="section-title history-title"><div><h2>Session history</h2>'+(selectedDate?'<p>'+dateFormat.format(selectedDate)+'</p>':'')+'</div><div class="history-actions">'+
    (selectedDate?'<button class="quiet" data-action="clear-date">All sessions</button>':'')+(state.history.length?'<button class="quiet" data-action="export">'+icon('download')+'Export CSV</button>':'')+'</div></div>'+
    (listed.length?'<div class="exercise-list">'+listed.map(({session:s,index:i})=>{const c=counts(s);return '<button class="exercise-row history-row" data-session="'+i+'"><span class="circle">'+icon(sessionDay(s).icon)+'</span><span class="exercise-label"><strong>'+sessionDay(s).name+'</strong><small>'+dateFormat.format(s.start)+' · '+timeFormat.format(s.start)+' to '+timeFormat.format(s.end)+'</small></span><span class="exercise-amount">'+c.done+' / '+c.total+' sets</span><span class="exercise-play">'+icon('log')+'</span></button>';}).join('')+'</div>':
      '<div class="panel empty"><span class="circle">'+icon('calendar')+'</span><h3>'+(selectedDate?'No sessions on this day':'No sessions yet')+'</h3><p>'+(selectedDate?'Pick another day or view all sessions.':'Your check-outs will appear here.')+'</p><button class="primary" '+(selectedDate?'data-action="clear-date">All sessions':'data-view="training">Go to training')+'</button></div>')+
    '<div class="backup-footer"><button class="quiet" data-action="sync">Device sync</button><p class="storage-note">Workout history is saved on this device.</p><button class="quiet" data-action="backup">Backup and restore</button></div>';
}
function render(scroll=false) {
  screen.innerHTML=(storageWarning?'<p class="warning">Workout storage is unavailable in this browser. Your changes may only last for this visit.</p>':'')+
    (view==='workout'?workout():view==='training'?training():view==='library'?library():history());
  document.querySelectorAll('.main-nav button').forEach(button=>{
    if (button.dataset.view===(view==='workout'?'training':view)) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  tick();
  if (scroll) window.scrollTo(0,0);
}
function modal(title,body) {
  cancelAnimationFrame(animation);
  dialog.innerHTML='<div class="modal-top"><h2 id="dialog-title">'+clean(title)+'</h2><button class="close" data-action="close" aria-label="Close">'+icon('close')+'</button></div>'+body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function setType(exercise) {
  const id=exercise[0];
  return {
    amount:id==='walk-floor'?'Minutes':id==='plank'||id==='treadmill'?'Seconds':id==='sprint'?'Meters':'Reps',
    canWeight:!['sprint','plank','jump','throw','vertical','treadmill'].includes(id)&&!unweightedAlternatives.has(id)
  };
}
function lastWorkout(exercise,canCopy) {
  const {amount}=setType(exercise);
  const previous=lastSets(exercise[0]).filter(set=>set?.done&&(set.amount||set.weight));
  if (!previous.length) return '';
  const label=previous.map(set=>[set.weight?clean(set.weight)+' lb':'',set.amount?clean(set.amount)+' '+amount.toLowerCase():''].filter(Boolean).join(' × ')).join(' · ');
  return '<div class="last-workout"><div><strong>Last workout</strong><p>'+label+'</p></div>'+
    (canCopy?'<button class="secondary" data-action="copy-last">'+icon('repeat')+'Use last sets</button>':'')+'</div>';
}
function setEditor(exercise) {
  const [id,,,total]=exercise;
  const space=availableSetSpace(state.active,id);
  if (id==='treadmill') {
    return space||treadmillEntry(state.active) ? treadmillEditor(exercise) :
      '<p class="cue">Your walking time is already recorded under the substitute exercise.</p>';
  }
  const {amount,canWeight}=setType(exercise);
  const tracked=state.active.sets[id]??[];
  const suggestion=weightSuggestion(state.history,exercise);
  return '<div class="set-editor" data-set-editor="'+id+'">'+
    (suggestion?'<div class="weight-guide"><strong>Starting weight</strong><p>'+suggestion.message+'</p><div class="working-weight"><label>Working weight (lb)<input type="number" min="0" max="9999" step="any" inputmode="decimal" data-working-weight '+(suggestion.weight===null?'placeholder="Enter weight"':'value="'+suggestion.weight+'"')+'></label><button class="secondary" data-action="apply-weight">Fill blank weights</button></div></div>':'')+lastWorkout(exercise,true)+
    '<p class="modal-meta">Record '+amount.toLowerCase()+((exercise[5].includes('each'))?' per side':'')+(canWeight?' and optional weight in pounds':'')+'.</p><div class="set-list">'+
    Array.from({length:total},(_,index)=>{
      const n=index+1;
      const set=tracked[index];
      return '<div class="set-row"><strong>Set '+n+'</strong><label>'+amount+'<input data-set="'+index+'" data-field="amount" type="number" min="0" max="999" inputmode="'+(id==='walk-floor'?'decimal':'numeric')+'"'+(id==='walk-floor'?' step="any"':'')+' placeholder="'+exercise[4]+'" value="'+clean(set?.amount)+'"></label>'+
        (canWeight?'<label>Weight (lb)<input data-set="'+index+'" data-field="weight" type="number" min="0" max="9999" step="any" inputmode="decimal" placeholder="—" value="'+clean(set?.weight)+'"></label>':'')+
        '<button class="set-check" data-log="'+index+'" aria-label="'+(set?.done?'Unsave set ':'Save set ')+n+'" aria-pressed="'+!!set?.done+'"'+(!set?.done&&!space?' disabled':'')+'>'+icon('check')+'<span>'+(set?.done?'Saved':'Save set')+'</span></button></div>';
    }).join('')+'</div>'+comparisonRows(exercise,lastSets(id),tracked)+(canWeight?effortControls(id):'')+'</div>';
}
function openExercise(id,demoOnly=false,swapIndex=null) {
  const activeIndex=state.active ? sessionDay(state.active).exercises.findIndex(exercise=>exercise[0]===id) : -1;
  const activeExercise=activeIndex<0 ? null : sessionDay(state.active).exercises[activeIndex];
  const exercise=swapIndex!==null ? sessionVariants(state.active,swapIndex).find(item=>item[0]===id) :
    activeExercise??trainingDays()[dayIndex].exercises.find(item=>item[0]===id)??allExerciseDefinitions(state).get(id);
  if (!exercise) return;
  currentExercise=id;
  const mine=!demoOnly&&Boolean(activeExercise);
  modal(exercise[1],'<div class="exercise-meta"><p class="modal-meta">'+clean(exercise[2])+' · '+exerciseDose(exercise)+'</p>'+
    '<button class="quiet favorite-button" aria-pressed="'+isFavorite(id)+'" data-action="favorite">'+icon('heart')+'Favorite</button></div>'+
    (mine?'<div class="exercise-shortcuts"><button class="primary log-shortcut" data-action="jump-to-sets">'+icon('check')+(id==='treadmill'?'Open timer':'Log sets')+'</button>'+substitutionButton(state.active,activeIndex)+'</div>':'')+exerciseVisual(exercise)+
    (exercise[6]?'<h3>How to do it</h3><p class="cue">'+clean(exercise[6])+'</p>':'')+
    (mine?'<h3 id="log-heading" tabindex="-1">'+(id==='treadmill'?'Treadmill time':'Log your sets')+'</h3>'+setEditor(exercise)+
      (id==='treadmill'?'':'<div class="modal-rest"><span>'+icon('clock')+' <strong data-rest>'+clock(restEnd?restEnd-Date.now()+999:0)+'</strong></span><button class="secondary" data-rest-seconds="'+(id==='sprint'?90:60)+'">Start '+(id==='sprint'?90:60)+'s rest</button><button class="quiet" data-action="stop-rest">Reset</button></div>'):id==='treadmill'?'':lastWorkout(exercise,false))+
    (swapIndex===null?'<button class="primary wide" data-action="close">'+(demoOnly?'Back to workout':'Done')+'</button>':
      '<div class="exercise-shortcuts"><button class="primary" data-replace-slot="'+swapIndex+'" data-swap="'+id+'">'+
      (baseSessionDay(state.active).exercises[swapIndex][0]===id?'Restore original':'Use this exercise')+'</button>'+
      '<button class="quiet" data-swap-slot="'+swapIndex+'">Back to substitutes</button></div>'));
  refreshTreadmill();
}
function record(id,index) {
  const sets=state.active.sets[id]??=[];
  return sets[index]??={amount:'',weight:'',done:false};
}
function saveDraft(event) {
  const input=event.target;
  if (input.hasAttribute('data-treadmill-distance')) { treadmillInput(input); return; }
  const id=input.closest('[data-set-editor]')?.dataset.setEditor;
  const {set,field}=input.dataset;
  if (!id||set===undefined||!state.active||!input.validity.valid) return;
  record(id,Number(set))[field]=input.value;
  persist();
}
function copyLast(button) {
  const editor=button.closest('[data-set-editor]');
  const id=editor.dataset.setEditor;
  const previous=lastSets(id);
  let copied=false;
  editor.querySelectorAll('[data-set]').forEach(input=>{
    const {set,field}=input.dataset;
    const index=Number(set);
    const last=previous[index];
    if (input.value || !last?.done || !last[field] || state.active.sets[id]?.[index]?.done) return;
    input.value=last[field];
    if (input.validity.valid) {
      record(id,index)[field]=input.value;
      copied=true;
    }
  });
  if (copied) persist();
  button.textContent=copied?'Sets copied':'No blank fields';
}
function setRest(end) {
  restEnd=end;
  if (state.active) {
    state.active.restUntil=end;
    persist();
  }
  tick();
}
function animate(button) {
  if (button.getAttribute('aria-pressed')==='true') { stopDemo(button); return; }
  button.setAttribute('aria-pressed','true');
  button.innerHTML=icon('pause')+'Pause demo';
  const start=performance.now();
  const id=currentExercise;
  function frame(now) {
    const demo=document.querySelector('#demo');
    if (!dialog.open||!demo) return;
    const phase=((now-start)%4200)/4200;
    const movement=['sprint','throw','jump','vertical'].includes(id) ? Math.min(phase*1.45,1) : (1-Math.cos(phase*Math.PI*2))/2;
    demo.innerHTML=drawing(id,movement,true);
    animation=requestAnimationFrame(frame);
  }
  animation=requestAnimationFrame(frame);
}
function stopDemo(button) {
  cancelAnimationFrame(animation);
  button.setAttribute('aria-pressed','false');
  button.innerHTML=icon('play')+'Play demo';
}
function checkout() {
  const s=state.active;
  pauseTreadmill();
  const c=counts(s);
  const pendingTime=pendingTreadmillSeconds(s);
  modal('Finish workout','<p class="cue">'+sessionDay(s).name+' · '+c.done+' of '+c.total+' sets saved · '+clock(Date.now()-s.start)+'</p>'+
    (pendingTime?'<p class="modal-meta">Treadmill time '+clock(pendingTime*1000)+' will be included when you save this workout.</p>':'')+
    (c.done+(pendingTime?1:0)<c.total?'<p class="modal-meta">You can save this as a partial workout or return and log more sets.</p>':'')+
    trainerFeedbackField()+'<label class="notes">Session notes <span>(optional)</span><textarea id="session-notes" maxlength="500" placeholder="How did the workout feel?"></textarea></label>'+
    '<button class="primary wide" data-action="finish">'+icon('check')+'Save workout</button><button class="quiet wide" data-action="close">Keep training</button>');
}
function showSession(index) {
  const s=state.history[index];
  const c=counts(s);
  const formatted=sessionLogExercises(s).map(e=>{
    const logged=(s.sets[e[0]]??[]).map((set,i)=>({set,i})).filter(({set})=>set?.done);
    if (!logged.length) return '';
    if (e[0]==='treadmill') {
      const set=logged[0].set;
      const pace=treadmillPace(set.amount,set.distance);
      return '<div class="logged"><strong>Treadmill walk</strong><p>'+clock(Number(set.amount)*1000)+' walked'+(set.distance?' · '+clean(set.distance)+' miles':'')+(pace?' · '+pace:'')+'</p></div>';
    }
    const unit=e[0]==='plank'?' sec':e[0]==='sprint'?' m':' reps';
    return '<div class="logged"><strong>'+clean(e[1])+'</strong><ul>'+logged.map(({set,i})=>'<li>Set '+(i+1)+(set.amount!==''?' · '+clean(set.amount)+unit:' · Completed')+(set.weight!==''?' · '+clean(set.weight)+' lb':'')+'</li>').join('')+'</ul></div>';
  }).join('');
  modal(sessionDay(s).name,'<p class="modal-meta">'+dateFormat.format(s.start)+' · '+timeFormat.format(s.start)+' to '+timeFormat.format(s.end)+'</p><p>'+c.done+' of '+c.total+' sets · '+Math.floor((s.end-s.start)/60000)+' min</p>'+
    (s.rating?'<p>Workout felt '+sessionRatings[s.rating].toLowerCase()+'.</p>':'')+(formatted||'<p class="muted">No sets were logged.</p>')+(s.notes?'<h3>Session notes</h3><p class="saved-notes">'+clean(s.notes)+'</p>':''));
}
function exportCsv() {
  const rows=[['Workout','Check-in','Check-out','Exercise','Set','Reps / seconds / meters','Weight (lb)','Notes','Treadmill distance (mi)']];
  state.history.forEach(s=>{
    const base=[sessionDay(s).name,new Date(s.start).toISOString(),new Date(s.end).toISOString()];
    const entries=sessionLogExercises(s).flatMap(e=>(s.sets[e[0]]??[]).flatMap((set,i)=>set?.done?[[...base,e[1],i+1,set.amount,set.weight,s.notes,set.distance??'']]:[]));
    rows.push(...(entries.length?entries:[[...base,'','','','',s.notes,'']]));
  });
  const csv=rows.map(row=>row.map(value=>'"'+String(value??'').replace(/^[=+@\-\t\r]/,'\'$&').replace(/"/g,'""')+'"').join(',')).join('\r\n');
  downloadFile(csv,'text/csv;charset=utf-8','crease-strength-workouts.csv');
}
function downloadFile(content,type,name) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a');
  a.href=url; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function tick() {
  if (state.active) document.querySelectorAll('[data-elapsed]').forEach(elapsed=>{elapsed.textContent=clock(Date.now()-state.active.start);});
  document.querySelectorAll('[data-rest]').forEach(rest=>{rest.textContent=clock(restEnd?restEnd-Date.now()+999:0);});
  if (restEnd&&Date.now()>=restEnd) { restEnd=0; toast('Rest complete.'); }
  refreshTreadmill();
}
screen.addEventListener('input', event=>{
  if (event.target.id==='query') {
    query=event.target.value;
    document.querySelector('#library-results').innerHTML=libraryResults();
  }
});
screen.addEventListener('input', saveDraft);
dialog.addEventListener('input', saveDraft);
screen.addEventListener('toggle',event=>{
  if (event.target.hasAttribute('data-warmup')&&state.active) {
    const details=event.target;
    // Initial programmatic opening needs no persisted preference.
    if (details.open&&!state.active.warmupDismissed) return;
    state.active.warmupOpen=details.open;
    state.active.warmupDismissed=!details.open;
    persist();
  }
},true);
screen.addEventListener('change',event=>{
  const input=event.target;
  if (input.dataset.warmupStep!==undefined&&state.active) {
    const checks=new Set(state.active.warmup??[]);
    const step=Number(input.dataset.warmupStep);
    if (input.checked) checks.add(step);
    else checks.delete(step);
    state.active.warmup=[...checks];
    const total=input.closest('details').querySelector('summary span');
    total.textContent=checks.size+' / '+warmupItems.length;
    persist();
    return;
  }
  if (event.target.id!=='trend-exercise') return;
  trendExercise=event.target.value;
  screen.querySelector('#exercise-trends').outerHTML=trendsCard();
  screen.querySelector('#trend-exercise').focus({preventScroll:true});
});
dialog.addEventListener('submit',event=>{
  if (event.target.id==='trainer-form') {
    event.preventDefault();
    submitTrainerProfile(event.target);
    return;
  }
  if (event.target.id==='sync-form') {
    event.preventDefault();
    pairSync(new FormData(event.target).get('key').trim());
    return;
  }
  if (event.target.id==='cardio-settings-form') {
    event.preventDefault();
    saveTreadmillSettings(event.target);
    return;
  }
  if (event.target.id==='training-exercise-form') {
    event.preventDefault();
    submitTrainingExercise(event.target);
    return;
  }
  if (event.target.id!=='match-form') return;
  event.preventDefault();
  const data=new FormData(event.target);
  const date=data.get('date');
  const sport=data.get('sport')==='pickleball'?'pickleball':'cricket';
  const title=data.get('title').trim()||(sport==='pickleball'?'Pickleball session':'Cricket match');
  if (!validDateKey(date)) return;
  state.matches??=[];
  if (!state.matches.some(match=>match.date===date&&match.title===title&&sportName(match)===sportName({sport}))) state.matches.push({date,title,sport});
  persist(); render(); showMatches();
});
dialog.addEventListener('change',event=>{
  if (event.target.id==='backup-file') restoreFile(event.target);
  if (event.target.id==='training-exercise-picker') syncSchedulePicker(event.target);
});
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>{
  cancelAnimationFrame(animation);
  dialog.querySelector('#video-frame')?.replaceChildren();
});
document.addEventListener('click', async event=>{
  const button=event.target.closest('button');
  if (!button) return;
  const d=button.dataset;
  if (d.todayDay!==undefined || d.expressDay!==undefined) {
    if (state.active) return;
    dayIndex=Number(d.todayDay??d.expressDay);
    startWorkout(d.expressDay!==undefined?'express':'full');
    return;
  }
  if (d.quickSet!==undefined) {
    const save=screen.querySelector('[data-log="'+d.quickSet+'"]');
    if (save) {
      const row=save.closest('.set-row');
      const input=row.querySelector('input[data-field="amount"]');
      if (!input.value) { input.focus(); return; }
      save.click();
    }
    return;
  }
  if (d.autoRest!==undefined) { state.automaticRestSeconds=Number(d.autoRest); persist(); render(); return; }
  if (d.readiness) {
    state.trainerReadiness={date:dateKey(new Date()),level:d.readiness};
    persist(); render();
    screen.querySelector('[data-readiness="'+d.readiness+'"]')?.focus({preventScroll:true});
    return;
  }
  if (d.view) { view=d.view; render(true); return; }
  if (d.day!==undefined) { dayIndex=Number(d.day); render(); screen.querySelector('[data-day="'+dayIndex+'"]').focus({preventScroll:true}); return; }
  if (d.exercise) { openExercise(d.exercise,d.demoOnly==='true'); return; }
  if (d.visual) { switchVisual(d.visual); return; }
  if (d.scheduleAdd!==undefined) { openTrainingSchedule(Number(d.scheduleAdd)); return; }
  if (d.scheduleEdit) { openTrainingSchedule(Number(d.scheduleDay),d.scheduleEdit); return; }
  if (d.scheduleRemove) {
    const day=Number(d.scheduleDay);
    state.trainingAdditions[day]=scheduledAdditions(state,day).filter(exercise=>exercise[0]!==d.scheduleRemove);
    persist(); render(); openTrainingSchedule(day); return;
  }
  if (d.trend) {
    trendMetric=d.trend;
    screen.querySelector('#exercise-trends').outerHTML=trendsCard();
    screen.querySelector('[data-trend="'+trendMetric+'"]')?.focus({preventScroll:true});
    return;
  }
  if (d.removeMatch!==undefined) {
    state.matches.splice(Number(d.removeMatch),1);
    persist(); render(); showMatches(); return;
  }
  if (d.previewSwap && state.active) {
    const index=Number(d.previewSlot);
    if (baseSessionDay(state.active).exercises[index] && sessionVariants(state.active,index).some(exercise=>exercise[0]===d.previewSwap)) {
      openExercise(d.previewSwap,true,index);
      dialog.querySelector('.visual-switch button')?.focus?.();
    }
    return;
  }
  if (d.swapSlot!==undefined && state.active) {
    showSwap(Number(d.swapSlot));
    return;
  }
  if (d.replaceSlot!==undefined && state.active) {
    const session=state.active;
    const index=Number(d.replaceSlot);
    const current=sessionDay(session).exercises[index];
    if (!current) return;
    const options=sessionVariants(session,index);
    const replacement=options.find(exercise=>exercise[0]===d.swap);
    if (!replacement || replacement[0]===current[0]) return;
    if (current[0]==='treadmill') pauseTreadmill();
    session.swaps??={};
    if (replacement[0]===options[0][0]) delete session.swaps[index];
    else session.swaps[index]=replacement[0];
    session.cursor=index;
    view='workout';
    persist();
    render(true);
    openExercise(replacement[0],true);
    dialog.querySelector('.visual-switch button')?.focus?.();
    return;
  }
  if (d.effort && state.active) {
    const id=button.closest('[data-set-editor]').dataset.setEditor;
    state.active.effort??={};
    if (state.active.effort[id]===d.effort) delete state.active.effort[id];
    else state.active.effort[id]=d.effort;
    persist();
    button.closest('.filters').querySelectorAll('[data-effort]').forEach(option=>option.setAttribute('aria-pressed',String(option.dataset.effort===state.active.effort[id])));
    return;
  }
  if (d.filter!==undefined) { libraryFilter=Number(d.filter); render(); screen.querySelector('[data-filter="'+libraryFilter+'"]').focus({preventScroll:true}); return; }
  if (d.restSeconds) { setRest(Date.now()+Number(d.restSeconds)*1000); return; }
  if (d.workoutStep!==undefined && state.active) {
    const cursor=Number(d.workoutStep);
    const exercises=sessionDay(state.active).exercises;
    if (!exercises[cursor]) return;
    if (exercises[cursor][0]!=='treadmill' && state.active.treadmillTimer?.since!=null) pauseTreadmill();
    state.active.cursor=cursor;
    persist();
    render(true);
    screen.querySelector('#workout-exercise')?.focus({preventScroll:true});
    return;
  }
  if (d.week) {
    weekOffset=Math.min(0,weekOffset+Number(d.week));
    historyDate=null;
    render();
    (screen.querySelector('[data-week="'+d.week+'"]:not(:disabled)')??screen.querySelector('[data-week="-1"]'))?.focus({preventScroll:true});
    return;
  }
  if (d.historyDate) {
    const selected=Number(d.historyDate);
    historyDate=historyDate===selected?null:selected;
    render();
    screen.querySelector('[data-history-date="'+selected+'"]')?.focus({preventScroll:true});
    return;
  }
  if (d.session!==undefined) { showSession(Number(d.session)); return; }
  if (d.log!==undefined && state.active) {
    const editor=button.closest('[data-set-editor]');
    const index=Number(d.log);
    const invalid=button.closest('.set-row').querySelector('input:invalid');
    if (invalid) { invalid.reportValidity(); return; }
    const id=editor.dataset.setEditor;
    const set=record(id,index);
    if (!set.done && !availableSetSpace(state.active,id)) return;
    if (!set.done && id==='walk-floor' && Number(set.amount)<=0) {
      toast('Enter your walking time in minutes.');
      button.closest('.set-row').querySelector('[data-field="amount"]')?.focus();
      return;
    }
    set.done=!set.done;
    if (set.done&&state.automaticRestSeconds) {
      restEnd=Date.now()+state.automaticRestSeconds*1000;
      state.active.restUntil=restEnd;
    }
    persist();
    if (dialog.open) {
      button.setAttribute('aria-pressed',String(set.done));
      button.setAttribute('aria-label',(set.done?'Unsave set ':'Save set ')+(index+1));
      button.querySelector('span').textContent=set.done?'Saved':'Save set';
      render();
    } else {
      render();
      screen.querySelector('[data-log="'+index+'"]')?.focus({preventScroll:true});
    }
    return;
  }
  switch(d.action) {
    case 'install':
      if (installed) { await installed.prompt(); installed=null; break; }
      modal('Install Crease Strength','<p class="cue">On your iPhone, open this site in Safari and tap <b>Share</b>. Choose <b>Add to Home Screen</b>, enable <b>Open as Web App</b> if shown, and tap <b>Add</b>.</p><p class="cue">Open the home-screen icon before your first workout so your sessions stay together.</p>');
      break;
    case 'treadmill-settings': showTreadmillSettings(); break;
    case 'trainer-profile': showTrainerProfile(); break;
    case 'checkin': startWorkout('full'); break;
    case 'resume': view='workout'; render(true); break;
    case 'checkout': checkout(); break;
    case 'finish':
      if (!state.active) break;
      {
        const elapsed=pendingTreadmillSeconds(state.active);
        if (elapsed) saveTreadmillTime(elapsed);
        const {version,day,start,sets,swaps,effort,additions,treadmillTargetMinutes,mode}=state.active;
        state.history.unshift({version,day,start,sets,swaps,effort,additions,treadmillTargetMinutes,mode,end:Date.now(),rating:dialog.querySelector('#session-rating').value||undefined,notes:dialog.querySelector('#session-notes').value.trim()});
      }
      state.active=null; restEnd=0; historyDate=null; weekOffset=0;
      persist(); dialog.close(); view='history'; render(true); showWorkoutRecap(state.history[0]); toast('Workout saved.'); break;
    case 'close': dialog.close(); render(); screen.querySelector('[data-exercise="'+currentExercise+'"]')?.focus({preventScroll:true}); break;
    case 'animate': animate(button); break;
    case 'pose':
      stopDemo(dialog.querySelector('[data-action="animate"]'));
      dialog.querySelector('#demo').innerHTML=drawing(currentExercise,Number(d.phase),true);
      break;
    case 'favorite': {
      const favorites=new Set(state.favorites??[]);
      if (favorites.has(currentExercise)) favorites.delete(currentExercise);
      else favorites.add(currentExercise);
      state.favorites=[...favorites];
      persist();
      button.setAttribute('aria-pressed',String(favorites.has(currentExercise)));
      render();
      break;
    }
    case 'jump-to-sets': {
      const heading=dialog.querySelector('#log-heading');
      heading.scrollIntoView({block:'start'});
      heading.focus({preventScroll:true});
      break;
    }
    case 'copy-last': if (state.active) copyLast(button); break;
    case 'treadmill-toggle':
    case 'treadmill-save':
    case 'treadmill-manual': treadmillAction(button); break;
    case 'apply-weight': {
      if (!state.active) break;
      const editor=button.closest('[data-set-editor]');
      const id=editor.dataset.setEditor;
      const weight=editor.querySelector('[data-working-weight]');
      if (!weight.value || !weight.reportValidity()) { weight.focus(); break; }
      let filled=false;
      editor.querySelectorAll('[data-field="weight"]').forEach(input=>{
        const index=Number(input.dataset.set);
        if (input.value||state.active.sets[id]?.[index]?.done) return;
        input.value=weight.value;
        record(id,index).weight=input.value;
        filled=true;
      });
      if (filled) persist();
      toast(filled?'Working weight filled in.':'No blank weights to fill.');
      break;
    }
    case 'matches': showMatches(); break;
    case 'sync': showSync(); break;
    case 'sync-now': runSync(); break;
    case 'sync-merge': runSync(true); break;
    case 'sync-disconnect': disconnectSync(); break;
    case 'backup': showBackup(); break;
    case 'backup-download': backupDownload(); break;
    case 'clear-date': historyDate=null; render(); break;
    case 'stop-rest': setRest(0); break;
    case 'export': exportCsv(); break;
  }
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault(); installed=event;});
window.addEventListener('storage',event=>{
  if (event.key!==storageKey||!event.newValue) return;
  try {
    state=JSON.parse(event.newValue);
    restEnd=state.active?.restUntil>Date.now()?state.active.restUntil:0;
    if (view==='workout'&&!state.active) view='training';
    if (dialog.open) dialog.close();
    render();
  } catch {}
});
setInterval(tick,300);
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
