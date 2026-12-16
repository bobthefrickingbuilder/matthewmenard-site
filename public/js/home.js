// Home. The hero name and photo drift apart as the page scrolls away from them (CSS scroll-driven
// animation in home.css where supported). Here: the scroll cue hides once the visitor has scrolled.
const cue = document.querySelector(".hero__scroll");
if (cue) {
  const onScroll = () => cue.classList.toggle("is-gone", scrollY > 60);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}
