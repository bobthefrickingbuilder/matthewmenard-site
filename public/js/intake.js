// New-client form (/intake). Without JS it is one long form that posts normally.
// With JS: one step at a time with a progress bar, "Add another" rows for recordings and
// performances, answers saved in this browser (localStorage) as the client types,
// inline errors, and sending without a page reload.

const form = document.querySelector("[data-intake]");
const KEY = "intake-v1";

const REPEATERS = {
  recordings: {
    add: "Add a recording",
    noun: "Recording",
    fields: [
      { key: "title", label: "Title" },
      { key: "work", label: "Composer or work" },
      { key: "performers", label: "Performers" },
      { key: "where", label: "Link, or file name in your folder" },
    ],
  },
  performances: {
    add: "Add a performance",
    noun: "Performance",
    fields: [
      { key: "date", label: "Date", type: "date" },
      { key: "time", label: "Time", type: "time" },
      { key: "title", label: "Title or production" },
      { key: "venue", label: "Venue" },
      { key: "city", label: "City" },
      { key: "link", label: "Ticket or info link", type: "url" },
    ],
  },
};

if (form) {
  const steps = [...form.querySelectorAll(".intake__step")];
  const status = form.querySelector("[data-form-status]");
  const back = form.querySelector("[data-back]");
  const next = form.querySelector("[data-next]");
  const submit = form.querySelector("[data-submit]");
  const reset = form.querySelector("[data-reset]");
  const label = form.querySelector("[data-step-label]");
  const bar = form.querySelector("[data-progress-bar]");
  let current = 0;
  let rows = {}; // repeater name → array of { key: value }

  form.elements.t.value = Date.now();

  // ---- Errors (same markup and classes as js/form.js) ----------------------
  function setError(input, message) {
    const wrapper = input.closest(".field") || input.closest(".choice");
    const id = `${input.id || input.name}-error`;
    let error = document.getElementById(id);
    if (!message) {
      input.removeAttribute("aria-invalid");
      wrapper?.classList.remove("field--error");
      error?.remove();
      return;
    }
    if (!error) {
      error = document.createElement("p");
      error.className = "error-message";
      error.id = id;
      if (wrapper?.classList.contains("field")) wrapper.append(error);
      else (wrapper || input).after(error);
      if (input.id) input.setAttribute("aria-describedby", `${input.getAttribute("aria-describedby") || ""} ${id}`.trim());
    }
    error.textContent = message;
    input.setAttribute("aria-invalid", "true");
    wrapper?.classList.add("field--error");
  }

  function messageFor(input) {
    if (input.dataset.error) return input.dataset.error;
    const text = input.closest(".field, .choice")?.querySelector("label, legend")?.textContent || "This field";
    const name = text.replace(/\((required|optional|choose all that apply)\)/g, "").trim();
    if (input.validity.valueMissing) return input.type === "radio" ? `Choose an answer for “${name}”.` : `${name} is required.`;
    if (input.validity.typeMismatch && input.type === "email") return "Enter a full email address, like name@example.com.";
    if (input.validity.typeMismatch && input.type === "url") return "Paste the full link, starting with https://";
    if (input.validity.tooLong) return `${name} is too long.`;
    return input.validationMessage;
  }

  // Checks the named fields in one step (or the whole form). Returns the invalid inputs.
  function check(scope) {
    const seen = new Set();
    const invalid = [];
    for (const el of scope.querySelectorAll("input, textarea, select")) {
      if (!el.name || !el.willValidate || seen.has(el.name)) continue;
      if (el.type === "radio") seen.add(el.name);
      if (el.checkValidity()) setError(el, null);
      else {
        setError(el, messageFor(el));
        invalid.push(el);
      }
    }
    return invalid;
  }

  form.addEventListener("change", (event) => {
    const el = event.target;
    if (el.type === "radio" || el.type === "checkbox") {
      const first = form.querySelector(`[name="${el.name}"]`);
      if (first.getAttribute("aria-invalid") === "true" && first.checkValidity()) setError(first, null);
    }
  });
  form.addEventListener("input", (event) => {
    const el = event.target;
    if (el.getAttribute("aria-invalid") === "true" && el.checkValidity()) setError(el, null);
  });

  // ---- Steps ---------------------------------------------------------------
  function show(index, focus = true) {
    current = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach((step, i) => (step.hidden = i !== current));
    back.hidden = current === 0;
    next.hidden = current === steps.length - 1;
    submit.hidden = current !== steps.length - 1;
    label.textContent = `Step ${current + 1} of ${steps.length}: ${steps[current].dataset.step}`;
    bar.value = current + 1;
    bar.max = steps.length;
    bar.textContent = `${current + 1} of ${steps.length}`;
    if (focus) {
      steps[current].querySelector("legend").focus({ preventScroll: true });
      form.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }
    save();
  }

  for (const step of steps) step.querySelector("legend").tabIndex = -1;
  form.querySelector("[data-progress]").hidden = false;
  form.classList.add("intake--steps");

  next.addEventListener("click", () => {
    const invalid = check(steps[current]);
    if (invalid.length) {
      status.textContent = `${invalid.length} ${invalid.length === 1 ? "answer needs" : "answers need"} attention before the next step.`;
      invalid[0].focus();
      return;
    }
    status.textContent = "";
    show(current + 1);
  });
  back.addEventListener("click", () => {
    status.textContent = "";
    show(current - 1);
  });

  // ---- Show the phone field only when "Yes" is chosen ----------------------
  function reveals() {
    for (const target of form.querySelectorAll("[data-reveal-target]")) {
      const trigger = form.querySelector(`[data-reveal="${target.dataset.revealTarget}"]`);
      target.hidden = !trigger.checked;
    }
  }
  form.addEventListener("change", reveals);

  // ---- "Add another" rows --------------------------------------------------
  // The plain textarea stays the source of truth that gets sent; the rows write into it.
  function serialize(name) {
    const area = form.elements[name];
    const { fields } = REPEATERS[name];
    area.value = (rows[name] || [])
      .map((row) => fields.map((f) => (row[f.key] || "").trim()).filter(Boolean).join(" · "))
      .filter(Boolean)
      .join("\n");
  }

  function renderRepeater(name) {
    const config = REPEATERS[name];
    const box = form.querySelector(`[data-repeater="${name}"]`);
    let list = box.querySelector(".repeater__list");
    if (!list) {
      list = document.createElement("ol");
      list.className = "repeater__list";
      list.setAttribute("role", "list");
      const add = document.createElement("button");
      add.type = "button";
      add.className = "button repeater__add";
      add.textContent = `+ ${config.add}`;
      add.addEventListener("click", () => {
        rows[name].push({});
        renderRepeater(name);
        list.lastElementChild?.querySelector("input")?.focus();
        save();
      });
      box.querySelector("textarea").hidden = true;
      box.querySelector(".hint").textContent = "";
      box.querySelector("label").removeAttribute("for");
      box.append(list, add);
    }
    list.replaceChildren(
      ...rows[name].map((row, index) => {
        const item = document.createElement("li");
        item.className = "repeater__row";
        const head = document.createElement("div");
        head.className = "repeater__head";
        const title = document.createElement("p");
        title.className = "repeater__title";
        title.textContent = `${config.noun} ${index + 1}`;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "repeater__remove";
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", `Remove ${config.noun.toLowerCase()} ${index + 1}`);
        remove.addEventListener("click", () => {
          rows[name].splice(index, 1);
          renderRepeater(name);
          serialize(name);
          save();
          box.querySelector(".repeater__add").focus();
        });
        head.append(title, remove);
        const grid = document.createElement("div");
        grid.className = "repeater__fields";
        for (const field of config.fields) {
          const id = `r-${name}-${index}-${field.key}`;
          const wrap = document.createElement("div");
          wrap.className = "field";
          const lab = document.createElement("label");
          lab.htmlFor = id;
          lab.textContent = field.label;
          const input = document.createElement("input");
          input.className = "input";
          input.id = id;
          input.type = field.type || "text";
          input.maxLength = 500;
          input.value = row[field.key] || "";
          input.addEventListener("input", () => {
            row[field.key] = input.value;
            serialize(name);
            save();
          });
          wrap.append(lab, input);
          grid.append(wrap);
        }
        item.append(head, grid);
        return item;
      }),
    );
  }

  // ---- Save and restore in this browser ------------------------------------
  function save() {
    const values = {};
    for (const el of form.elements) {
      if (!el.name || ["t", "website"].includes(el.name)) continue;
      if (el.type === "radio" || el.type === "checkbox") {
        if (el.checked) (values[el.name] ||= []).push(el.value);
      } else values[el.name] = el.value;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify({ values, rows, step: current }));
      reset.hidden = false;
    } catch {
      // Private browsing or storage full: the form still works, it just won't be remembered.
    }
  }

  function restore() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || "null");
    } catch {
      saved = null;
    }
    rows = saved?.rows || {};
    for (const name of Object.keys(REPEATERS)) {
      rows[name] ||= [];
      if (!rows[name].length) rows[name].push({});
    }
    if (saved?.values) {
      for (const el of form.elements) {
        if (!el.name || !(el.name in saved.values)) continue;
        const value = saved.values[el.name];
        if (el.type === "radio" || el.type === "checkbox") el.checked = [].concat(value).includes(el.value);
        else el.value = value;
      }
      reset.hidden = false;
      status.textContent = "Your saved answers are back. Carry on where you left off.";
    }
    return saved?.step || 0;
  }

  form.addEventListener("input", save);
  form.addEventListener("change", save);

  reset.addEventListener("click", () => {
    if (!confirm("Clear all your answers on this device and start over?")) return;
    localStorage.removeItem(KEY);
    location.reload();
  });

  // ---- Send ----------------------------------------------------------------
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    for (const name of Object.keys(REPEATERS)) {
      if (form.querySelector(`[data-repeater="${name}"] .repeater__list`)) serialize(name);
    }

    for (const [i, step] of steps.entries()) {
      const invalid = check(step);
      if (invalid.length) {
        show(i, false);
        status.textContent = `${invalid.length} ${invalid.length === 1 ? "answer needs" : "answers need"} attention in step ${i + 1}.`;
        invalid[0].focus();
        return;
      }
    }

    submit.disabled = true;
    back.disabled = true;
    status.textContent = "Sending…";
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        const named = Object.entries(data.errors || {}).filter(([name]) => form.elements[name]);
        for (const [name, message] of named) {
          const el = form.elements[name] instanceof RadioNodeList ? form.elements[name][0] : form.elements[name];
          setError(el, message);
        }
        if (named.length) {
          const first = form.elements[named[0][0]];
          const el = first instanceof RadioNodeList ? first[0] : first;
          show(steps.indexOf(el.closest(".intake__step")), false);
          el.focus();
        }
        throw new Error(data.message || data.errors?.form || (named.length ? "Check the highlighted answers." : "The form could not be sent."));
      }
      localStorage.removeItem(KEY);
      const done = document.createElement("div");
      done.className = "status status--success";
      done.tabIndex = -1;
      done.textContent = "Thank you. Matthew has your details and will reply by email. A confirmation is on its way to your inbox.";
      form.replaceWith(done);
      done.focus();
    } catch (error) {
      status.textContent = `${error.message} Your answers are still saved here. You can also email mmenardproduction@gmail.com.`;
      submit.disabled = false;
      back.disabled = false;
    }
  });

  // ---- Start ---------------------------------------------------------------
  const startStep = restore();
  for (const name of Object.keys(REPEATERS)) {
    // Text typed into the plain box before (no rows saved yet) is kept as is.
    if (!form.elements[name].value || rows[name].some((r) => Object.keys(r).length)) {
      renderRepeater(name);
      serialize(name);
    }
  }
  reveals();
  show(startStep, false);
}
