"use strict";
/* ============ eigener Server ============
   Verbindung zur selbstgehosteten API. Ist keine Adresse hinterlegt oder
   der Server nicht erreichbar, läuft die App weiter wie bisher: alles
   bleibt im Browser. Der Server übernimmt nur, was er auch wirklich kann. */

const API = {
  base: '',
  token: '',
  user: null,
  online: false,
  // Markierungen und Versnotizen haben eigene Tabellen und eigene Endpunkte.
  owns: ['sfj.marks', 'sfj.vnotes'],
  // Alles Übrige läuft über /state; diese beiden sind dort ausgenommen,
  // damit nichts doppelt gespeichert wird.
  stateSkip: ['sfj.marks', 'sfj.vnotes', 'sfj.pos']
};

function apiLoadConfig(){
  try{
    API.base = localStorage.getItem('sfj.api.base') || '';
    API.token = localStorage.getItem('sfj.api.token') || '';
  }catch(e){ API.base = ''; API.token = ''; }
}
function apiSaveConfig(){
  try{
    localStorage.setItem('sfj.api.base', API.base);
    localStorage.setItem('sfj.api.token', API.token);
  }catch(e){}
}
/* Diese beiden Werte werden bewusst NICHT mit dem Konto synchronisiert —
   ein Token gehört auf das Gerät, auf dem er entstanden ist. */

function apiOwnsKey(key){ return API.online && API.owns.indexOf(key) !== -1; }

function apiUrl(path){
  const base = API.base.replace(/\/+$/, '');
  return base + '/api/v1' + path;
}

