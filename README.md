# Multihistory Science

An independent research collaboration on rewrite systems, hypergraphs, causality and emergent spacetime.

Website: https://multihistory.org/

## Development

Use Node.js 22.23.4 or newer. Run `npm ci` to install dependencies.

- `npm run dev` starts the local development server. Stop it with `npm run dev -- stop`.
- `npm run check:content` validates hyperseminar records and their dated download filenames.
- `npm test` runs the validation tests.
- `npm run check:youtube` checks published recording metadata for hyperseminars #5 and later, using `YOUTUBE_API_KEY`.
- `npm run build` generates the site in `dist/`.
- `npm run check:rendered` checks Hyperseminar titles and material links on the built homepage and archive.
- `npm run preview` serves the last build locally. Stop it with `npm run preview -- stop`.

Pull requests run the content checks, validation tests, build and rendered-site checks. Additions and recording metadata changes also run live YouTube checks. Pushes to `main` run the same site checks before deployment through GitHub Pages.

## Contributing

Read the [contributor guide](CONTRIBUTING.md) before editing the site.
