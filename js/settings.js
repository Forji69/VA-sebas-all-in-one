"use strict";
/* Einstellungen, eigener Server, Sicherung.
   Hier wählst du die Spalten, hinterlegst die Lizenzschlüssel der beiden
   geschützten Übersetzungen, meldest dich an deinem eigenen Server an und
   sicherst oder stellst deine Daten wieder her. BACKUP_KEYS zählt auf, was in
   die Sicherungsdatei gehört; wer ein Modul ergänzt, trägt seinen Schlüssel
   dort nach. */
function openSettings(){
  sheet('Settings',(body)=>{
    const g1=el('div','setgroup');
    g1.append(el('h3','','Columns'),el('p','','Pick the translations to read side by side. Two or three is comfortable on a phone.'));
    const row1=el('div','row');
    for(const id of ORDER){
      const b=button('pill'+(S.cols.includes(id)?' on':''),SOURCES[id].name);
      b.onclick=()=>{
        if(S.cols.includes(id)) S.cols=S.cols.filter(x=>x!==id);
        else S.cols=ORDER.filter(x=>S.cols.includes(x)||x===id);
        if(!S.cols.length) S.cols=[id];
        saveS(); b.classList.toggle('on'); if(view==='read') render();
      };
      row1.append(b);
    }
    g1.append(row1);
    const nt=document.createElement('label'); nt.className='toggle';
    const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=!!S.notes;
    cb.onchange=()=>{ S.notes=cb.checked; saveS(); if(view==='read') render(); };
    nt.append(cb,document.createTextNode('Show the KJV translators’ margin notes'));
    g1.append(nt); body.append(g1);

    const g2=el('div','setgroup');
    g2.append(el('h3','','Hoffnung für Alle'),
      el('p','','HFA is copyrighted by Fontis and Biblica, so its text cannot be bundled here. Biblica publishes it through API.Bible: get a free key at scripture.api.bible, then load the list below and pick the German Bible your key is allowed to read.'));
    const r2=el('div','row');
    const k2=document.createElement('input'); k2.className='field'; k2.type='password'; k2.placeholder='API.Bible key'; k2.value=S.apibible.key;
    const load2=button('pill','Load Bibles'); r2.append(k2,load2);
    const pick=document.createElement('select'); pick.className='field'; pick.hidden=true;
    const st2=el('div','status',S.apibible.bibleId?('Using '+(S.apibible.name||S.apibible.bibleId)):'No Bible chosen yet.');
    k2.addEventListener('input',()=>{ S.apibible.key=k2.value.trim(); saveS(); liveCache.clear(); });
    load2.onclick=async()=>{
      S.apibible.key=k2.value.trim(); saveS();
      if(!S.apibible.key){ st2.className='status bad'; st2.textContent='Add a key first.'; return; }
      st2.className='status'; st2.textContent='Loading…';
      try{
        const r=await fetch('https://api.scripture.api.bible/v1/bibles?language=deu',{headers:{'api-key':S.apibible.key}});
        if(!r.ok) throw Object.assign(new Error('http'),{kind:'http',status:r.status});
        const j=await r.json();
        pick.textContent=''; pick.hidden=false;
        const o0=document.createElement('option'); o0.value=''; o0.textContent='Choose a German Bible…'; pick.append(o0);
        for(const bib of (j.data||[])){
          const o=document.createElement('option');
          o.value=bib.id; o.textContent=(bib.abbreviationLocal||bib.abbreviation||'')+' — '+(bib.nameLocal||bib.name);
          if(bib.id===S.apibible.bibleId) o.selected=true;
          pick.append(o);
        }
        st2.className='status good'; st2.textContent=(j.data||[]).length+' German Bibles are available to this key.';
      }catch(err){ st2.className='status bad'; st2.textContent=troubleText(err.kind?err:{kind:'network'}); }
    };
    pick.onchange=()=>{
      S.apibible.bibleId=pick.value;
      S.apibible.name=pick.selectedOptions[0]?pick.selectedOptions[0].textContent:'';
      saveS(); liveCache.clear();
      st2.className='status good'; st2.textContent=pick.value?('Using '+S.apibible.name):'No Bible chosen yet.';
      if(view==='read'&&S.cols.includes('hfa')) render();
    };
    const man=el('div','row');
    const mid=document.createElement('input'); mid.className='field'; mid.placeholder='…or paste a Bible ID directly'; mid.value=S.apibible.bibleId;
    mid.addEventListener('change',()=>{ S.apibible.bibleId=mid.value.trim(); S.apibible.name=''; saveS(); liveCache.clear(); if(view==='read') render(); });
    man.append(mid);
    g2.append(r2,pick,man,st2); body.append(g2);

    const g3=el('div','setgroup');
    g3.append(el('h3','','New Living Translation'),
      el('p','','The NLT is copyrighted by Tyndale House Publishers. Tyndale runs its own service at api.nlt.to — request a key there and paste it here.'));
    const r3=el('div','row');
    const k3=document.createElement('input'); k3.className='field'; k3.type='password'; k3.placeholder='NLT API key'; k3.value=S.nltcfg.key;
    k3.addEventListener('input',()=>{ S.nltcfg.key=k3.value.trim(); saveS(); liveCache.clear(); });
    const test3=button('pill','Test'); const st3=el('div','status','');
    test3.onclick=async()=>{
      st3.className='status'; st3.textContent='Testing…';
      try{ const v=await fetchNLT(42,3); st3.className='status good'; st3.textContent=Object.keys(v).length+' verses came back. It works.'; liveCache.clear(); if(view==='read') render(); }
      catch(err){ st3.className='status bad'; st3.textContent=troubleText(err); }
    };
    r3.append(k3,test3); g3.append(r3,st3); body.append(g3);

    const g4=el('div','setgroup');
    g4.append(el('h3','','Your writing'),
      el('p','','Highlights, verse notes, preachings, questions, names, quiet times and blessings all live in this browser only. Nothing is sent anywhere. Clearing your browser data erases them, so take a backup now and then.'));
    const syncLine=el('p',''); syncLine.setAttribute('data-sync','1'); syncLine.textContent=syncWords();
    syncLine.style.marginBottom='.7rem'; g4.append(syncLine);
    const r4=el('div','row');
    const bk=button('pill','Back up everything'); bk.onclick=backup;
    const rs=button('pill','Restore from a backup'); rs.onclick=restore;
    r4.append(bk,rs); g4.append(r4);
    const counts=[['Highlights',Object.keys(marks).length],['Verse notes',Object.keys(vnotes).length],
      ['Preachings',load('sfj.preach',[]).length],['Preaching notes',jList('notes').length],
      ['Questions',jList('questions').length],['People',jList('people').length],
      ['Quiet times',jList('quiet').length],['Blessings',jList('blessings').length]];
    const c=el('p',''); c.style.marginTop='.7rem';
    c.textContent=counts.filter(x=>x[1]).map(x=>x[1]+' '+x[0].toLowerCase()).join(', ')||'Nothing written down yet.';
    g4.append(c); body.append(g4);

    /* ---- eigener Server ---- */
    const gs=el('div','setgroup');
    gs.append(el('h3','','Eigener Server'),
      el('p','','Läuft deine API auf dem Raspberry Pi, trägst du hier ihre Adresse ein und meldest dich an. '+
        'Danach führt der Server alle deine Daten: Markierungen, Notizen, Tagesplan, Essen, Training, Erinnerungen und Orte. Dasselbe Konto zeigt auf jedem Gerät denselben Stand. '+
        'Adresse und Token bleiben auf diesem Gerät und werden nie mit deinem Konto synchronisiert.'));
    const sLine=el('p',''); sLine.setAttribute('data-api','1');
    sLine.textContent=(typeof apiWords==='function')?apiWords():'';
    sLine.style.marginBottom='.7rem';
    gs.append(sLine);
    const sr1=el('div','row');
    const sUrl=document.createElement('input'); sUrl.className='field';
    sUrl.placeholder='http://raspberrypi.local:8000'; sUrl.value=(typeof API!=='undefined'?API.base:'');
    sr1.append(sUrl);
    const sr2=el('div','row');
    const sUser=document.createElement('input'); sUser.className='field'; sUser.placeholder='Benutzername';
    const sPass=document.createElement('input'); sPass.className='field'; sPass.type='password'; sPass.placeholder='Passwort';
    sr2.append(sUser,sPass);
    const sr3=el('div','row');
    const sGo=button('pill solid','Anmelden');
    const sPull=button('pill','Vom Server holen');
    const sPush=button('pill','Hochladen');
    const sOut=button('pill quiet','Abmelden');
    sr3.append(sGo,sPull,sPush,sOut);
    const sSt=el('div','status','');
    sGo.onclick=async()=>{
      if(!sUrl.value.trim()){ sSt.className='status bad'; sSt.textContent='Adresse fehlt.'; return; }
      sSt.className='status'; sSt.textContent='Verbinde…';
      try{
        await apiLogin(sUrl.value,sUser.value,sPass.value);
        sPass.value='';
        sSt.className='status'; sSt.textContent='Angemeldet. Gleiche Daten ab…';
        // Direkt nach der Anmeldung alle Bereiche abgleichen: Was auf dem
        // Server neuer ist, kommt herunter; was er nicht kennt, geht hinauf.
        let info = {pulled:0, pushed:0};
        try{ info = await apiMergeState(); }catch(e){}
        try{ const r = await apiPullBible(); info.marks = r.marks; info.notes = r.notes; }catch(e){}
        rehydrate();
        sSt.className='status good';
        sSt.textContent = apiWords() + ' ' + info.pulled + ' Bereiche übernommen, '
          + info.pushed + ' hochgeladen'
          + (info.marks !== undefined ? ', ' + info.marks + ' Markierungen und ' + info.notes + ' Notizen vom Server' : '') + '.';
      }catch(e){
        sSt.className='status bad';
        sSt.textContent = e.kind==='mixed'
          ? 'Diese Seite läuft über HTTPS und darf deshalb keinen Server über HTTP ansprechen — '
            + 'der Browser blockt das, bevor etwas hinausgeht. Zwei Wege: die App vom Pi selbst ausliefern '
            + '(dann ist beides dieselbe Herkunft), oder dem Pi ein echtes Zertifikat geben und hier eine https-Adresse eintragen.'
          : e.kind==='auth' ? 'Benutzername oder Passwort stimmt nicht.'
          : e.kind==='network'
            ? 'Keine Antwort erhalten. Drei mögliche Gründe: der Server läuft nicht, die Adresse stimmt nicht, '
              + 'oder der Browser blockt wegen der Herkunft. Diese Seite läuft unter ' + location.origin
              + ' — genau diese Adresse muss in ALLOWED_ORIGINS auf dem Server stehen.'
          : e.status ? 'Der Server antwortet mit HTTP ' + e.status + '.'
          : 'Unerwarteter Fehler bei der Anmeldung.';
      }
    };
    sPull.onclick=async()=>{
      if(!API.online){ sSt.className='status bad'; sSt.textContent='Erst anmelden.'; return; }
      sSt.className='status'; sSt.textContent='Hole Daten…';
      try{
        const r=await apiPullBible();
        const m=await apiMergeState();
        rehydrate();
        sSt.className='status good';
        sSt.textContent=r.marks+' Markierungen, '+r.notes+' Notizen und '+m.pulled+' weitere Bereiche vom Server übernommen.';
      }catch(e){ sSt.className='status bad'; sSt.textContent='Das hat nicht geklappt.'; }
    };
    sPush.onclick=async()=>{
      if(!API.online){ sSt.className='status bad'; sSt.textContent='Erst anmelden.'; return; }
      if(!confirm('Alle Markierungen und Versnotizen aus diesem Browser auf den Server schreiben?')) return;
      sSt.className='status'; sSt.textContent='Lade hoch…';
      try{
        const n=await apiPushBible();
        const m=await apiPushAllState();
        sSt.className='status good';
        sSt.textContent=n+' Markierungen und Notizen sowie '+m+' weitere Bereiche hochgeladen.';
      }catch(e){ sSt.className='status bad'; sSt.textContent='Abgebrochen. Teile sind eventuell schon oben.'; }
    };
    sOut.onclick=()=>{ apiLogout(); sSt.className='status'; sSt.textContent='Abgemeldet.'; };

    const sReg=button('pill','Neues Konto anlegen');
    sReg.onclick=()=>{
      const base=sUrl.value.trim();
      if(!base){ sSt.className='status bad'; sSt.textContent='Trag zuerst die Adresse des Servers ein.'; return; }
      formSheet('Neues Konto auf '+base,[
        {k:'user',label:'Benutzername',ph:'drei Zeichen oder mehr'},
        {k:'pass',label:'Passwort',type:'password',ph:'mindestens zehn Zeichen'},
        {k:'pass2',label:'Passwort wiederholen',type:'password'},
        {k:'code',label:'Einladungscode (nur falls dein Server einen verlangt)'}
      ],vals=>{
        if(!vals.user || vals.user.length<3) return 'Der Benutzername braucht mindestens drei Zeichen.';
        if(vals.pass.length<10) return 'Das Passwort braucht mindestens zehn Zeichen.';
        if(vals.pass!==vals.pass2) return 'Die beiden Passwörter sind nicht gleich.';
        // Das Anlegen läuft im Hintergrund weiter, das Fenster schliesst sofort.
        (async()=>{
          sSt.className='status'; sSt.textContent='Lege Konto an…';
          try{
            await apiRegister(base,vals.user,vals.pass,vals.code);
            sUser.value=vals.user;
            const m=await apiPushAllState();
            const n=await apiPushBible();
            rehydrate();
            sSt.className='status good';
            sSt.textContent='Konto «'+vals.user+'» angelegt und angemeldet. '+m+' Bereiche und '+n+' Einträge übertragen.';
          }catch(e){
            sSt.className='status bad';
            sSt.textContent = e.kind==='network' ? 'Keine Antwort vom Server unter '+base+'.'
              : e.detail ? e.detail
              : 'Die Registrierung hat nicht geklappt (HTTP '+(e.status||'?')+').';
          }
        })();
        return null;
      },'Konto anlegen');
    };
    sr3.append(sReg);
    gs.append(sr1,sr2,sr3,sSt);
    body.append(gs);

    const g5=el('div','setgroup');
    g5.append(el('h3','','Run it yourself'),
      el('p','','Pages published on claude.ai are sealed off from outside services, so HFA, the NLT and the Spotify players only work when you run this file yourself. Save it, serve the folder (for example with "python3 -m http.server"), and open it there.'));
    const gLock=el('div','setgroup');
    gLock.append(el('h3','','Sperre vor der App'),
      el('p','','Eine Sperre schützt gegen fremde Blicke auf einem offenen Gerät. Sie gilt nur in diesem Browser: '+
        'Die Prüfsumme des Passworts steht hier und nicht im Quelltext, denn der Quelltext ist öffentlich. '+
        'Ein echter Schutz ist sie nicht — die Prüfung läuft im Browser. Den leistet der eigene Server mit gehashten Passwörtern.'));
    const lockState=el('div','status',(typeof lockHash==='function' && lockHash())
      ? 'Die Sperre ist eingerichtet.' : 'Keine Sperre eingerichtet.');
    const rl=el('div','row');
    const setLock=button('pill',(typeof lockHash==='function' && lockHash())?'Passwort ändern':'Sperre einrichten');
    setLock.onclick=()=>{
      formSheet('Sperre einrichten',[
        {k:'user',label:'Benutzername',value:'sebas'},
        {k:'pass',label:'Passwort',type:'password',ph:'mindestens zehn Zeichen'},
        {k:'pass2',label:'Passwort wiederholen',type:'password'}
      ],vals=>{
        if(vals.pass.length<10) return 'Mindestens zehn Zeichen, und bitte kein Name mit angehängten Ziffern.';
        if(vals.pass!==vals.pass2) return 'Die beiden Eingaben sind nicht gleich.';
        lockConfigure(vals.user||'sebas',vals.pass).then(()=>{
          lockState.className='status good'; lockState.textContent='Die Sperre ist eingerichtet.';
          setLock.textContent='Passwort ändern';
          toast('Sperre eingerichtet');
        });
        return null;
      },'Einrichten');
    };
    const offLock=button('pill quiet','Sperre aufheben');
    offLock.onclick=()=>{
      if(!confirm('Die Sperre für diesen Browser aufheben?')) return;
      lockConfigure('', '');
      lockState.className='status'; lockState.textContent='Keine Sperre eingerichtet.';
      setLock.textContent='Sperre einrichten';
    };
    rl.append(setLock,offLock);
    gLock.append(rl,lockState);
    body.append(gLock);

    const rLock=el('div','row'); rLock.style.marginBottom='.8rem';
    const lockBtn=button('pill quiet','Jetzt sperren');
    if(typeof lockHash==='function' && !lockHash()) lockBtn.disabled=true;
    lockBtn.onclick=()=>{ if(confirm('App sperren? Beim nächsten Öffnen brauchst du Benutzername und Passwort.')) lockClose(); };
    rLock.append(lockBtn);
    g5.append(rLock);
    const r5=el('div','row');
    const dl=button('pill solid','Save app file'); dl.onclick=()=>saveAppFile(dl);
    r5.append(dl); g5.append(r5); body.append(g5);

    const g6=el('div','setgroup');
    g6.append(el('h3','','About the texts'));
    for(const id of ORDER){ const p=el('p','',SOURCES[id].name+' — '+SOURCES[id].note); p.style.marginBottom='.35rem'; g6.append(p); }
    g6.append(el('p','','Books by Dag Heward-Mills and the music you link to stay with their owners; this app only keeps your links to them.'));
    body.append(g6);
  });
}
const BACKUP_KEYS=['sfj.settings','sfj.pos','sfj.marks','sfj.vnotes','sfj.preach','sfj.music','sfj.books',
  'sfj.j.notes','sfj.j.questions','sfj.j.people','sfj.j.quiet','sfj.j.blessings',
  'sfj.sched','sfj.food','sfj.days','sfj.cardio','sfj.gym','sfj.trades','sfj.spend','sfj.lang',
  'sfj.fashion','sfj.piano','sfj.goals','sfj.fav','sfj.sidenotes','sfj.remind'];
