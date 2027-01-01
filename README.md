# OpenCalendar

[![Symcon](https://img.shields.io/badge/Symcon-PHPModul-555555.svg)](https://www.symcon.de)
[![Modul Version](https://img.shields.io/badge/Modul%20Version-2.1-blue.svg)](library.json)
[![Symcon Version](https://img.shields.io/badge/Symcon%20Version-9.0%2B-brightgreen.svg)](https://www.symcon.de)<br>
[![License](https://img.shields.io/badge/License-PolyForm--Noncommercial--1.0.0-brightgreen.svg)](LICENSE)
[![Check Style](https://github.com/Burki24/OpenCalendar/actions/workflows/style.yml/badge.svg?branch=main)](https://github.com/Burki24/OpenCalendar/actions/workflows/style.yml?query=branch%3Amain)
[![Run Tests](https://github.com/Burki24/OpenCalendar/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/Burki24/OpenCalendar/actions/workflows/tests.yml?query=branch%3Amain)

[![PayPal.Me](https://img.shields.io/badge/PayPal-Me-lightblue.svg)](#spenden)

<img width="1672" height="941" alt="exec-2745150d-8d12-4fbc-acab-0d2c7ff68cf3" src="https://github.com/user-attachments/assets/0acec8d0-4d98-44ed-9c22-24f086832890" />

OpenCalendar ist eine Anwendung für Symcon, mit der Nutzer ihre Online-Kalender verbinden, synchronisieren, anzeigen und bearbeiten können. Unterstützt werden Apple iCloud, Google Calendar, Microsoft 365/Outlook.com, generische CalDAV-Server sowie schreibgeschützte ICS-/Webcal-Abonnements.
Die gefundenen Kalender können einzeln synchronisiert, in einer gemeinsamen Kachel angezeigt und optional als interaktive HTML-Seite in IPSView verwendet werden.
Nach einem Neustart oder einer Konfigurationsänderung zeigt die Kalender Ansicht
zunächst die verfügbaren Daten an. Sobald alle ausgewählten aktiven Kalender
startbereit sind, aktualisiert sie Kachel und IPSView erneut.

Für externe Kalender, einschließlich schreibgeschützter ICS-/Webcal-Feeds ohne eigene Farbe, lässt sich in der jeweiligen **Kalender**-Instanz eine optionale **Anzeigefarbe** wählen. Sie gilt für Kachel und IPSView, ohne die Farbe beim Anbieter zu ändern.
In der Kalender Ansicht lassen sich optionale Buchstaben-Schaltflächen für
häufig verwendete Ansichten direkt in der Kopfzeile konfigurieren. Sie schalten
Kachel und IPSView ohne Auswahlmenü um; die Wahl bleibt pro Client gespeichert.
In schmalen Ansichten verwendet die Kopfzeile kurze numerische Datumsangaben.
Bis 560 CSS-Pixel Kachelbreite stehen die Bedienelemente in zwei Reihen; auf
breiteren Tablets bleiben sie in einer Reihe. Bei Platzmangel lassen sich die
Schnellansichten seitlich wischen.

Umfangreiche Terminlisten werden intern seitenweise zwischen Konto, Kalender und
Kalenderansicht übertragen. Online-ICS-/Webcal-Feeds und lokal importierte
ICS-Dateien dürfen jeweils höchstens 16 MiB groß sein. Innerhalb dieser Grenze
müssen umfangreiche Kalenderdateien nicht manuell aufgeteilt werden.

**Datenschutz:** [Datenschutzhinweise](PRIVACY.md)
**Nutzungsbedingungen:** [Nutzungsbedingungen](TERMS.md)

## Voraussetzungen

- Symcon ab Version 9.0
- für Online-Kalender Netzwerkzugriff des Symcon-Servers auf den jeweiligen Kalenderdienst
- für Google und Microsoft eine aktive Symcon-Connect-Verbindung; eine eigene
  OAuth-Client-ID oder ein eigener Clientschlüssel ist nicht erforderlich
- für Apple iCloud ein anwendungsspezifisches Apple-Passwort

## Schnellstart

1. OpenCalendar über den Symcon Module Store installieren.
2. Über **Instanz hinzufügen** eine Instanz **Kalender Konto** anlegen.
3. Den gewünschten Anbieter auswählen und die angezeigten Zugangsdaten beziehungsweise den OAuth-Login einrichten.
4. **Verbindung testen** ausführen. Erst bei erfolgreichem Test die Kontokonfiguration übernehmen.
5. **Jetzt synchronisieren** ausführen, damit die verfügbaren Kalender gefunden werden.
6. Über **Instanz hinzufügen** einen **Kalender Konfigurator** anlegen. Im Dialog das zuvor eingerichtete **Kalender Konto** als übergeordnete Instanz wählen. Ist bereits ein Konfigurator vorhanden, lässt sich die Verbindung über das Zahnrad und **Gateway ändern** kontrollieren oder anpassen.
7. Den Konfigurator öffnen und **Kalender aktualisieren** verwenden. In der Liste die gewünschten Kalender über **Erstellen** beziehungsweise **Alle erstellen** anlegen.
8. Optional eine Instanz **Kalender Ansicht** erstellen, die gewünschten Kalenderinstanzen auswählen und die Ansicht in der Kachelvisualisierung oder in IPSView platzieren.

### Lokalen Kalender anlegen

Für Termine ohne externen Anbieter oder Synchronisierung über **Instanz hinzufügen** ein **Kalender Konto** anlegen und als Anbieter **Symcon - Kalender** wählen. Name und Farbe festlegen, das Konto aktivieren und anschließend einen damit verbundenen **Kalender Konfigurator** öffnen. Dort den angebotenen lokalen Kalender über **Erstellen** anlegen. Der Kalender wird dauerhaft in Symcon gespeichert; Cache leeren entfernt nur die Anzeige-Daten, nicht die Originaltermine. Daher gehören Konto und Kalenderinstanz in die Symcon-Backups.

Die ausführlichen Einstellungen der Anbieter sind in der Dokumentation des
[Kalender Kontos](Kalender%20Konto) beschrieben.

## Visu Toolkit

Öffne in der [Kalender Ansicht](Kalender%20Ansicht/README.md) **Anzeigeoptionen** für die Kachel oder **IPSView** für die zweite Ausgabe.

Mit dem [Visu Toolkit von Heiko (pitti)](https://community.symcon.de/t/modul-visu-toolkit-html-kacheln-ohne-flackern/145216) kann eine **Visu Zentrale** die Farben mehrerer Ansichten steuern. Die Farben werden automatisch zugeordnet. Die eigene Gestaltung funktioniert auch ohne Toolkit.

1. Richte im Visu Toolkit eine **Visu Zentrale** ein. Für das vollständige Design brauchst du Visu Toolkit ab Version 1.5 und eine Kachelvisualisierung mit eigenem Design. Wähle diese Visualisierung in der Zentrale aus.
2. Öffne den Designer der gewünschten Ausgabe. Wähle unter **Gestaltungsquelle** die Zentrale und den gewünschten Umfang. Bei mehreren Zentralen helfen Name und Instanz-ID bei der Auswahl.
3. Speichere mit **Übernehmen**. Prüfe danach im Designer, welche Farben die Zentrale liefert.

| Gestaltungsquelle | Wirkung |
| --- | --- |
| **Eigene Gestaltung verwenden** | Das ist die Voreinstellung. Mit dieser Wahl gelten wieder die gespeicherten lokalen Einstellungen. |
| **Farben aus Visu Toolkit übernehmen** | Die Ansicht übernimmt die passenden Palettenfarben und Farbrollen. |
| **Vollständiges Design aus Visu Toolkit übernehmen** | Zusätzlich gelten die passenden Designwerte der Kachelvisualisierung, etwa für Hintergrund, Text und Akzent. |

**Farbrollen** beschreiben, wofür eine Farbe steht. Das Toolkit unterscheidet Information (`info`), Erfolg (`ok`), Warnung (`warning`), Fehler (`error`), Ereignis (`event`), Aufgabe (`task`), Neutral (`neutral`) und Alle (`all`). Jede Ansicht nutzt die für sie passenden Rollen.

Die Markierung rechts steht für **Ereignis** bei Terminen, **Aufgabe** bei offenen Aufgaben und **Erfolg** bei erledigten Aufgaben. Die Kalender- und Terminfarben links bleiben erhalten.

Beim vollständigen Design hat die **Design-Akzentfarbe** für Auswahl und Fokus Vorrang. Fehlt sie, gilt die bisherige Farbzuordnung.

**Textkontrast der Auswahl automatisch korrigieren (Design-Akzentfarbe)** ist standardmäßig aus. Schalte die Option ein, wenn der Auswahltext auf der übernommenen Akzentfarbe schwer lesbar ist. Bei einem Kontrast unter 4,5:1 wechselt die Schrift zu Schwarz oder Weiß. Die gespeicherten Farben bleiben erhalten.

**Wenn die Auswahl oder Farben fehlen**

- Ohne kompatible Zentrale und ohne gespeicherte Zuordnung bleibt die Auswahl ausgeblendet.
- Beim vollständigen Design bedeutet **16/16**, dass die Zentrale alle 16 Designparameter liefert. Welche davon die Ansicht verwendet, hängt vom Modul ab.
- Fehlt das eigene Design, bleiben die verfügbaren Toolkit-Farben aktiv. Für fehlende Werte und bei Ausfall der Zentrale gelten die bisherigen Einstellungen.

Kachel und IPSView haben jeweils eine eigene **Gestaltungsquelle**. In IPSView gilt die Übernahme nur für den eigenen Stil. Vorlagen und Medien behalten ihre Gestaltung. Vorhandene Verknüpfungen für Statusfarben bleiben erhalten.

## IPSView-Stile

<img width="1391" height="1131" alt="image" src="https://github.com/user-attachments/assets/d1b24f92-431e-4842-93ce-8307e7f8110e" />

Die **Kalender Ansicht** verwendet für die optionale IPSView-Ausgabe das zentrale
IPSView-Stilsystem aus `Symcon_ModuleHelper`. Die Stilquelle wird direkt in der
Instanzkonfiguration gewählt. Zur Verfügung stehen ein vollständig
benutzerdefinierter Stil, ein IPSView-Medienobjekt, ein **Stilprofil** (Style Profile V1) sowie
die festen Vorgaben **Helle Vorgabe**, **Dunkle Vorgabe**, **Hell**, **Dunkel**,
**Warm**, **Kühl**, **Erdig**, **Wasser** und **Sonnig**.

Bei einer Vorgabe zeigt die Konfiguration die **tatsächlich wirksamen Farben,
Deckkräfte, Schriftwerte, Rahmen- und Schattenparameter** an. Diese Werte sind
schreibgeschützt, damit die zuvor gespeicherten benutzerdefinierten Einstellungen
nicht durch bloßes Ausprobieren eines Stils überschrieben werden. Mit
**In benutzerdefinierten Stil übernehmen** kann die aktuelle Vorgabe vollständig
als Ausgangspunkt kopiert und anschließend individuell verändert werden.

Zusätzlich bildet der gemeinsame `IPSViewStyleConfigurationHelper` die **109
nativen IPSView-Farbfelder in 15 Gruppen** ab: Basis, Assoziationen, Tabs,
Switch, Slider, Fortschrittsanzeige, Kreis, Flow, Gauge, Schatten/Raster, Dialog,
Chart, Schedule, Event und Kalender. Die nativen Felder erben standardmäßig aus
den semantischen Designrollen. Im benutzerdefinierten Stil kann jedes Feld
einzeln mit **Abweichend** überschrieben werden. Eine manuelle Farbänderung
aktiviert die Abweichung automatisch; beim Deaktivieren wird der Override entfernt
und das Feld folgt wieder seinem geerbten Wert. Bei allen anderen Stilquellen
werden die aufgelösten nativen Farben schreibgeschützt angezeigt.

`ColorView` und `ColorPage` bleiben dabei bewusst getrennt: `ColorView` steuert den
Hintergrund der gesamten View, `ColorPage` den Seitenhintergrund. Fehlt in einem
importierten `.ipsView`-Dokument `ColorView`, verwendet OpenCalendar dafür den
nativen IPSView-Standard `#404040`; `ColorPage` wird nicht als Ersatz verwendet.
Style Profile V1 kann neben den semantischen Designwerten auch native Overrides
transportieren.

Die gemeinsame Typografie unterstützt die IPSView-Schriften **Roboto**,
**Roboto Mono**, **Open Sans**, **PT Sans**, **Dancing Script**, **Bebas Neue**,
**Indie Flower** und **Segment7**. Verfügbare Schriftschnitte werden abhängig von
der jeweiligen Schrift angeboten und in der IPSView-Ausgabe einschließlich
Normal/Fett und Kursiv korrekt angewendet.

OpenCalendar dient als Referenz-Consumer für **Style Profile V1** aus dem
IPSViewAssistant. Die Tests verwenden ein vom Assistant exportiertes vollständiges
Referenzprofil und prüfen Farben samt unabhängigen Deckkräften, Typografie mit
Schriftfamilie, Schriftschnitt, Größe und Skalierung, Rahmen und Linien sowie
Schatten und Effekte. Das Profil bleibt dabei im zentralen kanonischen Format
verlustfrei validier- und erneut serialisierbar.

Kalender- und Terminfarben bleiben fachliche Inhaltsfarben von OpenCalendar und
werden nicht durch die globale IPSView-Stilquelle ersetzt. Die ausführliche
Einrichtung befindet sich in der
[Dokumentation der Kalender Ansicht](Kalender%20Ansicht#einrichtung-in-ipsview).

## Anbieter im Überblick

Anbieter | Benötigte Angaben | Zugriff
--- | --- | ---
Apple iCloud | Apple-ID und anwendungsspezifisches Passwort | Lesen und Schreiben entsprechend den Kalenderrechten
Google Calendar | Öffentlich freigegebene und von Google verifizierte OpenCalendar-OAuth-Anwendung über Symcon | Lesen und Schreiben entsprechend den Google-Kalenderrechten
Microsoft 365/Outlook.com | Zentrale OpenCalendar-OAuth-Anwendung über Symcon | Lesen und Schreiben entsprechend den Microsoft-Kalenderrechten
CalDAV | Server-URL, Benutzername und Passwort | Lesen und Schreiben entsprechend den Serverrechten
ICS/Webcal | Eine oder mehrere Feed-URLs (öffentlich, Zugriffsschlüssel oder Benutzername/Passwort) oder lokale ICS-Dateien vom Arbeitsrechner | Schreibgeschützt

Wenn Google das Abfragelimit meldet, bleibt der letzte erfolgreiche Kalenderstand
verfügbar. Wie Sie erkennen, ob die Daten aktuell sind, steht unter
[Google-Abfragelimit](Kalender/README.md#google-abfragelimit).

## Kalender immer über den Konfigurator anlegen

**Kalender-Instanzen sollen ausschließlich aus der Liste des Kalender
Konfigurators erstellt werden.**

Der Konfigurator übernimmt automatisch den Kalendernamen, die interne
Kalender-ID, die Anbieter-ID, die Farbe, die Schreibrechte und die Verbindung
zum aktuell gewählten Kalender Konto. Manuell angelegte oder kopierte
Kalender-Instanzen besitzen diese vollständige Identität nicht. Sie dürfen daher
nicht lediglich über **Gateway ändern** mit einem Konto verbunden werden.

Nach der Erstellung dürfen Kalender-Instanzen im Objektbaum beliebig verschoben
oder umbenannt werden. Ihre technische Zuordnung bleibt dabei erhalten.

## Mehrere Kalenderkonten

Für mehrere Konten gibt es zwei unterstützte Arbeitsweisen:

- **Ein Konfigurator je Konto** ist die empfohlene und übersichtlichste Variante.
  Jeder Konfigurator bleibt dauerhaft mit seinem Kalender Konto verbunden.
- **Ein gemeinsamer Konfigurator** kann nacheinander für mehrere Konten verwendet
  werden. Dazu im Konfigurator über das Zahnrad **Gateway ändern** wählen, das
  gewünschte Kalender Konto verbinden und anschließend zwingend
  **Kalender aktualisieren** ausführen.

Der Konfigurator zeigt immer nur Kalender und bestehende Kalender-Instanzen des
aktuell verbundenen Kontos. Bereits erzeugte Kalender-Instanzen bleiben beim
Wechsel mit ihrem ursprünglichen Konto verbunden und erscheinen wieder, sobald
der Konfigurator erneut mit diesem Konto verbunden wird.

Diese Wiederverwendung entspricht dem von Symcon vorgesehenen Austausch einer
übergeordneten Instanz. Die Kalender-Instanzen selbst werden weiterhin nur aus
der aktuellen Konfiguratorliste erstellt. Weitere Hintergründe enthält die
[Dokumentation des Kalender Konfigurators](Kalender%20Konfigurator).

## Google-Serientermine

In beschreibbaren Google-Kalendern unterstützt OpenCalendar Serientermine
vollständig im gemeinsamen Dialog-Workflow der Kachelvisualisierung und IPSView.

- Neue Serien können **täglich, wöchentlich, monatlich oder jährlich** angelegt
  werden. Unterstützt werden ein frei wählbares Intervall, bei Wochenserien
  mehrere Wochentage sowie die Endarten **Nie**, **Nach Anzahl** und
  **Am Datum**.
- Bei zeitgebundenen Serien wird die Zeitzone des Google-Kalenders verwendet,
  damit die lokale Uhrzeit auch über Sommer-/Winterzeitwechsel erhalten bleibt.
- Einzelne Serienvorkommnisse können bearbeitet und gelöscht werden.
- **Diesen und alle folgenden Termine** können gemeinsam bearbeitet und
  gelöscht werden. Beim Bearbeiten wird die Serie am gewählten Vorkommnis
  geteilt; der zurückliegende Teil bleibt unverändert. Beim Löschen endet die
  Serie unmittelbar vor dem gewählten Vorkommnis.
- Die **gesamte Serie** kann bearbeitet oder gelöscht werden.
- Komplexe Wiederholungsregeln, die OpenCalendar nicht verlustfrei in seinem
  Serieneditor abbilden kann, werden nicht automatisch geteilt oder vereinfacht.

## Microsoft-Serientermine

In beschreibbaren Microsoft-365-/Outlook.com-Kalendern können neue Terminserien
mit demselben gemeinsamen Serieneditor wie bei Google angelegt werden. Unterstützt
werden tägliche, wöchentliche, monatliche und jährliche Wiederholungen, Intervalle,
mehrere Wochentage sowie die Endarten **Nie**, **Nach Anzahl** und **Am Datum**.
Für zeitgebundene Serien wird die vom Client beziehungsweise über die PHP-API
übergebene Zeitzone verwendet, damit Microsoft Graph die lokale Uhrzeit der Serie
erhält. Einzelne Vorkommnisse bestehender Microsoft-Serien können gezielt
bearbeitet oder gelöscht werden, ohne die übrigen Vorkommnisse der Serie zu ändern.
Auch die **gesamte Microsoft-Serie** kann bearbeitet oder gelöscht werden. Beim
Bearbeiten wird der Serien-Master geladen; Wiederholungsmuster, die dem gemeinsamen
OpenCalendar-Serieneditor entsprechen, können dabei ebenfalls geändert werden.
**Diesen und alle folgenden Termine** wird wie bei Google durch ein sicheres Teilen
der Serie umgesetzt: Der bisherige Serienteil endet unmittelbar vor dem gewählten
Vorkommnis und beim Bearbeiten wird ab dort eine neue Serie angelegt. Bei nummerierten
Serien wird die verbleibende Anzahl übernommen. Beim Löschen wird nur der vordere
Serienteil behalten. Bereits vorhandene Ausnahmen ab dem Trennpunkt werden beim
Bearbeiten nicht in den neuen Serienteil übernommen. Komplexere Microsoft-Muster
bleiben erhalten, werden aber nicht verlustbehaftet im Serieneditor vereinfacht.

## Apple/iCloud- und CalDAV-Serientermine

Beschreibbare Apple-iCloud- und generische CalDAV-Kalender können neue Terminserien
mit demselben gemeinsamen Serieneditor wie Google und Microsoft anlegen. Unterstützt
werden tägliche, wöchentliche, monatliche und jährliche Wiederholungen, Intervalle,
mehrere Wochentage sowie die Endarten **Nie**, **Nach Anzahl** und **Am Datum**.

OpenCalendar speichert die Serie als RFC-5545-`RRULE` im CalDAV-Kalenderobjekt.
Zeitgebundene Serien werden mit der lokalen Zeitzone und einem passenden
`VTIMEZONE`-Block geschrieben, damit die lokale Uhrzeit auch über
Sommer-/Winterzeitwechsel erhalten bleibt. Apple iCloud verwendet denselben
CalDAV-Pfad wie andere Server.

Zusätzlich können einzelne Vorkommnisse bestehender Apple-iCloud- und
CalDAV-Serien bearbeitet und gelöscht werden. Beim Bearbeiten schreibt
OpenCalendar eine `RECURRENCE-ID`-Ausnahme in das bestehende Kalenderobjekt; beim
Löschen wird das ausgewählte Vorkommnis über `EXDATE` ausgeschlossen. Auch die
**vollständige Serie** kann bearbeitet oder gelöscht werden. OpenCalendar lädt den
Serien-Master dabei direkt über die bereits bekannte CalDAV-Ressource. Einfache
RRULEs können im gemeinsamen Serieneditor geändert werden; komplexere Regeln bleiben
erhalten und werden nicht verlustbehaftet vereinfacht.

Auch **Diesen und alle folgenden Termine** wird für unterstützte RRULEs verarbeitet.
Beim Bearbeiten legt OpenCalendar ab dem gewählten Vorkommnis zuerst eine neue
CalDAV-Serie an und kürzt anschließend die ursprüngliche Serie unmittelbar davor.
Bei nummerierten Serien übernimmt der neue Teil nur die verbleibende Anzahl;
vorhandene Ausnahmen ab dem Trennpunkt werden bewusst zurückgesetzt. Beim Löschen
wird nur die ursprüngliche Serie vor dem gewählten Vorkommnis beendet. Beginnt die
Auswahl mit dem ersten Vorkommnis, wird die bestehende Serie direkt geändert bzw.
gelöscht, ohne einen zweiten Serienteil anzulegen.

## Jahresereignisse

OpenCalendar kann jährlich wiederkehrende persönliche Ereignisse als
**Geburtstag**, **Jahrestag**, **Hochzeitstag** oder **Todestag** verwalten. Der
Typ und das ursprüngliche Ausgangsdatum werden als lokale OpenCalendar-Metadaten
gespeichert; der Terminname beim Kalenderanbieter bleibt unverändert. In der
Kachelvisualisierung und in IPSView wird die Zahl der vergangenen Jahre
dynamisch ergänzt, beispielsweise `Max Mustermann (33J)`.

Für Skripte stehen providerneutrale PHP-Funktionen zur Verfügung. Auf Ebene einer
einzelnen Kalenderinstanz können Jahresereignisse mit
`IPSKAL_GetAnniversaryList()` gelesen und mit `IPSKAL_SetAnniversary()` markiert
oder geändert werden. `IPSKAL_GetBirthdayList()` bleibt als kompatibler
Geburtstags-Spezialfall erhalten. Über die **Kalender Ansicht** liefert
`IPSKALVIEW_GetAnniversaryList()` wahlweise alle ausgewählten Kalender oder eine
bestimmte Kalenderinstanz und unterstützt sowohl einen frei wählbaren Zeitraum in
Tagen als auch einen Filter nach Ereignistyp. Die vollständige Befehlsreferenz
befindet sich in der Dokumentation der Module **Kalender** und
**Kalender Ansicht**.

## Aufgabentermine

OpenCalendar kann einen gewöhnlichen ganztägigen Termin als
**Aufgabentermin** behandeln. Bei CalDAV und lokalen Kalendern werden die
Aufgabenfelder als RFC-konforme `X-OPENCALENDAR-*`-Eigenschaften gespeichert.
Google Calendar verwendet private `extendedProperties`. Der sichtbare Titel
bleibt bei diesen Anbietern unverändert.

Ist in einer Microsoft-365-Kalenderinstanz eine
**Microsoft-To-Do-Aufgabenliste** ausgewählt, werden neu angelegte
Aufgabentermine dagegen als native Microsoft-To-Do-Aufgaben über Microsoft
Graph gespeichert. Sie erscheinen dadurch sowohl in OpenCalendar als auch in
Microsoft To Do. Normale Termine werden weiterhin ausschließlich im
Outlook-Kalender angelegt. Bereits vorhandene kalenderbasierte Aufgabentermine
bleiben unverändert und werden nicht automatisch in Microsoft To Do migriert.

Wiederholungen nativer Microsoft-To-Do-Aufgaben werden vollständig von
Microsoft verwaltet. OpenCalendar zeigt die von Graph gelieferte aktuelle
Aufgabe an. Microsoft stellt die nächste offene Aufgabe einer Serie nach dem
Erledigen der aktuellen Aufgabe bereit; OpenCalendar übernimmt sie mit der
nächsten Synchronisation. Zukünftige Instanzen werden nicht vorab lokal
erzeugt.

Beim Verschieben einer offenen nativen Microsoft-To-Do-Serienaufgabe wird die
Wiederholung am neuen Datum ausgerichtet. Bei einer wöchentlichen Aufgabe
verschiebt sich damit auch der Wochentag der Folgeaufgaben, beispielsweise
von Dienstag auf Donnerstag. Dies ist keine Kalender-Serienausnahme „nur
diesen Termin verschieben“. Microsoft bleibt für die nächste offene Aufgabe
nach dem Erledigen zuständig; OpenCalendar erzeugt dafür keine Kopie und keine
lokalen Zukunftstermine. Reine Titel- oder Beschreibungsänderungen richten die
Serie nicht neu aus. Der Bearbeitungsdialog weist auf dieses Verhalten hin.

OpenCalendar prüft nach dem Verschieben einer nativen Aufgabenserie, ob Microsoft
für dieselbe Aufgabe das gewünschte Datum in der Symcon-Zeitzone zurückliefert.
Bei einer Abweichung wird die Aufgabe einmal erneut gelesen. Bleibt die Abweichung
bestehen, erscheint eine Fehlermeldung statt einer Erfolgsbestätigung. Eine zugleich
angeforderte Erledigung wird dann nicht gesendet. Die Serienänderung kann bei
Microsoft bereits gespeichert sein: bitte synchronisieren und die Aufgabe in
Microsoft To Do prüfen, bevor die Änderung erneut versucht wird.
Diese Kontrolle behebt noch nicht die beobachtete UTC-Mitternacht-Abweichung
in westlichen Zeitzonen. Es erfolgt weder eine pauschale Tagverschiebung noch
ein automatischer Korrekturschreibzugriff, der zusätzliche Aufgaben erzeugen könnte.

Beim Erstellen oder Bearbeiten wird im Termindialog **Aufgabentermin** aktiviert.
Aufgabentermine sind bewusst ganztägig und dauern genau einen Tag. Sie dürfen
auch wiederkehrend sein. Intern unterscheidet OpenCalendar den Aufgabenstatus
und die Nachziehstrategie. In iCalendar werden diese Felder so abgelegt:

- `X-OPENCALENDAR-TASK:TRUE`
- `X-OPENCALENDAR-TASK-STATUS:OPEN` beziehungsweise `COMPLETED`
- `X-OPENCALENDAR-ROLL-FORWARD:OCCURRENCE`, `FOLLOWING` oder `DISABLED`

In der Kalenderansicht öffnet ein Klick auf den Eintrag die Termindetails. Dort
kann die Aufgabe mit **Als erledigt markieren** abgeschlossen und mit
**Aufgabe wieder öffnen** erneut aktiviert werden. Der eigentliche Titel wird im
Editor ohne technische Metadaten angezeigt. Bestehende ASCII-Marker
(`[OC:TODO]`, `[OC:DONE]`, `FOLLOW`, `KEEP`) und die früher verwendeten
grafischen Kästchen (`☐`, `☑`) werden weiterhin gelesen. Bei der nächsten
Aufgabenänderung migrieren CalDAV, lokale Kalender und Google Calendar den
Eintrag auf die strukturierte Speicherung und entfernen den Marker aus dem Titel.

Bei kalenderbasierten Aufgabenterminen wird eine offene Aufgabe, deren Datum vor
dem aktuellen lokalen Tag liegt, beim lokalen Tageswechsel und zusätzlich bei
jeder Kalendersynchronisation auf den aktuellen Tag verschoben. Dadurch bleibt
eine nicht erledigte Aufgabe täglich sichtbar. Erledigte Aufgaben werden nicht
mehr verschoben und verbleiben an ihrem zuletzt erreichten Datum. Das
Verschieben ändert den echten Termin beim Kalenderanbieter; es ist keine rein
lokale Anzeige. Native Microsoft-To-Do-Aufgaben behalten dagegen die von
Microsoft verwaltete Fälligkeit und Serienlogik.

Bei einer Aufgabenserie legt **Wenn diese Aufgabe überfällig wird** die
providerunabhängige Regel fest: **Nur diesen Termin nachziehen** verschiebt nur
das offene Vorkommnis auf heute und kennzeichnet es bei Bedarf als Einzeltermin.
**Diesen und alle folgenden Termine verschieben** verschiebt den verbleibenden
Serienteil gemeinsam. **Nicht automatisch nachziehen** lässt die Aufgabe auf
ihrem geplanten Datum, bis sie manuell bearbeitet wird. Die zweite Option wird
nur bei Kalendern angeboten, die „diesen und alle folgenden Termine“ sicher
bearbeiten können. Bereits erledigte Vorkommnisse bleiben in allen Fällen
unverändert.

Die Auswahl **Diesen und alle folgenden Termine verschieben** gilt auch beim
manuellen Ändern des Datums einer Serienaufgabe: Der ausgewählte und alle
folgenden Termine werden gemeinsam verschoben. Beim ersten Vorkommnis betrifft
das die gesamte Serie. Reines
Erledigen oder Umbenennen ohne Datumsänderung betrifft weiterhin nur den
ausgewählten Termin. Beim Verschieben des Serienteils werden bestehende
Ausnahmen innerhalb dieses Teils zurückgesetzt.

Liegt zwischen dem überfälligen und dem heutigen Datum bereits ein weiterer
geplanter Serientermin, führt OpenCalendar den nachgezogenen Termin ohne
Mitverschieben als einzelnen Aufgabentermin weiter. Dadurch bleibt der
ursprüngliche Serienplan unverändert und Microsoft 365 muss kein Vorkommnis über
ein anderes Serienelement hinweg verschieben – eine von Microsoft technisch
abgelehnte Operation.

Aufgabentermine stehen deshalb nur in beschreibbaren Kalendern zur Verfügung.
ICS-/Webcal-Abonnements und lokale ICS-Dateien bleiben schreibgeschützt. Die
Funktion ist bewusst keine Anbindung an Google Tasks: Es werden weder
Google-Aufgabenlisten importiert noch bestehende Einträge aus „Meine Aufgaben“
synchronisiert.

## Bekannte Einschränkungen

- **Diesen und alle folgenden Termine** wird bei Microsoft-Onlinebesprechungen und
  Serien mit Anhängen nicht automatisch geteilt, weil diese Daten beim Erzeugen des
  neuen Serienteils nicht verlustfrei übernommen werden können.
- ICS-/Webcal-Abonnements und lokal importierte ICS-Dateien sind grundsätzlich schreibgeschützt.
- Die IPSView-Ausgabe benötigt im HTML-Box-Steuerelement den Renderer
  **Browser des Clients** oder **Automatisch**, da die Bedienung JavaScript
  verwendet.

## Datenschutz und externe Dienste

OpenCalendar verarbeitet Konto-, Kalender- und Termindaten grundsätzlich auf der
eigenen Symcon-Installation. Das Modul enthält keine eigene Telemetrie und
übermittelt Kalenderinhalte nicht an einen Backenddienst des Modulautors. Bei
OAuth-Anbindungen werden die jeweils notwendigen Dienste von Google, Microsoft
und Symcon verwendet. Die Google-OAuth-Anwendung von OpenCalendar ist öffentlich
freigegeben und von Google verifiziert. Anwender benötigen weder ein eigenes
Google-Cloud-Projekt noch eine eigene Client-ID oder einen Clientschlüssel. Für
Google und Microsoft werden die für Anmeldung und Token-Aktualisierung
erforderlichen OAuth-Daten über den zentralen Symcon-OAuth-Dienst verarbeitet;
Kalender- und Termininhalte werden direkt zwischen der lokalen
Symcon-Installation und dem jeweiligen Kalenderanbieter übertragen.

Vor dem Verbinden eines externen Kontos sollten die
[Datenschutzhinweise](PRIVACY.md) gelesen werden. Ergänzend gelten die
[Nutzungsbedingungen](TERMS.md) sowie die Bedingungen der jeweils verwendeten
Drittanbieter.

## Enthaltene Module

- **Kalender Konto** ([Dokumentation](Kalender%20Konto))

  Verbindet die unterstützten Anbieter und stellt deren Kalender bereit.
- **Kalender Konfigurator** ([Dokumentation](Kalender%20Konfigurator))

  Findet die Kalender des aktuell verbundenen Kontos und legt vollständig
  konfigurierte Kalender-Instanzen an.
- **Kalender** ([Dokumentation](Kalender))

  Repräsentiert einen einzelnen Online-Kalender und synchronisiert dessen
  Termine.
- **Kalender Ansicht** ([Dokumentation](Kalender%20Ansicht))

  Führt mehrere Kalender in einer responsiven Kachel- oder IPSView-Ansicht
  zusammen und stellt die ausgewählten Kalender zusätzlich providerübergreifend
  über PHP-Funktionen für Tages- und Datumsbereichsabfragen sowie für
  Jahresereignisse bereit. Neben der vollständigen Ausgabe stehen kompakte
  Varianten für einfache Skripte zur Verfügung. Leere HTML-Hüllen von
  Anbieterbeschreibungen erscheinen in den Termindetails nicht als leere Fläche.

## Debug-Ausgaben

Der native Symcon-Debug zeigt deutsche Meldungen mit Funktion, Zeile, Vorgang
und Ergebnis sowie Aktionen und Schnittstellenübergaben. Private Inhalte und
Zugangsdaten bleiben geschützt. Details und Abnahme: [Debug-Aufbau](docs/DEBUG_OUTPUT.md).

## Spenden

In der Instanzkonfiguration öffnet das PayPal-Logo unter **Spenden / Schenkung** die PayPal.Me-Seite des Autors.

Mit einer freiwilligen Spende kannst du die Weiterentwicklung dieses Projekts unterstützen.

[![PayPal.Me](https://img.shields.io/badge/PayPal-Me-lightblue.svg)](https://www.paypal.me/BurkhardKneiseler)
