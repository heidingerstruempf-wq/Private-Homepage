# Mentaltraining-App – Einrichtung & Verwaltung

Die App (`/app/`) zeigt die Inhalte an. Die **Verwaltung** ist ein Google Sheet:
Dort legst du Kunden an, sperrst Zugänge, pflegst Videos und Texte und siehst
alle Fragebogen-Antworten. Ein kleines Skript im Sheet verbindet beides.

## Einmalige Einrichtung (ca. 15 Minuten)

1. **Google Sheet anlegen:** sheets.new → Name z. B. „Mentaltraining-App Verwaltung“.
2. **Skript einfügen:** im Sheet *Erweiterungen → Apps Script*. Den Inhalt von
   `Code.gs` komplett hineinkopieren (vorhandenen Text ersetzen) und speichern.
3. **Oben im Skript anpassen:** `APP_URL` (Adresse deiner App, z. B.
   `https://deine-domain.at/app/`), bei Bedarf `PROGRAMM_NAME` und `NACHLAUF_WOCHEN`.
4. **Ersteinrichtung:** Sheet neu laden → Menü *Mentaltraining-App → Ersteinrichtung*.
   Google fragt einmal nach Berechtigungen → erlauben. Danach gibt es die Blätter
   **Kunden**, **Wochen** und **Visualisierungen** (mit Beispielinhalten) und einen Test-Zugang.
5. **Veröffentlichen:** im Apps-Script-Fenster *Bereitstellen → Neue Bereitstellung →
   Typ: Web-App*. „Ausführen als: **Ich**“, „Zugriff: **Jeder**“ → Bereitstellen.
   Die angezeigte **Web-App-URL** kopieren.
6. **App verbinden:** in `app/config.js` bei `api:` die URL eintragen. Ab dann ist der
   Demo-Modus aus und nur echte Zugangscodes funktionieren.

> „Zugriff: Jeder“ bedeutet nur, dass die App das Skript erreichen kann. Ohne
> gültigen Zugangscode gibt das Skript keine Inhalte heraus. Das Sheet selbst bleibt privat.

> Änderst du später etwas am Skript: *Bereitstellen → Bereitstellungen verwalten →
> Bearbeiten → Version: Neue Version*. Sonst bleibt die alte Version aktiv.

## Tägliche Verwaltung

| Was | Wie |
|---|---|
| Neuen Kunden anlegen | Menü *Kunde anlegen …* → Name, E-Mail, Startdatum. Der Code wird erzeugt, auf Wunsch geht eine Willkommens-Mail raus. |
| Zugang sperren | Zeile(n) markieren → *Markierte Kunden sperren* (oder Status auf „gesperrt“). Wirkt beim nächsten Öffnen der App. |
| Zugang verlängern | Datum in „Zugang bis“ ändern. |
| Nach 16 Wochen | Automatisch: „Zugang bis“ = Start + 16 Wochen + 4 Wochen Nachlauf. Danach kommt man nicht mehr rein. |
| Videos eintragen | Blatt *Wochen* / *Visualisierungen*: Vimeo-Link in die Spalte kopieren. Auch YouTube- oder MP3-Links gehen. |
| Visualisierungen staffeln | Spalte „Frei ab Woche“: z. B. alle auf 4, oder 4/6/8/10/12. |
| Fragebogen-Antworten | Blätter *Fragebogen* (Start- und Abschluss-Check) und *Wochen-Feedback*. Werden beim ersten Eintrag automatisch angelegt. |
| Wöchentliche Erinnerungs-Mail | Menü *Wöchentliche Erinnerungs-Mail einschalten*: Jeder Kunde bekommt an seinem Freischalt-Tag um ca. 7 Uhr eine E-Mail mit Link und Hinweis auf das Wochen-Feedback. |

Die Fragen der Fragebögen änderst du in `app/fragebogen.js`.

## Videos (Empfehlung Vimeo)

- Videos auf **Vimeo** hochladen (ab Plan „Starter“), Sichtbarkeit **„Ausblenden auf Vimeo“**
  und unter *Einbetten* **nur deine Domain erlauben**. Dann laufen die Videos nur in deiner App.
- Den Link (z. B. `https://vimeo.com/123456789/abcdef1234`) ins Sheet kopieren.

## Datenschutz – wichtig, weil du mit Kindern arbeitest

*Das hier ist kein Rechtsrat. Lass die Punkte am besten kurz von einer Datenschutz-Beratung oder der WKO prüfen.*

1. **Einwilligung der Eltern einholen:** In Österreich können Kinder erst ab **14 Jahren**
   selbst in die Datenverarbeitung einwilligen. Hol die Einwilligung der Eltern **schriftlich**
   ein, am besten gleich bei der Anmeldung bzw. im Vertrag. Die Checkbox in der App
   ist nur eine zusätzliche Bestätigung.
2. **Gesundheitsnahe Daten:** Antworten zu Nervosität, Schlaf oder Druck können als
   Gesundheitsdaten gelten (Art. 9 DSGVO). Dafür braucht es eine **ausdrückliche Einwilligung**
   für genau diesen Zweck.
3. **Google als Auftragsverarbeiter:** Ein privates Gmail-Konto hat **keinen
   Auftragsverarbeitungsvertrag**. Nutze für die Verwaltung ein **Google-Workspace-Konto**
   (Business, ab ca. 7 €/Monat), dort den Datenverarbeitungszusatz akzeptieren und als
   Datenregion Europa wählen.
4. **So wenig Daten wie möglich:** Als Name reicht der Vorname oder ein Kürzel. Als E-Mail
   am besten die eines Elternteils. Kein Geburtsdatum, keine Adresse.
5. **Löschen:** Nach Programmende plus einer festen Frist (z. B. 6 Monate) Kunden- und
   Fragebogen-Zeilen löschen. Diese Frist in der Datenschutzerklärung nennen.
6. **Datenschutzerklärung ergänzen** (`datenschutz.html`): App, Zweck (Mentaltraining),
   Fragebögen, Google Workspace, Vimeo und Speicherdauer. Gespeichert wird auf dem Handy
   nur lokal: Zugangscode, Fortschritt und Abzeichen. Kein Tracking, keine Werbung.
7. **Zugriff:** Teile das Sheet mit niemandem. Schütze dein Google-Konto mit
   **2-Faktor-Anmeldung**.
