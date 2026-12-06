"use strict";
/* Beschreibung der fünf Schreibrubriken.
   Predigtnotizen, Fragen, Personen, Stille Zeit und Segnungen haben dieselben
   Felder und teilen sich deshalb eine Ansicht. Diese Datei sagt nur, welche
   Felder eine Rubrik hat, wie ihre Überschrift lautet und ob sie einen
   Erledigt-Zustand kennt. Die Darstellung übernimmt view-journals.js. */
const JOURNALS={
  notes:{key:'sfj.j.notes',title:'Preaching notes',
    lead:'Write while it is being preached. Half a line now beats a perfect memory later.',
    quick:true,
    fields:[{k:'title',label:'Message'},{k:'who',label:'Preacher'},{k:'ref',label:'Scripture'},{k:'body',label:'Notes',area:true}],
    head:e=>e.title||'Untitled message', sub:e=>[e.who,e.ref].filter(Boolean)},
  questions:{key:'sfj.j.questions',title:'Questions',
    lead:'Everything you did not understand and do not want to lose. Mark one answered when you get the answer.',
    done:{on:'Answered',off:'Open'},
    fields:[{k:'title',label:'Question',area:true},{k:'body',label:'What you found out',area:true}],
    head:e=>e.title||'Question', sub:e=>[]},
  people:{key:'sfj.j.people',title:'People to pray for',
    lead:'Names, not categories. Tick one off when God answers, and keep the record.',
    done:{on:'Answered',off:'Praying'},
    fields:[{k:'title',label:'Name'},{k:'body',label:'What to pray',area:true}],
    head:e=>e.title||'Someone', sub:e=>[]},
  quiet:{key:'sfj.j.quiet',title:'Quiet time',
    lead:'What you read, what he said, what you are going to do about it.',
    fields:[{k:'ref',label:'Passage'},{k:'title',label:'What God said'},{k:'body',label:'What you did, prayed, decided',area:true}],
    head:e=>e.title||(e.ref||'Quiet time'), sub:e=>[e.title?e.ref:null].filter(Boolean)},
  blessings:{key:'sfj.j.blessings',title:'Blessings',
    lead:'The answered ones. Written down, because you will forget otherwise.',
    fields:[{k:'title',label:'What he did'},{k:'body',label:'The whole story',area:true}],
    head:e=>e.title||'A blessing', sub:e=>[]}
};
function jList(kind){ const a=load(JOURNALS[kind].key,[]); return Array.isArray(a)?a:[]; }
function jSave(kind,arr){ save(JOURNALS[kind].key,arr); }
