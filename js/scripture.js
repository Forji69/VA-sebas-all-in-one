"use strict";
/* Bibeltext aufbereiten und Stellenangaben auflösen.
   Zwei Aufgaben: Aus dem Rohtext eines Verses sichtbare Elemente machen, und
   aus einer Angabe wie «Psalm 103,1-5» Buch, Kapitel und Verse berechnen.
   Braucht BOOKS und DATA aus state.js, wird also nach dieser Datei geladen. */

/* ---------------------------------------------------------------
   verseNodes() — ein Vers wird zu Elementen
   Der King-James-Text enthält zwei Besonderheiten, die im Rohtext als
   Zeichen stehen und beim Anzeigen unterschieden werden müssen:
     [In eckigen Klammern]  eine Überschrift, etwa «A Psalm of David»
     {in geschweiften}      entweder ein vom Übersetzer ergänztes Wort
                            oder eine Randnote; Randnoten enthalten
                            einen Doppelpunkt, ergänzte Wörter nicht.
   Gebaut wird ein DocumentFragment: eine Sammlung von Elementen, die in
   einem Zug in die Seite gehängt wird. Dabei wird nirgends innerHTML
   verwendet, sondern nur Textknoten — damit kann aus dem Bibeltext kein
   Code entstehen, egal was darin steht.
   --------------------------------------------------------------- */
function verseNodes(raw, wantNotes){
  const frag = document.createDocumentFragment();   // Sammelbehälter für das Ergebnis
  const notes = [];                                 // gefundene Randnoten, kommen zum Schluss
  let text = raw;                                   // Arbeitskopie, wird von vorne abgetragen

  // Beginnt der Vers mit einer Überschrift in eckigen Klammern, wird sie
  // abgetrennt und als eigene, kursive Zeile vorangestellt.
  const sup = text.match(/^\[([^\]]+)\]\s*/);
  if(sup){
    frag.appendChild(el('span', 'sup', sup[1]));    // sup[1] ist der Inhalt ohne Klammern
    text = text.slice(sup[0].length);               // der gefundene Teil fällt weg
  }

  // Alle geschweiften Klammern der Reihe nach durchgehen.
  const re = /\{([^}]*)\}/g;                        // g: findet nacheinander alle Vorkommen
  let last = 0, m;                                  // last = Ende der letzten Fundstelle
  while((m = re.exec(text))){
    // Der normale Text zwischen der letzten und dieser Fundstelle.
    frag.appendChild(document.createTextNode(text.slice(last, m.index)));
    if(m[1].includes(':')){
      // Mit Doppelpunkt: Randnote. Wird gesammelt, nicht mitten in den Satz gesetzt.
      // Das «...:» der Vorlage wird zu einem Gedankenstrich, das liest sich besser.
      notes.push(m[1].replace(/\.\.\.:/, ' —'));
    }else{
      // Ohne Doppelpunkt: vom Übersetzer ergänztes Wort, erscheint kursiv.
      const i = el('i');
      i.textContent = m[1];
      frag.appendChild(i);
    }
    last = m.index + m[0].length;                   // hinter die Fundstelle springen
  }
  // Der Rest nach der letzten Klammer.
  frag.appendChild(document.createTextNode(text.slice(last)));

  // Randnoten nur anhängen, wenn sie in den Einstellungen gewünscht sind.
  if(wantNotes) for(const n of notes) frag.appendChild(el('span', 'note', n));
  return frag;
}

/* plain() — derselbe Vers als nackter Text, ohne Auszeichnung.
   Wird fürs Kopieren, für die Suche und für die Gebetsstunde gebraucht:
   Überschrift weg, Randnoten weg, ergänzte Wörter bleiben (ohne Klammern),
   mehrfache Leerzeichen zu einem zusammengezogen. */
function plain(raw){
  return raw
    .replace(/^\[[^\]]+\]\s*/, '')                               // Überschrift entfernen
    .replace(/\{([^}]*)\}/g, (_, c) => c.includes(':') ? '' : c) // Note weg, Wort behalten
    .replace(/\s+/g, ' ')                                        // Leerraum vereinheitlichen
    .trim();
}

/* bundled() — holt einen Vers aus einer der beiden mitgelieferten Übersetzungen.
   Die Daten liegen als verschachtelte Listen: DATA[Übersetzung][Buch][Kapitel][Vers].
   Buch wird ab 0 gezählt, Kapitel und Vers ab 1 — daher die Abzüge.
   Gibt null zurück, wenn es den Vers dort nicht gibt; das kommt vor, weil die
   Zählung zwischen den Übersetzungen an elf Stellen um einen Vers abweicht. */
function bundled(src, b, c, v){
  const ch = DATA[src][b] && DATA[src][b][c - 1];   // das Kapitel, falls vorhanden
  return ch && ch[v - 1] !== undefined ? ch[v - 1] : null;
}

/* verseCount() — wie viele Zeilen ein Kapitel in der Anzeige braucht.
   Das Maximum beider Übersetzungen, damit keine Zeile fehlt; wo eine
   Übersetzung keinen Vers hat, erscheint später ein Gedankenstrich. */
