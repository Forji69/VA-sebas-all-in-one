"use strict";
/* Das Bücherregal.
   Hält Titel, Autor und den Link auf die Stelle, an der du das Buch
   rechtmässig hast, dazu den Lesestand. Die Bücher selbst liegen nicht in der
   App; das wäre fremdes Urheberrecht. */
function renderBooks(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  const h=el('div','pagehead');
  h.append(el('h1','','Books'));
  h.append(el('p','','A shelf for the Dag Heward-Mills books you are reading, and anything else worth keeping. His books are under copyright, so this app does not hold their text — it holds your links to where you legally have them, and opens them in one tap.'));
  h.append(el('div','rule'));
  w.append(h);

  const note=el('div','empty');
  note.append(el('h3','','Where to get them'));
  note.append(el('p','','Dag Heward-Mills publishes a large part of his library for free on his own site, and the rest is on the usual stores. Download or buy there, then paste the link — or the path to the file on your own device — into the shelf below.'));
  const site=document.createElement('a');
  site.className='pill'; site.href='https://daghewardmills.org'; site.target='_blank'; site.rel='noopener noreferrer';
  site.textContent='daghewardmills.org'; site.style.textDecoration='none';
  note.append(site);
  w.append(note);

  const shelf=load('sfj.books',[]);
  if(shelf.length){
    const grid=el('div','mediagrid');
    for(const bk of shelf){
      const card=el('div','media');
      card.append(el('span','kind',bk.status==='read'?'Read':(bk.status==='reading'?'Reading now':'Want to read')));
      const a=document.createElement('a'); a.href=bk.url; a.target='_blank'; a.rel='noopener noreferrer';
      a.textContent=bk.title; a.style.cssText='color:inherit;text-decoration:none;font-size:1.05rem';
      const t=el('h3'); t.append(a); card.append(t);
      if(bk.who) card.append(el('p','',bk.who));
      const tools=el('div','row'); tools.style.marginTop='.7rem';
      const nx=button('pill quiet', bk.status==='want'?'Start reading':(bk.status==='reading'?'Mark read':'Back to the pile'));
      nx.onclick=()=>{ bk.status=bk.status==='want'?'reading':(bk.status==='reading'?'read':'want'); save('sfj.books',shelf); renderBooks(); };
      const rm=button('pill quiet','Remove');
      rm.onclick=()=>{ if(confirm('Remove '+bk.title+'?')){ save('sfj.books',shelf.filter(x=>x.id!==bk.id)); renderBooks(); } };
      tools.append(nx,rm); card.append(tools);
      grid.append(card);
    }
    w.append(grid);
  }
  const add=button('pill solid','Add a book'); add.style.marginTop='1.3rem';
  add.onclick=()=>{
    sheet('Add a book',(body,close)=>{
      const f={};
      for(const [k,label,ph] of [['title','Title','Which book?'],['who','Author','Dag Heward-Mills'],['url','Link to your copy','https://…']]){
        const r=el('div','formrow'); r.append(el('label','',label));
        const i=document.createElement('input'); i.className='field'; i.placeholder=ph; r.append(i); f[k]=i; body.append(r);
      }
      const st=el('div','status','');
      const ok=button('pill solid','Put it on the shelf');
      ok.onclick=()=>{
        const title=f.title.value.trim();
        if(!title){ st.className='status bad'; st.textContent='Give it a title first.'; return; }
        const url=safeURL(f.url.value)||'https://daghewardmills.org';
        const list=load('sfj.books',[]);
        list.push({id:uid(),title:title,who:f.who.value.trim()||'Dag Heward-Mills',url:url,status:'want'});
        save('sfj.books',list); close(); renderBooks(); toast('On the shelf');
      };
      const c=button('pill','Cancel'); c.onclick=close;
      const r=el('div','row'); r.append(ok,c); body.append(r,st);
    });
  };
  w.append(add);
  page.append(w);
}