async function apiRequest(path, opts){
  opts = opts || {};
  const headers = Object.assign({}, opts.headers);
  if(opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if(API.token) headers['Authorization'] = 'Bearer ' + API.token;
  let res;
  try{
    res = await fetch(apiUrl(path), {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
    });
  }catch(e){
    API.online = false; apiPaint();
    throw Object.assign(new Error('offline'), {kind: 'network'});
  }
  if(res.status === 401){
    API.online = false; apiPaint();
    throw Object.assign(new Error('auth'), {kind: 'auth'});
  }
  if(!res.ok) throw Object.assign(new Error('http'), {kind: 'http', status: res.status});
  if(res.status === 204) return null;
  return res.json();
}

/* Eine Seite über HTTPS darf keinen Server über HTTP ansprechen; der Browser
   lehnt das ab, bevor etwas hinausgeht («gemischte Inhalte»). Das trifft
   genau dann zu, wenn die App über GitHub Pages oder eine andere
   HTTPS-Adresse läuft, der Pi aber nur HTTP spricht. Besser hier erkennen
   als den Nutzer eine stumme Fehlermeldung deuten lassen. */
function apiMixedContent(base){
  return location.protocol === 'https:' && /^http:\/\//i.test(String(base || ''));
}

async function apiLogin(base, username, password){
  API.base = String(base || '').trim().replace(/\/+$/, '');
  API.token = '';
  if(apiMixedContent(API.base)){
    throw Object.assign(new Error('mixed'), {kind: 'mixed'});
  }
  let res;
  try{
    res = await fetch(apiUrl('/auth/login'), {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({username: username, password: password})
    });
  }catch(e){
    // Kommt gar keine Antwort, gibt es auch keinen Statuscode. Entweder läuft
    // der Server nicht, die Adresse stimmt nicht, oder der Browser hat die
    // Anfrage wegen der Herkunft blockiert (CORS) — von aussen ist das nicht
    // zu unterscheiden, deshalb nennt die Meldung alle drei Möglichkeiten.
    throw Object.assign(new Error('network'), {kind: 'network'});
  }
  if(res.status === 401) throw Object.assign(new Error('auth'), {kind: 'auth'});
  if(!res.ok) throw Object.assign(new Error('http'), {kind: 'http', status: res.status});
  const data = await res.json();
  API.token = data.access_token;
  apiSaveConfig();
  return apiConnect();
}

async function apiConnect(){
  if(!API.base || !API.token){ API.online = false; apiPaint(); return false; }
  try{
    API.user = await apiRequest('/me');
    API.online = true;
    apiPaint();
    return true;
  }catch(e){
    API.online = false; API.user = null; apiPaint();
    return false;
  }
}

function apiLogout(){
  API.token = ''; API.user = null; API.online = false;
  apiSaveConfig(); apiPaint();
}

function apiWords(){
  if(!API.base) return 'Kein eigener Server hinterlegt — alles bleibt in diesem Browser.';
  if(API.online) return 'Verbunden mit ' + API.base + ' als ' + (API.user ? API.user.username : '?') + '.';
  return 'Server ' + API.base + ' ist gerade nicht erreichbar. Die App arbeitet weiter lokal.';
}
function apiPaint(){
  document.querySelectorAll('[data-api]').forEach(n => { n.textContent = apiWords(); });
}

/* ---------- Bibel: lesen und schreiben ---------- */

async function apiPullBible(){
  const [marks, notes] = await Promise.all([
    apiRequest('/bible/marks/all'),
    apiRequest('/bible/notes/all')
  ]);
  const m = {}, n = {};
  for(const row of marks) m[row.book + '.' + row.chapter + '.' + row.verse] = row.colour;
  for(const row of notes) n[row.book + '.' + row.chapter + '.' + row.verse] = row.body;
  save('sfj.marks', m);
  save('sfj.vnotes', n);
  return {marks: Object.keys(m).length, notes: Object.keys(n).length};
}

/* Schreibt eine einzelne Änderung durch. Schlägt sie fehl, bleibt der
   lokale Stand bestehen und wird beim nächsten Hochladen nachgezogen. */
function apiPutMark(book, chapter, verse, colour){
  if(!API.online) return Promise.resolve();
  const path = '/bible/marks/' + book + '/' + chapter + '/' + verse;
  return (colour
    ? apiRequest(path, {method: 'PUT', body: {colour: colour}})
    : apiRequest(path, {method: 'DELETE'})
  ).catch(() => toast('Server nicht erreicht — lokal gespeichert'));
}
function apiPutNote(book, chapter, verse, body){
  if(!API.online) return Promise.resolve();
  const path = '/bible/notes/' + book + '/' + chapter + '/' + verse;
  return (body
    ? apiRequest(path, {method: 'PUT', body: {body: body}})
    : apiRequest(path, {method: 'DELETE'})
  ).catch(() => toast('Server nicht erreicht — lokal gespeichert'));
}

/* ---------- Dateien auf dem eigenen Server ---------- */

async function apiListFiles(folder){
  const rows = await apiRequest('/files?folder=' + encodeURIComponent(folder || '/'));
  return Array.isArray(rows) ? rows : [];
}
async function apiUploadFile(file, folder){
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder || '/');
  const res = await fetch(apiUrl('/files'), {
    method: 'POST',
    headers: API.token ? { 'Authorization': 'Bearer ' + API.token } : {},
    body: form
  });
  if(!res.ok) throw Object.assign(new Error('http'), { kind: 'http', status: res.status });
  return res.json();
}
function apiDeleteFile(id){ return apiRequest('/files/' + id, { method: 'DELETE' }); }
async function apiDownloadFile(id){
  const res = await fetch(apiUrl('/files/' + id + '/download'), {
    headers: API.token ? { 'Authorization': 'Bearer ' + API.token } : {}
  });
  if(!res.ok) throw Object.assign(new Error('http'), { kind: 'http', status: res.status });
  return res.blob();
}

/* Schiebt den gesamten lokalen Stand hoch. Für den Umzug und als Notnagel,
   wenn offline etwas geändert wurde. */
async function apiPushBible(){
  const marks = load('sfj.marks', {}), notes = load('sfj.vnotes', {});
  let n = 0;
  for(const k in marks){
    const p = k.split('.');
    await apiRequest('/bible/marks/' + p[0] + '/' + p[1] + '/' + p[2],
      {method: 'PUT', body: {colour: marks[k]}});
    n++;
  }
  for(const k in notes){
    const p = k.split('.');
    await apiRequest('/bible/notes/' + p[0] + '/' + p[1] + '/' + p[2],
      {method: 'PUT', body: {body: notes[k]}});
    n++;
  }
  return n;
}


