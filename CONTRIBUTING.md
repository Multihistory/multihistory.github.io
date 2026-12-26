# Contributing

## Edit content

- Write neutrally. Cite a public source or a member's statement for each historical claim and attribution. Check that each link opens and supports the claim.
- Flag unverified claims.
- Preserve authors' wording unless asked to edit it. Keep drafts private until publication is authorised.
- Edit a personal statement only if the member asks or the owner asks on their behalf. Tell the owner about any transcription corrections.
- Link profiles to personal or institutional pages, GitHub, ORCID or Google Scholar.

## Update the site

- Prefer editing `src/data/` over changing page markup.
- Use lowercase kebab case for new material and media filenames, for example `research-notes.pdf` and `cover-image.png`. Follow established names for routes, data identifiers and framework files.
- Follow the existing design. Keep the footer disclaimer. Do not use Wolfram branding.
- Add a redirect for each page URL you change or remove. Keep published download URLs working by retaining identical files at their original paths.

## Add a hyperseminar

- Append one record to `src/data/hyperseminars.json`. Keep the records in ascending order, starting at #0, and use the next unused integer without changing previous numbers.
- Use the recording's title, the speaker's full name (or `null` for a session without an identified speaker), and its unique eleven-character YouTube video ID. The site formats the seminar number and speaker credit.
- Set `date` to the date the seminar took place in `YYYY-MM-DD` format.
- Save the thumbnail as `src/assets/hyperseminar/NN/thumbnail.jpg` or `thumbnail.png`, where `NN` is the seminar number padded to at least two digits.
- Save local materials directly in `public/hyperseminar/NN/`. Use `<session-topic>-<material-kind>-YYYY-MM-DD.ext` with lowercase words separated by hyphens and the seminar date immediately before the extension. Add an author or version before the date when needed to distinguish similar materials.
- Use concise labels that identify each material, for example `Presentation (PDF)`, `Whiteboard (PNG)` or `Excalidraw`. Mark the main slides with `"kind": "presentation"`. Add `download: true` when the browser should download a source file directly.
- Reference local files with `~/hyperseminar/NN/filename.ext`. Use `~/path` for other pages on this site and absolute HTTP(S) URLs for external resources.
- If a download gets a new filename after publication, keep the old file path and list its `~/hyperseminar/NN/filename.ext` in the resource's `legacyHrefs` array. The site links to the new filename.
- List the most important materials first. The homepage shows all links when there are up to three. For longer lists it shows the first two and a More link. An empty `resources` array is valid.

For example, the record for a new seminar #6 could be

```json
{
  "number": 6,
  "title": "Session title",
  "date": "2026-12-18",
  "speaker": "Speaker name",
  "videoId": "<YouTube video ID>",
  "cover": "src/assets/hyperseminar/06/thumbnail.png",
  "resources": [
    { "label": "Presentation (PDF)", "kind": "presentation", "href": "~/hyperseminar/06/session-title-presentation-2026-12-18.pdf" },
    { "label": "Excalidraw", "href": "~/hyperseminar/06/session-title-whiteboard-2026-12-18.excalidraw", "download": true }
  ]
}
```

Replace the example metadata with the actual recording details and include all referenced local files.
Review the recording title, speaker credit, external links and publication permission.

## Open a pull request

- Use Conventional Commits for commit messages and pull request titles.
- Write short, self-contained summary bullets. Add context when the purpose is unclear.
- Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).

## Before publication

- Run `npm ci` and then `npm run build`. Fix any build errors before publishing.
- Inspect every changed page at 1280px and 390px in both light and dark modes. At 390px, confirm that the page fits without horizontal scrolling.

## Mathematical writing

- At each point the reader has to know what the goal is. Begin with a direct sentence stating what the result establishes. For a paper, introduce the main ideas and results before going into specifics.
- First explain the general idea and then do the actual proof. Present the main case first when it explains the method. Address exceptional cases explicitly, keeping simple cases brief.
- Be concise but explain shortly the ideas of theory coming from external references. Search for relevant results, cite precise sources and check their hypotheses.
- Use the notation and terminology of the relevant papers. Introduce the definitions needed for the argument in order of use. State each result with its hypotheses and conclusion before giving its proof.
- Write step-by-step equations if possible rather than long explanatory text. Explain the reason for each substantive deduction beside the corresponding formula. Give complete arguments.
- Keep supporting arguments near the result. Use a remark for a short extension or removal of a hypothesis, and a subsection for a separate computation.
- Adjust the text to its intended mathematical audience. Include small explicit examples where they explain a definition, result or obstruction.
- Distinguish proved results, conjectures, open questions and computational observations. State proof gaps and the limits of finite checks explicitly.
- In iterative edits, preserve as much of the authors' writing and style as possible. Preserve attribution.
- Use simple mathematical language and short sentences. Keep one sentence per source line in Markdown and LaTeX prose.
