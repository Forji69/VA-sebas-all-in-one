"use strict";
/* Krafttraining und Fortschritt.
   Vier Tage mit eigener Übungsliste. Je Sitzung werden die Sätze mit Gewicht
   und Wiederholungen erfasst; daraus zeigt die Ansicht den besten Satz, das
   bewegte Gesamtgewicht und die Entwicklung gegenüber dem letzten Mal.
   Gelöschte Übungen werden nur als zurückgezogen markiert, damit alte Sätze
   ihren Namen behalten. */
const GYMDAYS=[['push','Push day'],['pull','Pull day'],['legs','Leg day'],['arms','Arm day']];
function gymData(){
  const d=load('sfj.gym',{plan:{},sessions:[]});
  d.plan=d.plan||{}; d.sessions=d.sessions||[];
  for(const [k] of GYMDAYS) d.plan[k]=d.plan[k]||[];
  return d;
}
let gymTab='push';
function renderGym(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  w.append(pagehead('Gym progress','Your own exercises for each day. Log the sets you actually did, and the numbers show whether the weight is moving week by week.'));
  const d=gymData();

  const tabs=el('div','tabs'); tabs.style.marginTop='1.3rem';
  for(const [k,label] of GYMDAYS){
    const b=button('pill'+(gymTab===k?' on':''),label);
    b.onclick=()=>{ gymTab=k; renderGym(); };
    tabs.append(b);
  }
  w.append(tabs);

  const row=el('div','row'); row.style.marginTop='.9rem';
  const startB=button('pill solid','Log a '+gymTab+' session');
  startB.onclick=()=>logSession(gymTab);
  const addEx=button('pill','Add an exercise');
  addEx.onclick=()=>{
    formSheet('Add to '+gymTab,[{k:'name',label:'Exercise',ph:'Bench press, incline dumbbell…'}],vals=>{
      if(!vals.name) return 'Name it first.';
      d.plan[gymTab].push({id:uid(),name:vals.name});
      save('sfj.gym',d); renderGym(); return null;
    },'Add');
  };
  row.append(startB,addEx);
  w.append(row);

  const plan=d.plan[gymTab];
  if(!plan.length){
    const e=el('div','empty');
    e.append(el('h3','','No exercises for this day yet'),
      el('p','','Add the movements you actually do on '+gymTab+' day. Everything else here follows from that list.'));
    w.append(e);
  }else{
    const sessions=d.sessions.filter(s=>s.kind===gymTab).sort((a,b)=>String(a.day).localeCompare(String(b.day)));
    const list=el('div','entries');
    for(const ex of plan){
      const c=el('div','card');
      const tops=[];
      for(const s of sessions){
        const mine=(s.sets||[]).filter(x=>x.ex===ex.id);
        if(mine.length) tops.push({day:s.day,top:Math.max(...mine.map(x=>num(x.w))),vol:mine.reduce((a,b)=>a+num(b.w)*num(b.r),0),sets:mine.length});
      }
      c.append(el('h3','',ex.name));
      if(tops.length){
        const last=tops[tops.length-1];
        const prev=tops.length>1?tops[tops.length-2]:null;
        const m=el('div','meta');
        m.append(el('span','','best set '+last.top+' kg'));
        m.append(el('span','','volume '+Math.round(last.vol)+' kg'));
        m.append(el('span','',fmtDate(fromKey(last.day).getTime())));
        c.append(m);
        if(prev){
          const diff=last.top-prev.top;
          const p=el('p','text',diff>0?('Up '+diff.toFixed(1)+' kg on the session before.'):(diff<0?('Down '+Math.abs(diff).toFixed(1)+' kg on the session before.'):'Same weight as last time — add a rep or a plate.'));
          p.style.color=diff>0?'var(--accent)':'var(--ink-soft)';
          c.append(p);
        }
        c.append(svgSpark(tops.slice(-12).map(t=>t.top)));
      }else c.append(el('p','text','No sets logged yet.'));
      const t=toolRow();
      const rm=button('del','Remove exercise');
      rm.onclick=()=>{ if(confirm('Remove '+ex.name+'?')){ d.plan[gymTab]=plan.filter(x=>x.id!==ex.id); save('sfj.gym',d); renderGym(); } };
      t.append(rm); c.append(t);
      list.append(c);
    }
    w.append(list);

    const recent=d.sessions.filter(s=>s.kind===gymTab).sort((a,b)=>String(b.day).localeCompare(String(a.day))).slice(0,6);
    if(recent.length){
      w.append(el('div','ntsection','Recent sessions'));
      const rl=el('div','entries');
      for(const s of recent){
        const c=el('div','card');
        c.append(el('h3','',fmtDate(fromKey(s.day).getTime())));
        const lines=[];
        for(const ex of plan){
          const mine=(s.sets||[]).filter(x=>x.ex===ex.id);
          if(mine.length) lines.push(ex.name+': '+mine.map(x=>x.w+'×'+x.r).join(', '));
        }
        c.append(el('p','text',lines.join('\n')||'No sets recorded.'));
        const t=toolRow();
        const rm=button('del','Delete session');
        rm.onclick=()=>{ if(confirm('Delete this session?')){ d.sessions=d.sessions.filter(x=>x.id!==s.id); save('sfj.gym',d); renderGym(); } };
        t.append(rm); c.append(t);
        rl.append(c);
      }
      w.append(rl);
    }
  }
  page.append(w);
}
function logSession(kind){
  const d=gymData();
  const plan=d.plan[kind];
  if(!plan.length){ toast('Add an exercise first'); return; }
  sheet('Log a '+kind+' session',(body,close)=>{
    const dateR=el('div','formrow');
    dateR.append(el('label','','Date'));
    const dI=document.createElement('input'); dI.className='field'; dI.type='date'; dI.value=dayKey();
    dateR.append(dI); body.append(dateR);
    const rows=[];
    for(const ex of plan){
      const wrap=el('div','exblock');
      wrap.append(el('div','exname',ex.name));
      const grid=el('div','setgrid');
      for(let i=0;i<4;i++){
        const wI=document.createElement('input'); wI.className='field'; wI.type='number'; wI.inputMode='decimal'; wI.placeholder='kg';
        const rI=document.createElement('input'); rI.className='field'; rI.type='number'; rI.inputMode='numeric'; rI.placeholder='reps';
        grid.append(wI,rI); rows.push({ex:ex.id,w:wI,r:rI});
      }
      wrap.append(grid); body.append(wrap);
    }
    const ok=button('pill solid','Save session');
    ok.onclick=()=>{
      const sets=rows.filter(r=>r.w.value&&r.r.value).map(r=>({ex:r.ex,w:num(r.w.value),r:num(r.r.value)}));
      if(!sets.length){ toast('Fill in at least one set'); return; }
      d.sessions.push({id:uid(),kind:kind,day:dI.value||dayKey(),sets:sets});
      save('sfj.gym',d); close(); renderGym(); toast('Session saved');
    };
    const c=button('pill','Cancel'); c.onclick=close;
    const r=el('div','row'); r.append(ok,c); body.append(r);
  });
}
VIEWS.gym=renderGym;
