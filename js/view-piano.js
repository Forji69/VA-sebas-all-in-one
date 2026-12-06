"use strict";
/* Lobpreis am Klavier.
   Ein Weg in elf Schritten vom Finden der Tasten bis zum Anleiten eines
   Liedes, dazu eine Akkordhilfe: chordsInKey() rechnet zu einer Tonart die
   sieben Stufenakkorde samt Tönen aus, nach der Tonleiterformel und nicht aus
   einer Tabelle. */
const PIANO_STEPS=[
  {id:'p1',t:'Sit down and find the shape of the keyboard',
   d:'Two black keys, then three black keys, over and over. C is the white key just left of every pair of two. Say the names out loud as you play them until you stop counting.'},
  {id:'p2',t:'Major chords from one rule',
   d:'Root, then four half steps up, then three more. C gives C-E-G. G gives G-B-D. F gives F-A-C. Play each one with thumb, middle finger, little finger until your hand takes the shape without looking.'},
  {id:'p3',t:'Minor chords are one finger different',
   d:'Take a major chord and move the middle note down one half step. C becomes C-E♭-G. That single semitone is the whole difference between bright and aching, which is most of what worship music runs on.'},
  {id:'p4',t:'The number system',
   d:'Musicians on a worship team call chords by number, not letter, so the same chart works in any key. In C: 1 is C, 2m is Dm, 3m is Em, 4 is F, 5 is G, 6m is Am. Learn the six numbers in C, G and D first — most modern worship sits there.'},
  {id:'p5',t:'The progressions you will meet everywhere',
   d:'Play 1–5–6m–4 around and around until it is boring. Then 6m–4–1–5. Then 1–4–6m–5. Nearly every congregational song you know moves through one of these.'},
  {id:'p6',t:'Inversions, so your hand stops jumping',
   d:'Play the same chord with the notes reordered: C-E-G, then E-G-C, then G-C-E. Move between chords by choosing the inversion closest to where your hand already is. This is the single biggest jump from beginner to sounding like a church pianist.'},
  {id:'p7',t:'Left hand: hold, do not hammer',
   d:'Root note in the left hand, held, with the sustain pedal changing on every chord. Lift the pedal exactly as the new chord lands. Muddy pedalling is the most common problem in worship piano.'},
  {id:'p8',t:'Playing in the background of a prayer',
   d:'One chord, held, with the 1 and the 5 in the right hand and the root in the left. Change chord slowly. Leave silence. You are underneath what is being said, not performing over it.'},
  {id:'p9',t:'Playing by ear',
   d:'Take a song you know. Find the key by humming the last note of the chorus. Try 1, then 4, then 5, then 6m, and let your ear tell you which one is right. Ten songs done this way teaches more than fifty tutorials.'},
  {id:'p10',t:'Transposing for the singer',
   d:'If a song sits too high, move everything by the same number of steps. Because you learned the numbers rather than the letters, 1–5–6m–4 in G becomes G–D–Em–C without relearning anything.'},
  {id:'p11',t:'Leading, not just playing',
   d:'Count the band in, land the first chord of every section clearly, and know where the song is going before the singers do. Practise starting a song cold, from silence, without a count-off from anyone else.'}
];
const KEYS=['C','G','D','A','E','F','B♭'];
const CHROMA=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const KEYROOT={'C':0,'G':7,'D':2,'A':9,'E':4,'F':5,'B♭':10};
function chordsInKey(key){
  const r=KEYROOT[key];
  const steps=[0,2,4,5,7,9,11];
  const quality=['','m','m','','','m','dim'];
  const numbers=['1','2m','3m','4','5','6m','7dim'];
  return steps.map((s,i)=>{
    const root=(r+s)%12;
    const third=(root+(quality[i]==='m'||quality[i]==='dim'?3:4))%12;
    const fifth=(root+(quality[i]==='dim'?6:7))%12;
    return {num:numbers[i],name:CHROMA[root]+(quality[i]==='m'?'m':(quality[i]==='dim'?'dim':'')),
      notes:[CHROMA[root],CHROMA[third],CHROMA[fifth]]};
  });
}
let pianoKey='C';
function renderPiano(){
  page.textContent=''; page.className='narrow';
  const st=load('sfj.piano',{done:{},log:[],links:[]});
  st.done=st.done||{}; st.log=st.log||[]; st.links=st.links||[];
  const w=el('div','viewbody');
  w.append(pagehead('Worship piano','A path from nothing to leading a song, written to be worked through in order. Tick a step when you can do it without thinking about it.'));

  /* chord finder */
  const box=el('div','card'); box.style.marginTop='1.3rem';
  box.append(el('h3','','The six chords of a key'));
  box.append(el('p','text','Pick a key and these are the chords worship songs in that key are built from. Learn them as numbers — then any chart works in any key.'));
  const kr=el('div','row'); kr.style.margin='.7rem 0';
  for(const k of KEYS){
    const b=button('pill'+(pianoKey===k?' on':''),k);
    b.onclick=()=>{ pianoKey=k; renderPiano(); };
    kr.append(b);
  }
  box.append(kr);
  const ch=el('div','chords');
  for(const c of chordsInKey(pianoKey)){
    const cc=el('div','chord'+(c.num==='7dim'?' faint':''));
    cc.append(el('span','num',c.num),el('span','nm',c.name),el('span','nt',c.notes.join(' · ')));
    ch.append(cc);
  }
  box.append(ch);
  box.append(el('p','text','Try these in '+pianoKey+': 1 → 5 → 6m → 4, then 6m → 4 → 1 → 5.'));
  w.append(box);

  /* course */
  w.append(el('div','ntsection','The path'));
  const steps=el('div','steps');
  PIANO_STEPS.forEach((s,i)=>{
    const item=el('div','stepli'+(st.done[s.id]?' done':''));
    const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=!!st.done[s.id];
    cb.onchange=()=>{ st.done[s.id]=cb.checked; if(!cb.checked) delete st.done[s.id]; save('sfj.piano',st); renderPiano(); };
    const body=el('div');
    body.append(el('div','t',(i+1)+'. '+s.t),el('div','d',s.d));
    item.append(cb,body);
    steps.append(item);
  });
  w.append(steps);

  /* practice log */
  w.append(el('div','ntsection','Practice'));
  const wk=weekStart(new Date());
  const thisWeek=st.log.filter(x=>fromKey(x.day)>=wk);
  const stt=el('div','stats');
  stt.append(stat('This week',thisWeek.reduce((a,b)=>a+num(b.minutes),0)+' min',thisWeek.length+' session'+(thisWeek.length===1?'':'s')));
  stt.append(stat('All time',Math.round(st.log.reduce((a,b)=>a+num(b.minutes),0)/60)+' h',st.log.length+' sessions'));
  stt.append(stat('Steps done',Object.keys(st.done).length+' of '+PIANO_STEPS.length,'on the path'));
  w.append(stt);
  const lg=button('pill solid','Log practice'); lg.style.marginTop='.8rem';
  lg.onclick=()=>{
    formSheet('Log practice',[
      {k:'minutes',label:'Minutes',type:'number',ph:'30'},
      {k:'what',label:'What you worked on',ph:'1-5-6m-4 in G, inversions…'},
      {k:'day',label:'Date',type:'date',value:dayKey()}
    ],vals=>{
      if(!num(vals.minutes)) return 'How many minutes?';
      st.log.push({id:uid(),minutes:num(vals.minutes),what:vals.what,day:vals.day||dayKey()});
      save('sfj.piano',st); renderPiano(); return null;
    },'Log it');
  };
  w.append(lg);
  if(st.log.length){
    const list=el('div','loglist');
    for(const s of st.log.slice().sort((a,b)=>String(b.day).localeCompare(String(a.day))).slice(0,10)){
      const r=el('div','logrow');
      r.append(el('span','n',s.what||'Practice'),el('span','v',s.minutes+' min, '+fmtDate(fromKey(s.day).getTime())));
      const x=button('x','Remove');
      x.onclick=()=>{ st.log=st.log.filter(i=>i.id!==s.id); save('sfj.piano',st); renderPiano(); };
      r.append(x); list.append(r);
    }
    w.append(list);
  }

  /* video shelf */
  w.append(el('div','ntsection','Videos and lessons'));
  w.append(el('p','textmuted','Paste the tutorials you want to work through. I have not filled this in with links because I cannot check that a link is still alive or that it teaches what it claims — search for worship piano tutorials in the key you are learning, and keep the good ones here.'));
  const addL=button('pill','Add a video or lesson');
  addL.onclick=()=>{
    formSheet('Add a lesson',[
      {k:'name',label:'What it teaches',ph:'Inversions for worship'},
      {k:'url',label:'Link',ph:'https://…'}
    ],vals=>{
      const u=safeURL(vals.url); if(!u) return 'That link needs to start with https://';
      st.links.push({id:uid(),name:vals.name||u,url:u});
      save('sfj.piano',st); renderPiano(); return null;
    },'Add');
  };
  w.append(addL);
  if(st.links.length){
    const grid=el('div','mediagrid');
    for(const l of st.links){
      const card=el('div','media');
      card.append(el('span','kind',ytId(l.url)?'YouTube':'Link'));
      const a=document.createElement('a'); a.href=l.url; a.target='_blank'; a.rel='noopener noreferrer';
      a.textContent=l.name; a.style.cssText='color:inherit;text-decoration:none;font-size:1.02rem';
      const h=el('h3'); h.append(a); card.append(h);
      const rm=button('pill quiet','Remove'); rm.style.marginTop='.5rem';
      rm.onclick=()=>{ st.links=st.links.filter(x=>x.id!==l.id); save('sfj.piano',st); renderPiano(); };
      card.append(rm); grid.append(card);
    }
    w.append(grid);
  }
  page.append(w);
}
VIEWS.piano=renderPiano;
