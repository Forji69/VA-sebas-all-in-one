"use strict";
/* ===================== Rechner ===================== */

let calcTape = [];

/* Ein kleiner Auswerter statt eval(): nur Zahlen, Klammern, + - * / % ^.
   eval() würde hier beliebigen Code ausführen — in einer App, in der man
   Text eintippt, will man das nicht, auch nicht bei sich selbst. */
function calcEval(input){
  const src = String(input).replace(/,/g, '.').replace(/\s+/g, '');
  if(!src) return null;
  if(!/^[0-9.+\-*/%^()]+$/.test(src)) throw new Error('Nur Zahlen und + - * / % ^ ( )');

  let i = 0;
  const peek = () => src[i];
  const eat = (ch) => { if(src[i] === ch){ i++; return true; } return false; };

  function number(){
    let start = i;
    while(i < src.length && /[0-9.]/.test(src[i])) i++;
    if(start === i) throw new Error('Zahl erwartet');
    const v = parseFloat(src.slice(start, i));
    if(isNaN(v)) throw new Error('Zahl unlesbar');
    return v;
  }
  function factor(){
    if(eat('(')){
      const v = expr();
      if(!eat(')')) throw new Error('Klammer nicht geschlossen');
      return v;
    }
    if(eat('-')) return -factor();
    if(eat('+')) return factor();
    return number();
  }
  function power(){
    const base = factor();
    if(eat('^')) return Math.pow(base, power());
    return base;
  }
  function term(){
    let v = power();
    for(;;){
      if(eat('*')) v *= power();
      else if(eat('/')){
        const d = power();
        if(d === 0) throw new Error('Durch null geteilt');
        v /= d;
      }
      else if(eat('%')){
        const d = power();
        if(d === 0) throw new Error('Durch null geteilt');
        v %= d;
      }
      else return v;
    }
  }
  function expr(){
    let v = term();
    for(;;){
      if(eat('+')) v += term();
      else if(eat('-')) v -= term();
      else return v;
    }
  }
  const out = expr();
  if(i < src.length) throw new Error('Unerwartetes Zeichen bei «' + src.slice(i) + '»');
  if(!isFinite(out)) throw new Error('Ergebnis zu gross');
  return out;
}

function calcFormat(n){
  const r = Math.round(n * 1e10) / 1e10;
  return r.toLocaleString(undefined, {maximumFractionDigits: 10});
}

