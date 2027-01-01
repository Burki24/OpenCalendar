# Kalender Ansicht

Die **Kalender Ansicht** führt Termine mehrerer Kalender-Instanzen in einer
gemeinsamen responsiven Darstellung zusammen. Sie kann direkt in der
Symcon-Kachelvisualisierung oder über eine WebContent-Variable in IPSView
verwendet werden.

## Puffertermine vor und nach einem Termin

Beim Anlegen eines einzelnen Termins mit Uhrzeit können in Kachel und IPSView
optional Termine davor und danach ergänzt werden. Beide liegen immer im selben
Kalender der Ansicht wie der Haupttermin. Als Speicherort kann entweder dieser
Kalender beim Anbieter oder **Nur in Symcon** gewählt werden. Bei der zweiten
Variante bleiben die Zusatztermine als Originale in der Symcon-Kalenderinstanz;
sie werden nicht an den Anbieter übertragen und erscheinen nicht in dessen Apps.
Andere Nutzer mit Zugriff auf die Symcon-Ansicht können sie weiterhin sehen.
Bei einem Symcon-lokalen Kalender entfällt die Speicherortwahl, da bereits alle
Termine lokal liegen. Dauer (1 bis 1440 Minuten) und Titel sind je Seite
einstellbar; die Vorschau zeigt die berechneten Uhrzeiten. Ganztägige Termine,
Aufgaben, Jahresereignisse und Serientermine bieten diese Auswahl nicht.
Schreibgeschützte ICS-/Webcal-Kalender können keine Puffertermine anlegen.

**Unabhängige Termine** bleiben auch nach Änderungen oder Löschen des
Haupttermins unverändert. **Änderungen des Haupttermins folgen** speichert eine
Verknüpfung in der Kalenderinstanz: Bei Änderungen über OpenCalendar oder nach
einer erfolgreichen Anbieter-Synchronisierung werden die Pufferzeiten angepasst.
Nach einer vom Anbieter bestätigten Löschung des Haupttermins werden verknüpfte
Puffer gelöscht. Ein Netzfehler oder ein nicht eindeutig aufgelöster Termin gilt
nicht als Löschung. Wird ein Puffer selbst beim Anbieter gelöscht, wird die
Verknüpfung dieser Seite entfernt; der Puffer wird nicht neu angelegt.
Wird ein nur in Symcon gespeicherter Puffer über OpenCalendar gelöscht, endet
seine Verknüpfung sofort, auch ohne Verbindung zum Anbieter. Nach dem Löschen
des letzten Puffers kann der Haupttermin wieder in einen anderen Kalender
verschoben werden.
Wird der Haupttermin später ganztägig oder zu einer Serie, endet die Verknüpfung;
die vorhandenen Zusatztermine bleiben als unabhängige Termine bestehen.
Das gilt für beide Speicherorte. Lokale Puffer bleiben nach **Cache leeren** und
einem Neustart erhalten, sind aber mit dem Löschen der Kalenderinstanz verloren;
Symcon-Sicherungen können sie enthalten. Lokal gespeicherte Puffer können nicht
in einen anderen Kalender verschoben werden.
Ein Wechsel des Haupttermins in einen anderen Kalender wird bei aktiver
Verknüpfung vor dem Schreiben abgelehnt, da dabei die Anbieterkennung wechselt.

Die drei Schreibvorgänge werden vom jeweiligen Anbieter einzeln bestätigt.
Falls ein späterer Vorgang scheitert, bleiben bereits erstellte Termine bestehen;
die Fehlermeldung nennt ihre Anzahl. Ein automatischer Wiederholungsversuch würde
Duplikate erzeugen und findet deshalb nicht statt. Für einen Kalender werden
höchstens 200 aktive Verknüpfungen gespeichert.
Die aus Kachel und IPSView gesendeten Zeitangaben können Millisekunden enthalten;
Puffertermine werden auch mit diesem Zeitformat angelegt.
Zusätzlich sind höchstens 400 nur in Symcon gespeicherte Puffer pro Kalenderinstanz
möglich.

