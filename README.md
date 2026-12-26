# Multihistory Science

An independent research collaboration on rewrite systems, hypergraphs, causality and emergent spacetime.

Website: https://multihistory.org/

## Development

Use Node.js 22.23.4 or newer. Run `npm ci` to install dependencies.

- `npm run dev` starts the local development server. Stop it with `npm run dev -- stop`.
- `npm run check:content` validates hyperseminar records, dated download names and copies at previously published URLs.
- `npm test` runs the validation tests.
- `npm run check:youtube` checks published recording metadata for hyperseminars #6 and later, using `YOUTUBE_API_KEY`.
- `npm run build` generates the site in `dist/`.
- `npm run preview` serves the last build locally. Stop it with `npm run preview -- stop`.

Pull requests run the content checks, validation tests, YouTube checks for additions and metadata changes, and build. Pushes to `main` run the content checks and build before deployment through GitHub Pages.

## Contributing

Read the [contributor guide](CONTRIBUTING.md) before editing the site.
