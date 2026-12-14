# Contributing

The site shares research guides, members' statements, seminar materials and resources.
Contributions can change content, code or both.

## Content

- Support claims and credit contributions accurately, using sources or members' statements.
- Preserve members' personal statements verbatim. Edit them only at the member's or owner's request; notify the owner of transcription corrections.
- Preserve wording in author-supplied material unless an edit is requested. Keep unpublished drafts private until publication is authorized.
- Distinguish proved results, conjectures, open questions and computational observations; identify unverified claims.
- Use neutral wording and the existing design. Do not use Wolfram branding; keep the footer disclaimer.
- Link profiles to personal or institutional pages, GitHub, ORCID or Google Scholar.
- Keep `site.noindex` enabled until explicitly requested otherwise.
- Prefer data-file edits.
- Add redirects when URLs change or disappear.

## Pull requests

Keep pull requests focused.
Write short, clear descriptions; prefer bullet points and avoid repetition.
Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).
Reviewers can assume you ran each listed check unless you mark it as unrun.
For content, give repeatable checks for wording, attribution and links, as relevant. Identify sources reviewers cannot access.
For research, link the argument or computation where relevant.

## Before publication

- Run `npm ci` and `npm run build`. The build must pass.
- Inspect every changed page at 1280px and 390px in both light and dark modes. Check for horizontal overflow at 390px.
