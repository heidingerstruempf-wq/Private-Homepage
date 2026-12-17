/**
 * Mentaltraining-App – Verwaltung & Zugangsprüfung
 * ------------------------------------------------
 * Dieses Skript gehört in ein Google Sheet (Erweiterungen → Apps Script).
 * Anleitung: siehe ANLEITUNG.md im selben Ordner.
 *
 * Das Sheet ist deine Verwaltung:
 *   Kunden            → wer Zugang hat, ab wann und bis wann
 *   Wochen            → die 16 Wochen (Titel, Video, Texte)
 *   Visualisierungen  → deine Visualisierungs-Bibliothek
 *   Fragebogen        → Start-Check und Abschluss-Check (Woche 16)
 *   Wochen-Feedback   → kurzes Feedback der Spieler zu jeder Woche
 */

// ======= EINSTELLUNGEN (bei Bedarf anpassen) =======
const APP_URL = "https://DEINE-DOMAIN.at/app/";   // Adresse der App – für Willkommens-Mails
const ABSENDER_NAME = "Florian Heidinger-Strümpf";
const PROGRAMM_NAME = "Mental Stark – 16 Wochen";
const WOCHEN_GESAMT = 16;
const NACHLAUF_WOCHEN = 4;   // so lange bleibt der Zugang nach Woche 16 noch offen
// ====================================================

const BLATT_KUNDEN = "Kunden", BLATT_WOCHEN = "Wochen", BLATT_VISU = "Visualisierungen", BLATT_FB = "Fragebogen", BLATT_WF = "Wochen-Feedback";
const SP = { name: 0, mail: 1, code: 2, start: 3, bis: 4, status: 5, login: 6, notiz: 7 };

// ---------- Menü im Sheet ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu("Mentaltraining-App")
    .addItem("Kunde anlegen …", "kundeAnlegen")
    .addItem("Willkommens-Mail an markierte Kunden", "willkommenMarkiert")
    .addSeparator()
    .addItem("Markierte Kunden sperren", "sperrenMarkiert")
    .addItem("Markierte Kunden freischalten", "freischaltenMarkiert")
    .addSeparator()
    .addItem("Wöchentliche Erinnerungs-Mail einschalten", "erinnerungEin")
    .addItem("Wöchentliche Erinnerungs-Mail ausschalten", "erinnerungAus")
    .addSeparator()
    .addItem("Ersteinrichtung (nur einmal ausführen)", "einrichten")
    .addToUi();
}

