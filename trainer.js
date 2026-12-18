const trainingGoals = {
  strength: {label:'Build strength', order:[0,1,2]},
  sport: {label:'Cricket and pickleball', order:[2,0,1]},
  fitness: {label:'General fitness', order:[2,1,0]}
};
const defaultTrainerProfile = {goal:'sport',sessions:3,minutes:45};
const readinessLabels = {fresh:'Fresh', normal:'Normal', low:'Low energy'};
const sessionRatings = {easy:'Easy', steady:'About right', hard:'Hard'};
const warmupItems = [
  'Start with a few minutes of easy movement',
  'Rehearse the first lift or drill at an easy effort',
  'Set up equipment and check the first exercise'
];

function parseTrainerProfile(value) {
  if (value===undefined) return undefined;
  if (!Object.hasOwn(trainingGoals,value?.goal)||![2,3].includes(value.sessions)||![30,45,60].includes(value.minutes)) {
    throw new Error('Choose a valid training goal, weekly target, and session length.');
  }
  return {goal:value.goal,sessions:value.sessions,minutes:value.minutes};
}

function parseTrainerReadiness(value) {
  if (value===undefined) return undefined;
  if (!validDateKey(value?.date)||!Object.hasOwn(readinessLabels,value.level)) throw new Error('The readiness check is invalid.');
  return {date:value.date,level:value.level};
}

function trainerRecommendation(today=new Date()) {
  const profile=state.trainerProfile??defaultTrainerProfile;
  const todayKey=dateKey(today);
  const nearby=new Date(today);
  nearby.setDate(today.getDate()+2);
  const event=(state.matches??[]).filter(match=>!match.minutes&&match.date>=todayKey).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const nearEvent=Boolean(event&&event.date<=dateKey(nearby));
  const readiness=state.trainerReadiness?.date===todayKey?state.trainerReadiness.level:null;
  const monday=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(today.getDay()+6)%7);
  const nextMonday=new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+7);
  const sessions=sessionsBetween(monday,nextMonday).filter(session=>counts(session).done>0);
  const trained=new Set(sessions.map(session=>session.day));
  const order=trainingGoals[profile.goal].order;
  const candidates=nearEvent||readiness==='low'?order.filter(day=>day!==1):order;
  const nextDay=candidates.find(day=>!trained.has(day))??candidates[0];
  const short=readiness==='low'||profile.minutes===30;
  const reasons=[];
  if (readiness==='low') reasons.push('You checked in with low energy. Today’s suggestion uses fewer sets.');
  if (nearEvent) reasons.push('Your '+sportName(event).toLowerCase()+' date is close. The heavy lower-body day can wait until after it.');
  if (profile.minutes===30&&readiness!=='low') reasons.push('The short plan fits your 30-minute time preference.');
  return {profile,event,readiness,nextDay,short,sessions:sessions.length,goalMet:sessions.length>=profile.sessions,reasons};
}

