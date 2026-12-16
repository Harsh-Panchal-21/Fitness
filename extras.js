const alternativeExercises = [
  ['machine-row','Seated row machine','Chest-supported row machine',3,'8–12','reps','Adjust the seat and chest pad so you can reach the handles with a slight forward reach. Keep your chest on the pad, pull toward your lower ribs, then return slowly.'],
  ['push-up','Push-up','Clear floor space',3,'8–12','reps','Keep your body in one line and bend your elbows to lower your chest toward the floor. Press back up smoothly. Use a stable elevated surface if you need an easier angle.'],
  ['bodyweight-squat','Bodyweight squat','Clear floor space',3,'12–15','reps','Stand with feet comfortably apart. Bend your knees and hips to sit between your feet, keeping your whole foot grounded. Stand back up smoothly.'],
  ['walk-floor','Easy walk','Indoor walking area or outdoor path',1,'8','minutes','Walk at an easy pace on a clear, level route. Use your phone’s timer and record the total minutes.'],
  ['db-pullover','Dumbbell pullover','Dumbbell · Flat bench',3,'10–12','reps','Lie on the bench holding one light dumbbell in both hands above your chest. Keep a slight elbow bend and lower it behind your head only as far as comfortable. Bring it back above your chest without arching your lower back.'],
  ['db-reverse-fly','Dumbbell reverse fly','Light dumbbells',2,'12–15','reps','Hinge at your hips and keep a slight bend in your elbows. Raise your arms out to the sides, then lower slowly without swinging.'],
  ['db-curl','Standing dumbbell curl','Dumbbells',2,'10–12','reps','Keep your elbows near your ribs and curl the dumbbells with palms facing up. Lower slowly without rocking your body.'],
  ['db-triceps','Dumbbell overhead triceps extension','One dumbbell',2,'10–12','reps','Hold one light dumbbell with both hands overhead. Keep your ribs down and elbows pointing forward as you bend them to lower the weight behind your head. Straighten your arms slowly.'],
  ['band-pallof','Resistance-band Pallof press','Resistance band · Secure chest-height anchor',2,'10','each side','Stand sideways to the anchor, hold the band at chest height, and press your hands straight ahead while keeping your torso still. Switch sides.'],
  ['hamstring-walkout','Hamstring bridge walkout','Mat',2,'6–8','reps','Start in a glute bridge. Keep your hips lifted as you take small heel steps away, then walk your feet back in. Out and back counts as one rep.'],
  ['lying-adduction','Side-lying inner-thigh raise','Mat',2,'12–15','each side','Lie on your side with the top foot planted in front of the bottom leg. Raise the straight bottom leg a few inches, then lower it slowly. Switch sides.'],
  ['band-chop','Resistance-band wood chop','Resistance band · Secure shoulder-height anchor',3,'8','each side','Stand sideways to the anchor and pull the band diagonally toward the far hip as you turn your chest and hips. Return slowly and switch sides.']
];

const swapOptions = {
  'machine-chest':['bench','push-up'],
  'seated-row':['machine-row','chest-row'],
  'seated-calf':['calf'],
  leg:['goblet','bodyweight-squat'],
  'machine-incline':['incline'],
  'single-row':['machine-row','chest-row'],
  'machine-row':['seated-row','chest-row'],
  treadmill:['walk-floor'],
  lat:['db-pullover'],
  face:['db-reverse-fly'],
  'cable-curl':['db-curl'],
  'rope-pressdown':['db-triceps'],
  pallof:['band-pallof'],
  'seated-leg-curl':['hamstring-walkout'],
  'hip-adduction':['lying-adduction'],
  woodchop:['band-chop']
};

const unweightedAlternatives = new Set(['push-up','bodyweight-squat','walk-floor','band-pallof','band-chop','hamstring-walkout','lying-adduction']);

const exerciseDefinitions = new Map([...originalDays,...planetFitnessDays]
  .flatMap(day=>day.exercises).concat(alternativeExercises).map(exercise=>[exercise[0],exercise]));