// ---------- Schnittstelle für die App ----------
function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (_) {}
  if (body.aktion === "fragebogen") return json_(fragebogenSpeichern_(String(body.code || ""), body.phase, body.woche, body.antworten));
  return json_(pruefen_(String(body.code || "")));
}
function doGet() { return json_({ ok: true, info: "Mentaltraining-App läuft." }); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Sucht den Kunden zum Code und prüft, ob der Zugang gerade gültig ist
function kundePruefen_(eingabe) {
  const code = norm_(eingabe);
  if (code.length < 8) return { fehler: { ok: false, grund: "unbekannt" } };
  const sh = SpreadsheetApp.getActive().getSheetByName(BLATT_KUNDEN);
  const daten = sh.getDataRange().getValues();
  let zeile = -1;
  for (let i = 1; i < daten.length; i++) if (norm_(daten[i][SP.code]) === code) { zeile = i; break; }
  if (zeile < 0) { Utilities.sleep(800); return { fehler: { ok: false, grund: "unbekannt" } }; }

  const k = daten[zeile], heute = tag_(new Date()), start = tag_(k[SP.start]), bis = tag_(k[SP.bis]);
  if (String(k[SP.status]).trim().toLowerCase() !== "aktiv" || start === null) return { fehler: { ok: false, grund: "gesperrt" } };
  if (heute < start) return { fehler: { ok: false, grund: "nochNicht", start: iso_(start) } };
  if (bis !== null && heute > bis) return { fehler: { ok: false, grund: "abgelaufen" } };
  return { sh, zeile, k, code, heute, start, bis, woche: Math.min(WOCHEN_GESAMT, Math.floor((heute - start) / 7) + 1) };
}

function pruefen_(eingabe) {
  const p = kundePruefen_(eingabe);
  if (p.fehler) return p.fehler;
  const { sh, zeile, k, start, bis, woche } = p;
  sh.getRange(zeile + 1, SP.login + 1).setValue(new Date());

  const wochen = zeilen_(BLATT_WOCHEN).map(r => {
    const nr = Number(r[0]); if (!nr) return null;
    const frei = nr <= woche;
    const w = { nr, titel: String(r[1]), frei, freiAb: iso_(start + (nr - 1) * 7) };
    if (frei) { w.video = String(r[2] || ""); w.spieler = String(r[3] || ""); w.eltern = String(r[4] || ""); }
    return w;
  }).filter(Boolean);

  const visualisierungen = zeilen_(BLATT_VISU).map(r => {
    if (!r[1]) return null;
    const ab = Number(r[5]) || 1, frei = woche >= ab;
    const v = { nr: Number(r[0]) || 0, titel: String(r[1]), dauer: String(r[2] || ""), frei, abWoche: ab, freiAb: iso_(start + (ab - 1) * 7) };
    if (frei) { v.video = String(r[3] || ""); v.text = String(r[4] || ""); }
    return v;
  }).filter(Boolean);

  return {
    ok: true, programm: PROGRAMM_NAME,
    name: String(k[SP.name]).trim().split(/\s+/)[0],
    start: iso_(start), bis: bis === null ? null : iso_(bis),
    woche, gesamt: WOCHEN_GESAMT, wochen, visualisierungen,
    fragebogen: fragebogenOffen_(p.code, woche),
    feedback: feedbackOffen_(p.code, woche)
  };
}

// ---------- Fragebogen ----------
// "start" = noch nie ausgefüllt, "ende" = Woche 16 erreicht und Abschluss-Fragebogen fehlt
function fragebogenOffen_(code, woche) {
  const erledigt = {};
  zeilen_(BLATT_FB).forEach(r => { if (norm_(r[2]) === code) erledigt[String(r[3]).toLowerCase()] = 1; });
  if (!erledigt.start) return "start";
  if (woche >= WOCHEN_GESAMT && !erledigt.ende) return "ende";
  return null;
}

// Wochen-Feedback: gefragt wird immer nach der zuletzt abgeschlossenen Woche
function feedbackOffen_(code, woche) {
  const fw = woche - 1;
  if (fw < 1) return null;
  const da = zeilen_(BLATT_WF).some(r => norm_(r[2]) === code && Number(r[3]) === fw);
  return da ? null : fw;
}

function fragebogenSpeichern_(eingabe, phase, woche, antworten) {
  const p = kundePruefen_(eingabe);
  if (p.fehler) return p.fehler;
  if (!antworten || typeof antworten !== "object") return { ok: false, grund: "ungueltig" };

  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    let blattName, spalte4, wert4;
    if (phase === "woche") {
      if (feedbackOffen_(p.code, p.woche) !== Number(woche)) return { ok: true, schonErledigt: true };
      blattName = BLATT_WF; spalte4 = "Woche"; wert4 = Number(woche);
    } else {
      phase = phase === "ende" ? "ende" : "start";
      if (fragebogenOffen_(p.code, p.woche) !== phase) return { ok: true, schonErledigt: true };
      blattName = BLATT_FB; spalte4 = "Phase"; wert4 = phase;
    }
    const ss = SpreadsheetApp.getActive();
    let sh = ss.getSheetByName(blattName) || ss.insertSheet(blattName);
    if (sh.getLastRow() === 0) {
      sh.appendRow(["Zeitpunkt", "Name", "Zugangscode", spalte4]);
      sh.getRange(1, 1, 1, 4).setFontWeight("bold").setBackground("#f9c041"); sh.setFrozenRows(1);
    }

    // Eine Spalte pro Frage – neue Fragen bekommen automatisch eine neue Spalte
    const kopf = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const zeile = [new Date(), String(p.k[SP.name]), String(p.k[SP.code]), wert4];
    Object.keys(antworten).slice(0, 40).forEach(frage => {
      const titel = String(frage).slice(0, 120);
      let spalte = kopf.indexOf(titel);
      if (spalte < 0) { spalte = kopf.length; kopf.push(titel); sh.getRange(1, spalte + 1).setValue(titel).setFontWeight("bold").setBackground("#f9c041"); }
      let wert = antworten[frage];
      wert = Array.isArray(wert) ? wert.join(", ") : String(wert ?? "");
      wert = wert.slice(0, 2000);
      if (/^[=+\-@]/.test(wert) && isNaN(Number(wert))) wert = "'" + wert;   // keine Formeln einschleusen
      zeile[spalte] = /^\d+$/.test(wert) ? Number(wert) : wert;
    });
    for (let i = 0; i < kopf.length; i++) if (zeile[i] === undefined) zeile[i] = "";
    sh.appendRow(zeile);
    sh.getRange(sh.getLastRow(), 1).setNumberFormat("dd.MM.yyyy HH:mm");
    sh.getRange(sh.getLastRow(), 1, 1, kopf.length).setWrap(true).setVerticalAlignment("top");
  } finally { lock.releaseLock(); }
  return { ok: true };
}

