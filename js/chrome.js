"use strict";
/* Rahmen und Start.
   Verbindet die Knöpfe der oberen Leiste, hält die Tastaturbefehle (Pfeile für
   Kapitel, Schrägstrich für die Suche, n für das Notizfeld) und setzt das
   Farbschema. boot() ist der Startpunkt: Schema anwenden, Serververbindung
   aufnehmen, Notizfeld bauen, Startseite zeigen und die Daten vom Konto
   nachladen. */
function applyTheme(){
  const r=document.documentElement;
  if(S.theme==='light') r.setAttribute('data-theme','light'); else r.removeAttribute('data-theme');
  document.getElementById('themeBtn').classList.toggle('on',S.theme==='light');
}
document.getElementById('menuBtn').onclick=openMenu;
document.getElementById('refBtn').onclick=openPicker;
document.getElementById('searchBtn').onclick=openSearch;
document.getElementById('setBtn').onclick=openSettings;
document.getElementById('prevTop').onclick=()=>step(-1);
document.getElementById('nextTop').onclick=()=>step(1);
document.getElementById('themeBtn').onclick=()=>{
  S.theme=S.theme==='light'?'dark':'light';
  saveS(); applyTheme(); toast(S.theme==='light'?'Light':'Black');
};
document.getElementById('sizeBtn').onclick=()=>{
  const steps=[0.92,1,1.12,1.28];
  const i=steps.indexOf(S.size);
  S.size=steps[(i+1)%steps.length]||1;
  saveS(); if(view==='read') render();
};
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,select,textarea')){ if(e.key==='Escape') closeOverlays(); return; }
  if(e.key==='Escape'){ closeOverlays(); clearSel(); }
  if(e.key==='n'&&typeof toggleNotes==='function'){ e.preventDefault(); toggleNotes(); return; }
  if(view!=='read') return;
  if(e.key==='ArrowRight') step(1);
  if(e.key==='ArrowLeft') step(-1);
  if(e.key==='/'){ e.preventDefault(); openSearch(); }
  if(e.key==='b') openPicker();
});
function boot(){ applyTheme(); if(typeof apiLoadConfig==='function'){ apiLoadConfig(); apiConnect(); } buildNotesPanel(); navigate('home'); if(typeof watchScroll==='function') watchScroll(); initDB(); }
