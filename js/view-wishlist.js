"use strict";
/* Die Wunschliste.
   Stück, Marke, Preis, Link und wie sehr du es willst, dazu die Summe dessen,
   was auf der Liste steht. Der Blick auf die Summe ist meist der Zweck. */
let fashionTab='want';
function renderFashion(){
  page.textContent=''; page.className='narrow';
  const g=goals();
  const all=load('sfj.fashion',[]);
  const w=el('div','viewbody');
  w.append(pagehead('Wishlist','Pieces you want, what they cost and where they are. Seeing the total is usually the point.'));

  const row=el('div','row'); row.style.marginTop='1.3rem';
  const add=button('pill solid','Add a piece');
  add.onclick=()=>fashionForm(null);
  row.append(add);
  w.append(row);

  const tabs=el('div','tabs');
  for(const [id,label] of [['want','Want'],['bought','Bought'],['all','Everything']]){
    const b=button('pill'+(fashionTab===id?' on':''),label);
    b.onclick=()=>{ fashionTab=id; renderFashion(); };
    tabs.append(b);
  }
  w.append(tabs);

  const shown=all.filter(x=>fashionTab==='all'?true:(fashionTab==='bought'?x.bought:!x.bought));
  const wantTotal=all.filter(x=>!x.bought).reduce((a,b)=>a+num(b.price),0);
  const boughtTotal=all.filter(x=>x.bought).reduce((a,b)=>a+num(b.price),0);
  const st=el('div','stats');
  st.append(stat('On the list',String(all.filter(x=>!x.bought).length),'pieces'));
  st.append(stat('They would cost',money(wantTotal),'all together'));
  st.append(stat('Already bought',money(boughtTotal),String(all.filter(x=>x.bought).length)+' pieces'));
  w.append(st);

  if(!shown.length){
    const e=el('div','empty');
    e.append(el('h3','','Nothing here'),el('p','','Add the piece, the shop link and what it costs. Priority high means you actually want it, not that you saw it once.'));
    w.append(e);
  }else{
    const grid=el('div','mediagrid');
    for(const it of shown.slice().sort((a,b)=>(b.prio||0)-(a.prio||0))){
      const c=el('div','media');
      c.append(el('span','kind',(it.prio===2?'Really want':(it.prio===1?'Maybe':'Someday'))+(it.cat?' — '+it.cat:'')));
      const h=el('h3');
      if(it.url){
        const a=document.createElement('a'); a.href=it.url; a.target='_blank'; a.rel='noopener noreferrer';
        a.textContent=it.name; a.style.cssText='color:inherit;text-decoration:none';
        h.append(a);
      } else h.textContent=it.name;
      c.append(h);
      c.append(el('p','',[it.brand,it.price?money(num(it.price)):null].filter(Boolean).join(' — ')));
      const t=el('div','row'); t.style.marginTop='.7rem';
      const bt=button('pill quiet',it.bought?'Move back to the list':'Mark as bought');
      bt.onclick=()=>{ it.bought=!it.bought; save('sfj.fashion',all); renderFashion(); };
      const ed=button('pill quiet','Edit'); ed.onclick=()=>fashionForm(it.id);
      const rm=button('pill quiet','Remove');
      rm.onclick=()=>{ if(confirm('Remove '+it.name+'?')){ save('sfj.fashion',all.filter(x=>x.id!==it.id)); renderFashion(); } };
      t.append(bt,ed,rm); c.append(t);
      grid.append(c);
    }
    w.append(grid);
  }
  page.append(w);
}
function fashionForm(id){
  const all=load('sfj.fashion',[]);
  const it=id?all.find(x=>x.id===id):null;
  const g=goals();
  formSheet(it?'Edit piece':'Add a piece',[
    {k:'name',label:'What it is',ph:'Wool coat, running shoes…',value:it?it.name:''},
    {k:'brand',label:'Brand or shop',value:it?it.brand:''},
    {k:'price',label:'Price in '+g.currency,type:'number',value:it?it.price:''},
    {k:'cat',label:'Category',ph:'Shoes, outerwear, suits…',value:it?it.cat:''},
    {k:'url',label:'Link',ph:'https://…',value:it?it.url:''},
    {k:'prio',label:'How much',select:[['2','Really want it'],['1','Maybe'],['0','Someday']],value:it?String(it.prio||0):'1'}
  ],vals=>{
    if(!vals.name) return 'What is it called?';
    const body={name:vals.name,brand:vals.brand,price:num(vals.price),cat:vals.cat,
      url:safeURL(vals.url)||'',prio:parseInt(vals.prio,10)||0};
    if(it) Object.assign(it,body); else all.push(Object.assign({id:uid(),bought:false},body));
    save('sfj.fashion',all); renderFashion(); return null;
  },it?'Save':'Add it');
}
VIEWS.fashion=renderFashion;
