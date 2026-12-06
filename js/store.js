"use strict";
/* Speicherung und Abgleich — die Schicht, über die jedes Modul seine Daten holt.
   Drei Orte, in dieser Reihenfolge:
     1. CACHE      im Arbeitsspeicher, solange die Seite offen ist
     2. localStorage  im Browser, überlebt das Schliessen
     3. optional   das claude.ai-Konto (DB) oder der eigene Server (api.js)
   Jedes Modul ruft nur load() und save() auf und muss nicht wissen, welcher
   dieser Orte gerade aktiv ist. Genau deshalb liess sich die Speicherung
   später vom Browser auf den eigenen Server umstellen, ohne ein Modul
   anzufassen. */

/* Arbeitsspeicher: Schlüssel -> bereits ausgepackter Wert.
   Spart das wiederholte Entpacken von JSON bei jedem Seitenaufbau. */
const CACHE = {};

/* Welche Schlüssel mit dem Konto abgeglichen werden, und unter welchem
   Dokumentnamen. Was hier nicht steht, bleibt auf dem Gerät — etwa die
   Entwürfe oder die Anmeldung. Wer ein Modul ergänzt, trägt seinen
   Schlüssel hier nach, sonst wird er nie mitgenommen. */
const SYNC = {
  'sfj.settings': 'settings', 'sfj.pos': 'pos', 'sfj.marks': 'marks', 'sfj.vnotes': 'vnotes',
  'sfj.preach': 'preach', 'sfj.music': 'music', 'sfj.books': 'books', 'sfj.j.notes': 'j-notes',
  'sfj.j.questions': 'j-questions', 'sfj.j.people': 'j-people', 'sfj.j.quiet': 'j-quiet',
  'sfj.j.blessings': 'j-blessings', 'sfj.sched': 'sched', 'sfj.food': 'food', 'sfj.days': 'days',
  'sfj.cardio': 'cardio', 'sfj.gym': 'gym', 'sfj.trades': 'trades', 'sfj.spend': 'spend',
  'sfj.lang': 'lang', 'sfj.fashion': 'fashion', 'sfj.piano': 'piano', 'sfj.goals': 'goals',
  'sfj.fav': 'fav', 'sfj.sidenotes': 'sidenotes', 'sfj.remind': 'remind'
};

let DB = null;              // Zugang zum Konto-Speicher, erst nach initDB() gesetzt
let dbState = 'off';        // 'off' | 'on' | 'warn' — nur für die Anzeige

/* Je Schlüssel der Zeitpunkt der letzten Änderung. Daraus entscheidet sich
   beim Start, ob die Fassung im Konto neuer ist als die auf dem Gerät. */
let ATS = (function(){
  try{ return JSON.parse(localStorage.getItem('sfj.at') || '{}'); }
  catch(e){ return {}; }        // beschädigter Eintrag: lieber leer anfangen
})();

/* Offene Zeitgeber je Schlüssel. Wer in einer Liste fünf Felder tippt, löst
   fünf Speichervorgänge aus; gesendet wird trotzdem nur einmal. */
const dbTimers = {};

/* load() — Wert holen, mit Vorgabe für den ersten Aufruf.
   Beim ersten Mal wird aus dem Browser gelesen und entpackt, danach kommt
   alles aus dem Arbeitsspeicher. structuredClone() liefert eine echte Kopie
   der Vorgabe; ohne sie würden sich zwei Module dasselbe leere Objekt teilen
   und sich gegenseitig überschreiben. */
function load(k, f){
  if(!(k in CACHE)){
    let v;
    try{
      const r = localStorage.getItem(k);
      v = r === null ? structuredClone(f) : JSON.parse(r);
    }catch(e){
      v = structuredClone(f);   // unlesbarer Eintrag: mit der Vorgabe weitermachen
    }
    CACHE[k] = v;
  }
  return CACHE[k];
}

