"use strict";
/* ===================== Karte =====================
   Die Kartenkacheln kommen von OpenStreetMap. Auf der veröffentlichten
   Seite sind fremde Bilder gesperrt, dort zeigt die App stattdessen eine
   massstabsgetreue Skizze der gespeicherten Orte. Auf dem eigenen Server
   erscheint die richtige Karte.
   Die Kachelrechnung (Web-Mercator) ist von Hand geschrieben, damit keine
   fremde Kartenbibliothek nötig ist. */

const TILE = 256;

/* Kachelquellen. OpenStreetMap verlangt in seiner Nutzungsrichtlinie, dass
   sich eine Anwendung identifiziert; aus einem eingebetteten Rahmen heraus
   geht das nicht, dort antwortet der Server mit 403. Carto liefert dieselben
   OSM-Daten als fertige Karte und erlaubt die Einbindung ohne Schlüssel. */
const TILE_SOURCES = {
  cartodark: { name: 'Dunkel', url: 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
               credit: '© OpenStreetMap-Mitwirkende, © CARTO' },
  cartolight: { name: 'Hell', url: 'https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
                credit: '© OpenStreetMap-Mitwirkende, © CARTO' },
  osm: { name: 'OSM direkt', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
         credit: '© OpenStreetMap-Mitwirkende', needsDomain: true }
};
function tileKey(){
  let k;
  try{ k = localStorage.getItem('sfj.tiles'); }catch(e){ k = null; }
  if(!TILE_SOURCES[k]) return 'cartodark';
  /* OSM direkt braucht eine echte Adresse. Wird die App aus einer Datei oder
     in einem eingebetteten Rahmen geöffnet, lehnt der Server ab — dann gar
     nicht erst versuchen. */
  if(TILE_SOURCES[k].needsDomain && (location.protocol === 'file:' || onClaude())) return 'cartodark';
  return k;
}
function setTileKey(k){ try{ localStorage.setItem('sfj.tiles', k); }catch(e){} }
function tileUrl(z, x, y){
  return TILE_SOURCES[tileKey()].url.replace('{z}', z).replace('{x}', x).replace('{y}', y);
}
const mapViews = {
  find: { z: 13, lat: 47.3769, lon: 8.5417 },   // freie Karte, Startpunkt Zürich
  plan: { z: 11, lat: 47.45, lon: 8.64 }        // Tagesroute, Raum Zürich–Winterthur
};
let mapSel = null;

function lonToX(lon, z){ return (lon + 180) / 360 * Math.pow(2, z); }
function latToY(lat, z){
  const r = lat * Math.PI / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z);
}
function xToLon(x, z){ return x / Math.pow(2, z) * 360 - 180; }
function yToLat(y, z){
  const n = Math.PI - 2 * Math.PI * y / Math.pow(2, z);
  return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}
function distanceKm(a, b){
  const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/* Koordinaten aus einem Kartenlink oder aus getippten Zahlen lesen. */
function parseCoords(input){
  const s = String(input || '').trim();
  if(!s) return null;
  const pats = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,                 // Google: /@47.37,8.54,15z
    /[?&]q=(-?\d+\.\d+),\s*(-?\d+\.\d+)/,         // Google: ?q=47.37,8.54
    /[?&]ll=(-?\d+\.\d+),\s*(-?\d+\.\d+)/,        // Apple: ?ll=47.37,8.54
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,             // Google: eingebettet
    /#map=\d+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/,       // OpenStreetMap
    /mlat=(-?\d+\.\d+)&mlon=(-?\d+\.\d+)/,        // OpenStreetMap Marker
    /^(-?\d+[.,]\d+)[,; ]\s*(-?\d+[.,]\d+)$/      // von Hand getippt
  ];
  for(const re of pats){
    const m = s.match(re);
    if(m){
      const lat = parseFloat(String(m[1]).replace(',', '.'));
      const lon = parseFloat(String(m[2]).replace(',', '.'));
      if(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat: lat, lon: lon };
    }
  }
  return null;
}

function places(){ const a = load('sfj.places', []); return Array.isArray(a) ? a : []; }

