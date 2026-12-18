const paths = {
  utensils:'<path d="M4 3v6a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V3M8 3v18m12 0V3c-3 2-4 5-4 9h4"/>',
  camera:'<path d="M8 5l2-2h4l2 2h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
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
upgradeActivePlan(state.active);
function trainingDays() {
  return planetFitnessDays.map((_,index)=>index===state.active?.day?sessionDay(state.active):scheduledDay(state,index));
}
function exerciseCatalog() {
  const catalog=new Map();
  const programs=[planetFitnessDays.map((_,index)=>scheduledDay(state,index)),trainingDays()];
  programs.forEach(days=>days.forEach((day,index)=>day.exercises.flatMap(exercise=>plannedOptions(exercise,index)).forEach(exercise=>{
    const entry=catalog.get(exercise[0]);
    if (entry) entry.days.add(index);
    else catalog.set(exercise[0],{exercise,days:new Set([index])});
  })));
  for (const exercise of allExerciseDefinitions(state).values()) {
    if (!catalog.has(exercise[0])) catalog.set(exercise[0],{exercise,days:new Set()});
  }
  return [...catalog.values()];
}
let dayIndex = state.active?.day ?? 0;
let view = state.active ? 'workout' : 'training';
let currentExercise = '';
let currentExerciseVideo;
let homeDate=null;
let timerAudio;
let treadmillAlerted=false;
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
  try { localStorage.setItem(storageKey,JSON.stringify(state)); }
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
  const seconds=Math.max(0,Math.floor(ms/1000));
  const hours=Math.floor(seconds/3600);
  const minutes=Math.floor(seconds/60)%60;
  return (hours?hours+':':'')+String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
function counts(session) {
  const list=baseSessionDay(session).exercises;
  const done=list.map((_,index)=>sessionSlotDone(session,index));
  return {total:list.reduce((n,e,i)=>n+(session.skipped?.includes(i)?done[i]:e[3]),0),done:done.reduce((n,value)=>n+value,0)};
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
  if (exercise[8]?.photo) return '<span class="thumb has-photo"><img src="'+clean(exercise[8].photo)+'" alt="" loading="lazy" referrerpolicy="no-referrer"></span>';
  if (exerciseStills.has(exercise[0])) return '<span class="thumb has-photo exercise-still-thumb"><img src="./media/exercise/'+exercise[0]+'.webp" alt="" loading="lazy"></span>';
  if (!poses[exercise[0]] && !equipmentGuide[exercise[0]]) return '<span class="thumb custom-thumb" aria-hidden="true">'+icon('training')+'</span>';
  const photoKey=equipmentGuide[exercise[0]]?.[0];
  if (photoKey) return '<span class="thumb has-photo"><img src="./media/equipment/'+photoKey+'.webp" alt="" loading="lazy"></span>';
  return '<span class="thumb" aria-hidden="true">'+drawing(exercise[0],.24)+'</span>';
}
function exerciseVideo(exercise) {
  return exerciseVideos[exercise[0]]??(exercise[8]?.video?{id:exercise[8].video,title:exercise[1]}:null);
}
function exerciseVisual(exercise) {
  const id=exercise[0];
  const guide=equipmentGuide[id];
  const video=exerciseVideo(exercise);
  const demo=poses[id]?'<div class="demo" id="demo" role="img" aria-label="'+exercise[1]+' movement demonstration">'+drawing(id,0,true)+'</div>'+
    '<div class="demo-actions"><button class="secondary" data-action="animate" aria-pressed="false">'+icon('play')+'Play demo</button><button class="quiet" data-action="pose" data-phase="0">Start pose</button><button class="quiet" data-action="pose" data-phase="1">Finish pose</button></div>':'';
  const floor=floorGuide[id]?'<p class="equipment-location">'+floorGuide[id]+'</p>':'';
  if (!guide&&!video&&!exercise[8]?.photo) return floor+demo;
  const panels=[];
  if (exercise[8]?.photo) panels.push(['photo-pane','Exercise photo','<figure class="equipment-photo exercise-still"><img src="'+clean(exercise[8].photo)+'" alt="'+clean(exercise[1])+'" referrerpolicy="no-referrer"></figure>']);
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
  const video=currentExerciseVideo;
  if (!video) return;
  const frame=document.createElement('iframe');
  frame.title=video.title;
  frame.src='https://www.youtube-nocookie.com/embed/'+video.id+'?playsinline=1&rel=0'+(video.start?'&start='+video.start:'');
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen=true;
  frameHost.append(frame);
}
function activityDuration(ms) {
  const minutes=Math.max(0,Math.floor(ms/60000));
  if (minutes<60) return minutes+' min';
  return Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')+' h';
}
function activityTotals(sessions,matches) {
  return {
    gym:sessions.reduce((total,session)=>total+Math.max(0,session.end-session.start),0),
    sport:matches.reduce((total,match)=>total+(Number(match.minutes)||0)*60000,0)
  };
}
function activityCalendar(home=false) {
  const dates=weekDays(home?0:weekOffset);
  const dayFormat=new Intl.DateTimeFormat(undefined,{weekday:'short'});
  const today=dateKey(new Date());
  const selected=home?(homeDate??dates.find(date=>dateKey(date)===today)?.getTime()):historyDate;
  const matches=state.matches??[];
  const from=dateKey(dates[0]), until=dateKey(dates[7]);
  const weekMatches=matches.filter(match=>match.date>=from&&match.date<until);
  const weekSessions=sessionsBetween(dates[0],dates[7]);
  const allWeekEvents=activityEventList().filter(event=>event.date>=from&&event.date<until);
  const totals=activityTotals(weekSessions,weekMatches);
  const loggedSets=home?weekSessions.reduce((total,session)=>total+counts(session).done,0):0;
  const selectedIndex=dates.findIndex(date=>+date===selected);
  const selectedMatches=selectedIndex<0?[]:matches.filter(match=>match.date===dateKey(dates[selectedIndex]));
  const selectedSessions=selectedIndex<0||selectedIndex>6?[]:sessionsBetween(dates[selectedIndex],dates[selectedIndex+1]);
  const selectedPlanned=selectedIndex<0?[]:allWeekEvents.filter(e=>e.date===dateKey(dates[selectedIndex])&&e.kind==='gym');
  return '<section class="panel activity weekly-overview'+(home?' training-week':'')+'"><div class="section-title"><div><h2>'+(home?'This week':'Weekly activity')+'</h2><p>'+
    dateFormat.format(dates[0])+' – '+dateFormat.format(dates[6])+'</p></div>'+
    (home?'<button class="quiet" data-action="matches">'+icon('calendar')+'<span>Full calendar</span></button>':
      '<div class="week-nav"><button class="quiet" data-week="-1" aria-label="Previous week">Prev</button><button class="quiet" data-week="1" aria-label="Next week" '+(weekOffset===0?'disabled':'')+'>Next</button></div>')+'</div>'+
    '<div class="activity-days">'+dates.slice(0,7).map((date,i)=>{
      const sessions=sessionsBetween(date,dates[i+1]);
      const events=weekMatches.filter(match=>match.date===dateKey(date));
      const plannedGym=allWeekEvents.some(e=>e.date===dateKey(date)&&e.kind==='gym');
      const live=state.active&&dateKey(new Date(state.active.start))===dateKey(date);
      return '<button class="activity-day'+(sessions.length||live||plannedGym?' has-workout':'')+(events.length?' has-match':'')+'" '+(home?'data-home-date':'data-history-date')+'="'+(+date)+
        '" aria-pressed="'+(selected===+date)+'" aria-label="'+dateFormat.format(date)+(sessions.length||live?', gym activity':'')+(plannedGym?', scheduled gym':'')+(events.length?', '+events.map(sportName).join(', '):'')+'"'+
        (today===dateKey(date)?' aria-current="date"':'')+'><span>'+dayFormat.format(date)+'</span><strong>'+date.getDate()+'</strong><span class="day-markers" aria-hidden="true">'+
        (sessions.length||live?'<i class="day-gym"></i>':plannedGym?'<i class="day-gym day-planned"></i>':'')+(events.some(e=>!e.sport||e.sport==='cricket')?'<i class="day-cricket"></i>':'')+
        (events.some(e=>e.sport==='pickleball')?'<i class="day-pickleball"></i>':'')+(events.some(e=>e.sport&&!['pickleball','cricket'].includes(e.sport))?'<i class="day-other"></i>':'')+'</span></button>';
    }).join('')+'</div>'+
    '<div class="week-legend"><span><i class="day-gym"></i>Gym</span><span><i class="day-cricket"></i>Cricket</span><span><i class="day-pickleball"></i>Pickleball</span><span><i class="day-other"></i>Other</span><span><i class="day-gym day-planned"></i>Planned gym</span></div>'+
    (selectedIndex>=0?'<div class="week-selection'+(!selectedSessions.length&&!selectedMatches.length&&!selectedPlanned.length?' week-selection-empty':'')+'"><strong>'+dateFormat.format(dates[selectedIndex])+'</strong>'+
      (selectedSessions.length||selectedMatches.length||selectedPlanned.length?
        '<ul>'+selectedSessions.map(s=>'<li>'+clean(sessionDay(s).short)+' · '+activityDuration(s.end-s.start)+'</li>').join('')+
        selectedPlanned.map(event=>'<li>'+clean(event.title)+' · Scheduled'+(event.time?' · '+formatActivityTime(event.time):'')+'</li>').join('')+
        selectedMatches.map(match=>'<li>'+sportName(match)+' · '+clean(match.title)+(match.minutes?' · '+activityDuration(match.minutes*60000):' · Scheduled')+'</li>').join('')+'</ul>':
        '<p class="muted">'+(state.active&&dateKey(new Date(state.active.start))===dateKey(dates[selectedIndex])?'Workout in progress':'No activity logged')+'</p>')+'</div>':'')+
    '<div class="week-totals"><div><span>Total activity</span><strong>'+activityDuration(totals.gym+totals.sport)+'</strong></div>'+
    '<div><span>Gym</span><strong>'+activityDuration(totals.gym)+'</strong></div><div><span>Sports played</span><strong>'+activityDuration(totals.sport)+'</strong></div></div>'+
    (home?'<div class="week-log"><span>'+weekSessions.length+' workouts · '+loggedSets+' sets</span>'+
      '<button class="quiet" data-view="history">View progress</button></div>':'')+'</section>';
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
  const featureDay=active?sessionDay(active):day;
  const featureIndex=active?.day??dayIndex;
  const dayButtons=days.map((item,index)=>
    '<button class="program-choice" data-day="'+index+'" aria-pressed="'+(index===dayIndex)+'">'+
    '<span class="program-choice-icon">'+icon(item.icon)+'</span>'+
    '<span><small>'+(index===customDayIndex?'Flexible':'Day '+(index+1))+'</small><strong>'+clean(item.short)+'</strong><span class="program-focus">'+clean(item.focus)+'</span></span>'+
    (active?.day===index?'<span class="live-dot" aria-label="Active workout"></span>':'')+'</button>').join('');
  return '<div class="training-dashboard">'+
    '<header class="training-heading"><h1>Training</h1><a class="training-date" href="#training-week" title="View this week’s activity">'+icon('calendar')+
    '<span>'+clean(new Intl.DateTimeFormat(undefined,{weekday:'short',month:'long',day:'numeric'}).format(new Date()))+'</span></a></header>'+
    '<div class="training-lead"><section class="training-feature" aria-labelledby="featured-workout">'+
      '<div class="feature-copy"><p class="feature-kicker">'+(active?'<span class="feature-live"></span> Workout in progress':featureIndex===customDayIndex?'Your routine':'Planet Fitness · Day '+(featureIndex+1))+'</p>'+
      '<h2 id="featured-workout">'+clean(featureDay.name)+'</h2>'+
      '<div class="feature-meta"><span>'+icon('training')+featureDay.exercises.length+' exercises</span>'+
      (active?'<span>'+icon('clock')+'<span data-elapsed>'+clock(Date.now()-active.start)+'</span></span>':'')+'</div>'+
      '<div class="feature-actions"><button class="primary" data-action="'+(active?'resume':'checkin')+'">'+icon('play')+(active?'Resume workout':featureIndex===customDayIndex?'Start custom workout':'Start full workout')+'</button>'+
      (!active&&dayIndex===customDayIndex?'<button class="quiet feature-quick" data-schedule-add="'+dayIndex+'">Build custom plan</button>':!active?'<button class="quiet feature-quick" data-express-day="'+dayIndex+'">Quick workout · 30 min</button>':active.mode==='express'?'<button class="quiet feature-quick" data-action="expand-workout">Switch to full workout</button>':'')+'</div></div></section>'+
      '<div class="training-calendar" id="training-week">'+activityCalendar(true)+'</div></div>'+
    '<div class="training-body"><section class="training-plan" aria-labelledby="training-plan-title"><header class="training-section-title">'+
      '<h2 id="training-plan-title">Workout plan</h2>'+
      (active&&active.version!==programVersion?'<span>Earlier plan in progress</span>':'')+'</header>'+
      '<div class="program-choices" role="group" aria-label="Training days">'+dayButtons+'</div>'+
      '<div class="plan-list-heading"><div><h3>'+clean(day.name)+'</h3><p class="muted">'+
      (mine?setCount.done+' of '+setCount.total+' sets saved':day.exercises.length+' exercises')+'</p></div>'+
      '<div class="plan-controls"><button class="quiet" data-calendar-plan="'+dayIndex+'">Schedule</button><button class="quiet" data-edit-plan="'+dayIndex+'">Edit day</button>'+
      '<button class="primary add-exercise-button" data-schedule-add="'+dayIndex+'"'+(mine?' data-workout-start="'+active.start+'"':'')+'>'+icon('plus')+'Add exercise</button></div></div>'+
      (day.muscles?'<ul class="muscle-coverage" aria-label="Muscles trained">'+day.muscles.map(muscle=>'<li>'+muscle+'</li>').join('')+'</ul>':'')+
      (mine?'<progress class="session-progress" max="'+Math.max(1,setCount.total)+'" value="'+setCount.done+'" aria-label="Workout sets completed"></progress>':'')+
      '<div class="exercise-list">'+(day.exercises.length?day.exercises.map(exercise=>exerciseRow(exercise,mine)).join(''):'<div class="custom-empty"><span class="circle">'+icon('plus')+'</span><h3>Your workout, your way</h3><p>Choose any exercise, set your reps and sets, and save your own plan.</p><button class="primary" data-schedule-add="'+dayIndex+'">Add your first exercise</button></div>')+'</div></section>'+
    '<aside class="training-support" aria-label="Training tools">'+trainerCard()+
      '<section class="panel training-note"><div class="side-head"><span class="circle">'+icon('target')+'</span><h2>Session guide</h2></div><h3>'+day.tip+'</h3><p>'+day.guidance+'</p></section>'+
      restPanel()+matchCard()+'</aside></div>'+
    (active?'<div class="active-dock"><span><strong>'+clean(days[active.day].short)+'</strong><span data-elapsed>'+clock(Date.now()-active.start)+'</span></span><button class="primary" data-action="resume">'+icon('play')+'Resume workout</button></div>':'')+'</div>';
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
    '<div class="presets">'+[60,90,120].map(s=>'<button data-rest-seconds="'+s+'">'+(s/60)+' min</button>').join('')+'</div><button class="quiet" data-action="stop-rest">Reset timer</button>'+timerSettings()+'</section>';
}
function workout() {
  const session=state.active;
  if (!session) return training();
  const day=sessionDay(session);
  const cursor=session.cursor??0;
  const exercise=day.exercises[cursor];
  const count=counts(session);
  const skipped=session.skipped?.includes(cursor);
  const next=day.exercises.findIndex((_,index)=>index>cursor&&!session.skipped?.includes(index));
  const previous=day.exercises.findLastIndex((_,index)=>index<cursor&&!session.skipped?.includes(index));
  const saved=sessionSlotDone(session,cursor);
  const previousVariantSets=saved-savedSets(session,exercise[0]).length;
  return '<div class="workout-top"><button class="quiet" data-view="training">Back to plan</button><span class="workout-time">'+icon('clock')+'<span data-elapsed>'+clock(Date.now()-session.start)+'</span></span><button class="quiet" data-action="checkout">Finish workout</button></div>'+
    '<header class="workout-heading"><div><span class="eyebrow">'+(session.day===customDayIndex?'CUSTOM':'DAY '+(session.day+1))+' · '+(session.mode==='express'?'30-MINUTE PLAN':'FULL WORKOUT IN PROGRESS')+'</span><h1>'+day.name+'</h1></div><span class="workout-count"><strong>'+count.done+' / '+count.total+'</strong> sets saved</span></header>'+
    (session.mode==='express'?'<div class="panel expand-session"><p class="muted">Want to do the full plan? Your logged sets will be kept.</p><button class="secondary" data-action="expand-workout">Switch to full workout</button></div>':'')+'<progress class="session-progress" max="'+Math.max(1,count.total)+'" value="'+count.done+'" aria-label="Workout sets saved"></progress>'+workoutWarmup(session)+
    '<div class="guided-grid"><section class="panel exercise-workbench" aria-labelledby="workout-exercise"><div class="workbench-head">'+thumb(exercise)+'<div><p>Exercise '+(cursor+1)+' of '+day.exercises.length+'</p><h2 id="workout-exercise" tabindex="-1">'+clean(exercise[1])+'</h2><span>'+clean(exercise[2])+' · '+exerciseDose(exercise)+'</span></div></div>'+
    '<div class="workbench-tools">'+(exerciseVideo(exercise)||exercise[8]?.photo||poses[exercise[0]]?'<button class="quiet workbench-demo" data-exercise="'+exercise[0]+'" data-demo-only="true">'+icon('play')+(equipmentGuide[exercise[0]]||exerciseStills.has(exercise[0])||exercise[8]?.photo?'Exercise guide':'Watch demo')+'</button>':'')+
    substitutionButton(session,cursor)+'<button class="primary" data-schedule-add="'+session.day+'" data-workout-start="'+session.start+'">Add exercise</button></div>'+
    (skipped?'<p class="cue">Skipped for this session. Use Replace or skip to put it back.</p>':workoutCoachCue(exercise)+'<div class="section-title workbench-sets"><h3>'+(exercise[0]==='treadmill'?'Log your treadmill walk':'Log your sets')+'</h3><span>'+(exercise[0]==='treadmill'?(saved?'Saved':'Timed exercise'):saved+' / '+exercise[3]+' saved')+'</span></div>'+
    (previousVariantSets?'<p class="modal-meta">'+previousVariantSets+' saved under another variation. '+Math.max(0,exercise[3]-saved)+' planned sets left.</p>':'')+setEditor(exercise)+
    (exercise[0]==='treadmill'?'':'<div class="workbench-rest">'+restPanel(exercise[0]==='sprint')+automaticRestControls()+'</div>'))+
    '<div class="workout-actions"><button class="quiet" data-workout-step="'+previous+'"'+(previous<0?' disabled':'')+'>Previous exercise</button>'+
    (next<0?'<button class="primary" data-action="checkout">Review and finish</button>':'<button class="primary" data-workout-step="'+next+'">Next exercise</button>')+'</div></section>'+
    '<aside class="guided-side"><section class="panel exercise-queue"><h2>Exercises</h2>'+day.exercises.map((item,i)=>{
      const done=sessionSlotDone(session,i);
      return '<button data-workout-step="'+i+'" '+(i===cursor?'aria-current="step"':'')+'><span class="queue-number">'+(done>=item[3]?icon('check'):(i+1))+'</span><span>'+clean(item[1])+'</span><small>'+(session.skipped?.includes(i)?'Skipped':done+' / '+item[3])+'</small></button>';
    }).join('')+'</section></aside></div>'+workoutDock(exercise,next);
}
function library() {
  return '<section class="page-header"><span class="eyebrow">FORM LIBRARY</span><h1>Exercises</h1><p>Find your machine and watch a real demo for every exercise.</p></section><div class="library-bar">'+
    '<label class="search">'+icon('search')+'<input type="search" id="query" aria-label="Search exercises" placeholder="Search exercises or equipment" value="'+clean(query)+'"></label>'+
    '<div class="filters" aria-label="Filter exercises">'+[-1,0,1,2,customDayIndex,-2].map(i=>'<button data-filter="'+i+'" aria-pressed="'+(libraryFilter===i)+'">'+(i===-2?icon('heart')+'Favorites':i===-1?'All exercises':planetFitnessDays[i].short)+'</button>').join('')+'</div></div><div class="library-grid" id="library-results">'+libraryResults()+'</div>';
}
function libraryResults() {
  const matches=exerciseCatalog().filter(({exercise,days})=>(libraryFilter===-1||days.has(libraryFilter)||(libraryFilter===-2&&isFavorite(exercise[0])))&&exercise.slice(1,3).join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return matches.length ? matches.map(({exercise:e})=>'<button class="library-card" data-exercise="'+e[0]+'">'+thumb(e)+'<span class="lib-title"><span><strong>'+clean(e[1])+'</strong><small>'+clean(e[2])+'</small></span><span class="exercise-play">'+icon(exerciseVideo(e)||poses[e[0]]?'play':'info')+'</span></span></button>').join('') : '<p class="muted">'+(libraryFilter===-2&&!query.trim()?'Save exercises with the heart button to find them here.':'No exercises match your search.')+'</p>';
}
function history() {
  const total=state.history.reduce((n,s)=>n+counts(s).done,0);
  const totals=activityTotals(state.history,state.matches??[]);
  const treadmillTotal=state.history.reduce((n,s)=>n+treadmillDuration(s),0);
  const selectedDate=historyDate===null?null:new Date(historyDate);
  const followingDate=selectedDate&&new Date(selectedDate);
  if (followingDate) followingDate.setDate(selectedDate.getDate()+1);
  const listed=state.history.map((session,index)=>({session,index})).filter(({session})=>!selectedDate||(session.start>=+selectedDate&&session.start<+followingDate));
  return '<section class="page-header"><span class="eyebrow">WORKOUT LOG</span><h1>Your progress</h1><p>Review your sessions, weights, reps, and notes.</p></section>'+
    '<div class="stats-grid cardio-stats">'+[['Sessions',state.history.length,'calendar'],['Sets logged',total,'training'],['Total activity',activityDuration(totals.gym+totals.sport),'clock'],['Gym time',activityDuration(totals.gym),'training'],['Sports played',activityDuration(totals.sport),'calendar'],['Treadmill time',clock(treadmillTotal*1000),'bolt']].map(([l,n,i])=>'<div class="panel stat"><span class="circle">'+icon(i)+'</span><strong>'+n+'</strong><span>'+l+'</span></div>').join('')+'</div>'+
    '<div class="insights-grid">'+activityCalendar()+recordsCard()+'</div>'+
    weeklyTreadmillCard()+trendsCard()+matchCard()+
    '<div class="section-title history-title"><div><h2>Session history</h2>'+(selectedDate?'<p>'+dateFormat.format(selectedDate)+'</p>':'')+'</div><div class="history-actions">'+
    (selectedDate?'<button class="quiet" data-action="clear-date">All sessions</button>':'')+(state.history.length?'<button class="quiet" data-action="export">'+icon('download')+'Export CSV</button>':'')+'</div></div>'+
    (listed.length?'<div class="exercise-list">'+listed.map(({session:s,index:i})=>{const c=counts(s);return '<button class="exercise-row history-row" data-session="'+i+'"><span class="circle">'+icon(sessionDay(s).icon)+'</span><span class="exercise-label"><strong>'+sessionDay(s).name+'</strong><small>'+dateFormat.format(s.start)+' · '+timeFormat.format(s.start)+' to '+timeFormat.format(s.end)+'</small></span><span class="exercise-amount">'+c.done+' / '+c.total+' sets</span><span class="exercise-play">'+icon('log')+'</span></button>';}).join('')+'</div>':
      '<div class="panel empty"><span class="circle">'+icon('calendar')+'</span><h3>'+(selectedDate?'No sessions on this day':'No sessions yet')+'</h3><p>'+(selectedDate?'Pick another day or view all sessions.':'Your check-outs will appear here.')+'</p><button class="primary" '+(selectedDate?'data-action="clear-date">All sessions':'data-view="training">Go to training')+'</button></div>')+
    '<div class="backup-footer"><button class="quiet" data-action="scanner-settings">Scanner settings</button><p class="storage-note">Workout and meal history are saved on this device.</p><button class="quiet" data-action="backup">Backup and restore</button></div>';
}
function render(scroll=false) {
  screen.innerHTML=(storageWarning?'<p class="warning">Workout storage is unavailable in this browser. Your changes may only last for this visit.</p>':'')+
    (view==='workout'?workout():view==='training'?training():view==='library'?library():view==='nutrition'?nutrition():view==='calendar'?calendarView():history());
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
    amount:id==='treadmill'||exercise[5].startsWith('sec')?'Seconds':exercise[5]==='minutes'?'Minutes':exercise[5]==='meters'?'Meters':'Reps',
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
// Per-session set counts. A substitute shares the base exercise's set budget.
function setCountInfo(session,id) {
  if (!session) return null;
  const index=sessionDay(session).exercises.findIndex(exercise=>exercise[0]===id);
  if (index<0||session.skipped?.includes(index)) return null;
  const base=baseSessionDay(session).exercises[index];
  const variants=sessionVariants(session,index);
  // Treadmill slots, including a substitute for them, have a dedicated time budget.
  if (variants.some(exercise=>exercise[0]==='treadmill')) return null;
  const total=base[3], done=sessionSlotDone(session,index);
  const trailingSaved=variants.some(exercise=>(session.sets[exercise[0]]??[]).slice(total-1).some(set=>set?.done));
  return {index,base,variants,total,done,canAdd:total<20,canRemove:total>1&&done<total&&!trailingSaved};
}

function resizeWorkoutSets(session,id,change) {
  if (change!==1&&change!==-1) throw new Error('Invalid set change.');
  const info=setCountInfo(session,id);
  if (!info) throw new Error('This exercise does not support changing sets.');
  if (change===1&&!info.canAdd) throw new Error('An exercise can have up to 20 sets.');
  if (change===-1&&!info.canRemove) throw new Error('Only the last unsaved set can be removed.');
  upgradeActivePlan(session);
  session.planExercises=session.planExercises.map(exercise=>[...exercise]);
  const {index,total,variants}=info;
  const updated=[...session.planExercises[index]];
  updated[3]=total+change;
  session.planExercises[index]=updated;
  if (change===-1) {
    for (const exercise of variants) {
      const tracked=session.sets[exercise[0]];
      if (tracked&&tracked.length>updated[3]) tracked.length=updated[3];
    }
  } else {
    const tracked=session.sets[id]??=[];
    // Copy numbers from the most recent entered row, never mark the new set saved.
    const previous=tracked.slice(0,total).findLast(set=>set&&(set.amount!==''||set.weight!==''));
    tracked[total]={amount:previous?.amount??'',weight:previous?.weight??'',done:false};
  }
  return updated[3];
}

// Expand in place: preserve slot indexes, replacements, saved sets, cursor and timers.
function expandExpressWorkout(session,settings) {
  if (!session||session.mode!=='express') return false;
  upgradeActivePlan(session);
  session.planExercises=session.planExercises.map(exercise=>[...exercise]);
  const full=scheduledDay(settings,session.day,'full').exercises;
  const needed=full.filter(exercise=>!session.planExercises.some(base=>base[0]===exercise[0])&&
    !Object.hasOwn(session.variantOwners??{},exercise[0]));
  if (session.planExercises.length+needed.length>100) throw new Error('This workout already has too many exercises to expand.');
  for (const exercise of full) {
    const index=session.planExercises.findIndex(base=>base[0]===exercise[0]);
    if (index<0) continue;
    const updated=[...session.planExercises[index]];
    updated[3]=Math.max(updated[3],exercise[3]);
    if (updated[0]==='treadmill') updated[4]=exercise[4];
    session.planExercises[index]=updated;
  }
  session.planExercises.push(...needed.map(exercise=>[...exercise]));
  delete session.mode;
  return true;
}

function dynamicSetControls(exercise) {
  const info=setCountInfo(state.active,exercise[0]);
  if (!info) return '';
  const {total,done,canAdd,canRemove}=info;
  return '<div class="dynamic-set-controls"><div class="dynamic-set-summary"><strong>'+total+' planned sets</strong><small>'+done+' completed</small></div>'+
    '<div class="dynamic-set-actions"><button type="button" class="primary add-set-btn" data-add-set="'+clean(exercise[0])+'"'+(canAdd?'':' disabled')+'>'+icon('plus')+'Add set</button>'+
    '<button type="button" class="quiet remove-set-btn" data-remove-set="'+clean(exercise[0])+'"'+(canRemove?'':' disabled')+'><span aria-hidden="true">−</span> Remove last set</button></div>'+
    '<p class="dynamic-set-note">Applies to this workout only. Completed sets are protected.</p></div>';
}

function refreshSetEditorInDialog(id) {
  if (!dialog.open) return;
  const editor=dialog.querySelector('[data-set-editor]');
  const exercise=sessionDay(state.active).exercises.find(item=>item[0]===id);
  if (!exercise||editor?.dataset.setEditor!==id) return;
  const meta=dialog.querySelector('.exercise-meta .modal-meta');
  if (meta) meta.innerHTML=clean(exercise[2])+' · '+exerciseDose(exercise);
  editor.outerHTML=setEditor(exercise);
}

function changeWorkoutSets(button,id,change) {
  if (!state.active) return;
  const fromDialog=dialog.contains(button);
  const editor=button.closest('[data-set-editor]');
  const invalid=editor?.querySelector('[data-set]:invalid');
  if (invalid) { invalid.reportValidity(); return; }
  const scrollY=window.scrollY;
  const dialogY=dialog.scrollTop;
  try {
    const total=resizeWorkoutSets(state.active,id,change);
    persist();
    render();
    if (fromDialog) {
      refreshSetEditorInDialog(id);
      dialog.scrollTop=dialogY;
    } else window.scrollTo(0,scrollY);
    const root=fromDialog?dialog:screen;
    const control=root.querySelector(change===1?'[data-add-set]':'[data-remove-set]');
    const target=change===1?root.querySelector('[data-set="'+(total-1)+'"][data-field="amount"]'):control;
    (target&&!target.disabled?target:root.querySelector('[data-add-set]:not(:disabled)'))?.focus({preventScroll:false});
    toast(change===1?'Set '+total+' added.':'Last set removed.');
  } catch(error) { toast(error.message); }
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
      return '<div class="set-row"><strong>Set '+n+'</strong><label>'+amount+'<input data-set="'+index+'" data-field="amount" type="number" min="0" max="999" inputmode="'+(amount==='Minutes'?'decimal':'numeric')+'"'+(amount==='Minutes'?' step="any"':'')+' placeholder="'+exercise[4]+'" value="'+clean(set?.amount)+'"></label>'+
        (canWeight?'<label>Weight (lb)<input data-set="'+index+'" data-field="weight" type="number" min="0" max="9999" step="any" inputmode="decimal" placeholder="—" value="'+clean(set?.weight)+'"></label>':'')+
        '<button class="set-check" data-log="'+index+'" aria-label="'+(set?.done?'Unsave set ':'Save set ')+n+'" aria-pressed="'+!!set?.done+'"'+(!set?.done&&!space?' disabled':'')+'>'+icon('check')+'<span>'+(set?.done?'Saved':'Save set')+'</span></button></div>';
    }).join('')+
    '</div>'+
    dynamicSetControls(exercise)+
    comparisonRows(exercise,lastSets(id),tracked)+
    (canWeight?effortControls(id):'')+
    '</div>';
}
function openExercise(id,demoOnly=false,swapIndex=null,returnTo={}) {
  const activeIndex=state.active ? sessionDay(state.active).exercises.findIndex(exercise=>exercise[0]===id) : -1;
  const activeExercise=activeIndex<0 ? null : sessionDay(state.active).exercises[activeIndex];
  const exercise=swapIndex!==null ? swapSlotChoices(state.active,swapIndex).find(({exercise})=>exercise[0]===id)?.exercise :
    activeExercise??trainingDays()[dayIndex].exercises.find(item=>item[0]===id)??allExerciseDefinitions(state).get(id);
  if (!exercise) return;
  currentExercise=id;
  currentExerciseVideo=exerciseVideo(exercise);
  const mine=!demoOnly&&Boolean(activeExercise)&&!state.active.skipped?.includes(activeIndex);
  const context=returnTo.workoutStart!==undefined?' data-workout-start="'+returnTo.workoutStart+'"':'';
  modal(exercise[1],'<div class="exercise-meta"><p class="modal-meta">'+clean(exercise[2])+' · '+exerciseDose(exercise)+'</p>'+
    '<button class="quiet favorite-button" aria-pressed="'+isFavorite(id)+'" data-action="favorite">'+icon('heart')+'Favorite</button></div>'+
    (mine?'<div class="exercise-shortcuts"><button class="primary log-shortcut" data-action="jump-to-sets">'+icon('check')+(id==='treadmill'?'Open timer':'Log sets')+'</button>'+substitutionButton(state.active,activeIndex)+'</div>':'')+exerciseVisual(exercise)+
    (exercise[6]?'<h3>How to do it</h3><p class="cue">'+clean(exercise[6])+'</p>':'')+
    (mine?'<h3 id="log-heading" tabindex="-1">'+(id==='treadmill'?'Treadmill time':'Log your sets')+'</h3>'+setEditor(exercise)+
      (id==='treadmill'?'':'<div class="modal-rest"><span>'+icon('clock')+' <strong data-rest>'+clock(restEnd?restEnd-Date.now()+999:0)+'</strong></span><button class="secondary" data-rest-seconds="'+(id==='sprint'?90:60)+'">Start '+(id==='sprint'?90:60)+'s rest</button><button class="quiet" data-action="stop-rest">Reset</button></div>'):id==='treadmill'?'':lastWorkout(exercise,false))+
    (returnTo.plan!==undefined?'<div class="swap-card-actions"><button class="primary" data-plan-use="'+id+'" data-plan-slot-id="'+returnTo.plan+'" data-plan-day="'+returnTo.day+'">Use in plan</button>'+
      '<button class="quiet" data-plan-slot="'+returnTo.plan+'" data-plan-day="'+returnTo.day+'">Back to replacements</button></div>':
      returnTo.add!==undefined?'<div class="swap-card-actions"><button class="primary" data-schedule-pick="'+id+'" data-schedule-day="'+returnTo.add+'"'+context+'>Choose exercise</button><button class="quiet" data-schedule-add="'+returnTo.add+'"'+context+'>Back to suggestions</button></div>':
      swapIndex===null?'<button class="primary wide" data-action="close">'+(demoOnly?'Back to workout':'Done')+'</button>':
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
function armTimerAudio() {
  const Audio=window.AudioContext??window.webkitAudioContext;
  if (!Audio) return;
  try {
    timerAudio??=new Audio();
    if (timerAudio.state==='suspended') timerAudio.resume().catch(()=>{});
  } catch {}
}
function playTimerSound() {
  if (state.timerSound===false||timerAudio?.state!=='running') return;
  const now=timerAudio.currentTime;
  [660,880,1047].forEach((frequency,index)=>{
    const oscillator=timerAudio.createOscillator();
    const gain=timerAudio.createGain();
    const start=now+index*.18;
    oscillator.frequency.value=frequency;
    gain.gain.setValueAtTime(.15,start);
    gain.gain.exponentialRampToValueAtTime(.001,start+.16);
    oscillator.connect(gain);
    gain.connect(timerAudio.destination);
    oscillator.start(start);
    oscillator.stop(start+.17);
  });
}
function timerSettings() {
  return '<div class="timer-settings"><button class="quiet" data-action="timer-sound" aria-pressed="'+(state.timerSound!==false)+'">Sound '+(state.timerSound===false?'off':'on')+'</button>'+
    '<button class="quiet" data-action="test-chime">Test sound</button></div>';
}
function setRest(end) {
  if (end) armTimerAudio();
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
    const unit=' '+setType(e).amount.toLowerCase();
    return '<div class="logged"><strong>'+clean(e[1])+'</strong><ul>'+logged.map(({set,i})=>'<li>Set '+(i+1)+(set.amount!==''?' · '+clean(set.amount)+unit:' · Completed')+(set.weight!==''?' · '+clean(set.weight)+' lb':'')+'</li>').join('')+'</ul></div>';
  }).join('');
  modal(sessionDay(s).name,'<p class="modal-meta">'+dateFormat.format(s.start)+' · '+timeFormat.format(s.start)+' to '+timeFormat.format(s.end)+'</p><p>'+c.done+' of '+c.total+' sets · '+activityDuration(s.end-s.start)+'</p>'+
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
  if (restEnd&&Date.now()>=restEnd) { restEnd=0; playTimerSound(); toast('Rest complete.'); }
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
screen.addEventListener('change',event=>{
  if (event.target.id==='food-date'&&validDateKey(event.target.value)&&event.target.value<=dateKey(new Date())) {
    foodDate=event.target.value;
    render();
    screen.querySelector('#food-date')?.focus();
  }
});
dialog.addEventListener('input',event=>{
  if (event.target.matches('[data-food-field]')) updateMealTotal(event.target.form);
});
dialog.addEventListener('submit',event=>{
  if (event.target.id==='nutrition-target-form') {
    event.preventDefault();
    submitNutritionTarget(event.target);
    return;
  }
  if (event.target.id==='meal-form') {
    event.preventDefault();
    saveMeal(event.target);
    return;
  }
  if (event.target.id==='trainer-form') {
    event.preventDefault();
    submitTrainerProfile(event.target);
    return;
  }
  if (event.target.id==='scanner-form') {
    event.preventDefault();
    saveScannerSettings(event.target);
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
  if (event.target.id==='activity-form') { event.preventDefault(); saveActivity(event.target); return; }

});
dialog.addEventListener('change',event=>{
  if (event.target.name==='barcode-photo') readBarcodePhoto(event.target);
  if (['meal-photo','meal-gallery'].includes(event.target.name)) previewMealPhoto(event.target);
  if (event.target.id==='backup-file') restoreFile(event.target);
  if (event.target.id==='training-exercise-picker') syncSchedulePicker(event.target);
  if (event.target.name==='sport'&&event.target.form?.id==='activity-form') updateActivityForm(event.target.form);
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
  if (handleCalendarClick(button)||handleNutritionClick(button)) return;
  if (d.addSet!==undefined||d.removeSet!==undefined) {
    changeWorkoutSets(button,d.addSet??d.removeSet,d.addSet!==undefined?1:-1);
    return;
  }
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
  if (d.view) { if(d.view==='calendar'){openCalendar();return;} view=d.view; render(true); return; }
  if (d.day!==undefined) { dayIndex=Number(d.day); render(); screen.querySelector('[data-day="'+dayIndex+'"]')?.focus({preventScroll:true}); return; }
  const workoutStart=d.workoutStart===undefined?null:Number(d.workoutStart);
  if (d.exercise) {
    openExercise(d.exercise,d.demoOnly==='true',null,{plan:d.planPreview,day:d.planDay,add:d.addPreview,workoutStart:d.workoutStart});
    return;
  }
  if (d.visual) { switchVisual(d.visual); return; }
  if (d.scheduleAdd!==undefined) { openTrainingSchedule(Number(d.scheduleAdd),null,null,workoutStart); return; }
  if (d.schedulePick) {
    openTrainingSchedule(Number(d.scheduleDay),null,d.schedulePick,workoutStart);
    dialog.querySelector('#training-exercise-form')?.scrollIntoView?.({block:'start'});
    return;
  }
  if (d.editPlan!==undefined) { editTrainingDay(Number(d.editPlan)); return; }
  if (d.planSlot) { showPlanOptions(Number(d.planDay),d.planSlot); return; }
  if (d.planUse||d.planRemove||d.planRestore) {
    const day=Number(d.planDay);
    const id=d.planSlotId??d.planRemove??d.planRestore;
    const source=planSource(day,id);
    if (!source) return;
    const overrides=(state.trainingOverrides??={})[day]??={};
    if (d.planUse) {
      const choice=trainingChoices(day,source).find(({exercise})=>exercise[0]===d.planUse);
      if (!choice) return;
      overrides[id]=choice.exercise;
    } else if (d.planRemove) {
      if (day===customDayIndex) { const removeId=d.planRemove??d.scheduleRemove; state.trainingAdditions[day]=scheduledAdditions(state,day).filter(exercise=>exercise[0]!==removeId); if(state.trainingOverrides?.[day]) delete state.trainingOverrides[day][removeId]; persist(); render(); if(d.planRemove) editTrainingDay(day); else openTrainingSchedule(day); return; }
      if (day!==customDayIndex&&scheduledDay(state,day).exercises.length<=1) { toast('Keep at least one exercise on this day.'); return; }
      overrides[id]=null;
    } else {
      if (scheduledDay(state,day).exercises.some(exercise=>exercise[0]===id)) { toast('This exercise is already on the plan.'); return; }
      overrides[id]=false;
    }
    persist(); render(); editTrainingDay(day); return;
  }
  if (d.scheduleEdit) { openTrainingSchedule(Number(d.scheduleDay),d.scheduleEdit); return; }
  if (d.scheduleRemove) {
    const day=Number(d.scheduleDay);
    if (day===customDayIndex) { const removeId=d.planRemove??d.scheduleRemove; state.trainingAdditions[day]=scheduledAdditions(state,day).filter(exercise=>exercise[0]!==removeId); if(state.trainingOverrides?.[day]) delete state.trainingOverrides[day][removeId]; persist(); render(); if(d.planRemove) editTrainingDay(day); else openTrainingSchedule(day); return; }
      if (day!==customDayIndex&&scheduledDay(state,day).exercises.length<=1) { toast('Keep at least one exercise on this day.'); return; }
    const overrides=(state.trainingOverrides??={})[day]??={};
    overrides[d.scheduleRemove]=null;
    persist(); render(); openTrainingSchedule(day); return;
  }
  if (d.trend) {
    trendMetric=d.trend;
    screen.querySelector('#exercise-trends').outerHTML=trendsCard();
    screen.querySelector('[data-trend="'+trendMetric+'"]')?.focus({preventScroll:true});
    return;
  }
  if (d.editMatch!==undefined) { showMatches(Number(d.editMatch)); return; }
  if (d.removeMatch!==undefined) {
    state.matches.splice(Number(d.removeMatch),1);
    persist(); render(); showMatches(); return;
  }
  if (d.previewSwap && state.active) {
    const index=Number(d.previewSlot);
    if (baseSessionDay(state.active).exercises[index] && swapSlotChoices(state.active,index).some(({exercise})=>exercise[0]===d.previewSwap)) {
      openExercise(d.previewSwap,true,index);
      dialog.querySelector('.visual-switch button')?.focus?.();
    }
    return;
  }
  if (d.swapSlot!==undefined && state.active) {
    showSwap(Number(d.swapSlot));
    return;
  }
  if (d.skipSlot!==undefined && state.active?.planExercises) {
    const index=Number(d.skipSlot);
    const session=state.active;
    const exercise=sessionDay(session).exercises[index];
    if (!exercise) return;
    if (exercise[0]==='treadmill') pauseTreadmill();
    const skipped=session.skipped??=[];
    if (skipped.includes(index)) session.skipped=skipped.filter(item=>item!==index);
    else skipped.push(index);
    session.cursor=index;
    view='workout';
    persist(); dialog.close(); render(true);
    screen.querySelector('#workout-exercise')?.focus({preventScroll:true});
    return;
  }
  if (d.replaceSlot!==undefined && state.active) {
    const session=state.active;
    const index=Number(d.replaceSlot);
    const current=sessionDay(session).exercises[index];
    if (!current) return;
    const choice=swapSlotChoices(session,index).find(({exercise})=>exercise[0]===d.swap);
    const replacement=choice?.exercise;
    if (!replacement || replacement[0]===current[0]) return;
    if (current[0]==='treadmill') pauseTreadmill();
    session.swaps??={};
    if (choice.original) delete session.swaps[index];
    else {
      session.swaps[index]=replacement[0];
      if (session.planExercises) (session.variantOwners??={})[replacement[0]]=index;
    }
    if (session.skipped) session.skipped=session.skipped.filter(item=>item!==index);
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
  if (d.homeDate) {
    homeDate=Number(d.homeDate);
    render();
    screen.querySelector('[data-home-date="'+homeDate+'"]')?.focus({preventScroll:true});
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
    if (!set.done && sessionDay(state.active).exercises.find(exercise=>exercise[0]===id)?.[5]==='minutes' && Number(set.amount)<=0) {
      toast('Enter your activity time in minutes.');
      button.closest('.set-row').querySelector('[data-field="amount"]')?.focus();
      return;
    }
    set.done=!set.done;
    if (set.done&&state.automaticRestSeconds) {
      armTimerAudio();
      restEnd=Date.now()+state.automaticRestSeconds*1000;
      state.active.restUntil=restEnd;
    }
    persist();
    if (dialog.open) {
      const scrollTop=dialog.scrollTop;
      refreshSetEditorInDialog(id);
      dialog.scrollTop=scrollTop;
      dialog.querySelector('[data-log="'+index+'"]')?.focus({preventScroll:true});
      render();
    } else {
      render();
      screen.querySelector('[data-log="'+index+'"]')?.focus({preventScroll:true});
    }
    return;
  }
  switch(d.action) {
    case 'add-meal': showMealEditor(); break;
    case 'add-meal-manual': showMealEditor(null,'manual'); break;
    case 'add-meal-barcode': showMealEditor(null,'barcode'); break;
    case 'install':
      if (installed) { await installed.prompt(); installed=null; break; }
      modal('Install Crease Strength','<p class="cue">On your iPhone, open this site in Safari and tap <b>Share</b>. Choose <b>Add to Home Screen</b>, enable <b>Open as Web App</b> if shown, and tap <b>Add</b>.</p><p class="cue">Open the home-screen icon before your first workout so your sessions stay together.</p>');
      break;
    case 'treadmill-settings': showTreadmillSettings(); break;
    case 'trainer-profile': showTrainerProfile(); break;
    case 'checkin': startWorkout('full'); break;
    case 'expand-workout':
      try {
        if (expandExpressWorkout(state.active,state)) {
          persist();
          view='workout';
          dayIndex=state.active.day;
          render();
          toast('Full workout ready. Your logged sets were kept.');
        }
      } catch(error) { toast(error.message); }
      break;
    case 'resume': armTimerAudio(); view='workout'; render(true); break;
    case 'checkout': checkout(); break;
    case 'finish':
      if (!state.active) break;
      {
        const elapsed=pendingTreadmillSeconds(state.active);
        if (elapsed) saveTreadmillTime(elapsed);
        const {version,day,start,sets,swaps,effort,additions,planExercises,variantOwners,skipped,treadmillTargetMinutes,mode,scheduledGymId}=state.active;
        state.history.unshift({version,day,start,sets,swaps,effort,additions,planExercises,variantOwners,skipped,treadmillTargetMinutes,mode,scheduledGymId,end:Date.now(),rating:dialog.querySelector('#session-rating').value||undefined,notes:dialog.querySelector('#session-notes').value.trim()});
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
    case 'scanner-settings': showScannerSettings(); break;
    case 'scanner-disconnect': disconnectScanner(); break;
    case 'backup': showBackup(); break;
    case 'backup-download': backupDownload(); break;
    case 'clear-date': historyDate=null; render(); break;
    case 'timer-sound': state.timerSound=state.timerSound===false; armTimerAudio(); persist(); render(); break;
    case 'test-chime':
      armTimerAudio();
      if (timerAudio) timerAudio.resume().then(()=>playTimerSound()).catch(()=>{});
      if (state.timerSound===false) toast('Turn sound on to hear the test.');
      break;
    case 'stop-rest': setRest(0); break;
    case 'export': exportCsv(); break;
  }
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault(); installed=event;});
window.addEventListener('storage',event=>{
  if (event.key!==storageKey||!event.newValue) return;
  try {
    state=JSON.parse(event.newValue);
    upgradeActivePlan(state.active);
    restEnd=state.active?.restUntil>Date.now()?state.active.restUntil:0;
    if (view==='workout'&&!state.active) view='training';
    if (dialog.open) dialog.close();
    render();
  } catch {}
});
setInterval(tick,300);
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
