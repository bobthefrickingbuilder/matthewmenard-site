// Colour scheme for review. Loaded as a plain (blocking) script in <head> so the page paints in
// the chosen scheme straight away. ?scheme=ink|midnight|forest picks one and remembers it; the
// bar in the corner switches between them. Once a scheme is chosen for good, set it as the
// default in tokens.css and delete this file and its <script> tags.
(function () {
  var KEY = "mm-scheme";
  var SCHEMES = [
    { id: "ink", name: "Ink & Ivory", swatch: ["#151412", "#f4f0e8", "#8e2433"] },
    { id: "midnight", name: "Midnight & Brass", swatch: ["#0e1526", "#f3f2ee", "#d8b46e"] },
    { id: "forest", name: "Forest & Bone", swatch: ["#13231b", "#f2efe6", "#e0a073"] },
  ];
  var root = document.documentElement;

  function apply(id) {
    if (id === "ink" || !id) root.removeAttribute("data-scheme");
    else root.setAttribute("data-scheme", id);
  }

  var fromUrl = (location.search.match(/[?&]scheme=(\w+)/) || [])[1];
  var saved = null;
  try {
    if (fromUrl) localStorage.setItem(KEY, fromUrl);
    saved = localStorage.getItem(KEY);
  } catch (e) {}
  var current = SCHEMES.some(function (s) { return s.id === (fromUrl || saved); }) ? fromUrl || saved : "ink";
  apply(current);

  function bar() {
    var hidden = false;
    try { hidden = sessionStorage.getItem("mm-scheme-bar") === "off"; } catch (e) {}
    if (hidden) return;
    var el = document.createElement("div");
    el.className = "scheme-bar";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", "Colour scheme (review only)");
    var label = document.createElement("span");
    label.className = "scheme-bar__label";
    label.textContent = "Scheme";
    el.append(label);
    SCHEMES.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-pressed", String(s.id === current));
      var sw = document.createElement("i");
      s.swatch.forEach(function (c) { var part = document.createElement("b"); part.style.background = c; sw.append(part); });
      b.append(sw, document.createTextNode(s.name));
      b.addEventListener("click", function () {
        current = s.id;
        try { localStorage.setItem(KEY, s.id); } catch (e) {}
        var swap = function () {
          apply(s.id);
          el.querySelectorAll("button[aria-pressed]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        };
        if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(swap);
        else swap();
      });
      el.append(b);
    });
    var hide = document.createElement("button");
    hide.type = "button";
    hide.className = "scheme-bar__hide";
    hide.setAttribute("aria-label", "Hide the scheme bar");
    hide.textContent = "×";
    hide.addEventListener("click", function () {
      el.remove();
      try { sessionStorage.setItem("mm-scheme-bar", "off"); } catch (e) {}
    });
    el.append(hide);
    document.body.append(el);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bar);
  else bar();
})();