function renderMap(){
  page.textContent = ''; page.className = 'narrow';
  const list = places();
  const w = el('div', 'viewbody');
  w.append(pagehead('Karte', 'Orte, die du wiederfinden willst: Kirchen, Trainingsrouten, Läden. Koordinaten kannst du von Hand eintragen oder einen Kartenlink einfügen — die App liest sie heraus.'));

  const row = el('div', 'row'); row.style.marginTop = '1.3rem';
  const add = button('pill solid', 'Ort hinzufügen');
  add.onclick = () => placeForm(null);
  const here = button('pill', 'Mein Standort');
  here.onclick = () => {
    if(!navigator.geolocation){ toast('Dieses Gerät gibt den Standort nicht her'); return; }
    here.textContent = 'Suche…';
    navigator.geolocation.getCurrentPosition(pos => {
      mapViews.find.lat = pos.coords.latitude; mapViews.find.lon = pos.coords.longitude; mapViews.find.z = 15;
      here.textContent = 'Mein Standort';
      renderMap();
    }, () => { here.textContent = 'Mein Standort'; toast('Standort wurde nicht freigegeben'); },
    { timeout: 8000 });
  };
  row.append(add, here);
  w.append(row);

  /* Karte oder Skizze */
  w.append(tileMap(list));

  /* Liste */
  if(!list.length){
    const e = el('div', 'empty');
    e.append(el('h3', '', 'Noch keine Orte'),
      el('p', '', 'Füge den ersten hinzu: Name, dazu entweder die Koordinaten oder ein Link aus Google Maps, Apple Karten oder OpenStreetMap.'));
    const b = button('pill', 'Ersten Ort hinzufügen'); b.onclick = () => placeForm(null);
    e.append(b); w.append(e);
  }else{
    const home = list.find(x => x.home) || null;
    w.append(el('div', 'ntsection', list.length + (list.length === 1 ? ' Ort' : ' Orte')));
    const box = el('div', 'entries');
    for(const pl of list.slice().sort((a, b) => (b.home ? 1 : 0) - (a.home ? 1 : 0))){
      const c = el('div', 'card');
      c.append(el('h3', '', pl.name + (pl.home ? ' — Ausgangspunkt' : '')));
      const m = el('div', 'meta');
      m.append(el('span', '', pl.lat.toFixed(5) + ', ' + pl.lon.toFixed(5)));
      if(pl.cat) m.append(el('span', '', pl.cat));
      if(home && home.id !== pl.id) m.append(el('span', '', distanceKm(home, pl).toFixed(1) + ' km Luftlinie'));
      c.append(m);
      if(pl.note) c.append(el('p', 'text', pl.note));
      const tools = el('div', 'tools');
      const show = button('', 'Auf der Karte zeigen');
      show.onclick = () => { mapViews.find.lat = pl.lat; mapViews.find.lon = pl.lon; mapViews.find.z = 15; mapSel = pl.id; renderMap(); window.scrollTo({ top: 0 }); };
      const osm = document.createElement('a');
      osm.href = 'https://www.openstreetmap.org/?mlat=' + pl.lat + '&mlon=' + pl.lon + '#map=16/' + pl.lat + '/' + pl.lon;
      osm.target = '_blank'; osm.rel = 'noopener noreferrer';
      osm.textContent = 'In OpenStreetMap öffnen';
      osm.style.cssText = 'font-family:var(--sans);font-size:.76rem;color:var(--ink-soft);text-decoration:none';
      const star = button('', pl.home ? 'Ausgangspunkt aufheben' : 'Als Ausgangspunkt');
      star.onclick = () => {
        const all = places();
        for(const x of all) x.home = (x.id === pl.id) ? !pl.home : false;
        save('sfj.places', all); renderMap();
      };
      const ed = button('', 'Bearbeiten'); ed.onclick = () => placeForm(pl.id);
      const rm = button('del', 'Löschen');
      rm.onclick = () => { if(confirm('«' + pl.name + '» löschen?')){ save('sfj.places', places().filter(x => x.id !== pl.id)); renderMap(); } };
      tools.append(show, osm, star, ed, rm);
      c.append(tools);
      box.append(c);
    }
    w.append(box);
  }
  page.append(w);
}

