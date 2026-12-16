// Full-screen menu: opens as a circle growing from the Menu button, links rise in one by one.
// Focus trap, Escape, scroll lock. Without JS the header nav stays visible and wraps.
// Also loads the site-wide motion layer.
import "/js/motion.js";

const toggle = document.querySelector("[data-menu-open]");
const menu = document.getElementById("mobile-menu");

if (toggle && menu) {
  const closeButton = menu.querySelector("[data-menu-close]");
  const focusable = () => menu.querySelectorAll("a[href], button:not([disabled])");
  menu.querySelectorAll(".mobile-menu__list li").forEach((li, i) => li.style.setProperty("--i", i));
  const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function open() {
    menu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
    toggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("mm:menu", { detail: true }));
    closeButton.focus();
    document.addEventListener("keydown", onKeydown);
  }

  function close() {
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    window.dispatchEvent(new CustomEvent("mm:menu", { detail: false }));
    document.removeEventListener("keydown", onKeydown);
    toggle.focus();
    setTimeout(() => (menu.hidden = true), quick ? 0 : 700);
  }

  function onKeydown(event) {
    if (event.key === "Escape") {
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusable();
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  toggle.addEventListener("click", open);
  closeButton.addEventListener("click", close);
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) close();
  });
}