/* save() — Wert sichern. Schreibt in alle drei Ebenen:
   Arbeitsspeicher sofort, Browser sofort, Konto verzögert. */
function save(k, v){
  CACHE[k] = v;
  ATS[k] = Date.now();                     // Änderungszeit für den Abgleich
  try{
    localStorage.setItem(k, JSON.stringify(v));
    localStorage.setItem('sfj.at', JSON.stringify(ATS));
  }catch(e){
    // Tritt auf, wenn der Browser-Speicher voll ist oder im privaten Modus sperrt.
    toast('Dieser Browser hat keinen Speicherplatz mehr');
  }
  pushDoc(k);
  // Liegt ein eigener Server an, bekommt er dieselbe Änderung. Die Funktion
  // entscheidet selbst, ob dieser Schlüssel dorthin gehört.
  if(typeof apiPushState === 'function') apiPushState(k, v);
  return true;
}

/* forDb() — was das Konto nicht sehen soll.
   Die Einstellungen enthalten die Lizenzschlüssel für die beiden geschützten
   Übersetzungen. Die bleiben auf dem Gerät, auf dem sie eingegeben wurden;
   für den Abgleich wird eine Kopie ohne sie erzeugt. */
function forDb(k, v){
  if(k !== 'sfj.settings') return v;
  const c = JSON.parse(JSON.stringify(v || {}));   // tiefe Kopie, Original bleibt unberührt
  if(c.apibible) c.apibible.key = '';
  if(c.nltcfg) c.nltcfg.key = '';
  return c;
}

/* pushDoc() — einen Schlüssel ins Konto schreiben.
   now=true sendet sofort (beim ersten Hochladen), sonst wird 900 ms gewartet
   und bei weiteren Änderungen neu angesetzt. */
function pushDoc(k, now){
  const slug = SYNC[k];
  if(!DB || !slug) return;                 // kein Konto, oder Schlüssel nicht vorgesehen
  // Führt der eigene Server diesen Schlüssel, bleibt die Kontosynchronisation
  // aussen vor — sonst schrieben zwei Quellen dasselbe und überholten sich.
  if(typeof apiOwnsKey === 'function' && apiOwnsKey(k)) return;

  clearTimeout(dbTimers[k]);               // vorherigen Versuch verwerfen
  const run = () => {
    const body = { v: forDb(k, CACHE[k]), at: ATS[k] || Date.now() };
    DB.doc('state/' + slug).set(body).then(
      () => { setDbState('on'); },
      err => {
        // Zugriff entzogen oder nie erteilt: nicht als Störung melden.
        if(err && (err.code === 'revoked' || err.code === 'not_granted')) setDbState('off');
        else setDbState('warn');           // vorübergehend, nächster Versuch folgt
      }
    );
  };
  if(now) run(); else dbTimers[k] = setTimeout(run, 900);
}

/* setDbState() — Zustand merken und überall anzeigen, wo ein Element
   das Merkmal data-sync trägt (Startseite und Einstellungen). */
function setDbState(s){
  dbState = s;
  document.querySelectorAll('[data-sync]').forEach(n => { n.textContent = syncWords(); });
}

/* Der Satz, der den aktuellen Zustand in Worte fasst. */
function syncWords(){
  if(dbState === 'on') return 'Mit deinem Konto abgeglichen — dieselben Daten öffnen sich auf dem iPhone.';
  if(dbState === 'warn') return 'Auf diesem Gerät gespeichert. Der Abgleich hatte eine Störung und versucht es bei der nächsten Änderung erneut.';
  return 'Nur in diesem Browser gespeichert. Über claude.ai angemeldet öffnen, um auf mehreren Geräten dieselben Daten zu haben.';
}

/* initDB() — beim Start einmal mit dem Konto abgleichen.
   Regel: Wer die neuere Änderungszeit hat, gewinnt. Gibt es im Konto noch
   nichts, wird hochgeladen, was auf dem Gerät liegt. */
