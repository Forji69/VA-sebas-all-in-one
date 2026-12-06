"use strict";
/* Tagesplan mit Uhr.
   Der Tag als senkrechte Zeitleiste: je Punkt eine farbige Säule mit Symbol,
   daneben Zeitspanne, Dauer und was dort zu tun ist, rechts ein Haken zum
   Abhaken. Zwischen zwei Punkten steht, wie viel Zeit frei bleibt.
   Für den heutigen Tag läuft eine Marke mit der Uhrzeit mit, und die Ansicht
   frischt sich jede Minute selbst auf.
   Auf breiten Bildschirmen steht die Karte rechts daneben und bleibt beim
   Blättern stehen; auf dem Handy rutscht sie unter die Leiste.
   Jeder Tag wird einzeln geführt, lässt sich aber vom gleichen Wochentag der
   Vorwoche übernehmen. Karte und Wegstrecken kommen aus view-map.js. */

let routeDay = null;        // 'YYYY-MM-DD', null bedeutet heute
let routeTimer = null;      // Uhr; wird beim Verlassen der Seite gestoppt

/* Die Arten bestimmen Farbe und Symbol. Sie ändern nichts am Verhalten,
   machen den Tag aber auf einen Blick lesbar. Die Symbole sind als
   SVG-Pfade hinterlegt, damit keine Bilddatei nötig ist. */
const ROUTE_CATS = {
  arbeit:   { name: 'Arbeit',    color: 'var(--c-blue)',
              icon: 'M3 8h18v11H3z M9 8V6a2 2 0 012-2h2a2 2 0 012 2v2 M3 13h18' },
  glaube:   { name: 'Glaube',    color: 'var(--accent)',
              icon: 'M12 6v14 M12 6c-2-1.6-4.5-2-7-2v13c2.5 0 5 .4 7 2 2-1.6 4.5-2 7-2V4c-2.5 0-5 .4-7 2z' },
  training: { name: 'Training',  color: 'var(--c-green)',
              icon: 'M4 9v6 M7 7v10 M17 7v10 M20 9v6 M7 12h10' },
  reise:    { name: 'Weg',       color: 'var(--ink-faint)',
              icon: 'M5 16h14 M6 16l1.4-5a2 2 0 012-1.4h5.2a2 2 0 012 1.4L18 16 M7.5 19h-1v-3 M17.5 19h1v-3' },
  zuhause:  { name: 'Zuhause',   color: 'var(--c-pink)',
              icon: 'M4 11l8-6 8 6 M6 10v9h12v-9' },
  essen:    { name: 'Essen',     color: '#E8A33D',
              icon: 'M6 4v8a2 2 0 002 2v6 M8 4v6 M18 4v16 M18 4a3 3 0 00-3 3v4a3 3 0 003 3' },
  sonst:    { name: 'Sonstiges', color: 'var(--ink-soft)',
              icon: 'M12 7v5l3 2 M21 12a9 9 0 11-18 0 9 9 0 0118 0z' }
};
function catOf(s){ return ROUTE_CATS[s && s.cat] || ROUTE_CATS.sonst; }

/* Baut ein Symbol als SVG. Die Pfade oben sind reine Striche, deshalb
   überall dieselben Linieneigenschaften. */
function catIcon(cat, size){
  const svg = svgNS('svg', { viewBox: '0 0 24 24', width: size || 20, height: size || 20 });
  for(const d of cat.icon.split(' M')){
    const p = svgNS('path', { d: (d.trim().startsWith('M') ? d : 'M' + d.trim()) });
    p.style.cssText = 'fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round';
    svg.append(p);
  }
  return svg;
}

function routeData(){
  const d = load('sfj.route', { days: {}, done: {} });
  d.days = d.days || {};
  d.done = d.done || {};     // abgehakte Punkte und Aufgaben, je Tag
  return d;
}
function routeDayKey(){ return routeDay || dayKey(); }
function routeStops(key){
  const list = routeData().days[key] || [];
  return list.slice().sort((a, b) => String(a.from || '').localeCompare(String(b.from || '')));
}
function routeSave(key, stops){
  const d = routeData();
  if(stops.length) d.days[key] = stops; else delete d.days[key];
  save('sfj.route', d);
}
function hasCoords(s){ return typeof s.lat === 'number' && typeof s.lon === 'number'; }

