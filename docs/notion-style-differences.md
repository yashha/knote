# Notion-Style-Differenzen: K-Note gegenüber Flowplan

Stand: 24.12.2026 (Branch `k-note`, nach dem Merge von `knote/main` am 23.12.2026).
Vergleichsbasis ist Flowplan (Upstream-Ausgangsstand); K-Note ist der Fork
`anhdd-kuro/knote`. Das Dokument sammelt alle umgesetzten Oberflächen- und
Interaktionsunterschiede, die sich an Notion orientieren. Die verbindlichen
Detailregeln stehen in [DESIGN.md](../DESIGN.md), die Nutzerbeschreibung in
`docs/content/docs/`.

Die Screenshots liegen in [`docs/notion-style-screenshots/`](notion-style-screenshots/)
und wurden mit der UI-Galerie (`pnpm run gallery`) beziehungsweise mit denselben
Startdaten wie die Galerie aufgenommen und auf den jeweils beschriebenen
Ausschnitt zugeschnitten: Englische Oberfläche wie in der Galerie üblich,
Desktop 1440 × 900, Telefon 390 × 844, heller und dunkler Modus wo sinnvoll.
Sie zeigen den Stand dieses Dokuments (24.12.2026).

## Überblick

| Bereich | Umgesetzte Notion-Style-Differenz |
| --- | --- |
| Globale Oberfläche | Systemschriften, hellerer gedämpfter Text, breiteres Arbeitsbereichsmenü, versteckte Standardsymbole, aufgeräumtes Hilfe-Menü |
| Seitenleiste | Persönliches Layout mit Tabs, Abschnittsmenüs, Bearbeitungsmodus, Zusatzabschnitten, neuen Bereichen und angehefteten Popovern |
| Kopfzeile & Seite | Flaches Seitenmenü mit Suche, Teilen-Popover, Titel-Hover-Zeile, reduzierte Kopfzeile, „Icon hinzufügen“ statt Platzhalter-Symbol |
| Editor | Kompaktes Slash-, Block- und Textmenü, Link-/`@`-/Formel-Popover, Notion-Optik für Zitat, Toggle, Spalten, Callout, Code, Bild und Tabellen |
| Datenbanken | Icon-Werkzeugleiste mit Filter-Chips, Sortiersuche, angedocktem Einstellungs-Panel, geteiltem „Neu“-Knopf und Ansichts-Popover |
| Tabellenansicht | Spalten-/Zellmenüs, verankerte Eigenschaftswahl, Inline-Zeilen, „Öffnen“-Pille, Zeilentasten und Vorlagen im „Neu“-Menü |
| Weitere Ansichten | Ruhigere Boards, gruppierte Galerien, Kalender-/Timeline-Kopf mit Einstellungs-Popover, Listenzeilen und „Weitere“-Menü für Ansichtstabs |
| Datensatz öffnen | Geteilter Datensatzkopf, Seiten-/Mitte-Peek, Layout-Popover, Eigenschaftenliste ohne Überschriften und Eigenschaft hinzufügen |
| Schnellsuche | Trefferzeilen mit Metadaten und blauen Treffern, Filterzeile, Sortier-/Zählerkopf und nach Alter gruppierte Vorschläge |
| Posteingang & Kommentare | Posteingang als Panel neben der Seitenleiste, Diskussions-Popover, Filter-Popover, kompakter Composer und Hover-Werkzeugleiste |
| Einstellungen | Dialog mit flacher Navigation und Suche, flache Abschnitte, Aufklappmenüs, Benachrichtigungen nach Kanal, Einstellungen oben im Arbeitsbereichsmenü |
| Neue Seite & Papierkorb | Sofort angelegte leere Seite, Start-Chips am Seitenende, kein „Unterseite hinzufügen“ auf Seiten, Papierkorb-Popover |

## Globale Oberfläche

- **Systemschrift statt Instrument Sans:** `--font-ui` nutzt die Systemschrift
  (`ui-sans-serif`, `-apple-system`, `Segoe UI` …); für Japanisch bleiben
  `Hiragino Sans`, `Yu Gothic UI` und `Noto Sans JP` vorangestellt.
- **Weichere gedämpfte Texte:** `--muted` ist im hellen Thema `#a19e99`
  statt des dunkleren Flowplan-Werts; Vorschau und Tailwind-Tokens ziehen mit.
- **Ruhigere Linien:** Der „Seitenleiste anpassen“-Link steht ohne Trennlinie
  über der Fußzeile in normaler Schriftstärke.
- **Breiteres Arbeitsbereichsmenü:** 320–360 px breit, am linken Fensterrand
  verankert und mit linksbündigem Kopf.
- **Kopf des Arbeitsbereichsmenüs:** zeigt den geöffneten Arbeitsbereich mit
  Symbol, Name, Mitgliederzahl und Instanznamen statt des angemeldeten Kontos.
- **Arbeitsbereichsmenü reduziert:** Design wechselt in die Einstellungen;
  „Über K-Note“ und „Was ist neu“ stehen im Hilfe-Menü (auf dem Telefon unter
  **Mehr**). Im Arbeitsbereichsmenü bleiben Arbeitsbereiche, „Arbeitsbereich
  erstellen“, „Instanz wechseln …“, die rechtlichen Einträge (nur wenn
  eingerichtet, in einer Reihe) und „Abmelden“ ganz unten in der Warnfarbe.
- **Standard-Symbole aus:** Dokumente ohne eigenes Symbol zeigen weder im
  Seitenkopf noch im Pfad ein Platzhalter-Symbol; **Icon hinzufügen** öffnet
  die Auswahl. Bereiche zeigen ihr Ordnersymbol nur, wenn sie ein eigenes
  Symbol haben.
