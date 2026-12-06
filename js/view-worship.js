"use strict";
/* Musik und Lobpreis.
   Deine Wiedergabelisten als Karten, dazu eigene Links. Die eingebetteten
   Abspieler erscheinen nur in der Fassung, die du selbst auslieferst; in der
   veröffentlichten Seite öffnen die Karten den Dienst in einem neuen Reiter. */
const PLAYLISTS=[
  {name:'Worship playlist one',url:'https://open.spotify.com/playlist/6QAD0glYtRmoCuZv3Wjwga?si=3b408000c93f4e0b'},
  {name:'Worship playlist two',url:'https://open.spotify.com/playlist/5svLzB2ClXzOKkvO0lZNx5?si=ca4973a80e0140b7'}
];
function spotifyEmbed(url){
  const m=url.match(/open\.spotify\.com\/(playlist|album|track|episode|show)\/([A-Za-z0-9]+)/);
  return m? 'https://open.spotify.com/embed/'+m[1]+'/'+m[2] : null;
}
function onClaude(){
  const h=location.hostname;
  return /claude\.ai$/.test(h)||/claudeusercontent\.com$/.test(h)||/anthropic/.test(h);
}
function renderWorship(){
  page.textContent=''; page.className='narrow';
  const w=el('div','viewbody');
  const h=el('div','pagehead');
  h.append(el('h1','','Worship and music'));
  h.append(el('p','','Your playlists, plus anything else you want within reach before you pray or read.'));
  h.append(el('div','rule'));
  w.append(h);

  const saved=load('sfj.music',[]);
  const items=PLAYLISTS.concat(saved);

  if(onClaude()){
    const n=el('div','empty');
    n.append(el('h3','','Players do not run on the published page'));
    n.append(el('p','','claude.ai will not let this page embed Spotify, so the playlists open in Spotify instead. In the copy you save and run yourself, the players appear right here.'));
    w.append(n);
  }else{
    for(const p of PLAYLISTS){
      const src=spotifyEmbed(p.url);
      if(!src) continue;
      const box=el('div','embed');
      const f=document.createElement('iframe');
      f.src=src; f.loading='lazy'; f.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      f.title=p.name; box.append(f); w.append(box);
    }
  }

  const grid=el('div','mediagrid');
  for(const p of items){
    const a=document.createElement('a'); a.className='media'; a.href=p.url; a.target='_blank'; a.rel='noopener noreferrer';
    a.append(el('span','kind', p.url.includes('spotify')?'Spotify':(ytId(p.url)?'YouTube':'Link')));
    a.append(el('h3','',p.name));
    a.append(el('p','','Opens in a new tab'));
    grid.append(a);
  }
  w.append(grid);

  const add=button('pill'); add.textContent='Add a playlist or a worship video'; add.style.marginTop='1.2rem';
  add.onclick=()=>{
    sheet('Add music',(body,close)=>{
      const r1=el('div','formrow'); r1.append(el('label','','Name'));
      const n=document.createElement('input'); n.className='field'; n.placeholder='Sunday set, night worship, a single song…'; r1.append(n);
      const r2=el('div','formrow'); r2.append(el('label','','Link'));
      const u=document.createElement('input'); u.className='field'; u.placeholder='Spotify or YouTube link'; r2.append(u);
      const st=el('div','status','');
      const ok=button('pill solid','Add');
      ok.onclick=()=>{
        const url=safeURL(u.value);
        if(!url){ st.className='status bad'; st.textContent='That link needs to start with https://'; return; }
        const list=load('sfj.music',[]); list.push({name:n.value.trim()||'Untitled',url:url});
        save('sfj.music',list); close(); renderWorship(); toast('Added');
      };
      const c=button('pill','Cancel'); c.onclick=close;
      const r=el('div','row'); r.append(ok,c);
      body.append(r1,r2,r,st);
    });
  };
  w.append(add);
  if(saved.length){
    const clear=button('pill quiet','Remove the ones you added'); clear.style.marginLeft='.5rem';
    clear.onclick=()=>{ if(confirm('Remove every link you added here?')){ save('sfj.music',[]); renderWorship(); } };
    w.append(clear);
  }
  page.append(w);
}
