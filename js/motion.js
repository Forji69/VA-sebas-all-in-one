"use strict";
/* ============ motion ============
   Everything here is decoration: if it fails, or the person asked for less
   movement, the app behaves exactly as before. */

const MOTION = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* Cross-fade one view into the next where the browser supports it. */
function withTransition(fn){
  if(MOTION && document.startViewTransition){
    try{ document.startViewTransition(fn); return; }catch(e){}
  }
  fn();
}

/* Called after every render: hand each list its stagger index and let the
   numbers count up. */
function afterRender(){
  if(!MOTION) return;
  const groups = ['.tiles','.stats','.entries','.mediagrid','.steps','.vlist','.week','.chords','.phrases','.loglist'];
  for(const sel of groups){
    document.querySelectorAll(sel).forEach(box => {
      let i = 0;
      for(const child of box.children){
        child.style.setProperty('--i', Math.min(i, 14));
        i++;
      }
    });
  }
  let r = 0;
  document.querySelectorAll('.remcard, .topic').forEach(node => {
    node.style.setProperty('--i', Math.min(r, 14)); r++;
  });
  countNumbers();
}

/* Numbers roll up to their value instead of appearing. */
function countNumbers(){
  document.querySelectorAll('.stat .v').forEach(node => {
    if(node.dataset.counted) return;
    node.dataset.counted = '1';
    const raw = node.textContent;
    const m = raw.match(/^(\D*?)([\d][\d'.,]*)(.*)$/);
    if(!m) return;
    const grouped = /[,']/.test(m[2]);
    const digits = m[2].replace(/[',]/g,'');
    const dot = digits.indexOf('.');
    const decimals = dot < 0 ? 0 : digits.length - dot - 1;
    const target = parseFloat(digits);
    if(!isFinite(target) || target === 0 || target > 1e9) return;
    const dur = 620, t0 = performance.now();
    const shape = v => {
      const fixed = v.toFixed(decimals);
      return m[1] + (grouped ? Number(fixed).toLocaleString(undefined,{minimumFractionDigits:decimals,maximumFractionDigits:decimals}) : fixed) + m[3];
    };
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = shape(target * eased);
      if(p < 1) requestAnimationFrame(tick);
      else node.textContent = raw;
    };
    node.textContent = shape(0);
    requestAnimationFrame(tick);
  });
}

/* The bar tightens and darkens once the page moves under it. */
function watchScroll(){
  const bar = document.querySelector('.bar');
  if(!bar) return;
  let last = null;
  const run = () => {
    const on = window.scrollY > 10;
    if(on !== last){ bar.classList.toggle('scrolled', on); last = on; }
  };
  window.addEventListener('scroll', run, {passive:true});
  run();
}

/* A short flash when a highlight colour lands on a verse. */
function flashVerse(row){
  if(!MOTION || !row) return;
  row.classList.remove('just');
  void row.offsetWidth;
  row.classList.add('just');
  setTimeout(() => row.classList.remove('just'), 560);
}