async function backup(){
  const out={app:'sebas-all-in-one',at:new Date().toISOString(),data:{}};
  for(const k of BACKUP_KEYS){ try{ const v=localStorage.getItem(k); if(v!==null) out.data[k]=v; }catch(e){} }
  const text=JSON.stringify(out,null,1);
  const name='sebas-all-in-one-backup-'+new Date().toISOString().slice(0,10)+'.json';
  try{
    const d=window.claude&&window.claude.use?await window.claude.use('downloads'):null;
    if(d){ await d.save({filename:name,data:text}); toast('Backup saved'); return; }
  }catch(e){ toast('The save was declined'); return; }
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const a=document.createElement('a'); a.href=url; a.download=name; document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000); toast('Backup saved');
}
function restore(){
  const inp=document.createElement('input'); inp.type='file'; inp.accept='application/json,.json';
  inp.onchange=()=>{
    const file=inp.files&&inp.files[0]; if(!file) return;
    const fr=new FileReader();
    fr.onload=()=>{
      try{
        const j=JSON.parse(String(fr.result));
        if(!j||!j.data) throw new Error('shape');
        let n=0;
        for(const k of BACKUP_KEYS){ if(typeof j.data[k]==='string'){ localStorage.setItem(k,j.data[k]); n++; } }
        toast(n+' parts restored');
        setTimeout(()=>location.reload(),700);
      }catch(e){ toast('That file is not a backup from this app'); }
    };
    fr.readAsText(file);
  };
  inp.click();
}
async function saveAppFile(btn){
  if(document.querySelector('script[src]')){
    toast('This is the source version — run build.py to make the single file');
    return;
  }
  const label=btn.textContent; btn.textContent='Saving…';
  try{
    const html='<!DOCTYPE html>\n'+document.documentElement.outerHTML
      .replace(/<main id="page">[\s\S]*?<\/main>/,'<main id="page"></main>')
      .replace(/<div id="overlays">[\s\S]*?<div id="actionbar">/,'<div id="overlays"></div>\n<div id="actionbar">');
    const dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null;
    if(dl){ await dl.save({filename:'sebas-all-in-one.html',data:html}); toast('Saved'); }
    else{
      const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));
      const a=document.createElement('a'); a.href=url; a.download='sebas-all-in-one.html';
      document.body.append(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),4000); toast('Saved');
    }
  }catch(err){ toast('The save was declined'); }
  btn.textContent=label;
}