function trainerCard() {
  const {profile,event,readiness,nextDay,short,sessions,goalMet,reasons}=trainerRecommendation();
  const day=planetFitnessDays[nextDay];
  return '<section class="panel trainer-card" aria-labelledby="trainer-title"><div class="trainer-header"><div>'+
    '<p class="eyebrow">Coach’s recommendation</p><h2 id="trainer-title">'+(state.active?'Your workout is in progress':goalMet?'Weekly target reached':clean(day.name))+'</h2>'+
    '<p class="muted">'+trainingGoals[profile.goal].label+' · '+profile.sessions+' gym days per week</p></div>'+
    '<button class="quiet" data-action="trainer-profile">'+(state.trainerProfile?'Training preferences':'Set up training')+'</button></div>'+
    '<div class="trainer-week"><span><strong>'+sessions+' / '+profile.sessions+'</strong> workouts this week</span>'+
    '<progress class="session-progress" value="'+Math.min(sessions,profile.sessions)+'" max="'+profile.sessions+'" aria-label="Weekly gym target"></progress></div>'+
    '<div class="trainer-readiness"><strong>How are you feeling today?</strong><div class="filters" aria-label="Daily readiness">'+
    Object.entries(readinessLabels).map(([key,label])=>'<button data-readiness="'+key+'" aria-pressed="'+(readiness===key)+'">'+label+'</button>').join('')+'</div></div>'+
    (event?'<p class="muted">Next event · '+sportName(event)+' · '+clean(event.title)+' · '+dateFormat.format(localDate(event.date))+'</p>':'')+
    (goalMet&&!state.active?'<p class="muted">Take a rest day or choose another workout below.</p>':'')+
    (!state.active?reasons.map(reason=>'<p class="muted">'+reason+'</p>').join(''):'')+
    '<div class="today-actions">'+(state.active?'<button class="primary" data-action="resume">Resume workout</button>':
      (goalMet?'':'<button class="primary" '+(short?'data-express-day':'data-today-day')+'="'+nextDay+'">'+(short?'Start shorter workout':'Start suggested workout')+'</button>')+
      (short||goalMet?'':'<button class="secondary" data-express-day="'+nextDay+'">30-minute option</button>'))+
    '<button class="quiet" data-action="matches">Sports calendar</button></div></section>';
}

function showTrainerProfile() {
  const profile=state.trainerProfile??defaultTrainerProfile;
  const options=(values,selected)=>values.map(([value,label])=>'<option value="'+value+'"'+(value===selected?' selected':'')+'>'+label+'</option>').join('');
  modal('Training preferences','<form id="trainer-form" class="schedule-form">'+
    '<label>Main goal<select name="goal">'+options(Object.entries(trainingGoals).map(([key,goal])=>[key,goal.label]),profile.goal)+'</select></label>'+
    '<label>Gym workouts per week<select name="sessions">'+options([[2,'2 workouts'],[3,'3 workouts']],profile.sessions)+'</select></label>'+
    '<label>Time available<select name="minutes">'+options([[30,'About 30 minutes'],[45,'About 45 minutes'],[60,'About 60 minutes']],profile.minutes)+'</select></label>'+
    '<p class="muted">A 30-minute preference selects the shorter plan. Longer preferences suggest the full plan.</p>'+
    '<p role="status" data-trainer-error class="muted"></p><button class="primary" type="submit">Save training preferences</button></form>');
}

function submitTrainerProfile(form) {
  const fields=new FormData(form);
  try {
    state.trainerProfile=parseTrainerProfile({goal:fields.get('goal'),sessions:Number(fields.get('sessions')),minutes:Number(fields.get('minutes'))});
  } catch (error) {
    form.querySelector('[data-trainer-error]').textContent=error.message;
    return;
  }
  persist();
  dialog.close();
  render();
  screen.querySelector('[data-action="trainer-profile"]')?.focus({preventScroll:true});
}

function workoutWarmup(session) {
  const checks=session.warmup??[];
  const finished=checks.length===warmupItems.length;
  const expanded=Boolean(session.warmupOpen||(!session.cursor&&!finished&&!session.warmupDismissed));
  return '<details class="coach-warmup" data-warmup'+(expanded?' open':'')+'><summary>Warm-up checklist <span>'+checks.length+' / '+warmupItems.length+'</span></summary>'+
    '<div>'+warmupItems.map((item,index)=>'<label><input type="checkbox" data-warmup-step="'+index+'"'+(checks.includes(index)?' checked':'')+'> '+item+'</label>').join('')+'</div></details>';
}

function workoutCoachCue(exercise) {
  if (!exercise[6]) return '';
  return '<details class="coach-cue"><summary>Coach cues</summary><p>'+clean(exercise[6])+'</p></details>';
}

function trainerFeedbackField() {
  return '<label class="coach-rating">How did this workout feel? <select id="session-rating"><option value="">Optional</option>'+
    Object.entries(sessionRatings).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label>';
}