/* «17:10» wird zu Minuten seit Mitternacht; null, wenn unlesbar. */
function minutesOf(hhmmStr){
  const m = String(hhmmStr || '').match(/^(\d{1,2}):(\d{2})$/);
  return m ? (+m[1]) * 60 + (+m[2]) : null;
}
function hhmm(mins){
  const m = Math.max(0, Math.round(mins));
  return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
/* Dauer in Worten: «2 Std 15 Min», «40 Min». */
function dauer(mins){
  const m = Math.max(0, Math.round(mins));
  const h = Math.floor(m / 60), r = m % 60;
  if(h && r) return h + ' Std ' + r + ' Min';
  if(h) return h + (h === 1 ? ' Stunde' : ' Stunden');
  return r + ' Min';
}
/* Ende eines Punktes: das eingetragene «bis», sonst eine halbe Stunde. */
function stopEnd(s){
  const a = minutesOf(s.from), b = minutesOf(s.to);
  if(a === null) return null;
  return (b !== null && b > a) ? b : a + 30;
}

/* Aufgaben: eine Zeile im Feld ist eine Aufgabe. */
function stopTodos(s){
  return String(s.todo || '').split('\n').map(x => x.trim()).filter(Boolean);
}
function isDone(key, id){
  const d = routeData();
  return !!(d.done[key] && d.done[key][id]);
}
function toggleDone(key, id){
  const d = routeData();
  d.done[key] = d.done[key] || {};
  if(d.done[key][id]) delete d.done[key][id]; else d.done[key][id] = true;
  save('sfj.route', d);
}

function renderRoute(){
  page.textContent = ''; page.className = '';     // breit, weil die Karte daneben steht
  clearInterval(routeTimer);

  const key = routeDayKey();
  const d = fromKey(key);
  const stops = routeStops(key);
  const heute = key === dayKey();
  const w = el('div', 'viewbody');

  /* ---------- Kopf mit Wochenstreifen ---------- */
  const head = el('div', 'plhead');
  const title = el('div', 'plday');
  title.append(el('b', '', d.getDate() + '. ' + ['Januar','Februar','März','April','Mai','Juni','Juli',
    'August','September','Oktober','November','Dezember'][d.getMonth()]));
  title.append(el('em', '', String(d.getFullYear())));
  head.append(title);

  // Die sieben Tage der Woche, in der dieser Tag liegt
  const wk = weekStart(d);
  const strip = el('div', 'plweek');
  for(let i = 0; i < 7; i++){
    const day = addDays(wk, i), k2 = dayKey(day);
    const b = button('plwd' + (k2 === key ? ' on' : '') + (k2 === dayKey() ? ' today' : ''));
    b.append(el('span', 'n', dayShort(day)), el('span', 'd', String(day.getDate())));
    // Punkt darunter zeigt an, ob für diesen Tag etwas geplant ist
    if(routeStops(k2).length) b.append(el('span', 'dot'));
    b.onclick = () => { routeDay = (k2 === dayKey()) ? null : k2; renderRoute(); };
    strip.append(b);
  }
  head.append(strip);

  const nav = el('div', 'row'); nav.style.marginTop = '.7rem';
  const prevW = button('pill', '← Woche');
  prevW.onclick = () => { routeDay = dayKey(addDays(d, -7)); renderRoute(); };
  const today = button('pill' + (heute ? ' on' : ''), 'Heute');
  today.onclick = () => { routeDay = null; renderRoute(); };
  const nextW = button('pill', 'Woche →');
  nextW.onclick = () => { routeDay = dayKey(addDays(d, 7)); renderRoute(); };
  const pick = document.createElement('input');
  pick.type = 'date'; pick.className = 'field'; pick.style.maxWidth = '10.5rem'; pick.value = key;
  pick.onchange = () => { routeDay = pick.value || null; renderRoute(); };
  nav.append(prevW, today, nextW, pick);
  head.append(nav);
  w.append(head);

  /* ---------- zwei Spalten: Leiste links, Karte rechts ---------- */
  const split = el('div', 'plsplit');
  const left = el('div', 'plleft');
  const right = el('div', 'plright');
  split.append(left, right);
  w.append(split);

  if(!stops.length){
    const e = el('div', 'empty');
    e.append(el('h3', '', 'Für diesen Tag ist nichts geplant'));
    e.append(el('p', '', 'Trag ein, wo du wann sein musst. Zu jedem Punkt kannst du notieren, was dort zu tun ist — das erscheint dann zur passenden Zeit ganz oben.'));
    const r = el('div', 'row');
    const b1 = button('pill solid', 'Ersten Punkt eintragen'); b1.onclick = () => stopForm(key, null);
    const b2 = button('pill', 'Üblichen Montag einsetzen'); b2.onclick = () => seedMonday(key);
    const b3 = button('pill', 'Von letzter Woche'); b3.onclick = () => copyLastWeek(key, d);
    r.append(b1, b2, b3); e.append(r);
    left.append(e);
    page.append(w);
    return;
  }

  /* ---------- Jetzt-Anzeige ---------- */
  const jetzt = el('div', 'nowcard');
  left.append(jetzt);

  /* ---------- die Leiste ---------- */
  const list = el('div', 'pllist');
  let vorher = null;
  for(const s of stops){
    const a = minutesOf(s.from);
    if(a === null) continue;
    const b = stopEnd(s);

    // Lücke zum vorherigen Punkt, falls sie sich lohnt
    if(vorher !== null && a - vorher >= 10){
      const gap = el('div', 'plgap');
      gap.append(el('span', 'tm', hhmm(vorher)));   // Spalte 1: Uhrzeit
      gap.append(el('span', 'ln'));                 // Spalte 2: gestrichelte Linie
      gap.append(el('span', 'tx', dauer(a - vorher) + ' frei'));  // Spalte 3: Text
      list.append(gap);
    }

    const cat = catOf(s);
    const done = isDone(key, s.id);
    const row = el('div', 'plrow' + (done ? ' done' : ''));
    row.dataset.id = s.id;
    row.style.setProperty('--cat', cat.color);

    row.append(el('div', 'pltime', s.from));

    // Säule mit Symbol; ihre Höhe folgt der Dauer, damit lange Termine
    // auch lang aussehen — mit Grenzen, sonst sprengt ein Arbeitstag die Seite.
    const rail = el('div', 'plrail');
    const pill = el('div', 'plpill');
    pill.style.height = Math.round(Math.min(230, Math.max(58, (b - a) * 1.25))) + 'px';
    pill.append(catIcon(cat, 21));
    rail.append(pill);
    row.append(rail);

    const body = el('div', 'plbody');
    body.append(el('div', 'plwhen', s.from + ' – ' + hhmm(b) + '  (' + dauer(b - a) + ')'));
    body.append(el('div', 'plname', s.name));
    if(s.address) body.append(el('div', 'pladdr', s.address));

    const todos = stopTodos(s);
    if(todos.length){
      const ul = el('div', 'pltodo');
      for(const t of todos) ul.append(el('span', 'pt', t));
      body.append(ul);
    }
    body.onclick = () => stopForm(key, s.id);
    row.append(body);

    const check = button('plcheck');
    check.setAttribute('aria-label', done ? 'Wieder offen' : 'Erledigt');
    check.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    check.onclick = (e2) => { e2.stopPropagation(); toggleDone(key, s.id); renderRoute(); };
    row.append(check);

    list.append(row);
    vorher = b;
  }
  left.append(list);

  /* ---------- Knöpfe ---------- */
  const bar = el('div', 'row'); bar.style.marginTop = '1.2rem';
  const add = button('pill solid', 'Punkt hinzufügen');
  add.onclick = () => stopForm(key, null);
  const fromLast = button('pill', 'Von letzter Woche übernehmen');
  fromLast.onclick = () => copyLastWeek(key, d);
  const copyTo = button('pill', 'Auf anderen Tag kopieren');
  copyTo.onclick = () => {
    formSheet('Tag kopieren', [{ k: 'target', label: 'Auf welchen Tag?', type: 'date', value: dayKey(addDays(d, 7)) }],
      vals => {
        if(!vals.target) return 'Wähle ein Datum.';
        routeSave(vals.target, routeStops(key).map(s => Object.assign({}, s, { id: uid() })));
        toast('Kopiert auf ' + fmtDate(fromKey(vals.target).getTime()));
        return null;
      }, 'Kopieren');
  };
  const clr = button('pill quiet', 'Tag leeren');
  clr.onclick = () => { if(confirm('Alle Punkte dieses Tages löschen?')){ routeSave(key, []); renderRoute(); } };
  bar.append(add, fromLast, copyTo, clr);
  left.append(bar);

  /* ---------- Karte rechts ---------- */
  const withCoords = stops.filter(hasCoords);
  const mapBox = el('div', 'plmap');
  if(withCoords.length){
    mapBox.append(el('div', 'plmaptitle', 'Die Wege des Tages'));
    mapBox.append(tileMap(withCoords, { view: mapViews.plan, route: withCoords }));
    const total = withCoords.length > 1
      ? withCoords.reduce((sum, s, i) => i ? sum + distanceKm(withCoords[i - 1], s) : 0, 0) : 0;
    const r = el('div', 'row'); r.style.marginTop = '.6rem';
    if(withCoords.length > 1){
      const a = document.createElement('a');
      a.href = 'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route='
        + withCoords.map(s => s.lat.toFixed(5) + ',' + s.lon.toFixed(5)).join(';');
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.className = 'pill'; a.textContent = 'Route öffnen';
      a.style.textDecoration = 'none';
      r.append(a, el('span', 'count', total.toFixed(1) + ' km über ' + withCoords.length + ' Punkte'));
    }
    mapBox.append(r);
  }else{
    const n = el('div', 'empty');
    n.append(el('h3', '', 'Noch keine Orte auf der Karte'));
    n.append(el('p', '', 'Trag bei einem Punkt Koordinaten oder einen Kartenlink ein, dann erscheint der Weg des Tages hier.'));
    mapBox.append(n);
  }
  right.append(mapBox);

  page.append(w);

  /* ---------- die Uhr ----------
     Zeichnet nur die Jetzt-Karte und die Markierungen neu, nicht die ganze
     Seite. Läuft nur, solange diese Seite offen ist. */
  const tick = () => {
    if(view !== 'route'){ clearInterval(routeTimer); return; }
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;

    list.querySelectorAll('.plrow').forEach(r2 => r2.classList.remove('live', 'past'));
    jetzt.textContent = '';

    if(!heute){
      jetzt.className = 'nowcard quiet';
      jetzt.append(el('div', 'nl', 'Vorschau'));
      jetzt.append(el('div', 'nh', stops.length + ' Punkte'));
      jetzt.append(el('div', 'nt', 'von ' + stops[0].from + ' bis ' + hhmm(stopEnd(stops[stops.length - 1]))));
      return;
    }

    const laufend = stops.filter(s => {
      const a = minutesOf(s.from); return a !== null && a <= mins && stopEnd(s) > mins;
    });
    const kommend = stops.filter(s => minutesOf(s.from) > mins);

    // Vergangene Punkte abblenden, den laufenden hervorheben
    for(const s of stops){
      const r2 = list.querySelector('.plrow[data-id="' + s.id + '"]');
      if(!r2) continue;
      if(stopEnd(s) <= mins) r2.classList.add('past');
      if(laufend.length && laufend[laufend.length - 1].id === s.id) r2.classList.add('live');
    }

    if(laufend.length){
      const c = laufend[laufend.length - 1];
      const a = minutesOf(c.from), b = stopEnd(c);
      const cat = catOf(c);
      jetzt.className = 'nowcard';
      jetzt.style.setProperty('--cat', cat.color);

      const top = el('div', 'nrow');
      const ic = el('div', 'nic'); ic.append(catIcon(cat, 18));
      const txt = el('div');
      txt.append(el('div', 'nl', 'Jetzt  ·  ' + hhmm(mins)));
      txt.append(el('div', 'nh', c.name));
      top.append(ic, txt);
      jetzt.append(top);

      jetzt.append(el('div', 'nt', (c.address ? c.address + '  ·  ' : '')
        + 'noch ' + dauer(b - mins) + ', bis ' + hhmm(b)));

      const prog = el('div', 'nprog');
      const fill = el('div', 'nfill');
      fill.style.width = Math.min(100, Math.max(0, (mins - a) / (b - a) * 100)) + '%';
      prog.append(fill);
      jetzt.append(prog);

      if(kommend.length){
        jetzt.append(el('div', 'nnext', 'Danach ' + kommend[0].from + '  ·  ' + kommend[0].name
          + '  (in ' + dauer(minutesOf(kommend[0].from) - mins) + ')'));
      }
    }else if(kommend.length){
      const u = kommend[0];
      const cat = catOf(u);
      jetzt.className = 'nowcard';
      jetzt.style.setProperty('--cat', cat.color);
      const top = el('div', 'nrow');
      const ic = el('div', 'nic'); ic.append(catIcon(cat, 18));
      const txt = el('div');
      txt.append(el('div', 'nl', 'Jetzt frei  ·  ' + hhmm(mins)));
      txt.append(el('div', 'nh', u.name));
      top.append(ic, txt);
      jetzt.append(top);
      jetzt.append(el('div', 'nt', 'um ' + u.from + ', also in ' + dauer(minutesOf(u.from) - mins)
        + (u.address ? '  ·  ' + u.address : '')));
    }else{
      jetzt.className = 'nowcard quiet';
      jetzt.append(el('div', 'nl', 'Jetzt  ·  ' + hhmm(mins)));
      jetzt.append(el('div', 'nh', 'Für heute ist alles durch'));
      jetzt.append(el('div', 'nt', 'Der letzte Punkt war ' + stops[stops.length - 1].name + '.'));
    }
  };
  tick();
  routeTimer = setInterval(tick, 20000);   // alle 20 Sekunden genügt für Minuten

  // Beim heutigen Tag den laufenden Punkt in den Blick holen.
  if(heute) setTimeout(() => {
    const live = list.querySelector('.plrow.live');
    if(live) live.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 160);
}

function copyLastWeek(key, d){
  const src = routeStops(dayKey(addDays(d, -7)));
  if(!src.length){ toast('Für ' + dayLong(d) + ' vor einer Woche ist nichts eingetragen'); return; }
  if(routeStops(key).length && !confirm('Die ' + src.length + ' Punkte von vor einer Woche übernehmen und den Tag überschreiben?')) return;
  routeSave(key, src.map(s => Object.assign({}, s, { id: uid() })));
  renderRoute();
  toast(src.length + ' Punkte übernommen');
}

function stopForm(key, id){
  const stops = routeStops(key);
  const s = id ? stops.find(x => x.id === id) : null;
  const known = places();
  formSheet(s ? s.name : 'Punkt hinzufügen', [
    { k: 'from', label: 'Ab wann', type: 'time', value: s ? (s.from || '') : '' },
    { k: 'to', label: 'Bis wann', type: 'time', value: s ? (s.to || '') : '' },
    { k: 'name', label: 'Was oder wo', ph: 'Arbeit, Kirche, Gym, Zuhause…',
      value: s ? s.name : '', list: known.map(p => p.name) },
    { k: 'cat', label: 'Art', select: Object.keys(ROUTE_CATS).map(k2 => [k2, ROUTE_CATS[k2].name]),
      value: s ? (s.cat || 'sonst') : 'sonst' },
    { k: 'todo', label: 'Was dort zu tun ist — eine Zeile je Aufgabe', area: true,
      value: s ? (s.todo || '') : '' },
    { k: 'address', label: 'Adresse', ph: 'Gertrudstrasse 15, 8400 Winterthur',
      value: s ? (s.address || '') : '' },
    { k: 'coords', label: 'Koordinaten oder Kartenlink', ph: '47.4986, 8.7237',
      value: s && hasCoords(s) ? (s.lat + ', ' + s.lon) : '' }
  ], vals => {
    if(!vals.name) return 'Gib dem Punkt einen Namen.';
    if(!vals.from) return 'Ohne Uhrzeit lässt sich der Tag nicht ordnen.';
    if(vals.to && minutesOf(vals.to) !== null && minutesOf(vals.from) !== null
       && minutesOf(vals.to) <= minutesOf(vals.from)) return 'Das Ende liegt vor dem Anfang.';

    const body = { from: vals.from, to: vals.to, name: vals.name, cat: vals.cat,
                   todo: vals.todo, address: vals.address };
    let c = parseCoords(vals.coords);
    // Kein Koordinatenfeld ausgefüllt? Dann schauen, ob der Name einem
    // gespeicherten Ort entspricht, und dessen Koordinaten nehmen.
    if(!c){
      const match = known.find(p => p.name.toLowerCase() === vals.name.toLowerCase());
      if(match) c = { lat: match.lat, lon: match.lon };
    }
    if(c){ body.lat = c.lat; body.lon = c.lon; }

    const all = routeStops(key);
    if(s) Object.assign(s, body);
    else all.push(Object.assign({ id: uid() }, body));
    routeSave(key, all);
    renderRoute();
    return null;
  }, s ? 'Speichern' : 'Hinzufügen');

  // Löschknopf nachträglich in das offene Fenster hängen
  if(s) setTimeout(() => {
    const body = document.querySelector('.sheet .body');
    if(!body) return;
    const del = button('pill quiet', 'Diesen Punkt löschen');
    del.onclick = () => {
      routeSave(key, routeStops(key).filter(x => x.id !== s.id));
      closeOverlays(); renderRoute(); toast('Gelöscht');
    };
    body.append(del);
  }, 60);
}

/* Der übliche Montag als Vorlage. Zeiten und Koordinaten sind grob und
   sollen einmal genau gesetzt werden — das steht auch in den Aufgaben. */
function seedMonday(key){
  const plan = [
    { from: '05:30', to: '06:15', name: 'Aufstehen', cat: 'zuhause',
      address: 'Mattackerstrasse 33', todo: 'Stille Zeit\nFrühstück' },
    { from: '07:15', to: '07:55', name: 'Weg zur Arbeit', cat: 'reise',
      todo: 'Laptop und Badge dabei?' },
    { from: '08:00', to: '17:00', name: 'Arbeit ZHAW', cat: 'arbeit',
      address: 'Gertrudstrasse 15, 8400 Winterthur', lat: 47.4986, lon: 8.7237,
      todo: 'Koordinaten einmal genau setzen' },
    { from: '17:05', to: '17:40', name: 'Zug nach Wallisellen', cat: 'reise',
      address: 'Bahnhof Winterthur', lat: 47.5004, lon: 8.7238, todo: 'Abfahrt 17:10' },
    { from: '17:40', to: '19:00', name: 'Kirche', cat: 'glaube',
      address: 'Birgistrasse 7, 8304 Wallisellen', lat: 47.4152, lon: 8.5962,
      todo: 'Bibel mitnehmen' },
    { from: '19:30', to: '19:55', name: 'Zuhause essen', cat: 'essen',
      address: 'Mattackerstrasse 33', todo: 'Koordinaten noch setzen' },
    { from: '20:00', to: '21:15', name: 'PureGym Oerlikon', cat: 'training',
      address: 'Oerlikon, Zürich', lat: 47.4113, lon: 8.5445,
      todo: 'Push day\nSätze in der App eintragen' },
    { from: '21:30', to: '22:30', name: 'Zuhause', cat: 'zuhause',
      address: 'Mattackerstrasse 33', todo: 'Tag im Journal nachtragen' }
  ];
  if(routeStops(key).length && !confirm('Den üblichen Montag einsetzen und den Tag überschreiben?')) return;
  routeSave(key, plan.map(x => Object.assign({ id: uid() }, x)));

  // Die festen Orte gleich in die Kartenliste legen, falls noch nicht da.
  const pl = places();
  for(const x of plan){
    if(typeof x.lat !== 'number') continue;
    if(pl.some(p => p.name.toLowerCase() === x.name.toLowerCase())) continue;
    pl.push({ id: uid(), name: x.name, lat: x.lat, lon: x.lon, cat: 'Tagesplan', note: x.address, home: false });
  }
  save('sfj.places', pl);
  renderRoute();
  toast('Montag eingesetzt — Zeiten und Koordinaten noch prüfen');
}
VIEWS.route = renderRoute;
