function latestTrendExercise() {
  return [...allExerciseDefinitions(state).keys()].find(id=>recentExerciseSets(state.history,id).length)??'machine-chest';
}
function chartData(id) {
  return recentExerciseSets(state.history,id).slice(0,10).reverse().map(({session,sets})=>({
    date:session.start, count:sets.length,
    weight:Math.max(...sets.map(set=>Number(set.weight)||0)),
    amount:Math.max(...sets.map(set=>Number(set.amount)||0)),
    distance:id==='treadmill'?sets[0]?.distance:''
  }));
}
function drawTrend(points,metric,unit) {
  const plotted=points.filter(point=>point[metric]>0);
  if (!plotted.length) return '<p class="trend-empty">No '+(metric==='weight'?'weights':unit)+' logged for this exercise yet.</p>';
  const ceiling=Math.max(...plotted.map(point=>point[metric]));
  const x=i=>plotted.length===1?283:52+i*463/(plotted.length-1);
  const y=value=>119-(value/ceiling)*96;
  const coordinate=plotted.map((point,i)=>x(i)+','+y(point[metric])).join(' ');
  return '<div class="trend-plot"><svg viewBox="0 0 545 145" role="img" aria-label="Workout trend in '+unit+'">'+
    '<path d="M52 23H515M52 71H515M52 119H515" stroke="#dce4f9" fill="none"/>'+
    '<text x="44" y="28" text-anchor="end">'+ceiling+'</text><text x="44" y="124" text-anchor="end">0</text>'+
    '<polyline points="'+coordinate+'" fill="none" stroke="#2948e6" stroke-width="4" stroke-linejoin="round"/>'+
    plotted.map((point,i)=>'<circle cx="'+x(i)+'" cy="'+y(point[metric])+'" r="5" fill="#2948e6"><title>'+dateFormat.format(point.date)+' · '+point[metric]+' '+unit+'</title></circle>').join('')+
    '<text x="52" y="138">'+dateFormat.format(plotted[0].date)+'</text>'+
    (plotted.length>1?'<text x="515" y="138" text-anchor="end">'+dateFormat.format(plotted.at(-1).date)+'</text>':'')+'</svg></div>';
}
function trendsCard() {
  const id=trendExercise??latestTrendExercise();
  const definitions=allExerciseDefinitions(state);
  const exercise=definitions.get(id);
  const {amount,canWeight}=setType(exercise);
  const unit=amount.toLowerCase();
  const metric=canWeight?trendMetric:'amount';
  const treadmill=id==='treadmill';
  const points=chartData(id);
  return '<section class="panel feature-panel" id="exercise-trends"><div class="section-title"><h2>Exercise trends</h2></div>'+
    '<div class="trend-controls"><label>Exercise<select id="trend-exercise">'+[...definitions].sort((a,b)=>a[1][1].localeCompare(b[1][1])).map(([key,item])=>
      '<option value="'+key+'"'+(key===id?' selected':'')+'>'+clean(item[1])+'</option>').join('')+'</select></label>'+
    (canWeight?'<div class="filters" aria-label="Chart metric"><button data-trend="weight" aria-pressed="'+(metric==='weight')+'">Weight</button><button data-trend="amount" aria-pressed="'+(metric==='amount')+'">'+amount+'</button></div>':'')+'</div>'+
    '<p class="muted">'+(treadmill?'Logged treadmill duration per workout.':metric==='weight'?'Heaviest set per workout, in pounds.':'Most '+unit+' in one set per workout.')+'</p>'+
    drawTrend(points,metric,metric==='weight'?'lb':unit)+
    (points.length?'<div class="trend-table"><table><caption>Recent logged workouts</caption><thead><tr><th scope="col">Date</th>'+
      (treadmill?'<th scope="col">Duration</th><th scope="col">Distance (mi)</th><th scope="col">Pace</th>':'<th scope="col">Sets</th><th scope="col">Best '+unit+'</th>'+(canWeight?'<th scope="col">Top weight</th>':''))+'</tr></thead><tbody>'+
      points.slice(-5).reverse().map(point=>'<tr><td>'+dateFormat.format(point.date)+'</td>'+
        (treadmill?'<td>'+clock(point.amount*1000)+'</td><td>'+clean(point.distance||'—')+'</td><td>'+(treadmillPace(point.amount,point.distance)||'—')+'</td>':'<td>'+point.count+'</td><td>'+(point.amount||'—')+'</td>'+(canWeight?'<td>'+(point.weight?point.weight+' lb':'—')+'</td>':''))+'</tr>').join('')+'</tbody></table></div>':'')+'</section>';
}
function matchCard() {
  const plan=matchSchedule(state.matches);
  return '<section class="panel feature-panel"><div class="section-title"><h2>Sports calendar</h2><button class="quiet" data-action="matches">Manage schedule</button></div>'+
    (plan?'<p><strong>'+sportName(plan.next)+' · '+clean(plan.next.title)+'</strong> · '+dateFormat.format(localDate(plan.next.date))+'</p><p class="muted">'+
      (plan.alreadyClose?'Your next match is close. Schedule the heavy leg session after it.':'Aim to finish heavy leg training by '+dateFormat.format(plan.legsBy)+'.')+'</p>':
      '<p class="muted">Add cricket and pickleball dates to plan your gym workouts.</p>')+'</section>';
}
function showMatches(editing=null) {
  const event=state.matches?.[editing];
  const matches=(state.matches??[]).map((match,index)=>({match,index})).sort((a,b)=>a.match.date.localeCompare(b.match.date));
  modal(event?'Edit sports event':'Sports calendar','<form id="match-form" class="match-form"'+(event?' data-match-index="'+editing+'"':'')+'>'+
    '<label>Sport<select name="sport"><option value="cricket">Cricket</option><option value="pickleball"'+(event?.sport==='pickleball'?' selected':'')+'>Pickleball</option></select></label>'+
    '<label>Date<input name="date" type="date" required value="'+(event?.date??dateKey(new Date()))+'"></label>'+
    '<label>Event name<input name="title" maxlength="80" value="'+clean(event?.title)+'" placeholder="Optional"></label>'+
    '<label>Minutes played<input name="minutes" type="number" min="0" max="1440" inputmode="numeric" value="'+(event?.minutes??'')+'" placeholder="Optional"></label>'+
    '<button class="primary" type="submit">'+(event?'Save event':'Add event')+'</button></form>'+
    '<div class="match-items">'+(matches.length?matches.map(({match,index})=>'<div><span><strong>'+sportName(match)+' · '+clean(match.title)+'</strong><small>'+dateFormat.format(localDate(match.date))+
      (match.minutes?' · '+activityDuration(match.minutes*60000):' · Scheduled')+'</small></span><div class="sport-actions"><button class="quiet" data-edit-match="'+index+'">Edit / log time</button>'+
      '<button class="quiet" data-remove-match="'+index+'" aria-label="Remove '+clean(match.title)+'">Remove</button></div></div>').join(''):'<p class="muted">No events added yet.</p>')+'</div>');
}
function substitutionButton(session,index) {
  if (index<0) return '';
  return '<button class="quiet substitute-button" data-swap-slot="'+index+'">'+icon('repeat')+
    (session.planExercises?'Replace or skip':'Replace exercise')+'</button>';
}
function swapPreview(exercise,label,action,preview) {
  return '<article class="panel swap-card"><div class="swap-card-heading">'+thumb(exercise)+'<div>'+
    '<p class="eyebrow">'+label+'</p><h3>'+clean(exercise[1])+'</h3><p class="modal-meta">'+clean(exercise[2])+' · '+exerciseDose(exercise)+'</p></div></div>'+
    '<p class="muted">'+clean(exercise[6])+'</p><div class="swap-card-actions">'+action+preview+'</div></article>';
}
function swapSlotChoices(session,index) {
  const original=baseSessionDay(session).exercises[index];
  const current=sessionDay(session).exercises[index];
  const choices=workoutReplacements(session,index).filter(({exercise})=>exercise[0]!==current[0]);
  if (current[0]!==original[0]) choices.push({exercise:original,original:true});
  return choices;
}
function showSwap(index) {
  const session=state.active;
  const current=sessionDay(session).exercises[index];
  if (!current) return;
  const choices=swapSlotChoices(session,index);
  const completed=sessionSlotDone(session,index);
  modal('Replace or skip exercise','<p class="cue">Current exercise <strong>'+clean(current[1])+'</strong></p>'+
    (completed?'<p class="modal-meta">'+completed+' sets saved. They’ll stay in this workout.</p>':'')+
    (session.planExercises?'<button class="quiet" data-skip-slot="'+index+'">'+(session.skipped?.includes(index)?'Put back in workout':'Skip for this workout')+'</button>':'')+
    '<div class="swap-options">'+choices.map(({exercise,similar,original})=>swapPreview(exercise,original?'Original exercise':similar?'Similar exercise':'From this training day',
      '<button class="primary" data-replace-slot="'+index+'" data-swap="'+exercise[0]+'">'+(original?'Restore original':'Use this exercise')+'</button>',
      '<button class="quiet" data-preview-slot="'+index+'" data-preview-swap="'+exercise[0]+'">'+icon('play')+'Photo and video</button>')).join('')+
    (choices.length?'':'<p class="muted">This workout has no other available substitutes for this exercise.</p>')+'</div>');
}
function trainingChoices(day,source) {
  const used=new Set(scheduledDay(state,day).exercises.map(exercise=>exercise[0]));
  return replacementChoices(source,day,id=>!used.has(id));
}
function editTrainingDay(day) {
  const base=[...planetFitnessDays[day].exercises,...scheduledAdditions(state,day)];
  const overrides=state.trainingOverrides?.[day]??{};
  modal('Edit '+planetFitnessDays[day].short,'<button class="primary" data-schedule-add="'+day+'">Add exercise</button>'+
    '<p class="cue">These changes apply to future workouts.</p><div class="schedule-list">'+base.map(exercise=>{
      const id=exercise[0];
      const replacement=overrides[id];
      return '<div class="schedule-item">'+thumb(replacement||exercise)+'<span><strong>'+clean(replacement?.[1]??exercise[1])+'</strong>'+
        '<small>'+(replacement===null?'Removed from day':replacement?'Replaces '+clean(exercise[1]):clean(exercise[2]))+'</small></span>'+
        '<div class="swap-card-actions">'+(replacement!==null?'<button class="quiet" data-plan-slot="'+id+'" data-plan-day="'+day+'">Replace</button>'+
          '<button class="quiet" data-plan-remove="'+id+'" data-plan-day="'+day+'">Remove</button>':'')+
        (replacement!==undefined&&replacement!==false?'<button class="quiet" data-plan-restore="'+id+'" data-plan-day="'+day+'">Restore original</button>':'')+'</div></div>';
    }).join('')+'</div>');
}
function planSource(day,id) {
  return [...planetFitnessDays[day].exercises,...scheduledAdditions(state,day)].find(exercise=>exercise[0]===id);
}
function showPlanOptions(day,id) {
  const source=planSource(day,id);
  if (!source) return;
  const choices=trainingChoices(day,source);
  modal('Replace in '+planetFitnessDays[day].short,'<p class="cue">Replace <strong>'+clean(source[1])+'</strong> for future workouts.</p>'+
    '<button class="quiet" data-edit-plan="'+day+'">Back to edit day</button><div class="swap-options">'+choices.map(({exercise,similar})=>
      swapPreview(exercise,similar?'Similar exercise':'From this training day',
        '<button class="primary" data-plan-use="'+exercise[0]+'" data-plan-slot-id="'+id+'" data-plan-day="'+day+'">Use in plan</button>',
        '<button class="quiet" data-exercise="'+exercise[0]+'" data-plan-preview="'+id+'" data-plan-day="'+day+'" data-demo-only="true">Photo and video</button>')).join('')+
    (choices.length?'':'<p class="muted">The available substitutes are already on this day.</p>')+'</div>');
}
function effortControls(id) {
  return '<div class="effort-controls"><span>How did the sets feel?</span><div class="filters" aria-label="Set effort">'+[['controlled','Controlled'],['challenging','Challenging'],['too-heavy','Too heavy']].map(([key,label])=>
    '<button data-effort="'+key+'" aria-pressed="'+(state.active.effort?.[id]===key)+'">'+label+'</button>').join('')+'</div></div>';
}
function showBackup() {
  modal('Backup and restore','<p class="cue">Download a backup of your workout history, meal log, daily calorie target, favorites, match calendar, training schedule, treadmill settings, and active workout. Import it here on your new phone to merge those records. Scanner credentials are not included.</p>'+
    '<div class="backup-actions"><button class="primary" data-action="backup-download">'+icon('download')+'Download backup</button><label>Import a backup<input id="backup-file" type="file" accept=".json,application/json" aria-label="Choose Crease Strength backup file"></label></div><p id="backup-status" class="muted" role="status"></p>');
}
function backupDownload() {
  const active=state.active?.treadmillTimer?{...state.active,treadmillTimer:{...state.active.treadmillTimer,elapsed:treadmillElapsed(state.active.treadmillTimer),since:null}}:state.active;
  const data={format:'crease-strength-backup',version:1,history:state.history,active,favorites:state.favorites??[],matches:state.matches??[],trainingAdditions:state.trainingAdditions??{},trainingOverrides:state.trainingOverrides??{},foodLog:state.foodLog??[],nutritionTarget:state.nutritionTarget,timerSound:state.timerSound,cardioSettings:state.cardioSettings,automaticRestSeconds:state.automaticRestSeconds,trainerProfile:state.trainerProfile,trainerReadiness:state.trainerReadiness};
  downloadFile(JSON.stringify(data,null,2),'application/json','crease-strength-backup-'+dateKey(new Date())+'.json');
}
async function restoreFile(input) {
  const file=input.files[0];
  const status=dialog.querySelector('#backup-status');
  if (!file||!status) return;
  try {
    const merged=mergeBackup(state,await file.text());
    const serialized=JSON.stringify(merged.state);
    localStorage.setItem(storageKey,serialized);
    state=merged.state;
    upgradeActivePlan(state.active);
    if (state.active) dayIndex=state.active.day;
    render();
    status.textContent='Backup merged. '+merged.imported+' workout'+(merged.imported===1?'':'s')+' added.'+
      (merged.skippedActive?' Your current workout stayed active. Finish it and import again to resume the backup’s unfinished workout.':'');
  } catch(error) {
    status.textContent=error.name==='QuotaExceededError'?'Your browser does not have enough room for this backup.':error.message;
  }
  input.value='';
}
function workoutExerciseIds(session) {
  return new Set([...baseSessionDay(session).exercises.map(exercise=>exercise[0]),...Object.keys(session.variantOwners??{})]);
}
function openTrainingSchedule(day,editing=null,pick=null,workoutStart=null) {
  const workout=workoutStart===null?null:state.active;
  if (!planetFitnessDays[day] || (workoutStart!==null && (!workout||workout.start!==workoutStart||workout.day!==day))) return;
  const context=workout?' data-workout-start="'+workout.start+'"':'';
  const existing=scheduledAdditions(state,day);
  const visibleAdditions=existing.filter(exercise=>state.trainingOverrides?.[day]?.[exercise[0]]!==null);
  const edited=visibleAdditions.find(exercise=>exercise[0]===editing);
  const used=workout?workoutExerciseIds(workout):new Set([
    ...scheduledDay(state,day).exercises,...planetFitnessDays[day].exercises,...existing
  ].map(exercise=>exercise[0]));
  const choices=edited?[edited]:[...allExerciseDefinitions(state).values()].filter(exercise=>!used.has(exercise[0])).sort((a,b)=>a[1].localeCompare(b[1]));
  const initial=pick==='custom'?null:choices.find(exercise=>exercise[0]===pick)??choices[0]??null;
  const custom=pick==='custom'||Boolean(edited?.[0].startsWith('custom-'))||!initial;
  const suggestions=daySuggestions[day].filter(id=>!used.has(id)).slice(0,6).map(id=>exerciseDefinitions.get(id));
  const title=workout?'Add to this workout':(edited?'Edit exercise':'Add exercise')+' · Day '+(day+1);
  modal(title,'<p class="cue">'+(workout?'Choose an exercise to add to today’s workout and start logging sets.':planetFitnessDays[day].name+' · Changes apply the next time you start this day.')+'</p>'+
    (!edited?'<div class="swap-card-actions"><button class="quiet" data-schedule-pick="custom" data-schedule-day="'+day+'"'+context+'>Create custom exercise</button>'+
      (workout?'':'<button class="quiet" data-edit-plan="'+day+'">Edit training day</button>')+'</div>'+
      (suggestions.length?'<h3 class="schedule-list-title">Suggested for this day</h3><div class="schedule-suggestions">'+suggestions.map(exercise=>
        '<article class="panel suggestion-card">'+thumb(exercise)+'<strong>'+clean(exercise[1])+'</strong><small>'+clean(exercise[2])+'</small>'+
        '<button class="quiet" data-exercise="'+exercise[0]+'" data-add-preview="'+day+'"'+context+' data-demo-only="true">Photo and video</button>'+
        '<button class="primary" data-schedule-pick="'+exercise[0]+'" data-schedule-day="'+day+'"'+context+'>Choose exercise</button></article>').join('')+'</div>':''):'')+
    '<form id="training-exercise-form" class="schedule-form" data-schedule-day="'+day+'"'+context+(edited?' data-editing="'+edited[0]+'"':'')+'>'+
    '<label>Exercise<select name="exercise" id="training-exercise-picker">'+choices.map(exercise=>'<option value="'+exercise[0]+'"'+(initial?.[0]===exercise[0]?' selected':'')+'>'+clean(exercise[1])+'</option>').join('')+
    (edited?'':'<option value="custom"'+(custom?' selected':'')+'>Create a custom exercise</option>')+'</select></label>'+
    '<div class="schedule-custom" data-custom-fields'+(custom?'':' hidden')+'><label>Exercise name<input name="exerciseName" maxlength="80" autocomplete="off" value="'+clean(edited?.[1])+'"></label>'+
    '<label>Equipment (optional)<input name="equipment" maxlength="80" value="'+clean(edited?.[2])+'"></label>'+
    '<label>Photo URL (optional)<input name="photo" type="url" placeholder="https://" value="'+clean(edited?.[8]?.photo)+'"></label>'+
    '<label>YouTube URL (optional)<input name="video" type="url" placeholder="https://www.youtube.com/watch?v=…" value="'+(edited?.[8]?.video?'https://www.youtube.com/watch?v='+edited[8].video:'')+'"></label>'+
    '<label>Form notes (optional)<textarea name="guidance" maxlength="240" rows="2">'+clean(edited?.[6])+'</textarea></label></div>'+
    '<div class="schedule-dose"><label>Sets<input name="sets" type="number" min="1" max="20" required value="'+(initial?.[3]??2)+'" inputmode="numeric"'+(workout&&initial?.[0]==='treadmill'?' readonly':'')+'></label>'+
    '<label><span data-target-label>'+scheduleTargetName(initial)+'</span><input name="target" maxlength="7" required value="'+(initial?.[4]??'10')+'"></label></div>'+
    '<p role="status" class="muted" id="training-schedule-status"></p><button class="primary" type="submit">'+(workout?'Add to this workout':edited?'Save changes':'Add to Day '+(day+1))+'</button></form>'+
    (visibleAdditions.length&&!workout?'<h3 class="schedule-list-title">Added exercises</h3><div class="schedule-list">'+visibleAdditions.map(exercise=>'<div class="schedule-item"><span><strong>'+clean(exercise[1])+'</strong><small>'+exercise[3]+' × '+targetLabel(exercise)+'</small></span>'+
      '<div><button class="quiet" data-schedule-edit="'+exercise[0]+'" data-schedule-day="'+day+'">Edit</button> <button class="quiet" data-schedule-remove="'+exercise[0]+'" data-schedule-day="'+day+'">Remove</button></div></div>').join('')+'</div>':''));
}
function scheduleTargetName(exercise) {
  if (exercise?.[0]==='treadmill') return 'Target minutes';
  if (exercise?.[5]==='minutes') return 'Minutes per set';
  if (exercise?.[5]==='meters') return 'Meters per set';
  if (exercise?.[5].startsWith('sec')) return 'Seconds per side';
  if (exercise?.[5].startsWith('each')) return 'Reps per side';
  return 'Reps per set';
}
function syncSchedulePicker(select) {
  const form=select.form;
  const exercise=allExerciseDefinitions(state).get(select.value);
  const custom=select.value==='custom';
  form.querySelector('[data-custom-fields]').hidden=!custom;
  form.elements.exerciseName.required=custom;
  form.elements.sets.value=exercise?.[3]??2;
  form.elements.sets.readOnly=form.dataset.workoutStart!==undefined&&exercise?.[0]==='treadmill';
  form.elements.target.value=exercise?.[4]??'10';
  form.querySelector('[data-target-label]').textContent=scheduleTargetName(exercise);
  form.querySelector('#training-schedule-status').textContent='';
}
function submitTrainingExercise(form) {
  const day=Number(form.dataset.scheduleDay);
  const existing=scheduledAdditions(state,day);
  const editing=form.dataset.editing;
  const workoutStart=form.dataset.workoutStart;
  const data=new FormData(form);
  const selected=data.get('exercise');
  const status=form.querySelector('#training-schedule-status');
  try {
    const sets=workoutStart!==undefined&&selected==='treadmill'?1:exerciseSets(data.get('sets'));
    const target=prescription(data.get('target'));
    const known=editing?existing.find(exercise=>exercise[0]===editing):allExerciseDefinitions(state).get(selected);
    const exercise=known&&(!editing||!known[0].startsWith('custom-'))?[...known.slice(0,3),sets,target,...known.slice(5)]:
      customExercise(editing??'custom-'+crypto.randomUUID(),data.get('exerciseName'),data.get('equipment'),sets,target,data.get('guidance'),
        {photo:data.get('photo'),video:data.get('video')});
    if (workoutStart!==undefined) {
      addExerciseToWorkout(exercise,day,Number(workoutStart));
      return;
    }
    if (!editing&&scheduledDay(state,day).exercises.some(item=>item[0]===exercise[0])) throw new Error('That exercise is already on this day.');
    state.trainingAdditions??={};
    state.trainingAdditions[day]=editing?existing.map(item=>item[0]===editing?exercise:item):[...existing,exercise];
    persist();
    render();
    openTrainingSchedule(day);
    dialog.querySelector('#training-schedule-status').textContent=editing?'Exercise updated.':'Exercise added.';
  } catch(error) {
    status.textContent=error.message;
  }
}

function addExerciseToWorkout(exercise,day,start) {
  const workout=state.active;
  if (!workout||workout.day!==day||workout.start!==start) throw new Error('Open the current workout to add an exercise.');
  upgradeActivePlan(workout);
  if (workoutExerciseIds(workout).has(exercise[0])) throw new Error('This exercise is already in your workout or used as a substitute.');
  if (workout.planExercises.length>=100) throw new Error('This workout already has 100 exercises.');
  if (exercise[0]==='treadmill'&&!validTreadmillTarget(Number(exercise[4]))) throw new Error('Enter a treadmill target in whole minutes.');
  pauseTreadmill();
  workout.planExercises.push(exercise);
  workout.cursor=workout.planExercises.length-1;
  dayIndex=day;
  view='workout';
  persist();
  dialog.close();
  render(true);
  screen.querySelector('#workout-exercise')?.focus({preventScroll:true});
  toast(exercise[1]+' added to this workout.');
}