- **Einheitliche Symbolgröße:** Seiten- und Bereichssymbole in der
  Seitenleiste sitzen in einer 20-px-Box und werden eingepasst (`contain`),
  nicht beschnitten.
- **„Bereich hinzufügen“:** Schrift und Symbol sind an die
  Abschnittsüberschriften angepasst; die Beschriftung nutzt `--text-md`.

### Screenshots

![Arbeitsbereichsmenü mit geöffnetem Arbeitsbereich, Einstellungen, Einladen und Abmelden (Desktop, hell)](notion-style-screenshots/arbeitsbereichsmenue-desktop-hell.webp)

![Hilfe-Menü mit Über K-Note und Was ist neu (Desktop, hell)](notion-style-screenshots/hilfe-menue-desktop-hell.webp)

![Telefon unter Mehr mit About K-Note und What’s new im Hilfe-Abschnitt (Telefon, hell)](notion-style-screenshots/mehr-menue-telefon-hell.webp)

## Seitenleiste und Navigation

- **Persönliches Layout pro Person:** Die Seitenleiste wird aus
  `users.sidebar_layout` aufgebaut; Tabs, Verknüpfungen und Abschnitte sind
  pro Person änderbar und zwischen Geräten synchron.
- **Kopfzeile der Seitenleiste:** links „Navigation schließen“, rechts
  **Posteingang** (mit Zähler) und **Neue Seite**; der Posteingang ist keine
  feste Standard-Verknüpfungszeile mehr. Darunter folgen **Suchen oder fragen**
  und **KI fragen**.
- **Tabs wie in Notion:** Home/Meetings/Chat und eigene Tabs stehen als
  einzelne Knöpfe so breit wie ihr Name, ohne gemeinsamen Rahmen; der aktive
  Tab hat eine graue Fläche und kräftige Schrift. Ab vier Tabs zeigen sie nur
  noch Symbole, bis drei Namen werden gekürzt. **+** nach den Tabs öffnet
  eine suchbare Liste (Leerer Tab, Meetings, Chat); umbenennen, Symbol ändern,
  löschen, zurücksetzen, Tabnamen ausblenden, untereinander anzeigen und
  verschieben stehen im Tab-Menü. Bis zu zwölf Tabs sind möglich.
- **Abschnitte und Verknüpfungen:** Favoriten, Zuletzt geöffnet, Sammlungen,
  Bereiche, Chat, **Recents**, **Upcoming**, **Database view**, **Private**
  und **Shared** lassen sich als Abschnitte hinzufügen. Jeder Abschnitt hat
  `⋯`- und `+`-Werkzeuge bei Hover/Fokus; **Anzeigen** (3, 5, 10, alle),
  Sortieren, Nach oben/unten, In Tab verschieben, Abschnitt entfernen und
  **Seitenleiste anpassen** sitzen im Abschnittsmenü. Große Abschnitte zeigen
  eine Vorschau mit **Alle anzeigen** und öffnen den Seitenbrowser.
- **„Seitenleiste anpassen“ als Bearbeitungsmodus:** Im Ruhezustand keine
  Bearbeitungswerkzeuge; der Modus macht jede bearbeitbare Zeile kompakt mit
  Griff, Einstellungen und ×, zeigt **+ Verknüpfung hinzufügen**,
  **+ Abschnitt hinzufügen** und eine Trennlinie nur dann und endet mit
  **Fertig** oder Escape.
- **Angeheftete Popover:** **+ Verknüpfung hinzufügen** und
  **+ Abschnitt hinzufügen** öffnen kompakte Popover an der jeweiligen Zeile
  statt Dialoge. Ein `+` an Seite oder Bereich legt sofort eine unbenannte
  Seite an; Alt-Klick fragt zuerst nach Art, Bereich und Vorlage.
- **Seitenbaum ruhiger:** Zeilen wechseln ihr Symbol bei Hover gegen den
  Griff, ohne einzurücken; verschachtelte Ebenen sind 18 px pro Stufe
  eingerückt, Zeilen haben 30 px Höhe und 5-%-Hover- bzw. 8-%-Aktivfläche.
  Aktionen `+` und `⋯` liegen als 20-px-Symbole in eigenen Hoverflächen;
  Touchziele bleiben mindestens 44 px hoch.
- **Seitenfilter gefaltet:** „Seiten filtern“ sitzt im …-Menü eines Bereichs
  und öffnet das Feld erst bei Bedarf; große Seitenbäume werden virtualisiert.
- **Unterbereiche im Menü:** „Unterbereich hinzufügen“ steht im …-Menü des
  Bereichs statt als eigene Zeile im Seitenbaum. Der Bereichspfeil ersetzt
  das Symbol nur noch, wenn der Bereich ein eigenes Symbol hat.
- **Fußzeile:** Arbeitsbereichswechsel, Einstellungen, **Hilfe & Feedback**
  und „Mehr“ bleiben unten erreichbar; „Seitenleiste anpassen“ sitzt als
  dezenter Link in der Fußzeile. Die Tastaturbedienung (Fokus, Escape,
  Alt+Pfeile) und Touchbereiche sind mitgeführt.
- **Suchfeld und Seitentitel:** Die Sidebar nutzt die kompakte
  Flowplan-Suchzeile mit Kürzel; die Dokumentliste öffnet nur noch über
  Kürzel/Menüs („Alle Seiten anzeigen“ im Bereichsmenü bzw. „Unterseiten in
  der Dokumentliste“ im Seitenmenü). Der Knopf in der Kopfzeile ist entfernt.

