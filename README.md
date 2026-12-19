# Multihistory Science

An independent research collaboration on rewrite systems, hypergraphs, causality and emergent spacetime.

Website: https://multihistory.org/

## Development

Use Node.js 22.23.4 or newer. Run `npm ci` to install dependencies.

- `npm run dev` starts the local development server. Stop it with `npm run dev -- stop`.
- `npm run check:content` validates hyperseminar records and their material paths.
- `npm run build` generates the site in `dist/`.
- `npm run preview` serves the last build locally. Stop it with `npm run preview -- stop`.

Pull requests run the content checks and build. Pushes to `main` run the same checks before deployment through GitHub Pages.

## Contributing

Read the [contributor guide](CONTRIBUTING.md) before editing the site.