async function initDB(){
  try{
    DB = (window.claude && window.claude.use) ? await window.claude.use('db') : null;
  }catch(e){
    DB = null;                             // ausserhalb von claude.ai gibt es das nicht
  }
  if(!DB){ setDbState('off'); return; }

  const keys = Object.keys(SYNC);
  let snaps = [];
  try{
    // Alle Dokumente gleichzeitig holen statt nacheinander; ein einzelner
    // Fehlschlag soll die übrigen nicht verhindern, deshalb je ein catch.
    snaps = await Promise.all(keys.map(k => DB.doc('state/' + SYNC[k]).get().catch(() => null)));
  }catch(e){
    setDbState('warn'); return;
  }

  let pulled = 0;                          // wie viele Schlüssel aus dem Konto kamen
  for(let i = 0; i < keys.length; i++){
    const k = keys[i], snap = snaps[i];
    const d = (snap && snap.exists) ? snap.data() : null;
    const localAt = ATS[k] || 0;
    const hasLocal = (() => {
      try{ return localStorage.getItem(k) !== null; }catch(e){ return false; }
    })();

    if(d && typeof d.at === 'number' && 'v' in d && d.at > localAt){
      // Die Fassung im Konto ist neuer: übernehmen.
      let v = d.v;
      if(k === 'sfj.settings'){
        // Die Lizenzschlüssel wurden beim Hochladen entfernt. Beim Herunterladen
        // werden die örtlichen wieder eingesetzt, sonst wären sie weg.
        const localS = load('sfj.settings', {});
        v = Object.assign({}, v);
        v.apibible = Object.assign({}, v.apibible || {}, { key: (localS.apibible && localS.apibible.key) || '' });
        v.nltcfg = Object.assign({}, v.nltcfg || {}, { key: (localS.nltcfg && localS.nltcfg.key) || '' });
      }
      CACHE[k] = v;
      ATS[k] = d.at;
      pulled++;
      try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){}
    }else if(!d && hasLocal){
      // Im Konto gibt es dazu noch nichts, auf dem Gerät schon: hochladen.
      load(k, null);                       // in den Arbeitsspeicher holen
      ATS[k] = ATS[k] || Date.now();
      pushDoc(k, true);                    // sofort, nicht verzögert
    }
  }

  try{ localStorage.setItem('sfj.at', JSON.stringify(ATS)); }catch(e){}
  setDbState('on');
  // Kam etwas aus dem Konto, müssen die bereits gelesenen Werte neu gesetzt
  // und die Seite neu gezeichnet werden.
  if(pulled){ rehydrate(); toast('Deine Daten sind aus dem Konto zurückgekommen'); }
}

/* rehydrate() — die Variablen neu aus dem Speicher füllen.
   Nötig, weil state.js seine Werte einmal beim Laden liest; kommt später
   etwas aus dem Konto, zeigte die App sonst den alten Stand. */
function rehydrate(){
  // Einstellungen: Vorgaben als Grundlage, Gespeichertes darüber.
  S = Object.assign({}, DEFAULTS, load('sfj.settings', DEFAULTS));
  S.apibible = Object.assign({}, DEFAULTS.apibible, S.apibible || {});
  S.nltcfg = Object.assign({}, DEFAULTS.nltcfg, S.nltcfg || {});
  if(!Array.isArray(S.cols) || !S.cols.length) S.cols = ['sch', 'kjv'];   // nie ohne Spalte dastehen

  marks = load('sfj.marks', {});
  // Aus einer früheren Fassung: damals gab es nur eine Farbe und der Wert war 1.
  for(const k in marks){ if(marks[k] === 1 || marks[k] === true) marks[k] = 'yellow'; }

  vnotes = load('sfj.vnotes', {});

  const p = load('sfj.pos', { b: 42, c: 1 });     // 42 = Johannes
  if(typeof p.b === 'number' && BOOKS[p.b]) pos = p;   // nur übernehmen, wenn das Buch existiert

  applyTheme();
  render();
}
