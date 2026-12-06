"use strict";
/* Die Leseansicht und die Verszeile.
   Baut je Vers eine Zeile mit Versnummer und einer Spalte pro gewählter
   Übersetzung; die lizenzierten Spalten werden nachgeladen und erst beim
   Eintreffen gefüllt. select() öffnet die Leiste unten mit den vier
   Markierfarben, der Notiz und dem Kopieren; setColor() schreibt die Farbe
   lokal und, wenn der eigene Server verbunden ist, gleich dorthin durch. */
function renderRead(){
  page.textContent=''; page.className='';
  const b=pos.b,c=pos.c,book=BOOKS[b];
  const cols=S.cols.filter(x=>SOURCES[x]);
  document.documentElement.style.setProperty('--cols',cols.length);
  document.documentElement.style.setProperty('--read',(1.05*S.size).toFixed(3)+'rem');
  document.getElementById('refName').textContent=book.n;
  document.getElementById('refNo').textContent=c;
  document.title=book.n+' '+c+' — Sebas All-in-One';

  if(!load('sfj.seen',false)) page.append(intro());
  const head=el('div','head');
  head.append(el('div','chapno',String(c)));
  const t=el('div','titles');
  const h1=el('h1','',book.n);
  t.append(h1, el('p','',book.de+' — chapter '+c+' of '+book.c));
  head.append(t);
  page.append(head,el('div','rule'));

  const ch=el('div','cols'); ch.append(el('div'));
  for(const s of cols){ const d=el('div','colhead'); d.append(el('div','name',SOURCES[s].name),el('div','lang',SOURCES[s].lang)); ch.append(d); }
  page.append(ch);

  const wrap=el('div','verses');
  const n=verseCount(b,c);
  const cells={};
  for(let v=1;v<=n;v++){
    const row=el('div','v'); row.dataset.v=v;
    row.style.setProperty('--i',Math.min(v,16));
    const k=b+'.'+c+'.'+v;
    if(marks[k]) row.classList.add('hl','c-'+marks[k]);
    row.append(el('div','vn',String(v)));
    for(const s of cols){
      const cell=el('div','cell');
      const tag=el('div','tag'); tag.append(document.createTextNode(SOURCES[s].short));
      const em=el('em','',SOURCES[s].lang.slice(0,3).toLowerCase()); tag.append(em);
      const para=el('p','t');
      if(SOURCES[s].kind==='bundled'){
        const raw=bundled(s,b,c,v);
        if(raw===null) para.append(el('span','gap','—'));
        else para.append(verseNodes(raw,S.notes&&s==='kjv'));
      }else{ para.classList.add('pending'); para.textContent='Loading…'; (cells[s]=cells[s]||{})[v]=para; }
      cell.append(tag,para); row.append(cell);
    }
    if(vnotes[k]) row.append(noteEl(k));
    row.addEventListener('click',e=>{ if(e.target.closest('.vnote')) return; select(row,v); });
    wrap.append(row);
  }
  page.append(wrap);

  for(const s of cols){
    if(SOURCES[s].kind==='bundled') continue;
    loadLive(s,b,c).then(res=>{
      if(view!=='read'||pos.b!==b||pos.c!==c) return;
      const map=cells[s]||{};
      if(res.ok){
        for(const v in map){
          const txt=res.verses[v];
          map[v].classList.remove('pending');
          map[v].textContent=txt||'';
          if(!txt) map[v].append(el('span','gap','—'));
        }
      }else{
        for(const v in map){ map[v].textContent=''; }
        trouble(s,res.err);
      }
    });
  }

  const pager=el('div','pager');
  const prev=button('',prevLabel(b,c)); prev.disabled=(b===0&&c===1); prev.onclick=()=>step(-1);
  const next=button('',nextLabel(b,c)); next.disabled=(b===65&&c===BOOKS[65].c); next.onclick=()=>step(1);
  pager.append(prev,next); page.append(pager);

  page.append(el('div','colophon','Schlachter 1951 and the King James Version are in the public domain and are bundled with this app. '+
    'Hoffnung für Alle (© Fontis/Biblica) and the New Living Translation (© Tyndale House) are copyrighted; this app never stores their text — it shows them only through their official services, with your own licence key.'));
  save('sfj.pos',pos);
}
function intro(){
  const box=el('div','intro');
  box.append(el('h2','','Two translations are ready, two need a key'));
  box.append(el('p','','The King James Version and Schlachter 1951 are out of copyright, so they live inside this app and work with no connection at all. '+
    'Hoffnung für Alle and the New Living Translation are still under copyright — their publishers lend them out through their own services, so you add a free key once and the app reads them live.'));
  const r=el('div','row');
  const a=button('pill solid','Set up HFA and NLT'); a.onclick=openSettings;
  const b=button('pill','Just read'); b.onclick=()=>{ save('sfj.seen',true); box.remove(); };
  r.append(a,b); box.append(r); return box;
}
function noteEl(k){
  const box=el('div','vnote'); box.dataset.k=k;
  const words=vnotes[k].trim().split(/\s+/);
  box.append(el('span','peek',words.slice(0,5).join(' ')+(words.length>5?' …':'')));
  box.append(el('span','full',vnotes[k]));
  const tools=el('div','tools');
  const ed=button('','Edit'); ed.onclick=e=>{ e.stopPropagation(); openNote(k); };
  const rm=button('','Delete'); rm.onclick=e=>{ e.stopPropagation(); delete vnotes[k]; save('sfj.vnotes',vnotes); box.remove(); toast('Note deleted'); };
  tools.append(ed,rm); box.append(tools);
  box.onclick=e=>{ e.stopPropagation(); box.classList.toggle('open'); };
  return box;
}
function openNote(k){
  const parts=k.split('.'); const b=+parts[0],c=+parts[1],v=+parts[2];
  sheet('Note on '+BOOKS[b].n+' '+c+':'+v,(body,close)=>{
    const quote=el('p','',plain(bundled('kjv',b,c,v)||bundled('sch',b,c,v)||''));
    quote.style.cssText='margin:0 0 .9rem;font-size:.95rem;color:var(--ink-soft);border-left:2px solid var(--accent);padding-left:.8rem';
    const ta=document.createElement('textarea'); ta.className='field'; ta.value=vnotes[k]||'';
    ta.placeholder='What is God saying here? What do you want to remember?';
    const r=el('div','row'); r.style.marginTop='.8rem';
    const ok=button('pill solid','Save note');
    ok.onclick=()=>{
      const t=ta.value.trim();
      if(t) vnotes[k]=t; else delete vnotes[k];
      save('sfj.vnotes',vnotes);
      if(typeof apiPutNote==='function') apiPutNote(b,c,v,t||null); close();
      if(view==='read') renderRead();
      toast(t?'Note saved':'Note deleted');
    };
    const cancel=button('pill','Cancel'); cancel.onclick=close;
    r.append(ok,cancel); body.append(quote,ta,r);
    setTimeout(()=>ta.focus(),30);
  });
}
function trouble(src,err){
  const box=el('div','locked');
  box.append(el('h3','',SOURCES[src].name+' is not showing'), el('p','',troubleText(err)));
  const b1=button('pill','Open settings'); b1.onclick=openSettings;
  const b2=button('pill','Hide this column');
  b2.onclick=()=>{ S.cols=S.cols.filter(x=>x!==src); if(!S.cols.length)S.cols=['kjv']; saveS(); render(); };
  const r=el('div','row'); r.append(b1,b2); box.append(r);
  const cols=el('div','cols'); cols.append(el('div'),box);
  const target=page.querySelector('.verses'); if(target) target.before(cols);
}
function prevLabel(b,c){ if(c>1) return '← '+BOOKS[b].n+' '+(c-1); if(b>0) return '← '+BOOKS[b-1].n+' '+BOOKS[b-1].c; return '←'; }
function nextLabel(b,c){ if(c<BOOKS[b].c) return BOOKS[b].n+' '+(c+1)+' →'; if(b<65) return BOOKS[b+1].n+' 1 →'; return '→'; }
function step(d){
  let b=pos.b,c=pos.c+d;
  if(c<1){ if(b===0) return; b--; c=BOOKS[b].c; }
  if(c>BOOKS[b].c){ if(b===65) return; b++; c=1; }
  go(b,c);
}
function go(b,c,v){
  pos={b:b,c:c};
  if(view!=='read'){ navigate('read'); } else { render(); }
  if(v){
    const row=page.querySelector('.v[data-v="'+v+'"]');
    if(row){ row.scrollIntoView({block:'center'}); select(row,v); }
  } else window.scrollTo({top:0});
}

