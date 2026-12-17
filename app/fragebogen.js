// ============================================================
// FRAGEBÖGEN – hier kannst du Fragen ändern, ergänzen oder löschen.
//
// Fragetypen:
//   skala     → 1 bis 10 antippen (links/rechts = Beschriftungen)
//   wahl      → eine Antwort antippen
//   mehrfach  → mehrere Antworten antippen
//   text      → freie Antwort
// spalte   = Spaltenüberschrift im Google Sheet (kurz halten und später nicht mehr
//            ändern, sonst landen die Antworten in einer neuen Spalte)
// nurWenn  = Frage nur zeigen, wenn eine andere Frage so beantwortet wurde
// pflicht: false = darf leer bleiben
// ============================================================

// ---------- Start-Check (erster Login) und Abschluss-Check (Woche 16) ----------
// Beide Male dieselben Fragen → im Sheet siehst du den Vorher-Nachher-Vergleich.
window.FRAGEBOGEN = {
  start: {
    titel: "Dein Start-Check",
    intro: "Bevor es losgeht: ein paar kurze Fragen, damit ich dein Training gut auf dich abstimmen kann. Einfach antippen – es gibt kein richtig oder falsch. Dauert ca. 2 Minuten."
  },
  ende: {
    titel: "Dein Abschluss-Check",
    intro: "Du hast es fast geschafft! Beantworte bitte noch einmal dieselben Fragen wie am Anfang – so sehen wir, wie weit du gekommen bist."
  },
  fragen: [
    { spalte: "Nervosität vor Spielen (1-10)", typ: "skala", frage: "Wie nervös bist du normalerweise vor einem Spiel?", links: "ganz ruhig", rechts: "sehr nervös" },
    { spalte: "Schlafqualität (1-10)", typ: "skala", frage: "Wie gut schläfst du – besonders in der Nacht vor einem Spiel?", links: "sehr schlecht", rechts: "sehr gut" },
    { spalte: "Selbstvertrauen (1-10)", typ: "skala", frage: "Wie sehr vertraust du im Spiel auf dein Können?", links: "gar nicht", rechts: "voll und ganz" },
    { spalte: "Konzentration (1-10)", typ: "skala", frage: "Wie gut kannst du dich das ganze Spiel über konzentrieren?", links: "kaum", rechts: "sehr gut" },
    { spalte: "Umgang mit Fehlern (1-10)", typ: "skala", frage: "Wie schnell bist du nach einem Fehler wieder voll da?", links: "sehr langsam", rechts: "sofort" },
    { spalte: "Mentale Techniken bisher", typ: "wahl", frage: "Hast du schon mit mentalen Techniken gearbeitet (z. B. Atemübungen, Visualisierung, Mentaltraining)?", optionen: ["Ja", "Nein", "Weiß nicht"] },
    { spalte: "Wie intensiv", typ: "wahl", frage: "Wie intensiv?", nurWenn: { "Mentale Techniken bisher": "Ja" },
      optionen: ["Einmal ausprobiert", "Ab und zu", "Regelmäßig allein", "Mit Mentaltrainer/in"] },
    { spalte: "Sofort ändern", typ: "mehrfach", frage: "Was würdest du im mentalen Bereich am liebsten sofort ändern? (mehrere möglich)",
      optionen: ["Weniger Nervosität", "Mehr Selbstvertrauen", "Bessere Konzentration", "Fehler schneller abhaken", "Mehr Motivation", "Mit Druck umgehen", "Besser schlafen", "Etwas anderes"] },
    { spalte: "Ziel nächste Saison", typ: "text", frage: "Was ist dein Ziel für die nächste Saison?", pflicht: false, platzhalter: "z. B. Stammplatz, in die nächste Altersstufe aufsteigen …" }
  ]
};

// ---------- Wochen-Feedback (jede Woche, zur abgeschlossenen Woche) ----------
window.WOCHEN_FEEDBACK = {
  titel: "Wochen-Feedback",
  intro: "Wie ist deine Woche gelaufen? Ein paar Klicks reichen – deine Antworten sieht nur dein Mentaltrainer.",
  fragen: [
    { spalte: "Wie war die Woche", typ: "wahl", frage: "Wie ist dir die Woche gegangen?", optionen: ["😣 Schwer", "😐 Geht so", "🙂 Gut", "😃 Super"] },
    { spalte: "Aufgabe umgesetzt", typ: "wahl", frage: "Hast du die Wochenaufgabe ausprobiert?", optionen: ["Ja, oft", "Ein paar Mal", "Nein, noch nicht"] },
    { spalte: "Verbesserung gemerkt", typ: "wahl", frage: "Hast du schon eine Verbesserung gemerkt?", optionen: ["Ja, deutlich", "Ein bisschen", "Noch nicht"] },
    { spalte: "Stolz auf", typ: "text", frage: "Worauf bist du diese Woche stolz?", pflicht: false, platzhalter: "Auch kleine Dinge zählen!" },
    { spalte: "Ziel nächste Woche", typ: "text", frage: "Was ist dein Ziel für nächste Woche?", pflicht: false, platzhalter: "z. B. nach jedem Fehler mein Reset-Ritual machen" }
  ]
};
