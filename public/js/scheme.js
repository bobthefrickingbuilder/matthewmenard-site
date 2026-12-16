// Colour scheme for review. Loaded as a plain (blocking) script in <head> so the page paints in
// the chosen scheme straight away. ?scheme=<id> picks one and remembers it. The bar in the corner
// slides through them with the arrows (or the ← → keys) and opens a grid of all of them.
// Once a scheme is chosen for good, set it as the default in tokens.css and delete this file
// and its <script> tags.
(function () {
  var KEY = "mm-scheme";
  var SCHEMES = [
    { id: "ink", group: "Originals", name: "Ink & Ivory", swatch: ["#151412", "#f4f0e8", "#8e2433", "#e0a6a3"] },
    { id: "midnight", group: "Originals", name: "Midnight & Brass", swatch: ["#0e1526", "#f3f2ee", "#7a5210", "#d8b46e"] },
    { id: "forest", group: "Originals", name: "Forest & Bone", swatch: ["#13231b", "#f2efe6", "#9a4a1f", "#e0a073"] },
    // ---- generated schemes: start (npm run schemes)
    {"id":"jam-porcelain","group":"Jam","name":"Porcelain & Jam","swatch":["#1a1423","#f7f7f2","#c62834","#dc6b74"]},
    {"id":"jam-violet","group":"Jam","name":"Violet Night","swatch":["#372549","#f9f5e3","#372549","#e48e94"]},
    {"id":"jam-tomato","group":"Jam","name":"Tomato Stage","swatch":["#cc2936","#f7f7f2","#1a1423","#faf7e7"]},
    {"id":"molten-black","group":"Molten","name":"Black & Molten","swatch":["#020402","#f9eee4","#b23406","#f44708"]},
    {"id":"molten-pine","group":"Molten","name":"Pine & Almond","swatch":["#246565","#f9eee4","#39393a","#f4e2d0"]},
    {"id":"molten-graphite","group":"Molten","name":"Graphite & Ember","swatch":["#39393a","#fbf4ed","#b23406","#f99f7f"]},
    {"id":"earth-evergreen","group":"Earth","name":"Evergreen & Rose","swatch":["#1e2f23","#f3f4ef","#a24a63","#c79a87"]},
    {"id":"earth-hunter","group":"Earth","name":"Hunter & Cinnamon","swatch":["#34623f","#f8f2f0","#8d5a45","#dde2d1"]},
    {"id":"earth-rose","group":"Earth","name":"Rosewood Stage","swatch":["#914258","#f9f5f3","#1e2f23","#e2e6d7"]},
    {"id":"plum-ivory","group":"Plum","name":"Plum & Ivory","swatch":["#30011e","#f2f5ea","#415d43","#bd7589"]},
    {"id":"plum-evergreen","group":"Plum","name":"Evergreen & Plum","swatch":["#1e2f23","#f2f5ea","#a24a63","#cd95a4"]},
    {"id":"plum-hunter","group":"Plum","name":"Hunter & Rose","swatch":["#415d43","#f2f5ea","#30011e","#f2f5ea"]},
    // ---- generated schemes: end
  ];
  var root = document.documentElement;
  var ids = SCHEMES.map(function (s) { return s.id; });

  function apply(id) {
    if (id === "ink" || !id) root.removeAttribute("data-scheme");
    else root.setAttribute("data-scheme", id);
  }

  var fromUrl = (location.search.match(/[?&]scheme=([\w-]+)/) || [])[1];
  var saved = null;
  try {
    if (fromUrl) localStorage.setItem(KEY, fromUrl);
    saved = localStorage.getItem(KEY);
  } catch (e) {}
  var current = ids.indexOf(fromUrl || saved) > -1 ? fromUrl || saved : "ink";
  apply(current);

  function swatch(s) {
    var sw = document.createElement("i");
    s.swatch.forEach(function (c) { var part = document.createElement("b"); part.style.background = c; sw.append(part); });
    return sw;
  }
  function button(cls, label, text) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    if (label) b.setAttribute("aria-label", label);
    if (text) b.textContent = text;
    return b;
  }

  function bar() {
    var hidden = false;
    try { hidden = sessionStorage.getItem("mm-scheme-bar") === "off"; } catch (e) {}
    if (hidden) return;

    var el = document.createElement("div");
    el.className = "scheme-bar";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", "Colour scheme (review only)");

    var prev = button("scheme-bar__step", "Previous scheme", "‹");
    var next = button("scheme-bar__step", "Next scheme", "›");
    var pick = button("scheme-bar__current");
    pick.setAttribute("aria-expanded", "false");
    pick.setAttribute("aria-controls", "scheme-grid");
    var count = document.createElement("span");
    count.className = "scheme-bar__count";

    var grid = document.createElement("div");
    grid.className = "scheme-grid";
    grid.id = "scheme-grid";
    grid.hidden = true;
    var group = null, list = null;
    SCHEMES.forEach(function (s) {
      if (s.group !== group) {
        group = s.group;
        var h = document.createElement("p");
        h.className = "scheme-grid__group";
        h.textContent = group;
        list = document.createElement("div");
        list.className = "scheme-grid__list";
        grid.append(h, list);
      }
      var b = button("scheme-grid__item");
      b.dataset.id = s.id;
      b.append(swatch(s), document.createTextNode(s.name));
      b.addEventListener("click", function () { go(s.id); toggle(false); });
      list.append(b);
    });

    function render() {
      var i = ids.indexOf(current), s = SCHEMES[i];
      pick.replaceChildren(swatch(s), document.createTextNode(s.name));
      count.textContent = i + 1 + " / " + SCHEMES.length;
      grid.querySelectorAll(".scheme-grid__item").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.id === current));
      });
    }
    function go(id) {
      if (id === current) return;
      current = id;
      try { localStorage.setItem(KEY, id); } catch (e) {}
      var swap = function () { apply(id); render(); };
      if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(swap);
      else swap();
    }
    function step(d) { go(ids[(ids.indexOf(current) + d + ids.length) % ids.length]); }
    function toggle(open) {
      grid.hidden = !open;
      pick.setAttribute("aria-expanded", String(open));
    }

    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    pick.addEventListener("click", function () { toggle(grid.hidden); });
    document.addEventListener("click", function (e) { if (!el.contains(e.target)) toggle(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") toggle(false);
      var t = e.target;
      if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(t.tagName) || t.isContentEditable) return;
      if (e.key === "ArrowLeft" && (el.contains(t) || t === document.body)) step(-1);
      if (e.key === "ArrowRight" && (el.contains(t) || t === document.body)) step(1);
    });

    var hide = button("scheme-bar__hide", "Hide the scheme bar", "×");
    hide.addEventListener("click", function () {
      el.remove();
      try { sessionStorage.setItem("mm-scheme-bar", "off"); } catch (e) {}
    });

    el.append(grid, prev, pick, next, count, hide);
    render();
    document.body.append(el);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bar);
  else bar();
})();
