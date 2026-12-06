"use strict";
/* Kleine Helfer, die überall gebraucht werden.
   el() baut ein Element mit Klasse und Text, button() einen Knopf, uid() eine
   eindeutige Kennung für neue Einträge, fmtDate() ein lesbares Datum,
   safeURL() prüft eingegebene Links, und toast() zeigt kurz eine Meldung an.
   Diese Datei kennt die App nicht und hängt von nichts ab. */
function el(tag,cls,text){ const e=document.createElement(tag||'div'); if(cls)e.className=cls; if(text!==undefined)e.textContent=text; return e; }
function button(cls,text){ const b=document.createElement('button'); if(cls)b.className=cls; if(text)b.textContent=text; return b; }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function fmtDate(ts){ try{ return new Date(ts).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}); }catch(e){ return ''; } }
let toastTimer;
function toast(msg){
  clearTimeout(toastTimer);
  let t=document.querySelector('.toast');
  if(!t){ t=el('div','toast'); document.body.append(t); }
  t.textContent=msg; toastTimer=setTimeout(()=>t.remove(),1900);
}
function safeURL(u){
  try{ const x=new URL(u.trim()); return (x.protocol==='https:'||x.protocol==='http:')?x.href:null; }catch(e){ return null; }
}
