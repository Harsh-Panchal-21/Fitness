const mealTypes = ['Breakfast','Lunch','Dinner','Snack'];
const quickFoods = [
  ['Rotli / chapati','medium rotli',100,3],
  ['Vegetable shak','½ cup',100,2],
  ['Dal','½ cup',115,8],
  ['Cooked white rice','cup',205,4.25],
  ['Khichdi','cup',220,9],
  ['Plain yogurt','½ cup',75,4],
  ['1% milk','cup',100,8],
  ['Oil or ghee','teaspoon',40,0]
];

let foodDate=null;
const photoDrafts=new WeakMap();
const macroFields=['protein','carbs','fat'];

function foodNumber(value,max) {
  const number=Number(value);
  if (value==='' || value===null || value===undefined || typeof value==='boolean' || !Number.isFinite(number) || number<0 || number>max) throw new Error('Check the portion and nutrition numbers.');
  return Math.round(number*100)/100;
}

function validateFoodItem(item) {
  const name=String(item?.name??'').trim();
  const unit=String(item?.unit??'').trim();
  const quantity=foodNumber(item?.quantity,2000);
  if (!name||name.length>80||!unit||unit.length>40||quantity<=0) throw new Error('Give each food a name, portion amount, and serving unit.');
  // Older meal entries did not include carbs or fat. Unknown is not zero.
  const optional=value=>value===''||value===null||value===undefined?null:foodNumber(value,10000);
  return {name,unit,quantity,calories:foodNumber(item.calories,10000),
    protein:optional(item.protein),carbs:optional(item.carbs),fat:optional(item.fat)};
}

function mergeFoodLog(current=[],incoming=[]) {
  if (!Array.isArray(incoming)||incoming.length>5000) throw new Error('This backup has an invalid meal log.');
  const merged=new Map(current.map(meal=>[meal.id,meal]));
  for (const meal of incoming) {
    if (!meal||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(meal.id)||
        !Number.isSafeInteger(meal.updatedAt)||meal.updatedAt<0||!validDateKey(meal.date)) throw new Error('This backup has an invalid meal.');
    const record={id:meal.id,date:meal.date,updatedAt:meal.updatedAt};
    if (meal.deleted===true) record.deleted=true;
    else {
      if (!mealTypes.includes(meal.type)||!Array.isArray(meal.items)||!meal.items.length||meal.items.length>20) {
        throw new Error('This backup has an invalid meal.');
      }
      record.type=meal.type;
      record.items=meal.items.map(validateFoodItem);
    }
    if ((merged.get(record.id)?.updatedAt??-1)<=record.updatedAt) merged.set(record.id,record);
  }
  return [...merged.values()];
}

function mealTotals(items) {
  const totals={calories:0,protein:0,carbs:0,fat:0,count:items.length,known:{protein:0,carbs:0,fat:0}};
  for (const item of items) {
    totals.calories+=item.quantity*item.calories;
    for (const field of macroFields) {
      if (item[field]!==null&&item[field]!==undefined&&Number.isFinite(Number(item[field]))) {
        totals[field]+=item.quantity*Number(item[field]);
        totals.known[field]++;
      }
    }
  }
  return totals;
}

function formatMacro(totals,field) {
  if (totals.count && !totals.known[field]) return '—';
  const value=Number(totals[field].toFixed(1)).toLocaleString();
  return value+(totals.known[field]<totals.count?'+':'')+' g';
}

function mealSummary(items) {
  const total=mealTotals(items);
  return Math.round(total.calories).toLocaleString()+' kcal · '+formatMacro(total,'protein')+' protein · '+formatMacro(total,'carbs')+' carbs · '+formatMacro(total,'fat')+' fat';
}

