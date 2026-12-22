# Home relaunch 2026-12: type hero, new menu, reference panels

Basis: Phil's draft `utxo-hero-mit-logos.html` (Desktop, 2026-12-21) plus the reference panels approved in the
artifact "Hero mit Referenz-Tafeln" (2026-12-22). Decisions by Phil on 2026-12-22:

- The new menu (sheet with two views, menu and contact; slim bar after scrolling) applies to every page.
- The closing stage looks like the hero: dark green stage, large light title whose weight follows the cursor, two buttons.
- The WebGL wordmark scene is removed (`src/scene/`, `three`); the share images are rendered from the new hero.
- References: Sokosumi leads as a wide panel with a product screenshot, Masumi (grey, wordmark watermark) and
  NMKR (light) follow; the hero logo line links to them. Serviceplan stays as a Sokosumi client logo
  (partnership may end: remove it from `content/sokosumi-clients.json` and the hero list then).

## Structure

| Part | Files | Notes |
|---|---|---|
| Type hero | `components/Hero.astro`, `page/weight.js` | headline lines from `t.hero.lines` (`|` = phone-only break); letters as spans, weight 200 to 800 per letter from a slow diagonal pulse and the cursor; static in reduced motion and lite mode |
| Logo line | `components/Hero.astro`, `content/hero-clients.json` | names resolved against `sokosumi-clients.json` and `nmkr-clients.json`; the next logo clings to the right edge before it moves with the line; links to `#referenzen` |
| Menu | `components/Nav.astro`, `page/sheet.js` | one sheet, views `menu` and `contact`, modes `hero` (over the headline, desktop home) and `screen` (fixed); bar appears when the page head is under 12 % visible; replaces `Panels.astro` and `page/disclosure.js` |
| Page head (subpages) | `components/Header.astro` | logo, language, Menü, Kontakt; the same toggles as the hero |
| Overview | `components/Overview.astro` | statement (`t.header.subline`) and the service rows |
| References | `components/References.astro` | data from `t.references.rows` (new keys `feature`, `since`, `shot`) |
| Closing | `components/Closing.astro` | dark stage, title lines `t.closing.lines` with the weight effect, two buttons; same on service pages |
| Lite mode | `page/lite.js`, `styles/base.css` | software rendering probe moved out of the removed scene; phones keep `.is-lite` from `Base.astro` |
| Share images | `pages/dev/og.astro`, `scripts/og.py` | static type hero |

## Checks

`python3 scripts/i18n-parity.py`, `npx astro build`, browser check at 1440, 1100, 390 px (DE and EN),
keyboard (Tab, Escape, focus trap in the full-screen sheet), reduced motion.
