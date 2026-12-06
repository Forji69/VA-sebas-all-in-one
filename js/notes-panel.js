"use strict";
/* ============ side notes panel ============
   Docked right on every page. Its handle sits on its left edge so it is
   always reachable. The note you see depends on where you are: a chapter
   of the Bible keeps its own note, every other page keeps one, and the
   general notebook is always one tap away. */

let noteCtx = null;        // {key, title, sub}
let noteEls = null;        // {root, title, sub, area, saved, scope}
let noteSaveTimer = null;
let noteScope = 'here';    // 'here' | 'general'

function sideNotes(){ const n = load('sfj.sidenotes', {}); return n && typeof n === 'object' ? n : {}; }

function noteContextNow(){
  if(noteScope === 'general') return {key:'general', title:'Notebook', sub:'kept across every page'};
  if(view === 'read'){
    const b = BOOKS[pos.b];
    return {key:'bible:'+pos.b+'.'+pos.c, title:b.n+' '+pos.c, sub:b.de+', what you are reading now'};
  }
  return {key:'view:'+view, title:TITLES[view] || 'Notes', sub:'notes for this page'};
}

function buildNotesPanel(){
  const root = el('div','notes');
  root.setAttribute('aria-label','Notes');

  const handle = el('button','notes-handle');
  handle.type = 'button';
  handle.setAttribute('aria-label','Open or close notes');
  handle.append(el('span','','Notes'));
  handle.onclick = () => toggleNotes();
  root.append(handle);

  const head = el('div','notes-head');
  const ctx = el('div','ctx');
  const title = el('b','','Notes');
  const sub = el('em','','');
  ctx.append(title, sub);
  const pinBtn = button('icon notes-pin');
  pinBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 3.5l5 5M14 5l5 5-3.2 1.2-1.3 4.2-6.9-6.9 4.2-1.3zM8.6 15.4L3.5 20.5"/></svg>';
  pinBtn.title = 'Keep the panel open beside the text';
  pinBtn.setAttribute('aria-label','Pin the notes panel');
  pinBtn.onclick = () => setNotesPinned(!notesPinned());
  const listBtn = button('icon');
  listBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>';
  listBtn.title = 'All notes';
  listBtn.setAttribute('aria-label','All notes');
  listBtn.onclick = openAllNotes;
  const closeBtn = button('icon');
  /* closing by hand also unpins — otherwise it would come straight back */
  closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  closeBtn.title = 'Close';
  closeBtn.setAttribute('aria-label','Close notes');
  closeBtn.onclick = () => { if(notesPinned()) setNotesPinned(false); toggleNotes(false); };
  head.append(ctx, pinBtn, listBtn, closeBtn);

  const scope = el('div','notes-scope');
  const here = button('on','This page');
  const gen = button('','Notebook');
  here.onclick = () => { noteScope = 'here'; here.classList.add('on'); gen.classList.remove('on'); noteCtxChanged(); };
  gen.onclick = () => { noteScope = 'general'; gen.classList.add('on'); here.classList.remove('on'); noteCtxChanged(); };
  scope.append(here, gen);

  const body = el('div','notes-body');
  const area = document.createElement('textarea');
  area.placeholder = 'Write while you read.';
  area.setAttribute('aria-label','Note');
  area.addEventListener('input', () => {
    if(noteEls) noteEls.saved.textContent = 'Saving…';
    clearTimeout(noteSaveTimer);
    noteSaveTimer = setTimeout(commitNote, 600);
  });
  area.addEventListener('blur', commitNote);
  body.append(area);

  const foot = el('div','notes-foot');
  const saved = el('span','grow','');
  const clear = button('del','Delete this note');
  clear.onclick = () => {
    if(!area.value.trim()){ return; }
    if(!confirm('Delete the note for '+noteCtx.title+'?')) return;
    area.value = '';
    commitNote();
    toast('Note deleted');
  };
  foot.append(saved, clear);

  root.append(head, scope, body, foot);
  document.body.append(root);
  noteEls = {root:root, title:title, sub:sub, area:area, saved:saved, pin:pinBtn};

  applyNotesPin();
  if(notesPinned() || load('sfj.notesopen', false)) toggleNotes(true, true);
  noteCtxChanged();
}

