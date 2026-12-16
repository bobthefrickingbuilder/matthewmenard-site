# Site rebuild brief (2026-12-16)

Full visual and structural rebuild. Wiring stays untouched: `api/`, `lib/`, `private-*`, `vercel.json`, every existing URL, form field names, buy-box hooks, Stripe return pages.

## Priorities (never shown as wording on the site)

1. Singer (bass): oratorio and concert soloist, opera, art song and recitals, church and events.
2. Composer (choral and sacred).
3. Conductor and teacher (secondary, not tied to the identity).
4. Websites (side business).

One-line identity: **singer and composer**.
Main actions on Home: **book Matthew to sing** and **buy a score**.

## Structure

| Menu | Page | Notes |
|---|---|---|
| Singing | `/singing` (new) | Voice, repertoire list, past performances, media slot (hidden until recordings exist), booking button. Placeholders for repertoire and history. |
| Compositions | `/compositions` | The store. One link (the duplicate "Store" link goes). Grid view and list view, filter by voicing. |
| Teaching | `/teaching` | Bigger: the textbook treated as a product with its own landing feel. A smaller conducting section lives here or on About. |
| Websites | `/commissions` | Full rebuild of the page. Same content, organized and much less wordy. Keep it liftable into its own site later. |
| About | `/about` | Bio, roles, ensembles, photos. |
| Contact | `/contact` | Adds a booking topic. |

Upcoming performances: prominent on Home.

## Design profile

- Mood: professional but unique; strong, calm, clear, concise.
- Light pages with dark feature bands (hero, performances, footer).
- Type: Garamond (EB Garamond, self-hosted) for display; a clean sans for small UI text if needed.
- Mark: keep the bass clef.
- Colour: fifteen schemes were reviewed (three originals, plus three arrangements of each of four owner palettes). Chosen: Black & Molten, with true Molten Orange buttons and black labels.
  1. Ink and Ivory: ivory ground, near-black ink, oxblood accent.
  2. Midnight and Brass: deep navy bands, warm white, brass accent.
  3. Forest and Bone: deep green bands, bone white, copper accent.
- Copy voice: third-person bio; first person on Contact, Teaching and booking.
- Photos: current set for now; a new professional headshot will be swapped in later.

## Motion (lively, picked from the webassets library)

- Cross-page view transitions (141)
- Smart header that hides when scrolling down (153) and a scroll progress line (002)
- Reveal on scroll (001), progressive: content is visible without JS
- Blur-in words for page headings (049)
- Clip-path image reveals (008)
- Staff lines drawn with an SVG path (015), the signature divider
- Ensembles marquee (011)
- Magnetic buttons (057) and glow-border cards (068) for scores
- Hover image list for the compositions list view (137)
- Masonry filter for the catalogue (126)
- View-transition lightbox for photos and score pages (130)
- Animated FAQ (244) and a timeline for performance history (023)
- Everything is off when reduced motion is on.

## Review process

Build everything on the branch with the three schemes switchable, then go through the site page by page.