// ---------- Verwaltung ----------
function kundeAnlegen() {
  const ui = SpreadsheetApp.getUi();
  const n = ui.prompt("Neuer Kunde", "Name (z. B. Max Mustermann):", ui.ButtonSet.OK_CANCEL);
  if (n.getSelectedButton() !== ui.Button.OK || !n.getResponseText().trim()) return;
  const m = ui.prompt("Neuer Kunde", "E-Mail (Eltern oder Spieler) – darf leer bleiben:", ui.ButtonSet.OK_CANCEL);
  if (m.getSelectedButton() !== ui.Button.OK) return;
  const s = ui.prompt("Neuer Kunde", "Startdatum (TT.MM.JJJJ) – leer = heute:", ui.ButtonSet.OK_CANCEL);
  if (s.getSelectedButton() !== ui.Button.OK) return;

  let start = new Date();
  const t = s.getResponseText().trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (s.getResponseText().trim() && !t) { ui.alert("Datum nicht erkannt. Bitte im Format TT.MM.JJJJ eingeben."); return; }
  if (t) start = new Date(Number(t[3]), Number(t[2]) - 1, Number(t[1]));
  start.setHours(0, 0, 0, 0);
  const bis = new Date(start); bis.setDate(bis.getDate() + 7 * (WOCHEN_GESAMT + NACHLAUF_WOCHEN));

  const sh = SpreadsheetApp.getActive().getSheetByName(BLATT_KUNDEN);
  const code = neuerCode_(sh);
  const mail = m.getResponseText().trim();
  sh.appendRow([n.getResponseText().trim(), mail, code, start, bis, "aktiv", "", ""]);

  if (mail && ui.alert("Kunde angelegt", `Zugangscode: ${code}\n\nWillkommens-Mail jetzt an ${mail} senden?`, ui.ButtonSet.YES_NO) === ui.Button.YES) {
    willkommenSenden_(sh.getLastRow());
    ui.alert("Willkommens-Mail wurde gesendet.");
  } else if (!mail) {
    ui.alert(`Kunde angelegt.\n\nZugangscode: ${code}\n\nGib den Code persönlich weiter.`);
  }
}

function willkommenMarkiert() {
  const zeilen = markierteZeilen_(); let n = 0;
  zeilen.forEach(z => { if (willkommenSenden_(z)) n++; });
  SpreadsheetApp.getUi().alert(`${n} Willkommens-Mail(s) gesendet.`);
}
function sperrenMarkiert() { statusSetzen_("gesperrt"); }
function freischaltenMarkiert() { statusSetzen_("aktiv"); }

function statusSetzen_(status) {
  const sh = SpreadsheetApp.getActive().getSheetByName(BLATT_KUNDEN);
  const zeilen = markierteZeilen_();
  zeilen.forEach(z => sh.getRange(z, SP.status + 1).setValue(status));
  SpreadsheetApp.getUi().alert(`${zeilen.length} Kunde(n) auf „${status}“ gesetzt.`);
}

function markierteZeilen_() {
  const ss = SpreadsheetApp.getActive(), sh = ss.getActiveSheet();
  if (sh.getName() !== BLATT_KUNDEN) { SpreadsheetApp.getUi().alert("Bitte zuerst im Blatt „Kunden“ die Zeilen markieren."); return []; }
  const set = {};
  sh.getActiveRangeList().getRanges().forEach(r => { for (let z = r.getRow(); z < r.getRow() + r.getNumRows(); z++) if (z > 1) set[z] = 1; });
  return Object.keys(set).map(Number);
}