function nutritionWeek(date) {
  const days=Array.from({length:7},(_,index)=>{
    const day=localDate(date); day.setDate(day.getDate()+index-6);
    const key=dateKey(day);
    const meals=(state.foodLog??[]).filter(meal=>meal.date===key&&!meal.deleted);
    return {day,key,meals,totals:mealTotals(meals.flatMap(meal=>meal.items))};
  });
  const maximum=Math.max(1,...days.map(day=>day.totals.calories));
  const logged=days.filter(day=>day.meals.length).length;
  return '<section class="panel food-week"><header><div><h2>Last 7 days</h2><p class="muted">'+logged+' of 7 days with meals logged</p></div></header>'+
    '<div class="nutrition-week-list">'+days.map(({day,key,meals,totals})=>
      '<button class="nutrition-week-row" data-food-date="'+key+'" aria-label="'+clean(day.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}))+' · '+(meals.length?Math.round(totals.calories)+' kcal logged':'No meals logged')+'"><span>'+clean(day.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))+'</span>'+
      '<span class="nutrition-bar" aria-hidden="true"><i style="width:'+(totals.calories/maximum*100).toFixed(2)+'%"></i></span><strong>'+(meals.length?Math.round(totals.calories).toLocaleString()+' kcal':'—')+'</strong></button>').join('')+
    '</div><p class="muted food-report-note">Logged amounts only. An empty day means no meals were recorded.</p></section>';
}

// A personal, editable reference, not a hard daily food limit. null hides it.
const defaultNutritionTarget = 2200;
function parseNutritionTarget(value) {
  if (value===undefined||value===null) return value;
  if (!Number.isSafeInteger(value)||value<1800||value>6000) {
    throw new Error('Enter a daily target between 1,800 and 6,000 kcal.');
  }
  return value;
}
function currentNutritionTarget() {
  try {
    const target=parseNutritionTarget(state.nutritionTarget);
    return target===undefined?defaultNutritionTarget:target;
  } catch { return defaultNutritionTarget; }
}
function dailyCalorieStats(calories,target=currentNutritionTarget()) {
  const logged=Math.max(0,Math.round(calories));
  return {
    logged,target,
    remaining:target===null?null:Math.max(0,target-logged),
    above:target===null?null:Math.max(0,logged-target),
    progress:target===null?null:Math.min(logged,target)
  };
}
function calorieTargetCard(totals) {
  const {logged,target,remaining,above,progress}=dailyCalorieStats(totals.calories);
  const number=value=>value.toLocaleString();
  return '<section class="food-calorie-card" aria-label="Daily calories"><header class="food-calorie-head"><h3>Daily calories</h3>'+
    '<button type="button" class="quiet" data-food-target="edit">'+icon('target')+(target===null?'Set target':'Edit target')+'</button></header>'+
    '<div class="food-calorie-stats'+(target===null?' no-target':'')+'"><div class="food-calorie-logged"><span>Calories logged</span><strong>'+number(logged)+'</strong><small>kcal</small></div>'+
    (target===null?'':'<div><span>Daily target</span><strong>'+number(target)+'</strong><small>kcal</small></div><div><span>Remaining</span><strong>'+number(remaining)+'</strong><small>kcal</small></div>')+'</div>'+
    (target===null?'<p class="food-calorie-note">Set a target to see calories remaining.</p>':
      '<progress class="food-calorie-progress" value="'+progress+'" max="'+target+'" aria-label="Calories logged compared with daily target"></progress>'+
      '<p class="food-calorie-note">'+(above>0?number(above)+' kcal above your reference. ':Math.round(100*logged/target)+'% of target logged. ')+
      'Flexible estimate, not a limit.</p>')+'</section>';
}
function showNutritionTarget() {
  const target=currentNutritionTarget();
  modal('Daily calorie target','<form id="nutrition-target-form" class="food-form">'+
    '<p class="cue">Choose a flexible daily calorie reference. It applies to all dates in your log. Your needs may be higher on active days.</p>'+
    '<label>Daily target (kcal)<input type="number" name="target" value="'+(target??defaultNutritionTarget)+'" min="1800" max="6000" step="1" inputmode="numeric" required></label>'+
    '<p class="muted">Targets are estimates, not limits. Eat enough for hunger, activity and recovery.</p>'+
    '<p class="muted" data-target-status role="status"></p><button class="primary" type="submit">Save target</button>'+
    (target===null?'':'<button type="button" class="quiet" data-food-target="disable">Turn off daily target</button>')+'</form>');
}
function setNutritionTarget(value) {
  state.nutritionTarget=parseNutritionTarget(value);
  persist();
}
function submitNutritionTarget(form) {
  try {
    const raw=String(new FormData(form).get('target')??'').trim();
    if (!/^\d+$/.test(raw)) throw new Error('Enter a whole number of calories.');
    setNutritionTarget(Number(raw));
  } catch(error) {
    form.querySelector('[data-target-status]').textContent=error.message;
    return;
  }
  dialog.close();
  render();
  screen.querySelector('[data-food-target="edit"]')?.focus({preventScroll:true});
  toast('Daily calorie target saved.');
}

