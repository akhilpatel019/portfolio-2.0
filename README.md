# Portfolio 2.0 — Akhil Patel

A complete rebuild of [akhil-patel.netlify.app](https://akhil-patel.netlify.app/) —
dark, bold, and 3D. Built with **Vite**, **Three.js** and **GSAP**.

## Stack

| Layer | Choice |
|---|---|
| Build tool | [Vite](https://vitejs.dev) |
| 3D hero scene | [Three.js](https://threejs.org) — lazy-loaded, mouse parallax + scroll camera dive + click pulse |
| Motion & reveals | [GSAP](https://gsap.com) + ScrollTrigger · ScrollSmoother · SplitText |
| Interactions | custom cursor, magnetic buttons, 3D tilt cards, velocity-reactive marquee, floating work previews |
| Fonts | Space Grotesk · Inter · JetBrains Mono (Google Fonts) |

## Sections

1. **Hero** — WebGL scene (wireframe icosahedron core, satellite solids, particle field) behind oversized typography with a rotating role line
2. **Marquee** — infinite skills ticker
3. **About** — refreshed copy, four pillar cards, animated stat counters
4. **Skills** — 12 cards tagged Core / CMS / E-commerce / Learning
5. **Journey** — experience & education timeline
6. **Work** — 7 client projects with links
7. **Contact** — email, phone, GitHub, resume

## Performance & accessibility notes

- Three.js is split into its own chunk and loaded dynamically, so the page shell paints first
- The render loop pauses when the hero scrolls out of view (`IntersectionObserver`)
- `prefers-reduced-motion` disables the preloader, marquee, parallax and reveals
- Canvas is hidden and CSS gradients take over if WebGL is unavailable
- Semantic HTML, skip link, focus styles, JSON-LD person schema

## Commands

```bash
npm install     # install deps
npm run dev     # dev server (http://localhost:5173)
npm run build   # production build → dist/
npm run preview # preview the production build
```

## Deploy (Netlify)

The repo ships with `netlify.toml`, so a **git-connected deploy just works**:

1. Netlify → *Add new site* → *Import an existing project* → pick this GitHub repo
2. Netlify auto-reads `netlify.toml`: build command `npm run build`, publish dir `dist`
3. Deploy — done

> ⚠️ Do **not** drag-and-drop the repo root into Netlify Drop — that publishes the
> raw source (unstyled HTML). If you prefer drag-and-drop, run `npm run build`
> locally first, then drop the generated **`dist/`** folder.

