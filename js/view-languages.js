"use strict";
/* Spanisch, Französisch, Japanisch.
   Übungszeiten je Sprache mit Tagesziel, Serie und Wochenbalken, dazu zehn
   Sätze für den Anfang und Platz für eigene Kurse und Kanäle. */
const LANGS=[
  {id:'es',name:'Spanish',hello:'¿Qué tal?',
   starter:[['Good morning','Buenos días'],['How are you?','¿Cómo estás?'],['My name is…','Me llamo…'],
     ['I am learning Spanish','Estoy aprendiendo español'],['I do not understand','No entiendo'],
     ['Could you repeat that?','¿Puedes repetirlo?'],['Thank you very much','Muchas gracias'],
     ['See you tomorrow','Hasta mañana'],['Where is…?','¿Dónde está…?'],['I would like…','Quisiera…']]},
  {id:'fr',name:'French',hello:'Ça va ?',
   starter:[['Good morning','Bonjour'],['How are you?','Comment ça va ?'],['My name is…','Je m’appelle…'],
     ['I am learning French','J’apprends le français'],['I do not understand','Je ne comprends pas'],
     ['Could you repeat that?','Pouvez-vous répéter ?'],['Thank you very much','Merci beaucoup'],
     ['See you tomorrow','À demain'],['Where is…?','Où est…?'],['I would like…','Je voudrais…']]},
  {id:'ja',name:'Japanese',hello:'こんにちは',
   starter:[['Good morning','おはようございます (ohayō gozaimasu)'],['How are you?','お元気ですか (ogenki desu ka)'],
     ['My name is…','わたしは…です (watashi wa … desu)'],['I am learning Japanese','日本語を勉強しています (nihongo o benkyō shite imasu)'],
     ['I do not understand','わかりません (wakarimasen)'],['Once more, please','もう一度おねがいします (mō ichido onegaishimasu)'],
     ['Thank you','ありがとうございます (arigatō gozaimasu)'],['See you tomorrow','また明日 (mata ashita)'],
     ['Where is…?','…はどこですか (… wa doko desu ka)'],['Please','おねがいします (onegaishimasu)']]}
];
let langTab='es';
function langData(){ const d=load('sfj.lang',{target:15,log:[],links:[]}); d.log=d.log||[]; d.links=d.links||[]; d.target=d.target||15; return d; }
function streakFor(id,log){
  let n=0;
  for(let i=0;i<400;i++){
    const k=dayKey(addDays(new Date(),-i));
    const has=log.some(x=>x.day===k&&(!id||x.lang===id));
    if(has) n++;
    else if(i>0) break;
    else continue;
  }
  return n;
}
function renderLang(){
  page.textContent=''; page.className='narrow';
  const d=langData();
  const w=el('div','viewbody');
  w.append(pagehead('Languages','Spanish, French and Japanese. '+d.target+' minutes a day is the deal — the streak only survives if you actually log it.'));

  const today=dayKey();
  const st=el('div','stats'); st.style.marginTop='1.3rem';
  for(const L of LANGS){
    const mins=d.log.filter(x=>x.lang===L.id&&x.day===today).reduce((a,b)=>a+num(b.minutes),0);
    const streak=streakFor(L.id,d.log);
    st.append(stat(L.name,mins+' min today',streak?streak+' day streak':'not started today',mins>=d.target?'good':''));
  }
  w.append(st);

  const tabs=el('div','tabs');
  for(const L of LANGS){
    const b=button('pill'+(langTab===L.id?' on':''),L.name);
    b.onclick=()=>{ langTab=L.id; renderLang(); };
    tabs.append(b);
  }
  w.append(tabs);
  const L=LANGS.find(x=>x.id===langTab);

  const row=el('div','row'); row.style.marginTop='.9rem';
  const lg=button('pill solid','Log '+L.name+' practice');
  lg.onclick=()=>{
    formSheet('Log '+L.name,[
      {k:'minutes',label:'Minutes',type:'number',value:String(d.target)},
      {k:'what',label:'What you did',ph:'Vocabulary, a podcast, a chapter…'},
      {k:'day',label:'Date',type:'date',value:dayKey()}
    ],vals=>{
      if(!num(vals.minutes)) return 'How many minutes?';
      d.log.push({id:uid(),lang:L.id,minutes:num(vals.minutes),what:vals.what,day:vals.day||dayKey()});
      save('sfj.lang',d); renderLang(); toast('Logged'); return null;
    },'Log it');
  };
  const tgt=button('pill quiet','Change the daily target');
  tgt.onclick=()=>{
    formSheet('Daily target',[{k:'target',label:'Minutes a day, per language',type:'number',value:d.target}],vals=>{
      d.target=num(vals.target)||15; save('sfj.lang',d); renderLang(); return null;
    },'Save');
  };
  row.append(lg,tgt); w.append(row);

  const wk=weekStart(new Date());
  const bars=[];
  for(let i=0;i<7;i++){
    const day=addDays(wk,i), key=dayKey(day);
    bars.push({label:dayShort(day),value:d.log.filter(x=>x.lang===L.id&&x.day===key).reduce((a,b)=>a+num(b.minutes),0)});
  }
  w.append(svgBars(bars,{label:L.name+' minutes this week',height:150,lines:[{at:d.target,label:String(d.target),color:'var(--accent)'}]}));

  w.append(el('div','ntsection','Ten things worth saying on day one'));
  const tbl=el('div','phrases');
  for(const [en,tr] of L.starter){
    const r=el('div','phrase');
    r.append(el('span','en',en),el('span','tr',tr));
    tbl.append(r);
  }
  w.append(tbl);

  w.append(el('div','ntsection','Your courses and channels'));
  const addL=button('pill','Add a course or channel');
  addL.onclick=()=>{
    formSheet('Add a resource',[{k:'name',label:'Name',ph:'App, channel, podcast'},{k:'url',label:'Link',ph:'https://…'}],vals=>{
      const u=safeURL(vals.url); if(!u) return 'That link needs to start with https://';
      d.links.push({id:uid(),lang:L.id,name:vals.name||u,url:u}); save('sfj.lang',d); renderLang(); return null;
    },'Add');
  };
  w.append(addL);
  const mine=d.links.filter(x=>x.lang===L.id);
  if(mine.length){
    const grid=el('div','mediagrid');
    for(const l of mine){
      const card=el('div','media');
      card.append(el('span','kind',L.name));
      const a=document.createElement('a'); a.href=l.url; a.target='_blank'; a.rel='noopener noreferrer';
      a.textContent=l.name; a.style.cssText='color:inherit;text-decoration:none;font-size:1.02rem';
      const h=el('h3'); h.append(a); card.append(h);
      const rm=button('pill quiet','Remove'); rm.style.marginTop='.5rem';
      rm.onclick=()=>{ d.links=d.links.filter(x=>x.id!==l.id); save('sfj.lang',d); renderLang(); };
      card.append(rm); grid.append(card);
    }
    w.append(grid);
  }
  if(d.log.length){
    w.append(el('div','ntsection','Recent sessions'));
    const list=el('div','loglist');
    for(const s of d.log.slice().sort((a,b)=>String(b.day).localeCompare(String(a.day))).slice(0,12)){
      const nm=(LANGS.find(x=>x.id===s.lang)||{}).name||'';
      const r=el('div','logrow');
      r.append(el('span','n',nm+(s.what?' — '+s.what:'')),el('span','v',s.minutes+' min, '+fmtDate(fromKey(s.day).getTime())));
      const x=button('x','Remove');
      x.onclick=()=>{ d.log=d.log.filter(i=>i.id!==s.id); save('sfj.lang',d); renderLang(); };
      r.append(x); list.append(r);
    }
    w.append(list);
  }
  page.append(w);
}
VIEWS.lang=renderLang;
