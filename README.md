# Sebas All-in-One

Eine selbstgehostete Web-App, die den Alltag an einem Ort zusammenführt:
Bibel mit Notizen, Gebetsstunde, Tagesplan, Erinnerungen, Ernährung und
Training, Ausgaben, Sprachen, Klavier, Karte, Rechner und eine eigene
Dateiablage.

Entstanden als Vertiefungsarbeit im allgemeinbildenden Unterricht
(Informatiker EFZ, Fachrichtung Plattformentwicklung). Die Frage dahinter:
Wie baut und betreibt man so etwas auf eigener Hardware, und was kostet
Selfhosting gegenüber fertigen Diensten an Aufwand, Wissen und Sicherheit?

**Live ansehen:** die App läuft ohne Server vollständig im Browser. Was man
einträgt, bleibt im eigenen Browser und wird nirgends hochgeladen.

---

## Ausprobieren

Doppelklick auf `index.html` genügt. Zwei Dinge gehen so nicht, weil
Browser lokal geöffnete Dateien von fremden Servern abschneiden: die beiden
lizenzierten Bibelübersetzungen und die Verbindung zu einem eigenen Server.
Dafür den Ordner ausliefern:

```sh
python3 -m http.server 8000
```

und `http://localhost:8000` öffnen.

**Eine einzige Datei** statt eines Ordners:

```sh
python3 build.py        # schreibt dist/sebas-all-in-one.html
```

Dort sind Stylesheet, alle Skripte und beide Bibeltexte eingebettet.

---

## Aufbau

```
index.html          die Seite und die Ladereihenfolge der Skripte
css/app.css         alle Stile; die Farben und Masse stehen oben in :root
data/bible.js       die beiden gemeinfreien Übersetzungen
build.py            bündelt den Ordner zu einer einzigen HTML-Datei
docs/               die Architekturzeichnungen
js/                 38 Dateien, eine je Aufgabe
```

Kein Framework, kein Build-Werkzeug, keine Abhängigkeiten, die veralten.
Die Skripte teilen sich einen Namensraum und werden in der Reihenfolge
geladen, die `index.html` vorgibt. Entscheidend ist sie an zwei Stellen:
`store.js` vor `state.js`, und `start.js` zuletzt.

Jede Datei trägt oben einen Kommentar, der sagt, was sie tut, worauf sie
angewiesen ist und warum etwas so gelöst ist.

### Eine Seite ergänzen

1. `js/view-thema.js` schreiben, am Ende `VIEWS.thema = renderThema;`
2. In `index.html` vor `js/start.js` einhängen
3. In `js/nav.js` einen Eintrag in `NAV` und einen in `TITLES` ergänzen

Den Rest erledigt `render()`.

---

## Der eigene Server

Die App läuft auch ganz ohne Server; dann liegen ihre Daten im Browser.
Mit hinterlegter Serveradresse wandern sie in eine eigene Datenbank, und
dasselbe Konto zeigt auf jedem Gerät denselben Stand.

Das dazugehörige Serverpaket besteht aus einer FastAPI-Anwendung und
PostgreSQL in zwei Containern, dazu Schema, Sicherungsskript und einer
Anleitung Schritt für Schritt. Der Zugriff von unterwegs läuft über ein
verschlüsseltes Netz zwischen den eigenen Geräten, ohne offenen Port am
Router.

**Wird die App über HTTPS ausgeliefert**, etwa über GitHub Pages, kann sie
einen Server über HTTP nicht ansprechen: Browser blockieren solche
Anfragen. Entweder liefert der Server die App gleich mit aus — dann ist
beides dieselbe Herkunft — oder er bekommt ein echtes Zertifikat.

---

## Die Texte und ihre Herkunft

**Mitgeliefert, weil gemeinfrei:**

- King-James-Version, Textfassung von 1769
- Schlachter-Übersetzung von 1951

**Nicht mitgeliefert, weil urheberrechtlich geschützt:** Hoffnung für Alle
(© Fontis / Biblica) und die New Living Translation (© Tyndale House
Publishers). Kein Wort dieser Übersetzungen liegt in diesem Repository.
Wer sie lesen will, holt sich einen eigenen Schlüssel bei den Herausgebern
und trägt ihn in den Einstellungen ein; die App lädt die Kapitel dann
direkt bei ihnen und speichert sie nicht.

Dasselbe gilt für alles andere: Bücher, Predigten und Musik liegen als
Verweis auf die Stelle vor, an der man sie rechtmässig hat, nie als Kopie.
Die Kartendaten stammen von OpenStreetMap unter der Open Database License,
die Kacheln von CARTO oder OpenStreetMap; die Karte trägt den verlangten
Hinweis.

---

## Zu den Daten

Alles, was man einträgt, liegt im eigenen Browser — oder, mit eigenem
Server, in der eigenen Datenbank. Es gibt keine Weitergabe an Dritte und
keine Auswertung ausserhalb der App.

Die Sperre vor der App ist bewusst keine Sicherheitsfunktion: Sie schützt
gegen fremde Blicke auf einem offenen Gerät, mehr nicht, denn die Prüfung
läuft im Browser. Deshalb steht auch keine Prüfsumme im Quelltext — wer
eine Sperre will, richtet sie in den Einstellungen auf seinem Gerät ein.
Den echten Schutz leistet der Server mit gehashten Passwörtern.

---

## Lizenz

Der Code steht unter der MIT-Lizenz, siehe `LICENSE`. Die mitgelieferten
Bibeltexte sind gemeinfrei. Alles, was über eine fremde Schnittstelle
geladen wird, bleibt bei seinen Rechteinhabern.
