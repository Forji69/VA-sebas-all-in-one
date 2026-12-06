"use strict";
/* Laufen und Ausdauer.
   Art, Dauer, Strecke und Notiz je Einheit; daraus Wochensumme, Pace und ein
   Balken je Tag. Die Arten tippst du selbst, es gibt keine feste Liste. */
function renderMove(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  w.append(pagehead('Running and cardio','Jogging, cycling, football, swimming — whatever you did, how long, how far.'));
  const all=load('sfj.cardio',[]);
  const types=Array.from(new Set(all.map(x=>x.type))).filter(Boolean);

  const add=button('pill solid','Log a session'); add.style.margin='1.3rem 0 .4rem';
  add.onclick=()=>{
    formSheet('Log a session',[
      {k:'type',label:'What',ph:'Jogging, cycling, football…',list:types.length?types:['Jogging','Cycling','Football','Swimming','Walk']},
      {k:'minutes',label:'Minutes',type:'number',ph:'40'},
      {k:'km',label:'Distance in km (leave empty if it makes no sense)',type:'number',ph:'6.5'},
      {k:'day',label:'Date',type:'date',value:dayKey()},
      {k:'note',label:'How it went',area:true}
    ],vals=>{
      if(!vals.type) return 'Say what you did.';
      all.push({id:uid(),type:vals.type,minutes:num(vals.minutes),km:num(vals.km),day:vals.day||dayKey(),note:vals.note});
      save('sfj.cardio',all); renderMove(); toast('Logged'); return null;
    },'Log it');
  };
  w.append(add);

  const start=weekStart(new Date());
  const thisWeek=all.filter(x=>fromKey(x.day)>=start);
  const mins=thisWeek.reduce((a,b)=>a+num(b.minutes),0);
  const km=thisWeek.reduce((a,b)=>a+num(b.km),0);
  const st=el('div','stats');
  st.append(stat('This week',mins+' min',thisWeek.length+' session'+(thisWeek.length===1?'':'s')));
  st.append(stat('Distance',km?km.toFixed(1)+' km':'—','this week'));
  const allMins=all.reduce((a,b)=>a+num(b.minutes),0);
  st.append(stat('All time',Math.round(allMins/60)+' h',all.length+' sessions'));
  w.append(st);

  const bars=[];
  for(let i=0;i<7;i++){
    const d=addDays(start,i), key=dayKey(d);
    bars.push({label:dayShort(d),value:all.filter(x=>x.day===key).reduce((a,b)=>a+num(b.minutes),0)});
  }
  w.append(svgBars(bars,{label:'Minutes of cardio this week',height:150}));

  if(!all.length){
    const e=el('div','empty');
    e.append(el('h3','','Nothing logged yet'),el('p','','Log the first run and the week starts counting itself.'));
    w.append(e);
  }else{
    const list=el('div','entries');
    for(const s of all.slice().sort((a,b)=>String(b.day).localeCompare(String(a.day))).slice(0,40)){
      const c=el('div','card');
      c.append(el('h3','',s.type));
      const m=el('div','meta');
      m.append(el('span','',fmtDate(fromKey(s.day).getTime())));
      if(s.minutes) m.append(el('span','',s.minutes+' min'));
      if(s.km) m.append(el('span','',s.km+' km'));
      if(s.minutes&&s.km) m.append(el('span','',(s.minutes/s.km).toFixed(1)+' min/km'));
      c.append(m);
      if(s.note) c.append(el('p','text',s.note));
      const t=toolRow();
      const rm=button('del','Delete');
      rm.onclick=()=>{ if(confirm('Delete this session?')){ save('sfj.cardio',all.filter(x=>x.id!==s.id)); renderMove(); } };
      t.append(rm); c.append(t);
      list.append(c);
    }
    w.append(list);
  }
  page.append(w);
}
VIEWS.move=renderMove;
