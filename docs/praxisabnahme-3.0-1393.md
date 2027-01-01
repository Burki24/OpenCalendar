# Praxisabnahme der Kalenderansicht in OpenCalendar 3.0, Build 1393

**Bestanden am 01.01.2027 unter Symcon 10.0.** Nach einer einzigen
Bereitschaftsprüfung war die Aktualisierung innerhalb von rund sieben Sekunden
abgeschlossen. Bei Build 1391 dauerte der beobachtete Ablauf rund 35 Sekunden.

## Anlass und Durchführung

Die Kalenderansicht erwartete im Ergebnis von `IPSKAL_GetCalendarStatus()`
das Feld `runtimeReady`. Es fehlte in der 3.0-Linie, sodass die Ansicht auch
bei vollständigen Daten alle 30 Prüfungen durchlief.
[PR #406](https://github.com/Burki24/OpenCalendar/pull/406) ergänzte den
booleschen Laufzeitstatus und präzisierte die Prüfung der Kalenderauswahl.

Für die Praxisabnahme auf einem Produktivsystem wurde die unveränderte
Konfiguration der Ansicht einmal mit `IPS_ApplyChanges()` übernommen. Es lagen
keine offenen Änderungen vor. Die folgenden Messpunkte zeigen den jeweils
beobachteten Zustand in einem einzelnen Durchlauf ab Aufrufbeginn.

| Zeit | Beobachtung |
| ---: | --- |
| 0,00 s | Aufruf von `IPS_ApplyChanges()` für die Kalenderansicht. |
| 0,01 s | Die Ansicht plante den `InitializationTimer` mit 5.000 ms ein. |
| 5,12 s | Die Initialisierung lief. |
| 5,50 s | Beide IPSView-Ausgaben waren aktualisiert. Der `InitializationRefreshTimer` war mit 1.000 ms eingeplant. |
| 6,65 s | Die einzige Bereitschaftsprüfung lief. |
| 7,06 s | Beide Ausgaben waren erneut aktualisiert. Beide Timer waren beendet. |
| 36,25 s | Beide Timer blieben ausgeschaltet. Es gab keinen weiteren Lauf. |

## Datenabgleich und Sichtprüfung

- Vor und nach dem Test meldeten alle 15 ausgewählten Kalender
  `runtimeReady = true` und Instanzstatus 102. Kein Kalender meldete einen Fehler.
- Die aggregierte API-Antwort, die IPSView-Kalendervariable und die eingebundene
  HTML-Box enthielten dieselben 15 Kalender und 65 Termine. Der abgefragte
  Zeitraum stimmte überein. Es gab keine weitere Ergebnisseite.
- Die Sichtprüfung bestätigte die vollständige Darstellung in der
  Kachelvisualisierung und in IPSView. Beide zeigten das übernommene
  Design aus Pittis Visu Toolkit korrekt.
- Die Konfiguration blieb unverändert. Der Test löste keine manuelle
  Kalendersynchronisation aus.

## Prüfumfang

Die Abnahme gilt für die Initialisierung nach einer Konfigurationsübernahme.
Ein Symcon-Neustart, ein Bibliotheks-Reload und Schreibvorgänge bei Anbietern
waren nicht Teil dieses Durchlaufs. Der zugehörige automatisierte
[Regressionstest](../tests/calendar-readiness.php) prüft zusätzlich verzögerte
Bereitschaft, ungültige Antworten und den Abbruch nach 30 Prüfungen.
