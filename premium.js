const expressExercises = [
  ['treadmill','machine-chest','seated-row','lat','pallof'],
  ['sprint','leg','rdl','plank','treadmill'],
  ['vertical','woodchop','goblet','machine-incline','single-row','treadmill']
];

function expressPlan(dayIndex, exercises) {
  if (!expressExercises[dayIndex]) return exercises;
  return expressExercises[dayIndex].map(id => exercises.find(exercise => exercise[0] === id)).filter(Boolean).map(exercise => {
    const entry = [...exercise];
    if (entry[0] === 'treadmill') entry[4] = String(Math.min(5, Number(entry[4])));
    else entry[3] = Math.min(entry[0] === 'sprint' ? 3 : 2, entry[3]);
    return entry;
  });
}

function sportName(event) {
  return sportTypes[event.sport]??'Cricket';
}

function workoutDock(exercise, next) {
  const pending = availableSetSpace(state.active,exercise[0]) ? Array.from({length:exercise[3]},(_,index)=>index).find(index=>!state.active.sets[exercise[0]]?.[index]?.done) : undefined;
  const strength = exercise[0] !== 'treadmill';
  return '<div class="workout-dock" aria-label="Quick workout actions"><div class="workout-dock-time"><small>Rest</small><strong data-rest>00:00</strong></div>'+
    (strength&&pending!==undefined?'<button class="primary" data-quick-set="'+pending+'">Save set '+(pending+1)+'</button>':'')+
    (next<0?'<button class="'+(pending===undefined||!strength?'primary':'secondary')+'" data-action="checkout">Finish</button>':
    '<button class="'+(pending===undefined||!strength?'primary':'secondary')+'" data-workout-step="'+next+'">Next exercise</button>')+'</div>';
}

function automaticRestControls() {
  const seconds = state.automaticRestSeconds ?? 0;
  return '<div class="auto-rest"><span>Automatic rest</span><div class="filters" aria-label="Automatic rest duration">'+[0,60,90,120].map(value=>
    '<button data-auto-rest="'+value+'" aria-pressed="'+(seconds===value)+'">'+(value?value+' sec':'Off')+'</button>').join('')+'</div></div>';
}

function comparisonRows(exercise, previous, current) {
  if (!previous.some(set=>set?.done) || !current.some(set=>set?.done)) return '';
  const {amount} = setType(exercise);
  const describe = set => {
    if (!set?.done) return '—';
    const fields = [];
    if (set.amount !== '') fields.push(clean(set.amount)+' '+amount.toLowerCase());
    if (set.weight !== '') fields.push(clean(set.weight)+' lb');
    return fields.join(' · ') || 'Saved';
  };
  return '<div class="trend-table set-comparison"><table><caption>Today vs last workout</caption><thead><tr><th scope="col">Set</th><th scope="col">Last workout</th><th scope="col">Today</th></tr></thead><tbody>'+
    Array.from({length:Math.max(previous.length,current.length)}, (_,i)=>'<tr><th scope="row">'+(i+1)+'</th><td>'+describe(previous[i])+'</td><td>'+describe(current[i])+'</td></tr>').join('')+'</tbody></table></div>';
}

function showWorkoutRecap(session) {
  const count = counts(session);
  const treadmill = treadmillEntry(session);
  const records = [];
  for (const [id, name] of sessionLogExercises(session)) {
    const top = Math.max(0,...savedSets(session,id).map(set=>Number(set.weight)||0));
    const previous = Math.max(0,...state.history.filter(item=>item!==session).flatMap(item=>savedSets(item,id).map(set=>Number(set.weight)||0)));
    if (top > 0 && top > previous) records.push(clean(name)+' · '+top+' lb');
  }
  const pace = treadmill && treadmillPace(treadmill.amount,treadmill.distance);
  modal('Workout recap','<div class="recap-stats"><div><strong>'+clock(session.end-session.start)+'</strong><span>Workout time</span></div>'+
    '<div><strong>'+count.done+' / '+count.total+'</strong><span>Sets saved</span></div>'+
    (treadmill?'<div><strong>'+clock(treadmillDuration(session)*1000)+'</strong><span>Treadmill'+(pace?' · '+pace:'')+'</span></div>':'')+'</div>'+
    (session.rating?'<p>Workout felt '+sessionRatings[session.rating].toLowerCase()+'.</p>':'')+
    (records.length?'<h3>Personal bests</h3><ul>'+records.map(record=>'<li>'+record+'</li>').join('')+'</ul>':'')+
    '<button class="primary wide" data-session="0">View workout details</button>');
}

function startWorkout(mode,scheduledGymId=null) {
  if (state.active) return;
  if (dayIndex===customDayIndex) mode='full';
  const plan=scheduledDay(state,dayIndex,mode).exercises;
  if (!plan.length) { view='training'; render(true); openTrainingSchedule(dayIndex); toast('Add your first exercise, then start your workout.'); return; }
  const today=dateKey(new Date());
  const linked=(state.gymSchedule??[]).find(event=>event.date===today&&event.plan===dayIndex&&!gymEventCompleted(event)&&(!scheduledGymId||event.id===scheduledGymId));
  armTimerAudio();
  treadmillAlerted=false;
  state.active = {
    version:programVersion, day:dayIndex, start:Date.now(), cursor:0, sets:{}, restUntil:0,
    treadmillTargetMinutes:state.cardioSettings?.targets[dayIndex],
    planExercises:plan.map(exercise=>[...exercise]),variantOwners:{},skipped:[],...(linked?{scheduledGymId:linked.id}:{})
  };
  if (mode==='express') state.active.mode='express';
  restEnd=0;
  if(dialog.open)dialog.close();
  view='workout';
  persist();
  render(true);
  toast('Workout started.');
}
