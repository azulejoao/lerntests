// hub.js: loaded by every page. Starts the offline worker, adds the "back to all tests" link
// on test pages (a home-screen app has no browser back button) and stores the last score.
(function () {
  var me = document.currentScript;
  var root = new URL(".", me ? me.src : location.href);           // folder that holds hub.js = site root
  var isHome = document.documentElement.hasAttribute("data-hub-home");
  var rel = location.pathname.indexOf(root.pathname) === 0 ? location.pathname.slice(root.pathname.length) : location.pathname;

  // Jump bar: one button per subject, built from tests.json, so new tests and subjects appear by themselves.
  var ICONS = { "Biologie": "🧬", "Englisch": "🇬🇧", "Erdkunde BiLi": "🌍", "Mathe": "📐", "Presentations": "🎤", "Português (Brasil)": "🇧🇷",
                "Produkte": "📦", "Systeme": "⚙️", "Urologie": "🩺", "Deutsch": "📖", "Französisch": "🇫🇷", "Geschichte": "🏛️", "Musik": "🎵", "Religion": "🕊️" };
  var AREA_SHORT = { kl7: "Kl. 7", kl2: "Kl. 2", sprachen: "Sprachen", riwo: "RiWo" };
  var HUBKEY = function (t) { return t.area + "/" + (t.subject || ""); };
  // The overview lets each device pick the classes it shows; the bar follows that choice.
  function shownAreas() {
    try { var v = localStorage.getItem(root.pathname.indexOf("/academy") > -1 ? "academy:areas" : "hub:areas"); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function drawNav(bar, tests, current, homeLabel) {
    var keys = [], seen = {}, areas = shownAreas();
    tests.forEach(function (t) {
      if (!t.subject || (areas && areas.indexOf(t.area) < 0 && HUBKEY(t) !== current)) return;
      if (!seen[HUBKEY(t)]) { seen[HUBKEY(t)] = 1; keys.push(t); }
    });
    var order = ["kl7", "kl2", "sprachen", "riwo"];   // same order as the sections on the start page
    keys.sort(function (x, y) { return order.indexOf(x.area) - order.indexOf(y.area); });
    var twice = {}; keys.forEach(function (t) { twice[t.subject] = (twice[t.subject] || 0) + 1; });
    bar.textContent = "";
    var add = function (key, label, on) {
      var a = document.createElement("a");
      a.className = "jump"; a.textContent = label; a.dataset.key = key;
      a.href = (isHome ? "" : root.href + "index.html") + "#" + encodeURIComponent(key);
      if (on) a.setAttribute("aria-current", "true");
      bar.appendChild(a);
    };
    add("", homeLabel, isHome && !current);
    keys.forEach(function (t) {
      add(HUBKEY(t), (ICONS[t.subject] ? ICONS[t.subject] + " " : "") + t.subject + (twice[t.subject] > 1 ? " · " + (AREA_SHORT[t.area] || t.area) : ""), HUBKEY(t) === current);
    });
  }

  window.Hub = {
    drawNav: drawNav,
    key: HUBKEY,
    root: root.href,
    path: rel,
    // Save the latest result of this test, the overview shows it.
    report: function (points, max) {
      try { localStorage.setItem("hub:last:" + rel, JSON.stringify({ p: points, m: max, t: Date.now() })); } catch (e) {}
    }
  };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register(root.href + "sw.js", { scope: root.pathname }).catch(function () {});
  }

  if (!isHome) {
    var addBar = function () {
      var bar = document.createElement("nav");
      bar.className = "jumpbar"; bar.setAttribute("aria-label", "Fächer");
      drawNav(bar, [], "", "‹ Alle");          // the home button works at once, also in single-file copies
      var host = document.querySelector(".wrap") || document.body;
      host.insertBefore(bar, host.firstChild);
      if (location.protocol === "file:" || !window.fetch) return;
      fetch(root.href + "tests.json").then(function (r) { return r.json(); }).then(function (d) {
        var me = d.tests.filter(function (t) { return t.path === decodeURIComponent(rel); })[0];
        drawNav(bar, d.tests, me ? HUBKEY(me) : "", "‹ Alle");
      }).catch(function () {});
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addBar); else addBar();
  }
})();
