"use strict";
/* Die Gebetsstunde.
   Zeigt die Themen aus prayer-topics.js samt Bibeltext und führt eine Uhr über
   15 bis 60 Minuten. Läuft sie mit eingeschalteter Führung, rechnet paint()
   aus der verstrichenen Zeit das Thema aus, bei dem man gerade sein sollte,
   hebt es hervor und scrollt es in den Blick. chime() erzeugt den Schlusston
   über die Audio-Schnittstelle des Browsers, ohne Tondatei. */
let guide={timer:null,end:0,left:0,running:false,total:60*60};
function renderPrayer(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  const h=el('div','pagehead');
  h.append(el('h1','','Prayer hour'));
  h.append(el('p','','Twenty-three things to bring before God, with the verses underneath each one. Start the clock and it will walk you through them at an even pace, or ignore the clock and stay where you want to stay.'));
  h.append(el('div','rule'));
  w.append(h);

  /* clock */
  const box=el('div','clockwrap');
  const ring=el('div','ring');
  ring.innerHTML='<svg viewBox="0 0 132 132"><circle class="track" cx="66" cy="66" r="60"></circle>'+
    '<circle class="run" cx="66" cy="66" r="60" stroke-dasharray="377" stroke-dashoffset="377"></circle></svg>';
  const time=el('div','time','60:00'); ring.append(time);
  const side=el('div','side');
  side.append(el('p','','Pick a length, press start, and let it run. If the guide is on, the topic you are meant to be on is marked as you go.'));
  const mins=el('div','row');
  for(const m of [15,30,45,60]){
    const p=button('pill'+(S.mins===m?' on':''),m+' min');
    p.onclick=()=>{ S.mins=m; saveS(); stopGuide(); renderPrayer(); };
    mins.append(p);
  }
  const ctr=el('div','row'); ctr.style.marginTop='.6rem';
  const start=button('pill solid','Start');
  const reset=button('pill','Reset');
  const gtog=document.createElement('label'); gtog.className='toggle';
  const gcb=document.createElement('input'); gcb.type='checkbox'; gcb.checked=S.guide;
  gcb.onchange=()=>{ S.guide=gcb.checked; saveS(); if(!S.guide) document.querySelectorAll('.topic.now').forEach(t=>t.classList.remove('now')); };
  gtog.append(gcb,document.createTextNode('Guide me through the topics'));
  ctr.append(start,reset,gtog);
  side.append(mins,ctr);
  box.append(ring,side); w.append(box);

  const langRow=el('div','row'); langRow.style.margin='1.2rem 0 .2rem';
  langRow.append(el('span','count','Verses shown in'));
  for(const s of ['sch','kjv']){
    const p=button('pill'+(S.prayerText===s?' on':''),SOURCES[s].short);
    p.onclick=()=>{ S.prayerText=s; saveS(); renderPrayer(); };
    langRow.append(p);
  }
  w.append(langRow);

  const src=S.prayerText;
  TOPICS.forEach((tp,i)=>{
    const sec=el('section','topic'); sec.dataset.i=i;
    const hh=el('h2','',tp.t); hh.append(el('em','',String(i+1).padStart(2,'0')));
    sec.append(hh);
    if(tp.said) sec.append(el('p','said',tp.said));
    else sec.append(el('p','lead',tp.lead));
    const list=el('div','vlist');
    for(const r of tp.refs){
      const ref=parseRef(r);
      const item=el('div','vitem');
      const label=button('ref', ref? (src==='sch'? BOOKS[ref.b].de+' '+ref.c+(ref.vs?','+compact(ref.vs):'') : ref.label) : r);
      if(ref) label.onclick=()=>go(ref.b,ref.c,ref.vs?ref.vs[0]:1);
      item.append(label);
      if(ref){
        const txt=el('p','txt',refText(ref,src));
        if(!ref.vs){
          const more=button('more','Whole chapter — open it →');
          more.onclick=()=>go(ref.b,ref.c,1);
          const holder=el('div'); holder.append(txt,more); item.append(holder);
        } else item.append(txt);
      } else item.append(el('p','txt',''));
      list.append(item);
    }
    sec.append(list); w.append(sec);
  });
  page.append(w);

  let running=false,endAt=0,left=S.mins*60;
  const CIRC=377;
  function paint(){
    const total=S.mins*60;
    const m=Math.floor(left/60), s=Math.floor(left%60);
    time.textContent=m+':'+String(s).padStart(2,'0');
    ring.querySelector('.run').setAttribute('stroke-dashoffset', String(CIRC*(left/total)));
    if(S.guide&&running){
      const per=total/TOPICS.length;
      const idx=Math.min(TOPICS.length-1,Math.floor((total-left)/per));
      const cur=w.querySelector('.topic.now');
      if(!cur||+cur.dataset.i!==idx){
        if(cur) cur.classList.remove('now');
        const nx=w.querySelector('.topic[data-i="'+idx+'"]');
        if(nx){ nx.classList.add('now'); nx.scrollIntoView({behavior:'smooth',block:'start'}); }
      }
    }
  }
  function tick(){
    left=Math.max(0,Math.round((endAt-Date.now())/1000));
    paint();
    if(left<=0){ stopGuide(); chime(); toast('The hour is finished'); start.textContent='Start'; running=false; }
  }
  start.onclick=()=>{
    if(running){ stopGuide(); running=false; start.textContent='Resume'; return; }
    running=true; start.textContent='Pause';
    endAt=Date.now()+left*1000;
    guide.timer=setInterval(tick,1000); tick();
  };
  reset.onclick=()=>{ stopGuide(); running=false; left=S.mins*60; start.textContent='Start';
    w.querySelectorAll('.topic.now').forEach(t=>t.classList.remove('now')); paint(); };
  paint();
}
function compact(vs){
  if(vs.length===1) return String(vs[0]);
  let out=[],run=[vs[0]];
  for(let i=1;i<vs.length;i++){
    if(vs[i]===vs[i-1]+1) run.push(vs[i]);
    else { out.push(run.length>1?run[0]+'-'+run[run.length-1]:String(run[0])); run=[vs[i]]; }
  }
  out.push(run.length>1?run[0]+'-'+run[run.length-1]:String(run[0]));
  return out.join(',');
}
function stopGuide(){ if(guide.timer){ clearInterval(guide.timer); guide.timer=null; } }
function chime(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    const ac=new AC();
    [523.25,659.25,783.99].forEach((f,i)=>{
      const o=ac.createOscillator(),g=ac.createGain();
      o.frequency.value=f; o.type='sine';
      g.gain.setValueAtTime(0,ac.currentTime+i*0.42);
      g.gain.linearRampToValueAtTime(0.14,ac.currentTime+i*0.42+0.04);
      g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+i*0.42+1.1);
      o.connect(g); g.connect(ac.destination);
      o.start(ac.currentTime+i*0.42); o.stop(ac.currentTime+i*0.42+1.2);
    });
    setTimeout(()=>ac.close(),3000);
  }catch(e){}
}
