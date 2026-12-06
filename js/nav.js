"use strict";
/* Navigation und Zeichnen der Seiten.
   NAV beschreibt das Menü in Gruppen, TITLES die Seitentitel. VIEWS ist das
   Verzeichnis aller Ansichten: Jede Ansichtsdatei trägt sich am Ende selbst
   dort ein. navigate() wechselt die Seite, render() leert den Inhalt und ruft
   die passende Ansicht auf; danach werden das Notizfeld und die Animationen
   benachrichtigt. Diese Datei muss vor allen Ansichten geladen werden. */
const NAV=[
  {g:'Start',items:[['home','Home']]},
  {g:'The word',items:[['read','Read the Bible'],['nt','The New Testament'],['quiet','Quiet time']]},
  {g:'Prayer',items:[['prayer','Prayer hour'],['people','People to pray for'],['blessings','Blessings']]},
  {g:'Learning',items:[['preach','Preachings'],['notes','Preaching notes'],['questions','Questions']]},
  {g:'Every day',items:[['sched','Day plan'],['route','Tagesroute'],['remind','Reminders'],['food','Food and water'],['move','Running and cardio'],['gym','Gym progress']]},
  {g:'Skills',items:[['calc','Rechner'],['map','Karte'],['files','Dateien'],['piano','Worship piano'],['lang','Languages'],['money','Money and trading']]},
  {g:'Library',items:[['books','Books'],['worship','Worship and music'],['fashion','Wishlist']]}
];
const TITLES={home:'Home',calc:'Rechner',map:'Karte',route:'Tagesroute',files:'Dateien',remind:'Reminders',read:'Read the Bible',nt:'The New Testament',prayer:'Prayer hour',people:'People to pray for',
  blessings:'Blessings',preach:'Preachings',notes:'Preaching notes',questions:'Questions',quiet:'Quiet time',
  books:'Books',worship:'Worship and music',sched:'Day plan',food:'Food and water',move:'Running and cardio',
  gym:'Gym progress',piano:'Worship piano',lang:'Languages',money:'Money and trading',fashion:'Wishlist'};
const page=document.getElementById('page');

function navigate(v){
  if(!TITLES[v]) v='read';
  view=v; clearSel(); stopGuide();
  document.getElementById('refBtn').hidden = v!=='read';
  document.getElementById('chapNav').hidden = v!=='read';
  document.getElementById('barSub').textContent = v==='read' ? 'alles an einem Ort' : TITLES[v].toLowerCase();
  document.title = (v==='read'?BOOKS[pos.b].n+' '+pos.c:TITLES[v])+' — Sebas All-in-One';
  window.scrollTo({top:0});
  if(typeof withTransition==='function') withTransition(render); else render();
}
const VIEWS={};
function render(){
  renderView();
  if(typeof noteCtxChanged==='function') noteCtxChanged();
  if(typeof afterRender==='function') afterRender();
}
function renderView(){
  page.textContent='';
  page.className = view==='read' ? '' : 'narrow';
  if(view==='read') return renderRead();
  if(view==='nt') return renderNT();
  if(view==='prayer') return renderPrayer();
  if(view==='preach') return renderPreach();
  if(view==='books') return renderBooks();
  if(view==='worship') return renderWorship();
  if(JOURNALS[view]) return renderJournal(view);
  if(VIEWS[view]) return VIEWS[view]();
  return VIEWS.home ? VIEWS.home() : renderRead();
}
function openMenu(){
  const d=el('div','drawer');
  const back=el('div','back'); back.onclick=()=>d.remove();
  const nav=el('nav');
  nav.append(el('h2','','Sebas All-in-One'));
  for(const grp of NAV){
    nav.append(el('div','group',grp.g));
    for(const [id,label] of grp.items){
      const a=el('a',id===view?'cur':''); a.tabIndex=0; a.setAttribute('role','link');
      a.append(el('b','',label));
      if(JOURNALS[id]){ const n=jList(id).length; if(n) a.append(el('em','',String(n))); }
      a.onclick=()=>{ d.remove(); navigate(id); };
      a.onkeydown=e=>{ if(e.key==='Enter'){ d.remove(); navigate(id); } };
      nav.append(a);
    }
  }
  nav.append(el('div','group','App'));
  const s=el('a'); s.tabIndex=0; s.append(el('b','','Settings and backup'));
  s.onclick=()=>{ d.remove(); openSettings(); };
  nav.append(s);
  d.append(back,nav); document.body.append(d);
  nav.querySelector('a').focus();
}