/* ============ verse selection ============ */
const actionbar=document.getElementById('actionbar');
function select(row,v){
  if(sel&&sel.row===row){ clearSel(); return; }
  clearSel();
  sel={row:row,v:v,b:pos.b,c:pos.c};
  row.classList.add('sel');
  const bar=el('div','actions');
  bar.append(el('span','ref',BOOKS[pos.b].n+' '+pos.c+':'+v));
  for(const col of COLORS){
    const sw=button('swatch sw-'+col+(marks[key()]===col?' on':''));
    sw.title='Highlight '+col; sw.setAttribute('aria-label','Highlight '+col);
    sw.onclick=e=>{ e.stopPropagation(); setColor(col); };
    bar.append(sw);
  }
  const clr=button('','Clear'); clr.onclick=e=>{ e.stopPropagation(); setColor(null); };
  const nt=button('', vnotes[key()]?'Edit note':'Note'); nt.onclick=e=>{ e.stopPropagation(); openNote(key()); };
  const cp=button('','Copy'); cp.onclick=e=>{ e.stopPropagation(); copyVerse(); };
  const cl=button('','Close'); cl.onclick=e=>{ e.stopPropagation(); clearSel(); };
  bar.append(clr,nt,cp,cl);
  actionbar.textContent=''; actionbar.append(bar);
}
function key(){ return sel? sel.b+'.'+sel.c+'.'+sel.v : ''; }
function clearSel(){ if(sel&&sel.row) sel.row.classList.remove('sel'); sel=null; actionbar.textContent=''; }
function setColor(col){
  const k=key(); if(!k) return;
  const row=sel.row;
  COLORS.forEach(c=>row.classList.remove('c-'+c));
  if(col && marks[k]!==col){ marks[k]=col; row.classList.add('hl','c-'+col); }
  else { delete marks[k]; row.classList.remove('hl'); }
  save('sfj.marks',marks);
  if(typeof apiPutMark==='function') apiPutMark(sel.b,sel.c,sel.v,marks[k]||null);
  if(col&&typeof flashVerse==='function') flashVerse(row);
  actionbar.querySelectorAll('.swatch').forEach((s,i)=>s.classList.toggle('on',marks[k]===COLORS[i]));
}
function copyVerse(){
  const parts=[];
  for(const s of S.cols){
    if(SOURCES[s].kind!=='bundled') continue;
    const raw=bundled(s,sel.b,sel.c,sel.v);
    if(raw) parts.push(plain(raw)+'\n— '+BOOKS[sel.b][s==='sch'?'de':'n']+' '+sel.c+SOURCES[s].sep+sel.v+' ('+SOURCES[s].short+')');
  }
  const shown=Array.from(sel.row.querySelectorAll('.cell .t')).map(p=>p.textContent.trim());
  const text=parts.join('\n\n')||shown.filter(Boolean).join('\n\n');
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(()=>toast('Copied'),()=>toast('Copy was blocked'));
  else toast('Copy is not available here');
}