function willkommenSenden_(zeile) {
  const sh = SpreadsheetApp.getActive().getSheetByName(BLATT_KUNDEN);
  const k = sh.getRange(zeile, 1, 1, 8).getValues()[0];
  if (!k[SP.mail] || !k[SP.code]) return false;
  const vorname = String(k[SP.name]).trim().split(/\s+/)[0];
  const html =
    `<p>Hallo ${esc_(vorname)},</p>
     <p>schön, dass du dabei bist! Ab sofort hast du Zugang zu <b>${esc_(PROGRAMM_NAME)}</b>.</p>
     <p><b>1.</b> Öffne am Handy: <a href="${APP_URL}">${APP_URL}</a><br>
        <b>2.</b> Gib deinen persönlichen Zugangscode ein: <b style="font-size:18px;letter-spacing:1px">${esc_(k[SP.code])}</b><br>
        <b>3.</b> Installiere die App auf deinem Startbildschirm:<br>
        &nbsp;&nbsp;iPhone: Teilen-Symbol → „Zum Home-Bildschirm“<br>
        &nbsp;&nbsp;Android: Menü ⋮ → „App installieren“</p>
     <p>Jede Woche wird ein neues Video freigeschaltet. Bitte gib deinen Code nicht weiter.</p>
     <p>Viel Freude und mentale Stärke!<br>${esc_(ABSENDER_NAME)}</p>`;
  MailApp.sendEmail({ to: String(k[SP.mail]), subject: `Dein Zugang zu ${PROGRAMM_NAME}`, htmlBody: html, name: ABSENDER_NAME });
  return true;
}

// ---------- Wöchentliche Erinnerung per E-Mail ----------
function erinnerungEin() {
  erinnerungAus(true);
  ScriptApp.newTrigger("taeglicheErinnerung").timeBased().everyDays(1).atHour(7).create();
  SpreadsheetApp.getUi().alert("Eingeschaltet: Jeder Kunde bekommt am Tag, an dem seine neue Woche freigeschaltet wird, eine kurze E-Mail (ca. 7 Uhr).");
}
function erinnerungAus(still) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "taeglicheErinnerung").forEach(t => ScriptApp.deleteTrigger(t));
  if (still !== true) SpreadsheetApp.getUi().alert("Wöchentliche Erinnerung ausgeschaltet.");
}
function taeglicheErinnerung() {
  const heute = tag_(new Date());
  const titel = {}; zeilen_(BLATT_WOCHEN).forEach(r => titel[Number(r[0])] = String(r[1]));
  zeilen_(BLATT_KUNDEN).forEach(k => {
    const start = tag_(k[SP.start]), bis = tag_(k[SP.bis]);
    if (!k[SP.mail] || start === null || String(k[SP.status]).trim().toLowerCase() !== "aktiv") return;
    if (bis !== null && heute > bis) return;
    const diff = heute - start;
    if (diff <= 0 || diff % 7 !== 0) return;
    const woche = diff / 7 + 1;
    if (woche > WOCHEN_GESAMT) return;
    const vorname = String(k[SP.name]).trim().split(/\s+/)[0];
    MailApp.sendEmail({
      to: String(k[SP.mail]), name: ABSENDER_NAME,
      subject: `Woche ${woche} ist freigeschaltet: ${titel[woche] || ""}`,
      htmlBody: `<p>Hallo ${esc_(vorname)},</p><p>deine neue Woche wartet auf dich: <b>${esc_(titel[woche] || "Woche " + woche)}</b>.</p>
                 <p><a href="${APP_URL}">Jetzt in der App ansehen →</a></p>
                 <p>Und erzähl mir kurz, wie deine letzte Woche gelaufen ist – das Wochen-Feedback wartet in der App (2 Minuten).</p><p>${esc_(ABSENDER_NAME)}</p>`
    });
  });
}