function nutrition() {
  const date=foodDate??dateKey(new Date());
  const meals=(state.foodLog??[]).filter(meal=>meal.date===date&&!meal.deleted);
  const totals=mealTotals(meals.flatMap(meal=>meal.items));
  const partial=macroFields.some(field=>totals.known[field]<totals.count);
  return '<header class="nutrition-heading"><div><h1>Nutrition</h1><p>Keep a record of meals and portions.</p></div><button class="quiet" data-action="scanner-settings">'+icon('camera')+'Scanner settings</button></header>'+
    '<section class="panel food-hero"><div class="food-hero-copy"><span class="food-hero-icon">'+icon('camera')+'</span><h2>Scan your meal</h2>'+
    '<p>Take a photo, review the estimate, and save your meal.</p><div class="food-hero-actions"><button class="primary" data-action="add-meal">'+icon('camera')+'Scan food</button>'+
    '<button class="quiet" data-action="add-meal-manual">'+icon('plus')+'Log manually</button></div></div></section>'+
    '<div class="nutrition-layout"><div class="nutrition-main"><section class="panel food-day"><div class="food-day-heading"><div><h2>Daily log</h2><p class="muted">'+meals.length+' '+(meals.length===1?'meal':'meals')+' recorded</p></div>'+
    '<div class="food-date-controls"><button class="quiet" data-food-day="-1" aria-label="Previous date">‹</button>'+
    '<label><span class="food-date-label">Log date</span><input id="food-date" type="date" aria-label="Log date" value="'+date+'" max="'+dateKey(new Date())+'"></label>'+
    '<button class="quiet" data-food-day="1" aria-label="Next date"'+(date>=dateKey(new Date())?' disabled':'')+'>›</button></div></div>'+
    calorieTargetCard(totals)+'<div class="food-totals food-macro-totals">'+
    '<div><span>Protein</span><strong>'+formatMacro(totals,'protein')+'</strong></div>'+
    '<div><span>Carbs</span><strong>'+formatMacro(totals,'carbs')+'</strong></div>'+
    '<div><span>Fat</span><strong>'+formatMacro(totals,'fat')+'</strong></div></div>'+
    (partial?'<p class="food-partial muted">— means unknown. + means a partial total from foods with recorded values.</p>':'')+'</section>'+
    '<section class="food-log"><div class="food-log-title"><h2>Meals</h2><button class="quiet" data-action="add-meal-manual">'+icon('plus')+'Add meal</button></div>'+
    (meals.length?meals.map(meal=>
      '<article class="panel food-meal"><div class="food-meal-heading"><div><h3>'+meal.type+'</h3><p>'+mealSummary(meal.items)+'</p></div>'+
      '<button class="quiet" data-meal-edit="'+meal.id+'">Edit</button></div><ul>'+meal.items.map(item=>
        '<li><span>'+clean(item.name)+'</span><span>'+item.quantity+' × '+clean(item.unit)+' · '+Math.round(item.quantity*item.calories)+' kcal</span></li>').join('')+
      '</ul></article>').join(''):'<div class="panel food-empty"><span class="circle">'+icon('utensils')+'</span>'+
      '<h3>No meals logged</h3><p>Scan a meal or enter foods and portions.</p></div>')+'</section></div>'+
    '<aside class="nutrition-side">'+nutritionWeek(date)+
    '<section class="panel food-package"><span class="circle">'+icon('camera')+'</span><div><h2>Packaged food</h2><p class="muted">Look up a barcode or scan a nutrition label.</p></div>'+
    '<button class="quiet" data-action="add-meal-barcode">Scan package</button></section></aside></div>';
}

