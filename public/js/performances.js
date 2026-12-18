// Renders upcoming performances from /data/performances.js into [data-performances] lists.
// With nothing upcoming, the list keeps the note written in the page (an .events__empty-row).
// data-limit caps the count.

import performances from "/data/performances.js";

const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
const upcoming = performances
  .filter((p) => p.date >= today)
  .sort((a, b) => a.date.localeCompare(b.date));

const day = new Intl.DateTimeFormat("en-CA", { day: "numeric" });
const month = new Intl.DateTimeFormat("en-CA", { month: "short", year: "numeric" });

for (const list of document.querySelectorAll("[data-performances]")) {
  const items = upcoming.slice(0, Number(list.dataset.limit) || undefined);
  if (!items.length) continue;
  list.replaceChildren(
    ...items.map((p, i) => {
      const date = new Date(`${p.date}T12:00:00`);
      const li = document.createElement("li");
      li.style.setProperty("--i", i);
      const time = document.createElement("time");
      time.dateTime = p.date;
      const d = document.createElement("span");
      d.className = "events__day";
      d.textContent = day.format(date);
      time.append(d, document.createTextNode(month.format(date)));
      const body = document.createElement("div");
      const title = document.createElement(p.url ? "a" : "strong");
      title.textContent = p.title;
      if (p.url) {
        title.href = p.url;
        title.target = "_blank";
        title.rel = "noopener";
        const arrow = document.createElement("span");
        arrow.className = "events__arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "↗";
        title.append(arrow);
      }
      body.append(title);
      const detail = [p.ensemble, p.venue].filter(Boolean).join(" · ");
      if (detail) {
        const meta = document.createElement("p");
        meta.className = "meta";
        meta.textContent = detail;
        body.append(meta);
      }
      li.append(time, body);
      return li;
    })
  );
}
