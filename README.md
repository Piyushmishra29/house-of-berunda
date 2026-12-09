# House of Berunda: houseofberunda.com

Redesign of the House of Berunda site. Static HTML/CSS/JS, no framework.

- `src/pages/*.html`: page bodies, each with a `<!--meta {...} -->` header (title, description, nav)
- `src/partials/`: shared head, masthead and colophon
- `src/assets/`: CSS, JS, images, and vendored Lenis (smooth scroll)
- `node build.mjs` writes `dist/`; `node serve.mjs` previews it at http://localhost:8795 with clean URLs

Deploy: Vercel (`vercel.json`: build `node build.mjs`, output `dist`, cleanUrls).

Design: lacquer, Mysore silk, gilt, jasmine and sandalwood (taken from the club's presentation cases); Libre Caslon. Motion: an opera curtain parts on the first home visit each session, gilt sheen on the crest, a lineage thread that draws as you scroll Heritage, club cards that tilt under the mouse, parallax inside arch frames. Honours `prefers-reduced-motion`, and every page reads fully without JavaScript.