function renderCalc(){
  page.textContent = ''; page.className = 'narrow';
  const g = goals();
  const w = el('div', 'viewbody');
  w.append(pagehead('Rechner', 'Tippen, Enter drücken, fertig. Darunter die Umrechnungen, die in dieser App ohnehin dauernd vorkommen.'));

  /* --- Rechenfeld --- */
  const box = el('div', 'card'); box.style.marginTop = '1.3rem';
  const line = el('div', 'quickadd');
  const input = document.createElement('input');
  input.className = 'field'; input.placeholder = 'z. B. (120 + 45) * 3';
  input.setAttribute('inputmode', 'text');
  const go = button('pill solid', 'Rechnen');
  line.append(input, go);
  const out = el('div', 'calcout', '0');
  const err = el('div', 'status', '');
  box.append(line, out, err);

  const run = () => {
    err.className = 'status'; err.textContent = '';
    try{
      const v = calcEval(input.value);
      if(v === null) return;
      out.textContent = calcFormat(v);
      calcTape.unshift({q: input.value.trim(), a: calcFormat(v)});
      calcTape = calcTape.slice(0, 12);
      drawTape();
    }catch(e){
      err.className = 'status bad'; err.textContent = e.message;
    }
  };
  go.onclick = run;
  input.addEventListener('keydown', e => { if(e.key === 'Enter') run(); });
  w.append(box);

  const tape = el('div', 'loglist');
  function drawTape(){
    tape.textContent = '';
    for(const row of calcTape){
      const r = el('div', 'logrow');
      r.append(el('span', 'n', row.q), el('span', 'v', '= ' + row.a));
      const again = button('x', 'Nochmal');
      again.onclick = () => { input.value = row.q; input.focus(); };
      r.append(again); tape.append(r);
    }
  }
  drawTape();
  w.append(tape);

  /* --- Umrechnungen --- */
  w.append(el('div', 'ntsection', 'Umrechnen'));
  const conv = [
    {t: 'Kilogramm und Pfund', from: 'kg', to: 'lb', f: v => v * 2.2046226},
    {t: 'Kilometer und Meilen', from: 'km', to: 'mi', f: v => v * 0.6213712},
    {t: 'Zentimeter und Zoll', from: 'cm', to: 'in', f: v => v / 2.54},
    {t: 'Celsius und Fahrenheit', from: '°C', to: '°F', f: v => v * 9 / 5 + 32},
    {t: 'Milliliter und Tassen', from: 'ml', to: 'Tassen', f: v => v / 240}
  ];
  const grid = el('div', 'mediagrid');
  for(const c of conv){
    const card = el('div', 'media');
    card.append(el('span', 'kind', c.t));
    const row = el('div', 'quickadd');
    const a = document.createElement('input');
    a.className = 'field'; a.type = 'number'; a.inputMode = 'decimal'; a.placeholder = c.from;
    const b = document.createElement('input');
    b.className = 'field'; b.placeholder = c.to; b.readOnly = true;
    a.addEventListener('input', () => {
      const v = parseFloat(String(a.value).replace(',', '.'));
      b.value = isNaN(v) ? '' : calcFormat(c.f(v));
    });
    row.append(a, b); card.append(row); grid.append(card);
  }
  w.append(grid);

  /* --- Rechner, die zu dieser App gehören --- */
  w.append(el('div', 'ntsection', 'Für diese App'));

  const macro = el('div', 'card');
  macro.append(el('h3', '', 'Kalorien aus Nährwerten'));
  macro.append(el('p', 'text', 'Eiweiss und Kohlenhydrate je 4 kcal pro Gramm, Fett 9 kcal pro Gramm.'));
  const mrow = el('div', 'quickadd');
  const [pI, kI, fI] = ['Eiweiss g', 'Kohlenhydrate g', 'Fett g'].map(ph => {
    const x = document.createElement('input');
    x.className = 'field'; x.type = 'number'; x.inputMode = 'decimal'; x.placeholder = ph;
    return x;
  });
  const mout = el('div', 'status', '');
  const mrun = () => {
    const p = num(pI.value), k = num(kI.value), f = num(fI.value);
    const kcal = p * 4 + k * 4 + f * 9;
    if(!kcal){ mout.className = 'status'; mout.textContent = ''; return; }
    mout.className = 'status good';
    mout.textContent = Math.round(kcal) + ' kcal, davon ' + Math.round(p) + ' g Eiweiss. '
      + (kcal <= g.kcalLose ? 'Als Tagessumme wäre das im Abnehmbereich.'
        : kcal >= g.kcalGain ? 'Als Tagessumme wäre das im Zunehmbereich.' : '');
  };
  [pI, kI, fI].forEach(x => x.addEventListener('input', mrun));
  mrow.append(pI, kI, fI);
  macro.append(mrow, mout);
  w.append(macro);

  const pos = el('div', 'card'); pos.style.marginTop = '.7rem';
  pos.append(el('h3', '', 'Positionsgrösse'));
  pos.append(el('p', 'text', 'Wie viele Einheiten darfst du kaufen, damit der Verlust am Stopp innerhalb deiner Grenze bleibt?'));
  const prow = el('div', 'quickadd');
  const [accI, riskI, enI, spI] = [
    ['Konto ' + g.currency, 'number'], ['Risiko %', 'number'],
    ['Einstieg', 'number'], ['Stopp', 'number']
  ].map(([ph, t]) => {
    const x = document.createElement('input');
    x.className = 'field'; x.type = t; x.inputMode = 'decimal'; x.placeholder = ph;
    return x;
  });
  const pout = el('div', 'status', '');
  const prun = () => {
    const a = num(accI.value), r = num(riskI.value), e = num(enI.value), s = num(spI.value);
    const per = Math.abs(e - s);
    if(!a || !r || !e || !s || !per){ pout.className = 'status'; pout.textContent = ''; return; }
    const lose = a * r / 100;
    pout.className = 'status good';
    pout.textContent = (lose / per).toFixed(2) + ' Einheiten. Am Stopp verlierst du '
      + money(lose) + ', nicht mehr.';
  };
  [accI, riskI, enI, spI].forEach(x => x.addEventListener('input', prun));
  prow.append(accI, riskI, enI, spI);
  pos.append(prow, pout);
  w.append(pos);

  page.append(w);
  setTimeout(() => input.focus(), 60);
}
VIEWS.calc = renderCalc;
