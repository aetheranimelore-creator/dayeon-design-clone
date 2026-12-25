# dayeon.design — static clone

A full, same-to-same mirror of **[dayeon.design](https://dayeon.design/)** — the portfolio of Dayeon Choi, a Product Designer at Wiretap based in Auckland, New Zealand.

Every page, interaction script, stylesheet, font, image and video from the live site is downloaded locally, so the clone runs completely offline (no dependency on the original host). The only edits to the original files are:

- **Inter Tight** (Google Fonts) is self-hosted in `fonts/inter-tight/` and wired in via `fonts/inter-tight.css`, so the site does not call `fonts.googleapis.com` at runtime.
- A tiny zero-dependency Node server (`server.mjs`) is added so `pnpm start` / `node server.mjs` serves the site locally (and GitHub Pages / any static host works too).

## Run

```bash
node server.mjs          # http://localhost:3000
# or
pnpm start               # same thing
PORT=8080 node server.mjs
```

No install or build step is needed — Node 18+ is the only requirement.

## Pages (same URLs as the original)

| File | What's in it |
|---|---|
| `index.html` | Home — sky backdrop, pixel-dust cursor trail + fluid canvas, 3D doll face with tracking eyes / smile & pout mouth swaps, "Hello, my name is Dayeon" typewriter intro, six randomly scattered project icons that burst out after a `loading 0% → 100% → welcome!` bubble |
| `about.html` | About — full bio, "My experience" and "My skills" panels (Figma, Framer, Illustrator, Photoshop, Notion, ChatGPT, Claude…), downloadable résumé |
| `works.html` | Works — six project cards: 201 studio, Total, Parkinson & Bouskill, Renoir, kirri, Badger |
| `works/201-studio.html` | Case study — 201 studio (UI Design) |
| `works/total.html` | Case study — Total Mortgages (Product Design) |
| `works/parkinson-bouskill.html` | Case study — Parkinson & Bouskill (Product Design) |
| `works/renoir.html` | Case study — Renoir (Product Design) |
| `works/kirri.html` | Case study — kirri (UI Design) |
| `works/badger.html` | Case study — Badger (UX Design) |
| `contact.html` | Contact — iMessage-style chat thread that sends via FormSubmit, plus direct email/SMS links |

## Interactions kept from the original `js/main.js`

- In-place page router: side-push transitions between main pages, push-up into case studies, shared-element "head glide", real URLs + browser back/forward.
- Lenis smooth scrolling (`js/lenis.min.js`) inside each page's scroller, eased tab snaps in case studies, reveal-on-scroll, scroll-spy section tabs.
- Case-study videos lazy-load and play only while visible.
- Live Auckland clock in the top bar, hover word-roll nav pills, glass top bar on scroll, mobile burger menu.
- Contact thread: mailbox-style typing conversation with timestamps, email detection, auto-growing composer, Enter to send.

## Structure

```
dayeon-design-clone/
├── index.html, about.html, works.html, contact.html
├── works/                  # six case-study pages
├── css/style.css           # original stylesheet (41 KB)
├── js/main.js              # original interactions (52 KB)
├── js/lenis.min.js         # original smooth-scroll library
├── fonts/                  # original Test Die Grotesk woff2 + self-hosted Inter Tight
├── images/                 # logos, face parts, works covers, case-study stills & mp4s, icons
├── files/Dayeon-Choi-Resume.pdf
├── server.mjs              # zero-dependency static server (Range support for video/PDF, clean URLs)
├── package.json
└── README.md
```

## Server behaviour (`server.mjs`)

- Serves the repo root as static files with correct MIME types (`webp`, `mp4`, `woff2`, `pdf`…).
- Byte-range requests (`206 Partial Content`) so `<video>` seeking works on mobile/Safari.
- `ETag` / `304`, `HEAD`, path-traversal guard.
- Clean URLs: `/about` and `/works/kirri` work in addition to `.html` paths; `/works/` resolves to `works.html`.
- Unknown paths return `404` with the home page as body (same as a single-page fallback).

## Rights & notes

- All design, copy, imagery, videos, fonts and the résumé are **© Dayeon Choi** (dayeon.design / Wiretap) and are mirrored here only for personal, educational review. Do not republish this as your own portfolio — replace the content first.
- The contact form posts to FormSubmit's endpoint for the original owner's address (`dyc713@gmail.com`), exactly as the live site does. Swap `ENDPOINT` in `js/main.js` (and the `mailto:`/`sms:` links) if you fork this for yourself.
- Project links on case-study pages (201studio.co, berenoir.com) still point to the real client sites.
- Deploy: any static host works as-is (GitHub Pages, Netlify, Vercel, Cloudflare Pages). On GitHub Pages the project-site subpath works because every link is relative.
