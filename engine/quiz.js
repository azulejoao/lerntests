// quiz.js: small engine for offline tests. A test page sets window.TEST = {...} and then loads this file.
// Question types: mc (choice, options may be graphs), num (number), text (word or phrase),
// table (fill in cells), plot (tap points into a grid). Any question can show a graph (fig) or an info table.
(function () {
"use strict";
const T = window.TEST;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const strip = h => String(h).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const KEY = "quiz:" + T.key;
// English interface for bilingual subjects (BiLi) and English tests: set ui: "en" in window.TEST.
const EN = {
  check: "Check", next: "Next", hint: "Hint", skip: "Answer", jump: "Skip", skipped: "Skipped", doSkipped: "Do the skipped ones", notes: "Notes", notesPh: "Type your notes …", pad: "Write or draw here · Apple Pencil / finger", clear: "Erase page", undo: "Undo", printBlank: "Blank test (PDF)", printKey: "Answer key (PDF)", printWork: "Print my work", selfYes: "My answer fits", selfNo: "Practise again",
  points: "points", right: "Correct!", wrong: "Not quite.", again: "Not right yet. Try again.",
  againHint: "Not right yet. Look at the hint and try again.",
  tableAgain: "The red fields are not right yet. Correct them.",
  plotAgain: "The red points are wrong or some points are missing. Tap a point to remove it.",
  solution: "Answer", yours: "Your answer", accent: "Correct, but check the accents:", typo: "Almost, check the spelling:",
  plotHelp: "Tap the crossing points of the grid to set points.", plotClear: "Clear points",
  endEyebrow: "Test finished", redo: "Practise mistakes", restart: "Start again", allAgain: "Do it all again",
  practise: "Practise these", resumed: "You are continuing where you stopped.", listen: "Listen",
  placeholder: "Type your answer …", ofFirst: "right on the first try", of: "of", sure: "Sure? Your progress will be lost.",
  learnEyebrow: "Learn first", learnGo: "Start the test", learnBack: "Learning part", hideTr: "Cover translation", showTr: "Show translation",
  words: "Words", phrases: "Phrases", dialog: "In a conversation", tapReveal: "Tap a covered line to see it.",
  grades: ["Excellent!", "Very good!", "Well done!", "Keep practising, you can do it!", "Practice makes perfect. Try again with hints!"]
};
const L = Object.assign({
  check: "Prüfen", next: "Weiter", hint: "Tipp", skip: "Lösung", jump: "Überspringen", skipped: "Übersprungen", doSkipped: "Übersprungene machen", notes: "Notizen", notesPh: "Hier Notizen tippen …", pad: "Direkt hier schreiben oder zeichnen · Apple Pencil / Finger", clear: "Seite leeren", undo: "Rückgängig", printBlank: "Leerer Test (PDF)", printKey: "Lösungsblatt (PDF)", printWork: "Meine Antworten drucken", selfYes: "Meine Antwort passt", selfNo: "Noch üben",
  points: "Punkte", right: "Richtig!", wrong: "Leider falsch.", again: "Noch nicht richtig. Versuch es nochmal.",
  againHint: "Noch nicht richtig. Schau dir den Tipp an und versuch es nochmal.",
  tableAgain: "Die roten Felder stimmen noch nicht. Verbessere sie.",
  plotAgain: "Die roten Punkte sitzen falsch oder es fehlen noch Punkte. Tippe einen Punkt an, um ihn zu entfernen.",
  solution: "Lösung", yours: "Deine Antwort", accent: "Richtig, aber achte auf die Akzente:", typo: "Fast richtig geschrieben:",
  plotHelp: "Tippe auf die Kreuzungspunkte im Gitter, um Punkte zu setzen.", plotClear: "Punkte löschen",
  endEyebrow: "Test geschafft", redo: "Fehler wiederholen", restart: "Von vorn beginnen", allAgain: "Nochmal alles",
  practise: "Das solltest du noch üben", resumed: "Du machst da weiter, wo du aufgehört hast.", listen: "Anhören",
  placeholder: "Antwort eingeben …", ofFirst: "beim ersten Versuch richtig", of: "von", sure: "Wirklich? Dein Stand geht verloren.",
  learnEyebrow: "Erst lernen, dann testen", learnGo: "Zum Test", learnBack: "Lernteil", hideTr: "Übersetzung verdecken", showTr: "Übersetzung zeigen",
  words: "Vokabeln", phrases: "Redewendungen", dialog: "So klingt es im Gespräch", tapReveal: "Tippe eine verdeckte Zeile an, um sie zu sehen.",
  grades: ["Hervorragend!", "Sehr gut!", "Gut gemacht!", "Weiter üben, du schaffst das!", "Übung macht den Meister. Nochmal mit Tipps!"]
}, T.ui === "en" ? EN : {}, T.labels || {});
// Academy (areas sprachen, riwo) or ink: false: no Pencil/finger page, only a typed notes field per question.
const NOINK = T.ink === false || (T.ink !== true && ["sprachen", "riwo"].includes((document.querySelector('meta[name="hub:area"]') || {}).content));
const TOUCH = (() => { try { return matchMedia("(hover: none) and (pointer: coarse)").matches; } catch (e) { return false; } })();
if (T.subject) document.body.dataset.subject = T.subject.toLowerCase();

// ---------- numbers ----------
function parseNum(s) {
  s = String(s).trim().replace(/\s+/g, "").replace(/−/g, "-");
  s = s.replace(/^[^\d+\-.,]+/, "").replace(/[^\d.,/]+$/, "");
  const fr = s.match(/^(-?\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/);
  if (fr) return parseNum(fr[1]) / parseNum(fr[2]);
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");   // 1.250 = twelve hundred fifty
  return s && /^-?\d*\.?\d+$/.test(s) ? Number(s) : NaN;
}
const fmt = n => Number(Number(n).toFixed(6)).toLocaleString("de-DE", { maximumFractionDigits: 6 });
function numOk(v, a, tol) {
  const x = parseNum(v);
  if (isNaN(x)) return false;
  return Math.abs(x - a) <= (tol != null ? tol : Math.max(1e-9, Math.abs(a) * 0.001));
}

// ---------- text ----------
const deacc = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const tnorm = s => String(s).toLowerCase().replace(/[’`´]/g, "'").replace(/[.,!?;:¡¿"“”„()]/g, " ").replace(/\s+/g, " ").trim();
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
function textJudge(v, q) {
  const n = tnorm(v), acc = q.accept.map(tnorm);
  if (acc.includes(n)) return "exact";
  if (acc.some(a => deacc(a) === deacc(n))) return "accent";
  if (q.strict) return "";   // grammar forms: one letter changes the form (écris / écrit), so no typo tolerance
  if (acc.some(a => a.length >= 5 && lev(deacc(a), deacc(n)) <= 1)) return "typo";
  return "";
}

// ---------- graphs ----------
let gid = 0;
function geom(g) {
  const W = g.w || 360, H = g.h || 270;
  const l = g.small ? 26 : 44, r = 14, t = g.yl && !g.small ? 26 : 12, b = g.xl && !g.small ? 42 : 26;
  const [x0, x1] = g.x, [y0, y1] = g.y;
  const X = x => l + (x - x0) / (x1 - x0) * (W - l - r);
  const Y = y => H - b - (y - y0) / (y1 - y0) * (H - b - t);
  const inv = (px, py) => [x0 + (px - l) / (W - l - r) * (x1 - x0), y0 + (H - b - py) / (H - b - t) * (y1 - y0)];
  return { g, W, H, l, r, t, b, x0, x1, y0, y1, X, Y, inv, id: "g" + (++gid) };
}
function fnPath(G, f, from, to) {
  const a = from != null ? from : G.x0, z = to != null ? to : G.x1, N = 220, lo = G.y0 - (G.y1 - G.y0), hi = G.y1 + (G.y1 - G.y0);
  let d = "", pen = false;
  for (let k = 0; k <= N; k++) {
    const x = a + (z - a) * k / N, y = f(x);
    if (!isFinite(y) || y < lo || y > hi) { pen = false; continue; }
    d += (pen ? "L" : "M") + G.X(x).toFixed(1) + " " + G.Y(y).toFixed(1); pen = true;
  }
  return d;
}
function graphSVG(G, extra) {
  const g = G.g, sx = g.sx || 1, sy = g.sy || 1, eps = 1e-9;
  let s = '<svg viewBox="0 0 ' + G.W + " " + G.H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(g.label || "Koordinatensystem") + '">';
  s += '<defs><clipPath id="' + G.id + '"><rect x="' + G.l + '" y="' + G.t + '" width="' + (G.W - G.l - G.r) + '" height="' + (G.H - G.t - G.b) + '"/></clipPath></defs>';
  const nx = Math.round((G.x1 - G.x0) / sx), ny = Math.round((G.y1 - G.y0) / sy);
  for (let i = 0; i <= nx; i++) { const x = G.X(G.x0 + i * sx); s += '<line class="g-grid" x1="' + x + '" y1="' + G.t + '" x2="' + x + '" y2="' + (G.H - G.b) + '"/>'; }
  for (let i = 0; i <= ny; i++) { const y = G.Y(G.y0 + i * sy); s += '<line class="g-grid" x1="' + G.l + '" y1="' + y + '" x2="' + (G.W - G.r) + '" y2="' + y + '"/>'; }
  const ax = G.y0 <= 0 && G.y1 >= 0 ? G.Y(0) : G.Y(G.y0), ay = G.x0 <= 0 && G.x1 >= 0 ? G.X(0) : G.X(G.x0);
  s += '<line class="g-axis" x1="' + G.l + '" y1="' + ax + '" x2="' + (G.W - G.r + 6) + '" y2="' + ax + '"/>';
  s += '<line class="g-axis" x1="' + ay + '" y1="' + (G.t - 6) + '" x2="' + ay + '" y2="' + (G.H - G.b) + '"/>';
  if (!g.nolabels) {
    const kx = g.lx || Math.max(1, Math.ceil(nx / (g.small ? 4 : 10))), ky = g.ly || Math.max(1, Math.ceil(ny / (g.small ? 4 : 8)));
    for (let i = 0; i <= nx; i += kx) { const v = G.x0 + i * sx; s += '<text class="g-txt" text-anchor="middle" x="' + G.X(v) + '" y="' + (ax + 15) + '">' + fmt(v) + "</text>"; }
    for (let i = ky; i <= ny; i += ky) { const v = G.y0 + i * sy; if (Math.abs(v) < eps) continue; s += '<text class="g-txt" text-anchor="end" x="' + (ay - 5) + '" y="' + (G.Y(v) + 4) + '">' + fmt(v) + "</text>"; }
  }
  if (g.xl && !g.small) s += '<text class="g-lab" text-anchor="end" x="' + (G.W - G.r) + '" y="' + (G.H - 6) + '">' + esc(g.xl) + "</text>";
  if (g.yl && !g.small) s += '<text class="g-lab" text-anchor="start" x="' + 4 + '" y="' + 14 + '">' + esc(g.yl) + "</text>";
  s += '<g clip-path="url(#' + G.id + ')">';
  // land: true draws the continents behind the grid (x = longitude, y = latitude), for marking places and lines on a world map
  if (g.land && window.LAND) {
    let d = "";
    window.LAND.forEach(ring => { for (let i = 0; i < ring.length; i += 2) d += (i ? "L" : "M") + G.X(ring[i]).toFixed(1) + " " + G.Y(ring[i + 1]).toFixed(1); d += "Z"; });
    s += '<path class="g-land" d="' + d + '"/>';
  }
  (g.help || []).forEach(([x, y]) => { s += '<path class="g-help" d="M' + G.X(x) + " " + ax + "V" + G.Y(y) + "H" + ay + '"/>'; });
  (g.fns || []).forEach(fn => { s += '<path class="g-fn ' + (fn.cls || "") + '" d="' + fnPath(G, fn.f, fn.from, fn.to) + '"/>'; });
  s += "</g>";
  (g.pts || []).forEach(p => {
    s += '<circle class="g-pt" cx="' + G.X(p[0]) + '" cy="' + G.Y(p[1]) + '" r="' + (g.small ? 3.5 : 4.5) + '"/>';
    if (p[2]) s += '<text class="g-lab" x="' + (G.X(p[0]) + 7) + '" y="' + (G.Y(p[1]) - 7) + '">' + esc(p[2]) + "</text>";
  });
  (g.labels || []).forEach(([x, y, t]) => { s += '<text class="g-lab" x="' + G.X(x) + '" y="' + G.Y(y) + '">' + esc(t) + "</text>"; });
  return s + (extra || "") + "</svg>";
}
// A figure is a graph, an animated scene ({scene: "globe", …}, see scenes.js) or a picture ({img, alt, caption}).
function graph(g) {
  if (g.scene) return window.Scenes ? Scenes.html(g, T.ui === "en" ? "en" : (T.sceneLang || "de")) : "";
  if (g.img) return '<figure class="scene-box"><img class="fig-img" src="' + esc(g.img) + '" alt="' + esc(g.alt || "") + '">' + (g.caption ? "<figcaption>" + g.caption + "</figcaption>" : "") + "</figure>";
  return graphSVG(geom(g));
}
const mount = () => { if (window.Scenes) Scenes.mount(app); };

// ---------- tables ----------
function tableHTML(tb, live) {
  let h = '<div class="tblwrap"><table class="qtable">';
  if (tb.head) h += "<tr>" + tb.head.map((c, i) => "<th" + (i ? ' style="text-align:center"' : "") + ">" + c + "</th>").join("") + "</tr>";
  tb.rows.forEach((row, r) => {
    h += "<tr>" + row.map((c, i) => {
      const tag = i === 0 && !tb.plain ? "th" : "td";
      if (c && typeof c === "object") return "<" + tag + ">" + (live ? '<input ' + (c.t ? 'class="word" autocapitalize="off" spellcheck="false"' : 'inputmode="decimal"') +
        ' autocomplete="off" autocorrect="off" data-r="' + r + '" data-c="' + i + '" aria-label="Feld">' : "") + "</" + tag + ">";
      return "<" + tag + ">" + c + "</" + tag + ">";
    }).join("") + "</tr>";
  });
  return h + "</table></div>";
}
function tableCells(q) {
  const out = [];
  q.table.rows.forEach((row, r) => row.forEach((c, i) => { if (c && typeof c === "object") out.push({ r, i, c, el: document.querySelector('#area input[data-r="' + r + '"][data-c="' + i + '"]') }); }));
  return out;
}
// A cell is {a: number} or {t: ["word", "variant"]}.
const cellOk = (x) => x.c.t ? !!textJudge(x.el.value, { accept: x.c.t, strict: cur().strict }) : numOk(x.el.value, x.c.a, x.c.tol);
const cellShow = (c) => c.show || (c.t ? c.t[0] : fmt(c.a));

// ---------- page ----------
const app = document.querySelector(".wrap") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "wrap" }));
app.innerHTML =
  '<header><span class="eyebrow">' + esc(T.eyebrow || "") + "</span><h1>" + esc(T.title) + "</h1>" + (T.intro ? '<p class="small" style="margin:4px 0 0">' + T.intro + "</p>" : "") + "</header>" +
  '<p class="small" id="resumed" hidden style="margin:0">' + esc(L.resumed) + "</p>" +
  '<div class="dir-bar" id="dirBar" hidden><button class="btn ghost" id="dirBtn" aria-label="Abfragerichtung tauschen"></button></div>' +
  '<div class="progress"><span id="pos"></span><div class="bar"><span id="barfill"></span></div><span id="pts"></span></div>' +
  '<article class="card" id="qcard"><div class="sign"><div class="meta"><span class="chip" id="c-part"></span></div><div class="prompt" id="prompt"></div></div>' +
  '<div class="edge" aria-hidden="true"></div><div class="body">' +
  '<div class="figure" id="fig" hidden></div><div id="info" hidden></div><div id="area"></div>' +
  '<section class="pad" id="pad" aria-label="' + esc(L.pad) + '"><div class="pad-head"><span>✎ ' + esc(L.pad) + '</span><div><button class="btn ghost" type="button" id="padUndo">' + esc(L.undo) + '</button><button class="btn ghost" type="button" id="padClear">' + esc(L.clear) + '</button></div></div><canvas aria-label="' + esc(L.pad) + '"></canvas></section>' +
  '<section class="notes" id="notesBox" hidden><label for="notes">✎ ' + esc(L.notes) + '</label><textarea id="notes" class="open-answer" placeholder="' + esc(L.notesPh) + '"></textarea></section>' +
  '<div class="hintbox" id="hintbox" hidden></div><div class="fb" id="fb" hidden></div>' +
  '<div class="actions"><button class="btn" id="hintBtn">' + esc(L.hint) + '</button><button class="btn ghost" id="jumpBtn">' + esc(L.jump) + ' ▶</button><button class="btn" id="skipBtn">' + esc(L.skip) + "</button>" +
  '<button class="btn primary" id="checkBtn">' + esc(L.check) + '</button><button class="btn primary" id="nextBtn" hidden>' + esc(L.next) + "</button></div>" +
  "</div></article>" +
  '<article class="card" id="endcard" hidden><div class="body end" id="endbody"></div></article>' +
  '<div class="print-tools"><span>' + (T.ui === "en" ? "Print or save as PDF" : "Drucken oder als PDF sichern") + '</span><label class="print-select">' + (T.ui === "en" ? "Section" : "Bereich") + ': <select id="printPart"></select></label><div><button class="btn" id="printBlank">' + esc(L.printBlank) + '</button><button class="btn" id="printKey">' + esc(L.printKey) + '</button><button class="btn" id="printWork">' + esc(L.printWork) + '</button></div><p id="printNote" role="status" hidden></p></div>' +
  '<div><button class="btn ghost" id="restart">' + esc(L.restart) + "</button></div>";
const printSheet = document.createElement("section"); printSheet.id = "printSheet"; document.body.appendChild(printSheet);

// ---------- Rechenweg: worked solutions on squared paper ----------
// T.muster = { key: { name, see, how } }  (pattern cards: how to recognise a task type and how to solve it)
// q.solve  = { m: key, steps: [...], trick: "…", probe: "…" }
// a step: "text" | ["text", "calculation"] | { t, c, d: {head, rows, ops}, bar, cells, wheel }
const rwEsc = s => esc(String(s));
// Rule-of-three table like in the exercise book: two columns, curved arrows on both sides.
function rwDreisatz(d) {
  const W = 360, top = 44, gap = 66, H = top + gap * (d.rows.length - 1) + 30;
  let s = '<svg class="rw-ds" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Dreisatz: ' + rwEsc(d.rows.map(r => r.join(" entspricht ")).join(", dann ")) + '">';
  s += '<text class="rw-h" x="128" y="18">' + rwEsc(d.head[0]) + '</text><text class="rw-h" x="232" y="18">' + rwEsc(d.head[1]) + '</text>';
  s += '<path class="rw-line" d="M64 27H296M180 6V' + (H - 8) + '"/>';
  d.rows.forEach((r, i) => { const y = top + i * gap + 8, last = i === d.rows.length - 1;
    s += '<text class="rw-v' + (last ? " rw-res" : "") + '" x="128" y="' + y + '">' + rwEsc(r[0]) + '</text><text class="rw-v' + (last ? " rw-res" : "") + '" x="232" y="' + y + '">' + rwEsc(r[1]) + "</text>"; });
  (d.ops || []).forEach((op, i) => {
    const y1 = top + i * gap + 6, y2 = y1 + gap - 6, l = Array.isArray(op) ? op[0] : op, r = Array.isArray(op) ? op[1] : op;
    [[76, 46, l, 26], [284, 314, r, 334]].forEach(([x, cx, label, tx]) => {
      s += '<path class="rw-arrow" d="M' + x + " " + y1 + "C" + cx + " " + (y1 + 8) + " " + cx + " " + (y2 - 8) + " " + x + " " + y2 + '"/>';
      const dir = x < 180 ? 1 : -1;
      s += '<path class="rw-tip" d="M' + x + " " + y2 + "l" + (-12 * dir) + " -2l5 -9z" + '"/><text class="rw-op" x="' + tx + '" y="' + ((y1 + y2) / 2 + 6) + '">' + rwEsc(label) + "</text>"; });
  });
  return s + "</svg>";
}
// Percent strip: whole = 100 %, the coloured part = p %.
function rwBar([pct, whole, part]) {
  const max = Math.max(100, pct), w = 320 * 100 / max, pw = 320 * pct / max;
  let s = '<svg class="rw-pic" viewBox="0 0 360 112" role="img" aria-label="' + rwEsc(whole + ", " + part) + '">';
  s += '<text class="rw-v" x="' + (20 + w / 2) + '" y="18">' + rwEsc(whole) + "</text>";
  s += '<rect class="rw-whole" x="20" y="30" width="' + w + '" height="36"/><rect class="rw-part" x="20" y="30" width="' + pw + '" height="36"/><rect class="rw-frame" fill="none" x="20" y="30" width="' + w + '" height="36"/>';
  if (pct > 100) s += '<path class="rw-cut" d="M' + (20 + w) + ' 24V72"/>';
  s += '<path class="rw-frame" fill="none" d="M20 72v8h' + pw + 'v-8"/><text class="rw-v" x="' + Math.min(250, Math.max(110, 20 + pw / 2)) + '" y="102">' + rwEsc(part) + "</text>";
  return s + "</svg>";
}
// Little boxes: all possible results, the favourable ones coloured.
function rwCells([total, good, caption]) {
  const cols = total <= 12 ? total : total <= 20 ? 10 : total === 32 ? 8 : total === 36 ? 6 : total === 37 ? 10 : total === 15 ? 5 : total === 30 ? 10 : 10;
  const size = Math.min(30, Math.floor(320 / cols) - 4), rows = Math.ceil(total / cols), H = rows * (size + 4) + 36, x0 = (360 - cols * (size + 4)) / 2;
  let s = '<svg class="rw-pic" viewBox="0 0 360 ' + H + '" role="img" aria-label="' + rwEsc(good + " von " + total + " Kästchen sind günstig") + '">';
  for (let i = 0; i < total; i++) s += '<rect class="' + (i < good ? "rw-part" : "rw-whole") + ' rw-frame" x="' + (x0 + (i % cols) * (size + 4)) + '" y="' + (4 + Math.floor(i / cols) * (size + 4)) + '" width="' + size + '" height="' + size + '" rx="4"/>';
  return s + '<text class="rw-v" x="180" y="' + (H - 8) + '">' + rwEsc(caption || good + " von " + total + " sind günstig") + "</text></svg>";
}
// Wheel: one sector of the full circle (360°).
function rwWheel([deg, caption]) {
  const a = (deg - 90) * Math.PI / 180, x = 180 + 62 * Math.cos(a), y = 74 + 62 * Math.sin(a);
  return '<svg class="rw-pic" viewBox="0 0 360 170" role="img" aria-label="' + rwEsc(caption) + '"><circle class="rw-whole rw-frame" cx="180" cy="74" r="62"/><path class="rw-part rw-frame" d="M180 74V12A62 62 0 ' + (deg > 180 ? 1 : 0) + " 1 " + x.toFixed(1) + " " + y.toFixed(1) + 'Z"/><text class="rw-v" x="180" y="162">' + rwEsc(caption) + "</text></svg>";
}
function rwStep(step, n) {
  const s = typeof step === "string" ? { t: step } : Array.isArray(step) ? { t: step[0], c: step[1] } : step;
  return '<li class="rw-step"><span class="rw-n">' + n + '</span><div class="rw-body">' + (s.t ? "<p>" + s.t + "</p>" : "") + (s.c ? '<div class="rw-calc">' + [].concat(s.c).join("<br>") + "</div>" : "") +
    (s.d ? rwDreisatz(s.d) : "") + (s.bar ? rwBar(s.bar) : "") + (s.cells ? rwCells(s.cells) : "") + (s.wheel ? rwWheel(s.wheel) : "") + "</div></li>";
}
function rwCard(m) {
  return '<div class="rw-card"><div><b>🔎 Daran erkennst du es</b><span>' + m.see + "</span></div><div><b>🧮 So rechnest du immer</b><span>" + m.how + "</span></div></div>";
}
function solveHTML(q, all, seen) {
  const so = q.solve; if (!so) return "";
  const m = (T.muster || {})[so.m];
  let h = '<section class="rw' + (all || so.steps.length < 2 ? " rw-all" : "") + '" aria-label="Rechenweg">';
  const again = seen && seen.has(so.m); if (seen) seen.add(so.m);   // print: the pattern card only the first time
  if (m) h += '<h3>Aufgabentyp: ' + m.name + "</h3>" + (again ? "" : rwCard(m));
  h += '<h3>📝 Rechenweg Schritt für Schritt</h3><ol class="rw-paper">' + so.steps.map((x, i) => rwStep(x, i + 1)).join("") + "</ol>";
  if (!all && so.steps.length > 1) h += '<div class="rw-actions"><button type="button" class="btn primary" data-rw="next">Nächster Schritt ▶</button><button type="button" class="btn ghost" data-rw="all">Alle Schritte zeigen</button></div>';
  h += '<div class="rw-end">' + (so.trick ? '<p class="rw-trick"><b>⚡ Schnell-Trick:</b> ' + so.trick + "</p>" : "") + (so.probe ? '<p class="rw-probe"><b>✅ Probe:</b> ' + so.probe + "</p>" : "") + "</div>";
  return h + "</section>";
}
// reveal one step after the other
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rw]"); if (!b) return;
  const box = b.closest(".rw"), steps = [...box.querySelectorAll(".rw-step")];
  const hidden = steps.filter((s, i) => i > 0 && !s.classList.contains("on"));
  (b.dataset.rw === "all" ? hidden : hidden.slice(0, 1)).forEach(s => s.classList.add("on"));
  if (steps.filter((s, i) => i > 0 && !s.classList.contains("on")).length === 0) box.classList.add("rw-all");
});
// the cheat sheet for the learning part: every pattern of this test
function musterHTML() {
  return Object.values(T.muster || {}).map(m => '<div class="rw-sheet"><h4>' + m.name + "</h4>" + rwCard(m) + (m.ex ? '<div class="rw"><ol class="rw-paper rw-mini">' + rwStep(m.ex, "Bsp") + "</ol></div>" : "") + "</div>").join("");
}

// ---------- learning part (optional): window.TEST.learn = [{title, intro, words, phrases, dialog, tip}] ----------
// words / phrases: [[foreign, German, note?]]; dialog: [[who, foreign, German]]. Shown before the test; the test has a button back to it.
const TEST_PARTS = ["#pos", "#qcard", "#endcard", "#restart", "#printBlank"].map(s => $(s)).map(el => el.closest(".progress") || (el.id === "restart" ? el.parentElement : el.id === "printBlank" ? el.closest(".print-tools") : el));
const learnBox = document.createElement("div"); learnBox.id = "learn"; learnBox.className = "learn"; learnBox.hidden = true;
app.querySelector("header").after(learnBox);
// Tests with window.SOUNDS (school): speaker buttons only for words with a recording. Others use the device voice.
const canSay = t => !window.SOUNDS || !!window.SOUNDS[t];
const sayBtn = t => T.speech && canSay(strip(t)) ? '<button class="say" data-say="' + esc(strip(t)) + '" aria-label="' + esc(L.listen) + '">🔊</button>' : "";
const lrows = list => '<table class="learn-t"><tbody>' + list.map(r => '<tr><td class="fx">' + r[0] + sayBtn(r[0]) + (r[2] ? "<small>" + r[2] + "</small>" : "") + '</td><td class="tr">' + r[1] + "</td></tr>").join("") + "</tbody></table>";
function learnHTML() {
  const top = '<div class="learn-bar"><button class="btn primary" data-go="test">' + esc(L.learnGo) + ' →</button><button class="btn ghost" id="hideTr" aria-pressed="false">' + esc(L.hideTr) + "</button></div>";
  let h = '<span class="eyebrow">' + esc(L.learnEyebrow) + "</span>" + top;
  // optional T.versions = [{id, label, sub}]: switch between variants; a section with `ver` shows only in that one
  const ver = T.versions && (T.versions.some(v => v.id === store.get(KEY + ":ver", "")) ? store.get(KEY + ":ver", "") : T.versions[0].id);
  if (ver) h += '<div class="ver-switch" role="group" aria-label="Version">' + T.versions.map(v => '<button type="button" data-ver="' + esc(v.id) + '" aria-pressed="' + (v.id === ver) + '"><b>' + esc(v.label) + "</b><span>" + esc(v.sub || "") + "</span></button>").join("") + "</div>";
  const list = T.learn.filter(s => !s.ver || s.ver === ver);
  list.forEach((s, i) => {
    if (s.group && s.group !== (list[i - 1] || {}).group) h += '<h2 class="learn-group">' + esc(s.group) + "</h2>";
    h += '<details class="card learn-sec"' + (i === 0 ? " open" : "") + '><summary><span class="ln">' + (i + 1) + "</span>" + esc(s.title) + '</summary><div class="body">';
    if (s.audio) h += '<div class="learn-audio"><span>🎧 ' + (T.ui === "en" ? "Listen to this part" : "Diesen Teil anhören") + '</span><audio controls preload="none" src="' + esc(s.audio) + '"></audio></div>';
    if (s.intro) h += "<p>" + s.intro + "</p>";
    if (s.checklist && T.checklist) h += checklistHTML(false);
    if (s.muster && T.muster) h += musterHTML();
    if (s.words && s.words.length) h += "<h3>" + esc(L.words) + "</h3>" + lrows(s.words);
    if (s.phrases && s.phrases.length) h += "<h3>" + esc(L.phrases) + "</h3>" + lrows(s.phrases);
    if (s.dialog && s.dialog.length) h += "<h3>" + esc(L.dialog) + '</h3><div class="dialog">' + s.dialog.map(d => '<div class="dl"><b>' + esc(d[0]) + '</b><div><div class="fx">' + d[1] + sayBtn(d[1]) + '</div><div class="tr">' + d[2] + "</div></div></div>").join("") + "</div>";
    if (s.tip) h += '<p class="learn-tip">' + s.tip + "</p>";
    h += "</div></details>";
  });
  return h + '<div class="learn-bar"><button class="btn primary" data-go="test">' + esc(L.learnGo) + " →</button></div>";
}
function cleanLearn() {
  if (!learnBox.querySelector(".tr")) { const hb0 = learnBox.querySelector("#hideTr"); if (hb0) hb0.remove(); }   // nothing to cover
  if (!(T.questions || []).length) { learnBox.querySelectorAll("[data-go]").forEach(b => b.remove()); learnBox.querySelectorAll(".learn-bar").forEach(b => { if (!b.children.length) b.remove(); }); }   // guide only
}
function showLearn(on) {
  learnBox.hidden = !on; TEST_PARTS.forEach(el => { if (el) el.hidden = on; });
  $("#resumed").hidden = true;
  if (!on) { if (S) render(); else newRun(); }
  window.scrollTo({ top: 0 });
}
if (T.learn && T.learn.length) {
  learnBox.innerHTML = learnHTML();
  learnBox.addEventListener("play", e => learnBox.querySelectorAll("audio").forEach(a => { if (a !== e.target) a.pause(); }), true);   // one recording at a time
  cleanLearn();
  const back = document.createElement("button"); back.className = "btn ghost"; back.textContent = "← " + L.learnBack;
  back.addEventListener("click", () => showLearn(true)); $("#restart").before(back); $("#restart").parentElement.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
  learnBox.addEventListener("click", e => {
    if (e.target.closest("[data-go]")) return showLearn(false);
    const vb = e.target.closest("[data-ver]");
    if (vb) {
      store.set(KEY + ":ver", vb.dataset.ver);
      learnBox.querySelectorAll("audio").forEach(a => a.pause());
      learnBox.innerHTML = learnHTML(); cleanLearn();
      return;
    }
    const hb = e.target.closest("#hideTr");
    if (hb) { const on = !learnBox.classList.contains("hide-tr"); learnBox.classList.toggle("hide-tr", on); hb.setAttribute("aria-pressed", on); hb.textContent = on ? L.showTr : L.hideTr; learnBox.querySelectorAll(".tr.shown").forEach(x => x.classList.remove("shown")); return; }
    const tr = e.target.closest(".tr"); if (tr && learnBox.classList.contains("hide-tr")) tr.classList.toggle("shown");
  });
}

const QS = T.questions;
// ---------- direction (Jan, 04.12.2026): language tests can be asked foreign → German ----------
// Built from the vocab prompts "Wie heißt „…“ auf …?" and "Übersetze wie im Lernteil: „…“" (or q.rev = {prompt, accept, …}).
// Speech stays on the foreign text only, never German.
const LANGS = { pt: "Portugiesisch", en: "Englisch", fr: "Französisch", es: "Spanisch", it: "Italienisch" };
const FOREIGN = T.langName || (T.speech && LANGS[T.speech.slice(0, 2)]) || "";
function deForms(de) {   // "die Niere" → die Niere, Niere; alternatives split at , ; and " / "
  const out = new Set();
  String(de).split(/[,;]| \/ /).forEach(p => [p.replace(/\(([^)]*)-\)/g, "$1").replace(/\(([^)]*)\)/g, "$1"), p.replace(/\([^)]*\)/g, " ")].forEach(x => {
    x = x.replace(/\s+/g, " ").trim(); if (!x) return;
    out.add(x); out.add(x.replace(/^(der|die|das|den|dem|ein|eine|einen)\s+/i, ""));
  }));
  return [...out];
}
function revOf(q) {
  if (q.rev) return Object.assign({}, q, q.rev);
  if (!FOREIGN || q.type !== "text") return null;
  const fx = q.say || q.accept[0], ph = "Deutsch eingeben …";
  let m = q.prompt.match(/^Wie heißt „(.+)“ auf [^?]+\?$/);
  if (m) return Object.assign({}, q, { prompt: "Was heißt „" + esc(q.accept[0]) + "“ auf Deutsch?" + sayBtn(fx), accept: deForms(m[1]), hint: "", say: fx, placeholder: ph });
  m = q.prompt.match(/^Übersetze wie im Lernteil: „(.+)“$/);
  if (m) return Object.assign({}, q, { type: "open", prompt: "Übersetze ins Deutsche: „" + esc(q.accept[0]) + "“" + sayBtn(fx), sample: "<b>" + m[1] + "</b>", hint: "", say: fx, placeholder: ph, openLabel: "Deine Übersetzung:" });
  return null;
}
const REVQ = QS.map(revOf), HAS_REV = REVQ.some(Boolean);
let DIR = store.get(KEY + ":dir", "de");
function dirLabel() { $("#dirBtn").textContent = (DIR === "rev" ? FOREIGN + " → Deutsch" : "Deutsch → " + FOREIGN) + "  ⇄"; }
if (HAS_REV) {
  $("#dirBar").hidden = false; TEST_PARTS.push($("#dirBar")); dirLabel();
  $("#dirBtn").addEventListener("click", () => {
    DIR = DIR === "rev" ? "de" : "rev"; store.set(KEY + ":dir", DIR); dirLabel();
    if (S && S.i < S.order.length && Q && !Q.answered) render();
  });
}
$("#printPart").innerHTML = '<option value="">' + (T.ui === "en" ? "Whole test" : "Gesamter Test") + '</option>' + [...new Set(QS.map(q => q.part).filter(Boolean))].map(part => '<option value="' + esc(part) + '">' + esc(part) + '</option>').join("");
let S, Q;
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newRun(order) {
  S = { n: QS.length, order: order || (T.shuffle ? shuffle(QS.map((_, i) => i)) : QS.map((_, i) => i)), i: 0, pts: 0, max: 0, first: {}, rep: {} };
  save(); $("#resumed").hidden = true; render();
}
const save = () => store.set(KEY + ":state", S);
const ptsText = n => fmt(n) + " " + L.points;
const cur = () => (DIR === "rev" && REVQ[S.order[S.i]]) || QS[S.order[S.i]];

function render() {
  if (S.i >= S.order.length) return renderEnd();
  $("#endcard").hidden = true; $("#qcard").hidden = false;
  const q = cur();
  Q = { tries: 0, hint: false, answered: false, user: new Map() };
  $("#prompt").innerHTML = q.prompt + (q.sub ? "<small>" + q.sub + "</small>" : "");
  $("#c-part").textContent = q.part || T.subject || ""; $("#c-part").hidden = !(q.part || T.subject);
  $("#pos").textContent = (S.i + 1) + " / " + S.order.length;
  $("#barfill").style.width = (100 * S.i / S.order.length) + "%";
  $("#pts").textContent = ptsText(S.pts);
  $("#fig").hidden = !q.fig; $("#fig").innerHTML = q.fig ? graph(q.fig) : "";
  const info = q.type !== "table" && q.table;
  $("#info").hidden = !info; $("#info").innerHTML = info ? tableHTML(q.table, false) : "";
  $("#hintbox").hidden = true; $("#hintbox").innerHTML = "";
  $("#fb").hidden = true; $("#fb").className = "fb";
  $("#hintBtn").hidden = !q.hint; $("#hintBtn").disabled = false;
  $("#skipBtn").hidden = false; $("#jumpBtn").hidden = false; $("#nextBtn").hidden = true;
  $("#checkBtn").hidden = q.type === "mc";
  const A = $("#area"); A.innerHTML = "";
  if (q.type === "mc") renderMC(q, A);
  else if (q.type === "num" || q.type === "text") {
    A.innerHTML = '<div class="answer-row"><input id="answer" ' + (q.type === "num" ? 'inputmode="decimal"' : 'autocapitalize="off" spellcheck="false"') +
      ' autocomplete="off" autocorrect="off" placeholder="' + esc(q.placeholder || L.placeholder) + '" aria-label="Antwort">' + (q.unit ? '<span class="unit">' + esc(q.unit) + "</span>" : "") + "</div>";
    if (!TOUCH) try { $("#answer").focus({ preventScroll: true }); } catch (e) {}
  } else if (q.type === "table") A.innerHTML = tableHTML(q.table, true);
  else if (q.type === "open") A.innerHTML = '<label class="small" for="answer">' + (q.openLabel ? esc(q.openLabel) : T.ui === "en" ? "Optional: type your answer for readability" : "Optional: Antwort für bessere Lesbarkeit eintippen") + '</label><textarea id="answer" class="open-answer" placeholder="' + esc(q.placeholder || L.placeholder) + '"></textarea>';
  else if (q.type === "plot") renderPlot(q, A);
  restoreDraft(); prepareInk();
  mount();
}

function renderMC(q, A) {
  const box = document.createElement("div"); box.className = "mc";
  let opts = q.options.map((o, k) => ({ o, k }));
  if (q.shuffle) shuffle(opts);
  opts.forEach(({ o, k }) => {
    const b = document.createElement("button");
    b.dataset.k = k;
    b.innerHTML = typeof o === "string" ? o : (o.fig ? graph(Object.assign({ small: true, w: 220, h: 170 }, o.fig)) : "") + "<span>" + (o.label || "") + "</span>";
    b.addEventListener("click", () => {
      if (Q.answered) return;
      if (k === q.answer) { b.classList.add("right"); return finish(true); }
      b.classList.add("wrong"); b.disabled = true;
      if (Q.tries === 0 && q.options.length > 2) { Q.tries = 1; near(q.hint ? L.againHint : L.again); return; }
      finish(false);
    });
    box.appendChild(b);
  });
  A.appendChild(box);
}

function renderPlot(q, A) {
  const G = geom(q.grid), sn = q.snap || [q.grid.sx || 1, q.grid.sy || 1];
  A.innerHTML = '<p class="small" style="margin:0 0 6px">' + esc(L.plotHelp) + '</p><div class="figure">' +
    graphSVG(G, '<g id="ug"></g><rect class="g-tap" x="' + (G.l - 10) + '" y="' + (G.t - 10) + '" width="' + (G.W - G.l - G.r + 20) + '" height="' + (G.H - G.t - G.b + 20) + '"/>') +
    '</div><div class="actions" style="justify-content:flex-start"><button class="btn ghost" id="plotClear">' + esc(L.plotClear) + "</button></div>";
  const svg = A.querySelector("svg");
  Q.G = G;
  svg.addEventListener("click", e => {
    if (Q.answered) return;
    const m = svg.getScreenCTM(); if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let [x, y] = G.inv(p.x, p.y);
    x = Math.round((x - G.x0) / sn[0]) * sn[0] + G.x0; y = Math.round((y - G.y0) / sn[1]) * sn[1] + G.y0;
    if (x < G.x0 || x > G.x1 || y < G.y0 || y > G.y1) return;
    const key = pkey(x, y);
    if (Q.user.has(key)) Q.user.delete(key); else Q.user.set(key, [x, y]);
    drawUser();
    $("#fb").hidden = true;
  });
  A.querySelector("#plotClear").addEventListener("click", () => { if (!Q.answered) { Q.user.clear(); drawUser(); } });
}
const pkey = (x, y) => Number(x.toFixed(6)) + "|" + Number(y.toFixed(6));
function drawUser(marks) {
  const G = Q.G, ug = document.getElementById("ug"); if (!ug) return;
  let s = "";
  if (marks && marks.after) s += '<path class="g-fn c3" clip-path="url(#' + G.id + ')" d="' + fnPath(G, marks.after.f, marks.after.from, marks.after.to) + '"/>';
  (marks && marks.miss || []).forEach(([x, y]) => { s += '<circle class="g-miss" cx="' + G.X(x) + '" cy="' + G.Y(y) + '" r="8"/>'; });
  Q.user.forEach(([x, y], k) => {
    const cls = marks && marks.ok ? (marks.ok.has(k) ? " ok" : " no") : "";
    s += '<circle class="g-user' + cls + '" cx="' + G.X(x) + '" cy="' + G.Y(y) + '" r="6.5"/>';
  });
  ug.innerHTML = s;
}

function near(msg) { const fb = $("#fb"); fb.hidden = false; fb.className = "fb near"; fb.innerHTML = '<span class="verdict">' + esc(msg) + "</span>"; if (Cur().hint) showHint(); }
const Cur = cur;
function shake(el) { if (!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }

function check() {
  if (Q.answered) return next();
  const q = cur();
  if (q.type === "open") {
    const typed = $("#answer").value.trim(), ink = inkData()[S.order[S.i]] || [];
    if (!typed && !ink.length) return shake($("#pad"));
    $("#answer").disabled = true;
    $("#fb").hidden = false; $("#fb").className = "fb near";
    $("#fb").innerHTML = '<b>' + esc(L.solution) + ':</b><div>' + (q.sample || q.explain || '') + '</div>' + solveHTML(q) + '<div class="actions"><button class="btn primary" id="selfYes">' + esc(L.selfYes) + '</button><button class="btn" id="selfNo">' + esc(L.selfNo) + '</button></div>';
    $("#selfYes").onclick = () => finish(true); $("#selfNo").onclick = () => finish(false);
    $("#checkBtn").hidden = true; $("#hintBtn").hidden = true; $("#skipBtn").hidden = true; $("#jumpBtn").hidden = true;
    return;
  }
  if (q.type === "num" || q.type === "text") {
    const v = $("#answer").value;
    if (!v.trim()) return shake($("#answer"));
    let ok, how = "";
    if (q.type === "num") ok = numOk(v, q.answer, q.tol);
    else { how = textJudge(v, q); ok = !!how; }
    if (ok) return finish(true, v, how);
    if (Q.tries === 0) { Q.tries = 1; near(q.hint ? L.againHint : L.again); try { $("#answer").select(); } catch (e) {} return; }
    return finish(false, v);
  }
  if (q.type === "table") {
    const cells = tableCells(q);
    if (cells.every(x => !x.el.value.trim())) return shake($("#area .qtable"));
    let all = true;
    cells.forEach(x => { const ok = cellOk(x); x.el.classList.toggle("ok", ok); x.el.classList.toggle("no", !ok); if (!ok) all = false; });
    if (all) return finish(true);
    if (Q.tries === 0) { Q.tries = 1; near(L.tableAgain); return; }
    return finish(false);
  }
  if (q.type === "plot") {
    if (!Q.user.size) return shake($("#area svg"));
    const want = new Set(q.points.map(([x, y]) => pkey(x, y)));
    const okSet = new Set([...Q.user.keys()].filter(k => want.has(k)));
    const all = okSet.size === want.size && Q.user.size === want.size;
    if (all) { drawUser({ ok: okSet, after: q.after }); return finish(true); }
    drawUser({ ok: okSet });
    if (Q.tries === 0) { Q.tries = 1; near(L.plotAgain); return; }
    const miss = q.points.filter(([x, y]) => !Q.user.has(pkey(x, y)));
    drawUser({ ok: okSet, miss, after: q.after });
    return finish(false);
  }
}

function finish(ok, given, how) {
  const q = cur(), qi = S.order[S.i]; Q.answered = true;
  const soft = how === "accent" || how === "typo";
  const pts = ok ? (Q.tries === 0 && !Q.hint && !soft ? 1 : 0.5) : 0;
  if (!(qi in S.first)) { S.first[qi] = ok; S.max += 1; S.pts += pts; }
  if (!ok && (S.rep[qi] || 0) < 1) { S.rep[qi] = 1; S.order.splice(Math.min(S.order.length, S.i + 3), 0, qi); }
  save();
  if (S.skip) delete S.skip[qi];
  let head = ok ? L.right + " +" + fmt(pts) : how === "reveal" ? L.solution : L.wrong;
  let body = "";
  const solLbl = how === "reveal" ? "" : "<b>" + esc(L.solution) + ":</b> ";   // after the Lösung button the heading already says it
  if (q.type === "num") body += "<p>" + solLbl + "<b>" + esc(q.show || fmt(q.answer) + (q.unit ? " " + q.unit : "")) + "</b></p>";
  if (q.type === "text") {
    if (soft) head += ' <span class="small">' + esc(how === "accent" ? L.accent : L.typo) + " <b>" + esc(q.accept[0]) + "</b></span>";
    if (!ok) body += "<p>" + solLbl + "<b>" + esc(q.accept[0]) + "</b></p>";
    const sayText = q.say || (T.speech ? q.accept[0] : "");
    if (sayText && canSay(sayText)) body += '<p><button class="btn" data-say="' + esc(sayText) + '">' + esc(L.listen) + "</button></p>";
  }
  if (q.type === "open" && q.sample) body += '<p>' + solLbl + q.sample + '</p>';
  if (!ok && given) body += '<p class="small">' + esc(L.yours) + ": „" + esc(given) + "“</p>";
  if (q.type === "mc") document.querySelectorAll("#area .mc button").forEach(b => { b.disabled = true; if (+b.dataset.k === q.answer) b.classList.add("right"); });
  if (q.type === "table") tableCells(q).forEach(x => {
    x.el.disabled = true;
    if (!cellOk(x)) { x.el.classList.add("no"); x.el.insertAdjacentHTML("afterend", '<span class="sol">' + esc(cellShow(x.c)) + "</span>"); }
  });
  if (q.type === "plot" && ok) drawUser({ ok: new Set(Q.user.keys()), after: q.after });
  if (q.type === "num" || q.type === "text" || q.type === "open") { $("#answer").disabled = true; }
  if (q.explain) body += '<div class="explain">' + q.explain + "</div>";
  if (q.explainFig) body += '<div class="figure">' + graph(q.explainFig) + "</div>";
  if (q.solve) body += solveHTML(q);
  const fb = $("#fb"); fb.hidden = false; fb.className = "fb " + (ok ? "good" : "bad");
  fb.innerHTML = '<span class="verdict">' + head + "</span>" + body;
  mount();
  $("#checkBtn").hidden = true; $("#hintBtn").hidden = true; $("#skipBtn").hidden = true; $("#jumpBtn").hidden = true; $("#nextBtn").hidden = false;
  $("#pts").textContent = ptsText(S.pts);
  try { $("#nextBtn").focus({ preventScroll: true }); } catch (e) {}
}
function next() { S.i++; save(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); }
// Skip: go on to the next question without answering; no points, listed at the end.
function jump() { const qi = S.order[S.i]; if (!(qi in S.first)) (S.skip ||= {})[qi] = 1; next(); }

function showHint() {
  const q = cur(); if (!q.hint || Q.answered) return;
  Q.hint = true; $("#hintbox").hidden = false; $("#hintbox").innerHTML = "<p><b>" + esc(L.hint) + ":</b> " + q.hint + "</p>"; $("#hintBtn").disabled = true;
}

// "Ich kann ..." checklist (optional T.checklist = [[part, text], ...]): rows match the school's self-assessment sheet.
// With result = true each row gets a smiley from the first-try answers of this run (80 % and more, 50 % and more, below).
function checklistHTML(result) {
  let h = '<h2>Ich kann …</h2><div class="tblwrap"><table class="qtable checklist"><tr><th>Bereich</th>' + (result ? '<th>Richtig</th><th>Stand</th>' : '<th>Fragen</th>') + "</tr>";
  T.checklist.forEach(([part, text]) => {
    const all = T.questions.map((q, i) => i).filter(i => T.questions[i].part === part);
    h += '<tr><td style="text-align:left"><b>' + esc(part) + "</b><br>" + esc(text) + "</td>";
    if (!result) h += "<td>" + all.length + "</td></tr>";
    else {
      const done = all.filter(i => i in S.first), ok = done.filter(i => S.first[i]).length, r = done.length ? ok / done.length : null;
      h += "<td>" + (done.length ? ok + " / " + done.length : "–") + '</td><td style="font-size:1.6em">' + (r === null ? "–" : r >= 0.8 ? "🙂" : r >= 0.5 ? "😐" : "🙁") + "</td></tr>";
    }
  });
  return h + "</table></div>" + (result ? '<p><small>Gewertet wird der erste Versuch. 🙂 ab 80 % richtig, 😐 ab 50 %, 🙁 darunter.</small></p>' : "");
}

function renderEnd() {
  $("#qcard").hidden = true; $("#endcard").hidden = false; $("#barfill").style.width = "100%";
  const ids = Object.keys(S.first).map(Number), right = ids.filter(i => S.first[i]).length, miss = ids.filter(i => !S.first[i]);
  const pct = S.max ? Math.round(100 * S.pts / S.max) : 0;
  const grade = L.grades[pct >= 92 ? 0 : pct >= 80 ? 1 : pct >= 65 ? 2 : pct >= 50 ? 3 : 4];
  let h = '<span class="eyebrow">' + esc(L.endEyebrow) + '</span><div class="big">' + pct + " %</div>" +
    '<p style="margin:0"><b>' + esc(T.grades ? T.grades(pct) : grade) + "</b> " + right + " " + L.of + " " + ids.length + " " + L.ofFirst + ", " + fmt(S.pts) + " " + L.of + " " + ptsText(S.max) + ".</p>";
  if (T.checklist) h += checklistHTML(true);
  if (miss.length) h += "<h2>" + esc(L.practise) + '</h2><ul class="miss">' + miss.map(i => "<li>" + esc(strip(QS[i].prompt).slice(0, 110)) + "</li>").join("") + "</ul>";
  const skipped = Object.keys(S.skip || {}).map(Number).filter(i => !(i in S.first));
  if (skipped.length) h += "<h2>" + esc(L.skipped) + " (" + skipped.length + ')</h2><ul class="miss">' + skipped.map(i => "<li>" + esc(strip(QS[i].prompt).slice(0, 110)) + "</li>").join("") + "</ul>";
  h += '<div class="actions" style="justify-content:flex-start">' + (miss.length ? '<button class="btn signal" id="redoMiss">' + esc(L.redo) + "</button>" : "") +
    (skipped.length ? '<button class="btn signal" id="doSkipped">' + esc(L.doSkipped) + "</button>" : "") +
    '<button class="btn primary" id="allAgain">' + esc(L.allAgain) + "</button></div>";
  $("#endbody").innerHTML = h;
  if (window.Hub) Hub.report(S.pts, S.max);
  if (miss.length) $("#redoMiss").addEventListener("click", () => newRun(miss));
  if (skipped.length) $("#doSkipped").addEventListener("click", () => newRun(skipped));
  $("#allAgain").addEventListener("click", () => newRun());
}

// ---------- answer space: one durable handwriting page per question ----------
const cv = $("#pad canvas");
let ctx, activeStroke = null, activePointer = null, penUsed = false;
const inkData = () => store.get(KEY + ":ink", {});
const inkId = () => S.order[S.i];
function prepareInk() {
  if (NOINK) {
    $("#pad").hidden = true; $("#notesBox").hidden = false;
    $("#notes").value = store.get(KEY + ":notes", {})[inkId()] || "";
    return;
  }
  const grid = cur().paper || (/mathe|math/i.test(T.subject || "") || ["num", "table", "plot"].includes(cur().type) ? "grid" : "lines");
  $("#pad").dataset.paper = grid;
  cv.style.height = (cur().workHeight || (grid === "grid" ? 300 : cur().type === "open" ? 260 : 190)) + "px";
  requestAnimationFrame(sizeInk);
}
function sizeInk() {
  const r = cv.getBoundingClientRect(); if (!r.width || !r.height || !S) return;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
  ctx = cv.getContext("2d"); ctx.scale(d, d);
  ctx.lineWidth = 2.3; ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#263a51";
  redrawInk();
}
function redrawInk() {
  if (!ctx || !S) return;
  const r = cv.getBoundingClientRect(), strokes = inkData()[inkId()] || [];
  ctx.clearRect(0, 0, r.width, r.height);
  for (const stroke of [...strokes, ...(activeStroke ? [activeStroke] : [])]) {
    if (!stroke.length) continue;
    ctx.beginPath(); ctx.moveTo(stroke[0][0] * r.width, stroke[0][1] * r.height);
    if (stroke.length === 1) { ctx.lineTo(stroke[0][0] * r.width + .1, stroke[0][1] * r.height + .1); }
    else for (const [x, y] of stroke.slice(1)) ctx.lineTo(x * r.width, y * r.height);
    ctx.stroke();
  }
}
function pointInk(e) {
  const r = cv.getBoundingClientRect();
  return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))].map(n => +n.toFixed(4));
}
cv.addEventListener("pointerdown", e => {
  if (e.pointerType === "pen") penUsed = true;
  if ((penUsed && e.pointerType === "touch") || activeStroke) return;
  if (!ctx) sizeInk();
  activePointer = e.pointerId; activeStroke = [pointInk(e)]; cv.setPointerCapture(e.pointerId); redrawInk();
});
cv.addEventListener("pointermove", e => {
  if (activePointer !== e.pointerId || !activeStroke) return;
  const p = pointInk(e), last = activeStroke[activeStroke.length - 1];
  if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < .001) return;
  activeStroke.push(p); redrawInk();
});
function endInk(e) {
  if (activePointer !== e.pointerId || !activeStroke) return;
  const data = inkData(), id = inkId(); (data[id] ||= []).push(activeStroke);
  store.set(KEY + ":ink", data); activeStroke = null; activePointer = null; redrawInk();
}
cv.addEventListener("pointerup", endInk); cv.addEventListener("pointercancel", endInk);
$("#padUndo").addEventListener("click", () => {
  const data = inkData(); (data[inkId()] || []).pop(); store.set(KEY + ":ink", data); redrawInk();
});
$("#padClear").addEventListener("click", e => {
  if (!e.currentTarget.dataset.armed) {
    e.currentTarget.dataset.armed = "1";
    e.currentTarget.textContent = T.ui === "en" ? "Tap again to erase" : "Zum Löschen erneut tippen";
    setTimeout(() => { delete e.currentTarget.dataset.armed; e.currentTarget.textContent = L.clear; }, 3500); return;
  }
  const data = inkData(); delete data[inkId()]; store.set(KEY + ":ink", data);
  delete e.currentTarget.dataset.armed; e.currentTarget.textContent = L.clear; redrawInk();
});
window.addEventListener("resize", () => { if (!$("#qcard").hidden && !NOINK) sizeInk(); });
$("#notes").addEventListener("input", e => { const data = store.get(KEY + ":notes", {}); data[inkId()] = e.target.value; store.set(KEY + ":notes", data); });
function restoreDraft() {
  const q = cur(), el = $("#answer"); if (!el || !["text", "num", "open"].includes(q.type)) return;
  const dk = inkId() + (DIR === "rev" && REVQ[inkId()] ? "r" : "");   // own draft per direction
  el.value = store.get(KEY + ":drafts", {})[dk] || "";
  el.addEventListener("input", () => { const data = store.get(KEY + ":drafts", {}); data[dk] = el.value; store.set(KEY + ":drafts", data); });
}

// ---------- printable exam, separate key, and handwritten work ----------
function printAnswer(q) {
  if (q.type === "mc") {
    const o = q.options[q.answer]; return typeof o === "string" ? o : (o.label || "");
  }
  if (q.type === "text") return esc((q.accept || [q.answer])[0]);
  if (q.type === "num") return esc(q.show || fmt(q.answer) + (q.unit ? " " + q.unit : ""));
  if (q.type === "open") return q.sample || q.explain || "";
  if (q.type === "plot") return esc((q.points || []).map(p => "(" + p.join(" | ") + ")").join(", "));
  if (q.type === "table") return q.table.rows.map(row => row.map(c => c && typeof c === "object" ? cellShow(c) : strip(c)).join(" | ")).join("; ");
  return "";
}
function inkSVG(strokes) {
  if (!strokes || !strokes.length) return "";
  return '<svg class="print-ink" viewBox="0 0 1000 1000" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
    strokes.map(stroke => '<path d="' + stroke.map((p, i) => (i ? "L" : "M") + Math.round(p[0] * 1000) + " " + Math.round(p[1] * 1000)).join(" ") + '" fill="none" stroke="#263a51" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>').join("") + "</svg>";
}
function printTest(mode) {
  const ink = inkData(), drafts = store.get(KEY + ":drafts", {}), notes = store.get(KEY + ":notes", {}), key = mode === "key", worked = mode === "work";
  const part = $("#printPart").value;
  const items = QS.map((q,i) => [q,i]).filter(([q]) => !part || q.part === part);
  const en = T.ui === "en";
  const title = key ? (en ? "Answer key" : "Lösungsblatt") : worked ? (en ? "My work" : "Meine Antworten") : (en ? "Blank test" : "Leerer Test");
  const seen = new Set();
  let h = '<div class="sheet-head"><span class="sheet-kicker">' + esc(T.subject || T.eyebrow || "Lerntests") + '</span><h1>' + esc(T.title) + (part ? ' · ' + esc(part) : '') + '</h1><p>' + esc(title) + ' · ' + items.length + ' ' + (T.ui === "en" ? "questions" : "Aufgaben") + '</p>' +
    (key ? "" : '<div class="sheet-name">' + (T.ui === "en" ? "Name" : "Name") + ': ___________________________ &nbsp; ' + (T.ui === "en" ? "Date" : "Datum") + ': _____________</div>') + '</div>';
  items.forEach(([q, i], number) => {
    const grid = q.paper || (/mathe|math/i.test(T.subject || "") || ["num", "table", "plot"].includes(q.type) ? "grid" : "lines");
    const fig = q.fig ? '<div class="sheet-figure">' + graph(q.fig) + '</div>' : q.type === "plot" ? '<div class="sheet-figure plot-figure">' + graph(q.grid) + '</div>' : "";
    let choices = "";
    if (!key && q.type === "mc") choices = '<div class="sheet-choices">' + q.options.map(o => '<div>◯ &nbsp;' + (typeof o === "string" ? o : (o.label || (o.fig ? graph(Object.assign({ small: true, w: 220, h: 170 }, o.fig)) : ""))) + '</div>').join("") + '</div>';
    if (!key && q.type === "table") choices = tableHTML(q.table, false);
    const writing = !key ? '<div class="sheet-space ' + grid + '" style="height:' + (q.printHeight || (grid === "grid" ? 115 : q.type === "open" ? 125 : 62)) + 'px">' + (worked ? inkSVG(ink[i]) : "") + '</div>' : "";
    const typed = (worked && drafts[i] ? '<p class="sheet-typed">' + esc(drafts[i]) + '</p>' : "") + (worked && notes[i] ? '<p class="sheet-typed">✎ ' + esc(notes[i]) + '</p>' : "");
    h += '<article class="sheet-question"><h2>' + (number + 1) + '. ' + q.prompt + '</h2>' + (q.sub ? '<p>' + q.sub + '</p>' : "") + fig + choices + typed + writing +
      (key ? '<div class="sheet-solution"><b>' + esc(L.solution) + ':</b> ' + printAnswer(q) + (q.explain && q.type !== "open" ? '<div class="sheet-explain">' + q.explain + '</div>' : "") + solveHTML(q, true, seen) + '</div>' : "") + '</article>';
  });
  printSheet.innerHTML = h;
  document.body.classList.add("printing-test");
  requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
}
window.addEventListener("afterprint", () => document.body.classList.remove("printing-test"));

// Ready-made PDFs (built by pdfs.mjs). window.print() can do nothing in a home screen app, so online the
// solution sheet and the blank test are shared (iPhone, iPad: share sheet with Print / Save to Files) or downloaded.
// The files are fetched in advance because sharing is only allowed directly after the tap.
const pdfFiles = new Map(), PDF_KIND = { key: "loesungen", blank: "test" };
const pdfURL = mode => "../../pdf/" + decodeURIComponent(location.pathname.split("/").pop()).replace(/\.html$/, "") + "-" + PDF_KIND[mode] + ($("#printPart").selectedIndex > 0 ? "-" + $("#printPart").selectedIndex : "") + ".pdf";
function loadPDFs() {
  if (!/^https?:$/.test(location.protocol) || !QS.length) return;
  Object.keys(PDF_KIND).forEach(mode => {
    const url = pdfURL(mode), part = $("#printPart").value;
    if (pdfFiles.has(url)) return;
    fetch(url).then(r => r.ok && /pdf/.test(r.headers.get("Content-Type") || "") ? r.blob() : null).then(b => {
      if (b) pdfFiles.set(url, new File([b], (T.title + (part ? " - " + part : "") + " - " + (mode === "key" ? (T.ui === "en" ? "Answer key" : "Lösungen") : (T.ui === "en" ? "Blank test" : "Test"))).replace(/[\/:*?"<>|]+/g, " ").replace(/\s+/g, " ") + ".pdf", { type: "application/pdf" }));
    }).catch(() => {});
  });
}
function savePDF(file) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function output(mode) {
  const file = PDF_KIND[mode] && pdfFiles.get(pdfURL(mode));
  const note = $("#printNote"); note.hidden = true;
  if (file) {
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] }))
      navigator.share({ files: [file] }).catch(e => { if (e.name !== "AbortError") savePDF(file); });
    else savePDF(file);
    return;
  }
  if (navigator.standalone) {   // iPhone / iPad home screen app: printing the page is not possible there
    note.textContent = T.ui === "en" ? "Printing this page does not work in the home screen app. Open the test in Safari and print there." : "Diese Seite lässt sich in der Home-Bildschirm-App nicht drucken. Öffne den Test in Safari und drucke dort.";
    note.hidden = false; return;
  }
  printTest(mode);
}
$("#printBlank").onclick = () => output("blank");
$("#printKey").onclick = () => output("key");
$("#printWork").onclick = () => output("work");
$("#printPart").addEventListener("change", loadPDFs);
loadPDFs();

// ---------- speech ----------
let clip;
function say(text) {
  if (window.SOUNDS) {   // fixed recordings only, no device voice
    const rec = window.SOUNDS[text];
    if (!rec) return;
    learnBox.querySelectorAll("audio").forEach(a => a.pause());
    if (!clip) clip = new Audio();
    clip.src = rec.audio; clip.play().catch(() => {});
    return;
  }
  speak(text);
}
function speak(text) {
  try {
    if (!("speechSynthesis" in window)) return;
    const lang = T.speech || "en-GB", u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = .9;
    const v = speechSynthesis.getVoices().find(v => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase()); if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) {}
}

// ---------- wiring ----------
$("#checkBtn").addEventListener("click", check);
$("#nextBtn").addEventListener("click", next);
$("#skipBtn").addEventListener("click", () => {
  const q = cur();
  if (q.type === "plot") drawUser({ ok: new Set([...Q.user.keys()].filter(k => q.points.some(([x, y]) => pkey(x, y) === k))), miss: q.points.filter(([x, y]) => !Q.user.has(pkey(x, y))), after: q.after });
  finish(false, undefined, "reveal");
});
$("#jumpBtn").addEventListener("click", jump);
$("#hintBtn").addEventListener("click", showHint);
$("#restart").addEventListener("click", e => {
  const b = e.currentTarget;
  if (b.dataset.armed) { delete b.dataset.armed; b.textContent = L.restart; newRun(); }
  else { b.dataset.armed = "1"; b.textContent = L.sure; setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = L.restart; } }, 4000); }
});
document.addEventListener("click", e => { const b = e.target.closest("[data-say]"); if (b) say(b.dataset.say); });
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || !Q || $("#qcard").hidden) return;
  if (e.target.closest && e.target.closest(".pad, .notes")) return;
  if (Q.answered) { if (document.activeElement !== $("#nextBtn")) { e.preventDefault(); next(); } return; }
  if (e.target.tagName === "INPUT") { e.preventDefault(); check(); }
});

const saved = store.get(KEY + ":state", null);
if (!QS.length && T.learn && T.learn.length) {   // guide only: no questions, so no test buttons
  learnBox.hidden = false; TEST_PARTS.forEach(el => { if (el) el.hidden = true; }); $("#resumed").hidden = true;
  cleanLearn();
}
else if (saved && saved.n === QS.length && saved.i < saved.order.length && saved.i > 0) { S = saved; $("#resumed").hidden = false; render(); }
else if (T.learn && T.learn.length) showLearn(true);
else newRun();
})();