/* Pinned means: opens with the app every time, and on a wide screen the page
   makes room for it instead of the panel lying over the text. */
function notesPinned(){ return !!load('sfj.notespin', false); }
function setNotesPinned(on){
  save('sfj.notespin', !!on);
  applyNotesPin();
  if(on){
    toggleNotes(true);
    toast(window.innerWidth >= 1000 ? 'Notes stay open beside the text' : 'Notes stay open');
  }
}
function applyNotesPin(){
  const on = notesPinned();
  document.body.classList.toggle('notes-pinned', on);
  if(noteEls){
    noteEls.root.classList.toggle('pinned', on);
    noteEls.pin.classList.toggle('on', on);
    noteEls.pin.title = on ? 'Unpin the panel' : 'Keep the panel open beside the text';
  }
}

function toggleNotes(force, silent){
  if(!noteEls) return;
  const open = (force === undefined) ? !noteEls.root.classList.contains('open') : !!force;
  noteEls.root.classList.toggle('open', open);
  document.body.classList.toggle('notes-open', open);
  if(!silent) save('sfj.notesopen', open);
  if(open) setTimeout(() => noteEls.area.focus(), 260);
}

function commitNote(){
  if(!noteEls || !noteCtx) return;
  clearTimeout(noteSaveTimer);
  const all = sideNotes();
  const text = noteEls.area.value;
  const had = all[noteCtx.key];
  if(text.trim()){
    if(had && had.text === text){ noteEls.saved.textContent = stampWords(had.at); return; }
    all[noteCtx.key] = {text:text, title:noteCtx.title, at:Date.now()};
  }else{
    if(!had){ noteEls.saved.textContent = ''; return; }
    delete all[noteCtx.key];
  }
  save('sfj.sidenotes', all);
  noteEls.saved.textContent = text.trim() ? stampWords(Date.now()) : '';
}

function stampWords(at){
  try{ return 'Saved ' + new Date(at).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}); }
  catch(e){ return 'Saved'; }
}

function noteCtxChanged(){
  if(!noteEls) return;
  commitNote();
  noteCtx = noteContextNow();
  const all = sideNotes();
  const rec = all[noteCtx.key];
  noteEls.title.textContent = noteCtx.title;
  noteEls.sub.textContent = noteCtx.sub;
  noteEls.area.value = rec ? rec.text : '';
  noteEls.saved.textContent = rec ? stampWords(rec.at) : '';
  noteEls.area.placeholder = view === 'read' && noteScope === 'here'
    ? 'What is this chapter saying to you?'
    : 'Write while you read.';
}

function openAllNotes(){
  const all = sideNotes();
  const keys = Object.keys(all).sort((a,b) => (all[b].at||0) - (all[a].at||0));
  sheet('All notes', (body, close) => {
    if(!keys.length){
      body.append(el('p','textmuted','Nothing written yet. Open the panel on any page and type — it saves itself.'));
      return;
    }
    const list = el('div','notelist');
    for(const k of keys){
      const rec = all[k];
      const item = button('noteitem');
      item.append(el('b','', rec.title || k));
      item.append(el('span','', rec.text.slice(0,180)));
      item.append(el('em','', fmtDate(rec.at)));
      item.onclick = () => {
        close();
        if(k.indexOf('bible:') === 0){
          const parts = k.slice(6).split('.');
          noteScope = 'here';
          go(+parts[0], +parts[1]);
        }else if(k === 'general'){
          noteScope = 'general';
          noteCtxChanged();
        }else if(k.indexOf('view:') === 0){
          noteScope = 'here';
          navigate(k.slice(5));
        }
        toggleNotes(true);
      };
      list.append(item);
    }
    body.append(list);
    const wipe = button('pill quiet','Delete every note');
    wipe.style.marginTop = '1rem';
    wipe.onclick = () => {
      if(!confirm('Delete all '+keys.length+' notes?')) return;
      save('sfj.sidenotes', {});
      close();
      noteCtxChanged();
      toast('All notes deleted');
    };
    body.append(wipe);
  });
}
