const treadmillMaxSeconds=24*60*60-1;

function treadmillElapsed(timer,now=Date.now()) {
  if (!timer) return 0;
  const running=timer.since==null?0:Math.max(0,now-timer.since);
  return Math.min(treadmillMaxSeconds*1000,(timer.elapsed??0)+running);
}
function treadmillSeconds(session) {
  return Math.floor(treadmillElapsed(session?.treadmillTimer)/1000);
}
function treadmillEntry(session) {
  const set=session?.sets?.treadmill?.[0];
  return set?.done?set:null;
}
function treadmillDuration(session) {
  return Number(treadmillEntry(session)?.amount)||0;
}
function pendingTreadmillSeconds(session) {
  return !treadmillEntry(session) && availableSetSpace(session,'treadmill')
    ? treadmillSeconds(session) : 0;
}
function treadmillTarget(exercise) {
  return exercise[4]+' min'+(exercise[7]?' · '+exercise[7]:'');
}
function treadmillEditor(exercise) {
  const session=state.active;
  const timer=session.treadmillTimer;
  const distance=timer?.distance??treadmillEntry(session)?.distance??'';
  return '<section class="treadmill-timer" data-treadmill-editor aria-label="Treadmill timer"><div class="treadmill-digits"><div><strong>Elapsed time</strong><p>'+treadmillTarget(exercise)+'</p></div><output data-treadmill-time>'+clock(treadmillSeconds(session)*1000)+'</output></div>'+
    '<progress class="session-progress" data-treadmill-progress value="0" max="'+Number(exercise[4])*60+'" aria-label="Treadmill time toward target"></progress>'+
    '<p class="muted treadmill-status" data-treadmill-status></p>'+
    '<label class="treadmill-distance">Distance shown on treadmill (mi, optional)<input data-treadmill-distance type="number" min="0" max="999" step="any" inputmode="decimal" value="'+clean(distance)+'" placeholder="0.00"></label>'+
    '<div class="treadmill-actions"><button class="secondary" data-action="treadmill-toggle" data-treadmill-toggle>Start timer</button>'+
    '<button class="primary" data-action="treadmill-save" data-treadmill-save>Save time</button></div>'+
    '<details class="treadmill-manual"><summary>Enter console time manually</summary><p class="muted">Use the time shown on the treadmill if you forgot to start the app timer.</p><div>'+
    '<label>Minutes<input data-treadmill-minutes type="number" min="0" max="1439" step="1" inputmode="numeric" placeholder="8"></label>'+
    '<label>Seconds<input data-treadmill-seconds type="number" min="0" max="59" step="1" inputmode="numeric" placeholder="0"></label>'+
    '<button class="quiet" data-action="treadmill-manual">Save entered time</button></div></details>'+timerSettings()+'</section>';
}
function refreshTreadmill() {
  if (!state.active) return;
  const timer=state.active.treadmillTimer;
  const elapsed=treadmillElapsed(timer);
  const seconds=Math.floor(elapsed/1000);
  const running=timer?.since!=null;
  const saved=treadmillEntry(state.active);
  const exercise=sessionDay(state.active).exercises.find(item=>item[0]==='treadmill');
  if (running && exercise && !treadmillAlerted && seconds>=Number(exercise[4])*60) {
    treadmillAlerted=true;
    playTimerSound();
    toast('Treadmill target reached.');
  }
  document.querySelectorAll('[data-treadmill-editor]').forEach(editor=>{
    editor.querySelector('[data-treadmill-time]').textContent=clock(seconds*1000);
    editor.querySelector('[data-treadmill-progress]').value=seconds;
    editor.querySelector('[data-treadmill-status]').textContent=saved?'Time saved to this workout.':running?'Timer running':elapsed?'Timer paused':'Ready to start';
    const toggle=editor.querySelector('[data-treadmill-toggle]');
    toggle.textContent=running?'Pause timer':elapsed?'Resume timer':'Start timer';
    toggle.disabled=Boolean(saved);
    const save=editor.querySelector('[data-treadmill-save]');
    save.textContent=saved?'Time saved':'Save time';
    save.disabled=Boolean(saved)||seconds<1;
  });
}
function treadmillState() {
  return state.active.treadmillTimer??={elapsed:treadmillDuration(state.active)*1000,since:null,distance:treadmillEntry(state.active)?.distance??''};
}
function pauseTreadmill() {
  const timer=state.active?.treadmillTimer;
  if (!timer||timer.since===null) return;
  timer.elapsed=treadmillElapsed(timer);
  timer.since=null;
  persist();
}
function saveTreadmillTime(seconds) {
  if (!Number.isInteger(seconds)||seconds<1||seconds>treadmillMaxSeconds) return false;
  const timer=treadmillState();
  timer.elapsed=seconds*1000;
  timer.since=null;
  const set=record('treadmill',0);
  set.amount=String(seconds);
  set.done=true;
  set.distance=timer.distance;
  persist();
  return true;
}
function treadmillAction(button) {
  if (!state.active) return;
  const editor=button.closest('[data-treadmill-editor]');
  const distance=editor.querySelector('[data-treadmill-distance]');
  const timer=treadmillState();
  if (button.dataset.action==='treadmill-toggle') {
    if (timer.since===null) {
      armTimerAudio();
      timer.since=Date.now();
      persist();
    } else pauseTreadmill();
    refreshTreadmill();
    return;
  }
  if (!distance.reportValidity()) return;
  timer.distance=distance.value;
  let seconds=treadmillSeconds(state.active);
  if (button.dataset.action==='treadmill-manual') {
    const minutes=editor.querySelector('[data-treadmill-minutes]');
    const remainder=editor.querySelector('[data-treadmill-seconds]');
    if (!minutes.reportValidity()||!remainder.reportValidity()) return;
    seconds=60*Number(minutes.value)+Number(remainder.value);
  }
  if (!saveTreadmillTime(seconds)) { toast('Enter a time of at least one second.'); return; }
  render();
  refreshTreadmill();
  toast('Treadmill time saved.');
}
function treadmillInput(input) {
  if (!state.active||!input.validity.valid) return;
  treadmillState().distance=input.value;
  const saved=treadmillEntry(state.active);
  if (saved) saved.distance=input.value;
  persist();
}