Lokale Kalender ohne Konto lassen sich genauso auswählen und bearbeiten wie
schreibbare Online-Kalender. Sie können mit diesen in derselben Ansicht kombiniert
werden. **Kalender synchronisieren** aktualisiert ihren lokalen Datenbestand ohne
Netzwerkzugriff; Fehlermeldungen kennzeichnen sie als **Lokaler Kalender**.
Ein externer Öffnen-Link entfällt. Einrichtung und Datensicherung sind unter
[Lokaler Kalender](../Kalender/README.md#lokaler-kalender) beschrieben.

## Startverhalten und schmale Kacheln

### Anhangsberechtigungen und bestehende Anhänge

Kalenderinstanz und Kalenderansicht besitzen jeweils die Einstellung
**Zugriff auf Anhänge**: deaktiviert (Standard), lesen oder verwalten.
Zusätzlich müssen beide Instanzen den gewünschten Speicherort (lokal oder
beim Anbieter) ausdrücklich erlauben. Die Ansicht kann Kalenderrechte nur
einschränken. Berechtigte Nutzer derselben Ansicht teilen diese Rechte;
lokale Dateien sind nicht automatisch benutzerprivat.

`IPSKALVIEW_CanAccessAttachments(12345, 67890, 'download', 'local)` prüft
die Konfiguration für Ansicht 12345 und ausgewählten Kalender 67890.
Operationen: `list`, `download`, `upload`, `delete`; Speicherorte: `local`,
`provider`. Unbekannte Werte und nicht ausgewählte Kalender werden abgelehnt.
Lesen erlaubt nur Auflisten und Download; Verwalten zusätzlich Upload und Löschen.
Provider-Schreiboperationen benötigen außerdem einen schreibbaren Kalender.

Bei erlaubtem Anbieterzugriff erscheint in den Termindetails **Anhänge anzeigen**.
Erst dieser Klick liest die aktuelle Liste direkt beim Anbieter. Der normale
Kalenderabruf, die Synchronisation und das Öffnen der Details laden weder
Anhangslisten noch Dateiinhalte. Unterstützte Dateien können anschließend einzeln
heruntergeladen werden. Externe iCalendar-Verweise, Microsoft-Elementanhänge und
nicht unterstützte Typen werden nur kenntlich gemacht und nicht geöffnet.
Bei Google-Terminen zeigt die Ansicht vorhandene Anhangsnamen auf Anfrage an und
öffnet ausschließlich bestätigte Google-Drive- oder Google-Docs-Verweise mit
**Bei Google öffnen** in einem neuen Fenster. OpenCalendar lädt deren Dateiinhalt
nicht selbst herunter und bietet für Google keinen Anbieter-Upload an. Dafür
werden keine zusätzlichen Google-Drive-Berechtigungen benötigt; ob sich die
Datei öffnet, hängt von den Berechtigungen des Google-Kontos ab. Ist zusätzlich
die **lokale Ablage** erlaubt, können Nutzer Dateien an denselben Google-Termin
auch ausschließlich in ihrer Symcon-Installation speichern. Solche lokalen
Dateien erscheinen nicht bei Google und werden dort nicht freigegeben. Die
Ansicht kennzeichnet Anbieter-Verweise und lokale Dateien getrennt.
Beim Download öffnet sich eine Zielauswahl, sofern der Client einen sicheren
„Speichern unter“-Dialog unterstützt. Die Datei wird erst danach abgerufen.
Kann die eingebettete App diesen Dialog nicht öffnen, bleibt der bisherige
Download erhalten; die Ansicht weist dann darauf hin, dass App oder Browser
den Speicherort bestimmen und der eingestellte Downloadordner oder die
Downloadliste geprüft werden sollte.

Die Oberfläche steht in der nativen Kachel und in IPSView zur Verfügung. Der
Download läuft als angemeldete POST-Anfrage über den privaten Hook dieser Ansicht;
Dateiinhalte, Anbieternamen, Downloadadressen und Zugriffstoken gelangen nicht in
den gemeinsam verteilten Kalenderzustand. Rechte, Kalenderzugehörigkeit,
Termin-/Aufgabenidentität und Transport werden bei jeder Anfrage erneut geprüft.

Bei Terminen eines Symcon-lokalen Kalenders und Google-Terminen kann die Oberfläche zusätzlich
TXT-, PDF-, PNG- und JPEG-Dateien bis 2 MiB auf dem Symcon-System speichern,
auflisten, herunterladen und nach einer eigenen Bestätigung löschen. Dafür müssen
Kalender und Ansicht **Anhänge verwalten** sowie den lokalen Speicher erlauben.
Vor dem Upload weist die Ansicht darauf hin, dass alle Berechtigten derselben
Ansicht zugreifen können, Sicherungen die Dateien enthalten können und keine
Übertragung zum Kalenderanbieter erfolgt.

Mit **Anhänge verwalten** und ausdrücklich erlaubtem Anbieterspeicher können
TXT-, PDF-, PNG- und JPEG-Dateien bis 2 MiB auch zu Microsoft-365-Terminen,
Microsoft-To-Do-Aufgaben sowie CalDAV-/Apple-Terminen hochgeladen werden. Der
Button und ein Hinweis benennen den Speicherort vor dem Upload. Bei CalDAV
werden Dateien als eingebettete iCalendar-Anhänge gespeichert; eine bloß
berechnete Serieninstanz kann nicht einzeln ergänzt oder gelöscht werden.
Anbieter-Anhänge können nach einer ausdrücklichen Bestätigung einzeln aus
Microsoft-365-Terminen, Microsoft-To-Do-Aufgaben und CalDAV-/Apple-Terminen
entfernt werden. Bei CalDAV werden eingebettete und externe ATTACH-Einträge
gezielt aus dem Termin entfernt; serververwaltete Anhänge über den CalDAV-
Anhangsaufruf. Eine verlinkte externe Datei selbst wird nicht gelöscht.
Outlook-Links, die nur im Beschreibungstext stehen, sind keine löschbaren
Anbieter-Anhänge. Ein Upload von
Dateien zu Google bleibt bis zur Klärung zusätzlicher Scopes zurückgestellt.
Persönliche IPSViewUsers-Rechte bleiben bis zur verifizierbaren Identitätsanbindung
gesperrt. Änderungen an Einstellungen verschieben oder löschen keine Dateien.

**HTTP-Ausnahme:** Nur in der Kalenderansicht gibt es zusätzlich
„Unverschlüsselten Anhangszugriff über lokale HTTP-Verbindungen erlauben“.
Standard ist aus. Die Ausnahme gilt für direkte private IPv4-/IPv6- und
Loopback-Gegenstellen, nicht für öffentliche Adressen oder erkannte Proxies.
Dateien und Zugriffskennungen wären dabei mitlesbar und manipulierbar.
Private IP-Adressen beweisen keine sichere Verbindung: keine externe
HTTP-Portweiterleitung oder verdeckte Proxy-Weiterleitung hierfür betreiben.
Die Option ersetzt weder Anmeldung noch Kalender-/Ansichtsrechte.

Die angemeldete Hook-Vorabprüfung `CheckAttachmentAccess` prüft Transport und
aktuelle Rechte und antwortet ausschließlich auf die einzelne Anfrage. Sie stellt
kein Zugriffsticket aus; der eigentliche Transfer prüft alle Rechte erneut.
HTTPS wird nur anhand der serverseitigen TLS-Angabe erkannt; Hostnamen,
Port 443 und weitergeleitete HTTPS-Header reichen nicht aus.
Die sichere Erkennung von Symcon Connect/ipmagic ist noch nicht live verifiziert.
Ein dort abgelehnter Zugriff ist kein Anlass, Proxy-Header pauschal zu vertrauen.

Schlägt **Kalender synchronisieren** fehl, nennt die Meldung den Provider und
den Kalender, beispielsweise **Microsoft 365 (Arbeit)**. Bei mehreren Fehlern
werden die betroffenen Kalender aufgelistet. Die genaue technische Ursache
steht weiterhin in den Status-/Diagnoseinformationen der Kalender-Instanz.

Die native Kachel lädt zunächst die Oberfläche, Einstellungen und Kalenderdaten
ohne Terminliste. Anschließend fordert sie den aktuell sichtbaren Zeitraum an.
Ist die HTML-SDK-Verbindung noch nicht bereit, wird der Abruf begrenzt
wiederholt. Dadurch bleibt die erste Kachelantwort auch bei großen Kalendern
klein; vorhandene IPSView-Seiten behalten ihren bisherigen Startweg.

Nach dem Übernehmen der Konfiguration oder einem Symcon-Neustart startet
die Ansicht nach fünf Sekunden mit den verfügbaren Daten. Eine Sekunde später
prüft sie, ob alle ausgewählten aktiven Kalender startbereit sind. Die Ansicht
überspringt deaktivierte oder fehlende Kalender und Verweise auf andere Module.
Sobald alle übrigen Kalender bereit sind, aktualisiert die Ansicht Kachel und
IPSView erneut und beendet die Prüfung.

Bei ausstehender Initialisierung oder ungültiger Statusantwort prüft die
Ansicht im Sekundentakt weiter. Spätestens nach der 30. Prüfung aktualisiert
sie beide Ausgaben mit den verfügbaren Daten. Ein Debug-Hinweis meldet dann
noch ausstehende Kalender. Die Startbereitschaft bestätigt keine erfolgreiche
Synchronisation mit dem Anbieter.

Das Layout berücksichtigt zusätzlich zur Fensterbreite die tatsächliche Breite
der Kalenderkachel. Schmale Kacheln erhalten kompaktere Bedienelemente und
umgebrochene Wochenraster. Die nativen 9.1-Optionen für Kacheltitel und
Maximieren bleiben erhalten.

## Aufgabentermine

![Anonymisierte Beispielansicht eines Monats mit Terminen und Aufgaben](../docs/images/opencalendar-month-anonymized-20260913.png)

Die Auswahl im Kalender-Modul bestimmt den Speicherweg: Mit einer eingebundenen
Microsoft-To-Do-Liste entstehen neue Aufgaben nativ in Microsoft To Do.
Andernfalls werden Aufgabentermine im gewählten beschreibbaren Kalender
gespeichert. Die [Einrichtung von Microsoft To Do](../README.md#microsoft-to-do-einrichten)
beschreibt Berechtigungen, erneute OAuth-Anmeldung und Listenauswahl.

1. **Termin erstellen** öffnen, den gewünschten Kalender auswählen und
   **Aufgabentermin** aktivieren. Die Aufgabe wird ganztägig und eintägig.
   Jahresereignisse und Aufgabentermine schließen sich aus.
2. Bei Bedarf eine unterstützte Wiederholung einstellen.
3. Nur für kalenderbasierte Aufgaben unter **Wenn diese Aufgabe überfällig
   wird** zwischen **Nur diesen Termin nachziehen**, **Diesen und alle folgenden
   Termine verschieben** und **Nicht automatisch nachziehen** wählen.
   Die Folgeterminoption wird nur bei entsprechend beschreibbaren Serien angeboten.
4. In den Termindetails die Aufgabe über **Als erledigt markieren** abschließen.
   **Aufgabe wieder öffnen** setzt sie zurück auf offen.

### Kalenderbasierte Serien und Nachziehen

Offene, überfällige Aufgaben werden entsprechend der gewählten Regel bei der
Synchronisation und beim Tageswechsel nachgezogen. Bei **Nicht automatisch
nachziehen** bleibt das Datum unverändert. Erledigte Aufgaben laufen nicht mit.
Ein aus der Serie fortgeführter Einzeltermin erhält zusätzlich **↻** und in den
Details den Hinweis **Aus Serie nachgezogen**.

Beim Bearbeiten kalenderbasierter Aufgabentermine entfällt die zusätzliche
Auswahl zwischen Einzelvorkommnis und gesamter Serie. **Diesen und alle folgenden
Termine verschieben** steuert auch manuelle Datumsänderungen; der Hinweis im
Editor erklärt den Umfang. Beim Kalenderwechsel mit dieser Auswahl werden die
ausgewählte Aufgabe und der verbleibende Serienteil übertragen. Andernfalls
wird nur das ausgewählte Vorkommnis verschoben. Für normale Terminserien bleibt
die bisherige Umfangsauswahl erhalten. Vorhandene Ausnahmen im folgenden
Serienteil werden beim Teilen zurückgesetzt. Erledigen ohne Datumsänderung
betrifft weiterhin nur die ausgewählte Aufgabe.

**Aufgabenstatus** und die 9.1-Felder **Status** sowie **Verfügbarkeit** sind bei
kalenderbasierten Aufgaben unabhängig: Eine erledigte Aufgabe ist nicht
automatisch ein abgesagter Termin. Die zusätzlichen Felder und die
IPSView-Auswahllisten bleiben für Kalendertermine verfügbar.

CalDAV und lokale Kalender speichern Aufgabenmetadaten in iCalendar-X-Properties,
Google Calendar in privaten erweiterten Eigenschaften; der Titel bleibt sauber.
Alte Titelmarker werden weiterhin gelesen und beim nächsten Aufgabenschreiben
für diese Anbieter migriert. Das ist keine Google-Tasks-Anbindung.

### Native Microsoft-To-Do-Aufgaben

Die Anzeige erfolgt am lokalen Fälligkeitstag. Aufgaben ohne Fälligkeit
erscheinen nicht im Kalender. Änderungen und Erledigungen werden über Microsoft
Graph in die ausgewählte Aufgabenliste geschrieben; ein zusätzlicher
Outlook-Kalendertermin wird dabei nicht erzeugt.

Unterstützt sind Titel, Beschreibung, Fälligkeitsdatum, Erledigen und Löschen;
beim Erstellen kann eine Wiederholung angelegt werden. Ort, separates Enddatum,
Kalenderstatus/Verfügbarkeit sowie die Bearbeitung von To-Do-Erinnerungen sind
in diesem Dialog deaktiviert. Bereits vorhandene Erinnerungen und die native
Wiederholungsregel bleiben beim Bearbeiten erhalten.

Bei einer Wiederholung ist nur die aktuell von Microsoft bereitgestellte
Aufgabe offen sichtbar. OpenCalendar erzeugt keine zukünftigen Serienvorkommnisse.
Nach dem Erledigen und der nächsten Synchronisation erscheint die nächste von
Microsoft erzeugte Aufgabe. Erledigte Aufgaben können weiterhin sichtbar sein.

**Wenn diese Aufgabe überfällig wird** ist für native Aufgaben ausgeblendet.
OpenCalendar verändert ihre Fälligkeit nicht automatisch. Die Serienfolge liegt
bei Microsoft; die Bearbeitungsoptionen für normale Kalender-Serienteile sind
darauf nicht übertragbar. Bereits bestehende kalenderbasierte
Microsoft-Aufgabentermine behalten dagegen ihren bisherigen Speicherweg.

Nach dem Update die Kachel neu laden. Für bereits gespeicherte IPSView-Seiten
**IPSView-HTML neu generieren** ausführen und die Ansicht neu laden, damit die
neuen Bedienelemente erscheinen.

## Voraussetzungen

- Symcon ab Version 9.1 mit Kachelvisualisierung und HTML-SDK
- mindestens eine über die **Kalender Einrichtung** oder den **Kalender
  Konfigurator** angelegte und synchronisierte **Kalender**-Instanz
- für IPSView ein HTML-Box-Steuerelement mit Browser-Renderer

## Schnellstart für die Kachelvisualisierung

Die **Kalender Einrichtung** kann eine neue Kalender Ansicht automatisch
anlegen oder eine vorhandene Ansicht auswählen und die gewählten Kalender
zuordnen. Die folgenden Schritte beschreiben die manuelle Erstellung oder
spätere Anpassung einer Kalender Ansicht.

1. Über **Instanz hinzufügen** eine Instanz **Kalender Ansicht** erstellen.
2. In der Liste **Kalender** für jede gewünschte Zeile eine Kalender-Instanz
   auswählen und **Aktiviert** einschalten.
3. Standardansicht, Kachel-Schriftgröße, geladenen Terminzeitraum und
   maximale Terminanzahl festlegen. Die Kachel-Schriftgröße
   kann zwischen 50 und 200 Prozent eingestellt werden; 100 Prozent entspricht
   der bisherigen Darstellung.
   Unter **Schnellansichten** können zusätzlich beispielsweise fünf häufig
   genutzte Ansichten mit je einem Buchstaben als direkte Schaltflächen in der
   Kalender-Kopfzeile eingerichtet werden, etwa **T** für Tage, **A** für
   Arbeitswoche und **W** für Ganze Woche. Die Reihenfolge der Listeneinträge
   bestimmt die Reihenfolge der Schaltflächen. Ohne Einträge bleibt die
   bisherige Kopfzeile unverändert.
4. Den aufklappbaren Bereich **Anzeigeoptionen** öffnen. Dort sind die
   allgemeinen Zusatzinformationen wie Wochenenden, Kalendername, Ort und
   Beschreibung sowie die ansichtsspezifische Matrix für Terminanzahl,
   Kalenderwoche und Tageszahl gebündelt. Für die Listenansicht werden dort
   zusätzlich die gewünschten Listenspalten und die Bedienelemente der Listenansicht gewählt.
5. Über **Ansichtszeiträume** die sichtbare Länge jeder Darstellung festlegen.
6. Die Konfiguration übernehmen und **Kalender synchronisieren** ausführen.
7. Die Instanz in der Symcon-Kachelvisualisierung platzieren.

Ab Symcon 9.1 kann der Titel der Kalender-Ansicht in den Objekteinstellungen
ausgeblendet werden. Nur dann entfällt der zusätzliche Freiraum oberhalb der
Kalender-Bedienleiste. Bleibt der Maximieren-Button sichtbar, hält die Ansicht
seine obere rechte Ecke frei; in schmalen Kacheln bleibt dafür der obere Abstand
erhalten. Bei sichtbarem Titel sowie unter Symcon 9.0 bleibt der bisherige
Abstand erhalten. Die IPSView-Ausgabe ist davon unabhängig.

### HTML-Vollbildansicht in Symcon 9.1

Mit **HTML-Vollbildansicht anbieten** kann die Kalender Ansicht in Symcon 9.1
zusätzlich zur normalen Kachel als Vollbildansicht geöffnet werden. Die Option
ist standardmäßig ausgeschaltet; die Kachel bleibt auch bei aktivierter Option
verfügbar. Bei aktivierter Option zeigt die Kalender-Kopfzeile einen eigenen
**Vollbild öffnen**-Button. In der nativen Kachel öffnet er die Kalender-Instanz
über die Symcon-Visualisierung und ist unabhängig davon, ob Symcon den nativen
Maximieren-Button an der Kachel anzeigt. Die Instanz muss aus der
Startkategorie der Visualisierung erreichbar sein.

In der IPSView-HTML-Ausgabe verwendet derselbe Button die Vollbildfunktion des
Browsers. Er erscheint dort nur, wenn der einbettende Client diese Funktion
freigibt. Ein weiterer Klick auf **Vollbild schließen** oder die Escape-Taste
beendet diesen Modus. Die IPSView-HTML-Ausgabe wird damit nicht als Symcon-Kachel
maximiert.

### Kacheltitel und Maximieren-Button in Symcon 9.1

Die Optionen **Kacheltitel anzeigen** und **Maximieren-Button anzeigen** verwenden
die nativen Objekt-Einstellungen von Symcon 9.1. OpenCalendar wendet die
gewählte Einstellung sowohl auf die Kalender-Ansicht-Instanz selbst als auch
auf alle zum Zeitpunkt des Übernehmens vorhandenen Links an, die auf diese
Instanz zeigen. Dadurch wirkt die Einstellung unabhängig davon, ob die Kalender
Ansicht direkt oder über einen Link in der Kachelvisualisierung platziert ist.

Wird später ein neuer Link auf die Kalender Ansicht angelegt, genügt ein erneutes
**Übernehmen** der Instanzkonfiguration, damit die beiden Kacheloptionen auch auf
diesen Link angewendet werden.

Mit **Alle Kalenderinstanzen auswählen** werden alle im System vorhandenen
Kalender-Instanzen im aktuell geöffneten Konfigurationsformular eingetragen und
aktiviert. Die Aktion ist eine Komfortfunktion, wenn viele Kalender auf einmal
ausgewählt werden sollen oder die Liste unvollständig ist. Eine vorhandene
individuelle Auswahl im Formular wird dabei ersetzt. Die Änderung wird erst mit
**Übernehmen** dauerhaft in der Instanzkonfiguration gespeichert. Eine verlorene
gespeicherte Auswahl wird unabhängig davon bereits automatisch aus der internen
Sicherung wiederhergestellt, soweit diese verfügbar ist.

## Funktionsumfang

- Agenda-, Listen-, Tage-, Wochen- und Monatsansicht
- optionale Schnellansichten mit frei gewählten Buchstaben direkt in der
  Kopfzeile von Kachel und IPSView; bis 560 CSS-Pixel Kachelbreite stehen
  Navigation, Datum und Ansichtsauswahl oben, Schnellansichten sowie Filter und
  Aktualisieren darunter. Auf breiteren Tablets bleibt die Kopfzeile einzeilig.
  Bei Platzmangel lassen sich die Schnellansichten seitlich wischen.
  Das Auswahlmenü mit allen sechs Ansichten bleibt verfügbar.
  Der Wechsel speichert die aktive Ansicht wie bisher nur auf dem jeweiligen
  Client und ändert nicht die Standardansicht der Instanz.
- kompakte numerische Datumsangaben in schmalen Kacheln und mobilen
  IPSView-Ansichten, zum Beispiel **1.–7.10.26** statt ausgeschriebener
  Monatsnamen; auf breiten Anzeigen bleibt die ausführliche Überschrift erhalten
- Wochenansicht als festes Wochenraster: In **Arbeitswoche** stehen Montag bis
  Freitag nebeneinander, in **Ganze Woche** Montag bis Sonntag; mehrere sichtbare
  Wochen werden vollständig untereinander angeordnet
- separat einstellbare Schriftgröße der Kachelvisualisierung von 50 bis 200 Prozent;
  die IPSView-Schrift-/Stilskalierung bleibt davon unabhängig
- je Darstellung separat konfigurierbare Anzeige von Kalenderwoche und
  Tageszahl; in der Listenansicht werden beide Angaben als eigene Spalten geführt
- frei wählbare sichtbare Zeiträume je Ansicht: Tage für Agenda, Liste und
  Tage-Ansicht, Wochen für die Wochenansicht und Monate für die Monatsansicht
- reduzierte Listenansicht mit Kalenderfarben und frei auswählbaren Spalten für
  Datum, Beginn, Ende, Titel, Kalender, Ort und Beschreibung; Navigation,
  Termin-Erstellung und Aktualisieren können dort optional ausgeblendet werden
- optional und je Darstellung separat einblendbare Terminanzahl pro Tag in
  Agenda-, Tage- und Wochenansicht
- Zusammenführen beliebig vieler ausgewählter Kalender
- Farben der einzelnen Kalender und Termine
- optionale Anzeige von Kalendername, Anlass bei Jahresereignissen, Ort und Beschreibung
- Navigation innerhalb des dargestellten Zeitraums; passt die Tage-, Wochen- oder Monatsansicht vollständig in die verfügbare Breite, kann auf Touch-Geräten zusätzlich horizontal gewischt werden (links = weiter, rechts = zurück). Muss das Raster auf einer schmalen Anzeige horizontal scrollen, verschiebt die Wischgeste stattdessen das Raster; die Zeitraum-Navigation bleibt über die Pfeilschaltflächen erreichbar
- manuelle Synchronisation aller ausgewählten Kalender
- Erstellen, Bearbeiten, Verschieben und Löschen von Terminen in beschreibbaren Kalendern
- Komfortable Zeiteingabe: Wird beim Beginn nur das Datum geändert, folgt das Enddatum automatisch auf denselben Tag und behält seine Uhrzeit bei. Bei einer geänderten Beginn-Uhrzeit wird das Ende automatisch auf eine Stunde später gesetzt; Ganztagstermine bleiben auf demselben sichtbaren Tag.
- automatische Aktualisierung nach einer Kalendersynchronisation, ohne die am jeweiligen Client gewählte Ansicht oder das Bezugsdatum zurückzusetzen
- responsive Bedienung auf großen Kacheln und schmalen Mobilansichten
- optionale IPSView-Ausgabe über eine WebContent-Variable

Google-, Microsoft-, Apple-iCloud- und CalDAV-Serienvorkommnisse können einzeln, ab dem ausgewählten Vorkommnis oder als vollständige Serie bearbeitet und gelöscht werden, sofern die Wiederholungsregel verlustfrei geteilt werden kann. Beim **Bearbeiten** teilt OpenCalendar die bestehende Serie am gewählten Vorkommnis: Der vordere Serienteil bleibt unverändert, ab dem gewählten Termin entsteht ein neuer Serienteil mit den Änderungen. Bereits vorhandene Ausnahmen ab diesem Termin werden dabei zurückgesetzt. Beim **Löschen** beendet OpenCalendar die bestehende Serie direkt vor dem gewählten Vorkommnis; beim ersten Vorkommnis wird die komplette Serie entfernt. Bei nummerierten Serien wird beim Teilen nur die verbleibende Anzahl in den neuen Serienteil übernommen.

Einzeltermine sowie unterstützte Bereiche von Serienterminen können im
Bearbeitungsdialog in einen anderen, in dieser Kalender Ansicht ausgewählten und
beschreibbaren Kalender verschoben werden. Bei einer Serie kann **Nur diesen
Termin** als einzelner Termin ins Ziel verschoben werden. **Diesen und alle
folgenden Termine** sowie die **Gesamte Serie** lassen sich verschieben, wenn der
Quellkalender den jeweiligen Schreibumfang erlaubt, die Wiederholungsregel
verlustfrei bearbeitbar ist und der Zielkalender neue Serientermine anlegen kann.
Komplexe oder nicht verlustfrei übertragbare Erinnerungseinstellungen blockieren
den Vorgang.

Dazu wird im Feld **Kalender** ein anderes Ziel gewählt; die Schaltfläche
**Speichern** wechselt dann auf **Verschieben**. OpenCalendar legt den Termin
zuerst im Zielkalender an und löscht ihn erst anschließend im Quellkalender.
Schlägt das Löschen im Quellkalender fehl, versucht OpenCalendar zunächst, den
gerade im Ziel angelegten Termin wieder zu löschen. Nur wenn auch dieser Rollback
scheitert, bleibt die Zielkopie bestehen und der Anwender wird aufgefordert,
beide Kalender zu prüfen. Providerübergreifendes Verschieben, beispielsweise
Google → Microsoft oder CalDAV → Google, ist damit möglich. Provider-spezifische
Zusatzdaten, die OpenCalendar nicht im gemeinsamen Terminmodell führt, werden
dabei nicht übertragen.

## Einstellungen

**Farben aus Visu Toolkit.** Wähle im **Kachel-Designer** oder **IPSView-Designer** die Gestaltungsquelle. Bei mehreren Visu Zentralen wählst du die gewünschte Instanz. Speichere die Einstellungen. Kachel und IPSView sind unabhängig. Für IPSView gilt die Übernahme nur beim benutzerdefinierten Stil. Ohne kompatible Zentrale und ohne bestehende Verknüpfung bleibt die Auswahl ausgeblendet.

Wähle unter **Gestaltungsquelle** die eigenen Einstellungen, nur die Farben
oder **Vollständiges Design aus Visu Toolkit übernehmen**. Dafür benötigt
die Visu Zentrale ab Toolkit 1.5 eine Kachelvisualisierung mit eigenem Design.
Die Akzentfarbe hat bei Auswahl und Fokus Vorrang. Fehlt sie, bleibt die
bisherige Farbzuordnung erhalten.

**Textkontrast der Auswahl automatisch korrigieren** ist standardmäßig aus.
Bei übernommener Akzentfarbe und weniger als 4,5:1 Kontrast verwendet die
Auswahl Schwarz oder Weiß. Gespeicherte Farben bleiben erhalten.
Du kannst die Korrektur für Kachel und IPSView getrennt aktivieren.

Die Farbkarte zeigt nach dem Speichern die gelieferten Farben. Rechts kennzeichnet `event` einen Termin, `task` eine offene Aufgabe und `ok` eine erledigte Aufgabe. Die Kalender- und Terminfarben links bleiben erhalten. `info`, `ok` und `error` färben Hinweise, Erfolgsmeldungen und Fehler. `warning` unterstreicht die Rückfrage beim Löschen. Im Kalenderfilter markieren `all` und `neutral` die Auswahl aller bzw. keiner Kalender. `neutral` gilt auch für das Symbol der leeren Ansicht. Ohne Design-Akzentfarbe liefert `violet` den Akzent für Auswahl und Hauptaktionen.

Die Automatik sperrt nur die übernommenen Farbfelder. Gespeicherte Werte bleiben erhalten. Bei fehlenden oder ungültigen Farben, einem Ausfall oder **Eigene Gestaltung verwenden** gelten wieder die jeweiligen lokalen Werte. Bestehende Verknüpfungen behalten unter **Bisherige Einstellung (nur Statusfarben)** den Vorrang eigener Farben für Hinweise und Fehler, bis du die vollständige Übernahme auswählst.

Eigenschaft | Beschreibung
--- | ---
Kalender | Ausgewählte Kalender-Instanzen und ihre Aktivierung
Standardansicht | Agenda, Liste, Tage, Woche oder Monat; wird nur verwendet, solange der jeweilige Client noch keinen eigenen Ansichtsstand gespeichert hat
Schnellansichten | Frei sortierbare Buchstaben-Schaltflächen für ausgewählte Ansichten; das Formular zeigt fünf Zeilen, die Auswahl bleibt clientlokal
HTML-Vollbildansicht anbieten | Stellt in Symcon 9.1 neben der normalen Kachel eine native HTML-Vollbildansicht bereit und zeigt bei Browserfreigabe auch in IPSView-HTML einen Vollbild-Button; standardmäßig ausgeschaltet
Kacheltitel anzeigen | Steuert die native Symcon-9.1-Einstellung für den Kacheltitel der Kalender Ansicht und vorhandener Links auf diese Instanz
Maximieren-Button anzeigen | Steuert die native Symcon-9.1-Einstellung für den Maximieren-Button der Kalender Ansicht und vorhandener Links auf diese Instanz
Vergangene/Zukünftige Tage | Datenzeitraum, aus dem Termine für alle Darstellungen geladen und zusammengeführt werden
Maximale Termine | Obergrenze der in einer Antwort verarbeiteten Termine
Anzeigeoptionen → Allgemein | Wochenenden, Kalendername, Anlass bei Jahresereignissen, Ort und Beschreibung zentral im aufklappbaren Bereich konfigurieren
Anzeigeoptionen → Terminanzahl | Je Ansicht separat für Agenda, Tage und Woche; im Monat wird keine Tages-Terminanzahl eingeblendet
Anzeigeoptionen → Kalenderwoche | Je Ansicht separat für Agenda, Liste, Tage, Woche und Monat
Anzeigeoptionen → Tageszahl | Je Ansicht separat für Agenda, Liste, Tage, Woche und Monat
Anzeigeoptionen → Listenansicht | Bedienelemente der Listenansicht ein-/ausblenden; Zeitraum und Ansichtswechsel bleiben sichtbar
Anzeigeoptionen → Listenspalten | Legt fest, welche Datenfelder in der Listenansicht als Spalten erscheinen; der Anlass von Jahresereignissen kann als eigene Spalte eingeblendet werden
Ansichtszeiträume | Sichtbare Länge jeder Ansicht im aufklappbaren Bereich; Agenda/Liste/Tage in Tagen, Woche in Wochen und Monat in Monaten
IPSView-Designer → Stilquelle | Gemeinsame Stilquelle für die IPSView-Ausgabe: Benutzerdefiniert, IPSView-Medium, Style Profile V1 oder eine der festen Vorgaben
IPSView-Designer → Transparenter Hintergrund | Macht ausschließlich den äußeren View-Hintergrund transparent; die übrigen Flächen behalten ihre Stilwerte
IPSView-Designer → Schrift-/Stilwerte | Schriftfamilie, Schriftschnitt, Größe, Skalierung, Farben, Transparenzen, Rahmen, Schatten und Effekte; bei Vorgaben als wirksame schreibgeschützte Vorschau
IPSView-Designer → Farbzuordnung | Beispielgrafik mit den Feldnamen der Kalenderansicht

Die Kalenderwoche erscheint in der Wochenansicht in der Zeitraumüberschrift.
In der Tage-Ansicht werden bei einem Wochenwechsel beide Kalenderwochen
angegeben, beispielsweise **KW 33/34**. Die Agenda erhält beim Beginn einer
neuen sichtbaren Kalenderwoche einen dezenten KW-Trenner. In der Monatsansicht
steht die KW am Montag als erstem Tag der jeweiligen ISO-Kalenderwoche, auch
wenn dieser Montag noch zum Vor- oder bereits zum Folgemonat gehört. Die
Tageszahl wird in Agenda, Tage- und Wochenansicht in der vorhandenen
Tagesüberschrift und im Monat dezent beim Tagesdatum dargestellt. In der
Listenansicht werden Kalenderwoche und Tageszahl bei Aktivierung als eigene,
schmale Spalten ausgegeben.

Die zuletzt am jeweiligen Browser/Monitor gewählte Ansicht und das zugehörige Bezugsdatum werden clientseitig und instanzbezogen gespeichert. Dadurch bleiben beispielsweise Liste und gewählter Zeitraum auch erhalten, wenn eine Kalendersynchronisation die IPSView-Seite neu lädt. Unterschiedliche Monitore können unabhängig voneinander verschiedene Ansichten verwenden. Die konfigurierte Standardansicht dient weiterhin als Ausgangswert für neue Clients.

Jeder gleichzeitig geöffnete Client lädt außerdem ausschließlich den Terminbereich, den seine eigene Ansicht gerade benötigt. Ein PC kann deshalb beispielsweise eine andere Woche anzeigen als ein Smartphone, ohne dass beide Ansichten ihren geladenen Zeitraum gegenseitig überschreiben. Ungültige oder übergroße Bereichsanfragen werden abgewiesen, statt stillschweigend einen anderen Standardzeitraum zurückzugeben.

Über das **Kalenderfilter-Symbol** in der Toolbar lassen sich die in der Kalender-Ansicht konfigurierten Kalender clientseitig ein- oder ausblenden. Es können einzelne, mehrere, alle oder keine Kalender gewählt werden. Der Filter verändert weder die Instanzkonfiguration noch die Synchronisation und wird pro Browser/Monitor zusammen mit dem Ansichtsstand gespeichert. Dadurch können Kachel und unterschiedliche IPSView-Clients unabhängig voneinander verschiedene Kalenderkombinationen anzeigen.

Alle eingebetteten Dialoge verwenden ein gemeinsames responsives OpenCalendar-Modaldesign. Kopf- und Aktionsbereich bleiben bei kleinen Darstellungsflächen sichtbar, während nur der Inhaltsbereich scrollt. Einheitliche Größenklassen, Abstände, Schließen-Schaltflächen, Fokusdarstellung, Popup-Farben, Rahmen und Schatten gelten gleichermaßen für Kachelvisualisierung und IPSView.

Erstellen- und Bearbeitungsdialoge werden bereits eingeblendet, bevor aufwendigere Dialogdaten vollständig vorbereitet sind. Beim Erstellen erscheint das Grundformular sofort; Wiederholungs- und Erinnerungsoptionen werden direkt anschließend initialisiert. Beim Bearbeiten werden zunächst die bereits synchronisierten Termindaten schreibgeschützt angezeigt, während OpenCalendar die aktuelle Provider-Identität einschließlich schreibrelevanter Daten wie ETag erneut verifiziert. Erst nach erfolgreicher Provider-Antwort wird der Editor freigeschaltet. Dadurch bleibt die bestehende Schreibsicherheit erhalten, ohne dass der Dialog während der Provider-Abfrage unsichtbar bleibt.

Ein Klick auf einen Termin öffnet zunächst eine reine Termindetail-Ansicht mit Kalender, Anlass bei Jahresereignissen, Beginn, Ende, Status, Verfügbarkeit, Erinnerung, Ort und Beschreibung. Leere HTML-Beschreibungen, die ein Anbieter unmittelbar nach dem Anlegen als HTML-Hülle zurückgibt, werden dabei nicht als großes leeres Feld angezeigt; echte HTML-Inhalte bleiben sichtbar. Bei unterstützten Google-, Microsoft-, Apple-iCloud- und CalDAV-Serienvorkommnissen stehen beim Bearbeiten und Löschen **Nur diesen Termin**, **Diesen und alle folgenden Termine** und **Gesamte Serie** zur Wahl. Für die vollständige Serie lädt OpenCalendar zuerst den Parent-Termin; bei CalDAV wird die bereits beim Synchronisieren bekannte Kalenderobjekt-URL direkt verwendet, sodass keine erneute UID-Suche notwendig ist. Bei „Diesen und alle folgenden Termine“ werden zusätzlich das konkrete Zielvorkommnis und die verbleibende Serienlänge verifiziert, bevor der Editor geöffnet wird. Unterstützte RRULEs werden nur geteilt, wenn OpenCalendar sie verlustfrei abbilden kann; komplexere Regeln werden nicht automatisch vereinfacht. Bei CalDAV wird beim Bearbeiten zunächst der neue zukünftige Serienteil angelegt und erst danach die ursprüngliche Ressource gekürzt. Bei Microsoft-Onlinebesprechungen und Serien mit Anhängen wird kein neuer Serienteil erzeugt, um Besprechungs- oder Anhangsdaten nicht zu beschädigen. Schreibgeschützte Kalender bleiben geschützt.

Beim Erstellen eines Termins bieten beschreibbare Google-, Microsoft-, Apple-iCloud- und CalDAV-Kalender zusätzlich den Bereich **Wiederholen**. Unterstützt werden tägliche, wöchentliche, monatliche und jährliche Serien, ein frei wählbares Intervall, bei wöchentlichen Serien mehrere Wochentage sowie die Endarten **Nie**, **Nach Anzahl** und **Am Datum**. Die Serienoption erscheint nur bei Kalendern, deren Provider das Anlegen von Serienterminen ausdrücklich unterstützt. Für zeitgebundene Google-Serien wird die Kalenderzeitzone verwendet; bei Microsoft und CalDAV dient die Zeitzone des Clients als Rückfallwert, wenn der Kalender selbst keine Zeitzone bereitstellt. CalDAV-Serien werden mit `TZID` und passendem `VTIMEZONE` gespeichert.

Jährlich wiederkehrende persönliche Ereignisse können im selben Termin-Dialog über **Jahresereignis** als **Geburtstag**, **Jahrestag**, **Hochzeitstag** oder **Todestag** markiert werden. Sobald ein Typ gewählt ist, wird das zugehörige Ausgangsdatum hinterlegt und OpenCalendar legt den Termin als ganztägige jährliche Serie an. Tag und Monat des im Kalender gewählten Termins werden dabei als Datums-Vorschlag übernommen. Typ und Ausgangsdatum werden ausschließlich als lokale OpenCalendar-Metainformation gespeichert; der sichtbare Terminname beim Provider bleibt unverändert. In den OpenCalendar-Ansichten wird die Zahl der vergangenen Jahre dynamisch ergänzt, beispielsweise `Max Mustermann (33J)`. Beim Bearbeiten eines einzelnen Serienvorkommnisses bleibt die Jahresereignis-Information geschützt; geändert werden kann sie beim vollständigen Serientermin.

Erinnerungen werden ebenfalls providerübergreifend bearbeitet. Google sowie Apple-iCloud/CalDAV können in OpenCalendar bis zu fünf einfache Erinnerungen relativ zum Terminbeginn verwalten; über **Erinnerung hinzufügen** lassen sich weitere Zeitpunkte ergänzen und einzeln wieder entfernen. Microsoft bleibt bei einer Erinnerung pro Termin. Beim Verschieben in einen Kalender mit kleinerem Limit wird keine Erinnerung stillschweigend verworfen: Der Vorgang wird abgelehnt, bis die Anzahl passend reduziert wurde. Nicht verlustfrei abbildbare Provider-Konfigurationen bleiben weiterhin als komplex geschützt und werden nicht automatisch vereinfacht.

Beim Löschen erscheint eine eigene OpenCalendar-Bestätigung mit Terminname und Zeitraum. Die native Browser-Abfrage wird nicht verwendet; Abbrechen kehrt zum zuvor geöffneten Detail- oder Bearbeitungsdialog zurück.

Die **Listenansicht** verzichtet bewusst auf Karten und zusätzliche
Gruppierungen. Jeder Termin wird in einer einfachen Tabellenzeile dargestellt;
der schmale Farbbalken übernimmt die Farbe des jeweiligen Kalenders. Datum,
Beginn, Ende, Titel, Anlass, Kalendername, Ort und Beschreibung können unabhängig
voneinander als Spalten ein- oder ausgeblendet werden. Optional lassen sich in
dieser Ansicht die Schaltflächen für Zurück, Heute, Weiter, Termin erstellen und
Aktualisieren ausblenden. Die Zeitraumüberschrift und die Auswahl der Ansichten
bleiben dabei sichtbar, damit die Listenansicht jederzeit verlassen werden kann.

Der aufklappbare Bereich **Ansichtszeiträume** steuert die sichtbare Länge der einzelnen
Darstellungen und gleichzeitig die Schrittweite der Vor-/Zurück-Navigation.
Agenda, Liste und Tage-Ansicht verwenden Tage, die Wochenansicht verwendet
Wochen und die Monatsansicht Monate. Der sichtbare Zeitraum und der oben
konfigurierte Datenzeitraum sind unabhängig voneinander. Sollen Termine im
gesamten sichtbaren Zeitraum vorhanden sein, muss der Datenzeitraum
**Vergangene/Zukünftige Tage** diesen Bereich ebenfalls abdecken.

Die ausgewählten Kalender werden intern seitenweise gelesen. Dies geschieht
automatisch und ermöglicht auch bei umfangreichen Kalendern den Aufbau der
Ansicht, ohne Symcons Größenlimit für einzelne PHP-Rückgaben zu überschreiten.

## Einrichtung in IPSView

1. **IPSView-Designer → Ausgabe und Verbindung** öffnen.
2. **IPSView-HTML-Ausgabe bereitstellen** aktivieren.
3. Unter **Stil, Farben und Schrift → Stilquelle** den gewünschten Stil wählen.
   - **Benutzerdefinierter Stil**,
   - **IPSView-Standardstil** aus einem `.ipsView`-Medienobjekt,
   - **Helle Vorgabe** oder **Dunkle Vorgabe** als kompatible Standardquellen,
   - **Stilprofil** aus einem Style-Profile-V1-Medienobjekt,
   - **Hell**, **Dunkel**, **Warm**, **Kühl**, **Erdig**, **Wasser** oder **Sonnig**
     als zentrale IPSView-Vorgaben.
4. Bei **IPSView-Standardstil** das Medienobjekt mit der gewünschten
   `.ipsView`-Datei auswählen. Bei **Stilprofil** das Medienobjekt mit dem
   vollständigen validierten Style Profile V1 auswählen.
5. Bei allen nicht benutzerdefinierten Quellen werden darunter die **aktuell
   wirksamen** Farben, Deckkräfte, Schriftwerte, Rahmen, Schatten und Effekte schreibgeschützt angezeigt. Dadurch bleiben vorhandene
   eigene Einstellungen beim Ausprobieren einer Vorgabe unverändert.
6. Soll eine Vorgabe angepasst werden, **In benutzerdefinierten Stil übernehmen**
   wählen. Die angezeigten Werte werden in die
   benutzerdefinierten Felder kopiert und die Stilquelle wechselt auf
   **Benutzerdefinierter Stil**. Anschließend können die Werte frei verändert
   werden.
7. Im benutzerdefinierten Stil stehen die zentralen IPSView-Schriften
   **Roboto**, **Roboto Mono**, **Open Sans**, **PT Sans**, **Dancing Script**,
   **Bebas Neue**, **Indie Flower** und **Segment7** zur Verfügung. Der
   Schriftschnitt wird passend zur gewählten Schrift angeboten und ebenfalls
   beim Übernehmen einer Vorgabe kopiert.
8. Mit **Transparenter Hintergrund** festlegen, ob die umgebende IPSView sichtbar
   bleiben soll. Diese Einstellung ist global und wird beim Kopieren eines Stils
   nicht verändert.
9. Farbbalkenbreite einstellen und die Konfiguration übernehmen.
10. Unterhalb der Instanz wird die String-Variable **IPSView-Kalender** mit der
    Darstellung **Webinhalt** angelegt.
11. Im IPSView Designer ein Steuerelement vom Typ **HTML-Box** einfügen und die
    Variable **IPSView-Kalender** als ID auswählen.
12. Als HTML-Renderer **Browser des Clients** oder **Automatisch** verwenden. Der
    einfache native HTML-Renderer genügt nicht, weil Navigation, Ansichtswechsel
    und Terminbearbeitung JavaScript verwenden.

### Farben der Kalenderansicht

Im **Kachel-Designer** stehen Farben, Schriftskalierung in Prozent sowie
Titel und Maximieren zur Verfügung. Der **IPSView-Designer** gruppiert
Ausgabe, Stil und die Breite des Farbbalkens. Die **Farbzuordnung** zeigt
Terminkarten, Meldungen und Dialoge. Die Kalenderfarben der Quellen bleiben
erhalten. Gemeinsame Anzeigeoptionen und Zeiträume gelten für beide Ausgaben.

Der `IPSViewStyleConfigurationHelper` registriert weiterhin 109 native
IPSView-Farben in 15 Gruppen. Die HTML-Ansicht bietet die verwendeten
semantischen Farben an. Gespeicherte native Ausnahmen bleiben erhalten.

`ColorView` und `ColorPage` haben unterschiedliche Aufgaben. `ColorView` ist der
Hintergrund der gesamten View, `ColorPage` der Seitenhintergrund. Enthält ein als
Stilquelle gewähltes `.ipsView`-Dokument kein `ColorView`, verwendet OpenCalendar
für den View-Hintergrund den IPSView-Standard `#404040`; `ColorPage` wird nicht
als Ersatz herangezogen. Der optionale **Transparente Hintergrund** betrifft
ausschließlich den äußeren View-Hintergrund und ändert diese Farblogik nicht.

### Style-Profile-Kompatibilität

Die Kalender Ansicht ist Referenz-Consumer für **Style Profile V1** des
IPSViewAssistant. Ein dort exportiertes Profil kann als Symcon-Dokumentmedium
hinterlegt und anschließend direkt über **Stilprofil** ausgewählt werden. Der
zentrale `IPSViewStyleConfigurationHelper` übernimmt den vollständigen portablen
Snapshot einschließlich der nativen IPSView-Theme-Daten.

OpenCalendar berücksichtigt dabei Farben und ihre jeweils unabhängigen
Deckkräfte, Schriftfamilie, Schriftschnitt, Basisschriftgröße und Skalierung,
Eckenradius, Rahmen- und Linienstärke, Schattenparameter, Inaktivitätsdeckkraft
und Verlaufsstärke. **Fett**, **Kursiv** und **Fett kursiv** werden in der
IPSView-Ausgabe ebenfalls angewendet. Popups verwenden die Profilwerte für
Hintergrund, Rahmen und Schatten; die responsive Darstellung bleibt davon
unabhängig erhalten.

Ein vollständiges, unverändert aus dem IPSViewAssistant exportiertes Referenzprofil
liegt unter `tests/fixtures/ipsview-assistant-style-profile-v1.json`. Der
Ende-zu-Ende-Test prüft, dass dieses Profil über den tatsächlich vendorten
Style-Helper aufgelöst wird und danach weiterhin verlustfrei als kanonisches
Style Profile V1 validiert und serialisiert werden kann.

Kalender- und Terminfarben bleiben von der globalen Stilquelle unabhängig. Die
Stilquelle steuert das gemeinsame Erscheinungsbild der View – Hintergründe,
Bedienelemente, Texte, Rahmen, Popups, Schatten und semantische Statusfarben –
aber nicht die fachlichen Farben der einzelnen Kalender.

Agenda, Listen-, Tage-, Wochen- und Monatsansicht funktionieren direkt in der
IPSView-HTML-Box. In beschreibbaren Kalendern lassen sich dort außerdem Termine
erstellen, bearbeiten, zwischen beschreibbaren Kalendern verschieben und löschen. Die kompakte Schaltfläche **＋ Termin** bleibt
sichtbar, ist ohne beschreibbaren Kalender jedoch deaktiviert.

Die erzeugte WebContent-Variable wird dauerhaft über ihre Objekt-ID zugeordnet.
Nach dem Update und einmaligem Anwenden der Instanzkonfiguration darf sie im
Objektbaum in eine andere Kategorie verschoben oder umbenannt werden. Aktualisierung
und **IPSView-HTML neu generieren** verwenden weiterhin dieselbe Variable; es wird
keine zusätzliche Ausgabe angelegt. Die Kalender-Ansicht-Instanz bleibt ihr Besitzer.
Vorhandene Variablen direkt unter der Instanz werden beim Update übernommen.
Bereits vorher verschobene Ausgaben oder entstandene Duplikate werden nicht anhand
ihres Namens automatisch zugeordnet oder gelöscht. Für die Übernahme einer solchen
Ausgabe muss zuerst die eindeutige ursprüngliche Zuordnung unter der Instanz
wiederhergestellt werden.

Wird die IPSView-Ausgabe später deaktiviert, bleibt die vorhandene Variable mit
ihrer Objekt-ID, Position und bestehenden Verknüpfungen erhalten, wird aber nicht
mehr aktualisiert. In der Instanz erscheint dann eine eigene Löschaktion. Erst
nach ausdrücklicher Bestätigung wird die Variable entfernt, auch wenn sie inzwischen
in einer anderen Kategorie liegt.

### IPSView-Verbindung absichern

IPSView stellt die Symcon-HTML-SDK-Funktion `requestAction()` nicht bereit.
OpenCalendar verwendet deshalb eine instanzbezogene WebHook-Brücke mit einem
zufälligen, persistent gespeicherten Zugriffstoken. Akzeptiert werden nur die
benötigten Aktionen zum Laden, Synchronisieren und Bearbeiten von Terminen per
POST.

Das Token ist Bestandteil der erzeugten WebContent-Seite und sollte wie die
IPSView-/Symcon-Verbindung geschützt werden. Für Zugriffe außerhalb des eigenen
Netzes sollte ausschließlich HTTPS oder Symcon Connect verwendet werden.

Die IPSView-Option **Seite skalieren** wird laut IPSView-Hersteller nur von
mobilen Clients unterstützt und hat unter Windows keine Wirkung. Schriftgröße
und Stilskalierung werden deshalb direkt auf den Kalenderinhalt angewendet.

## Fehlerbehebung

Problem | Prüfung
--- | ---
Keine Termine sichtbar | Kalenderauswahl, Aktivierung, Zeitraum und letzte Synchronisation der Kalender-Instanzen prüfen
Synchronisation schlägt fehl | Jede ausgewählte Kalender-Instanz einzeln synchronisieren und anschließend das zugehörige Kalender Konto testen
Schaltfläche „＋ Termin“ ist deaktiviert | Mindestens einen ausgewählten Kalender mit Schreibrechten verwenden; ICS/Webcal ist immer schreibgeschützt
IPSView zeigt nur statisches oder unvollständiges HTML | Im IPSView-Steuerelement **Browser des Clients** oder **Automatisch** als Renderer wählen
IPSView-Inhalt ist veraltet | **IPSView-HTML neu generieren** ausführen und prüfen, ob die Ausgabe aktiviert ist
IPSView-Stil zeigt andere Werte als erwartet | Prüfen, welche **Stilquelle** aktiv ist. Bei einer Vorgabe zeigen die Felder die wirksamen Werte schreibgeschützt; eigene Änderungen sind erst nach **In benutzerdefinierten Stil übernehmen** möglich. Bei einem einzelnen nativen Farbfeld zusätzlich prüfen, ob **Abweichend** aktiv ist oder das Feld noch dem geerbten semantischen Wert folgt
Kalenderauswahl ist leer oder unvollständig | **Alle Kalenderinstanzen auswählen** verwenden, die gewünschte Auswahl anpassen und anschließend **Übernehmen**

## PHP-Befehlsreferenz

In den folgenden Beispielen ist `12345` die Instanz-ID der **Kalender Ansicht**. Bei allen Funktionen mit einem optionalen Parameter `CalendarInstanceID` wird der Wert `0` bewusst mit angegeben: `0` berücksichtigt alle in dieser Kalender Ansicht ausgewählten Kalender. Eine konkrete Kalender-Instanz-ID, beispielsweise `23456`, beschränkt die Abfrage auf genau diesen ausgewählten Kalender.

Der Modul-Prefix lautet `IPSKALVIEW`. Die folgenden Befehle bilden die offiziell unterstützte Skript-API der Kalender Ansicht. Symcon-Lebenszyklusmethoden und interne Visualisierungs-Callbacks wie `Create()`, `ApplyChanges()`, `RequestAction()` oder `Initialize()` gehören nicht zu dieser Befehlsreferenz.

```php
// Alle ausgewählten Kalender synchronisieren.
$success = IPSKALVIEW_SynchronizeCalendars(12345);

// Im geöffneten Konfigurationsformular alle Kalenderinstanzen zur Auswahl vorbereiten.
// Anschließend muss die Konfiguration mit „Übernehmen“ gespeichert werden.
$success = IPSKALVIEW_SelectAllCalendars(12345);

// Den kompletten aggregierten Visualisierungszustand als JSON abrufen.
// Enthalten sind events, calendars, eventRange und settings.
$state = IPSKALVIEW_GetAggregatedEvents(12345);

// Alle Termine eines lokalen Kalendertags providerübergreifend abrufen.
$appointments = IPSKALVIEW_GetDayAppointments(12345, '2026-08-11', 0);

// Optional nur Termine einer ausgewählten Kalenderinstanz (z. B. ID 23456).
$appointments = IPSKALVIEW_GetDayAppointments(12345, '2026-08-11', 23456);

// Alle Termine eines inklusiven lokalen Datumsbereichs providerübergreifend abrufen.
$appointments = IPSKALVIEW_GetAppointments(12345, '2026-08-11', '2026-08-17', 0);

// Auch die vollständige Bereichsabfrage kann nach Kalenderinstanz gefiltert werden.
$appointments = IPSKALVIEW_GetAppointments(12345, '2026-08-11', '2026-08-17', 23456);

// Kompakte Tagesliste: summary, start, end, startTime, endTime, hasReminder und calendarName.
$appointments = IPSKALVIEW_GetDayAppointmentsCompact(12345, '2026-08-11', 0);

// Optional nur Termine einer ausgewählten Kalenderinstanz (z. B. ID 23456).
$appointments = IPSKALVIEW_GetDayAppointmentsCompact(12345, '2026-08-11', 23456);

// Kompakte Terminliste für einen inklusiven Datumsbereich.
$appointments = IPSKALVIEW_GetAppointmentsCompact(12345, '2026-08-11', '2026-08-17', 0);

// Auch beim Datumsbereich kann optional nach Kalenderinstanz gefiltert werden.
$appointments = IPSKALVIEW_GetAppointmentsCompact(12345, '2026-08-11', '2026-08-17', 23456);

// Anzahl der Termine eines Tages oder Datumsbereichs ermitteln.
$count = IPSKALVIEW_GetDayAppointmentCount(12345, '2026-08-11', 0);
$count = IPSKALVIEW_GetAppointmentCount(12345, '2026-08-11', '2026-08-17', 0);

// Optional kann auch bei den Zählfunktionen nach Kalenderinstanz gefiltert werden.
$count = IPSKALVIEW_GetDayAppointmentCount(12345, '2026-08-11', 23456);

// Alle heute noch laufenden oder bevorstehenden Termine abrufen bzw. zählen.
$appointments = IPSKALVIEW_GetRemainingDayAppointments(12345, 0);
$count = IPSKALVIEW_GetRemainingDayAppointmentCount(12345, 0);

// Den nächsten noch nicht begonnenen Termin abrufen.
$appointment = IPSKALVIEW_GetNextAppointment(12345, 0);

// Alle aktuell laufenden Termine abrufen oder direkt zählen.
$appointments = IPSKALVIEW_GetCurrentAppointments(12345, 0);
$count = IPSKALVIEW_GetCurrentAppointmentCount(12345, 0);

// Alle Termine abrufen bzw. zählen, die innerhalb der nächsten 24 Stunden beginnen.
$appointments = IPSKALVIEW_GetUpcomingAppointments(12345, 24, 0);
$count = IPSKALVIEW_GetUpcomingAppointmentCount(12345, 24, 0);

// Dieselbe 24-Stunden-Abfrage in der kompakten Darstellung.
$appointments = IPSKALVIEW_GetUpcomingAppointmentsCompact(12345, 24, 0);

// Die nächsten drei noch nicht begonnenen Termine abrufen.
$appointments = IPSKALVIEW_GetNextAppointments(12345, 3, 0);

// Die nächsten drei Termine in der kompakten Darstellung abrufen.
$appointments = IPSKALVIEW_GetNextAppointmentsCompact(12345, 3, 0);

// Alle Jahresereignisse aus allen ausgewählten Kalendern.
$annualEvents = IPSKALVIEW_GetAnniversaryList(12345, 0, 0, '');

// Nur Hochzeitstage der nächsten frei gewählten 90 Tage.
$weddings = IPSKALVIEW_GetAnniversaryList(12345, 0, 90, 'wedding');

// Nur Todestage aus Kalenderinstanz 23456, ohne Zeitbegrenzung.
$deathAnniversaries = IPSKALVIEW_GetAnniversaryList(12345, 23456, 0, 'death');

// Die kompatible Geburtstagsfunktion bleibt erhalten.
$birthdays = IPSKALVIEW_GetBirthdayList(12345, 0, 45);

// Alle exakt bestimmbaren Reminder eines lokalen Kalendertags abrufen.
$reminders = IPSKALVIEW_GetDayReminders(12345, '2026-08-11', 0);

// Reminder eines inklusiven lokalen Datumsbereichs abrufen.
// Der Zeitraum bezieht sich auf den Reminder-Zeitpunkt, nicht auf den Terminbeginn.
$reminders = IPSKALVIEW_GetReminders(12345, '2026-08-11', '2026-08-17', 0);

// Reminder abrufen, die innerhalb der nächsten 30 Minuten fällig werden.
$reminders = IPSKALVIEW_GetUpcomingReminders(12345, 30, 0);

// Den nächsten noch nicht ausgelösten Reminder abrufen.
$reminder = IPSKALVIEW_GetNextReminder(12345, 0);

// Reminder abrufen, die in den letzten zwei Minuten fällig wurden.
// reminderId kann im aufrufenden Skript zur Duplikaterkennung gespeichert werden.
$reminders = IPSKALVIEW_GetDueReminders(12345, 2, 0);

// Alle Reminder-Funktionen können optional auf eine ausgewählte Kalenderinstanz gefiltert werden.
$reminders = IPSKALVIEW_GetUpcomingReminders(12345, 30, 23456);

// Metadaten aller in dieser Ansicht ausgewählten Kalender abrufen.
$calendars = IPSKALVIEW_GetSelectedCalendars(12345);

// Den aktuellen eigenständigen HTML-Inhalt für IPSView abrufen.
$html = IPSKALVIEW_GetIPSViewHTML(12345);

// Die vorhandene IPSView-WebContent-Variable unter Beibehaltung ihrer Objekt-ID neu rendern.
$success = IPSKALVIEW_RegenerateIPSViewHTML(12345);
```

`GetAggregatedEvents()` behält seinen Namen aus Kompatibilitätsgründen. Die Funktion liefert keinen nackten Termin-Array, sondern den vollständigen initialen Visualisierungszustand mit `events`, `calendars`, `eventRange` und `settings`. Für gezielte Skriptabfragen sind die Termin-, Zähl-, Jahresereignis- und Reminder-Funktionen darunter die stabilere Schnittstelle.

`GetDayAppointments()` und `GetAppointments()` verwenden ausschließlich die in
dieser **Kalender Ansicht** ausgewählten Kalender und führen deren lokal
zwischengespeicherte Termine providerübergreifend zusammen. Der Bereich wird
unabhängig von den Visualisierungseinstellungen **Vergangene Tage**, **Zukünftige
Tage** und **Maximale Termine** abgefragt. Verfügbar sind dabei die Termine, die
die jeweiligen Kalender-Instanzen bereits in ihrem eigenen Synchronisationszeitraum
gecached haben. `GetAppointments()` behandelt das angegebene Enddatum inklusiv.
Ganztagstermine berücksichtigen weiterhin das providerseitig exklusive Enddatum
korrekt. Jeder Eintrag enthält zusätzlich `calendarInstanceId`, `calendarName`,
`calendarColor` und `canWrite`. Als letztes optionales Argument kann bei beiden
Funktionen die Instanz-ID eines ausgewählten Kalenders angegeben werden. Der
Standardwert `0` liefert alle ausgewählten Kalender.

Die Funktionen liefern JSON. Beispiel:

```php
$appointments = json_decode(
    IPSKALVIEW_GetDayAppointments(12345, date('Y-m-d'), 0),
    true,
    512,
    JSON_THROW_ON_ERROR
);
```

Für einfache Skripte stehen zusätzlich `GetDayAppointmentsCompact()`,
`GetAppointmentsCompact()`, `GetUpcomingAppointmentsCompact()` und
`GetNextAppointmentsCompact()` bereit. Sie verwenden dieselben Auswahl-, Zeitfenster-
und Mengenregeln wie ihre vollständigen Gegenstücke, liefern pro Termin aber
ausschließlich `summary`, `start`, `end`, `startTime`, `endTime`, `hasReminder` und
`calendarName`. `start`
und `end` sind dabei immer lokale Datumswerte im Format `YYYY-MM-DD`. Bei
zeitgebundenen Terminen enthalten `startTime` und `endTime` die lokale Uhrzeit im
Format `HH:MM`. Ganztagstermine liefern die lokalisierte Bezeichnung
`Ganztägig`/`All day` als `startTime`, einen leeren `endTime`-Wert und in `end`
das sichtbare inklusive Enddatum statt der providerseitig technischen exklusiven
Endgrenze. `hasReminder` ist ein boolescher Wert und zeigt an, ob für den Termin
eine wirksame Erinnerung konfiguriert ist; dabei werden auch aktive
Kalender-Standarderinnerungen und komplexe Provider-Erinnerungen berücksichtigt.
`calendarName` enthält immer den Namen des Quellkalenders und ist insbesondere bei
`CalendarInstanceID = 0` zur Zuordnung zusammengeführter Termine gedacht. Als
letztes optionales Argument kann bei allen Compact-Funktionen die Instanz-ID eines
in dieser Kalender Ansicht ausgewählten Kalenders angegeben werden. `0` liefert
alle ausgewählten Kalender. Eine konkrete ID filtert ausschließlich auf diesen
Kalender; eine nicht ausgewählte oder unbekannte ID liefert ein leeres JSON-Array.

Für typische Symcon-Skripte stehen zusätzlich Komfortfunktionen zur Verfügung.
`GetDayAppointmentCount()` und `GetAppointmentCount()` liefern direkt eine Zahl,
ohne dass die Terminliste zuvor in PHP dekodiert werden muss. Beide akzeptieren
optional eine ausgewählte Kalenderinstanz als Filter.

`GetRemainingDayAppointments()` liefert alle Termine des heutigen Tages, die zum
Abfragezeitpunkt noch nicht beendet sind. Laufende und ganztägige Termine werden
dabei mit berücksichtigt. `GetRemainingDayAppointmentCount()` liefert für dieselbe
Auswahl direkt die Anzahl. Auch diese beiden Funktionen können optional auf eine
ausgewählte Kalenderinstanz eingeschränkt werden.

`GetCurrentAppointments()` liefert ausschließlich Termine, die gerade laufen.
`GetCurrentAppointmentCount()` liefert für dieselbe Auswahl direkt die Anzahl.
`GetNextAppointment()` ist bewusst davon getrennt und liefert den nächsten noch
nicht begonnenen Termin aus dem lokal synchronisierten Zukunftsbestand. Ist kein
kommender Termin im Cache vorhanden, wird JSON `null` zurückgegeben.
`GetNextAppointments()` liefert entsprechend die nächsten 1 bis 1000 noch nicht
begonnenen Termine als Liste. `GetNextAppointmentsCompact()` verwendet dieselbe
Auswahl und Mengenbegrenzung, reduziert die Einträge jedoch auf die oben beschriebene
kompakte Darstellung. Alle Funktionen unterstützen den optionalen Kalenderfilter.

`GetUpcomingAppointments()` liefert Termine, die innerhalb der angegebenen nächsten
Stunden beginnen. Bereits laufende Termine werden bewusst nicht berücksichtigt und
können über `GetCurrentAppointments()` abgefragt werden. Das Zeitfenster darf 1 bis
26280 Stunden betragen und kann über Mitternacht sowie mehrere Kalendertage reichen.
`GetUpcomingAppointmentsCompact()` verwendet exakt dasselbe Zeitfenster und liefert
die kompakte Darstellung. `GetUpcomingAppointmentCount()` liefert für dieselbe
Auswahl direkt die Anzahl. Alle drei Funktionen unterstützen den optionalen
Kalenderfilter.

`GetAnniversaryList()` liefert die von OpenCalendar verwalteten Jahresereignisse unabhängig vom normalen Synchronisationszeitraum der Terminansicht. Das erste optionale Argument ist die Kalenderinstanz: `0` berücksichtigt alle in dieser Kalender Ansicht ausgewählten Kalender, eine konkrete Instanz-ID nur diesen Kalender. Das zweite optionale Argument ist die frei wählbare Anzahl der nächsten Tage. `0` liefert alle hinterlegten Jahresereignisse, jeder positive Wert filtert auf Einträge, deren nächstes Vorkommnis innerhalb dieses Zeitraums liegt. Das dritte optionale Argument filtert auf `birthday`, `anniversary`, `wedding` oder `death`; ein leerer Wert liefert alle Typen. Pro Eintrag werden `name`, `anniversaryType`, `anniversaryDate`, `nextDate`, `years`, `displayName`, `daysUntil`, `calendarInstanceId`, `calendarName` und `calendarColor` geliefert. Geburtstage enthalten zusätzlich `birthDate`, `nextBirthday` und `age`. `GetBirthdayList()` bleibt als kompatibler Spezialfall für Geburtstage erhalten.

Für Reminder stehen fünf providerübergreifende Lesefunktionen bereit.
`GetDayReminders()` und `GetReminders()` liefern alle Erinnerungen, deren **effektiver
Reminder-Zeitpunkt** auf den angegebenen Tag bzw. in den inklusiven Datumsbereich fällt.
Der Termin selbst kann dabei später beginnen. `GetUpcomingReminders()` liefert
Erinnerungen, die innerhalb der nächsten angegebenen Minuten fällig werden.
`GetNextReminder()` liefert den nächsten exakt bestimmbaren Reminder oder JSON `null`.
`GetDueReminders()` ist für zyklische Skripte gedacht und liefert ausschließlich
Reminder, die innerhalb der angegebenen Toleranz **bereits fällig geworden** sind;
zukünftige Reminder werden dabei nicht vorzeitig ausgegeben.

Jeder Reminder-Eintrag enthält `reminderId`, `summary`, `calendarInstanceId`,
`calendarName`, `calendarColor`, `start`, `startTimestamp`, `allDay`, `location`,
`reminderMode`, `minutesBeforeStart`, `reminderTimestamp`, `reminderDateTime`,
`reminderIndex` und `reminderCount`. Ein Termin mit mehreren Erinnerungen erzeugt
für jeden exakt bestimmbaren Auslösezeitpunkt einen eigenen API-Eintrag. Die Einträge
tragen dabei `reminderMode = multiple`; bei einem Kalenderstandard bleibt der Modus
`default`, auch wenn dieser mehrere konkrete Auslösezeitpunkte enthält.
`reminderId` bleibt bei unverändertem Termin und Reminder stabil und kann vom
aufrufenden Skript gespeichert werden, um bei überlappenden zyklischen Abfragen eine
doppelte Verarbeitung zu vermeiden. Deaktivierte Reminder sowie komplexe
Provider-Konfigurationen, für die OpenCalendar keine exakten providerneutralen
Auslösezeitpunkte bestimmen kann, werden bewusst nicht erfunden und daher von diesen
Reminder-APIs ausgelassen. Alle fünf Funktionen unterstützen den optionalen
Kalenderfilter.

`GetSelectedCalendars()` liefert die in der Instanz ausgewählten und aktivierten
Kalender als JSON. Neben `instanceId`, `name`, `color`, `canWrite`, `timezone`, den
Serientermin-Fähigkeiten und `maxReminders` enthält jeder Eintrag zusätzlich
`provider`, `lastSynchronization`, `status` und `lastError`. `provider` ist ein
stabiler Schlüssel mit `apple`, `caldav`, `google`, `microsoft`, `ics` oder
`unknown`. `lastSynchronization` ist der Unix-Zeitstempel der letzten erfolgreichen
Synchronisation und bleibt `0`, solange noch keine erfolgreiche Synchronisation
stattgefunden hat. `status` enthält den numerischen Symcon-Instanzstatus;
`lastError` ist leer, wenn kein letzter Synchronisationsfehler gespeichert ist. Der
nur im Browser gesetzte temporäre Kalenderfilter verändert diese konfigurierte
Auswahl nicht.

`SelectAllCalendars()` trägt alle vorhandenen Kalender-Instanzen ausschließlich
in das aktuell geöffnete Konfigurationsformular ein und aktiviert sie dort. Eine
bereits im Formular vorhandene individuelle Auswahl wird ersetzt. Die Auswahl
wird erst durch **Übernehmen** dauerhaft gespeichert. Die Funktion liefert
`false`, wenn keine Kalender-Instanz vorhanden ist.

`RegenerateIPSViewHTML()` rendert den Inhalt der bestehenden
IPSView-WebContent-Variable neu, ohne deren Objekt-ID, Position oder bestehende
Verknüpfungen zu verändern. Die Funktion liefert `false`, wenn die
IPSView-HTML-Ausgabe deaktiviert ist oder der Inhalt nicht aktualisiert werden
konnte.

## Technische Hinweise

Kachel und IPSView-Seite werden aus derselben Asset-Struktur unter
`visualization/` erzeugt. Die vendorten Helper `VisualizationThemeHelper`,
`IPSViewStyleConfigurationHelper`, `IPSViewControlThemeHelper`,
`IPSViewStyleHelper` und `IPSViewHTMLPageHelper` sorgen für gemeinsame
Symcon-Designvariablen, IPSView-Stilrollen und die kontrollierte Verwaltung der
WebContent-Variable. `IPSViewControlThemeHelper` und
`IPSViewStyleConfigurationHelper` ergänzen den vollständigen nativen
109-Farben-Katalog samt Vererbung und gezielten Overrides. Kalender- und
Terminfarben bleiben davon unabhängige fachliche Inhaltsfarben.

### Tagesübersicht der Kalenderansichten

In der Monatsansicht öffnet ein Klick auf die Tageszahl oder einen freien Bereich der Tageszelle die Tagesübersicht; der Hinweis `+ weitere` bleibt ebenfalls direkt anklickbar. In der Tage-, Wochen- und Arbeitswochenansicht öffnet ein Klick auf einen freien Bereich des jeweiligen Tages dieselbe Tagesübersicht. In der Agenda öffnet die Tagesüberschrift die gleiche Übersicht und ist auch per Tastatur mit Eingabe- oder Leertaste bedienbar. Die Übersicht zeigt alle Termine des Tages, ganztägige zuerst und anschließend zeitgebundene chronologisch, sowie die Terminanzahl. Ein Klick auf einen Termin öffnet zunächst die Termindetail-Ansicht. Von dort kann ein schreibbarer Einzeltermin gezielt bearbeitet werden. Ist mindestens ein beschreibbarer Kalender verfügbar, kann über **Termin an diesem Tag erstellen** direkt ein neuer Termin für den ausgewählten Tag angelegt werden. Für einen zukünftigen ausgewählten Tag wird 09:00 Uhr vorgeschlagen; für den heutigen Tag wird nach Möglichkeit die nächste volle Stunde verwendet. Kurz vor Mitternacht bleibt der Start am aktuellen Tag, statt auf eine bereits vergangene Uhrzeit zurückzufallen. Der zusätzliche Floating-Button zum Erstellen eines Termins bleibt in Agenda und Liste als direkter Schnellzugriff sichtbar.
