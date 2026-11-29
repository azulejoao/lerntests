// Offline worker. build.py fills in VERSION and FILES and writes it as sw.js.
// Every file of the site is stored on the device at install, so all tests work without internet.
const VERSION = "3402bd31a1";
const FILES = ["./", "engine/land.js", "engine/quiz.css", "engine/quiz.js", "engine/scenes-demo.html", "engine/scenes.js", "fonts/AtkinsonHyperlegible-400-latin-ext.woff2", "fonts/AtkinsonHyperlegible-400-latin.woff2", "fonts/AtkinsonHyperlegible-700-latin-ext.woff2", "fonts/AtkinsonHyperlegible-700-latin.woff2", "fonts/BricolageGrotesque-600-latin-ext.woff2", "fonts/BricolageGrotesque-600-latin.woff2", "fonts/BricolageGrotesque-800-latin-ext.woff2", "fonts/BricolageGrotesque-800-latin.woff2", "fonts/NotoSans-400-latin-ext.woff2", "fonts/NotoSans-400-latin.woff2", "fonts/NotoSans-500-latin-ext.woff2", "fonts/NotoSans-500-latin.woff2", "fonts/fonts.css", "hub.js", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "manifest.webmanifest", "media/biologie/biene-anatomie.svg", "media/biologie/biene-atmung.svg", "media/biologie/biene-kreislauf.svg", "media/biologie/biene-organe.svg", "media/biologie/biene.svg", "media/biologie/regenwurm-anatomie.svg", "media/biologie/regenwurm.svg", "media/biologie/schnecke-anatomie.svg", "media/biologie/schnecke-organe.svg", "media/biologie/schnecke.svg", "media/biologie/tierreich.svg", "media/mathe/becher-kugeln.svg", "media/mathe/ergebnis-ereignis.svg", "media/mathe/erhoehung.svg", "media/mathe/gesetz-grosse-zahlen.svg", "media/mathe/gluecksrad-1-8.svg", "media/mathe/gluecksrad-rot-75.svg", "media/mathe/gluecksrad-rot-blau-gruen-gelb.svg", "media/mathe/gluecksrad-ungleich.svg", "media/mathe/kreisel-0-9.svg", "media/mathe/lego-vierer.svg", "media/mathe/muenze-dreht.svg", "media/mathe/prozentstreifen.svg", "media/mathe/rad-acht-felder.svg", "media/mathe/rad-drei-winkel.svg", "media/mathe/rad-winkel.svg", "media/mathe/rad-zwoelf.svg", "media/mathe/reisszwecke.svg", "media/mathe/roulette.svg", "media/mathe/senkung.svg", "media/mathe/skatblatt.svg", "media/mathe/wuerfel-rollt.svg", "media/mathe/zahlkaertchen.svg", "media/mathe/zielfeld.svg", "media/mathe/zinsen.svg", "media/mathe/zwei-wuerfel.svg", "media/presentations/audio/talk-1.mp3", "media/presentations/audio/talk-2.mp3", "media/presentations/audio/talk-3.mp3", "media/presentations/audio/talk-4.mp3", "media/presentations/audio/talk-5.mp3", "media/presentations/audio/talk-6.mp3", "media/presentations/audio/talk-7.mp3", "media/presentations/audio/talk-8.mp3", "media/presentations/audio/talk-9.mp3", "media/presentations/audio/talk-short.mp3", "media/presentations/cb-profile.svg", "media/presentations/cloud-family.svg", "media/presentations/rain-three-ways.svg", "media/presentations/talk-body.svg", "media/presentations/talk-elevator.svg", "media/presentations/talk-eyes.svg", "media/presentations/talk-tension.svg", "media/presentations/talk-voice.svg", "media/presentations/water-cycle.svg", "pdf/biologie-wirbellose-loesungen.pdf", "pdf/biologie-wirbellose-test.pdf", "pdf/erdkunde-global-grid-seasons-loesungen.pdf", "pdf/erdkunde-global-grid-seasons-test.pdf", "pdf/erdkunde-vulcanoes-earthquakes-loesungen.pdf", "pdf/erdkunde-vulcanoes-earthquakes-test.pdf", "pdf/mathe-prozent-zinsen-loesungen.pdf", "pdf/mathe-prozent-zinsen-test.pdf", "pdf/mathe-wahrscheinlichkeit-loesungen.pdf", "pdf/mathe-wahrscheinlichkeit-test.pdf", "pdf/mathe-zuordnungen-loesungen.pdf", "pdf/mathe-zuordnungen-test.pdf", "tests.json", "tests/kl7/biologie-wirbellose.html", "tests/kl7/englisch-vokabeln-unit1.html", "tests/kl7/erdkunde-global-grid-seasons.html", "tests/kl7/erdkunde-vulcanoes-earthquakes.html", "tests/kl7/mathe-prozent-zinsen.html", "tests/kl7/mathe-wahrscheinlichkeit.html", "tests/kl7/mathe-zuordnungen.html", "tests/kl7/presentation-cumulonimbus.html"];
const PREFIX = "lerntests-";              // "lerntests-" or "academy-": each app keeps its own store
const CACHE = PREFIX + VERSION;
const FONTS = PREFIX + "fonts";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Safari asks for audio in byte ranges; answer from the stored full file with the requested piece.
async function slice(res, range) {
  const buf = await res.arrayBuffer(), len = buf.byteLength, m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let a = m[1] ? +m[1] : Math.max(0, len - +(m[2] || len)), b = m[1] && m[2] ? Math.min(+m[2], len - 1) : len - 1;
  if (a >= len || a > b) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + len } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { "Content-Type": res.headers.get("Content-Type") || "audio/mpeg",
    "Content-Range": "bytes " + a + "-" + b + "/" + len, "Content-Length": String(b - a + 1), "Accept-Ranges": "bytes" } });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Google Fonts: keep a copy, refresh it when online. Pages fall back to system fonts otherwise.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  if (url.origin !== location.origin) return;

  // Site files: from the device first, network only for anything not stored yet.
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => {
    if (hit) return req.headers.has("range") ? slice(hit, req.headers.get("range")) : hit;
    return fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })
      .catch(() => req.mode === "navigate" ? c.match("./index.html") : Response.error());
  })));
});

self.addEventListener("message", e => {
  if (e.data === "version" && e.source) e.source.postMessage({ version: VERSION });
});
