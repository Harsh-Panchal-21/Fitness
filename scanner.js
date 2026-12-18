// Only the scanner's connection is saved here. Workout and meal logs remain local.
const scannerStorageKey='crease-strength-scanner-v1';
let scannerConnection=null;
try {
  const saved=JSON.parse(localStorage.getItem(scannerStorageKey));
  if (saved) scannerConnection=validateScannerConnection(saved.url,saved.key);
} catch {}

function validateScannerConnection(value,key) {
  let url;
  try { url=new URL(String(value??'').trim()); } catch { throw new Error('Enter your Vercel HTTPS deployment URL.'); }
  if (url.protocol!=='https:'||url.username||url.password||url.search||url.hash||
      !['/','/api/nutrition','/api/nutrition/'].includes(url.pathname)) {
    throw new Error('Enter the HTTPS deployment URL only (or its /api/nutrition endpoint).');
  }
  if (!/^[A-Za-z0-9_-]{43}$/.test(key??'')) throw new Error('Enter the 43-character scanner access key from your Vercel environment.');
  return {url:url.origin,key};
}

async function scannerRequest(connection,request) {
  if (!connection) throw new Error('Connect your Vercel scanner first.');
  const credentials=validateScannerConnection(connection.url,connection.key);
  let response;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),42000);
  try {
    response=await fetch(credentials.url+'/api/nutrition',{
      method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+credentials.key},
      body:JSON.stringify(request),signal:controller.signal
    });
    if (!(response.headers.get('content-type')??'').includes('application/json')) {
      throw new Error('The scanner did not return JSON. Check the Vercel URL and deployment protection.');
    }
    const result=await response.json();
    if (!response.ok) throw new Error(result.error||'The scanner is unavailable.');
    return result;
  } catch(error) {
    if (error.name==='AbortError') throw new Error('The scanner timed out. Try again or log manually.');
    if (error instanceof TypeError) throw new Error('Could not reach the scanner. Check your Vercel deployment, its allowed GitHub Pages origin, and internet connection.');
    throw error;
  } finally { clearTimeout(timeout); }
}

function showScannerSettings(message='') {
  modal('Scanner settings','<form id="scanner-form" class="schedule-form">'+
    '<p class="cue">Connect your personal Vercel scanner once on each device. Manual logging and workouts work without a connection.</p>'+
    '<label>Vercel deployment URL<input name="url" type="url" required placeholder="https://your-project.vercel.app" value="'+clean(scannerConnection?.url)+'" autocapitalize="off" spellcheck="false"></label>'+
    '<label>Scanner access key<input name="key" type="password" '+(scannerConnection?'':'required')+' minlength="43" maxlength="43" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+(scannerConnection?'Leave blank to keep your saved key':'Your private scanner access key')+'"></label>'+
    '<p class="muted">This is your CREASE_SCAN_KEY, not your OpenAI API key. Never paste an OpenAI key here. If this is your first setup, follow the README included with the app.</p>'+
    '<p data-scanner-status role="status" class="muted">'+clean(message||(scannerConnection?'Scanner connection saved.':'Scanner not connected.'))+'</p>'+
    '<button class="primary" type="submit">Save and test connection</button>'+
    (scannerConnection?'<button type="button" class="quiet" data-action="scanner-disconnect">Disconnect scanner</button>':'')+
    '<p class="muted">Workout and nutrition history stay on this device. Use Backup and restore in Progress to transfer them.</p></form>');
}
async function saveScannerSettings(form) {
  if (form.dataset.busy) return;
  const status=form.querySelector('[data-scanner-status]');
  const button=form.querySelector('button[type="submit"]');
  const values=new FormData(form);
  try {
    const url=String(values.get('url')??'').trim();
    const suppliedKey=String(values.get('key')??'').trim();
    // Reuse the secret only for the same endpoint, not for an accidentally changed URL.
    let origin='';
    try { origin=new URL(url).origin; } catch {}
    const candidate=validateScannerConnection(url,suppliedKey||(origin===scannerConnection?.url?scannerConnection.key:''));
    form.dataset.busy='true'; button.disabled=true;
    status.textContent='Testing connection…';
    const result=await scannerRequest(candidate,{action:'ping'});
    if (result.ok!==true) throw new Error('The URL is not a Crease Strength scanner.');
    if (!dialog.contains(form)) return;
    localStorage.setItem(scannerStorageKey,JSON.stringify(candidate));
    scannerConnection=candidate;
    showScannerSettings(result.photoConfigured?'Connected. Photo and barcode scanning are ready.':'Connected for barcode scanning. Add OPENAI_API_KEY in Vercel and redeploy to enable AI photo analysis.');
  } catch(error) { status.textContent=error.message; }
  finally { delete form.dataset.busy; button.disabled=false; }
}
function disconnectScanner() {
  localStorage.removeItem(scannerStorageKey);
  scannerConnection=null;
  showScannerSettings('Scanner disconnected. Your workouts and meals are unchanged.');
}
