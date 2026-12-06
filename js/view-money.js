"use strict";
/* Übungsdepot und Ausgaben.
   Das Depot rechnet Gewinn und Verlust aus Richtung, Einstieg, Ausstieg und
   Stückzahl und daraus Trefferquote und Durchschnitte. Daneben die Ausgaben
   nach Kategorie und Monat. Beides ist Aufzeichnung und Übung, keine Beratung. */
const TRADE_LESSONS=[
  {t:'Paper first, and for longer than feels necessary',
   d:'A paper account proves whether your idea survives contact with a moving price. Run at least fifty paper trades with the same rules before a single franc is at risk. Most ideas die here, which is the cheapest place for them to die.'},
  {t:'Position size is the only thing you truly control',
   d:'You cannot control where price goes. You can control how much you lose when it goes the wrong way. Fix a maximum loss per trade — often one percent of the account — and let that decide the size. The calculator below does the arithmetic.'},
  {t:'Every trade needs an exit before it needs an entry',
   d:'Write down the price at which your idea is proven wrong before you enter. If you cannot name it, you do not have a trade, you have a hope.'},
  {t:'Write the reason down, then grade yourself on the reason',
   d:'A winning trade taken against your own rules is a loss with a delay. Grade each trade on whether you followed the plan, separately from whether it made money.'},
  {t:'Costs and taxes are part of the result',
   d:'Spread, commission, currency conversion and, in Switzerland, your own tax situation all eat the edge. A strategy that wins before costs and loses after them is a losing strategy.'},
  {t:'Trading and investing are different jobs',
   d:'Owning a broad index fund for thirty years and taking a two-day position in a single stock are not the same activity. Most people who build wealth do the first and mistake the second for a shortcut.'},
  {t:'Nobody here is your adviser',
   d:'This page is a place to practise and keep records. It is not financial advice, and a paper profit is not evidence that the next one will work.'}
];
let moneyTab='trades';
function renderMoney(){
  page.textContent=''; page.className='narrow';
  const g=goals();
  const w=el('div','viewbody');
  w.append(pagehead('Money and trading','Paper trades to learn on, a record of where your money actually goes, and the rules worth knowing before either. Nothing here is financial advice.'));

  const tabs=el('div','tabs'); tabs.style.marginTop='1.3rem';
  for(const [id,label] of [['trades','Paper trades'],['spend','Spending'],['learn','The rules']]){
    const b=button('pill'+(moneyTab===id?' on':''),label);
    b.onclick=()=>{ moneyTab=id; renderMoney(); };
    tabs.append(b);
  }
  w.append(tabs);

  if(moneyTab==='trades') moneyTrades(w,g);
  else if(moneyTab==='spend') moneySpend(w,g);
  else moneyLearn(w,g);
  page.append(w);
}
function tradePL(t){
  if(t.exit===''||t.exit===undefined||t.exit===null) return null;
  const dir=t.dir==='short'?-1:1;
  return (num(t.exit)-num(t.entry))*num(t.size)*dir;
}
function moneyTrades(w,g){
  const all=load('sfj.trades',[]);
  const add=button('pill solid','New paper trade'); add.style.margin='1rem 0 .3rem';
  add.onclick=()=>tradeForm(null);
  w.append(add);

  const closed=all.filter(t=>tradePL(t)!==null);
  const wins=closed.filter(t=>tradePL(t)>0);
  const losses=closed.filter(t=>tradePL(t)<0);
  const total=closed.reduce((a,b)=>a+tradePL(b),0);
  const st=el('div','stats');
  st.append(stat('Open',String(all.length-closed.length),'trades running'));
  st.append(stat('Closed',String(closed.length),closed.length?Math.round(wins.length/closed.length*100)+'% of them won':'none yet'));
  st.append(stat('Paper result',money(total),'across all closed trades',total>=0?'good':'warn'));
  if(wins.length) st.append(stat('Average win',money(wins.reduce((a,b)=>a+tradePL(b),0)/wins.length),''));
  if(losses.length) st.append(stat('Average loss',money(losses.reduce((a,b)=>a+tradePL(b),0)/losses.length),''));
  w.append(st);

  if(!all.length){
    const e=el('div','empty');
    e.append(el('h3','','No trades yet'),el('p','','Write the idea down before you take it: what you are buying, where you get out if you are wrong, and why you think it moves.'));
    w.append(e);
  }else{
    const list=el('div','entries');
    for(const t of all.slice().sort((a,b)=>String(b.day).localeCompare(String(a.day)))){
      const pl=tradePL(t);
      const c=el('div','card');
      c.append(el('h3','',(t.symbol||'?').toUpperCase()+' — '+(t.dir==='short'?'short':'long')));
      const m=el('div','meta');
      m.append(el('span','',fmtDate(fromKey(t.day).getTime())));
      m.append(el('span','','in at '+t.entry));
      if(t.stop) m.append(el('span','','out if '+t.stop));
      m.append(el('span','',t.size+' units'));
      if(pl!==null){ const s=el('span',''); s.textContent=(pl>=0?'+':'')+money(pl); s.style.color=pl>=0?'var(--accent)':'var(--danger)'; m.append(s); }
      else m.append(el('span','','still open'));
      c.append(m);
      if(t.thesis) c.append(el('p','text',t.thesis));
      const tools=toolRow();
      if(pl===null){
        const cl=button('','Close it');
        cl.onclick=()=>{
          formSheet('Close '+(t.symbol||'').toUpperCase(),[{k:'exit',label:'Exit price',type:'number'},{k:'lesson',label:'What you learned',area:true,value:t.lesson||''}],vals=>{
            if(!vals.exit) return 'Put in the price you got out at.';
            t.exit=num(vals.exit); t.lesson=vals.lesson;
            save('sfj.trades',all); renderMoney(); return null;
          },'Close trade');
        };
        tools.append(cl);
      }
      const ed=button('','Edit'); ed.onclick=()=>tradeForm(t.id);
      const rm=button('del','Delete');
      rm.onclick=()=>{ if(confirm('Delete this trade?')){ save('sfj.trades',all.filter(x=>x.id!==t.id)); renderMoney(); } };
      tools.append(ed,rm); c.append(tools);
      if(t.lesson) c.append(el('p','text',t.lesson));
      list.append(c);
    }
    w.append(list);
  }
}
function tradeForm(id){
  const all=load('sfj.trades',[]);
  const t=id?all.find(x=>x.id===id):null;
  formSheet(t?'Edit trade':'New paper trade',[
    {k:'symbol',label:'What',ph:'AAPL, BTC, SMI…',value:t?t.symbol:''},
    {k:'dir',label:'Direction',select:[['long','Long — you think it goes up'],['short','Short — you think it goes down']],value:t?t.dir:'long'},
    {k:'entry',label:'Entry price',type:'number',value:t?t.entry:''},
    {k:'stop',label:'Where you are wrong (stop)',type:'number',value:t?t.stop:''},
    {k:'size',label:'Size in units',type:'number',value:t?t.size:''},
    {k:'day',label:'Date',type:'date',value:t?t.day:dayKey()},
    {k:'thesis',label:'Why you are taking it',area:true,value:t?t.thesis:''}
  ],vals=>{
    if(!vals.symbol) return 'What are you trading?';
    if(!num(vals.entry)) return 'An entry price, please.';
    const body={symbol:vals.symbol,dir:vals.dir,entry:num(vals.entry),stop:num(vals.stop)||'',
      size:num(vals.size)||1,day:vals.day||dayKey(),thesis:vals.thesis};
    if(t) Object.assign(t,body); else all.push(Object.assign({id:uid(),exit:null,lesson:''},body));
    save('sfj.trades',all); renderMoney(); return null;
  },t?'Save':'Open the trade');
}
function moneySpend(w,g){
  const all=load('sfj.spend',[]);
  const add=button('pill solid','Add an expense'); add.style.margin='1rem 0 .3rem';
  const cats=Array.from(new Set(all.map(x=>x.cat).filter(Boolean)));
  add.onclick=()=>{
    formSheet('Add an expense',[
      {k:'amount',label:'Amount in '+g.currency,type:'number',ph:'24.50'},
      {k:'cat',label:'Category',ph:'Food, transport, giving, clothes…',list:cats.length?cats:['Food','Transport','Giving','Clothes','Phone','Going out','Gym']},
      {k:'note',label:'What for'},
      {k:'day',label:'Date',type:'date',value:dayKey()}
    ],vals=>{
      if(!num(vals.amount)) return 'How much was it?';
      all.push({id:uid(),amount:num(vals.amount),cat:vals.cat||'Other',note:vals.note,day:vals.day||dayKey()});
      save('sfj.spend',all); renderMoney(); return null;
    },'Add');
  };
  w.append(add);

  const now=new Date();
  const thisMonth=all.filter(x=>fromKey(x.day).getMonth()===now.getMonth()&&fromKey(x.day).getFullYear()===now.getFullYear());
  const lastM=new Date(now.getFullYear(),now.getMonth()-1,1);
  const lastMonth=all.filter(x=>fromKey(x.day).getMonth()===lastM.getMonth()&&fromKey(x.day).getFullYear()===lastM.getFullYear());
  const sum=a=>a.reduce((x,y)=>x+num(y.amount),0);
  const st=el('div','stats');
  st.append(stat('This month',money(sum(thisMonth)),thisMonth.length+' entries'));
  st.append(stat('Last month',money(sum(lastMonth)),lastMonth.length+' entries'));
  const wk=weekStart(now);
  st.append(stat('This week',money(sum(all.filter(x=>fromKey(x.day)>=wk))),''));
  w.append(st);

  const byCat={};
  for(const e of thisMonth) byCat[e.cat||'Other']=(byCat[e.cat||'Other']||0)+num(e.amount);
  const cats2=Object.keys(byCat).sort((a,b)=>byCat[b]-byCat[a]);
  if(cats2.length){
    w.append(svgBars(cats2.map(c=>({label:c.slice(0,8),value:byCat[c]})),{label:'Spending by category this month',height:170}));
  }
  if(all.length){
    const list=el('div','loglist');
    for(const e of all.slice().sort((a,b)=>String(b.day).localeCompare(String(a.day))).slice(0,30)){
      const r=el('div','logrow');
      r.append(el('span','n',(e.cat||'Other')+(e.note?' — '+e.note:'')));
      r.append(el('span','v',money(num(e.amount))+', '+fmtDate(fromKey(e.day).getTime())));
      const x=button('x','Remove');
      x.onclick=()=>{ save('sfj.spend',all.filter(i=>i.id!==e.id)); renderMoney(); };
      r.append(x); list.append(r);
    }
    w.append(list);
  }else{
    const e=el('div','empty');
    e.append(el('h3','','Nothing recorded yet'),el('p','','Two weeks of honest entries tells you more about your money than any budget you write in advance.'));
    w.append(e);
  }
}
function moneyLearn(w,g){
  const calc=el('div','card'); calc.style.marginTop='1rem';
  calc.append(el('h3','','How big should the position be?'));
  calc.append(el('p','text','Put in the account size, how much of it you are willing to lose on this one trade, and the two prices. It tells you the size that keeps the loss inside your limit.'));
  const q=el('div','quickadd');
  const acc=document.createElement('input'); acc.className='field'; acc.type='number'; acc.placeholder='account, e.g. 5000';
  const risk=document.createElement('input'); risk.className='field'; risk.type='number'; risk.placeholder='risk %, e.g. 1';
  const en=document.createElement('input'); en.className='field'; en.type='number'; en.placeholder='entry';
  const sp=document.createElement('input'); sp.className='field'; sp.type='number'; sp.placeholder='stop';
  const out=el('div','status','');
  const run=()=>{
    const a=num(acc.value), r=num(risk.value), e=num(en.value), s=num(sp.value);
    const per=Math.abs(e-s);
    if(!a||!r||!e||!s||!per){ out.className='status'; out.textContent='Fill in all four.'; return; }
    const lose=a*r/100;
    out.className='status good';
    out.textContent='Risking '+money(lose)+' at '+per.toFixed(2)+' per unit means '+(lose/per).toFixed(2)+' units. If the stop is hit you lose '+money(lose)+', not more.';
  };
  [acc,risk,en,sp].forEach(i=>i.addEventListener('input',run));
  q.append(acc,risk,en,sp); calc.append(q,out);
  w.append(calc);

  w.append(el('div','ntsection','Seven things to settle before the money is real'));
  const list=el('div','entries');
  for(const l of TRADE_LESSONS){
    const c=el('div','card');
    c.append(el('h3','',l.t),el('p','text',l.d));
    list.append(c);
  }
  w.append(list);
}
VIEWS.money=renderMoney;
