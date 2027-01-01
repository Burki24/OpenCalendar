# OpenCalendar

[![Symcon](https://img.shields.io/badge/Symcon-PHPModul-555555.svg)](https://www.symcon.de)
[![Modul Version](https://img.shields.io/badge/Modul%20Version-3.0-blue.svg)](library.json)
[![Symcon Version](https://img.shields.io/badge/Symcon%20Version-9.1%2B-brightgreen.svg)](https://www.symcon.de)<br>
[![License](https://img.shields.io/badge/License-PolyForm--Noncommercial--1.0.0-brightgreen.svg)](LICENSE)
[![Check Style](https://github.com/Burki24/OpenCalendar/actions/workflows/style.yml/badge.svg?branch=main)](https://github.com/Burki24/OpenCalendar/actions/workflows/style.yml?query=branch%3Amain)
[![Run Tests](https://github.com/Burki24/OpenCalendar/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/Burki24/OpenCalendar/actions/workflows/tests.yml?query=branch%3Amain)

OpenCalendar ist eine Anwendung für Symcon, mit der Nutzer ihre Online-Kalender verbinden, synchronisieren, anzeigen und bearbeiten sowie eigene lokale Kalender führen können. Unterstützt werden Apple iCloud, Google Calendar, Microsoft 365/Outlook.com, generische CalDAV-Server, schreibgeschützte ICS-/Webcal-Abonnements und lokale Kalender ohne Anbieter oder Konto.

![OpenCalendar: Kalender und Aufgaben in der Symcon-Kachelvisualisierung und in IPSView](docs/images/opencalendar-readme-hero-design-v2.png)

Die gefundenen Kalender können einzeln synchronisiert, in einer gemeinsamen Kachel angezeigt und optional als interaktive HTML-Seite in IPSView verwendet werden.
Nach einem Neustart oder einer Konfigurationsänderung zeigt die Kalender Ansicht
zunächst die verfügbaren Daten an. Sobald alle ausgewählten aktiven Kalender
startbereit sind, aktualisiert sie Kachel und IPSView erneut.

Für einzelne Termine mit Uhrzeit können in Kachel und IPSView zusätzliche Termine
vor und nach dem Haupttermin im selben Kalender erstellt werden. Sie bleiben
wahlweise unabhängig oder folgen Änderungen und bestätigten Löschungen des
Haupttermins, auch wenn diese beim Anbieter erfolgen. Details stehen in der
[Dokumentation der Kalender Ansicht](Kalender%20Ansicht/README.md#puffertermine-vor-und-nach-einem-termin).
Für die Zusatztermine kann wahlweise der Kalenderanbieter oder ausschließlich
Symcon als Speicherort gewählt werden. Nur in Symcon gespeicherte Puffer sind
für Nutzer der Symcon-Ansicht sichtbar, erscheinen aber nicht beim Anbieter.
Beim Anlegen von Pufferterminen werden die Zeitangaben aus Kachel und IPSView
auch mit Millisekunden verarbeitet.
Wird ein solcher verknüpfter Puffer gelöscht, wird seine Verknüpfung sofort
entfernt; nach dem letzten Puffer ist der Haupttermin wieder verschiebbar.
Die Kalender Ansicht kann in Symcon 9.1 wahlweise zusätzlich als native
HTML-Vollbildansicht angeboten werden; die normale Kachel bleibt dabei erhalten.
In der IPSView-HTML-Ausgabe steht bei Browserfreigabe ebenfalls ein Vollbild-Button
bereit.
Für externe Kalender, einschließlich schreibgeschützter ICS-/Webcal-Feeds ohne eigene Farbe, lässt sich in der jeweiligen **Kalender**-Instanz eine optionale **Anzeigefarbe** wählen. Sie gilt für Kachel und IPSView, ohne die Farbe beim Anbieter zu ändern.
In der Kalender Ansicht lassen sich optionale Buchstaben-Schaltflächen für
häufig verwendete Ansichten direkt in der Kopfzeile konfigurieren. Sie schalten
Kachel und IPSView ohne Auswahlmenü um; die Wahl bleibt pro Client gespeichert.
In schmalen Ansichten verwendet die Kopfzeile kurze numerische Datumsangaben.
Bis 560 CSS-Pixel Kachelbreite stehen die Bedienelemente in zwei Reihen; auf
breiteren Tablets bleiben sie in einer Reihe. Bei Platzmangel lassen sich die
Schnellansichten seitlich wischen.

Ab Version 3.0 steht zusätzlich die **Kalender Einrichtung** als zentraler
Einrichtungsassistent zur Verfügung. Sie führt vom Kalenderanbieter über das
Kalender Konto und die Kalenderauswahl bis zur fertigen Kalender Ansicht und
übernimmt dabei die notwendigen technischen Verknüpfungen automatisch.
Für weitere Kalender eines vorhandenen Kontos öffnet **Kalender mit Assistent
hinzufügen** im Kalender Konfigurator die Kalender Einrichtung. Dort führt
**Kalender hinzufügen** direkt über die
Konto- und Kalenderauswahl zur bestehenden oder neuen Kalender Ansicht;
vorhandene Kalenderinstanzen und Ansichtszuordnungen bleiben erhalten.
Ein weiteres ICS/Webcal-Abonnement lässt sich in der Kalender Einrichtung mit
**ICS/Webcal hinzufügen** prüfen und bis zur Kalender Ansicht einrichten, ohne
die übrigen Feeds des Kontos zu ersetzen. Ohne aktives ICS/Webcal-Konto öffnet
derselbe Button den Einrichtungsassistenten mit vorausgewähltem ICS/Webcal.

**Dateianhänge (3.0):** Kalenderinstanz und Kalenderansicht müssen den Zugriff
und den gewünschten Speicherort gesondert freigeben. Lokale Kalender und
Google-Termine können Dateien ausschließlich in Symcon speichern; Google-
Anbieteranhänge werden als bestätigte Links geöffnet. Microsoft-365-Termine,
Microsoft-To-Do-Aufgaben sowie Apple-/CalDAV-Termine unterstützen bei Freigabe
Anbieter-Upload, Download und einzelnes Löschen. ICS-/Webcal-Quellen bleiben
schreibgeschützt. Umfang, Dateigrenzen und Zugriffsvoraussetzungen stehen in der
[Dokumentation der Kalender Ansicht](Kalender%20Ansicht/README.md#anhangsberechtigungen-und-bestehende-anh%C3%A4nge).

Umfangreiche Terminlisten werden intern seitenweise zwischen Konto, Kalender und
Kalenderansicht übertragen. Online-ICS-/Webcal-Feeds und lokal importierte
ICS-Dateien dürfen jeweils höchstens 16 MiB groß sein. Innerhalb dieser Grenze
müssen umfangreiche Kalenderdateien nicht manuell aufgeteilt werden.

**Datenschutz:** [Datenschutzhinweise](PRIVACY.md)  
**Nutzungsbedingungen:** [Nutzungsbedingungen](TERMS.md)

## Lokale Kalender ohne Synchronisierung

Lokale Kalender werden über ein **Kalender Konto** mit dem Anbieter
**Symcon - Kalender** angelegt. Dort werden Name und Farbe festgelegt; ein
verbundener **Kalender Konfigurator** erstellt anschließend die Kalenderinstanz.
Alternativ führt die Discovery-Instanz **Kalender Einrichtung** durch diese
Schritte bis zur Zuordnung in eine neue oder vorhandene Kalender Ansicht.
OAuth, Zugangsdaten, Internetzugriff und eine externe Synchronisation sind dafür
nicht erforderlich.

Einzeltermine, Serien einschließlich Ausnahmen, Aufgabentermine, Erinnerungsangaben,
Status und Verfügbarkeit werden lokal verarbeitet. Lokale und Online-Kalender
können gemeinsam in der Kachelvisualisierung und in IPSView erscheinen. Über die
bestehende Verschieben-Funktion lassen sich unterstützte Termine und Serien auch
zwischen lokalen und externen Kalendern übertragen. Erst eine solche ausdrücklich
gewählte Übertragung sendet die Daten des lokalen Termins an den Zielanbieter.

**Wichtig:** Die lokalen Originaltermine liegen dauerhaft in der Kalender-Instanz,
getrennt vom Anzeige-Cache. Zeitraumänderungen und **Cache leeren** löschen diese
Originale nicht. Das Löschen der Kalender-Instanz löscht jedoch auch ihren lokalen
Originalbestand. Bitte regelmäßige Symcon-Backups erstellen und schützen; es gibt
keine externe Kopie beim Kalenderanbieter. Zusätzlich kann der lokale Kalender
über die Symcon-Konsole oder ein eigenes Skript als ICS-Datei exportiert werden.
Details stehen in der [Kalender-Dokumentation](Kalender/README.md#lokaler-kalender).

## Voraussetzungen

- Symcon ab Version 9.1
- Für Online-Kalender: Netzwerkzugriff des Symcon-Servers auf den jeweiligen Kalenderdienst
- für Google und Microsoft eine aktive Symcon-Connect-Verbindung; eine eigene
  OAuth-Client-ID oder ein eigener Clientschlüssel ist nicht erforderlich
- für Apple iCloud ein anwendungsspezifisches Apple-Passwort

## Schnellstart mit dem Einrichtungsassistenten

Für eine neue OpenCalendar-Konfiguration ist die **Kalender Einrichtung** der
empfohlene Weg.

1. OpenCalendar installieren und über **Instanz hinzufügen** eine Instanz
   **Kalender Einrichtung** anlegen.
2. **Einrichtung starten** wählen.
3. Den gewünschten Kalenderanbieter auswählen. Optional kann der Assistent
   gleichzeitig einen **Kalender Konfigurator** für die spätere Verwaltung
   dieses Kontos anlegen.
4. Ein vorhandenes **Kalender Konto** auswählen oder ein neues Konto einrichten.
   Google und Microsoft verwenden dabei den vorhandenen OAuth-Ablauf; Apple,
   CalDAV und ICS/Webcal werden direkt im Assistenten konfiguriert.
5. Nach erfolgreicher Verbindungsprüfung die gewünschten Kalender auswählen.
6. Eine vorhandene **Kalender Ansicht** auswählen oder eine neue anlegen.
7. Die Zusammenfassung prüfen und die Einrichtung abschließen. Der Assistent legt
   fehlende Kalender-Instanzen an, verbindet sie mit dem richtigen Konto, ordnet
   sie der Kalender Ansicht zu und führt eine abschließende Synchronisations- und
   Funktionsprüfung durch.

Neu angelegte Kalender-Instanzen erhalten zur besseren Unterscheidung den
Provider als Namenspräfix, beispielsweise `O365 - Familie`, `Apple - Privat`,
`Google - Arbeit`, `CalDAV - Familie` oder `ICS - Feiertage`. Bereits vorhandene
und wiederverwendete Instanzen werden nicht automatisch umbenannt.

Auf der Ergebnisseite können fehlgeschlagene Synchronisationen erneut geprüft
werden. Alternativ kann direkt ein weiteres Kalender-Konto eingerichtet werden,
ohne den Assistenten schließen und neu öffnen zu müssen.

Die vollständige Beschreibung des Ablaufs befindet sich in der Dokumentation der
[Kalender Einrichtung](Kalender%20Einrichtung).

## Manuelle Einrichtung

Die bisherige manuelle Einrichtung bleibt weiterhin unterstützt und ist besonders
für gezielte Änderungen an bestehenden Installationen sinnvoll.

1. Eine Instanz **Kalender Konto** anlegen und den gewünschten Anbieter
   konfigurieren.
2. **Verbindung testen** und anschließend **Jetzt synchronisieren**, damit die
   verfügbaren Kalender ermittelt werden.
3. Einen **Kalender Konfigurator** anlegen und mit dem Kalender Konto verbinden.
4. Im Konfigurator **Kalender aktualisieren** ausführen und die gewünschten
   Kalender über **Erstellen** beziehungsweise **Alle erstellen** anlegen.
5. Eine **Kalender Ansicht** anlegen und die gewünschten Kalenderinstanzen
   auswählen.

Die ausführlichen Einstellungen der Anbieter sind in der Dokumentation des
[Kalender Kontos](Kalender%20Konto) beschrieben.

## Visu Toolkit

Öffne in der [Kalender Ansicht](Kalender%20Ansicht/README.md) den **Kachel-Designer** oder den **IPSView-Designer**.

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


![Beispiel der IPSView-Stilkonfiguration mit Farben, Schrift und Effekten](docs/images/opencalendar-ipsview-configuration-combined.png)

Die Abbildung zeigt eine Beispielkonfiguration. Maßgeblich für die verfügbaren
Einstellungen in Version 3.0 ist die folgende Beschreibung.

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

### Farben der Kalenderansicht

Im **Kachel-Designer** stehen Farben, Schriftskalierung in Prozent sowie
Titel und Maximieren zur Verfügung. Der **IPSView-Designer** gruppiert
Ausgabe, Stil und die Breite des Farbbalkens. Die **Farbzuordnung** zeigt
Terminkarten, Meldungen und Dialoge. Die Kalenderfarben der Quellen bleiben
erhalten. Gemeinsame Anzeigeoptionen und Zeiträume gelten für beide Ausgaben.

Der `IPSViewStyleConfigurationHelper` registriert weiterhin 109 native
IPSView-Farben in 15 Gruppen. Die HTML-Ansicht bietet die verwendeten
semantischen Farben an. Gespeicherte native Ausnahmen bleiben erhalten.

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

## Kalender korrekt anlegen

**Kalender-Instanzen sollen über den Einrichtungsassistenten oder den Kalender
Konfigurator erzeugt werden.**

Beide Wege übernehmen die vollständige technische Identität des Kalenders:
interne Kalender-ID, Anbieter-ID, URL, Farbe, Schreibrechte und die Verbindung
zum richtigen Kalender Konto. Manuell angelegte oder kopierte Kalender-Instanzen
besitzen diese vollständige Zuordnung nicht und sollten daher nicht lediglich
über **Gateway ändern** mit einem Konto verbunden werden.

Der **Einrichtungsassistent** ist für die Erst- und Erweiterungseinrichtung
vorgesehen. Der **Kalender Konfigurator** eignet sich besonders für die spätere
Verwaltung eines bereits eingerichteten Kontos, beispielsweise wenn weitere
Kalender hinzukommen. Er kann bei der Einrichtung optional automatisch
mitangelegt werden.

Nach der korrekten Erstellung dürfen Kalender-Instanzen im Objektbaum beliebig
verschoben oder umbenannt werden. Ihre technische Zuordnung bleibt dabei erhalten.

## Mehrere Kalenderkonten

Mehrere Kalenderkonten können direkt nacheinander über die **Kalender
Einrichtung** hinzugefügt werden. Nach Abschluss eines Kontos bietet die
Ergebnisseite an, unmittelbar zur Providerauswahl zurückzukehren und ein weiteres
Konto einzurichten.

Wer zusätzlich Kalender Konfiguratoren verwendet, hat weiterhin zwei
Möglichkeiten:

- **Ein Konfigurator je Konto** ist die übersichtlichste Variante. Jeder
  Konfigurator bleibt dauerhaft mit seinem Kalender Konto verbunden.
- **Ein gemeinsamer Konfigurator** kann nacheinander für mehrere Konten verwendet
  werden. Dazu im Konfigurator über das Zahnrad **Gateway ändern** wählen, das
  gewünschte Kalender Konto verbinden und anschließend zwingend
  **Kalender aktualisieren** ausführen.

Der Konfigurator zeigt immer nur Kalender und bestehende Kalender-Instanzen des
aktuell verbundenen Kontos. Bereits erzeugte Kalender-Instanzen bleiben beim
Wechsel mit ihrem ursprünglichen Konto verbunden und erscheinen wieder, sobald
der Konfigurator erneut mit diesem Konto verbunden wird.

Weitere Hintergründe enthält die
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
- **Diesen und alle folgenden Termine** können gemeinsam bearbeitet oder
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

OpenCalendar unterscheidet kalenderbasierte Aufgabentermine und native
Microsoft-To-Do-Aufgaben. Im Dialog wird in beiden Fällen **Aufgabentermin**
aktiviert. Die Kalenderdarstellung ist ganztägig und eintägig; Jahresereignisse
und Aufgabentermine schließen sich aus.

### Kalenderbasierte Aufgaben

Bei CalDAV und lokalen Kalendern werden die Aufgabenfelder als
`X-OPENCALENDAR-*`-Eigenschaften des iCalendar-Termins gespeichert. Google
Calendar verwendet private `extendedProperties`. Der sichtbare Titel bleibt
bei diesen Anbietern frei von technischen Statusmarkern. Es werden keine
Google-Tasks-Listen importiert und keine Einträge aus „Meine Aufgaben“
synchronisiert. ICS-/Webcal-Abonnements und lokale ICS-Dateien bleiben
schreibgeschützt; sie sind nicht mit einem beschreibbaren Symcon-lokalen
Kalender gleichzusetzen.

Die iCalendar-Metadaten lauten:

- `X-OPENCALENDAR-TASK:TRUE`
- `X-OPENCALENDAR-TASK-STATUS:OPEN` beziehungsweise `COMPLETED`
- `X-OPENCALENDAR-ROLL-FORWARD:OCCURRENCE`, `FOLLOWING` oder `DISABLED`

Bestehende Titelmarker wie `[OC:TODO]`, `[OC:DONE]`, deren Varianten
`:FOLLOW`/`:KEEP` sowie frühere Kästchenmarker werden weiterhin erkannt.
Bei einer Aufgabenänderung schreiben CalDAV, lokale Kalender und Google
Calendar die strukturierten Metadaten und bereinigen den Titel. Bestehende
Microsoft-Kalenderaufgaben bleiben kalenderbasierte Termine mit Titelmarker;
sie werden nicht automatisch in Microsoft To Do umgewandelt.

Bei kalenderbasierten Aufgaben steuert **Wenn diese Aufgabe überfällig wird**
das Verhalten beim lokalen Tageswechsel und bei der Synchronisation:

- **Nur diesen Termin nachziehen:** Nur die offene Aufgabe wird auf heute
  verschoben; der reguläre Serienplan bleibt erhalten.
- **Diesen und alle folgenden Termine verschieben:** Der verbleibende
  Serienteil wird gemeinsam verschoben. Diese Option setzt entsprechende
  Schreibmöglichkeiten des Kalenders voraus.
- **Nicht automatisch nachziehen:** Die Aufgabe bleibt auf ihrem geplanten
  Datum, bis sie manuell geändert wird.

Erledigte Aufgaben werden nicht nachgezogen. Das Nachziehen ändert den echten
Kalendertermin, nicht nur seine lokale Anzeige. Die Auswahl zum Mitverschieben
gilt auch beim manuellen Ändern des Datums einer Serienaufgabe. Reines Erledigen
oder Umbenennen betrifft nur das ausgewählte Vorkommnis. Beim Verschieben eines
Serienteils werden vorhandene Ausnahmen innerhalb dieses Teils zurückgesetzt.
Würde das einzelne Nachziehen ein weiteres geplantes Vorkommnis überschreiten,
wird die offene Aufgabe als zugeordneter Einzeltermin weitergeführt.

In Version 3.0 bleiben bei kalenderbasierten Aufgaben **Aufgabenstatus**,
**Terminstatus** und **Verfügbarkeit** unabhängig voneinander. Eine erledigte
Aufgabe ist beispielsweise nicht automatisch ein abgesagter Termin.

### Microsoft To Do einrichten

Beim Verschieben einer offenen nativen Aufgabenserie richtet OpenCalendar die
Wiederholung am neuen Datum aus. Bei wöchentlichen Aufgaben ändert sich damit
auch der Wochentag der Folgeaufgaben. Das ist keine Kalender-Serienausnahme
„nur diesen Termin verschieben“. Microsoft stellt die nächste offene Aufgabe
erst nach Erledigung bereit; OpenCalendar erzeugt keine zukünftigen Kopien.
Reine Titeländerungen oder unveränderte Datumsangaben richten die Serie nicht
neu aus. Die von Microsoft gelieferte verbleibende Wiederholungsanzahl wird
nicht nochmals um bereits erledigte Aufgaben reduziert.

Nach dem Verschieben prüft OpenCalendar Aufgabenidentität und Fälligkeitsdatum
in der Symcon-Zeitzone. Bei einer Abweichung wird einmal erneut gelesen.
Bleibt die Abweichung bestehen, erscheint eine Fehlermeldung statt einer
Erfolgsbestätigung. Eine gleichzeitig angeforderte Erledigung wird nicht gesendet.
Die Serienänderung kann bei Microsoft bereits gespeichert sein: bitte
synchronisieren und in Microsoft To Do prüfen, bevor der Vorgang wiederholt wird.
Diese Prüfung behebt noch nicht die beobachtete UTC-Mitternacht-Abweichung in
westlichen Zeitzonen. Es erfolgt keine automatische Tageskorrektur oder Rücknahme.

#### Erledigte Microsoft-To-Do-Aufgaben reaktivieren

In der **Kalender-Instanz → Reaktivierte Microsoft-To-Do-Aufgaben** lässt sich
das Verhalten beim Wiederöffnen einstellen (nicht in der Kalenderansicht):

- **Microsoft-Verhalten beibehalten (Standard):** Die Wiederholung bleibt erhalten.
  Die bereits erzeugte Folgeaufgabe wird nicht zurückgenommen. Wird die alte
  Aufgabe reaktiviert, verschoben und erneut erledigt, können zwei unabhängig
  fortlaufende Aufgabenserien entstehen. Dieses Verhalten wurde auch direkt
  in Microsoft To Do mit einer täglichen Serie beobachtet.
- **Als Einzelaufgabe reaktivieren:** OpenCalendar entfernt zuerst die Wiederholung
  der alten erledigten Aufgabe **auch bei Microsoft** und öffnet sie erst nach
  bestätigter Entfernung wieder. Sie bleibt verschiebbar, erzeugt beim Erledigen
  aber keine weitere Folgeaufgabe. Die ursprüngliche Folgeaufgabe führt ihre
  Serie unverändert fort; es wird nichts gelöscht.

Die Einstellung gilt nur für künftige Reaktivierungen **über diese OpenCalendar-
Instanz**, sowohl aus IPSView als auch aus der Kachelansicht und der Kalender-API.
Sie verändert keine vorhandenen Aufgaben beim Umschalten und greift nicht bei
Reaktivierungen direkt in Microsoft To Do. Wird dieselbe Aufgabenliste in mehreren
Kalenderinstanzen verwendet, entscheidet die Einstellung der ausführenden Instanz.
Andere Anbieter, normale Kalendertermine und das Erstellen/Erledigen von Aufgaben
bleiben unverändert. Nachträglich wird keine Serie automatisch wiederhergestellt.

Bei Fehlern kann die Wiederholung bereits entfernt sein, obwohl die Aufgabe noch
erledigt ist. OpenCalendar stellt sie nicht automatisch wieder her und meldet
keinen Erfolg ohne bestätigten Einzelaufgabenstatus. Bitte synchronisieren und
die Aufgabe bei Microsoft prüfen, bevor der Vorgang wiederholt wird.

#### OAuth-Verbindung

Native Microsoft-To-Do-Aufgaben benötigen zusätzlich die delegierte
Microsoft-Graph-Berechtigung `Tasks.ReadWrite`. `Calendars.ReadWrite` allein
reicht nicht. Der OAuth-Zugang läuft weiterhin über Symcon; Anwender müssen
keine eigene App-Registrierung, Client-ID oder ein Geheimnis anlegen.

1. Nach einer Erweiterung der zentralen OAuth-Freigabe im **Kalender Konto**
   die Microsoft-Verbindung trennen und erneut verbinden. Mit demselben
   Microsoft-Konto anmelden und die angeforderten Berechtigungen bestätigen.
   Kalenderinstanzen und Termine dafür nicht löschen.
2. Das Konto synchronisieren und den Kontostatus prüfen. Ein erfolgreicher
   Kalender-Verbindungstest allein bestätigt noch keinen Aufgaben-Zugriff.
   `microsoftTasks.available` und `listCount` zeigen die Aufgabenlisten-Erkennung.
3. In der gewünschten Microsoft-365-**Kalender**-Instanz eine
   **Microsoft-To-Do-Aufgabenliste** auswählen, übernehmen und synchronisieren.
4. Die Kalender Ansicht neu laden. Aufgaben mit gültigem Fälligkeitsdatum
   werden am lokalen Fälligkeitstag angezeigt; Aufgaben ohne Fälligkeit werden
   nicht als Kalendereintrag dargestellt.

Aufgabenlisten gehören zum Microsoft-Konto, nicht zu einem Outlook-Kalender.
Die Auswahl in OpenCalendar bestimmt lediglich, welche Liste über diese
Kalenderinstanz eingebunden und für neue Aufgaben verwendet wird. Dieselbe Liste
nicht in mehreren gleichzeitig angezeigten Kalenderinstanzen einbinden, wenn
die Aufgaben nicht mehrfach erscheinen sollen.

Ist eine Liste ausgewählt, erzeugt **Aufgabentermin** eine native Aufgabe über
Microsoft Graph. Normale Termine bleiben Outlook-Kalendertermine. Ohne
ausgewählte Aufgabenliste bleibt der bisherige kalenderbasierte Aufgabenweg
erhalten. Vorhandene Termine werden durch die Listenauswahl nicht migriert.

**Serienaufgaben werden nicht im Voraus aufgefächert:** OpenCalendar zeigt die
von Microsoft bereitgestellten Aufgaben an. Solange die aktuelle Serienaufgabe
offen ist, erzeugt OpenCalendar keine zukünftigen Vorkommnisse. Erst nach ihrem
Erledigen stellt Microsoft die nächste offene Aufgabe bereit; sie erscheint
nach der folgenden Synchronisation. Bereits erledigte Einträge können weiterhin
an ihrem Fälligkeitsdatum sichtbar sein.

Die Fälligkeit und Serienlogik nativer Aufgaben verwaltet Microsoft. Die
OpenCalendar-Auswahl **Wenn diese Aufgabe überfällig wird** wird dafür nicht
angeboten; native Aufgaben werden nicht automatisch durch OpenCalendar
nachgezogen. Erledigen und erneutes Öffnen ändern den nativen Aufgabenstatus.

Weitere Bedienhinweise einschließlich Kalenderwechsel enthält die
[Kalender Ansicht](Kalender%20Ansicht/README.md#aufgabentermine).

## Upgrade von 2.1 auf 3.0

Version 3.0 benötigt Symcon ab 9.1. Vor dem Upgrade ein vollständiges Symcon-Backup
erstellen. Bestehende Konten, Kalender und Ansichten werden weiterverwendet;
der Einrichtungsassistent muss nicht erneut ausgeführt werden. Aufgabenmarker
und gespeicherte Zuordnungen nachgezogener Aufgaben bleiben erhalten.

Nach dem Update die Initialisierung und Synchronisation abwarten. Native Kacheln
neu laden; gespeicherte IPSView-Seiten bei Bedarf mit **IPSView-HTML neu generieren**
aktualisieren und neu laden. Anschließend Aufgabenstatus, Serienverhalten,
Kalenderauswahl und Terminstatus/Verfügbarkeit prüfen. Ein lokaler Testlauf ist
kein Ersatz für diese Prüfung mit den tatsächlich verbundenen Providern.

Ein Downgrade auf 2.1 ist kein unterstützter Rückbau der zusätzlichen
3.0-Funktionen. Für einen vollständigen Rückweg das zuvor erstellte Backup
verwenden; inzwischen beim Anbieter geänderte Termine werden durch ein lokales
Backup nicht zurückgesetzt.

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

- **Kalender Einrichtung** ([Dokumentation](Kalender%20Einrichtung))

  Führt als zentraler Einrichtungsassistent durch Providerwahl, Konto,
  Kalenderauswahl, optionale Konfigurator-Erstellung, Kalender Ansicht und
  Abschlussprüfung.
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
