// Site-wide motion. Effects adapted from the webassets library (numbers in brackets).
// Nothing here is needed to read or use the site: without JS, or with reduced motion, every
// block is simply visible. Markup hooks:
//
//   data-reveal[="fade|left|right|scale"]  block rises/fades in when scrolled to        [001]
//   data-stagger                            its children come in one after another     [001]
//   data-split                              heading words come into focus one by one   [049]
//   data-wipe[="left"]                      image wipes into view and settles          [008]
//   data-delay="200"                        extra delay in ms for any of the above
//   class="staff"                           five-line divider draws across              [015]
//   data-count                              number counts up from zero                  [016]
//   data-parallax="0.12"                    drifts against the scroll                   [003]
//   class="magnetic"                        button leans toward the pointer             [057]
//   class="glow"                            border glow follows the pointer             [068]
//   details.faq__item                       opens and closes smoothly                   [244]
//
// The header hides while scrolling down and returns on the way up [153]; a thin line at the
// top shows how far down the page you are [002].

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const root = document.documentElement;

if (!reduced) root.classList.add("motion");

/* ---- Split headings into words (keeps <em> and other inline tags) ------- */
function splitWords(el) {
  if (el.classList.contains("split-words")) return;
  let n = 0;
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(document.createTextNode(" "));
            continue;
          }
          const w = document.createElement("span");
          w.className = "w";
          w.textContent = part;
          w.style.setProperty("--w", n++);
          frag.append(w);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && !child.matches("br, svg, img")) {
        walk(child);
      }
    }
  };
  walk(el);
  el.classList.add("split-words");
}

const REVEAL = "[data-reveal], [data-stagger], [data-split], [data-wipe], .staff, [data-count]";

function prepare(el) {
  if (el.dataset.delay) el.style.setProperty("--delay", `${el.dataset.delay}ms`);
  if (el.hasAttribute("data-split")) splitWords(el);
  if (el.hasAttribute("data-stagger")) {
    [...el.children].forEach((child, i) => child.style.setProperty("--i", i));
  }
}

function countUp(el) {
  const target = Number(el.dataset.count || el.textContent.replace(/\D/g, ""));
  if (!target || reduced) return;
  const start = performance.now();
  const dur = 1600;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 4);
    el.textContent = Math.round(target * eased).toLocaleString("en-CA");
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const io = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      el.classList.add("is-in");
      if (el.hasAttribute("data-count")) countUp(el);
      const kids = el.hasAttribute("data-stagger") ? el.children.length : 1;
      const wait = 1100 + (Number(el.dataset.delay) || 0) + kids * 80;
      setTimeout(() => el.classList.add("reveal-done"), wait);
      io.unobserve(el);
    }
  },
  { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
);

function observe(scope = document) {
  for (const el of scope.querySelectorAll(REVEAL)) {
    prepare(el);
    if (reduced) el.classList.add("is-in");
    else io.observe(el);
  }
}
observe();
// Pages can add blocks later (filters, performances list) and call this.
window.mmMotion = { observe };

/* ---- Header: hide on scroll down, clear over a dark hero ---------------- */
const header = document.querySelector(".site-header");
const bandTop = document.querySelector("[data-band-top]");
const progress = document.createElement("div");
progress.className = "progress";
progress.setAttribute("aria-hidden", "true");
document.body.append(progress);

let lastY = scrollY;
let ticking = false;
let menuOpen = false;
window.addEventListener("mm:menu", (e) => (menuOpen = e.detail));

if (bandTop && header) {
  root.classList.add("has-band-top");
  new IntersectionObserver(
    ([entry]) => header.classList.toggle("is-over-band", entry.isIntersecting),
    { rootMargin: `-${header.offsetHeight}px 0px 0px 0px`, threshold: 0 }
  ).observe(bandTop);
}

function onScroll() {
  const y = scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
  if (header && !menuOpen && !header.contains(document.activeElement)) {
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > 240) header.classList.add("is-hidden");
    else if (goingUp || y < 120) header.classList.remove("is-hidden");
  }
  lastY = y;
  for (const el of timelines) {
    const r = el.getBoundingClientRect();
    const fill = Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / r.height));
    el.style.setProperty("--fill", fill.toFixed(3));
  }
  for (const el of parallax) {
    const r = el.getBoundingClientRect();
    const offset = (r.top + r.height / 2 - innerHeight / 2) * Number(el.dataset.parallax || 0.1);
    el.style.transform = `translate3d(0, ${(-offset).toFixed(1)}px, 0)`;
  }
  ticking = false;
}
const parallax = reduced ? [] : [...document.querySelectorAll("[data-parallax]")];
const timelines = reduced ? [] : [...document.querySelectorAll("[data-timeline]")];
addEventListener("scroll", () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(onScroll);
  }
}, { passive: true });
onScroll();

/* ---- Pointer effects (mouse only) --------------------------------------- */
if (finePointer && !reduced) {
  // Magnetic buttons: lean toward the pointer within a margin around the button.
  for (const el of document.querySelectorAll(".magnetic")) {
    const label = el.querySelector(".button__label");
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.classList.add("is-near");
      el.style.transform = `translate(${dx * 0.22}px, ${dy * 0.32}px)`;
      if (label) label.style.transform = `translate(${dx * 0.1}px, ${dy * 0.14}px)`;
    });
    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-near");
      el.style.transform = "";
      if (label) label.style.transform = "";
    });
  }

  // Glow borders: one listener per group so the light carries across neighbouring cards.
  const groups = new Set([...document.querySelectorAll(".glow")].map((c) => c.parentElement));
  for (const group of groups) {
    const cards = [...group.querySelectorAll(":scope > .glow")];
    group.addEventListener("pointermove", (e) => {
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--mx", `${e.clientX - r.left}px`);
        c.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
    });
    group.addEventListener("pointerleave", () => {
      for (const c of cards) {
        c.style.setProperty("--mx", "-999px");
        c.style.setProperty("--my", "-999px");
      }
    });
  }
}

/* ---- FAQ: smooth open and close where ::details-content is missing ------- */
if (!reduced && !CSS.supports("selector(::details-content)")) {
  for (const details of document.querySelectorAll("details.faq__item")) {
    const summary = details.querySelector("summary");
    summary.addEventListener("click", (e) => {
      e.preventDefault();
      const start = details.offsetHeight;
      const opening = !details.open;
      if (opening) details.open = true;
      const end = opening ? details.offsetHeight : summary.offsetHeight;
      const anim = details.animate({ height: [`${start}px`, `${end}px`] }, { duration: 450, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
      details.style.overflow = "hidden";
      anim.onfinish = () => {
        if (!opening) details.open = false;
        details.style.overflow = "";
      };
    });
  }
}
