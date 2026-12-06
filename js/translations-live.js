"use strict";
/* Die beiden lizenzierten Übersetzungen.
   Hoffnung für Alle über API.Bible, die New Living Translation über den Dienst
   von Tyndale. Beide werden nur geholt und angezeigt, nie gespeichert. Die
   Antworten kommen in unterschiedlicher Form, deshalb wandelt
   numberedToVerses() die eine Form und ein Parser die andere in dieselbe
   Struktur um. troubleText() übersetzt jeden Fehler in einen Satz, der sagt,
   was zu tun ist. */
function numberedToVerses(txt){
  const out={}; const re=/\[(\d+)\]/g; let m,last=null,idx=0;
  while((m=re.exec(txt))){ if(last!==null) out[last]=txt.slice(idx,m.index).trim(); last=+m[1]; idx=m.index+m[0].length; }
  if(last!==null) out[last]=txt.slice(idx).trim();
  return out;
}
async function fetchApiBible(b,c){
  const cfg=S.apibible;
  if(!cfg.key||!cfg.bibleId){ const e=new Error('unset'); e.kind='unset'; throw e; }
  const url='https://api.scripture.api.bible/v1/bibles/'+encodeURIComponent(cfg.bibleId)+'/chapters/'+BOOKS[b].id+'.'+c+
    '?content-type=text&include-verse-numbers=true&include-notes=false&include-titles=false&include-chapter-numbers=false';
  let r;
  try{ r=await fetch(url,{headers:{'api-key':cfg.key}}); }
  catch(err){ const e=new Error('network'); e.kind='network'; throw e; }
  if(!r.ok){ const e=new Error('http'); e.kind='http'; e.status=r.status; throw e; }
  const j=await r.json();
  return numberedToVerses(String(j.data&&j.data.content||''));
}
async function fetchNLT(b,c){
  const cfg=S.nltcfg;
  if(!cfg.key){ const e=new Error('unset'); e.kind='unset'; throw e; }
  const url='https://api.nlt.to/api/passages?ref='+encodeURIComponent(BOOKS[b].nlt+'.'+c)+'&version=NLT&key='+encodeURIComponent(cfg.key);
  let r;
  try{ r=await fetch(url); }catch(err){ const e=new Error('network'); e.kind='network'; throw e; }
  if(!r.ok){ const e=new Error('http'); e.kind='http'; e.status=r.status; throw e; }
  const html=await r.text();
  const doc=new DOMParser().parseFromString(html,'text/html');
  const out={};
  doc.querySelectorAll('.verse_export').forEach(node=>{
    const n=node.getAttribute('data-vn'); if(!n) return;
    const clone=node.cloneNode(true);
    clone.querySelectorAll('.vn,.cw,.cw_chapter,.a-tn,.tn,.tn-ref,.subhead').forEach(x=>x.remove());
    const t=clone.textContent.replace(/\s+/g,' ').trim();
    if(t) out[+n]=(out[+n]?out[+n]+' ':'')+t;
  });
  if(!Object.keys(out).length){ const e=new Error('parse'); e.kind='parse'; throw e; }
  return out;
}
function loadLive(src,b,c){
  const k=src+':'+b+':'+c;
  if(liveCache.has(k)) return liveCache.get(k);
  const p=(SOURCES[src].kind==='nlt'?fetchNLT(b,c):fetchApiBible(b,c))
    .then(v=>({ok:true,verses:v}))
    .catch(err=>{ liveCache.delete(k); return {ok:false,err:err}; });
  liveCache.set(k,p); return p;
}
function troubleText(err){
  if(!err) return 'Could not load this chapter.';
  if(err.kind==='unset') return 'Not set up yet — add your key in Settings.';
  if(err.kind==='network') return onClaude()
    ? 'The browser blocked the request. Pages published on claude.ai cannot call outside services. Open Settings, save the app file, and run it from your own computer or server.'
    : 'Could not reach the service. Check your connection, and that the page is served over http(s) rather than opened as a bare file.';
  if(err.kind==='http'&&(err.status===401||err.status===403)) return 'The service rejected the key (HTTP '+err.status+'). Check it in Settings.';
  if(err.kind==='http'&&err.status===404) return 'Nothing found for this chapter — check the Bible ID in Settings.';
  if(err.kind==='http'&&err.status===429) return 'Rate limit reached. Wait a moment and try again.';
  if(err.kind==='http') return 'The service answered with HTTP '+err.status+'.';
  if(err.kind==='parse') return 'The answer arrived in a shape this app could not read.';
  return 'Could not load this chapter.';
}
