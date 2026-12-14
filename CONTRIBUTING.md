# Contributing

## Content

- Support claims and attribution with sources or members' statements. Attribute contributions precisely.
- Preserve members' personal statements verbatim. Edit them only at the member's or owner's request; notify the owner of transcription corrections.
- Use neutral wording and the existing design. Do not use Wolfram branding; keep the footer disclaimer.
- Link profiles to personal or institutional pages, GitHub, ORCID or Google Scholar. Keep `site.noindex` enabled until explicitly requested otherwise.
- Prefer data-file edits and add redirects when URLs change or disappear.

## Pull requests

Keep pull requests focused.
Write short descriptions in clear sentences and prefer bullet points to paragraphs.
Include only what reviewers need; avoid repetition, redundancy and over-explaining.
Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).
The emphasis on changes, reviewer comments and examples follows [SetReplace's pull request template](https://github.com/maxitg/SetReplace/blob/master/.github/PULL_REQUEST_TEMPLATE.md).

## Before publication

- Run `npm ci` and `npm run build`; the build must pass. Report build and test results separately.
- Inspect every changed page at 1280px and 390px in both light and dark modes. Check for horizontal overflow at 390px.
