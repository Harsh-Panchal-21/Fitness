// Local activity calendar. Existing sports and workout entries remain compatible.
const sportTypes=Object.freeze({cricket:'Cricket',pickleball:'Pickleball',tennis:'Tennis',badminton:'Badminton',basketball:'Basketball',soccer:'Soccer',volleyball:'Volleyball',running:'Running',walking:'Walking',cycling:'Cycling',swimming:'Swimming',other:'Other activity'});
let calendarDate=null;
const validGymId=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
function activityDetails(event) {
  const time=event.time??'', location=event.location??'';
  if (typeof time!=='string'||(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))||typeof location!=='string'||location.length>100) throw new Error('Enter a valid time and location.');
  if (event.id!==undefined&&!validGymId(event.id)) throw new Error('Invalid activity ID.');
  return {...(event.id?{id:event.id}:{}),...(time?{time}:{}),...(location.trim()?{location:location.trim()}:{})};
}
function sportEventKey(event) {
  return event.id??[event.date,event.sport??'cricket',event.title,event.time??''].join('|');
}
function normalizeGymEvent(event) {
  if (!event||!validGymId(event.id)||!validDateKey(event.date)||!Number.isInteger(event.plan)||!planetFitnessDays[event.plan]||
      typeof event.title!=='string'||event.title.length>80) throw new Error('Invalid scheduled gym workout.');
  return {date:event.date,plan:event.plan,title:event.title.trim(),...activityDetails(event)};
}
function mergeGymSchedule(current=[],incoming=[]) {
  if(!Array.isArray(incoming)) throw new Error('Invalid gym schedule backup.');
  const map=new Map(incoming.map(event=>{const item=normalizeGymEvent(event);return [item.id,item];}));
  for(const event of current) map.set(event.id,event);
  return [...map.values()];
}
function gymEventCompleted(event) {
  return state.history.some(session=>session.scheduledGymId===event.id);
}
function gymEventActive(event) {
  return state.active?.scheduledGymId===event.id;
}
function activityEventList() {
  const sports=(state.matches??[]).map((event,index)=>({kind:'sport',type:Object.hasOwn(sportTypes,event.sport)?event.sport:'cricket',
    date:event.date,title:event.title,time:event.time,location:event.location,index,status:event.minutes?'completed':'planned',minutes:event.minutes??0}));
  const planned=(state.gymSchedule??[]).filter(event=>!gymEventCompleted(event)&&!gymEventActive(event)).map(event=>({kind:'gym',type:'gym',date:event.date,title:event.title||planetFitnessDays[event.plan].name,
    time:event.time,location:event.location,id:event.id,plan:event.plan,status:'planned'}));
  const complete=state.history.map((session,index)=>{const scheduled=(state.gymSchedule??[]).find(event=>event.id===session.scheduledGymId);return {kind:'session',type:'gym',date:dateKey(new Date(session.start)),title:scheduled?.title||sessionDay(session).name,
    location:scheduled?.location,time:localTimeKey(session.start),index,status:'completed',minutes:Math.floor((session.end-session.start)/60000),sets:counts(session).done};});
  const live=state.active?[{kind:'active',type:'gym',date:dateKey(new Date(state.active.start)),title:sessionDay(state.active).name,time:localTimeKey(state.active.start),status:'active'}]:[];
  return [...sports,...planned,...complete,...live].sort((a,b)=>a.date.localeCompare(b.date)||(a.time??'99:99').localeCompare(b.time??'99:99'));
}
function localTimeKey(timestamp) {
  const d=new Date(timestamp);
  return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
}
function formatActivityTime(time) {
  if(!time) return '';
  const [h,m]=time.split(':').map(Number);
  return timeFormat.format(new Date(2000,0,1,h,m));
}
function calendarDays(key) {
  const date=localDate(key), first=new Date(date.getFullYear(),date.getMonth(),1);
  const start=new Date(first); start.setDate(first.getDate()-(first.getDay()+6)%7);
  const end=new Date(date.getFullYear(),date.getMonth()+1,0);
  const length=Math.ceil(((first.getDay()+6)%7+end.getDate())/7)*7;
  return Array.from({length},(_,i)=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+i));
}
function calendarMonthChange(offset) {
  const d=localDate(calendarDate??dateKey(new Date()));
  const first=new Date(d.getFullYear(),d.getMonth()+offset,1);
  calendarDate=dateKey(first);
}
function activityLabel(event) { return event.type==='gym'?'Gym':sportTypes[event.type]??'Other activity'; }
function activityDot(event) {
  const kind=event.type==='gym'?'gym':event.type==='cricket'?'cricket':event.type==='pickleball'?'pickleball':'other';
  return '<i class="activity-dot dot-'+kind+(event.status==='planned'?' dot-planned':'')+'" aria-hidden="true"></i>';
}
function openCalendar(key=null) {
  calendarDate=key??calendarDate??dateKey(new Date());
  view='calendar';
  if(dialog.open)dialog.close();
  render(true);
}
function activityAgendaRow(event,compact=false) {
  const today=dateKey(new Date());
  const label=event.status==='completed'?'Completed':event.status==='active'?'In progress':'Scheduled';
  const detail=[formatActivityTime(event.time),event.location,event.status==='completed'&&event.minutes!==undefined?activityDuration(event.minutes*60000):'',event.sets!==undefined?event.sets+' sets':''].filter(Boolean).map(clean).join(' · ');
  let actions='';
  if(event.kind==='session') actions='<button class="quiet" data-session="'+event.index+'">Details</button>';
  if(event.kind==='active') actions='<button class="primary" data-action="resume">Resume</button>';
  if(event.kind==='gym') actions=(event.date===today&&!state.active?'<button class="primary" data-calendar-start="'+event.id+'">Start workout</button>':'')+
    '<button class="quiet" data-calendar-edit="gym" data-calendar-id="'+event.id+'">Edit</button>';
  if(event.kind==='sport') actions=(event.status==='planned'&&event.date<=today?'<button class="primary" data-calendar-log="'+event.index+'">Log activity</button>':'')+
    '<button class="quiet" data-calendar-edit="sport" data-calendar-id="'+event.index+'">Edit</button>';
  return '<article class="agenda-event'+(compact?' agenda-compact':'')+'"><div class="agenda-event-top"><div class="activity-type"><span class="activity-icon">'+icon(event.type==='gym'?'training':'target')+'</span><div><small>'+activityLabel(event)+'</small><h3>'+clean(event.title)+'</h3></div></div><span class="activity-status '+event.status+'">'+activityDot(event)+label+'</span></div>'+
    (compact?'<p class="agenda-details">'+dateFormat.format(localDate(event.date))+(detail?' · '+detail:'')+'</p>':detail?'<p class="agenda-details">'+detail+'</p>':'')+
    '<div class="agenda-actions">'+actions+'</div></article>';
}
function calendarView() {
  const today=dateKey(new Date());
  calendarDate??=today;
  const selected=localDate(calendarDate), month=calendarDate.slice(0,7), events=activityEventList(), monthEvents=events.filter(e=>e.date.startsWith(month));
  const byDate=new Map();
  for(const event of events) { const rows=byDate.get(event.date)??[]; rows.push(event); byDate.set(event.date,rows); }
  const dayEvents=byDate.get(calendarDate)??[];
  const gym=monthEvents.filter(e=>e.type==='gym'&&e.status==='completed').length;
  const sports=monthEvents.filter(e=>e.type!=='gym'&&e.status==='completed').length;
  const upcoming=events.filter(e=>e.date>=today&&e.status==='planned');
  const title=new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(selected);
  return '<div class="activity-dashboard"><header class="calendar-page-heading"><div><h1>Activity calendar</h1><p class="muted">Your workouts, sports and upcoming plans.</p></div><button class="primary" data-calendar-add="sport">'+icon('plus')+'Add activity</button></header>'+
    '<section class="calendar-summary" aria-label="Monthly activity summary"><div class="calendar-stat"><span>Gym workouts</span><strong>'+gym+'</strong><small>Completed this month</small></div><div class="calendar-stat"><span>Sports sessions</span><strong>'+sports+'</strong><small>Logged this month</small></div><div class="calendar-stat"><span>Upcoming</span><strong>'+upcoming.length+'</strong><small>Planned activities</small></div></section>'+
    '<div class="calendar-layout"><section class="panel month-panel" aria-labelledby="month-heading"><div class="month-toolbar"><div><h2 id="month-heading">'+title+'</h2></div><div class="month-controls"><button class="quiet calendar-arrow" data-calendar-month="-1" aria-label="Previous month">‹</button><button class="quiet" data-calendar-today>Today</button><button class="quiet calendar-arrow" data-calendar-month="1" aria-label="Next month">›</button></div></div>'+
    '<div class="month-grid"><div class="month-weekdays">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>'<span>'+day+'</span>').join('')+'</div><div class="month-days">'+calendarDays(calendarDate).map(date=>{
      const key=dateKey(date), rows=byDate.get(key)??[];
      const markers=[...new Map(rows.map(event=>[event.type+'|'+event.status,event])).values()];
      return '<button class="month-day'+(key.slice(0,7)!==month?' outside':'')+'" data-calendar-date="'+key+'" aria-pressed="'+(key===calendarDate)+'"'+(key===today?' aria-current="date"':'')+
        ' aria-label="'+clean(new Intl.DateTimeFormat(undefined,{dateStyle:'full'}).format(date))+', '+rows.length+' activities'+(rows.length?', '+clean(rows.map(e=>activityLabel(e)+' '+e.status).join(', ')):'')+'"><span class="month-number">'+date.getDate()+'</span><span class="month-markers">'+markers.slice(0,3).map(activityDot).join('')+(markers.length>3?'<small>+</small>':'')+'</span></button>';
    }).join('')+'</div></div><div class="calendar-legend"><span><i class="activity-dot dot-gym"></i>Gym</span><span><i class="activity-dot dot-cricket"></i>Cricket</span><span><i class="activity-dot dot-pickleball"></i>Pickleball</span><span><i class="activity-dot dot-other"></i>Other sports</span><span><i class="activity-dot dot-gym dot-planned"></i>Planned</span></div></section>'+
    '<section class="panel day-agenda"><div class="agenda-heading"><div><p class="muted">'+(calendarDate===today?'Today':'Selected day')+'</p><h2>'+new Intl.DateTimeFormat(undefined,{weekday:'long',month:'short',day:'numeric'}).format(selected)+'</h2></div><span class="agenda-count">'+dayEvents.length+'</span></div>'+
    '<div class="agenda-add-actions"><button class="primary" data-calendar-add="gym">'+icon('training')+'Schedule gym</button><button class="quiet" data-calendar-add="sport">'+icon('plus')+'Add sport</button></div>'+
    (dayEvents.length?'<div class="agenda-list">'+dayEvents.map(event=>activityAgendaRow(event)).join('')+'</div>':'<div class="agenda-empty"><span class="circle">'+icon('calendar')+'</span><h3>No activities yet</h3><p class="muted">Add a workout or sport for this date.</p></div>')+'</section></div>'+
    '<section class="panel upcoming-panel"><div class="section-title"><div><h2>Upcoming schedule</h2><p class="muted">Your next planned gym and sports sessions.</p></div></div>'+
    (upcoming.length?'<div class="upcoming-list">'+upcoming.slice(0,12).map(event=>activityAgendaRow(event,true)).join('')+'</div>':'<p class="muted">Nothing scheduled yet.</p>')+'</section></div>';
}
function showActivityEditor(kind='sport',identifier=null,log=false) {
  const gym=kind==='gym', existing=identifier===null?null:gym?(state.gymSchedule??[]).find(e=>e.id===identifier):state.matches?.[Number(identifier)];
  if(identifier!==null&&!existing)return;
  const date=existing?.date??calendarDate??dateKey(new Date());
  const options=(entries,selected)=>entries.map(([value,name])=>'<option value="'+value+'"'+(String(value)===String(selected)?' selected':'')+'>'+clean(name)+'</option>').join('');
  modal(existing?log?'Log sports activity':gym?'Edit scheduled gym':'Edit sports activity':gym?'Schedule gym workout':'Add sports activity',
    '<form id="activity-form" class="schedule-form activity-form" data-activity-kind="'+kind+'"'+(existing?' data-activity-id="'+identifier+'"':'')+'>'+
    (gym?'<label>Workout plan<select name="plan">'+options(planetFitnessDays.map((day,i)=>[i,day.name]),existing?.plan??dayIndex)+'</select></label>':
      '<label>Sport<select name="sport">'+options(Object.entries(sportTypes),existing?.sport??'cricket')+'</select></label>')+
    '<div class="calendar-form-row"><label>Date<input type="date" required name="date" value="'+date+'"></label><label>Time (optional)<input type="time" name="time" value="'+clean(existing?.time)+'"></label></div>'+
    '<label>'+ (gym?'Workout name (optional)':'Activity name (optional)')+'<input name="title" maxlength="80" value="'+clean(existing?.title)+'" placeholder="'+(gym?'Gym session':'Match, practice or session')+'"></label>'+
    '<label>Location (optional)<input name="location" maxlength="100" value="'+clean(existing?.location)+'" placeholder="'+(gym?'Planet Fitness':'Court, gym or field')+'"></label>'+
    (!gym?'<label>Minutes played (leave blank to schedule)<input name="minutes" type="number" min="1" max="1440" inputmode="numeric" value="'+(existing?.minutes??'')+'"'+(log?' required':'')+'></label><p class="muted">Enter the actual duration after playing to mark this activity completed.</p>':'<p class="muted">Start the scheduled workout on its date. When you finish it, your completed workout appears automatically.</p>')+
    '<p class="muted" data-activity-error role="status"></p><button class="primary" type="submit">'+(existing?'Save changes':gym?'Schedule workout':'Save activity')+'</button>'+
    (existing?'<button class="quiet activity-delete" type="button" data-calendar-remove="'+kind+'" data-calendar-id="'+identifier+'">Remove activity</button>':'')+'</form>');
  if(log)dialog.querySelector('[name="minutes"]')?.focus();
}
function updateActivityForm(form) { form.querySelector('[data-activity-error]').textContent=''; }
function saveActivity(form) {
  const fields=new FormData(form), gym=form.dataset.activityKind==='gym', id=form.dataset.activityId;
  const date=fields.get('date'), title=String(fields.get('title')??'').trim(), time=fields.get('time')??'', location=fields.get('location')??'';
  try {
    if(!validDateKey(date)) throw new Error('Choose a valid date.');
    if(gym) {
      const event=normalizeGymEvent({id:id??crypto.randomUUID(),date,plan:Number(fields.get('plan')),title,time,location});
      state.gymSchedule??=[];
      if(id!==undefined) { const index=state.gymSchedule.findIndex(item=>item.id===id); if(index<0||gymEventActive(event)||gymEventCompleted(event))throw new Error('That workout is no longer available to edit.'); state.gymSchedule[index]=event; }
      else state.gymSchedule.push(event);
    } else {
      const sport=fields.get('sport'), minutes=Number(fields.get('minutes')??0);
      if(!Object.hasOwn(sportTypes,sport))throw new Error('Choose an activity type.');
      if(minutes>0&&date>dateKey(new Date()))throw new Error('Log the time after the activity has taken place.');
      state.matches??=[];
      if(id!==undefined&&!state.matches[Number(id)])throw new Error('That activity no longer exists.');
      const previous=id===undefined?null:state.matches[Number(id)];
      const event=backupMatch({date,title:title||sportTypes[sport]+' session',sport,minutes,time,location,id:previous?.id??crypto.randomUUID()});
      if(id===undefined)state.matches.push(event);else state.matches[Number(id)]=event;
    }
    persist();openCalendar(date);toast('Activity saved.');
  } catch(error) { form.querySelector('[data-activity-error]').textContent=error.message; }
}
function handleCalendarClick(button) {
  const d=button.dataset;
  if(d.calendarDate!==undefined){if(validDateKey(d.calendarDate)){calendarDate=d.calendarDate;render();screen.querySelector('[data-calendar-date="'+calendarDate+'"]')?.focus({preventScroll:true});}return true;}
  if(d.calendarMonth!==undefined){calendarMonthChange(Number(d.calendarMonth));render();screen.querySelector('[data-calendar-month="'+d.calendarMonth+'"]')?.focus({preventScroll:true});return true;}
  if(d.calendarToday!==undefined){calendarDate=dateKey(new Date());render();return true;}
  if(d.calendarPlan!==undefined){dayIndex=Number(d.calendarPlan);calendarDate=dateKey(new Date());showActivityEditor('gym');return true;}
  if(d.calendarAdd){showActivityEditor(d.calendarAdd);return true;}
  if(d.calendarEdit){showActivityEditor(d.calendarEdit,d.calendarId);return true;}
  if(d.calendarLog!==undefined){showActivityEditor('sport',d.calendarLog,true);return true;}
  if(d.calendarStart){const event=(state.gymSchedule??[]).find(item=>item.id===d.calendarStart);if(event&&event.date===dateKey(new Date())&&!state.active&&!gymEventCompleted(event)){dayIndex=event.plan;startWorkout('full',event.id);}return true;}
  if(d.calendarRemove){modal('Remove activity?','<p>This removes the scheduled or logged activity from your calendar.</p><div class="agenda-actions"><button class="quiet" data-calendar-edit="'+d.calendarRemove+'" data-calendar-id="'+d.calendarId+'">Cancel</button><button class="primary" data-calendar-confirm-remove="'+d.calendarRemove+'" data-calendar-id="'+d.calendarId+'">Remove activity</button></div>');return true;}
  if(d.calendarConfirmRemove){if(d.calendarConfirmRemove==='gym')state.gymSchedule=(state.gymSchedule??[]).filter(e=>e.id!==d.calendarId);else state.matches?.splice(Number(d.calendarId),1);persist();dialog.close();render();toast('Activity removed.');return true;}
  return false;
}