function foodRow(item={}) {
  return '<fieldset class="food-item" data-food-row><legend>Food</legend>'+
    '<label class="food-name">Food name<input data-food-field="name" maxlength="80" placeholder="e.g. Dal" value="'+clean(item.name)+'"></label>'+
    '<label>Amount<input data-food-field="quantity" type="number" min=".01" max="2000" step=".01" inputmode="decimal" value="'+clean(item.quantity??1)+'"></label>'+
    '<label>One serving is<input data-food-field="unit" maxlength="40" placeholder="e.g. ½ cup" value="'+clean(item.unit??'serving')+'"></label>'+
    '<label>Calories per serving<input data-food-field="calories" type="number" min="0" max="10000" step=".01" inputmode="decimal" value="'+clean(item.calories)+'"></label>'+
    '<label>Protein per serving (g)<input data-food-field="protein" type="number" min="0" max="10000" step=".01" inputmode="decimal" placeholder="Unknown" value="'+clean(item.protein)+'"></label>'+
    '<label>Carbs per serving (g)<input data-food-field="carbs" type="number" min="0" max="10000" step=".01" inputmode="decimal" placeholder="Unknown" value="'+clean(item.carbs)+'"></label>'+
    '<label>Fat per serving (g)<input data-food-field="fat" type="number" min="0" max="10000" step=".01" inputmode="decimal" placeholder="Unknown" value="'+clean(item.fat)+'"></label>'+
    '<button type="button" class="quiet" data-food-remove>Remove food</button></fieldset>';
}

function showMealEditor(id=null,method='photo') {
  const meal=(state.foodLog??[]).find(entry=>entry.id===id&&!entry.deleted);
  if (id&&!meal) return;
  const date=meal?.date??foodDate??dateKey(new Date());
  const previous=meal?.updatedAt??'';
  const scanOpen=!meal&&method==='photo';
  modal(meal?'Edit meal':'Log a meal','<form id="meal-form" class="food-form" data-meal-id="'+clean(id)+'" data-version="'+previous+'" data-date="'+date+'">'+
    '<label>Meal<select name="meal-type">'+mealTypes.map(type=>'<option'+(type===(meal?.type??'Lunch')?' selected':'')+'>'+type+'</option>').join('')+'</select></label>'+
    '<details class="food-scan"'+(scanOpen?' open':'')+'><summary>Photo scanner</summary>'+
    '<div class="food-scan-body"><label>Photo type<select name="photo-mode"><option value="meal">Meal photo</option>'+
    '<option value="label"'+(method==='barcode'?' selected':'')+'>Nutrition label</option></select></label>'+
    '<div class="food-photo-picker"><img data-food-preview alt="Selected meal photo" hidden><div class="food-photo-placeholder">'+icon('camera')+'<span>Photograph your meal or label</span></div>'+
    '<div class="food-photo-actions"><label class="secondary food-file-button">'+icon('camera')+'Take photo<input name="meal-photo" type="file" accept="image/*" capture="environment" aria-label="Take meal photo"></label>'+
    '<label class="quiet food-file-button">Choose photo<input name="meal-gallery" type="file" accept="image/*" aria-label="Choose meal photo"></label></div></div>'+
    '<label>Portion notes<textarea name="meal-notes" rows="2" maxlength="400" placeholder="4 rotli, 1 cup shak, 1 teaspoon ghee"></textarea></label>'+
    '<button class="primary" type="button" data-food-lookup="photo">'+icon('camera')+'Analyze photo</button>'+
    '<p class="muted">Analyze photo sends your photo and notes through your Vercel backend to OpenAI for an estimate. Review the result before saving.</p>'+
    (!scannerConnection?.key?'<p class="muted">Set up your Vercel scanner before choosing a photo.</p><button type="button" class="quiet" data-action="scanner-settings">Scanner settings</button>':'')+
    '</div></details><details class="food-scan"'+(method==='barcode'?' open':'')+'><summary>Barcode lookup</summary><div class="food-scan-body">'+
    '<div class="food-barcode"><label>Barcode<input name="barcode" inputmode="numeric" maxlength="14" placeholder="Digits on the package"></label>'+
    '<button type="button" class="quiet" data-food-lookup="barcode">Look up barcode</button></div>'+
    '<label>Or photograph the barcode<input name="barcode-photo" type="file" accept="image/*" capture="environment"></label>'+
    (!scannerConnection?.key?'<p class="muted">Connect your Vercel scanner to enable photo and barcode lookups. <button type="button" class="quiet" data-action="scanner-settings">Scanner settings</button></p>':'')+
    '</div></details>'+
    '<details class="food-scan"><summary>Quick foods</summary><div class="food-scan-body"><p class="muted">Starting estimates. Adjust amounts and nutrition for your recipe.</p>'+
    '<div class="food-presets">'+quickFoods.map(([name],index)=>'<button type="button" class="quiet" data-food-preset="'+index+'">'+clean(name)+'</button>').join('')+
    '</div></div></details>'+
    '<p class="muted food-status" data-food-status role="status"></p><div class="food-items" data-food-rows>'+(meal?.items??[{}]).map(foodRow).join('')+'</div>'+
    '<button type="button" class="quiet" data-food-add>'+icon('plus')+'Add food</button>'+
    '<div class="food-save"><output data-food-total aria-live="polite">0 kcal · 0 g protein</output><button class="primary" type="submit">Save meal</button>'+
    (meal?'<button type="button" class="quiet" data-meal-delete="'+meal.id+'">Delete meal</button>':'')+'</div></form>');
  updateMealTotal(dialog.querySelector('#meal-form'));
}

