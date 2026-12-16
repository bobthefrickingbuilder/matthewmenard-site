// About photos: a lightbox (webassets 130). The photo grows out of its place in the grid with
// a view transition; arrows and the arrow keys step through, Escape or a click outside closes.
// Without JS the buttons do nothing and the grid is just a grid.

const grid = document.querySelector("[data-lightbox]");

if (grid && typeof HTMLDialogElement === "function") {
  const items = [...grid.querySelectorAll("[data-full]")];
  const dialog = document.createElement("dialog");
  dialog.className = "lightbox";
  dialog.setAttribute("aria-label", "Photo");
  dialog.innerHTML = `
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="lightbox__close" type="button" aria-label="Close">✕</button>
    <button class="lightbox__nav lightbox__nav--prev" type="button" aria-label="Previous photo">←</button>
    <button class="lightbox__nav lightbox__nav--next" type="button" aria-label="Next photo">→</button>`;
  document.body.append(dialog);
  const img = dialog.querySelector("img");
  const caption = dialog.querySelector("figcaption");
  const smooth = document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const thumb = items[index].querySelector("img");
    img.src = items[index].dataset.full;
    img.alt = thumb.alt;
    caption.textContent = thumb.alt;
  };

  const open = (i) => {
    const thumb = items[i].querySelector("img");
    const go = () => {
      thumb.style.viewTransitionName = "";
      show(i);
      img.style.viewTransitionName = "lightbox";
      dialog.showModal();
    };
    if (!smooth) return go();
    thumb.style.viewTransitionName = "lightbox";
    document.startViewTransition(go);
  };

  const close = () => {
    const thumb = items[index].querySelector("img");
    if (!smooth) return dialog.close();
    const t = document.startViewTransition(() => {
      dialog.close();
      img.style.viewTransitionName = "";
      thumb.style.viewTransitionName = "lightbox";
    });
    t.finished.finally(() => (thumb.style.viewTransitionName = ""));
  };

  items.forEach((item, i) => item.addEventListener("click", () => open(i)));
  dialog.querySelector(".lightbox__close").addEventListener("click", close);
  dialog.querySelector(".lightbox__nav--prev").addEventListener("click", () => show(index - 1));
  dialog.querySelector(".lightbox__nav--next").addEventListener("click", () => show(index + 1));
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
}
