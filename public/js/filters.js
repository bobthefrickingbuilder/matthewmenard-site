// Compositions filters and sorting. Filter options come from the cards' data-type,
// data-voicing, and data-year, so adding a card is all it takes. A filter with fewer than
// two values stays hidden, and so does any sort option that would not change anything.

const form = document.querySelector("[data-filters]");
const cards = [...document.querySelectorAll("[data-works] > li")];
const count = document.querySelector("[data-filter-count]");
const empty = document.querySelector("[data-filter-empty]");
const selects = [...form.querySelectorAll("[data-filter]")];
const sort = form.querySelector("[data-sort]");
const list = document.querySelector("[data-works]");

for (const select of selects) {
  const key = select.dataset.filter;
  const values = [...new Set(cards.map((card) => card.dataset[key]).filter(Boolean))].sort((a, b) =>
    key === "year" ? b.localeCompare(a) : a.localeCompare(b)
  );
  values.forEach((value) => select.append(new Option(value, value)));
  if (values.length < 2) select.closest(".field").hidden = true;
}

// Sorting. "Featured" is the order the cards are written in the page.
const title = (card) => card.querySelector("h2, h3").textContent.trim();
const year = (card) => Number(card.dataset.year) || null;
const price = (card) => (card.dataset.price ? Number(card.dataset.price) : null);
// Works without a year or price go last, in their featured order.
const by = (get, dir) => (a, b) => {
  const x = get(a), y = get(b);
  if (x === null || y === null) return (x === null) - (y === null);
  return ((x > y) - (x < y)) * dir;
};
const SORTS = {
  title: (a, b) => title(a).localeCompare(title(b)),
  "title-desc": (a, b) => title(b).localeCompare(title(a)),
  newest: by(year, -1),
  oldest: by(year, 1),
  price: by(price, 1),
  "price-desc": by(price, -1),
  "for-sale": (a, b) => (price(a) === null) - (price(b) === null),
};
const distinct = (get) => new Set(cards.map(get).filter((v) => v !== null)).size;
for (const option of [...sort.options]) {
  const v = option.value;
  const useful =
    !v || v.startsWith("title") ? cards.length > 1 :
    v === "newest" || v === "oldest" ? distinct(year) > 1 :
    v.startsWith("price") ? distinct(price) > 1 :
    v === "for-sale" ? cards.some((c) => price(c) === null) && cards.some((c) => price(c) !== null) : true;
  if (!useful) option.remove();
}
if (sort.options.length < 2) sort.closest(".field").hidden = true;

function order() {
  const sorted = sort.value ? [...cards].sort(SORTS[sort.value]) : cards;
  list.append(...sorted);
}

function apply() {
  let shown = 0;
  for (const card of cards) {
    const match = selects.every((s) => !s.value || card.dataset[s.dataset.filter] === s.value);
    card.hidden = !match;
    if (match) shown++;
  }
  count.textContent = `${shown} of ${cards.length} ${cards.length === 1 ? "work" : "works"}`;
  empty.hidden = shown > 0;
}

// Changes glide: each card keeps a view-transition name, so filtering and sorting move the
// cards to their new places instead of jumping (webassets 126).
const smooth = document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
cards.forEach((card, i) => (card.style.viewTransitionName = `work-${i}`));
const glide = (change) => (smooth ? document.startViewTransition(change) : change());

form.addEventListener("change", (event) => glide(() => (event.target === sort ? order() : apply())));
form.addEventListener("submit", (event) => event.preventDefault());
document.querySelector("[data-filter-reset]").addEventListener("click", () => {
  glide(() => {
    form.reset();
    order();
    apply();
  });
});

// Grid or list. The choice is remembered for the visit.
const toggle = document.querySelector("[data-view-toggle]");
if (toggle) {
  toggle.hidden = false;
  const buttons = [...toggle.querySelectorAll("[data-view]")];
  const setView = (view) => {
    list.dataset.view = view;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    try { sessionStorage.setItem("mm-works-view", view); } catch {}
  };
  let saved = null;
  try { saved = sessionStorage.getItem("mm-works-view"); } catch {}
  if (saved) setView(saved);
  buttons.forEach((b) => b.addEventListener("click", () => glide(() => setView(b.dataset.view))));
}

// List view: the first page of the score follows the pointer (webassets 137). Mouse only.
if (matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const peek = document.createElement("div");
  peek.className = "peek";
  peek.setAttribute("aria-hidden", "true");
  document.body.append(peek);
  const imgs = new Map();
  let x = 0, y = 0, tx = 0, ty = 0, rot = 0, running = false, current = null;
  const loop = () => {
    const dx = tx - x;
    x += dx * 0.14;
    y += (ty - y) * 0.14;
    rot += (Math.max(-10, Math.min(10, dx * 0.06)) - rot) * 0.15;
    peek.style.transform = `translate(${x + 24}px, ${y - 120}px) rotate(${rot}deg)`;
    if (peek.classList.contains("is-on") || Math.abs(dx) > 0.5) requestAnimationFrame(loop);
    else running = false;
  };
  addEventListener("pointermove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    if (!running && peek.classList.contains("is-on")) { running = true; requestAnimationFrame(loop); }
  });
  for (const card of cards) {
    card.addEventListener("pointerenter", (e) => {
      if (list.dataset.view !== "list" || !card.dataset.peek) return;
      if (!peek.classList.contains("is-on")) { x = tx = e.clientX; y = ty = e.clientY; }
      let img = imgs.get(card);
      if (!img) {
        img = new Image();
        img.src = card.dataset.peek;
        img.alt = "";
        peek.append(img);
        imgs.set(card, img);
      }
      for (const other of imgs.values()) if (other !== img && other !== current) other.classList.remove("is-shown");
      peek.append(img);
      requestAnimationFrame(() => img.classList.add("is-shown"));
      current = img;
      peek.classList.add("is-on");
      if (!running) { running = true; requestAnimationFrame(loop); }
    });
  }
  list.addEventListener("pointerleave", () => {
    peek.classList.remove("is-on");
    for (const img of imgs.values()) img.classList.remove("is-shown");
    current = null;
  });
}

// Filters and sorting only show once there is something to choose between.
form.hidden = [...selects, sort].every((s) => s.closest(".field").hidden);
apply();
