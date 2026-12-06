// New-client form (/intake): checks the answers and emails them to Matthew, grouped by section,
// with Reply-To set to the client. Files are not uploaded here: the client shares a folder link.
const { validate, spamReason, respond } = require("../lib/forms");
const { sendMail, addresses } = require("../lib/mail");

// Options must match public/intake.html exactly.
const PACKAGES = ["Artist Bio", "Portfolio", "Studio", "Not sure yet"];
const YES_NO = ["Yes", "No"];
const SELL = ["Yes", "No", "Maybe later"];
const THEMES = ["Light", "Dark", "No preference"];
const CONTENTS = ["CV or résumé", "Photos", "Recordings", "Logo or graphics", "Other"];
const PAGES = ["Home", "About", "Events", "Photos", "Listen", "Works", "Teaching", "Contact", "Not sure"];

const SCHEMA = {
  // 1. About you
  name: { label: "Name", required: true, max: 120 },
  role: { label: "Role line", required: true, max: 160 },
  email: { label: "Email", type: "email", required: true, max: 200 },
  city: { label: "City", required: true, max: 120 },
  inbox: { label: "Contact-form inbox", type: "email", max: 200 },
  package: { label: "Package", type: "select", options: PACKAGES, required: true },
  phonePublish: { label: "Show a phone number", type: "select", options: YES_NO, required: true },
  phone: { label: "Phone number", max: 40 },
  launch: { label: "Launch date", max: 200 },
  // 2. Your story
  bio: { label: "Bio", max: 6000 },
  highlight: { label: "What visitors should know", max: 2000 },
  avoid: { label: "Do not mention", max: 2000 },
  press: { label: "Press quotes", max: 3000 },
  // 3. Files
  folder: { label: "Shared folder link", required: true, max: 1000 },
  contents: { label: "Folder contents", type: "multi", options: CONTENTS },
  credits: { label: "Photographers", required: true, max: 3000 },
  favourite: { label: "Favourite photo", max: 500 },
  recordings: { label: "Recordings", max: 4000 },
  // 4. Dates and links
  performances: { label: "Performances", max: 6000 },
  instagram: { label: "Instagram", max: 300 },
  facebook: { label: "Facebook", max: 300 },
  youtube: { label: "YouTube", max: 300 },
  spotify: { label: "Spotify or Apple Music", max: 300 },
  links: { label: "Other links", max: 3000 },
  // 5. Look and feel
  words: { label: "Three words", required: true, max: 200 },
  theme: { label: "Light or dark", type: "select", options: THEMES },
  pages: { label: "Pages", type: "multi", options: PAGES },
  sites: { label: "Websites you like", max: 2000 },
  colours: { label: "Colours", max: 300 },
  // 6. Extras and privacy
  sell: { label: "Selling anything", type: "select", options: SELL },
  group: { label: "Site for a group", type: "select", options: YES_NO },
  domain: { label: "Domain", max: 300 },
  private: { label: "Never publish", max: 2000 },
  consent: { label: "Consent", type: "checkbox", required: true },
};

const SECTIONS = [
  ["1. About you", ["name", "role", "email", "city", "inbox", "package", "phonePublish", "phone", "launch"]],
  ["2. Your story", ["bio", "highlight", "avoid", "press"]],
  ["3. Files", ["folder", "contents", "credits", "favourite", "recordings"]],
  ["4. Dates and links", ["performances", "instagram", "facebook", "youtube", "spotify", "links"]],
  ["5. Look and feel", ["words", "theme", "pages", "sites", "colours"]],
  ["6. Extras and privacy", ["sell", "group", "domain", "private"]],
];

const FALLBACK = "Email mmenardproduction@gmail.com instead.";

function format(data) {
  return SECTIONS.map(([title, fields]) => {
    const lines = fields.map((name) => {
      const value = Array.isArray(data[name]) ? data[name].join(", ") : data[name];
      if (!value) return `${SCHEMA[name].label}: -`;
      return value.includes("\n")
        ? `${SCHEMA[name].label}:\n${value.split("\n").map((l) => `  ${l}`).join("\n")}`
        : `${SCHEMA[name].label}: ${value}`;
    });
    return `${title.toUpperCase()}\n${lines.join("\n")}`;
  }).join("\n\n");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { data, errors } = validate(req.body, SCHEMA);
  if (data && data.folder && !/^https?:\/\/\S+$/i.test(data.folder)) {
    errors.folder = "Paste the full link to your folder, starting with https://";
  }
  if (Object.keys(errors).length) return respond(req, res, { ok: false, errors });

  // Pretend success to bots so they do not retry.
  const spam = spamReason(req, req.body);
  if (spam === "rate limit") return respond(req, res, { ok: false, status: 429, message: `Too many requests from this connection. Try again in a few minutes, or ${FALLBACK.toLowerCase()}` });
  if (spam) return respond(req, res, { ok: true, redirect: "/request-sent" });

  const { to, from } = addresses();
  if (process.env.VERCEL_ENV === "production" && (!to || !from)) {
    console.error("intake: mail addresses not configured");
    return respond(req, res, { ok: false, status: 500, message: `The form is not set up yet. ${FALLBACK}` });
  }

  const flags = [
    data.sell === "Yes" ? "Wants to sell something: follow up." : "",
    data.group === "Yes" ? "Site is for a group: follow up." : "",
  ].filter(Boolean);

  try {
    await sendMail({
      to,
      from,
      replyTo: data.email,
      subject: `New client details: ${data.name} (${data.role})`,
      text: `${flags.length ? `${flags.join("\n")}\n\n` : ""}Files: ${data.folder}\n\n${format(data)}\n\n—\nSent from the new-client form on matthewmenardmusic.com/intake`,
    });
  } catch (error) {
    console.error("intake", error.message);
    return respond(req, res, { ok: false, status: 502, message: `The form could not be sent. Try again, or ${FALLBACK.toLowerCase()}` });
  }

  // Confirmation to the client. Fixed wording only: nothing they typed is echoed back,
  // so the form cannot be used to send someone else arbitrary text.
  try {
    await sendMail({
      to: data.email,
      from,
      replyTo: to,
      subject: "Matthew has your website details",
      text: "Hello,\n\nThank you for sending your details for your new website. Matthew Menard received them and will reply by email, usually within a few days.\n\nIf you think of anything else, or your files change, reply to this email.\n\nIf you did not fill in this form, you can ignore this message.\n\n—\nmatthewmenardmusic.com",
    });
  } catch (error) {
    // Matthew already has the details; a failed confirmation should not show as a failure.
    console.error("intake confirmation", error.message);
  }

  return respond(req, res, { ok: true, redirect: "/request-sent" });
};
