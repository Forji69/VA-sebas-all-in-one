"use strict";
/* Essen, Trinken, Gewicht und Schritte.
   Erfasst je Eintrag Name, Kalorien und Eiweiss und merkt sich Häufiges als
   Schnellwahl. Die Wochenansicht zeichnet die Tage als Balken mit zwei Linien
   darin: bei deiner unteren Grenze, unter der du abnimmst, und bei der oberen,
   über der du zunimmst. Beide Grenzen lassen sich ändern. */
let foodWeek=0;
function renderFood(){
  page.textContent=''; page.className='narrow';
  const g=goals();
  const w=el('div','viewbody');
  w.append(pagehead('Food and water','Everything you eat and drink, with the week adding itself up. Over '+g.kcalGain+' kcal you gain, '+g.kcalLose+' and under you lose — those two lines are drawn on the chart.'));

  const k=dayKey();
  const all=load('sfj.food',[]);
  const today=all.filter(f=>f.day===k);
  const kcal=today.reduce((a,b)=>a+num(b.kcal),0);
  const prot=today.reduce((a,b)=>a+num(b.protein),0);
  const days=load('sfj.days',{});
  const dayrec=days[k]||{};

  const stats=el('div','stats'); stats.style.marginTop='1.3rem';
  stats.append(stat('Today',Math.round(kcal)+' kcal',kcalWord(kcal,g),kcalTone(kcal,g)));
  stats.append(stat('Protein',Math.round(prot)+' g','goal '+g.protein+' g',prot>=g.protein?'good':''));
  stats.append(stat('Water',((dayrec.water||0)/1000).toFixed(2)+' L','goal '+(g.water/1000).toFixed(1)+' L',(dayrec.water||0)>=g.water?'good':''));
  stats.append(stat('Weight',dayrec.weight?dayrec.weight+' kg':'—','today'));
  w.append(stats);

  /* quick add */
  const add=el('div','card'); add.style.marginTop='1rem';
  add.append(el('h3','','Add what you ate or drank'));
  const form=el('div','quickadd');
  const nameI=document.createElement('input'); nameI.className='field'; nameI.placeholder='Food or drink';
  const kcalI=document.createElement('input'); kcalI.className='field'; kcalI.type='number'; kcalI.inputMode='decimal'; kcalI.placeholder='kcal';
  const protI=document.createElement('input'); protI.className='field'; protI.type='number'; protI.inputMode='decimal'; protI.placeholder='protein g';
  const go=button('pill solid','Add');
  const put=()=>{
    const n=nameI.value.trim();
    if(!n){ toast('Give it a name'); return; }
    const item={id:uid(),day:k,at:Date.now(),name:n,kcal:num(kcalI.value),protein:num(protI.value)};
    all.push(item); save('sfj.food',all);
    const fav=load('sfj.fav',[]);
    const hit=fav.find(f=>f.name.toLowerCase()===n.toLowerCase());
    if(hit){ hit.n=(hit.n||1)+1; hit.kcal=item.kcal; hit.protein=item.protein; }
    else fav.push({name:n,kcal:item.kcal,protein:item.protein,n:1});
    save('sfj.fav',fav.sort((a,b)=>(b.n||0)-(a.n||0)).slice(0,40));
    renderFood(); toast('Logged');
  };
  go.onclick=put;
  [nameI,kcalI,protI].forEach(i=>i.addEventListener('keydown',e=>{ if(e.key==='Enter') put(); }));
  form.append(nameI,kcalI,protI,go);
  add.append(form);
  const fav=load('sfj.fav',[]).slice(0,10);
  if(fav.length){
    const chips=el('div','row'); chips.style.marginTop='.7rem';
    chips.append(el('span','count','Again:'));
    for(const f of fav){
      const c=button('pill',f.name+' '+Math.round(f.kcal)+' kcal');
      c.onclick=()=>{
        all.push({id:uid(),day:k,at:Date.now(),name:f.name,kcal:f.kcal,protein:f.protein});
        save('sfj.food',all); f.n=(f.n||1)+1; save('sfj.fav',load('sfj.fav',[]));
        renderFood(); toast('Logged');
      };
      chips.append(c);
    }
    add.append(chips);
  }
  w.append(add);

  if(today.length){
    const list=el('div','loglist');
    for(const f of today.slice().sort((a,b)=>b.at-a.at)){
      const r=el('div','logrow');
      r.append(el('span','n',f.name));
      r.append(el('span','v',Math.round(num(f.kcal))+' kcal'+(num(f.protein)?', '+Math.round(num(f.protein))+' g':'')));
      const x=button('x','Remove');
      x.onclick=()=>{ save('sfj.food',all.filter(i=>i.id!==f.id)); renderFood(); };
      r.append(x); list.append(r);
    }
    w.append(list);
  }

  /* water + steps + weight */
  const track=el('div','card'); track.style.marginTop='1rem';
  track.append(el('h3','','Water, steps and weight'));
  const wr=el('div','row'); wr.style.marginTop='.5rem';
  for(const ml of [250,500,750]){
    const b=button('pill','+'+ml+' ml');
    b.onclick=()=>{ const d=load('sfj.days',{}); d[k]=Object.assign({},d[k]); d[k].water=(d[k].water||0)+ml; save('sfj.days',d); renderFood(); };
    wr.append(b);
  }
  const undo=button('pill quiet','Reset today’s water');
  undo.onclick=()=>{ const d=load('sfj.days',{}); d[k]=Object.assign({},d[k],{water:0}); save('sfj.days',d); renderFood(); };
  wr.append(undo);
  track.append(wr);
  const wr2=el('div','quickadd'); wr2.style.marginTop='.7rem';
  const stepI=document.createElement('input'); stepI.className='field'; stepI.type='number'; stepI.inputMode='numeric';
  stepI.placeholder='steps today'; stepI.value=dayrec.steps||'';
  const wI=document.createElement('input'); wI.className='field'; wI.type='number'; wI.inputMode='decimal'; wI.step='0.1';
  wI.placeholder='weight kg'; wI.value=dayrec.weight||'';
  const sv=button('pill solid','Save');
  sv.onclick=()=>{
    const d=load('sfj.days',{});
    d[k]=Object.assign({},d[k],{steps:num(stepI.value)||0,weight:num(wI.value)||undefined});
    if(!d[k].weight) delete d[k].weight;
    save('sfj.days',d); renderFood(); toast('Saved');
  };
  wr2.append(stepI,wI,sv);
  track.append(wr2);
  w.append(track);

  /* the week */
  const start=addDays(weekStart(new Date()),foodWeek*7);
  const navr=el('div','row'); navr.style.margin='1.6rem 0 .2rem';
  const p=button('pill','←'); p.onclick=()=>{ foodWeek--; renderFood(); };
  const n=button('pill'+(foodWeek===0?' on':''),'This week'); n.onclick=()=>{ foodWeek=0; renderFood(); };
  const nx=button('pill','→'); nx.onclick=()=>{ foodWeek++; renderFood(); };
  navr.append(p,n,nx,el('span','count',fmtDate(start.getTime())+' to '+fmtDate(addDays(start,6).getTime())));
  w.append(navr);

  const bars=[],protBars=[]; let total=0,daysWith=0,protTotal=0,stepTotal=0,waterTotal=0;
  const weights=[];
  for(let i=0;i<7;i++){
    const d=addDays(start,i), key=dayKey(d);
    const dayFood=all.filter(f=>f.day===key);
    const c=dayFood.reduce((a,b)=>a+num(b.kcal),0);
    const pr=dayFood.reduce((a,b)=>a+num(b.protein),0);
    const rec=days[key]||{};
    total+=c; protTotal+=pr; stepTotal+=rec.steps||0; waterTotal+=rec.water||0;
    if(c>0) daysWith++;
    if(rec.weight) weights.push(rec.weight);
    bars.push({label:dayShort(d),value:c,color:c===0?'var(--stroke)':(c<=g.kcalLose?'var(--hl-green)':(c>=g.kcalGain?'var(--danger)':'var(--accent)'))});
    protBars.push({label:dayShort(d),value:pr});
  }
  w.append(svgBars(bars,{label:'Calories per day this week',lines:[
    {at:g.kcalLose,label:String(g.kcalLose),color:'var(--ink-soft)'},
    {at:g.kcalGain,label:String(g.kcalGain),color:'var(--danger)'}
  ]}));
  const avg=daysWith?total/daysWith:0;
  const sum=el('div','stats');
  sum.append(stat('Week total',Math.round(total).toLocaleString()+' kcal',daysWith+' day'+(daysWith===1?'':'s')+' logged'));
  sum.append(stat('Daily average',Math.round(avg)+' kcal',kcalWord(avg,g),kcalTone(avg,g)));
  sum.append(stat('Protein average',daysWith?Math.round(protTotal/daysWith)+' g':'—','goal '+g.protein+' g'));
  sum.append(stat('Steps',Math.round(stepTotal).toLocaleString(),'average '+Math.round(stepTotal/7).toLocaleString()+' a day'));
  sum.append(stat('Water',(waterTotal/1000).toFixed(1)+' L','average '+((waterTotal/7)/1000).toFixed(1)+' L a day'));
  if(weights.length>1){
    const diff=weights[weights.length-1]-weights[0];
    sum.append(stat('Weight',weights[weights.length-1]+' kg',(diff>=0?'+':'')+diff.toFixed(1)+' kg across the week',diff<0?'good':''));
  }else if(weights.length===1) sum.append(stat('Weight',weights[0]+' kg','one reading this week'));
  w.append(sum);

  const weightAll=Object.keys(days).filter(x=>days[x]&&days[x].weight).sort();
  if(weightAll.length>1){
    const box=el('div','card'); box.style.marginTop='1rem';
    box.append(el('h3','','Weight over time'));
    box.append(svgSpark(weightAll.slice(-30).map(x=>days[x].weight)));
    const first=days[weightAll[0]].weight, last=days[weightAll[weightAll.length-1]].weight;
    box.append(el('p','text',weightAll.length+' readings, from '+first+' kg to '+last+' kg.'));
    w.append(box);
  }

  const gset=button('pill quiet','Change the targets'); gset.style.marginTop='1.2rem';
  gset.onclick=()=>{
    formSheet('Your targets',[
      {k:'kcalLose',label:'Losing weight at or under (kcal)',type:'number',value:g.kcalLose},
      {k:'kcalGain',label:'Gaining weight at or over (kcal)',type:'number',value:g.kcalGain},
      {k:'protein',label:'Protein goal (g)',type:'number',value:g.protein},
      {k:'water',label:'Water goal (ml)',type:'number',value:g.water},
      {k:'steps',label:'Step goal',type:'number',value:g.steps},
      {k:'currency',label:'Currency',value:g.currency}
    ],vals=>{
      save('sfj.goals',{kcalLose:num(vals.kcalLose)||2400,kcalGain:num(vals.kcalGain)||2800,
        protein:num(vals.protein)||150,water:num(vals.water)||2500,steps:num(vals.steps)||10000,
        currency:vals.currency||'CHF'});
      renderFood(); toast('Targets saved'); return null;
    },'Save targets');
  };
  w.append(gset);
  page.append(w);
}
VIEWS.food=renderFood;
