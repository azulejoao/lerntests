// Offline worker. build.py fills in VERSION and FILES and writes it as sw.js.
// Every file of the site is stored on the device at install, so all tests work without internet.
const VERSION = "c4321ceed9";
const FILES = ["./", "engine/land.js", "engine/quiz.css", "engine/quiz.js", "engine/scenes-demo.html", "engine/scenes.js", "fonts/AtkinsonHyperlegible-400-latin-ext.woff2", "fonts/AtkinsonHyperlegible-400-latin.woff2", "fonts/AtkinsonHyperlegible-700-latin-ext.woff2", "fonts/AtkinsonHyperlegible-700-latin.woff2", "fonts/BricolageGrotesque-600-latin-ext.woff2", "fonts/BricolageGrotesque-600-latin.woff2", "fonts/BricolageGrotesque-800-latin-ext.woff2", "fonts/BricolageGrotesque-800-latin.woff2", "fonts/NotoSans-400-latin-ext.woff2", "fonts/NotoSans-400-latin.woff2", "fonts/NotoSans-500-latin-ext.woff2", "fonts/NotoSans-500-latin.woff2", "fonts/fonts.css", "hub.js", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "manifest.webmanifest", "media/biologie/biene-anatomie.svg", "media/biologie/biene-atmung.svg", "media/biologie/biene-kreislauf.svg", "media/biologie/biene-organe.svg", "media/biologie/biene.svg", "media/biologie/regenwurm-anatomie.svg", "media/biologie/regenwurm.svg", "media/biologie/schnecke-anatomie.svg", "media/biologie/schnecke-organe.svg", "media/biologie/schnecke.svg", "media/biologie/tierreich.svg", "media/mathe/becher-kugeln.svg", "media/mathe/ergebnis-ereignis.svg", "media/mathe/erhoehung.svg", "media/mathe/gesetz-grosse-zahlen.svg", "media/mathe/gluecksrad-1-8.svg", "media/mathe/gluecksrad-rot-75.svg", "media/mathe/gluecksrad-rot-blau-gruen-gelb.svg", "media/mathe/gluecksrad-ungleich.svg", "media/mathe/kreisel-0-9.svg", "media/mathe/lego-vierer.svg", "media/mathe/muenze-dreht.svg", "media/mathe/prozentstreifen.svg", "media/mathe/rad-acht-felder.svg", "media/mathe/rad-drei-winkel.svg", "media/mathe/rad-winkel.svg", "media/mathe/rad-zwoelf.svg", "media/mathe/reisszwecke.svg", "media/mathe/roulette.svg", "media/mathe/senkung.svg", "media/mathe/skatblatt.svg", "media/mathe/wuerfel-rollt.svg", "media/mathe/zahlkaertchen.svg", "media/mathe/zielfeld.svg", "media/mathe/zinsen.svg", "media/mathe/zwei-wuerfel.svg", "media/presentations/audio/talk-1.mp3", "media/presentations/audio/talk-2.mp3", "media/presentations/audio/talk-3.mp3", "media/presentations/audio/talk-4.mp3", "media/presentations/audio/talk-5.mp3", "media/presentations/audio/talk-6.mp3", "media/presentations/audio/talk-7.mp3", "media/presentations/audio/talk-8.mp3", "media/presentations/audio/talk-9.mp3", "media/presentations/audio/talk-short.mp3", "media/presentations/cb-profile.svg", "media/presentations/cloud-family.svg", "media/presentations/rain-three-ways.svg", "media/presentations/talk-body.svg", "media/presentations/talk-elevator.svg", "media/presentations/talk-eyes.svg", "media/presentations/talk-tension.svg", "media/presentations/talk-voice.svg", "media/presentations/water-cycle.svg", "media/words/leda-00c7103750bf.mp3", "media/words/leda-0e7629279488.mp3", "media/words/leda-0e7791871270.mp3", "media/words/leda-117b6bbae91e.mp3", "media/words/leda-11fdd220bf90.mp3", "media/words/leda-12843c80e326.mp3", "media/words/leda-1624bf37c6be.mp3", "media/words/leda-19de433f008c.mp3", "media/words/leda-1f1bb84e3043.mp3", "media/words/leda-1f6d9f4e27fb.mp3", "media/words/leda-2097c33723b6.mp3", "media/words/leda-2ade5d5a478a.mp3", "media/words/leda-31ccd5ce90a4.mp3", "media/words/leda-365b26133140.mp3", "media/words/leda-39cabc71a05f.mp3", "media/words/leda-3a03424cd217.mp3", "media/words/leda-3c72abbe626f.mp3", "media/words/leda-3cceb67f7e36.mp3", "media/words/leda-3fc88b83767a.mp3", "media/words/leda-4007371f67cf.mp3", "media/words/leda-42b756d62e8f.mp3", "media/words/leda-436766774e42.mp3", "media/words/leda-465b6d57454a.mp3", "media/words/leda-466dbf40eed2.mp3", "media/words/leda-48d46b1cf3a2.mp3", "media/words/leda-4c8ea4760fcb.mp3", "media/words/leda-4ce0cba1df89.mp3", "media/words/leda-504d30780d23.mp3", "media/words/leda-5080fd62c278.mp3", "media/words/leda-512f9c29db76.mp3", "media/words/leda-55c65a5541b0.mp3", "media/words/leda-55fc4ba84b48.mp3", "media/words/leda-5821eb27d7b7.mp3", "media/words/leda-5c07d1e47b9d.mp3", "media/words/leda-5e5343a8dfa8.mp3", "media/words/leda-5ed735a21dc3.mp3", "media/words/leda-61c9b2b17db7.mp3", "media/words/leda-67908903abc3.mp3", "media/words/leda-691911bb26d8.mp3", "media/words/leda-6939278d66e3.mp3", "media/words/leda-6c73bbce5f88.mp3", "media/words/leda-6ccc38e42cac.mp3", "media/words/leda-6e7fc5009a84.mp3", "media/words/leda-6f5b01580ce4.mp3", "media/words/leda-6f9b9af3cd6e.mp3", "media/words/leda-71cd3baa826a.mp3", "media/words/leda-71f497789120.mp3", "media/words/leda-7550b672e162.mp3", "media/words/leda-7dc01c6d1550.mp3", "media/words/leda-807a11e7b931.mp3", "media/words/leda-815fdaf38e9d.mp3", "media/words/leda-81bf0145c8f2.mp3", "media/words/leda-81cbe4e688fb.mp3", "media/words/leda-81e9209e64bd.mp3", "media/words/leda-8284b5c967de.mp3", "media/words/leda-84c4bc9d7914.mp3", "media/words/leda-852aa71ddf25.mp3", "media/words/leda-8687555f4ad4.mp3", "media/words/leda-88a3c48cd6b1.mp3", "media/words/leda-8cc8a8afe7d7.mp3", "media/words/leda-90099b2e34aa.mp3", "media/words/leda-9b3f15cecebc.mp3", "media/words/leda-9e11d6059e11.mp3", "media/words/leda-a2c2a9454fdf.mp3", "media/words/leda-a430759ae307.mp3", "media/words/leda-a5f58c39cc52.mp3", "media/words/leda-a791b41bda44.mp3", "media/words/leda-a8e6012e4ab8.mp3", "media/words/leda-a9837e959cae.mp3", "media/words/leda-aa20c3bf5eca.mp3", "media/words/leda-badcfa3c6274.mp3", "media/words/leda-bd6335908781.mp3", "media/words/leda-bf8f805833a7.mp3", "media/words/leda-bfaeff0b425f.mp3", "media/words/leda-c6cd19b96322.mp3", "media/words/leda-c8ab51895da8.mp3", "media/words/leda-c90d71ef2be5.mp3", "media/words/leda-ca42b6aaf67c.mp3", "media/words/leda-cb0dff2129f8.mp3", "media/words/leda-ce15802a8c5e.mp3", "media/words/leda-ce4151ff856b.mp3", "media/words/leda-cfa81d592256.mp3", "media/words/leda-d42c0112962b.mp3", "media/words/leda-da72ee4fe48f.mp3", "media/words/leda-dfa3582573ce.mp3", "media/words/leda-dfdd7bce2ad9.mp3", "media/words/leda-e1d7774be38d.mp3", "media/words/leda-e431bbba8656.mp3", "media/words/leda-e59e3db3939e.mp3", "media/words/leda-e5b43dc70c9d.mp3", "media/words/leda-e801d182560e.mp3", "media/words/leda-e8deacc688ea.mp3", "media/words/leda-ea216df5bfaf.mp3", "media/words/leda-eac7e8b0362e.mp3", "media/words/leda-eb74f2cb1a9d.mp3", "media/words/leda-f2104f952646.mp3", "media/words/leda-f96da029a6da.mp3", "media/words/leda-fed758b7a842.mp3", "media/words/leda-ffa2fbc77b61.mp3", "pdf/biologie-wirbellose-loesungen.pdf", "pdf/biologie-wirbellose-test.pdf", "pdf/erdkunde-global-grid-seasons-loesungen.pdf", "pdf/erdkunde-global-grid-seasons-test.pdf", "pdf/erdkunde-vulcanoes-earthquakes-loesungen.pdf", "pdf/erdkunde-vulcanoes-earthquakes-test.pdf", "pdf/mathe-prozent-zinsen-loesungen.pdf", "pdf/mathe-prozent-zinsen-test.pdf", "pdf/mathe-wahrscheinlichkeit-loesungen.pdf", "pdf/mathe-wahrscheinlichkeit-test.pdf", "pdf/mathe-zuordnungen-loesungen.pdf", "pdf/mathe-zuordnungen-test.pdf", "tests.json", "tests/kl7/biologie-wirbellose.html", "tests/kl7/englisch-vokabeln-unit1.html", "tests/kl7/erdkunde-global-grid-seasons.html", "tests/kl7/erdkunde-vulcanoes-earthquakes.html", "tests/kl7/mathe-prozent-zinsen.html", "tests/kl7/mathe-wahrscheinlichkeit.html", "tests/kl7/mathe-zuordnungen.html", "tests/kl7/presentation-cumulonimbus.html"];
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