function verseCount(b, c){
  return Math.max(DATA.sch[b][c - 1].length, DATA.kjv[b][c - 1].length);
}

/* ===============================================================
   Stellenangaben auflösen
   =============================================================== */

/* ALIAS ist ein Verzeichnis: normalisierter Buchname -> Nummer des Buches.
   Gefüllt wird es aus drei Schreibweisen je Buch (englisch, deutsch, Kürzel)
   und zusätzlich aus EXTRA für die Formen, die sonst niemand trifft —
   «Psalm» statt «Psalms», die englische Schreibweise «Zachariah», das
   deutsche «Epheser», dazu ein paar häufige Vertipper. */
const ALIAS = {};
const EXTRA = {
  'psalm': 18, 'psalms': 18, 'song': 21, 'song of songs': 21, 'canticles': 21,
  'zachariah': 37, 'epheser': 48, 'philippines': 49, 'phillipines': 49,
  'philipians': 49, 'apocalypse': 65, 'revelations': 65, '1 thess': 51,
  '2 thess': 52, 'ecclesiastes': 20, 'qoheleth': 20
};

/* Vereinheitlicht einen Namen, damit «1. Mose», «1 Mose» und «1.  mose»
   denselben Schlüssel ergeben: klein, ohne Punkte, einfache Leerzeichen. */
function normName(s){
  return s.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
}

// Verzeichnis aufbauen: je Buch drei Schreibweisen, danach die Sonderfälle.
BOOKS.forEach((b, i) => {
  ALIAS[normName(b.n)] = i;     // englischer Name, z. B. "john"
  ALIAS[normName(b.de)] = i;    // deutscher Name, z. B. "johannes"
  ALIAS[normName(b.nlt)] = i;   // Kürzel, z. B. "1sam"
});
for(const k in EXTRA) ALIAS[normName(k)] = EXTRA[k];

/* parseRef() — aus «Psalm 103,1-5» wird {b:18, c:103, vs:[1,2,3,4,5]}.
   Gibt null zurück, wenn die Angabe nicht lesbar ist; der Aufrufer zeigt
   dann einfach den Text unverändert an, statt abzustürzen. */
function parseRef(str){
  // Zerlegt die Angabe in drei Teile:
  //   1) Name, darf mit einer Ziffer beginnen (1 Samuel) und enthält sonst keine
  //   2) Kapitelnummer
  //   3) optional, nach Doppelpunkt: Verse, Bereiche, Aufzählungen
  const m = String(str).match(/^\s*([1-3]?\s*[^0-9]+?)\s+(\d+)\s*(?::\s*([\d\s,–-]+))?\s*$/);
  if(!m) return null;

  const bi = ALIAS[normName(m[1])];           // Buchname nachschlagen
  if(bi === undefined) return null;           // unbekanntes Buch

  const c = +m[2];                            // Kapitel als Zahl
  if(c < 1 || c > BOOKS[bi].c) return null;   // dieses Kapitel gibt es im Buch nicht

  let vs = null;                              // null bedeutet: ganzes Kapitel
  if(m[3]){
    vs = [];
    // Die Versangabe kann mehrteilig sein: «1-5, 9, 12-14».
    for(const part of m[3].split(',')){
      // Bindestrich oder Gedankenstrich trennt einen Bereich.
      const r = part.trim().split(/[–-]/).map(x => parseInt(x, 10)).filter(x => !isNaN(x));
      if(!r.length) continue;
      const a = r[0];                              // erster Vers
      const z = r.length > 1 ? r[1] : r[0];        // letzter Vers, bei Einzelvers derselbe
      // Obergrenze von 40 Versen je Teil: schützt vor Tippfehlern wie «1-500»,
      // die sonst eine endlos lange Liste erzeugen würden.
      for(let v = a; v <= z && v < a + 40; v++) vs.push(v);
    }
    if(!vs.length) vs = null;                 // nichts Brauchbares gefunden
  }

  return {
    b: bi,
    c: c,
    vs: vs,
    // Beschriftung für die Anzeige, immer mit englischem Buchnamen
    label: BOOKS[bi].n + ' ' + c + (m[3] ? ':' + m[3].replace(/\s+/g, '') : '')
  };
}

/* refText() — holt den Text zu einer aufgelösten Stelle.
   Ist kein Vers angegeben (ganzes Kapitel), werden höchstens die ersten drei
   Verse geliefert; den Rest liest man im Lesemodus. Fehlende Verse werden
   übersprungen, damit die Zählunterschiede zwischen den Übersetzungen keine
   Lücke im Satz hinterlassen. */
function refText(ref, src){
  const out = [];
  const list = ref.vs
    || Array.from({ length: Math.min(DATA[src][ref.b][ref.c - 1].length, 3) }, (_, i) => i + 1);
  for(const v of list){
    const raw = bundled(src, ref.b, ref.c, v);
    if(raw) out.push(plain(raw));
  }
  return out.join(' ');
}
