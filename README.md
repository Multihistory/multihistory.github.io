# Multihistory Science

An independent research collaboration on rewrite systems, hypergraphs, causality and emergent spacetime.

Website: https://multihistory.org/

## Development

Use Node.js 22.23.4 or newer. Run `npm ci` to install dependencies.

- `npm run dev` starts the local development server. Stop it with `npm run dev -- stop`.
- `npm run build` generates the site in `dist/`.
- `npm run preview` serves the last build locally. Stop it with `npm run preview -- stop`.

Content lives in `src/data/`. Read [AGENTS.md](AGENTS.md) before editing.
Pushes to `main` deploy through GitHub Pages.
