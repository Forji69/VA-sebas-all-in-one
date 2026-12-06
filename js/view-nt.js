"use strict";
/* Die Einstiegsseite zum Neuen Testament.
   Ein eigener Text über die Herrlichkeit Gottes in Christus, dazu die 27
   Bücher nach Gruppen geordnet, damit man direkt hineinspringen kann. */
const NT_GROUPS=[
  ['The four Gospels',39,42],['The church begins',43,43],['Letters of Paul',44,56],
  ['Letters to all believers',57,64],['What happens in the end',65,65]
];
function renderNT(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody nt-open');
  w.append(el('p','kicker','Matthew to Revelation, 27 books'));
  w.append(el('h1','','The New Testament'));
  w.append(el('p','lede','Everything in the first thirty-nine books leans forward, waiting. Here the waiting ends. God does not send another prophet with another message about himself — he comes himself, in a body, into a real town, under a real government, and lets people touch him.'));
  w.append(el('p','','That is the glory this half of the book is about. Not glory as distance and brightness, but glory as nearness: God so certain of who he is that he can be born in a feeding trough, work with his hands for thirty years, wash the feet of men who would run from him that same week, and die between two criminals — and none of it makes him less God. It makes him visible.'));
  const q=document.createElement('blockquote');
  q.textContent='And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.';
  const cite=document.createElement('cite'); cite.textContent='John 1:14, King James Version'; q.append(cite);
  w.append(q);
  w.append(el('p','','So read these books for him first. The Gospels show you what he is like. Acts shows what he kept doing after he left, through very ordinary people filled with his Spirit. The letters show how that life works out in churches, marriages, money, suffering and Monday mornings. Revelation shows where the whole thing is going: every knee bowing, every tear wiped, the Lamb in the middle of the throne.'));
  w.append(el('p','','None of it is information to collect. It is a person to know. Read slowly, mark what strikes you, and let him have the last word rather than your commentary.'));
  const q2=document.createElement('blockquote');
  q2.textContent='For God, who commanded the light to shine out of darkness, hath shined in our hearts, to give the light of the knowledge of the glory of God in the face of Jesus Christ.';
  const cite2=document.createElement('cite'); cite2.textContent='2 Corinthians 4:6, King James Version'; q2.append(cite2);
  w.append(q2);

  const r=el('div','row'); r.style.margin='1.8rem 0 .5rem';
  const b1=button('pill solid','Begin at Matthew 1'); b1.onclick=()=>go(39,1);
  const b2=button('pill','Open John 1'); b2.onclick=()=>go(42,1);
  const b3=button('pill','Continue where you left off'); b3.onclick=()=>go(pos.b,pos.c);
  r.append(b1,b2,b3); w.append(r);

  for(const [label,from,to] of NT_GROUPS){
    w.append(el('div','ntsection',label));
    const g=el('div','shelfgrid');
    for(let i=from;i<=to;i++){
      const btn=button('');
      btn.append(document.createTextNode(BOOKS[i].n));
      btn.append(el('em','',BOOKS[i].de+', '+BOOKS[i].c+' chapter'+(BOOKS[i].c>1?'s':'')));
      btn.onclick=()=>go(i,1);
      g.append(btn);
    }
    w.append(g);
  }
  page.append(w);
}