function fieldsInRow(row) {
  return Object.fromEntries([...row.querySelectorAll('[data-food-field]')].map(input=>[input.dataset.foodField,input.value]));
}

function updateMealTotal(form) {
  if (!form) return;
  const valid=[...form.querySelectorAll('[data-food-row]')].flatMap(row=>{
    try { return [validateFoodItem(fieldsInRow(row))]; } catch { return []; }
  });
  form.querySelector('[data-food-total]').textContent=mealSummary(valid);
}

function isBlankFood(item) {
  return !item.name.trim()&&['calories',...macroFields].every(field=>!item[field]);
}

function appendFoodRows(form,items) {
  const list=form.querySelector('[data-food-rows]');
  const rows=[...list.querySelectorAll('[data-food-row]')];
  const blanks=rows.filter(row=>isBlankFood(fieldsInRow(row)));
  if (rows.length-blanks.length+items.length>20) throw new Error('A meal can contain up to 20 foods.');
  blanks.forEach(row=>row.remove());
  list.insertAdjacentHTML('beforeend',items.map(foodRow).join(''));
  updateMealTotal(form);
}

function saveMeal(form) {
  const status=form.querySelector('[data-food-status]');
  try {
    if (form.dataset.busy) throw new Error('Wait for the scan to finish before saving.');
    const items=[...form.querySelectorAll('[data-food-row]')].map(fieldsInRow).filter(item=>!isBlankFood(item)).map(validateFoodItem);
    if (!items.length) throw new Error('Add at least one food.');
    const id=form.dataset.mealId||crypto.randomUUID();
    const current=(state.foodLog??[]).find(meal=>meal.id===id);
    if (form.dataset.mealId&&(!current||current.deleted||String(current.updatedAt)!==form.dataset.version)) {
      throw new Error('This meal changed on another device. Reopen it before editing.');
    }
    const meal={id,date:form.dataset.date,type:form.elements['meal-type'].value,items,
      updatedAt:Math.max(Date.now(),(current?.updatedAt??0)+1)};
    state.foodLog=mergeFoodLog(state.foodLog,[meal]);
    persist(); dialog.close(); render(); toast('Meal saved.');
  } catch(error) { status.textContent=error.message; }
}

function deleteMeal(id) {
  const meal=(state.foodLog??[]).find(entry=>entry.id===id&&!entry.deleted);
  if (!meal) return;
  modal('Delete meal?','<p class="cue">Remove this '+clean(meal.type.toLowerCase())+' from your log.</p>'+
    '<button class="primary" data-meal-delete-confirm="'+id+'" data-meal-version="'+meal.updatedAt+'">Delete meal</button> '+
    '<button class="quiet" data-meal-edit="'+id+'">Keep meal</button>');
}

