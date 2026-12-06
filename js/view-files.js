"use strict";
/* ===================== Dateispeicher =====================
   Das einzige Modul, das ohne den eigenen Server nicht arbeiten kann:
   Dateien landen im Dateisystem des Raspberry Pi, nicht im Browser.
   Solange keine Verbindung steht, erklärt die Seite genau das und bietet
   den Weg zu den Einstellungen an — sie tut nicht so, als funktioniere sie. */

let filesFolder = '/';

function fileSize(bytes){
  const b = Number(bytes) || 0;
  if(b < 1024) return b + ' B';
  if(b < 1024 * 1024) return (b / 1024).toFixed(0) + ' KB';
  if(b < 1024 * 1024 * 1024) return (b / 1024 / 1024).toFixed(1) + ' MB';
  return (b / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}

function renderFiles(){
  page.textContent = ''; page.className = 'narrow';
  const w = el('div', 'viewbody');
  w.append(pagehead('Dateien', 'Deine eigene Ablage auf dem Raspberry Pi: Dokumente, Noten, Belege. Die Dateien liegen auf deinem Gerät zuhause, nicht bei einem Anbieter — und darum braucht dieses Modul als einziges den laufenden Server.'));

  if(!(typeof API !== 'undefined' && API.online)){
    const e = el('div', 'empty');
    e.append(el('h3', '', 'Noch nicht verbunden'));
    e.append(el('p', '', (typeof API === 'undefined' || !API.base)
      ? 'Es ist noch kein eigener Server hinterlegt. Sobald die Schnittstelle auf dem Pi läuft, trägst du ihre Adresse in den Einstellungen ein und meldest dich an. Danach erscheinen hier deine Dateien, und das Hochladen wird freigeschaltet.'
      : 'Der Server ' + API.base + ' ist gerade nicht erreichbar. Läuft der Container, und bist du im selben Netz oder über die gesicherte Verbindung angemeldet?'));
    const r = el('div', 'row');
    const s = button('pill solid', 'Einstellungen öffnen'); s.onclick = openSettings;
    const again = button('pill', 'Erneut versuchen');
    again.onclick = async () => { await apiConnect(); renderFiles(); };
    r.append(s, again);
    e.append(r);
    w.append(e);

    const plan = el('div', 'card'); plan.style.marginTop = '1rem';
    plan.append(el('h3', '', 'Was hier entsteht'));
    plan.append(el('p', 'text',
      'Hochladen über ein Feld zum Hineinziehen, Ordner als einfache Pfade, Herunterladen mit Anmeldung, Löschen mit Rückfrage. '
      + 'Auf dem Server liegt zu jeder Datei nur ein Eintrag in der Tabelle files — der Inhalt selbst liegt im Dateisystem unter einem zufälligen Namen, '
      + 'damit sich über den echten Dateinamen nichts erraten lässt. Grenzen von Anfang an: höchstens 50 MB pro Datei und eine Prüfung, dass der Zielpfad das Datenverzeichnis nicht verlässt.'));
    w.append(plan);
    page.append(w);
    return;
  }

  /* ---- verbunden ---- */
  const drop = el('div', 'dropzone');
  drop.append(el('div', 'dz-title', 'Datei hierhin ziehen oder auswählen'));
  drop.append(el('div', 'dz-sub', 'Höchstens 50 MB pro Datei'));
  const picker = document.createElement('input');
  picker.type = 'file'; picker.multiple = true; picker.hidden = true;
  drop.append(picker);
  drop.onclick = () => picker.click();
  picker.onchange = () => upload(Array.from(picker.files));
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('over');
    upload(Array.from(e.dataTransfer.files));
  });
  w.append(drop);

  const status = el('div', 'status', '');
  w.append(status);

  async function upload(files){
    if(!files.length) return;
    for(const f of files){
      if(f.size > 50 * 1024 * 1024){
        status.className = 'status bad';
        status.textContent = f.name + ' ist grösser als 50 MB und wurde übersprungen.';
        continue;
      }
      status.className = 'status';
      status.textContent = 'Lade ' + f.name + ' hoch…';
      try{
        await apiUploadFile(f, filesFolder);
        status.className = 'status good';
        status.textContent = f.name + ' liegt auf dem Server.';
      }catch(err){
        status.className = 'status bad';
        status.textContent = 'Das Hochladen von ' + f.name + ' hat nicht geklappt.';
      }
    }
    renderFiles();
  }

  const listBox = el('div', 'loglist');
  listBox.append(el('div', 'textmuted', 'Lade Verzeichnis…'));
  w.append(listBox);
  page.append(w);

  apiListFiles(filesFolder).then(rows => {
    listBox.textContent = '';
    if(!rows.length){
      listBox.append(el('div', 'textmuted', 'Noch nichts abgelegt.'));
      return;
    }
    let total = 0;
    for(const f of rows){
      total += Number(f.size_bytes) || 0;
      const r = el('div', 'logrow');
      r.append(el('span', 'n', f.filename));
      r.append(el('span', 'v', fileSize(f.size_bytes) + ', ' + fmtDate(Date.parse(f.uploaded_at) || Date.now())));
      const dl = button('x', 'Laden');
      dl.onclick = () => downloadFile(f);
      const rm = button('x', 'Löschen');
      rm.onclick = async () => {
        if(!confirm('«' + f.filename + '» vom Server löschen?')) return;
        try{ await apiDeleteFile(f.id); renderFiles(); }
        catch(e){ toast('Löschen fehlgeschlagen'); }
      };
      r.append(dl, rm);
      listBox.append(r);
    }
    listBox.append(el('div', 'textmuted', rows.length + ' Dateien, zusammen ' + fileSize(total) + '.'));
  }).catch(() => {
    listBox.textContent = '';
    listBox.append(el('div', 'textmuted', 'Das Verzeichnis liess sich nicht laden.'));
  });
}

async function downloadFile(f){
  try{
    const blob = await apiDownloadFile(f.id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = f.filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }catch(e){ toast('Herunterladen fehlgeschlagen'); }
}
VIEWS.files = renderFiles;
