"use strict";
/* Der Zustand der App an einem Ort.
   Hier liegen die Bibeldaten (DATA, BOOKS), die Beschreibung der vier
   Übersetzungen (SOURCES), die Standardeinstellungen (DEFAULTS) und die
   Werte, die zur Laufzeit gelten: S für die Einstellungen, pos für die
   aktuelle Bibelstelle, marks für Markierungen, vnotes für Versnotizen.
   Wird beim Laden aus dem Speicher gefüllt und braucht deshalb store.js
   vor sich. */
const DATA = window.BIBLE;
const BOOKS = DATA.books;/* ============ translations ============ */
const SOURCES = {
  sch:{id:'sch',name:'Schlachter 1951',short:'Schlachter',lang:'German',kind:'bundled',sep:',',
       note:'Public domain. Bundled with this app, works offline.'},
  kjv:{id:'kjv',name:'King James Version',short:'KJV',lang:'English',kind:'bundled',sep:':',
       note:'Public domain (1769 text). Bundled with this app, works offline.'},
  hfa:{id:'hfa',name:'Hoffnung für Alle',short:'HFA',lang:'German',kind:'apibible',sep:',',
       note:'© Fontis / Biblica. Licensed text — loaded live from API.Bible with your own key.'},
  nlt:{id:'nlt',name:'New Living Translation',short:'NLT',lang:'English',kind:'nlt',sep:':',
       note:'© Tyndale House Publishers. Licensed text — loaded live from the NLT API with your own key.'}
};
const ORDER = ['hfa','nlt','sch','kjv'];
const COLORS = ['yellow','green','blue','pink'];

/* ============ state ============ */
const DEFAULTS = {theme:'dark',size:1,notes:false,cols:['sch','kjv'],prayerText:'kjv',guide:true,mins:60,
  apibible:{key:'',bibleId:'',name:''},nltcfg:{key:''}};
let S = Object.assign({},DEFAULTS,load('sfj.settings',DEFAULTS));
S.apibible = Object.assign({},DEFAULTS.apibible,S.apibible||{});
S.nltcfg = Object.assign({},DEFAULTS.nltcfg,S.nltcfg||{});
if(!Array.isArray(S.cols)||!S.cols.length) S.cols=['sch','kjv'];
const saveS = ()=>save('sfj.settings',S);

let pos = load('sfj.pos',{b:42,c:1});
if(typeof pos.b!=='number'||!BOOKS[pos.b]) pos={b:42,c:1};
let marks = load('sfj.marks',{});
for(const k in marks){ if(marks[k]===1||marks[k]===true) marks[k]='yellow'; }
let vnotes = load('sfj.vnotes',{});
let view = 'read';
let sel = null;
const liveCache = new Map();
