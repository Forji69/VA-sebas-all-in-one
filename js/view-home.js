"use strict";
/* Die Startseite.
   Oben der Satz, um den es geht, darunter die Zahlen des Tages, der Tagesplan,
   fällige Erinnerungen und ein Hinweis, wenn heute noch keine Sprache geübt
   wurde. Darunter führen Kacheln in alle Bereiche. */
function renderHome(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  const hero=el('div','hero');
  hero.append(el('p','kicker','Sebas All-in-One'));
  hero.append(el('h1','','Glory to God, he is worthy to be praised'));
  const now=new Date();
  hero.append(el('p','sub',dayLong(now)+', '+fmtDate(now.getTime())));
  w.append(hero);

  /* today at a glance */
  const k=dayKey();
  const g=goals();
  const foods=load('sfj.food',[]).filter(f=>f.day===k);
  const kcal=foods.reduce((a,b)=>a+num(b.kcal),0);
  const prot=foods.reduce((a,b)=>a+num(b.protein),0);
  const days=load('sfj.days',{});
  const today=days[k]||{};
  const langLog=(load('sfj.lang',{}).log||[]).filter(x=>x.day===k);
  const grid=el('div','stats');
  grid.append(stat('Calories today',kcal?Math.round(kcal):'—',kcalWord(kcal,g),kcalTone(kcal,g)));
  grid.append(stat('Protein',Math.round(prot)+' g','goal '+g.protein+' g',prot>=g.protein?'good':''));
  grid.append(stat('Water',((today.water||0)/1000).toFixed(1)+' L','goal '+(g.water/1000).toFixed(1)+' L',(today.water||0)>=g.water?'good':''));
  grid.append(stat('Steps',(today.steps||0).toLocaleString(),'goal '+g.steps.toLocaleString(),(today.steps||0)>=g.steps?'good':''));
  w.append(grid);

  /* today's plan */
  const plan=todayPlan(now);
  if(plan.length){
    const box=el('div','card'); box.style.marginTop='.9rem';
    box.append(el('h3','','Today'));
    const list=el('div','slots');
    for(const s of plan.slice(0,5)){
      const rw=el('div','slot');
      rw.append(el('span','time',s.from||'—'),el('span','what',s.what));
      list.append(rw);
    }
    box.append(list);
    const open=button('pill quiet','Open the day plan'); open.onclick=()=>navigate('sched');
    box.append(open); w.append(box);
  }
  const dueNow=(typeof remDueCount==='function')?remDueCount():0;
  if(dueNow){
    const box=el('div','card nudge'); box.style.marginTop='.9rem';
    box.append(el('h3','',dueNow===1?'One reminder is due':dueNow+' reminders are due'));
    const b=button('pill quiet','Open reminders'); b.onclick=()=>navigate('remind');
    box.append(b); w.append(box);
  }
  if(!langLog.length){
    const nudge=el('div','card nudge'); nudge.style.marginTop='.9rem';
    nudge.append(el('h3','','No language practice logged today'));
    nudge.append(el('p','text','Fifteen minutes of Spanish, French or Japanese still fits in the day.'));
    const b=button('pill quiet','Go to languages'); b.onclick=()=>navigate('lang');
    nudge.append(b); w.append(nudge);
  }

  /* tiles */
  const groups=[
    ['Walk with God',[['read','Read the Bible','Four translations, side by side'],['prayer','Prayer hour','23 topics with the verses'],
      ['quiet','Quiet time','What he said today'],['nt','New Testament','Why it is all glory']]],
    ['Keep a record',[['notes','Preaching notes','Write while it is preached'],['questions','Questions','Things to find out'],
      ['people','People to pray for','By name'],['blessings','Blessings','What he has done']]],
    ['Body',[['sched','Day plan','Hour by hour, week by week'],['route','Tagesroute','Wo du wann sein musst'],['remind','Reminders','What not to forget'],['food','Food and water','Calories, protein, weight'],
      ['move','Running and cardio','Every session logged'],['gym','Gym progress','Push, pull, legs, arms']]],
    ['Grow',[['piano','Worship piano','Chords, keys and practice'],['calc','Rechner','Rechnen und umrechnen'],['map','Karte','Orte, die du wiederfindest'],['files','Dateien','Deine Ablage auf dem Pi'],['lang','Languages','Spanish, French, Japanese'],
      ['money','Money and trading','Paper trades and spending'],['preach','Preachings','The watch list']]],
    ['Enjoy',[['worship','Worship and music','Your playlists'],['books','Books','The reading shelf'],
      ['fashion','Wishlist','Things you want']]]
  ];
  for(const [label,items] of groups){
    w.append(el('div','ntsection',label));
    const tiles=el('div','tiles');
    for(const [id,name,sub] of items){
      const t=button('tile');
      t.append(el('span','n',name),el('span','s',sub));
      t.onclick=()=>navigate(id);
      tiles.append(t);
    }
    w.append(tiles);
  }
  const sync=el('p','synced'); sync.setAttribute('data-sync','1'); sync.textContent=syncWords();
  w.append(sync);
  page.append(w);
}
function kcalWord(kcal,g){
  if(!kcal) return 'nothing logged yet';
  if(kcal<=g.kcalLose) return 'losing range, under '+g.kcalLose;
  if(kcal>=g.kcalGain) return 'gaining range, over '+g.kcalGain;
  return 'between '+g.kcalLose+' and '+g.kcalGain;
}
function kcalTone(kcal,g){
  if(!kcal) return '';
  if(kcal<=g.kcalLose) return 'good';
  if(kcal>=g.kcalGain) return 'warn';
  return '';
}
VIEWS.home=renderHome;
