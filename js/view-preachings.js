"use strict";
/* Die Predigten, die du sehen willst.
   Liste mit Link, Titel, Prediger und Notiz, getrennt nach noch zu sehen und
   gesehen. Gespeichert wird nur dein Verweis, nie der Inhalt. */
function ytId(url){
  const m=String(url).match(/(?:youtube\.com\/(?:watch\?v=|live\/|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m?m[1]:null;
}
function renderPreach(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  const h=el('div','pagehead');
  h.append(el('h1','','Preachings'));
  h.append(el('p','','Paste a link, give it a name, and it waits here until you watch it. Nothing is uploaded anywhere — the list lives in this browser.'));
  h.append(el('div','rule'));
  w.append(h);

  const add=button('pill solid','Add a preaching');
  add.onclick=()=>openPreachForm();
  const filt=el('div','row'); filt.style.marginTop='1.2rem';
  const state=load('sfj.preachTab','todo');
  for(const [id,label] of [['todo','To watch'],['done','Watched']]){
    const p=button('pill'+(state===id?' on':''),label);
    p.onclick=()=>{ save('sfj.preachTab',id); renderPreach(); };
    filt.append(p);
  }
  const rowTop=el('div','row'); rowTop.append(add);
  w.append(rowTop,filt);

  const all=load('sfj.preach',[]);
  const list=all.filter(x=>state==='done'?x.done:!x.done).sort((a,b)=>b.at-a.at);
  if(!list.length){
    const e=el('div','empty');
    e.append(el('h3','',state==='done'?'Nothing watched yet':'The list is empty'));
    e.append(el('p','',state==='done'?'Once you tick a preaching off, it moves here so you can find it again.':'Add the sermons you keep meaning to watch. A YouTube link, a title, and who preached it.'));
    const b=button('pill','Add the first one'); b.onclick=()=>openPreachForm();
    e.append(b); w.append(e);
  }else{
    const box=el('div','entries');
    for(const item of list){
      const card=el('div','watch'+(item.done?' done':''));
      const play=el('div','play');
      play.innerHTML='<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>';
      const mid=el('div');
      const a=document.createElement('a');
      a.href=item.url; a.target='_blank'; a.rel='noopener noreferrer'; a.textContent=item.title||item.url;
      mid.append(a);
      const meta=[item.who,item.at?fmtDate(item.at):null].filter(Boolean).join(', ');
      if(meta) mid.append(el('div','meta',meta));
      if(item.note) mid.append(el('div','note',item.note));
      const tools=el('div','tools');
      const d=button('',item.done?'Move back':'Mark watched');
      d.onclick=()=>{ item.done=!item.done; save('sfj.preach',all); renderPreach(); };
      const ed=button('','Edit'); ed.onclick=()=>openPreachForm(item.id);
      const rm=button('del','Delete');
      rm.onclick=()=>{ if(confirm('Delete this one?')){ save('sfj.preach',all.filter(x=>x.id!==item.id)); renderPreach(); } };
      tools.append(d,ed,rm);
      card.append(play,mid,tools);
      box.append(card);
    }
    w.append(box);
  }
  page.append(w);
}
function openPreachForm(id){
  const all=load('sfj.preach',[]);
  const item=id?all.find(x=>x.id===id):null;
  sheet(item?'Edit preaching':'Add a preaching',(body,close)=>{
    const f={};
    for(const [k,label,ph] of [['url','Link','https://www.youtube.com/watch?v=…'],['title','Title','What is it called?'],
      ['who','Preacher',''],['note','Why you want to watch it','']]){
      const r=el('div','formrow');
      r.append(el('label','',label));
      const i=document.createElement('input'); i.className='field'; i.placeholder=ph||''; i.value=item?(item[k]||''):'';
      r.append(i); f[k]=i; body.append(r);
    }
    const st=el('div','status','');
    const ok=button('pill solid',item?'Save':'Add it');
    ok.onclick=()=>{
      const url=safeURL(f.url.value);
      if(!url){ st.className='status bad'; st.textContent='That link does not look like a web address. It needs to start with https://'; return; }
      if(item){ Object.assign(item,{url:url,title:f.title.value.trim(),who:f.who.value.trim(),note:f.note.value.trim()}); }
      else all.push({id:uid(),at:Date.now(),done:false,url:url,title:f.title.value.trim(),who:f.who.value.trim(),note:f.note.value.trim(),yt:ytId(url)});
      save('sfj.preach',all); close(); renderPreach(); toast(item?'Saved':'Added to the list');
    };
    const cancel=button('pill','Cancel'); cancel.onclick=close;
    const r=el('div','row'); r.append(ok,cancel);
    body.append(r,st);
  });
}