function confirmDeleteMeal(id,version) {
  const meal=(state.foodLog??[]).find(entry=>entry.id===id&&!entry.deleted);
  if (!meal||String(meal.updatedAt)!==version) { toast('This meal changed. Reopen it before deleting.'); return; }
  state.foodLog=mergeFoodLog(state.foodLog,[{id,date:meal.date,deleted:true,updatedAt:Math.max(Date.now(),meal.updatedAt+1)}]);
  persist(); dialog.close(); render(); toast('Meal deleted.');
}

async function resizedMealPhoto(file) {
  if (!file) throw new Error('Choose a meal or nutrition label photo first.');
  return withFoodImage(file,image=>{
    const scale=Math.min(1,1440/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const context=canvas.getContext('2d');
    context.fillStyle='#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,0,0,canvas.width,canvas.height);
    // Re-encoding strips EXIF metadata such as GPS coordinates.
    for (const quality of [.82,.70,.58,.46]) {
      const encoded=canvas.toDataURL('image/jpeg',quality);
      if (encoded.length<=1398100) return encoded;
    }
    throw new Error('The photo is too large. Try a closer, smaller image.');
  });
}

async function previewMealPhoto(input) {
  const form=input.form, file=input.files[0];
  if (!form||!file) return;
  const other=form.elements[input.name==='meal-photo'?'meal-gallery':'meal-photo'];
  if (other) other.value='';
  const draft={file,encoded:null};
  photoDrafts.set(form,draft);
  const status=form.querySelector('[data-food-status]');
  try {
    const encoded=await resizedMealPhoto(file);
    if (photoDrafts.get(form)!==draft||!dialog.contains(form)) return;
    draft.encoded=encoded;
    const preview=form.querySelector('[data-food-preview]');
    preview.src=encoded;
    preview.hidden=false;
    form.querySelector('.food-photo-placeholder').hidden=true;
    status.textContent='';
  } catch(error) {
    if (photoDrafts.get(form)===draft) {
      photoDrafts.delete(form);
      form.querySelector('[data-food-preview]').hidden=true;
      form.querySelector('[data-food-preview]').removeAttribute('src');
      form.querySelector('.food-photo-placeholder').hidden=false;
      status.textContent=error.message;
    }
  }
}

async function withFoodImage(file,read) {
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    return await read(image);
  } catch(error) {
    if (error instanceof DOMException) throw new Error('Couldn’t read the photo. Try a JPEG or PNG.');
    throw error;
  } finally { URL.revokeObjectURL(url); }
}

async function lookupFood(form,kind) {
  if (!form||form.dataset.busy) return;
  const status=form.querySelector('[data-food-status]');
  if (!scannerConnection?.key) {
    status.textContent='Open Scanner settings to connect your Vercel backend, or enter the values manually.';
    status.scrollIntoView({block:'nearest'});
    return;
  }
  form.dataset.busy='true';
  const lookupButtons=[...form.querySelectorAll('[data-food-lookup],button[type="submit"]')];
  lookupButtons.forEach(button=>button.disabled=true);
  status.textContent=kind==='photo'?'Analyzing photo…':'Looking up barcode…';
  status.scrollIntoView({block:'nearest'});
  try {
    const photoVersion=photoDrafts.get(form);
    const request=kind==='photo'?{
      action:'food-photo',mode:form.elements['photo-mode'].value,
      notes:form.elements['meal-notes'].value.trim(),
      image:photoDrafts.get(form)?.encoded??await resizedMealPhoto(form.elements['meal-photo'].files[0]||form.elements['meal-gallery'].files[0])
    }:{action:'food-barcode',barcode:form.elements.barcode.value.trim()};
    const result=await scannerRequest(scannerConnection,request);
    if (!dialog.open||!dialog.contains(form)) return;
    if (kind==='photo'&&photoDrafts.get(form)!==photoVersion) { status.textContent='The photo changed. Analyze the selected photo again.'; return; }
    if (!Array.isArray(result.items)||!result.items.length) throw new Error('No foods were found. Enter the values manually.');
    appendFoodRows(form,result.items.map(validateFoodItem));
    status.textContent=result.note||'Review the servings and nutrition below.';
  } catch(error) { status.textContent=error.message; }
  finally { delete form.dataset.busy; lookupButtons.forEach(button=>button.disabled=false); }
}

