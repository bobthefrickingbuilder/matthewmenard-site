import { runIntro } from "/js/intro.js";
import "/js/performances.js";

runIntro();

// Photo strip arrows. Without JS the strip still scrolls sideways by touch, trackpad, or keyboard.
const strip = document.querySelector(".strip");
const buttons = [...document.querySelectorAll("[data-strip]")];
if (strip && buttons.length) {
  const update = () => {
    const max = strip.scrollWidth - strip.clientWidth - 2;
    buttons[0].disabled = strip.scrollLeft <= 2;
    buttons[1].disabled = strip.scrollLeft >= max;
  };
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener("click", () => {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      strip.scrollBy({ left: Number(button.dataset.strip) * strip.clientWidth * 0.8, behavior: reduced ? "auto" : "smooth" });
    });
  }
  strip.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

// With a mouse, the strip can also be dragged sideways. Snapping is paused while dragging
// and comes back on release, so it settles on the nearest photo.
if (strip) {
  let startX = 0, startScroll = 0, dragging = false, moved = false;
  strip.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startScroll = strip.scrollLeft;
  });
  addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 4) {
      moved = true;
      strip.classList.add("is-dragging");
    }
    if (moved) strip.scrollLeft = startScroll - dx;
  });
  addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    strip.classList.remove("is-dragging");
  });
  // A drag never counts as a click on a photo.
  strip.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  strip.addEventListener("dragstart", (e) => e.preventDefault());
}

// Hero photo: ink-shaped holes open in the paper over it, one after another, until the
// photo shows in full; then the paper is removed. Waits for the intro when it plays.
// With reduced motion the paper is never drawn (home.css), so the photo shows at once.
const ink = document.querySelector("[data-ink]");
if (ink) {
  const drops = [...ink.querySelectorAll("circle")];
  const run = () => {
    const start = performance.now();
    const GROW = 2000;
    const STAGGER = 260;
    const step = (now) => {
      let done = true;
      drops.forEach((drop, i) => {
        const t = Math.min(1, Math.max(0, (now - start - i * STAGGER) / GROW));
        if (t < 1) done = false;
        drop.setAttribute("r", (1 - (1 - t) ** 3) * 120);
      });
      if (done) ink.remove();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const root = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) ink.remove();
  else if (!root.classList.contains("intro-on")) setTimeout(run, 350);
  else {
    const watch = new MutationObserver(() => {
      if (root.classList.contains("intro-on")) return;
      watch.disconnect();
      setTimeout(run, 200);
    });
    watch.observe(root, { attributes: true, attributeFilter: ["class"] });
  }
}

// Scroll button: glides to the section under the hero, and fades out once the page
// has been scrolled a little (back again at the top).
const next = document.querySelector("[data-hero-next]");
if (next) {
  next.addEventListener("click", (event) => {
    event.preventDefault();
    // Measured from the hero's bottom edge: the next section may still be mid-reveal
    // (shifted down), which would make it land short.
    const end = next.closest(".hero").getBoundingClientRect().bottom + scrollY;
    const header = document.querySelector(".site-header")?.offsetHeight || 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: end - header, behavior: still ? "auto" : "smooth" });
  });
  const update = () => next.classList.toggle("is-gone", scrollY > 80);
  addEventListener("scroll", update, { passive: true });
  update();
}