// ---------- Ersteinrichtung ----------
function einrichten() {
  const ss = SpreadsheetApp.getActive();
  const blatt = (name, kopf, breiten) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(kopf);
    sh.getRange(1, 1, 1, kopf.length).setFontWeight("bold").setBackground("#f9c041");
    sh.setFrozenRows(1);
    breiten.forEach((b, i) => sh.setColumnWidth(i + 1, b));
    return sh;
  };

  const kunden = blatt(BLATT_KUNDEN, ["Name", "E-Mail", "Zugangscode", "Startdatum", "Zugang bis", "Status", "Letzter Login", "Notiz"], [180, 220, 150, 110, 110, 90, 150, 220]);
  kunden.getRange("D2:E").setNumberFormat("dd.MM.yyyy");
  kunden.getRange("G2:G").setNumberFormat("dd.MM.yyyy HH:mm");
  kunden.getRange("F2:F").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["aktiv", "gesperrt"], true).build());
  if (kunden.getLastRow() === 1) {
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 21);
    const bis = new Date(start); bis.setDate(bis.getDate() + 7 * (WOCHEN_GESAMT + NACHLAUF_WOCHEN));
    kunden.appendRow(["Test Zugang", "", neuerCode_(kunden), start, bis, "aktiv", "", "Zum Ausprobieren – startet vor 3 Wochen"]);
  }

  const wochen = blatt(BLATT_WOCHEN, ["Woche", "Titel", "Video (Vimeo-Link)", "Aufgabe für Spieler", "Tipp für Eltern"], [60, 220, 220, 380, 380]);
  if (wochen.getLastRow() === 1) wochen.getRange(2, 1, START_WOCHEN.length, 5).setValues(START_WOCHEN.map((w, i) => [i + 1, w[0], "", w[1], w[2]]));
  wochen.getRange("D:E").setWrap(true);

  const visu = blatt(BLATT_VISU, ["Nr", "Titel", "Dauer", "Video/Audio (Link)", "Beschreibung", "Frei ab Woche"], [50, 220, 80, 220, 380, 110]);
  if (visu.getLastRow() === 1) visu.getRange(2, 1, START_VISU.length, 6).setValues(START_VISU.map((v, i) => [i + 1, v[0], v[1], "", v[2], 4]));
  visu.getRange("E:E").setWrap(true);

  const leer = ss.getSheetByName("Tabelle1") || ss.getSheetByName("Sheet1");
  if (leer && leer.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(leer);
  ss.setActiveSheet(kunden);
  SpreadsheetApp.getUi().alert("Fertig! Die Blätter Kunden, Wochen und Visualisierungen sind angelegt.\n\nNächster Schritt: Bereitstellen → Neue Bereitstellung (siehe Anleitung).");
}

