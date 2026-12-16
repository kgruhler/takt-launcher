/* Takt Launcher – Webseite. Kein Tracking, keine Cookies; nur die gewählte Ansicht liegt in localStorage. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var EN = doc.lang === "en";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var T = EN ? {
    call: "Calling {n} … (just a preview)",
    write: "Opening your chat with {n} in {a} … (just a preview)",
    hint: "Drag a row sideways, or use the arrow keys.",
    min: "min", ff: "Skip ahead to 6 PM", back: "Back to 4:42 PM",
    done: "Done", undo: "Bring back", none: "Nothing found. Try fewer letters."
  } : {
    call: "{n} wird angerufen … (nur zur Probe)",
    write: "Chat mit {n} in {a} öffnet sich … (nur zur Probe)",
    hint: "Zieh eine Zeile zur Seite, oder nutze die Pfeiltasten.",
    min: "Min.", ff: "Bis 18:00 vorspulen", back: "Zurück auf 16:42",
    done: "Erledigt", undo: "Zurückholen", none: "Nichts gefunden. Versuch es mit weniger Buchstaben."
  };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function fmt(s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); }
  function onVisible(el, cb, threshold) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, { threshold: threshold || 0.35 }).observe(el);
  }

  /* ---------- Ansicht ---------- */
  var THEME = { fokus: "#16141F", papier: "#F4EEE2", ruhig: "#111210" };
  function setLook(look, save) {
    if (!THEME[look]) return;
    doc.setAttribute("data-look", look);
    $$("[data-set-look]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-set-look") === look)); });
    var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", THEME[look]);
    if (save) { try { localStorage.setItem("takt-look", look); } catch (e) {} }
  }
  setLook(doc.getAttribute("data-look") || "fokus", false);
  var cards = $(".look-cards"), on = $('.look-card[aria-pressed="true"]');
  if (cards && on && cards.scrollWidth > cards.clientWidth) cards.scrollLeft = on.offsetLeft - cards.offsetLeft - 20;
  $$("[data-set-look]").forEach(function (b) {
    b.addEventListener("click", function () { setLook(b.getAttribute("data-set-look"), true); });
  });

  /* ---------- Kopfzeile, Einblenden, Register ---------- */
  var top = $(".top");
  function onScroll() { if (top) top.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  if ("IntersectionObserver" in window && !reduce) {
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal").forEach(function (el) { ro.observe(el); });
  } else { $$(".reveal").forEach(function (el) { el.classList.add("in"); }); }

  var tabs = $$(".tabs a");
  if (tabs.length && "IntersectionObserver" in window) {
    var tro = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        tabs.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    tabs.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) tro.observe(s); });
  }

  /* ---------- Tageslinie ---------- */
  var dayOn = $("#day-on"), dayOff = $("#day-off"), touched = false;
  if (dayOn) {
    [dayOn, dayOff].forEach(function (r) { r.addEventListener("change", function () { touched = true; }); });
    if (reduce) dayOn.checked = true;
    else {
      var started = false;
      onVisible($(".day"), function (v) {
        if (!v || started) return; started = true;
        setTimeout(function () { if (!touched) dayOn.checked = true; }, 1600);
      }, 0.5);
    }
  }

  /* ---------- Takt ---------- */
  var takt = $(".takt-demo");
  if (takt) {
    var clock = $("[data-clock]", takt), btn = $("[data-takt]", takt), timer = null;
    var start = 16 * 60 + 42, end = 18 * 60;
    function show(m) {
      var h = Math.floor(m / 60), mm = m % 60;
      clock.textContent = EN ? ((h > 12 ? h - 12 : h) + ":" + (mm < 10 ? "0" : "") + mm + (h >= 12 ? " PM" : " AM")) : (h + ":" + (mm < 10 ? "0" : "") + mm);
    }
    function open() {
      takt.classList.remove("waiting"); takt.classList.add("open"); btn.textContent = T.back; show(end);
    }
    btn.addEventListener("click", function () {
      clearInterval(timer);
      if (takt.classList.contains("open")) {
        takt.classList.remove("open"); takt.classList.add("waiting"); show(start); btn.textContent = T.ff; return;
      }
      if (reduce) { open(); return; }
      var m = start; btn.disabled = true;
      timer = setInterval(function () {
        m += 2; show(Math.min(m, end));
        if (m >= end) { clearInterval(timer); btn.disabled = false; open(); }
      }, 32);
    });
  }

  /* ---------- Deine Menschen ---------- */
  var msg = $(".people-msg"), msgTimer;
  function say(text) {
    if (!msg) return;
    msg.textContent = text; clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msg.textContent = T.hint; }, 2600);
  }
  function act(li, dir) {
    say(fmt(dir > 0 ? T.call : T.write, { n: li.getAttribute("data-name"), a: li.getAttribute("data-app") }));
  }
  $$(".person").forEach(function (li) {
    var row = $(".p-row", li), x0 = 0, dx = 0, id = null;
    function set(v) {
      dx = Math.max(-150, Math.min(150, v));
      row.style.transform = dx ? "translateX(" + dx + "px)" : "";
      li.classList.toggle("r", dx > 4); li.classList.toggle("l", dx < -4);
    }
    function release() {
      li.classList.remove("dragging");
      if (Math.abs(dx) > 84) act(li, dx);
      set(0);
      setTimeout(function () { if (!dx) li.classList.remove("r", "l"); }, 360);
    }
    row.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      id = e.pointerId; x0 = e.clientX; li.classList.add("dragging");
      row.setPointerCapture(id);
    });
    row.addEventListener("pointermove", function (e) { if (e.pointerId === id) set(e.clientX - x0); });
    row.addEventListener("pointerup", function (e) { if (e.pointerId === id) { id = null; release(); } });
    row.addEventListener("pointercancel", function () { id = null; li.classList.remove("dragging"); set(0); });
    li.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var d = e.key === "ArrowRight" ? 1 : -1;
      set(d * 120);
      setTimeout(function () { act(li, d); set(0); setTimeout(function () { li.classList.remove("r", "l"); }, 360); }, reduce ? 0 : 420);
    });
  });
  var first = $(".person");
  if (first && !reduce) {
    var hinted = false;
    onVisible($(".people"), function (v) {
      if (!v || hinted) return; hinted = true;
      var row = $(".p-row", first);
      setTimeout(function () {
        first.classList.add("r"); row.style.transform = "translateX(72px)";
        setTimeout(function () { row.style.transform = ""; setTimeout(function () { first.classList.remove("r"); }, 380); }, 700);
      }, 700);
    }, 0.6);
  }

  /* ---------- Jetzt-Zeile ---------- */
  var now = $(".now-demo");
  if (now) {
    var block = $(".now-block", now), left = $("[data-left]", now), bar = $(".now-bar span", now);
    var modes = { event: { m: 42, total: 60 }, own: { m: 55, total: 120 } }, mode = "event", rem = 42, run = null;
    function paint() {
      left.textContent = rem + (EN ? " " : " ") + T.min;
      bar.style.setProperty("--p", (rem / modes[mode].total).toFixed(3));
      block.classList.toggle("soon", rem <= 15);
    }
    function tick() { rem = rem <= 1 ? modes[mode].m : rem - 1; paint(); }
    function play(v) { clearInterval(run); run = null; if (v && !reduce) run = setInterval(tick, 1400); }
    $$("[data-now]", now).forEach(function (b) {
      b.addEventListener("click", function () {
        mode = b.getAttribute("data-now");
        $$("[data-now]", now).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        $$("[data-mode]", now).forEach(function (x) { x.hidden = x.getAttribute("data-mode") !== mode; });
        rem = modes[mode].m; paint();
      });
    });
    paint();
    onVisible(now, play, 0.3);
  }

  /* ---------- Gedanken parken ---------- */
  var park = $(".park-demo");
  if (park) {
    var form = $("form", park), input = $("input", park), list = $(".park-list", park), nudge = $(".nudge-t", park);
    function wire(li) {
      var b = $("button", li);
      b.addEventListener("click", function () {
        var d = li.classList.toggle("done");
        b.textContent = d ? T.undo : T.done;
      });
    }
    $$("li", list).forEach(wire);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value.trim().replace(/\s+/g, " ");
      if (!v) { input.focus(); return; }
      var li = document.createElement("li"); li.className = "new";
      var s = document.createElement("span"); s.textContent = v;
      var b = document.createElement("button"); b.type = "button"; b.textContent = T.done;
      li.appendChild(s); li.appendChild(b); wire(li);
      list.insertBefore(li, list.firstChild);
      while (list.children.length > 4) list.removeChild(list.lastChild);
      nudge.textContent = v; nudge.classList.remove("flash"); void nudge.offsetWidth; nudge.classList.add("flash");
      input.value = "";
    });
  }

  /* ---------- Deine Woche ---------- */
  var wk = $$(".wk-days [role=tab]");
  function pick(t, focus) {
    wk.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1;
      var p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on;
    });
    if (focus) t.focus();
  }
  wk.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(t); });
    t.addEventListener("keydown", function (e) {
      var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? wk.length - 1 : -2;
      if (j === -2) return; e.preventDefault(); pick(wk[(j + wk.length) % wk.length], true);
    });
  });

  /* ---------- Apps finden ---------- */
  var apps = $(".apps-demo");
  if (apps) {
    var q = $(".apps-q", apps), ul = $(".app-list", apps), az = $(".az", apps);
    var items = $$("li", ul).map(function (li) { return { li: li, name: li.textContent.trim(), n: norm(li.textContent) }; });
    var none = document.createElement("li"); none.className = "app-none"; none.textContent = T.none;
    function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim(); }
    function dist(a, b) {
      var m = a.length, n = b.length, d = [], i, j;
      for (i = 0; i <= m; i++) { d[i] = [i]; }
      for (j = 0; j <= n; j++) { d[0][j] = j; }
      for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      return d[m][n];
    }
    function score(it, s) {
      var n = it.n, w = n.split(/\s+/);
      var ini = w.map(function (x) { return x[0]; }).join("");
      if (s.length >= 2 && w.length > 1 && ini === s) return 110;
      if (n.indexOf(s) === 0) return 100;
      if (w.some(function (x) { return x.indexOf(s) === 0; })) return 90;
      if (s.length >= 2 && w.length > 1 && ini.indexOf(s) === 0) return 85;
      if (n.indexOf(s) > 0) return 70;
      var allow = s.length <= 3 ? 0 : s.length <= 6 ? 1 : 2, best = 9;
      w.concat([n.replace(/\s+/g, "")]).forEach(function (x) { best = Math.min(best, dist(s, x), dist(s, x.slice(0, s.length))); });
      return best <= allow ? 50 - best : 0;
    }
    function render() {
      var s = norm(q.value);
      var shown = items.map(function (it) { return { it: it, sc: s ? score(it, s) : 1 }; })
        .filter(function (x) { return x.sc > 0; })
        .sort(function (a, b) { return b.sc - a.sc || a.it.n.localeCompare(b.it.n); });
      ul.textContent = "";
      shown.forEach(function (x) { ul.appendChild(x.it.li); });
      if (!shown.length) ul.appendChild(none);
      ul.scrollTop = 0;
    }
    q.addEventListener("input", render);
    function jump(letter) {
      $$(".az button", apps).forEach(function (b) { b.classList.toggle("on", b.textContent === letter); });
      var hit = items.filter(function (it) { return it.li.parentNode === ul && it.n[0] === letter.toLowerCase(); })[0];
      if (!hit) return;
      ul.scrollTo({ top: hit.li.offsetTop, behavior: reduce ? "auto" : "smooth" });
      items.forEach(function (it) { it.li.classList.toggle("hit", it === hit); });
    }
    var letters = $$("button", az);
    letters.forEach(function (b) { b.addEventListener("click", function () { jump(b.textContent); }); });
    var scrub = null;
    function at(y) { var r = az.getBoundingClientRect(); var i = Math.floor((y - r.top) / r.height * letters.length); return letters[Math.max(0, Math.min(letters.length - 1, i))]; }
    az.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      scrub = e.pointerId; az.setPointerCapture(scrub); jump(at(e.clientY).textContent); e.preventDefault();
    });
    az.addEventListener("pointermove", function (e) { if (e.pointerId === scrub) jump(at(e.clientY).textContent); });
    function endScrub() { scrub = null; setTimeout(function () { letters.forEach(function (b) { b.classList.remove("on"); }); }, 600); }
    az.addEventListener("pointerup", endScrub); az.addEventListener("pointercancel", endScrub);
  }
})();
