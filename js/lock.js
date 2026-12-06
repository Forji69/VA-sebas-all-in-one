"use strict";
/* Einfache Anmeldung vor der App.
   Bewusst eine erste, schlichte Stufe: Im Quelltext steht nicht das Passwort,
   sondern nur dessen Prüfsumme (SHA-256 über «benutzer:passwort»). Damit lässt
   sich das Passwort nicht ablesen, die Prüfung selbst läuft aber im Browser und
   hält niemanden auf, der den Quelltext liest und die Sperre entfernt.
   Sie schützt also gegen fremde Blicke auf einem offenen Gerät, nicht gegen
   einen Angriff. Der echte Schutz liegt auf dem Server: Dort werden Passwörter
   mit bcrypt gehasht und Sitzungen über JWT geführt (siehe api.js und
   security.py). Sobald alle Daten dort liegen, übernimmt diese Anmeldung. */

/* Die Prüfsumme steht bewusst NICHT im Quelltext.
   Der Code ist öffentlich; ein fest eingebauter Hash wäre damit auch
   öffentlich, und ein kurzes Passwort nach einem gängigen Muster ist aus
   einer Prüfsumme in Sekundenbruchteilen zurückgerechnet. Stattdessen
   richtet jeder die Sperre in den Einstellungen auf seinem eigenen Gerät
   ein; sie liegt dann nur in diesem Browser.
   Auch so bleibt sie, was sie ist: ein Schutz gegen fremde Blicke auf einem
   offenen Gerät, kein Schutz gegen einen Angriff — die Prüfung läuft im
   Browser und lässt sich dort umgehen. Den echten Schutz leistet der
   Server mit bcrypt und JWT. */
const LOCK_DAYS = 14;

function lockHash(){
  try{ return localStorage.getItem('sfj.lockhash') || ''; }catch(e){ return ''; }
}
function lockSetHash(h){
  try{ if(h) localStorage.setItem('sfj.lockhash', h); else localStorage.removeItem('sfj.lockhash'); }
  catch(e){}
}
/* Richtet die Sperre ein oder hebt sie auf. Wird aus den Einstellungen gerufen. */
async function lockConfigure(user, pass){
  if(!pass){ lockSetHash(''); lockOpen(); return false; }
  lockSetHash(await sha256Hex(String(user).trim().toLowerCase() + ':' + pass));
  lockOpen();          // wer sie gerade setzt, soll nicht sofort ausgesperrt werden
  return true;
}

async function sha256Hex(text){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function lockIsOpen(){
  try{
    const until = Number(localStorage.getItem('sfj.unlocked') || 0);
    return until > Date.now();
  }catch(e){ return false; }
}
function lockOpen(){
  try{ localStorage.setItem('sfj.unlocked', String(Date.now() + LOCK_DAYS * 86400000)); }catch(e){}
}
function lockClose(){
  try{ localStorage.removeItem('sfj.unlocked'); }catch(e){}
  location.reload();
}

/* Ruft weiter() erst auf, wenn die Anmeldung stimmt. */
function requireUnlock(weiter){
  if(!crypto || !crypto.subtle){ weiter(); return; }   // sehr alter Browser: nicht aussperren
  if(!lockHash()){ weiter(); return; }                 // keine Sperre eingerichtet
  if(lockIsOpen()){ weiter(); return; }

  const scrim = document.createElement('div');
  scrim.className = 'lockscreen';
  const card = document.createElement('div');
  card.className = 'lockcard';

  const h = document.createElement('h1');
  h.textContent = 'Sebas All-in-One';
  const sub = document.createElement('p');
  sub.className = 'sub';
  sub.textContent = 'Glory to God, he is worthy to be praised';

  const user = document.createElement('input');
  user.className = 'field'; user.placeholder = 'Benutzername';
  user.autocomplete = 'username'; user.setAttribute('aria-label', 'Benutzername');
  const pass = document.createElement('input');
  pass.className = 'field'; pass.type = 'password'; pass.placeholder = 'Passwort';
  pass.autocomplete = 'current-password'; pass.setAttribute('aria-label', 'Passwort');

  const go = document.createElement('button');
  go.className = 'pill solid'; go.textContent = 'Anmelden';
  const msg = document.createElement('div');
  msg.className = 'status';

  let busy = false;
  const tryOpen = async () => {
    if(busy) return;
    busy = true;
    msg.className = 'status'; msg.textContent = 'Prüfe…';
    const digest = await sha256Hex(user.value.trim().toLowerCase() + ':' + pass.value);
    if(digest === lockHash()){
      lockOpen();
      scrim.remove();
      weiter();
      return;
    }
    /* kurze Verzögerung, damit Versuche nicht beliebig schnell laufen */
    await new Promise(r => setTimeout(r, 600));
    msg.className = 'status bad';
    msg.textContent = 'Benutzername oder Passwort stimmt nicht.';
    pass.value = ''; pass.focus();
    busy = false;
  };
  go.onclick = tryOpen;
  for(const f of [user, pass]) f.addEventListener('keydown', e => { if(e.key === 'Enter') tryOpen(); });

  const row = document.createElement('div');
  row.className = 'row'; row.style.marginTop = '.4rem';
  row.append(go);

  card.append(h, sub, user, pass, row, msg);
  scrim.append(card);
  document.body.append(scrim);
  setTimeout(() => user.focus(), 60);
}