// ---------- Hilfsfunktionen ----------
function zeilen_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
}
function norm_(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
function tag_(d) {
  if (d === "" || d === null || d === undefined) return null;
  if (!(d instanceof Date)) d = new Date(d);
  if (isNaN(d)) return null;
  const s = Utilities.formatDate(d, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), "yyyy-MM-dd").split("-").map(Number);
  return Math.round(Date.UTC(s[0], s[1] - 1, s[2]) / 864e5);
}
function iso_(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
function esc_(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function neuerCode_(sh) {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const vorhanden = {}; sh.getDataRange().getValues().forEach(r => vorhanden[norm_(r[SP.code])] = 1);
  for (;;) {
    const hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
    let c = "";
    for (let i = 0; i < 12; i++) c += abc[parseInt(hex.substr(i * 2, 2), 16) % abc.length];
    c = c.replace(/(.{4})(.{4})(.{4})/, "$1-$2-$3");
    if (!vorhanden[norm_(c)]) return c;
  }
}

// ---------- Startinhalte (werden bei der Ersteinrichtung ins Sheet geschrieben) ----------
const START_WOCHEN = [
  ["Dein Warum", "Warum spielst du Fußball? Schreib drei Gründe auf und häng sie dorthin, wo du sie täglich siehst.", "Fragen Sie Ihr Kind nach seinen Gründen – und hören Sie einfach zu, ohne zu bewerten."],
  ["Ziele, die dich antreiben", "Setz dir ein Ziel für diese Woche, das du selbst in der Hand hast (z. B. 3× pro Training laut coachen).", "Loben Sie Einsatz und Verhalten, nicht nur Tore und Ergebnisse."],
  ["Konzentration im Spiel", "Finde dein Fokuswort (z. B. „Jetzt!“) und nutze es nach jeder Unterbrechung.", "Bitte keine Anweisungen von außen während des Spiels – das zieht die Konzentration ab."],
  ["Visualisierung", "Ab heute ist deine Visualisierungs-Bibliothek offen. Hör dir jeden Abend vor dem Schlafen eine Visualisierung an.", "Schaffen Sie am Abend eine ruhige Atmosphäre – Handy weg, Licht gedimmt."],
  ["Selbstgespräche", "Ersetze „Ich kann das nicht“ durch „Ich lerne das gerade“.", "Achten Sie auf Ihre eigenen Worte nach dem Spiel – Kinder übernehmen sie."],
  ["Umgang mit Fehlern", "Entwickle ein Reset-Ritual nach Fehlern (z. B. Hand über die Stutzen streichen + Fokuswort).", "Fragen Sie nach dem Spiel zuerst: „Hat es dir Spaß gemacht?“"],
  ["Selbstvertrauen aufbauen", "Notiere jeden Abend eine Sache, die dir heute gut gelungen ist.", "Erinnern Sie Ihr Kind an konkrete Erfolgsmomente – das stärkt nachhaltig."],
  ["Halbzeit-Check", "Schau auf deine Ziele aus Woche 2: Was hat sich verändert?", "Reflektieren Sie gemeinsam: Was hat sich seit dem Start getan?"],
  ["Druck & Nervosität", "Nervosität heißt: Dein Körper macht sich bereit. Sag dir: „Ich bin bereit.“", "Nehmen Sie Druck raus: Kein Belohnen oder Bestrafen für Leistung."],
  ["Atmung & Ruhe", "Übe täglich 2 Minuten Box-Atmung: 4 ein – 4 halten – 4 aus – 4 halten.", "Machen Sie die Atemübung einmal gemeinsam mit Ihrem Kind."],
  ["Routinen vor dem Spiel", "Bau dir eine feste Routine für die letzte Stunde vor dem Anpfiff.", "Unterstützen Sie die Routine – pünktlich, ruhig, ohne Last-Minute-Tipps."],
  ["Teamgeist & Kommunikation", "Gib in jedem Training mindestens zwei Mitspielern ein positives Feedback.", "Sprechen Sie positiv über Mitspieler und Trainer – auch zuhause."],
  ["Rückschläge meistern", "Denk an einen Rückschlag, den du schon überwunden hast. Was hat dir geholfen?", "Bei Bankplatz oder Niederlage: erst trösten, später gemeinsam einordnen."],
  ["Motivation halten", "Plane dir für diese Woche eine Extra-Einheit, auf die du Lust hast.", "Lassen Sie Raum für andere Hobbys und Freunde – das schützt vor Ausbrennen."],
  ["Dein mentaler Werkzeugkoffer", "Schreib alle Tools auf, die du gelernt hast, und markiere deine Top 3.", "Fragen Sie Ihr Kind, welches Werkzeug ihm am meisten hilft."],
  ["Wie geht's weiter?", "Setz dir ein mentales Ziel für die nächsten 3 Monate.", "Danke für Ihre Begleitung! Bleiben Sie der sichere Hafen – nicht der zweite Trainer."]
];
const START_VISU = [
  ["Mein perfektes Spiel", "8 Min", "Erlebe ein Spiel, in dem dir alles gelingt – mit allen Sinnen, von der Kabine bis zum Schlusspfiff."],
  ["Ruhe vor dem Anpfiff", "6 Min", "Eine kurze Körperreise, die dich vor dem Spiel ruhig und gleichzeitig wach macht."],
  ["Reset nach dem Fehler", "4 Min", "Übe dein Reset-Ritual im Kopf, damit es im Spiel automatisch abläuft."],
  ["Der sichere Elfmeter", "5 Min", "Visualisiere Standardsituationen: Anlauf, Fokuspunkt, Schuss – immer wieder gleich."],
  ["Mein Ort der Stärke", "7 Min", "Baue dir einen inneren Ort auf, an dem du Kraft und Selbstvertrauen tankst."]
];