function validTreadmillTarget(minutes) {
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 1439;
}

function parseCardioSettings(settings) {
  if (settings === undefined) return undefined;
  if (!Array.isArray(settings?.targets) || settings.targets.length !== 3 ||
      !settings.targets.every(validTreadmillTarget) ||
      !Number.isInteger(settings.weeklyGoal) || settings.weeklyGoal < 0 || settings.weeklyGoal > 10080) {
    throw new Error('Enter a treadmill target for each day and a valid weekly goal.');
  }
  return {targets: settings.targets.slice(), weeklyGoal: settings.weeklyGoal};
}

function applyTreadmillTarget(exercises, minutes) {
  if (!validTreadmillTarget(minutes)) return exercises;
  return exercises.map(exercise => {
    if (exercise[0] !== 'treadmill') return exercise;
    const updated = [...exercise];
    updated[4] = String(minutes);
    return updated;
  });
}

function treadmillPace(seconds, miles) {
  if (!(Number(seconds) > 0 && Number(miles) > 0)) return '';
  const pace = Math.round(Number(seconds) / Number(miles));
  return Number.isSafeInteger(pace) && pace > 0 ? clock(pace * 1000) + ' / mi' : '';
}

function showTreadmillSettings() {
  const settings = state.cardioSettings;
  const dailyFields = planetFitnessDays.slice(0,3).map((day, index) => {
    const target = settings?.targets[index] ?? day.exercises.find(exercise => exercise[0] === 'treadmill')[4];
    return '<label>Day ' + (index + 1) + ' treadmill target (min)<input required type="number" min="1" max="1439" name="day-' + index + '" value="' + target + '"></label>';
  }).join('');
  modal('Treadmill settings',
    '<p class="cue">Daily targets apply to new workouts. Set a weekly goal to track your saved walks in Progress.</p>' +
    '<form id="cardio-settings-form" class="schedule-form">' + dailyFields +
    '<label>Weekly goal (min, optional)<input type="number" min="1" max="10080" name="goal" value="' + (settings?.weeklyGoal || '') + '"></label>' +
    '<p role="status" class="muted" data-cardio-error></p><button class="primary" type="submit">Save settings</button></form>');
}

function saveTreadmillSettings(form) {
  const data = new FormData(form);
  try {
    state.cardioSettings = parseCardioSettings({
      targets: [0, 1, 2].map(index => Number(data.get('day-' + index))),
      weeklyGoal: Number(data.get('goal'))
    });
  } catch (error) {
    form.querySelector('[data-cardio-error]').textContent = error.message;
    return;
  }
  persist();
  dialog.close();
  render();
  screen.querySelector('[data-action="treadmill-settings"]')?.focus({preventScroll:true});
  toast('Treadmill settings saved.');
}

function weeklyTreadmillCard() {
  const dates = weekDays(weekOffset);
  const sessions = state.history.filter(session => session.start >= +dates[0] && session.start < +dates[7]);
  const seconds = sessions.reduce((sum, session) => sum + treadmillDuration(session), 0);
  const miles = sessions.reduce((sum, session) => sum + (Number(treadmillEntry(session)?.distance) || 0), 0);
  const goal = state.cardioSettings?.weeklyGoal;
  return '<section class="panel feature-panel weekly-treadmill"><div class="section-title"><h2>Weekly treadmill</h2>' +
    '<button class="quiet" data-action="treadmill-settings">Treadmill settings</button></div>' +
    '<p class="muted">Week of ' + dateFormat.format(dates[0]) + '</p>' +
    '<p class="weekly-treadmill-total">' + clock(seconds * 1000) + ' walked' + (miles ? ' · ' + miles.toFixed(2) + ' mi logged' : '') + '</p>' +
    (goal ? '<progress class="session-progress" max="' + goal * 60 + '" value="' + Math.min(seconds, goal * 60) + '" aria-label="Weekly treadmill goal progress"></progress>' +
      '<p class="muted">' + goal + ' min goal' + (seconds >= goal * 60 ? ' · Goal reached' : '') + '</p>' : '') + '</section>';
}