### Screenshots

![Seitenleiste mit verschachteltem Seitenbaum (Desktop, hell)](notion-style-screenshots/seitenleiste-baum-desktop-hell.webp)

![Tabs Home, Meetings und Chat als einzelne Knöpfe (Desktop, hell)](notion-style-screenshots/seitenleiste-tabs-desktop-hell.webp)

![Seitenleiste anpassen als Bearbeitungsmodus mit Fertig-Knopf (Desktop, hell)](notion-style-screenshots/seitenleiste-anpassen-desktop-hell.webp)

![Telefon-Drawer mit Tabs, Suche, Anpassen-Link und Bottom-Bar (Telefon, hell)](notion-style-screenshots/seitenleiste-telefon-hell.webp)

## Kopfzeile, Seitenkopf und Seitenaktionen

- **Reduzierte Kopfzeile:** Die Zurück-/Vorwärts-Pfeile und der
  Dokumentlisten-Knopf sind aus der Kopfzeile entfernt; die Tastenkürzel
  bleiben. Auf dem Telefon zeigt die Leiste nur ☰, Titel und `⋯`.
- **Seitenkopf:** Ab 768 px stehen „Bearbeitet …“, Teilen, Link kopieren,
  Stern und `⋯` in der Leiste; darunter nur `⋯`. Der Kommentar-Knopf
  erscheint dort nur bei geöffneten Kommentaren mit Zähler, sonst steht
  **Kommentare** im Menü. Leser-Avatare (Facepile) zeigen, wer die Seite offen
  hat; die Bearbeiten-Zeit nutzt die Shell-Uhr.
- **Teilen als Popover:** Teilen öffnet ein verankertes Popover unter dem
  Knopf (auf dem Telefon ein Bottom Sheet) mit **Teilen/Publizieren**,
  Einladungsfeld, Personen, **Allgemeiner Zugriff** mit Links unter
  **Erweitert** und der Fußzeile **Erweitert + Link kopieren**.
- **Flaches Seitenmenü:** `⋯` öffnet am Desktop eine flache, durchsuchbare
  Liste mit Tastenkürzel-Hinweisen und Fußzeile (zuletzt bearbeitet,
  Wortzahl); **Seiteninhalt kopieren**, **Seite sperren** als Schalter und
  seltene Aktionen unter **Mehr**. Seiten **Darstellung & Layout** öffnet ein
  Untermenü. Bis 600 px wird daraus ein Bottom Sheet mit Abschnitt.
- **Darstellung & Layout:** Schrift-Kacheln und Schalter für Lesemodus,
  Kleine Schrift (pro Gerät), Volle Breite, Inhaltsverzeichnis und
  Bildunterschriften-Nummerierung; auf dem Telefon bleiben nur `⋯`.
- **Titel-Zeile:** Bei Hover (auf Touchscreens immer) erscheinen über dem
  Titel **Icon hinzufügen**, **Cover hinzufügen** und **Kommentar hinzufügen**;
  ein bereits gesetztes Symbol öffnet die Auswahl direkt.
- **Pfad ohne Arbeitsbereich:** Der Breadcrumb beginnt oberhalb der Seite
  und lässt den Arbeitsbereichs-Eintrag weg; lange Pfade klappen die Mitte
  mit `⋯` zusammen.

### Screenshots

![Flaches Seitenmenü mit Suche, Kürzeln, Fußzeile und Move to trash (Desktop, hell)](notion-style-screenshots/seitenmenue-desktop-hell.webp)

![Flaches Seitenmenü im dunklen Modus (Desktop, dunkel)](notion-style-screenshots/seitenmenue-desktop-dunkel.webp)

![Darstellung & Layout als Untermenü des Seitenmenüs (Desktop, hell)](notion-style-screenshots/darstellung-layout-desktop-hell.webp)

![Teilen als verankertes Popover mit Personen, Allgemeinem Zugriff und Link kopieren (Desktop, hell)](notion-style-screenshots/teilen-popover-desktop-hell.webp)

![Seitenmenü als Bottom Sheet auf dem Telefon (Telefon, dunkel)](notion-style-screenshots/seitenmenue-telefon-dunkel.webp)

## Neue Seite, leere Seite und Papierkorb

- **Neue Seite sofort:** **Neue Seite** in der Seitenleiste, in der
  Telefonleiste, auf der Startseite und über das Plus legt ein leeres Dokument
  im aktuellen Bereich an und markiert den Titel. Umschalt-Klick (Telefon:
  `+`) öffnet weiterhin den Dialog für Art, Bereich und Vorlage.
- **Start-Chips am Seitenende:** Leere Seiten zeigen unter dem Text die
  Hinweise **Datenbank**, **Vorlagen**, **Import** und **Mehr** (sechs
  Ansichtstypen). Sie stehen jetzt am unteren Seitenende, der Schreibbereich
  reicht bis dorthin; mit dem ersten Zeichen verschwinden sie.
- **Kein „Unterseite hinzufügen“ auf Seiten:** Der Knopf entfällt auf
  normalen Seiten; auf Datensatzseiten bleibt er erhalten. Unterseiten
  entstehen über das Seitenmenü, den Seitenbaum oder die Tabelle.
- **Papierkorb als Popover:** **Papierkorb** in der Fußzeile öffnet ein
  Popover mit Suche, gelöschten Seiten samt Bereich, Wiederherstellen /
  endgültig löschen und Hinweis auf die Aufbewahrung; **Alles öffnen** führt
  zur vollen Papierkorbseite. Die volle Seite bleibt für Bereiche,
  Datenbankeinträge und Dateien.