/* ---------- Zustand je Konto ----------
   Alles, was die App als Ganzes verwaltet, liegt beim Konto statt im
   Browser. Dadurch sieht dasselbe Konto auf dem Handy denselben Stand
   wie auf dem Laptop. */

function apiStateKeys(){
  if(typeof SYNC !== 'object') return [];
  return Object.keys(SYNC).filter(k => API.stateSkip.indexOf(k) === -1);
}

/* Holt alle Bereiche und übernimmt, was auf dem Server neuer ist.
   Umgekehrt wird hochgeschoben, was der Server noch nicht kennt —
   dieselbe Regel wie beim Abgleich mit dem Konto von claude.ai. */
async function apiMergeState(){
  const rows = await apiRequest('/state');
  const onServer = {};
  for(const r of rows) onServer[r.key] = r;

  let pulled = 0, pushed = 0;
  for(const k of apiStateKeys()){
    const slug = SYNC[k];
    const row = onServer[slug];
    const localAt = (typeof ATS === 'object' && ATS[k]) ? ATS[k] : 0;
    const serverAt = row ? Date.parse(row.updated_at) : 0;

    if(row && serverAt > localAt){
      // Der Server ist neuer: übernehmen, ohne erneut hochzuschieben.
      let v = row.data;
      if(k === 'sfj.settings'){
        // Lizenzschlüssel bleiben auf dem Gerät und werden hier wieder eingesetzt.
        const localS = load('sfj.settings', {});
        v = Object.assign({}, v);
        v.apibible = Object.assign({}, v.apibible || {}, {key: (localS.apibible && localS.apibible.key) || ''});
        v.nltcfg = Object.assign({}, v.nltcfg || {}, {key: (localS.nltcfg && localS.nltcfg.key) || ''});
      }
      CACHE[k] = v;
      ATS[k] = serverAt;
      try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){}
      pulled++;
    }else if(!row){
      let has = false;
      try{ has = localStorage.getItem(k) !== null; }catch(e){}
      if(has){ await apiPushState(k, load(k, null), true); pushed++; }
    }
  }
  try{ localStorage.setItem('sfj.at', JSON.stringify(ATS)); }catch(e){}
  return {pulled: pulled, pushed: pushed};
}

/* Schreibt einen Bereich zum Server. Ohne now wird gebündelt: Wer in einer
   Liste mehrere Felder tippt, löst sonst für jeden Tastendruck eine
   Anfrage aus. */
const apiStateTimers = {};
function apiPushState(k, v, now){
  if(!API.online) return Promise.resolve();
  const slug = SYNC && SYNC[k];
  if(!slug || API.stateSkip.indexOf(k) !== -1) return Promise.resolve();

  const send = () => apiRequest('/state/' + slug, {
    method: 'PUT',
    body: {data: (typeof forDb === 'function') ? forDb(k, v) : v, at: Date.now()}
  }).catch(() => {});

  clearTimeout(apiStateTimers[k]);
  if(now) return send();
  apiStateTimers[k] = setTimeout(send, 800);
  return Promise.resolve();
}

/* Schiebt den gesamten örtlichen Stand hoch — für den Umzug und als Notnagel. */
async function apiPushAllState(){
  let n = 0;
  for(const k of apiStateKeys()){
    let has = false;
    try{ has = localStorage.getItem(k) !== null; }catch(e){}
    if(!has) continue;
    await apiPushState(k, load(k, null), true);
    n++;
  }
  return n;
}

/* ---------- Registrierung ---------- */
async function apiRegister(base, username, password, code){
  API.base = String(base || '').trim().replace(/\/+$/, '');
  API.token = '';
  let res;
  try{
    res = await fetch(apiUrl('/auth/register'), {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({username: username, password: password, code: code || ''})
    });
  }catch(e){
    throw Object.assign(new Error('network'), {kind: 'network'});
  }
  if(!res.ok){
    let detail = '';
    try{ detail = (await res.json()).detail || ''; }catch(e){}
    throw Object.assign(new Error('http'), {kind: 'http', status: res.status, detail: detail});
  }
  const data = await res.json();
  API.token = data.access_token;
  apiSaveConfig();
  return apiConnect();
}
