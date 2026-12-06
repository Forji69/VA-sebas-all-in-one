"use strict";
/* Darstellung der fünf Schreibrubriken.
   Eine Ansicht für alle: Sie liest aus journals.js, welche Felder eine Rubrik
   hat, und baut daraus Formular und Liste. Bei den Predigtnotizen gibt es
   zusätzlich ein Feld, das während des Zuhörens mitschreibt und sich von
   selbst speichert. */
function renderJournal(kind){
  page.textContent=''; page.className='narrow';
  const J=JOURNALS[kind];
  const w=el('div','viewbody');
  const h=el('div','pagehead');
  h.append(el('h1','',J.title));
  h.append(el('p','',J.lead));
  h.append(el('div','rule'));
  w.append(h);

  if(J.quick){
    const box=el('div','card'); box.style.marginTop='1.3rem';
    const ta=document.createElement('textarea');
    ta.className='field'; ta.placeholder='Jot as you listen. It saves itself.';
    ta.value=load('sfj.draft.'+kind,'');
    ta.addEventListener('input',()=>save('sfj.draft.'+kind,ta.value));
    const r=el('div','row'); r.style.marginTop='.6rem';
    const keep=button('pill solid','Keep this as an entry');
    keep.onclick=()=>{
      const t=ta.value.trim(); if(!t){ toast('Nothing written yet'); return; }
      openEntry(kind,null,{body:t});
    };
    const clr=button('pill quiet','Clear');
    clr.onclick=()=>{ ta.value=''; save('sfj.draft.'+kind,''); };
    r.append(keep,clr);
    box.append(ta,r); w.append(box);
  }

  const bar=el('div','row'); bar.style.marginTop='1.3rem';
  const add=button('pill solid','New entry'); add.onclick=()=>openEntry(kind,null);
  bar.append(add);
  w.append(bar);

  let items=jList(kind).slice().sort((a,b)=>b.at-a.at);
  let filter='all';
  if(J.done){
    const tabs=el('div','tabs');
    filter=load('sfj.tab.'+kind,'open');
    for(const [id,label] of [['open',J.done.off],['done',J.done.on],['all','Everything']]){
      const p=button('pill'+(filter===id?' on':''),label);
      p.onclick=()=>{ save('sfj.tab.'+kind,id); renderJournal(kind); };
      tabs.append(p);
    }
    w.append(tabs);
    if(filter==='open') items=items.filter(x=>!x.done);
    if(filter==='done') items=items.filter(x=>x.done);
  }

  if(!items.length){
    const e=el('div','empty');
    e.append(el('h3','','Nothing here yet'));
    e.append(el('p','',J.lead));
    const b=button('pill','Write the first one'); b.onclick=()=>openEntry(kind,null);
    e.append(b); w.append(e);
  }else{
    const box=el('div','entries');
    for(const it of items){
      const card=el('div','card'+(it.done?' done':''));
      card.append(el('h3','',J.head(it)));
      const meta=(J.sub(it)||[]).filter(Boolean);
      const m=el('div','meta');
      m.append(el('span','',fmtDate(it.at)));
      for(const s of meta) m.append(el('span','',s));
      card.append(m);
      if(it.body){
        const t=el('p','text clip',it.body);
        t.onclick=()=>t.classList.toggle('clip');
        card.append(t);
      }
      const tools=el('div','tools');
      if(J.done){
        const d=button('',it.done?'Move back to '+J.done.off.toLowerCase():'Mark '+J.done.on.toLowerCase());
        d.onclick=()=>{ it.done=!it.done; if(it.done) it.doneAt=Date.now(); jSave(kind,jList(kind).map(x=>x.id===it.id?it:x)); renderJournal(kind); };
        tools.append(d);
      }
      const ed=button('','Edit'); ed.onclick=()=>openEntry(kind,it.id);
      const cp=button('','Copy');
      cp.onclick=()=>{
        const txt=[J.head(it),...meta,'',it.body||''].join('\n');
        if(navigator.clipboard) navigator.clipboard.writeText(txt).then(()=>toast('Copied'),()=>toast('Copy was blocked'));
      };
      const rm=button('del','Delete');
      rm.onclick=()=>{ if(confirm('Delete this entry?')){ jSave(kind,jList(kind).filter(x=>x.id!==it.id)); renderJournal(kind); } };
      tools.append(ed,cp,rm); card.append(tools);
      box.append(card);
    }
    w.append(box);
  }
  page.append(w);
}
function openEntry(kind,id,preset){
  const J=JOURNALS[kind];
  const all=jList(kind);
  const item=id?all.find(x=>x.id===id):null;
  sheet(item?'Edit entry':'New entry — '+J.title,(body,close)=>{
    const f={};
    for(const fd of J.fields){
      const r=el('div','formrow');
      r.append(el('label','',fd.label));
      const i=fd.area?document.createElement('textarea'):document.createElement('input');
      i.className='field';
      i.value=item?(item[fd.k]||''):((preset&&preset[fd.k])||'');
      r.append(i); f[fd.k]=i; body.append(r);
    }
    const st=el('div','status','');
    const ok=button('pill solid',item?'Save':'Save entry');
    ok.onclick=()=>{
      const vals={}; let any=false;
      for(const fd of J.fields){ vals[fd.k]=f[fd.k].value.trim(); if(vals[fd.k]) any=true; }
      if(!any){ st.className='status bad'; st.textContent='Write something first.'; return; }
      if(item){ Object.assign(item,vals); jSave(kind,all); }
      else { all.push(Object.assign({id:uid(),at:Date.now(),done:false},vals)); jSave(kind,all); }
      if(preset) save('sfj.draft.'+kind,'');
      close(); renderJournal(kind); toast('Saved');
    };
    const c=button('pill','Cancel'); c.onclick=close;
    const r=el('div','row'); r.append(ok,c);
    body.append(r,st);
    const first=body.querySelector('input,textarea'); if(first) setTimeout(()=>first.focus(),30);
  });
}
