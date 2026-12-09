# House of Berunda: houseofberunda.com

Redesign of the House of Berunda site. Static HTML/CSS/JS, no framework.

- `src/pages/*.html`: page bodies, each with a `<!--meta {...} -->` header (title, description, nav)
- `src/partials/`: shared head, masthead and colophon
- `src/assets/`: CSS, JS, images, and vendored Lenis (smooth scroll)
- `node build.mjs` writes `dist/`; `node serve.mjs` previews it at http://localhost:8795 with clean URLs

Deploy: Vercel (`vercel.json`: build `node build.mjs`, output `dist`, cleanUrls).

Design (v2, "monograph"): vellum and ink, Libre Caslon, oxblood used sparingly; real photography (directors, Maharaja portraits, estates) shown as captioned plates on an editorial 12-column grid. Motion: pictures are unveiled as they scroll in, heading lines rise, a rooms index on Home with a pointer-following preview, a family line that draws on Heritage, slow parallax on full-bleed bands, Lenis smooth scroll. Honours `prefers-reduced-motion`; every page reads fully without JavaScript.