### Screenshots

![Neue Seite sofort angelegt: Titel markiert, Schreibfläche leer, Start-Chips am Seitenende (Desktop, hell)](notion-style-screenshots/neue-seite-desktop-hell.webp)

![Papierkorb als Popover mit Suche, gelöschten Seiten und Wiederherstellen/Löschen (Desktop, hell)](notion-style-screenshots/papierkorb-popover-desktop-hell.webp)

## Editor und Blöcke

- **Kompaktes Slash-Menü:** einzeilige Einträge mit Markdown-Kürzel rechts
  und Fußzeile „Menü schließen / Esc“; Gruppen in Notions Reihenfolge
  (Basic blocks, Media, Database, Advanced blocks, Layout, Inline). Eine
  Eingabe filtert in eine flache, nach Namen sortierte Ergebnisliste;
  **Keine Treffer** statt Schließen. `/` ohne Suchtext zeigt den grauen
  Hinweis „Tippen zum Suchen …“ in der Zeile.
- **Blockgriff-Menü:** öffnet rechts neben dem Griff (265 px) mit kurzer
  Liste: **Umwandeln in**, **Farbe**, **Link kopieren**, **Duplizieren**,
  **Verschieben**, **Löschen**, **Kommentieren**, **Mehr**; seltene Aktionen
  liegen in einer **Mehr**-Ebene, unten Wort-/Zeichenzähler. **Umwandeln in**
  erscheint als Flyout neben der Zeile in Notions Reihenfolge; die
  Farbauswahl bleibt offen. Blockhinweise sind dunkel (Fläche `--text`,
  Schrift `--bg`).
- **Block `+`:** öffnet den Block-Picker direkt, ohne `/` zu schreiben;
  Alt-Klick fügt oberhalb ein. Tooltips von `+` und Griff sind zweizeilig.
- **Kompakte Textauswahl-Leiste:** Panel unter der Auswahl mit Typzeile, zwei
  Reihen zu fünf Symbolen und Kommentar/Reaktion/Vorschlag; Farb-Panel mit
  **Zuletzt genutzt**, Standard und 5-spaltigem Raster. **Kopieren**,
  **Fußnote** und **Hervorheben** liegen unter **Mehr Formatierung**.
  **Umwandeln in** und `…` öffnen das Blockmenü; `…` bringt dort die Ansicht
  **Formatieren** mit.
- **Kleine Popover statt Dialoge:** Link, `@` und Formeln öffnen am Desktop
  an Auswahl/Cursor (auf dem Telefon Bottom Sheet). Das Link-Popover sucht
  Seiten und validiert `http(s)`, `mailto` und relative Adressen; das
  `@`-Popover zeigt heute/morgen, Personen und Seiten, **Neue Seite** nur mit
  Recht und nicht in eingebetteten Editoren/Journal.
- **Datum im Text:** graue Inline-Schrift mit vorangestelltem `@`, ohne Rahmen.
- **Codeblock:** graue Fläche ohne Rahmen; Sprache, Umbruch und Kopieren
  schweben oben rechts und erscheinen bei Hover/Fokus, auf Touchscreens als
  feste Zeile über dem Code.
- **Callout („/callout“):** heller Kasten mit Emoji links; Klick aufs Emoji
  öffnet die Symbolauswahl; die fünf Hinweisarten stehen in der Suche.
- **Zitat, Toggle, Spalten:** Zitat mit Balken in 80 % `--text`,
  Aufklappblock mit gefülltem Dreieck, Spalten mit 46 px Abstand ohne Rahmen
  und schwachem Umriss nur bei Hover/Fokus.
- **Tabellenblock:** neue Tabellen ohne Kopfzeile; Kopfzeile, Kopfspalte und
  **In Datenbank umwandeln** stehen im Blockmenü.
- **Bildleiste:** Kommentar, Beschriftung, Zuschneiden, Markieren,
  Herunterladen, Vergrößern und `…` (Ersetzen, Duplizieren, Drehen);
  Größengriffe sind graue Pillen innen links/rechts.
- **Formeln:** öffnen in einem kleinen Popover; Bausteine sind eingeklappt.
- **Weitere Blöcke:** Formel-Feld nutzt die Code-Schrift; Seitentitel in
  Link-/`@`-Listen werden ohne Akzent-/Großklein-Unterschied und mit exakten
  Titeln zuerst sortiert.

### Screenshots

![Kompaktes Slash-Menü mit Markdown-Kürzeln rechts und Fußzeile Close menu / Esc (Desktop, hell)](notion-style-screenshots/slash-menue-desktop-hell.webp)

![Blockgriff-Menü mit Umwandeln in, Farbe, Duplizieren, Verschieben und Mehr (Desktop, hell)](notion-style-screenshots/blockmenue-desktop-hell.webp)

![Kompakte Textauswahl-Leiste mit Typzeile, Symbolreihen und Comment (Desktop, hell)](notion-style-screenshots/textauswahl-leiste-desktop-hell.webp)

![Mention-Popover mit Personen, Seiten und Suche am Cursor (Desktop, hell)](notion-style-screenshots/mention-popover-desktop-hell.webp)

![Callouts mit Emoji, Farbe und Hinweisart (Desktop, hell)](notion-style-screenshots/callout-desktop-hell.webp)

![Slash-Menü auf dem Telefon als Bottom Sheet (Telefon, hell)](notion-style-screenshots/slash-menue-telefon-hell.webp)