function baseSessionDay(session) {
  const day=programDays(session.version)[session.day];
  if (!session.additions?.length && !session.treadmillTargetMinutes && session.mode!=='express') return day;
  const exercises=[...day.exercises,...(session.additions??[])];
  const withTarget=applyTreadmillTarget(exercises,session.treadmillTargetMinutes);
  return {...day,exercises:session.mode==='express'?expressPlan(session.day,withTarget):withTarget};
}
function plannedOptions(exercise) {
  return [exercise,...(swapOptions[exercise[0]]??[]).map(id=>{
    const alternative=[...exerciseDefinitions.get(id)];
    // Keep the planned number of working sets, and use the variation's rep target.
    alternative[3]=exercise[3];
    if (id==='walk-floor') alternative[4]=exercise[4];
    return alternative;
  })];
}
function sessionVariants(session,index) {
  const exercises=baseSessionDay(session).exercises;
  const used=new Set(exercises.map(exercise=>exercise[0]));
  for (const earlier of exercises.slice(0,index)) {
    for (const option of swapOptions[earlier[0]]??[]) used.add(option);
  }
  const [base,...options]=plannedOptions(exercises[index]);
  return [base,...options.filter(exercise=>!used.has(exercise[0]))];
}
function savedSets(session,id) {
  return (session.sets[id]??[]).filter(set=>set?.done);
}
function sessionSlotDone(session,index) {
  return sessionVariants(session,index).reduce((count,exercise)=>count+savedSets(session,exercise[0]).length,0);
}
function availableSetSpace(session,id) {
  const index=sessionDay(session).exercises.findIndex(exercise=>exercise[0]===id);
  if (index<0) return false;
  return sessionSlotDone(session,index)<baseSessionDay(session).exercises[index][3];
}
function sessionLogExercises(session) {
  return baseSessionDay(session).exercises.flatMap((base,index)=>
    sessionVariants(session,index).filter(exercise=>exercise[0]===(session.swaps?.[index]??base[0])||savedSets(session,exercise[0]).length));
}
function recentExerciseSets(history,id) {
  return history.map(session=>({session,sets:savedSets(session,id)})).filter(item=>item.sets.length);
}
function weightSuggestion(history,exercise) {
  const [id,,,target,range]=exercise;
  if (!setType(exercise).canWeight) return '';
  const last=recentExerciseSets(history,id).find(item=>item.sets.some(set=>Number(set.weight)>0));
  if (!last) return null;
  const weight=Number(last.sets.find(set=>Number(set.weight)>0).weight);
  const planned=sessionLogExercises(last.session).find(item=>item[0]===id);
  const top=Number(range.split('–').at(-1));
  const effort=last.session.effort?.[id];
  if (effort==='too-heavy') return {message:'Try a lighter setting than '+weight+' lb. Last time you marked it too heavy.',weight:null};
  if (effort==='controlled'&&planned&&last.sets.length>=target&&last.sets.length>=planned[3]&&last.sets.every(set=>Number(set.weight)===weight&&Number(set.amount)>=top)) {
    return {message:'Try the next small increase above '+weight+' lb. You reached the rep target on every set and marked the weight controlled.',weight:null};
  }
  return {message:'Start around '+weight+' lb, your last logged working weight.',weight};
}
function dateKey(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function localDate(key) {
  const [year,month,day]=key.split('-').map(Number);
  return new Date(year,month-1,day);
}
function validDateKey(value) {
  return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&dateKey(localDate(value))===value;
}
function matchSchedule(matches,today=new Date()) {
  const next=(matches??[]).filter(match=>match.date>=dateKey(today)).sort((a,b)=>a.date.localeCompare(b.date))[0];
  if (!next) return null;
  const legsBy=localDate(next.date);
  legsBy.setDate(legsBy.getDate()-3);
  return {next,legsBy,alreadyClose:dateKey(legsBy)<dateKey(today)};
}
function backupMatch(match) {
  if (!match||!validDateKey(match.date)||typeof match.title!=='string'||!match.title.trim()||match.title.length>80) throw new Error('The backup contains an invalid match.');
  return {date:match.date,title:match.title.trim(),sport:match.sport==='pickleball'?'pickleball':'cricket'};
}
function backupSession(value,finished) {
  if (!value||!Number.isInteger(value.day)||!planetFitnessDays[value.day]||!Number.isFinite(value.start)||value.start<0||value.start>8640000000000000||
    (value.version!==undefined&&value.version!==2&&value.version!==3&&value.version!==programVersion)||
    (finished&&(!Number.isFinite(value.end)||value.end<value.start||value.end>8640000000000000))) throw new Error('The backup contains an invalid workout.');
  const session={day:value.day,version:value.version,start:value.start,sets:{}};
  if (value.mode==='express') session.mode='express';
  if (value.treadmillTargetMinutes!==undefined) {
    if (!validTreadmillTarget(value.treadmillTargetMinutes)) throw new Error('The backup contains an invalid treadmill target.');
    session.treadmillTargetMinutes=value.treadmillTargetMinutes;
  }
  session.additions=normalizeAdditions(value.additions??[],programDays(value.version)[value.day].exercises);
  const day=baseSessionDay(session);
  const allowed=new Map(day.exercises.flatMap((_,index)=>sessionVariants(session,index)).map(exercise=>[exercise[0],exercise]));
  if (!value.sets||typeof value.sets!=='object'||Array.isArray(value.sets)) throw new Error('The backup is missing exercise sets.');
  for (const [id,sets] of Object.entries(value.sets)) {
    if (!allowed.has(id)||!Array.isArray(sets)||sets.length>allowed.get(id)[3]) throw new Error('The backup contains an invalid exercise.');
    session.sets[id]=sets.map(set=>{
      if (set===null) return null;
      if (!set||typeof set.done!=='boolean') throw new Error('The backup contains an invalid set.');
      const numeric=(entry,max)=>{
        if (entry===''||entry===undefined) return '';
        if (!['number','string'].includes(typeof entry)||!String(entry).trim()||!Number.isFinite(Number(entry))||Number(entry)<0||Number(entry)>max) throw new Error('The backup contains an invalid set value.');
        return String(Number(entry));
      };
      const amount=numeric(set.amount,id==='treadmill'?treadmillMaxSeconds:999);
      const cleanSet={amount,weight:numeric(set.weight,9999),done:set.done};
      return id==='treadmill'?{...cleanSet,distance:numeric(set.distance,999)}:cleanSet;
    });
  }
  session.swaps={};
  for (const [index,id] of Object.entries(value.swaps??{})) {
    if (!day.exercises[index]||!sessionVariants(session,Number(index)).some(exercise=>exercise[0]===id)) throw new Error('The backup contains an invalid substitution.');
    session.swaps[index]=id;
  }
  session.effort={};
  for (const [id,effort] of Object.entries(value.effort??{})) {
    if (!allowed.has(id)||!['controlled','challenging','too-heavy'].includes(effort)) throw new Error('The backup contains an invalid effort rating.');
    session.effort[id]=effort;
  }
  if (finished) return {...session,end:value.end,rating:Object.hasOwn(sessionRatings,value.rating)?value.rating:undefined,notes:typeof value.notes==='string'?value.notes.slice(0,500):''};
  const cursor=Number.isInteger(value.cursor)&&day.exercises[value.cursor]?value.cursor:0;
  if (value.treadmillTimer&&allowed.has('treadmill')) {
    const {elapsed,distance}=value.treadmillTimer;
    if (!Number.isFinite(elapsed)||elapsed<0||elapsed>treadmillMaxSeconds*1000||
      (distance!==undefined&&distance!==''&&(typeof distance!=='string'||!distance.trim()||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>999))) {
      throw new Error('The backup contains an invalid treadmill timer.');
    }
    session.treadmillTimer={elapsed,since:null,distance:distance??''};
  }
  const warmup=Array.isArray(value.warmup)?[...new Set(value.warmup.filter(step=>Number.isInteger(step)&&step>=0&&step<warmupItems.length))]:[];
  return {...session,cursor,restUntil:0,warmup};
}
function mergeBackup(current,raw) {
  const backup=JSON.parse(raw);
  if (backup?.format!=='crease-strength-backup'||backup.version!==1||!Array.isArray(backup.history)||!Array.isArray(backup.matches)||!Array.isArray(backup.favorites)) {
    throw new Error('Choose a Crease Strength JSON backup.');
  }
  const key=session=>session.start+'-'+session.day;
  const history=new Map(current.history.map(session=>[key(session),session]));
  for (const saved of backup.history) {
    const session=backupSession(saved,true);
    if (!history.has(key(session))&&(!current.active||key(current.active)!==key(session))) history.set(key(session),session);
  }
  const active=backup.active?backupSession(backup.active,false):null;
  const matches=new Map((current.matches??[]).map(match=>[match.date+' '+sportName(match)+' '+match.title,match]));
  for (const saved of backup.matches) {
    const match=backupMatch(saved);
    matches.set(match.date+' '+sportName(match)+' '+match.title,match);
  }
  const trainingAdditions=mergeTrainingAdditions(current,backup.trainingAdditions);
  const canRestoreActive=active&&!current.active&&!history.has(key(active));
  const importedSettings=parseCardioSettings(backup.cardioSettings);
  const automaticRestSeconds=current.automaticRestSeconds??([0,60,90,120].includes(backup.automaticRestSeconds)?backup.automaticRestSeconds:undefined);
  const importedProfile=parseTrainerProfile(backup.trainerProfile);
  const importedReadiness=parseTrainerReadiness(backup.trainerReadiness);
  const trainerReadiness=current.trainerReadiness?.date>=(importedReadiness?.date??'')?current.trainerReadiness:importedReadiness;
  const merged={...current,trainerProfile:current.trainerProfile??importedProfile,trainerReadiness,automaticRestSeconds,cardioSettings:current.cardioSettings??importedSettings,history:[...history.values()].sort((a,b)=>b.start-a.start),active:canRestoreActive?active:current.active,matches:[...matches.values()],trainingAdditions};
  const known=allExerciseDefinitions(merged);
  const favorites=new Set(current.favorites??[]);
  for (const id of backup.favorites) {
    if (known.has(id)) favorites.add(id);
  }
  return {
    imported:history.size-current.history.length,
    skippedActive:Boolean(active&&!canRestoreActive&&current.active&&key(active)!==key(current.active)),
    state:{...merged,favorites:[...favorites]}
  };
}
