# Unveröffentlicht

## Korrigiert

- Die Kalender Ansicht erkennt startbereite Kalender und aktualisiert
  Kachel und IPSView nach dem Start oder einer Konfigurationsänderung ohne
  die bisherige Wartezeit von bis zu 30 Sekunden. Ungültige Statuswerte
  gelten nicht als Startbestätigung.

- Puffertermine lassen sich aus Kachel und IPSView auch dann anlegen, wenn die
  übermittelten Uhrzeiten Millisekunden enthalten.
- Das Löschen eines nur in Symcon gespeicherten Puffertermins entfernt seine
  Verknüpfung sofort. Nach dem letzten Puffer kann der Haupttermin ohne erneute
  Synchronisierung in einen anderen Kalender verschoben werden.
- Der ICS/Webcal-Einstieg bleibt auch ohne aktives ICS-Konto verfügbar und
  führt dann durch die Kontoeinrichtung. Die drei Assistenten-Buttons haben
  kürzere Beschriftungen.

## Neu

- Bei vollständiger Designübernahme aus dem Visu Toolkit hat die Akzentfarbe
  für Auswahl und Fokus Vorrang. Die automatische Textkorrektur für die Auswahl
  lässt sich je Ausgabe einschalten und ist zunächst deaktiviert.

- Die Kalenderansicht kann alle acht Farbrollen und den violetten Akzent aus dem Visu Toolkit getrennt für Kachel und IPSView übernehmen. Bestehende Statusverknüpfungen sowie Kalender- und Terminfarben bleiben erhalten.

- Die Kalenderansicht erhält einen Kachel- und einen IPSView-Designer mit Farbkarten. Kalenderfarben und bestehende Skalierung bleiben erhalten.

- Die Discovery-Instanz **Kalender Einrichtung** führt nun auch zusätzliche
  Symcon-lokale Kalenderkonten mit Name, Farbe, Kalenderinstanz und
  Ansichtszuordnung durch die vollständige Einrichtung.
- Einzelne Termine mit Uhrzeit können in Kachel und IPSView Puffertermine davor
  und danach erhalten. Diese bleiben wahlweise unabhängig oder folgen späteren
  Änderungen und bestätigten Löschungen des Haupttermins, auch beim Anbieter.
  Die Puffer können wahlweise beim Anbieter oder ausschließlich in Symcon
  gespeichert werden.

- Ein geführter Ablauf prüft und ergänzt weitere ICS/Webcal-Abonnements eines
  vorhandenen Kontos und führt bis zur Zuordnung in eine Kalender Ansicht.
- Ein kurzer Assistent ergänzt weitere Kalender eines bestehenden Kontos,
  verwendet vorhandene Kalenderinstanzen und ordnet sie einer Kalender Ansicht zu.
  Der Kalender Konfigurator bietet einen Einstieg zur Kalender Einrichtung.
- Die Kalender Ansicht kann unter Symcon 9.1 optional zusätzlich zur normalen
  Kachel als native HTML-Vollbildansicht angeboten werden.
- Die neue **Kalender Einrichtung** führt schrittweise durch Anbieter, Konto,
  Kalenderauswahl und Kalender Ansicht. Bestehende Installationen können die
  bisherige manuelle Einrichtung weiter nutzen.
- Symcon-lokale Kalender benötigen kein externes Konto, unterstützen Termine und
  Aufgaben und können als ICS-Datei exportiert werden.
- Microsoft-365-Kalender können eine Microsoft-To-Do-Liste für neue native
  Aufgaben auswählen. Dafür ist `Tasks.ReadWrite` erforderlich. Achtung:
  Bestehende kalenderbasierte Aufgaben werden nicht automatisch übertragen.
- Dateianhänge können nach getrennter Freigabe in Kalender und Ansicht angezeigt
  und heruntergeladen werden. Für lokale Kalender und Google-Termine ist lokale
  Ablage in Symcon möglich; Microsoft 365, Microsoft To Do und Apple/CalDAV
  unterstützen bei freigegebenem Anbieterspeicher Upload und einzelnes Löschen.
  Google-Anbieteranhänge öffnen über bestätigte Links; ICS/Webcal bleibt lesend.