/* ---------- echte Karte aus Kacheln ---------- */
function tileMap(list, opts){
  opts = opts || {};
  const view = opts.view || mapViews.find;
  const route = opts.route || null;
  const box = el('div', 'mapbox');
  const layer = el('div', 'maplayer');
  box.append(layer);

  const zin = button('mapzoom', '+'); zin.title = 'Näher';
  const zout = button('mapzoom', '−'); zout.title = 'Weiter weg';
  const zoomBox = el('div', 'mapzooms'); zoomBox.append(zin, zout);
  box.append(zoomBox);
  const credit = el('div', 'mapcredit', TILE_SOURCES[tileKey()].credit);
  box.append(credit);
  const picker = el('div', 'mapsrc');
  for(const k of Object.keys(TILE_SOURCES)){
    const b = button('pill' + (tileKey() === k ? ' on' : ''), TILE_SOURCES[k].name);
    if(TILE_SOURCES[k].needsDomain) b.title = 'Funktioniert nur, wenn die App über eine eigene Adresse ausgeliefert wird';
    b.onclick = () => {
      setTileKey(k);
      picker.querySelectorAll('.pill').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      credit.textContent = TILE_SOURCES[k].credit;
      draw();
    };
    picker.append(b);
  }
  box.append(picker);

  let fails = 0;
  /* Liefert die gewählte Quelle nichts, wird nach vier fehlgeschlagenen
     Kacheln einmalig auf die Standardquelle zurückgeschaltet und erklärt,
     warum. So steht nie ein Feld voller Fehlerbilder da. */
  const tileTrouble = () => {
    if(box.querySelector('.maptrouble')) return;
    const was = tileKey();
    const bar = el('div', 'maptrouble');
    if(was !== 'cartodark'){
      setTileKey('cartodark');
      picker.querySelectorAll('.pill').forEach((x, i) => {
        x.classList.toggle('on', Object.keys(TILE_SOURCES)[i] === 'cartodark');
      });
      credit.textContent = TILE_SOURCES.cartodark.credit;
      bar.append(el('b', '', 'Auf eine andere Kartenquelle gewechselt.'));
      bar.append(el('span', '', TILE_SOURCES[was].name + ' hat die Kacheln abgelehnt. '
        + (TILE_SOURCES[was].needsDomain
           ? 'OpenStreetMap verlangt, dass sich die Anwendung über den Referer ausweist; aus einer lokalen Datei oder einem eingebetteten Rahmen geht das nicht. Es funktioniert erst, wenn die App über eine eigene Adresse ausgeliefert wird.'
           : 'Vielleicht ist der Anbieter gerade nicht erreichbar.')));
      box.append(bar);
      setTimeout(() => { const b = box.querySelector('.maptrouble'); if(b) b.remove(); }, 9000);
      draw();
      return;
    }
    bar.append(el('b', '', 'Es kommen keine Kacheln an.'));
    bar.append(el('span', '', 'Prüfe die Verbindung, oder wähle unten eine andere Quelle.'));
    box.append(bar);
  };
  const draw = () => {
    const rect = box.getBoundingClientRect();
    const mapView = view;
    fails = 0;
    const old = box.querySelector('.maptrouble'); if(old) old.remove();
    const wPx = rect.width || 600, hPx = rect.height || 380;
    layer.textContent = '';
    const cx = lonToX(mapViews.find.lon, mapViews.find.z) * TILE;
    const cy = latToY(mapViews.find.lat, mapViews.find.z) * TILE;
    const left = cx - wPx / 2, top = cy - hPx / 2;
    const x0 = Math.floor(left / TILE), y0 = Math.floor(top / TILE);
    const x1 = Math.floor((left + wPx) / TILE), y1 = Math.floor((top + hPx) / TILE);
    const max = Math.pow(2, mapViews.find.z);
    for(let x = x0; x <= x1; x++){
      for(let y = y0; y <= y1; y++){
        if(y < 0 || y >= max) continue;
        const tx = ((x % max) + max) % max;
        const img = document.createElement('img');
        img.src = 'https://tile.openstreetmap.org/' + mapViews.find.z + '/' + tx + '/' + y + '.png';
        img.alt = ''; img.loading = 'lazy'; img.className = 'tile';
        // Auf ganze Pixel runden: Bruchteile erzeugen sonst feine Fugen
        // zwischen den Kacheln, weil der Browser abwechselnd auf- und abrundet.
        img.style.left = Math.round(x * TILE - left) + 'px';
        img.style.top = Math.round(y * TILE - top) + 'px';
        layer.append(img);
      }
    }
    for(const pl of list){
      const px = lonToX(pl.lon, mapViews.find.z) * TILE - left;
      const py = latToY(pl.lat, mapViews.find.z) * TILE - top;
      if(px < -40 || py < -40 || px > wPx + 40 || py > hPx + 40) continue;
      const pin = el('div', 'pin' + (mapSel === pl.id ? ' on' : '') + (route ? ' num' : ''));
      pin.style.left = px + 'px'; pin.style.top = py + 'px';
      pin.title = pl.name;
      pin.append(el('span', '', (route ? nr + '. ' : '') + pl.name));
      pin.onclick = () => { mapSel = pl.id; draw(); };
      layer.append(pin);
    }
  };

  zin.onclick = () => { view.z = Math.min(19, view.z + 1); draw(); };
  zout.onclick = () => { view.z = Math.max(3, view.z - 1); draw(); };

  /* Ziehen */
  let drag = null;
  const start = (e) => {
    const pt = e.touches ? e.touches[0] : e;
    drag = { x: pt.clientX, y: pt.clientY, lat: view.lat, lon: view.lon };
  };
  const move = (e) => {
    if(!drag) return;
    const pt = e.touches ? e.touches[0] : e;
    const dx = pt.clientX - drag.x, dy = pt.clientY - drag.y;
    const cx = lonToX(drag.lon, view.z) * TILE - dx;
    const cy = latToY(drag.lat, view.z) * TILE - dy;
    view.lon = xToLon(cx / TILE, view.z);
    view.lat = yToLat(cy / TILE, view.z);
    draw();
    if(e.cancelable) e.preventDefault();
  };
  const end = () => { drag = null; };
  box.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  box.addEventListener('touchstart', start, { passive: true });
  box.addEventListener('touchmove', move, { passive: false });
  box.addEventListener('touchend', end);

  setTimeout(draw, 30);
  return box;
}

