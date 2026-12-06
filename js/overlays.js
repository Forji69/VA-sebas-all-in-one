"use strict";
/* Dialoge, Bücherwahl und Suche.
   sheet() baut das Fenster, in dem alle Formulare erscheinen. openPicker()
   und openChapters() führen durch die 66 Bücher, openSearch() durchsucht die
   beiden mitgelieferten Übersetzungen Vers für Vers — rund 31 100 Verse, ohne
   Index, weil die Texte ohnehin im Speicher liegen. */
const overlays=document.getElementById('overlays');
function sheet(title,build){
  overlays.textContent='';
  const scrim=el('div','scrim');
  const s=el('div','sheet');
  s.setAttribute('role','dialog'); s.setAttribute('aria-modal','true'); s.setAttribute('aria-label',title);
  const head=document.createElement('header');
  head.append(el('h2','',title));
  const x=button('icon');
  x.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.setAttribute('aria-label','Close'); x.onclick=close;
  head.append(x);
  const body=el('div','body');
  s.append(head,body); scrim.append(s); overlays.append(scrim);
  scrim.addEventListener('mousedown',e=>{ if(e.target===scrim) close(); });
  build(body,close);
  function close(){ overlays.textContent=''; }
  return close;
}
function closeOverlays(){ overlays.textContent=''; const d=document.querySelector('.drawer'); if(d) d.remove(); }

function openPicker(){
  sheet('Books',(body,close)=>{
    const filter=document.createElement('input');
    filter.className='field'; filter.placeholder='Filter books';
    const list=el('div');
    body.append(filter,el('div','',' '),list);
    const draw=q=>{
      list.textContent='';
      for(const [label,t] of [['Old Testament','ot'],['New Testament','nt']]){
        const items=BOOKS.map((b,i)=>({b:b,i:i})).filter(x=>x.b.t===t&&(!q||(x.b.n+' '+x.b.de).toLowerCase().includes(q)));
        if(!items.length) continue;
        list.append(el('div','testament',label));
        const g=el('div','booklist');
        for(const {b,i} of items){
          const btn=button(i===pos.b?'cur':'');
          btn.append(document.createTextNode(b.n));
          btn.append(el('em','',b.de));
          btn.onclick=()=>{ close(); openChapters(i); };
          g.append(btn);
        }
        list.append(g);
      }
    };
    draw('');
    filter.addEventListener('input',()=>draw(filter.value.trim().toLowerCase()));
    filter.addEventListener('keydown',e=>{ if(e.key==='Enter'){ const f=list.querySelector('.booklist button'); if(f) f.click(); }});
    setTimeout(()=>filter.focus(),30);
  });
}
function openChapters(bi){
  const book=BOOKS[bi];
  sheet(book.n+' — '+book.de,(body,close)=>{
    const g=el('div','chapgrid');
    for(let c=1;c<=book.c;c++){
      const btn=button((bi===pos.b&&c===pos.c)?'cur':'',String(c));
      btn.onclick=()=>{ close(); go(bi,c); };
      g.append(btn);
    }
    const back=button('pill','← All books'); back.onclick=()=>{ close(); openPicker(); };
    body.append(g,el('div','',' '),back);
  });
}
function openSearch(){
  sheet('Search the text',(body,close)=>{
    const f=document.createElement('input');
    f.className='field'; f.placeholder='Words in Schlachter or the KJV';
    const info=el('div','status','Type at least three letters, then press Enter.');
    const out=el('div');
    body.append(f,info,out);
    f.addEventListener('keydown',e=>{ if(e.key==='Enter') run(); });
    setTimeout(()=>f.focus(),30);
    function run(){
      const q=f.value.trim().toLowerCase();
      out.textContent='';
      if(q.length<3){ info.textContent='Type at least three letters, then press Enter.'; return; }
      const hits=[];
      outer:
      for(const src of ['sch','kjv']){
        const text=DATA[src];
        for(let b=0;b<66;b++){
          const chs=text[b];
          for(let c=0;c<chs.length;c++){
            const vs=chs[c];
            for(let v=0;v<vs.length;v++){
              if(vs[v].toLowerCase().includes(q)){
                hits.push({src:src,b:b,c:c+1,v:v+1,raw:vs[v]});
                if(hits.length>=250) break outer;
              }
            }
          }
        }
      }
      info.textContent=hits.length?(hits.length>=250?'First 250 matches':hits.length+(hits.length===1?' match':' matches')):'Nothing found in the bundled texts.';
      for(const h of hits){
        const btn=button('hit');
        btn.append(el('b','',(h.src==='sch'?BOOKS[h.b].de:BOOKS[h.b].n)+' '+h.c+SOURCES[h.src].sep+h.v+'   '+SOURCES[h.src].short));
        const txt=plain(h.raw);
        const i=txt.toLowerCase().indexOf(q);
        if(i<0) btn.append(document.createTextNode(txt));
        else{
          const start=Math.max(0,i-60);
          btn.append(document.createTextNode((start?'…':'')+txt.slice(start,i)));
          const mk=document.createElement('mark'); mk.textContent=txt.slice(i,i+q.length); btn.append(mk);
          btn.append(document.createTextNode(txt.slice(i+q.length,i+q.length+120)+(txt.length>i+q.length+120?'…':'')));
        }
        btn.onclick=()=>{ close(); go(h.b,h.c,h.v); };
        out.append(btn);
      }
    }
  });
}