async function readBarcodePhoto(input) {
  const form=input.form;
  const file=input.files[0];
  if (!file||!form) return;
  const status=form.querySelector('[data-food-status]');
  try {
    status.textContent='Reading barcode…';
    const value=await withFoodImage(file,async image=>{
      if (typeof BarcodeDetector==='function') {
        try {
          const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','itf']});
          const results=await detector.detect(image);
          if (results[0]?.rawValue) return results[0].rawValue;
        } catch {}
      }
      if (window.ZXing) {
        const hints=new Map([[ZXing.DecodeHintType.POSSIBLE_FORMATS,
          [ZXing.BarcodeFormat.EAN_13,ZXing.BarcodeFormat.EAN_8,ZXing.BarcodeFormat.UPC_A,ZXing.BarcodeFormat.ITF]]]);
        return (await new ZXing.BrowserMultiFormatReader(hints).decodeFromImageElement(image)).getText();
      }
      return '';
    });
    if (!/^(?:[0-9]{8}|[0-9]{12,14})$/.test(value)) throw new Error('Unreadable barcode');
    if (!dialog.open||!dialog.contains(form)) return;
    form.elements.barcode.value=value;
    status.textContent='Barcode read. Tap Look up barcode to find its nutrition.';
  } catch { status.textContent='Couldn’t read the barcode. Enter the digits printed below it or try a clear, close-up photo.'; }
}

function handleNutritionClick(button) {
  const data=button.dataset;
  if (data.foodTarget==='edit') showNutritionTarget();
  else if (data.foodTarget==='disable') {
    setNutritionTarget(null);
    dialog.close(); render();
    screen.querySelector('[data-food-target="edit"]')?.focus({preventScroll:true});
    toast('Daily calorie target turned off.');
  } else if (data.foodDay) {
    const date=localDate(foodDate??dateKey(new Date()));
    date.setDate(date.getDate()+Number(data.foodDay));
    if (dateKey(date)<=dateKey(new Date())) foodDate=dateKey(date);
    render();
    screen.querySelector('[data-food-day="'+data.foodDay+'"]:not(:disabled)')?.focus();
  } else if (data.foodDate) {
    if (validDateKey(data.foodDate)&&data.foodDate<=dateKey(new Date())) { foodDate=data.foodDate; render(); screen.querySelector('#food-date')?.focus({preventScroll:true}); }
  } else if (data.mealEdit) showMealEditor(data.mealEdit);
  else if (data.mealDelete) deleteMeal(data.mealDelete);
  else if (data.mealDeleteConfirm) confirmDeleteMeal(data.mealDeleteConfirm,data.mealVersion);
  else if (data.foodLookup) lookupFood(button.form,data.foodLookup);
  else if (data.foodPreset!==undefined) {
    const [name,unit,calories,protein]=quickFoods[Number(data.foodPreset)];
    try { appendFoodRows(button.form,[{name,unit,quantity:1,calories,protein}]); }
    catch(error) { button.form.querySelector('[data-food-status]').textContent=error.message; }
  } else if (data.foodRemove!==undefined) {
    const form=button.form;
    button.closest('[data-food-row]').remove();
    if (!form.querySelector('[data-food-row]')) form.querySelector('[data-food-rows]').innerHTML=foodRow();
    updateMealTotal(form);
  } else if (data.foodAdd!==undefined) {
    const form=button.form;
    if (form.querySelectorAll('[data-food-row]').length>=20) {
      form.querySelector('[data-food-status]').textContent='A meal can contain up to 20 foods.';
    } else {
      form.querySelector('[data-food-rows]').insertAdjacentHTML('beforeend',foodRow());
      form.querySelector('[data-food-row]:last-child [data-food-field="name"]').focus();
    }
  } else return false;
  return true;
}
