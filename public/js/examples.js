// Package examples on /commissions. Each pricing card's "See an example" button (the whole card is
// clickable) opens a pop-up tour of a real site at that level: a browser-style window with a tab for
// each page. The pop-ups are the <dialog class="example"> blocks near the end of commissions.html.
// Esc, the close button, or a click outside the window closes it. Visitors never leave the page.

for (const button of document.querySelectorAll("[data-example]")) {
  const dialog = document.getElementById(button.dataset.example);
  if (!dialog || typeof dialog.showModal !== "function") continue;
  button.addEventListener("click", () => dialog.showModal());
}

for (const dialog of document.querySelectorAll("dialog.example")) {
  for (const close of dialog.querySelectorAll("[data-example-close]")) {
    close.addEventListener("click", () => dialog.close());
  }
  // The window has no padding of its own, so a click whose target is the dialog itself is on the backdrop.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Page tabs: click, or arrow keys / Home / End when a tab has focus.
  const tabs = [...dialog.querySelectorAll('[role="tab"]')];
  const address = dialog.querySelector("[data-example-address]");
  const select = (tab, focus) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    }
    document.getElementById(tab.getAttribute("aria-controls")).scrollTop = 0;
    if (address) address.textContent = tab.dataset.address;
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      select(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
}
