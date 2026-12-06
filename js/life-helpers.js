"use strict";
/* Werkzeug für alle Tracker.
   Datumsrechnung (dayKey, weekStart, addDays), Zahlen und Geld, die
   Zielwerte aus goals(), das Formularfenster formSheet() sowie die
   Zeichenfunktionen: svgBars() für Balken mit Ziellinien, svgSpark() für den
   Verlauf. Alles von Hand gezeichnetes SVG, ohne Diagrammbibliothek. */
function dayKey(d){ d=d||new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function fromKey(k){ const p=String(k).split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); }
function addDays(d,n){ const x=new Date(d.getTime()); x.setDate(x.getDate()+n); return x; }
function weekStart(d){ const x=new Date(d.getTime()); const w=(x.getDay()+6)%7; x.setDate(x.getDate()-w); x.setHours(0,0,0,0); return x; }
function dayShort(d){ return ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][(d.getDay()+6)%7]; }
function dayLong(d){ return ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][(d.getDay()+6)%7]; }
function num(v){ const n=parseFloat(String(v).replace(',','.')); return isNaN(n)?0:n; }
function money(n){ const g=goals(); return (Math.round(n*100)/100).toLocaleString(undefined,{maximumFractionDigits:2})+' '+g.currency; }
function goals(){
  return Object.assign({kcalGain:2800,kcalLose:2400,protein:150,water:2500,steps:10000,currency:'CHF'},load('sfj.goals',{}));
}
function pagehead(title,lead){
  const h=el('div','pagehead');
  h.append(el('h1','',title));
  if(lead) h.append(el('p','',lead));
  h.append(el('div','rule'));
  return h;
}
function stat(label,value,sub,tone){
  const s=el('div','stat'+(tone?' '+tone:''));
  s.append(el('div','k',label),el('div','v',value));
  if(sub) s.append(el('div','s',sub));
  return s;
}
function formSheet(title,fields,onSave,label){
  sheet(title,(body,close)=>{
    const inputs={};
    for(const f of fields){
      const r=el('div','formrow');
      if(f.label) r.append(el('label','',f.label));
      let i;
      if(f.area) i=document.createElement('textarea');
      else if(f.select){
        i=document.createElement('select');
        for(const o of f.select){ const op=document.createElement('option'); op.value=o[0]; op.textContent=o[1]; i.append(op); }
      } else {
        i=document.createElement('input');
        i.type=f.type||'text';
        if(f.type==='number'){ i.inputMode='decimal'; i.step=f.step||'any'; }
      }
      i.className='field';
      if(f.ph) i.placeholder=f.ph;
      if(f.value!==undefined&&f.value!==null) i.value=f.value;
      if(f.list&&f.list.length){
        const dl=document.createElement('datalist'); dl.id='dl-'+f.k+'-'+uid();
        for(const o of f.list){ const op=document.createElement('option'); op.value=o; dl.append(op); }
        i.setAttribute('list',dl.id); r.append(dl);
      }
      r.append(i); inputs[f.k]=i; body.append(r);
    }
    const st=el('div','status','');
    const ok=button('pill solid',label||'Save');
    ok.onclick=()=>{
      const vals={}; for(const k in inputs) vals[k]=String(inputs[k].value).trim();
      const err=onSave(vals);
      if(err){ st.className='status bad'; st.textContent=err; } else close();
    };
    const c=button('pill','Cancel'); c.onclick=close;
    const r=el('div','row'); r.append(ok,c); body.append(r,st);
    const first=body.querySelector('input,textarea,select'); if(first) setTimeout(()=>first.focus(),40);
  });
}
function svgNS(tag,attrs){
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const k in attrs) e.setAttribute(k,attrs[k]);
  return e;
}
function svgBars(items,opts){
  opts=opts||{};
  const W=700,H=opts.height||190,padL=34,padB=22,padT=12;
  const box=el('div','chartbox');
  const svg=svgNS('svg',{viewBox:'0 0 '+W+' '+H,role:'img'});
  svg.setAttribute('aria-label',opts.label||'chart');
  const max=Math.max(opts.max||0,...items.map(i=>i.value),1);
  const bw=(W-padL-8)/items.length;
  (opts.lines||[]).forEach(ln=>{
    if(ln.at>max) return;
    const y=padT+(H-padT-padB)*(1-ln.at/max);
    const l=svgNS('line',{x1:padL,x2:W-4,y1:y,y2:y,'stroke-dasharray':'4 4'});
    l.style.stroke=ln.color||'var(--stroke)'; l.style.strokeWidth='1';
    svg.append(l);
    const t=svgNS('text',{x:padL-4,y:y+3,'text-anchor':'end'});
    t.style.cssText='font:500 9px var(--sans);fill:'+(ln.color||'var(--ink-soft)');
    t.textContent=ln.label; svg.append(t);
  });
  items.forEach((it,i)=>{
    const h=(H-padT-padB)*(it.value/max);
    const x=padL+i*bw+bw*0.16, w=bw*0.68;
    const r=svgNS('rect',{x:x,y:H-padB-h,width:w,height:Math.max(h,it.value>0?2:0),rx:3});
    r.style.setProperty('--i',i);
    r.style.fill=it.color||'var(--accent)';
    if(it.faint) r.style.opacity='.35';
    svg.append(r);
    const t=svgNS('text',{x:x+w/2,y:H-padB+13,'text-anchor':'middle'});
    t.style.cssText='font:400 9px var(--sans);fill:var(--ink-soft)';
    t.textContent=it.label; svg.append(t);
    if(it.value>0&&opts.showValues!==false){
      const v=svgNS('text',{x:x+w/2,y:H-padB-h-4,'text-anchor':'middle'});
      v.style.cssText='font:500 9px var(--sans);fill:var(--ink-soft)';
      v.textContent=Math.round(it.value); svg.append(v);
    }
  });
  box.append(svg);
  return box;
}
function svgSpark(values,opts){
  opts=opts||{};
  const W=240,H=46;
  const box=el('span','spark');
  if(values.length<2) return box;
  const svg=svgNS('svg',{viewBox:'0 0 '+W+' '+H});
  const mn=Math.min(...values),mx=Math.max(...values),rg=(mx-mn)||1;
  const pts=values.map((v,i)=>[4+i*((W-8)/(values.length-1)), H-6-((v-mn)/rg)*(H-14)]);
  const p=svgNS('path',{d:'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L'),fill:'none',pathLength:'1'});
  p.style.cssText='stroke:var(--accent);stroke-width:2;stroke-linejoin:round;stroke-linecap:round';
  svg.append(p);
  const last=pts[pts.length-1];
  const c=svgNS('circle',{cx:last[0],cy:last[1],r:3}); c.style.fill='var(--c-yellow)';
  svg.append(c); box.append(svg);
  return box;
}
function toolRow(){ const t=el('div','tools'); return t; }