- Externe Kalender können in ihrer Kalenderinstanz eine eigene Anzeigefarbe erhalten. Das gilt auch für schreibgeschützte ICS-/Webcal-Feeds ohne Anbieterfarbe und wirkt in Kachel und IPSView.

- Optionale, frei sortierbare Buchstaben-Schaltflächen für häufig verwendete Kalenderansichten in der Kopfzeile von Kachel und IPSView. Das Formular zeigt fünf Zeilen; auf schmalen Anzeigen ordnet sich die Kopfzeile in zwei feste Reihen, die Tasten lassen sich bei Platzmangel seitlich wischen und die Datumsüberschrift wird numerisch verkürzt. Die Ansichtswahl bleibt clientlokal.
- Aufgabentermine erhalten bei lokalen Kalendern, CalDAV und Google eine
  anbieterbezogene Kennzeichnung. Microsoft-To-Do-Serien folgen den
  Wiederholungsregeln von Microsoft; Aufgabenstatus und Terminstatus bleiben
  unabhängig voneinander.

## Fixes

- Google-Kalender benötigen weniger Abfragen. Bei einem vorübergehenden
  Abfragelimit versucht OpenCalendar den Abruf einmal im Hintergrund erneut.
  Mit nutzbarem Cache erscheint Status 202 erst nach drei gedrosselten
  Synchronisationen in Folge. Das Symcon-Meldungslog weist auf das Limit hin.
- Die Kalender-Ansicht zeigt bei aktivierter HTML-Vollbildoption einen eigenen
  Vollbild-Button in der nativen Kachel, auch wenn der Symcon-Button nicht sichtbar ist.
  Die IPSView-HTML-Ausgabe kann bei Browserfreigabe über denselben Button in den
  Browser-Vollbildmodus wechseln.
- Bereits gespeicherte lokale Kalenderfarben im alten Hexformat werden angezeigt,
  ohne die Benutzereinstellung beim Anwenden der Konfiguration zu überschreiben.
- CalDAV-Termine werden bei unterschiedlich kodierten Ressourcenadressen nicht
  mehrfach aus dem Cache übernommen.
- Verschobene IPSView-Ausgabeobjekte behalten ihre Identität; eingebettete
  Ansichten und Apps ermitteln den Aktionsendpunkt und zeigen Speicherfehler an.
- IPSView-Datumsfelder, Auswahllisten, Schriften und Dialoggrenzen bleiben in
  der App bedienbar; Datum und Uhrzeit werden vor dem Speichern übernommen.
- Gemeinsame Mausrad-, Scroll- und Frame-Unterstützung verbessert die Bedienung
  von Kachel und IPSView.
- Große Kalenderdaten bleiben beim Seitentransfer innerhalb des gemeinsamen
  Symcon-Instanzpufferlimits.
- Microsoft-To-Do-Serienaufgaben werden nach Änderungen erneut eingelesen;
  ein unbestätigter Anbieterzustand wird nicht als Erfolg ausgegeben.
- Die Kalenderansicht protokolliert Ausnahmen ohne ungeprüfte Anbietertexte,
  Termininhalte oder private URLs im Debug-Kanal.
- Die Kalender-Kopfzeile bleibt auf Tablets mit mehr als 560 CSS-Pixeln Kachelbreite einzeilig, auch bei größerer Schrift. Schnellansichten lassen sich bei Platzmangel seitlich wischen.
- Bei ausgeblendetem Instanztitel nutzt die Kalender-Kachel ab Symcon 9.1 den oberen Platz und hält einen sichtbaren Maximieren-Button frei. Schmale Kacheln mit Maximieren-Button, sichtbare Titel und Symcon 9.0 behalten den erforderlichen oberen Abstand.
- Google-Termine lassen sich beim Bearbeiten zwischen Uhrzeit und ganztägig umstellen, ohne dass Google den Startzeitpunkt zurückweist.