## Datenbank-Werkzeugleiste und Ansichts-Tabs

- **Icon-Werkzeugleiste:** Filter, Sort, Automatisierungen, Suche und
  Ansichtseinstellungen erscheinen als Symbole mit Tooltips.
- **Filter-Chips:** Der Filter-Knopf blendet unter den Tabs eine Zeile mit
  einem Chip je Bedingung und `+ Filter` (Eigenschaftsauswahl) ein; auf
  schmalen Breiten brechen die Chips um. Filterzustände bleiben beim Wechsel
  der Ansicht erhalten.
- **Sortieren:** Öffnet mit einer Eigenschaftssuche.
- **Ansichtseinstellungen als Panel:** Ein angedocktes Panel mit Unterseiten
  (**Layout** wechselt den Ansichtstyp an Ort und Stelle, **Eigenschaften**
  mit Sichtbar/Ausgeblendet, Filter, Sortieren, Gruppieren, Weitere
  Einstellungen). Auf dem Telefon öffnet es als Sheet.
- **Geteilter „Neu“-Knopf:** links legt er einen Eintrag mit Standardvorlage
  an, der Pfeil rechts öffnet Vorlagen, **Leerer Eintrag** und
  **Datensatzvorlagen …**.
- **Ansichts-Tab-Menü:** Klick auf den aktiven Tab öffnet dasselbe Menü wie
  Rechtsklick (Umbenennen, Einstellungen, Link kopieren, Ansicht in die
  Seitenleiste, Standard, Duplizieren, Löschen); Doppelklick benennt im Tab
  um. Export/Import sind ins Werkzeugmenü gewandert.
- **Ansicht hinzufügen:** `+` neben den Tabs öffnet ein 360-px-Popover mit
  optionalem Namensfeld und 4-spaltigem Typenraster; ein Klick legt die
  Ansicht sofort an. Mit der Tastatur führt ↓ ins Raster. Am Telefon Sheet
  bzw. Dialog je nach Ansicht.
- **Ansichts-Tabs lassen sich scrollen/fitten:** Am Desktop so viele wie
  passen, der Rest unter **Weitere**; auf dem Telefon bleibt die scrollbare
  Leiste.
- **Berechtigungen:** `+`, Stift, **Neue Gruppe** und **+ Neu** erscheinen
  nur für Bearbeitende.

### Screenshots

![Datenbank-Werkzeugleiste mit Icon-Knöpfen, geteiltem New-Knopf und Ansichts-Tabs (Desktop, hell)](notion-style-screenshots/datenbank-werkzeugleiste-desktop-hell.webp)

![Datenbank-Werkzeugleiste im dunklen Modus (Desktop, dunkel)](notion-style-screenshots/datenbank-werkzeugleiste-desktop-dunkel.webp)

![Filter-Chip-Zeile mit Filter by … und Eigenschaftsauswahl (Desktop, hell)](notion-style-screenshots/datenbank-filter-desktop-hell.webp)

![Ansichtseinstellungen als angedocktes Panel mit Layout, Eigenschaften, Filter, Sortieren und Gruppieren (Desktop, hell)](notion-style-screenshots/ansichtseinstellungen-desktop-hell.webp)

## Tabellenansicht

- **Spaltenmenü per Klick:** Ein Klick auf einen Spaltenkopf öffnet das
  Spaltenmenü (wie Rechtsklick): **Eigenschaft bearbeiten**, **Typ ändern**
  mit Symbolen und Sicherheitsabfrage bei Datenverlust, Filter, Sortieren,
  Gruppieren, Berechnen, Fixieren, Ausblenden, Breite anpassen, Links/Rechts
  einfügen, Duplizieren, Löschen.
- **Kopfende:** `+` (Eigenschaft hinzufügen) und `…` (sichtbare
  Eigenschaften) am Ende des Tabellenkopfs; `…` öffnet den
  Eigenschaften-Chip der Werkzeugleiste.
- **Verankerte Eigenschaftswahl:** `+` und Einfügen öffnen ein suchbares
  zweispaltiges Typ-Popover mit Namensfeld; Eigenschaften mit eigenen
  Einstellungen führen in den Eigenschaftsdialog. Die Zellfuß-Auswahl öffnet
  ein verankertes Berechnungsmenü statt eines Dialogs.
- **Inline-Zeilen:** **+ Neuer Eintrag** legt die Zeile direkt in der Tabelle
  an und markiert den Titel; `+` neben dem Griff fügt darunter ein. Der Pfeil
  zum Öffnen ist eine **Öffnen**-Pille, ein Klick auf den Titel bearbeitet
  ihn; die offene Zeile ist hervorgehoben.
- **Zeilentasten:** Auf fokussierter Zeile oder Titel duplizieren
  ⌘D/Strg+D, Entf/Rücktaste löschen (mit Rückgängig; bei Auswahl gilt es für
  alle sichtbaren ausgewählten Zeilen). In Zellen/Formularfeldern bleiben die
  Tasten unberührt.
- **Zell-Popover:** Personen-/Options-Zellen öffnen die suchbare Liste mit
  Avataren und **(Du)** per Klick; Datum öffnet den Monatsgitter-Picker mit
  **Heute**. Optionen heißen „Option wählen oder anlegen“, Liste mindestens
  240 px, **Anlegen** unter den Treffern.
- **Zeilenmenü:** Favorit, **Öffnen in**, Link kopieren, Duplizieren,
  Verschieben, Löschen, der Rest unter **Mehr**, Fußzeile „zuletzt
  bearbeitet“; das Kontextmenü unterstützt Untermenüs.
