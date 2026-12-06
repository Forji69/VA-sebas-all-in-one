"use strict";
/* Der Wochenplan.
   Unterscheidet zwischen Terminen, die jede Woche am selben Wochentag
   wiederkehren, und einmaligen an einem Datum. In der Datenbank ist das eine
   Tabelle mit einer Prüfregel, die genau eines von beiden verlangt. */
function schedData(){ const s=load('sfj.sched',{weekly:{},dates:{}}); s.weekly=s.weekly||{}; s.dates=s.dates||{}; return s; }
function todayPlan(d){
  const s=schedData(); const wd=(d.getDay()+6)%7;
  const list=(s.weekly[wd]||[]).concat(s.dates[dayKey(d)]||[]);
  return list.slice().sort((a,b)=>String(a.from||'').localeCompare(String(b.from||'')));
}
let schedWeek=0;
function renderSched(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  w.append(pagehead('Day plan','Lay out the week: fixed things that happen every week, and one-off things on their date. The same plan opens on every device you sign in on.'));

  const start=addDays(weekStart(new Date()),schedWeek*7);
  const nav=el('div','row'); nav.style.margin='1.2rem 0 .3rem';
  const prev=button('pill','← Week before'); prev.onclick=()=>{ schedWeek--; renderSched(); };
  const now=button('pill'+(schedWeek===0?' on':''),'This week'); now.onclick=()=>{ schedWeek=0; renderSched(); };
  const next=button('pill','Week after →'); next.onclick=()=>{ schedWeek++; renderSched(); };
  nav.append(prev,now,next);
  nav.append(el('span','count',fmtDate(start.getTime())+' to '+fmtDate(addDays(start,6).getTime())));
  w.append(nav);

  const s=schedData();
  const week=el('div','week');
  for(let i=0;i<7;i++){
    const d=addDays(start,i), key=dayKey(d), wd=(d.getDay()+6)%7;
    const col=el('div','day'+(key===dayKey()?' today':''));
    const h=el('div','dh');
    h.append(el('span','n',dayShort(d)),el('span','d',String(d.getDate())));
    col.append(h);
    const items=(s.weekly[wd]||[]).map(x=>({x:x,weekly:true}))
      .concat((s.dates[key]||[]).map(x=>({x:x,weekly:false})))
      .sort((a,b)=>String(a.x.from||'').localeCompare(String(b.x.from||'')));
    for(const it of items){
      const row=el('div','slot'+(it.weekly?' rep':''));
      row.append(el('span','time',it.x.from||''),el('span','what',it.x.what));
      row.title=it.weekly?'Every '+dayLong(d):'';
      row.onclick=()=>editSlot(it.weekly?wd:key,it.x.id,it.weekly);
      col.append(row);
    }
    const add=button('addslot','+');
    add.title='Add to '+dayLong(d);
    add.onclick=()=>addSlot(d);
    col.append(add);
    week.append(col);
  }
  w.append(week);
  page.append(w);
}
function addSlot(d){
  const wd=(d.getDay()+6)%7, key=dayKey(d);
  formSheet('Add to '+dayLong(d),[
    {k:'from',label:'Time',type:'time',value:'08:00'},
    {k:'what',label:'What',ph:'Gym, lecture, quiet time, work…'},
    {k:'rep',label:'How often',select:[['once','Only on '+fmtDate(d.getTime())],['weekly','Every '+dayLong(d)]]}
  ],vals=>{
    if(!vals.what) return 'Write what it is first.';
    const s=schedData();
    const item={id:uid(),from:vals.from,what:vals.what};
    if(vals.rep==='weekly'){ s.weekly[wd]=(s.weekly[wd]||[]).concat([item]); }
    else { s.dates[key]=(s.dates[key]||[]).concat([item]); }
    save('sfj.sched',s); renderSched(); toast('Added');
    return null;
  },'Add');
}
function editSlot(bucket,id,weekly){
  const s=schedData();
  const arr=weekly?(s.weekly[bucket]||[]):(s.dates[bucket]||[]);
  const item=arr.find(x=>x.id===id); if(!item) return;
  formSheet('Edit',[
    {k:'from',label:'Time',type:'time',value:item.from||''},
    {k:'what',label:'What',value:item.what}
  ],vals=>{
    if(!vals.what) return 'It needs a name.';
    item.from=vals.from; item.what=vals.what;
    save('sfj.sched',s); renderSched(); return null;
  },'Save');
  setTimeout(()=>{
    const body=document.querySelector('.sheet .body');
    if(!body) return;
    const del=button('pill quiet','Delete this one');
    del.onclick=()=>{
      if(weekly) s.weekly[bucket]=arr.filter(x=>x.id!==id);
      else s.dates[bucket]=arr.filter(x=>x.id!==id);
      save('sfj.sched',s); closeOverlays(); renderSched(); toast('Deleted');
    };
    body.append(del);
  },60);
}
VIEWS.sched=renderSched;