/* ---------- Skizze, wenn keine Kacheln geladen werden dürfen ---------- */
function sketchMap(list, route){
  const box = el('div', 'chartbox');
  if(list.length < 1){
    box.append(el('p', 'textmuted', 'Sobald Orte gespeichert sind, erscheinen sie hier als Skizze.'));
    return box;
  }
  const Wv = 700, Hv = 320, pad = 40;
  const svg = svgNS('svg', { viewBox: '0 0 ' + Wv + ' ' + Hv, role: 'img' });
  svg.setAttribute('aria-label', 'Skizze der gespeicherten Orte');
  const lats = list.map(p => p.lat), lons = list.map(p => p.lon);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const spanLat = (maxLat - minLat) || 0.01, spanLon = (maxLon - minLon) || 0.01;
  const px = p => pad + (p.lon - minLon) / spanLon * (Wv - 2 * pad);
  const py = p => Hv - pad - (p.lat - minLat) / spanLat * (Hv - 2 * pad);
  if(route && route.length > 1){
    const path = svgNS('path', { d: 'M' + route.map(r => px(r).toFixed(1) + ' ' + py(r).toFixed(1)).join('L'), fill: 'none' });
    path.style.cssText = 'stroke:var(--c-blue);stroke-width:2.5;stroke-linejoin:round;opacity:.8';
    svg.append(path);
  }
  for(const pl of list){
    const c = svgNS('circle', { cx: px(pl).toFixed(1), cy: py(pl).toFixed(1), r: pl.home ? 7 : 5 });
    c.style.fill = pl.home ? 'var(--c-yellow)' : 'var(--accent)';
    svg.append(c);
    const tx = svgNS('text', { x: (px(pl) + 10).toFixed(1), y: (py(pl) + 4).toFixed(1) });
    tx.style.cssText = 'font:500 11px var(--sans);fill:var(--ink)';
    tx.textContent = pl.name;
    svg.append(tx);
  }
  box.append(svg);
  const km = list.length > 1
    ? distanceKm({ lat: minLat, lon: minLon }, { lat: maxLat, lon: maxLon }).toFixed(1)
    : '0';
  box.append(el('p', 'textmuted', 'Die Punkte stehen massstabsgetreu zueinander; die Diagonale dieses Ausschnitts misst rund ' + km + ' km.'));
  return box;
}

function placeForm(id){
  const all = places();
  const pl = id ? all.find(x => x.id === id) : null;
  formSheet(pl ? 'Ort bearbeiten' : 'Ort hinzufügen', [
    { k: 'name', label: 'Name', ph: 'Gemeinde, Laufrunde, Laden…', value: pl ? pl.name : '' },
    { k: 'coords', label: 'Koordinaten oder Kartenlink', ph: '47.3769, 8.5417 — oder Link einfügen',
      value: pl ? (pl.lat + ', ' + pl.lon) : '' },
    { k: 'cat', label: 'Kategorie', ph: 'Kirche, Training, Einkauf…', value: pl ? (pl.cat || '') : '' },
    { k: 'note', label: 'Notiz', area: true, value: pl ? (pl.note || '') : '' }
  ], vals => {
    if(!vals.name) return 'Gib dem Ort einen Namen.';
    const c = parseCoords(vals.coords);
    if(!c) return 'Daraus kann ich keine Koordinaten lesen. Zwei Zahlen wie «47.3769, 8.5417» oder ein Link aus Google Maps, Apple Karten oder OpenStreetMap.';
    const body = { name: vals.name, lat: c.lat, lon: c.lon, cat: vals.cat, note: vals.note };
    if(pl) Object.assign(pl, body);
    else all.push(Object.assign({ id: uid(), home: all.length === 0 }, body));
    save('sfj.places', all);
    mapViews.find.lat = c.lat; mapViews.find.lon = c.lon; mapViews.find.z = 14;
    renderMap();
    return null;
  }, pl ? 'Speichern' : 'Hinzufügen');
}
VIEWS.map = renderMap;