- **Vorlagen im „Neu“-Knopf:** Der geteilte Knopf bietet neben Standard- und
  Datensatzvorlagen auch „Leerer Eintrag“.

### Screenshots

![Tabellenzeile mit Öffnen-Pille, Hover-Aktionen und Zellauswahl (Desktop, hell)](notion-style-screenshots/tabelle-zeile-und-zelle-desktop-hell.webp)

![Eigenschaft hinzufügen: Namensfeld und suchbares Typ-Raster (Desktop, hell)](notion-style-screenshots/tabelle-eigenschaft-hinzufuegen-desktop-hell.webp)

![Spaltenkopf-Menü mit Bearbeiten, Typ ändern, Filtern, Fixieren und Einfügen (Desktop, hell)](notion-style-screenshots/spaltenmenue-desktop-hell.webp)

## Weitere Datenbankansichten

- **Board:** ruhiger Spaltenkopf (Chip, Anzahl, `⋯` bei Hover), farbig
  getönte Karten mit Stift/Menü bei Hover und Kommentarzähler, eine
  getönte **Neue Gruppe**-Zeile mit Rand; die Gruppenliste sitzt im
  **Gruppe**-Chip (Reihenfolge, Auge, Alle ausblenden, Spaltenfarbe, Neue
  Gruppe) statt in einer gestrichelten Box (eingebettete Boards behalten die
  Box). Spalten sind 276 px breit mit 12 px Abstand; Karten heben sich beim
  Ziehen mit 3°-Kippkopie und blassem Platzhalter.
- **Galerie:** Gruppierung in Abschnitte mit Kopfzeile (Chip, Anzahl, `⋯`
  und `+` bei Hover); Karten ohne Bild haben eine 96-px-Ruhefläche; eine
  gestrichelte **+ Neu**-Karte schließt Galerie und Abschnitte ab; ohne Bilder
  sind die Karten breiter.
- **Kalender:** Kopf mit Monat links, **Abonnieren**, ‹ Heute › und
  Optionen-Popover (Ansicht, Datumseigenschaft, Öffnen als, Wochenenden,
  Symbole, Titelumbruch, Wochenbeginn, Datum, Zeitzone). Der **Heute**-Kreis
  und die Timeline-Heute-Linie sind rot (`--today`); Monatstage haben rechts
  die Zahl und links ein `+` bei Hover/Fokus (Touch: immer). Wochenenden
  nutzen `--surface`, Tage anderer Monate `--bg`. Einträge sind weiße Karten
  (28 px, 6 px Radius, 1-px-Ring); mehrtägige Einträge laufen als Balken auf
  fester Spur je Woche. Der Bearbeiten-Knopf erscheint nur bei feinem Zeiger
  im Hover.
- **Timeline:** Kopf mit Monatsanzeige und rotem Heute-Marker; sekundäre
  Optionen im Einstellungs-Popover; Einträge als Balken mit Tages-/Wochenraster.
- **Liste:** Zeilen 34 px, Titel 14 px/600, Hover `--hover`; Stift zum
  Umbenennen nur bei Hover/Fokus (auf Touchscreens nicht).
- **Ansichtstypen und „Weitere“:** Wechsel über das Layout-Panel; Ansichtstabs
  passen sich an die Breite an, der Rest liegt unter **Weitere**; auf dem
  Telefon bleibt die scrollbare Tab-Leiste.

### Screenshots

![Board mit ruhigem Spaltenkopf, getönten Karten und Neuer-Gruppe-Zeile (Desktop, hell)](notion-style-screenshots/board-desktop-hell.webp)

![Galerie mit Gruppenköpfen, ruhigen Karten ohne Bild und + New entry (Desktop, hell)](notion-style-screenshots/galerie-gruppiert-desktop-hell.webp)

![Kalender mit Monatskopf, Heute-Pfeilen, rotem Heute-Kreis und Karten (Desktop, hell)](notion-style-screenshots/kalender-desktop-hell.webp)

## Datensatz öffnen (Peek, Kopf und Eigenschaften)

- **Geteilter Datensatzkopf:** links Öffnen in Vollseite, Wechsel des
  Peek-Modus sowie vorheriger/nächster Datensatz; rechts Teilen, Link
  kopieren, Favorit und `⋯`. Das `⋯`-Menü enthält Duplizieren, Lesemodus,
  Berechtigungen, Darstellung & Layout (eigenes verankertes Popover),
  Export-Untermenü und Löschen; Fußzeile „zuletzt bearbeitet“.
- **Peek-Modi:** Seiten-Peek ist 720 px breit und dockt neben der Ansicht
  ohne Dimmer an; Mitte-Peek ist 960 px breit. Auf schmalen Fenstern
  wechseln sie in den Vollbild-/Dialogmodus.
- **Öffnen-Pille in der Tabelle:** Die Titelzelle trägt eine **Öffnen**-Pille,
  ein Klick auf den Titeltext bearbeitet ihn; die Zeile ist bei offenem
  Datensatz markiert.
