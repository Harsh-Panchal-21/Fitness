function scheduledAdditions(state,day) {
  return state.trainingAdditions?.[day]??[];
}
function scheduledDay(state,index,mode='full') {
  const day=planetFitnessDays[index];
  const base=applyTreadmillTarget([...day.exercises,...scheduledAdditions(state,index)],state.cardioSettings?.targets[index]);
  const plan=mode==='express'?expressPlan(index,base):base;
  const overrides=state.trainingOverrides?.[index]??{};
  const included=new Set();
  const exercises=plan.flatMap(exercise=>{
    const replacement=overrides[exercise[0]];
    if (replacement===null) return [];
    const item=replacement?[...replacement.slice(0,3),exercise[3],...replacement.slice(4)]:exercise;
    if (included.has(item[0])) return [];
    included.add(item[0]);
    return [item];
  });
  return {...day,exercises};
}
function mergeTrainingOverrides(current,incoming={}) {
  if (!incoming||typeof incoming!=='object'||Array.isArray(incoming)) throw new Error('The backup contains invalid exercise changes.');
  const overrides={};
  for (const day of planetFitnessDays.keys()) {
    const entries=Object.entries(incoming[day]??{});
    const validated=Object.fromEntries(entries.map(([original,replacement])=>{
      if (!exerciseDefinitions.has(original)&&!/^custom-[a-f0-9-]{36}$/.test(original)) throw new Error('The backup contains an invalid exercise change.');
      return [original,replacement===null||replacement===false?replacement:normalizeAdditions([replacement],[])[0]];
    }));
    overrides[day]={...validated,...current.trainingOverrides?.[day]};
  }
  return overrides;
}
function allExerciseDefinitions(state) {
  const definitions=new Map(exerciseDefinitions);
  for (const session of [...state.history,state.active]) {
    for (const exercise of [...(session?.planExercises??[]),...(session?.additions??[])]) definitions.set(exercise[0],exercise);
  }
  for (const day of planetFitnessDays.keys()) {
    for (const exercise of scheduledAdditions(state,day)) definitions.set(exercise[0],exercise);
  }
  return definitions;
}
function prescription(value) {
  const parts=String(value??'').trim().split(/\s*[-–]\s*/);
  if (parts.length>2||parts.some(part=>!/^\d{1,3}$/.test(part)||Number(part)<1)) throw new Error('Enter a target from 1 to 999, or a range such as 8–12.');
  if (parts.length===2&&Number(parts[0])>=Number(parts[1])) throw new Error('Enter the smaller number first in the range.');
  return parts.map(Number).join('–');
}
function exerciseSets(value) {
  const number=Number(value);
  if (!Number.isInteger(number)||number<1||number>20) throw new Error('Enter 1 to 20 sets.');
  return number;
}
function customExercise(id,name,equipment,sets,target,notes,media) {
  if (!/^custom-[a-f0-9-]{36}$/.test(id)||typeof name!=='string'||!name.trim()||name.trim().length>80||
    typeof equipment!=='string'||equipment.length>80||typeof notes!=='string'||notes.length>240) throw new Error('Enter an exercise name of up to 80 characters.');
  return [id,name.trim(),equipment.trim()||'Custom exercise',exerciseSets(sets),prescription(target),'reps',notes.trim(),null,customExerciseMedia(media)];
}
function normalizeAdditions(rows,base) {
  if (!Array.isArray(rows)) throw new Error('The backup contains an invalid training schedule.');
  const used=new Set(base.map(exercise=>exercise[0]));
  return rows.map(row=>{
    if (!Array.isArray(row)||typeof row[0]!=='string'||used.has(row[0])) throw new Error('The backup contains a duplicate or invalid scheduled exercise.');
    const id=row[0];
    used.add(id);
    const known=exerciseDefinitions.get(id);
    if (!known) return customExercise(id,row[1],row[2],row[3],row[4],row[6],row[8]);
    return [id,known[1],known[2],exerciseSets(row[3]),prescription(row[4]),known[5],known[6],typeof row[7]==='string'?row[7].slice(0,40):known[7]];
  });
}
function mergeTrainingAdditions(current,incoming) {
  if (incoming!==undefined&&(!incoming||typeof incoming!=='object'||Array.isArray(incoming))) throw new Error('The backup contains an invalid training schedule.');
  const schedule={};
  planetFitnessDays.forEach((day,index)=>{
    const existing=scheduledAdditions(current,index);
    const ids=new Set(existing.map(exercise=>exercise[0]));
    const additional=normalizeAdditions(incoming?.[index]??[],day.exercises).filter(exercise=>!ids.has(exercise[0]));
    if (existing.length||additional.length) schedule[index]=[...existing,...additional];
  });
  return schedule;
}

function customExerciseMedia(media={}) {
  const {photo='',video=''}=media??{};
  let safePhoto='';
  if (photo) {
    const url=new URL(photo);
    if (url.protocol!=='https:'||url.username||url.password||url.href.length>1000) throw new Error('Enter a secure HTTPS photo link.');
    safePhoto=url.href;
  }
  let videoId=video;
  if (video && !/^[\w-]{11}$/.test(video)) {
    const url=new URL(video);
    const hosts=['youtube.com','www.youtube.com','m.youtube.com','youtu.be'];
    if (!hosts.includes(url.hostname)||url.protocol!=='https:') throw new Error('Enter a YouTube video link.');
    videoId=url.hostname==='youtu.be'?url.pathname.slice(1):url.searchParams.get('v')??url.pathname.match(/^\/(?:shorts|embed)\/([\w-]{11})$/)?.[1];
    if (!/^[\w-]{11}$/.test(videoId??'')) throw new Error('Enter a YouTube video link.');
  }
  return {photo:safePhoto,video:videoId};
}
