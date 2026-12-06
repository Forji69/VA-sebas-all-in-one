"use strict";
/* Erinnerungen.
   Text, Datum, Uhrzeit und Wiederholung. Wird eine wiederkehrende Erinnerung
   abgehakt, verschwindet sie nicht, sondern rückt auf den nächsten Termin.
   Gruppiert nach überfällig, heute, später und ohne Datum. */
let remTab = 'open';

function remList(){ const a = load('sfj.remind', []); return Array.isArray(a) ? a : []; }
function remDue(r){
  if(!r.day) return null;
  const d = fromKey(r.day);
  if(r.time){
    const p = String(r.time).split(':');
    d.setHours(parseInt(p[0],10)||0, parseInt(p[1],10)||0, 0, 0);
  }else d.setHours(23,59,0,0);
  return d;
}
function remWhen(r){
  const d = remDue(r);
  if(!d) return {text:'no date', late:false};
  const today = dayKey();
  const label = fmtDate(d.getTime()) + (r.time ? ', ' + r.time : '');
  if(r.day === today) return {text:'today' + (r.time ? ', ' + r.time : ''), late:d.getTime() < Date.now()};
  return {text:label, late:d.getTime() < Date.now()};
}
function remDueCount(){
  const now = Date.now();
  return remList().filter(r => !r.done && r.day && remDue(r).getTime() <= now + 60000).length;
}
function remAdvance(r){
  if(!r.repeat || r.repeat === 'none' || !r.day) return false;
  const step = r.repeat === 'daily' ? 1 : (r.repeat === 'weekly' ? 7 : (r.repeat === 'monthly' ? 0 : 0));
  const d = fromKey(r.day);
  if(r.repeat === 'monthly') d.setMonth(d.getMonth() + 1);
  else d.setDate(d.getDate() + step);
  r.day = dayKey(d);
  r.done = false;
  return true;
}

function renderReminders(){
  page.textContent = ''; page.className = 'narrow';
  const all = remList();
  const w = el('div','viewbody');
  w.append(pagehead('Reminders','Everything you would otherwise carry around in your head. Give it a date if it has one, and let it repeat if it comes back every week.'));

  const row = el('div','row'); row.style.marginTop = '1.3rem';
  const add = button('pill solid','New reminder');
  add.onclick = () => remForm(null);
  row.append(add);
  w.append(row);

  const tabs = el('div','tabs');
  for(const [id,label] of [['open','To do'],['done','Done'],['all','Everything']]){
    const b = button('pill' + (remTab === id ? ' on' : ''), label);
    b.onclick = () => { remTab = id; renderReminders(); };
    tabs.append(b);
  }
  w.append(tabs);

  let shown = all.filter(r => remTab === 'all' ? true : (remTab === 'done' ? r.done : !r.done));
  shown.sort((a,b) => {
    const da = remDue(a), db = remDue(b);
    if(da && db) return da - db;
    if(da) return -1;
    if(db) return 1;
    return (b.at||0) - (a.at||0);
  });

  if(!shown.length){
    const e = el('div','empty');
    e.append(el('h3','', remTab === 'done' ? 'Nothing ticked off yet' : 'Nothing to remember right now'));
    e.append(el('p','','Write down the thing you keep almost forgetting: the call, the form, the person you said you would visit.'));
    const b = button('pill','Add the first one'); b.onclick = () => remForm(null);
    e.append(b); w.append(e);
    page.append(w);
    return;
  }

  const now = Date.now();
  const buckets = [
    ['Late', r => !r.done && r.day && remDue(r).getTime() < now && r.day !== dayKey(), true],
    ['Today', r => !r.done && r.day === dayKey(), false],
    ['Coming up', r => !r.done && r.day && remDue(r).getTime() > now && r.day !== dayKey(), false],
    ['Whenever', r => !r.done && !r.day, false],
    ['Done', r => r.done, false]
  ];
  for(const [label, test, urgent] of buckets){
    const items = shown.filter(test);
    if(!items.length) continue;
    const h = el('div','remgroup' + (urgent ? ' due' : ''), label);
    w.append(h);
    for(const r of items) w.append(remCard(r, all));
  }
  page.append(w);
}

function remCard(r, all){
  const card = el('div','remcard' + (r.done ? ' done' : ''));
  const tick = button('tick');
  tick.setAttribute('aria-label', r.done ? 'Mark as not done' : 'Mark as done');
  tick.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  tick.onclick = () => {
    if(!r.done && remAdvance(r)){
      save('sfj.remind', all); renderReminders(); toast('Moved to the next one'); return;
    }
    r.done = !r.done;
    if(r.done) r.doneAt = Date.now();
    save('sfj.remind', all); renderReminders();
  };
  const mid = el('div');
  mid.append(el('div','what', r.what));
  const when = el('div','when');
  const w = remWhen(r);
  const t = el('span', w.late && !r.done ? 'late' : '', w.text);
  when.append(t);
  if(r.repeat && r.repeat !== 'none') when.append(el('span','rep','every ' + r.repeat.replace('ly','')));
  if(r.note) when.append(el('span','', r.note));
  mid.append(when);
  const tools = el('div','tools');
  const ed = button('','Edit'); ed.onclick = () => remForm(r.id);
  const rm = button('del','Delete');
  rm.onclick = () => {
    if(!confirm('Delete this reminder?')) return;
    save('sfj.remind', all.filter(x => x.id !== r.id));
    renderReminders();
  };
  tools.append(ed, rm);
  card.append(tick, mid, tools);
  return card;
}

function remForm(id){
  const all = remList();
  const r = id ? all.find(x => x.id === id) : null;
  formSheet(r ? 'Edit reminder' : 'New reminder', [
    {k:'what', label:'What to remember', ph:'Call the garage, renew the pass…', value:r ? r.what : ''},
    {k:'day', label:'On what day (leave empty if it has no date)', type:'date', value:r ? (r.day||'') : ''},
    {k:'time', label:'At what time', type:'time', value:r ? (r.time||'') : ''},
    {k:'repeat', label:'Does it come back?', select:[['none','Just once'],['daily','Every day'],['weekly','Every week'],['monthly','Every month']], value:r ? (r.repeat||'none') : 'none'},
    {k:'note', label:'Anything else', value:r ? (r.note||'') : ''}
  ], vals => {
    if(!vals.what) return 'Write what you need to remember.';
    const body = {what:vals.what, day:vals.day || '', time:vals.time || '', repeat:vals.repeat || 'none', note:vals.note || ''};
    if(r) Object.assign(r, body);
    else all.push(Object.assign({id:uid(), at:Date.now(), done:false}, body));
    save('sfj.remind', all);
    renderReminders();
    return null;
  }, r ? 'Save' : 'Remember it');
}
VIEWS.remind = renderReminders;