- **Eigenschaftenliste:** Ohne Überschriften **Eigenschaften**/**Inhalt**,
  38 px Zeilenhöhe; die letzte Zeile fügt über ein verankertes Namens-/Typ-
  Popover eine Eigenschaft hinzu. Neu angelegte Eigenschaften erscheinen an
  der sichtbaren Stelle.
- **Layout-Popover:** Volle Breite, Deckkraft/Inhaltsbreite und weitere
  Darstellungsoptionen liegen im verankerten Popover; Escape schließt nur
  dieses.

### Screenshots

![Datensatz-Peek mit geteiltem Kopf, Eigenschaftenliste ohne Überschriften und Add a property (Desktop, hell)](notion-style-screenshots/datensatz-peek-desktop-hell.webp)

![Datensatz-Peek im dunklen Modus (Desktop, dunkel)](notion-style-screenshots/datensatz-peek-desktop-dunkel.webp)

![Datensatz mit vorherigem/nächstem Eintrag und Zurück-Link zur Seite (Desktop, hell)](notion-style-screenshots/datensatz-navigation-desktop-hell.webp)

![Datensatz auf dem Telefon mit nummeriertem Pager und Eigenschaften (Telefon, hell)](notion-style-screenshots/datensatz-telefon-hell.webp)

## Schnellsuche

- **Trefferzeilen:** Titel mit Markierung der Treffer in Blau, darunter eine
  graue Zeile mit Pfad, Ersteller und Änderungszeit.
- **Filterzeile:** **Nur Titel**, **Erstellt von**, **In** und **+ Filter**
  (Typ, Datum, Bereich) ersetzen die Typ-Chips; aktive Filter erscheinen als
  blaue Chips, der Trichter blendet die Zeile ein/aus.
- **Kopf:** kein Schließen-Knopf; Sortiermenü (**Beste Treffer**, **Zuletzt
  bearbeitet**, **Zuletzt erstellt**) und Ergebniszähler (**Suchergebnisse
  (N)**).
- **Leere Eingabe:** zuletzt geöffnete Seiten/Einträge (bis 20), nach Alter
  gruppiert (**Heute**, **Gestern**, **Letzte 7 Tage**, **Früher**);
  Journaltage stehen hinter anderen Treffern und lassen sich über **Ohne
  Journaltage** ausblenden.
- **KI fragen** erscheint mit einer getippten Frage als erste Zeile; `Esc`
  schließt zuerst eine offene Liste, dann die Suche.

### Screenshots

![Schnellsuche mit blauer Treffermarkierung, Metadatenzeile, Filterzeile und Vorschau (Desktop, hell)](notion-style-screenshots/schnellsuche-desktop-hell.webp)

![Schnellsuche auf dem Telefon im dunklen Modus (Telefon, dunkel)](notion-style-screenshots/schnellsuche-telefon-dunkel.webp)

## Posteingang, Kommentare und Diskussionen

- **Posteingang als Panel:** Öffnet als 390-px-Panel neben der Seitenleiste
  über der offenen Seite (Glocke mit Ungelesen-Zähler im Seitenleistenkopf,
  Kürzel `G I`, `#inbox`); Escape und Schließen-Button schließen es. Auf dem
  Telefon bleibt der eigene Posteingang-Bildschirm.
- **Posteingangskopf:** Filter-Symbolknöpfe (Status, Typ) und Mehr-Menü
  (alle als gelesen markieren, gelesene entfernen), Titel 14 px. Tagesgruppen
  **Heute** / **Letzte Woche** / **Älter**, keine Kategorie-Unterüberschriften.
  Zeilen: Avatar, Handelnder-Satz, 2-zeiliger Auszug, ungelesen fett, bei
  Hover Werkzeuge (gelesen/ungelesen, Benachrichtigungseinstellungen,
  entfernen).
- **Diskussions-Popover:** Der Kommentar-Knopf in der Kopfzeile öffnet ein
  Popover mit den neuesten Kommentaren, Folge-Glocke und **Alle anzeigen**
  (öffnet das Kommentar-Panel); ein Punkt markiert offene Kommentare.
- **Kommentar-Panel:** Ein Filter-Popover (Typ, Status, Person) ersetzt die
  Chips und Auswahlfelder; Kopf mit Filter, Glocke und Schließen.
- **Kommentar-Composer:** Kompakt mit Anhängen, Erwähnung und Senden-Symbol;
  Antworten nutzen denselben Composer. Geschriebener Text übersteht das Laden;
  entfernte Kommentare können weiter aufgelöst werden.
- **Hover-Werkzeugleiste:** Antworten, Reaktion, Erledigt und Mehr erscheinen
  als schwebende Pille am Kommentar; Tastatur- und Touchbedienung bleiben
  erhalten.

### Screenshots

![Posteingang als 390-px-Panel neben der Seitenleiste mit Today/Last week und kompakten Zeilen (Desktop, hell)](notion-style-screenshots/posteingang-panel-desktop-hell.webp)

![Seitenkommentare über dem Text mit Rand-Kommentar, Antwort und Composer (Desktop, hell)](notion-style-screenshots/kommentare-ueber-text-desktop-hell.webp)

![Kommentar-Panel mit Filter, Glocke und Schließen (Desktop, hell)](notion-style-screenshots/kommentar-panel-desktop-hell.webp)

## Einstellungen

- **Dialog auf breiten Bildschirmen:** Ab 768 px öffnen die Einstellungen als
  ca. 1296 × 800 px großer Dialog über der App; **Escape** oder `✕` schließen
  und führen an den vorherigen Ort zurück. Auf dem Telefon bleibt die volle
  Seite.
- **Navigation:** Öffnet bei **Darstellung & Sprache**, mit fokussiertem
  Suchfeld und flacher Liste in Gruppen **Konto** (mit Name und
  **Übersicht**), **Arbeitsbereich**, **Funktionen** und **Instanz** (mit
  eigener **Übersicht**). Nichts klappt zu; ein Punkt markiert Warnungen.
  Suchtreffer zeigen auch Einstellungen oberhalb der gewählten Stufe.
- **Flache Abschnitte:** Seiten verlieren Breadcrumb, Symbolkachel und
  Stufenmarken; Karten werden flache Abschnitte, segmentierte Auswahlen
  werden Aufklappmenüs, Seitenreiter ein durchgehendes scrollbares Blatt.
- **Benachrichtigungen nach Kanal:** Eine Seite mit **Ton**, **Push**,
  **E-Mail-Zusammenfassung** und **Chat-Apps**, darunter **Nach Art
  anpassen** als Tabelle der Arten; verbundene Chat-Apps erscheinen als
  Zeilen.
- **Arbeitsbereichsmenü:** Die ersten Zeilen sind **Einstellungen** und für
  Eigentümer **Mitglieder einladen**.
- **Offline-Angebot:** Überdeckt die Einstellungen nicht mehr; die
  Einstellungsseite bleibt bedienbar.
- **Darstellung & Sprache:** Enthält zusätzlich zu allgemeinen Optionen die
  Karten für Erscheinungsbild, Sprache und Theme-Karten mit Vorschau.

### Screenshots

![Einstellungen als großer Dialog mit flacher Navigation und Suchfeld (Desktop, hell)](notion-style-screenshots/einstellungen-desktop-hell.webp)

![Einstellungen im dunklen Modus (Desktop, dunkel)](notion-style-screenshots/einstellungen-desktop-dunkel.webp)

![Einstellungen auf dem Telefon als eigene Seite mit Karten (Telefon, dunkel)](notion-style-screenshots/einstellungen-telefon-dunkel.webp)

![Darstellung & Sprache mit Theme-Karten und K-Note als eingebautem Theme (Desktop, hell)](notion-style-screenshots/einstellungen-themes-desktop-hell.webp)

## Benutzte Farb-, Form- und Bewegungsregeln

- `--radius-control` (7 px) für Knöpfe, Felder, Tabs, Menüeinträge und Chips;
  `--radius` (10 px) für Karten/Menüs; Dialoge 12 px mit 20 px Innenabstand;
  Menüeinträge mindestens 32 px, auf Touchscreens 44 px.
- Fokus als `:focus-visible` mit 2-px-`--blue`-Outline (in Listen/Tabs nach
  innen), Hover nur bei `hover: hover`, Maus-Gedrückt `scale: 0.98`,
  deaktiviert `opacity: 0.45`.
- Bewegung aus `--motion-fast` 100 ms, `--motion-base` 150 ms,
  `--motion-slow` 200 ms; Menüs/Popover 200 ms mit Einblenden und Skalierung,
  reduzierte Bewegung 70 ms; der Kalendermonat gleitet 16 px von der Seite
  herein; `prefers-reduced-motion` schaltet ab.
- Schwebende Menüs, Dialoge und Popover nutzen warme Schatten; die
  Scrollleiste ist 12 px breit mit 8-px-Griff.

## Nicht übernommen / bewusst K-Note-eigen

- Marke, Logo und Wortmarke bleiben **K-Note** (Instrument-Serif nur für
  Markenmomente); das Designsystem heißt „Papier und Tinte“ und behält
  eigene Farbtoken, Weißraum und die ultramarine Akzentfarbe.
- Tastaturkürzel, Formulare, Sicherheits- und Datenschutzverhalten bleiben
  Flowplan; Notion dient nur als Referenz für Oberfläche und Interaktion.
- Die öffentlichen Produktseiten (Flowplan-Website, docs.flowplan.org) sind
  nicht Teil dieses Forks und werden hier nicht beschrieben.

## Quellen und Umsetzung

Die Änderungen kamen über die Notion-Parity-PRs des Forks und die
anschließenden K-Note-Anpassungen:

- **PR #8–#25:** Sidebar & Customize-Modus, Editor-Blöcke, Tabellenansicht,
  Weitere Ansichten, Seitenkopf/Teilen/Seitenmenü, neue Seite/Papierkorb,
  Posteingang/Kommentare, Schnellsuche, Einstellungen,
  Datenbank-Werkzeugleiste, Datensatz-Peek, sowie Parity-Runden 3 für
  Sidebar, Editor, Tabellen und Ansichten.
- **K-Note-Branch `k-note` (Dezember 2026):** Arbeitsbereichsmenü-Kopf und
  Breite, Hilfe-Menü mit Über/Was ist neu, Entfernen von Verlaufspfeilen und
  Dokumentlisten-Knopf, Start-Chips ans Seitenende, kein
  „Unterseite hinzufügen“ auf Seiten, versteckte Standardordner/-Dokument-
  Symbole, 20-px-Symbolboxen, Systemschriften, `--muted`-Aufhellung,
  Schriftgrößen- und Abstandsfeinheiten. Nach dem Merge vom 23.12.2026 wurden
  außerdem die neuen Upstream-Bereiche an K-Note angepasst: Themes (K-Note als
  eingebautes Standard-Theme), Displays/Räume/Calls auf Displays, Flowlets,
  KI für Bilder sowie Chat-Filter-Tab, Telefonzeilen und Flowlet-Versionen
  (`a3e79d3e7`, `2209b74f7`, `19db68c7c`, `e0989eab5`).
- **Verbindliche Detailregeln:** [DESIGN.md](../DESIGN.md). Die öffentliche
  Nutzerdokumentation in `docs/content/docs/` (Deutsch und Englisch) ist zu
  den jeweiligen Funktionen nachgezogen. Die Screenshots in
  [`docs/notion-style-screenshots/`](notion-style-screenshots/) gehören zu
  diesem Dokument und werden mit der UI-Galerie bzw. denselben Startdaten
  erzeugt.
