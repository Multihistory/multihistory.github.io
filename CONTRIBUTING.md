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
- Add a redirect for each page URL you change or remove.

## Add a hyperseminar

- Append one record to `src/data/hyperseminars.json`. Keep the records in ascending order, starting at #0, and use the next unused integer without changing previous numbers.
- Use one trimmed line for the session topic in `title`. Separate a subtitle with a spaced en dash (` – `). Set `speaker` to the speaker's full name (or `null` for a session without an identified speaker) and use the unique eleven-character YouTube video ID. The site formats the seminar number and speaker credit.
- Set `date` to the date the seminar took place in `YYYY-MM-DD` format.
- Save the thumbnail as `src/assets/hyperseminar/NN/thumbnail.jpg` or `thumbnail.png`, where `NN` is the seminar number padded to at least two digits.
- Save local materials directly in `public/hyperseminar/NN/`. Use `<session-topic>-<material-kind>-YYYY-MM-DD.ext` with lowercase words separated by hyphens and the seminar date immediately before the extension. Add an author or version before the date when needed to distinguish similar materials.
- Use concise labels that identify each material, for example `Presentation (PDF)`, `Whiteboard (PNG)` or `Excalidraw`. Mark the main slides with `"kind": "presentation"`. Add `download: true` when the browser should download a source file directly.
- Reference local files with `~/hyperseminar/NN/filename.ext`. Use `~/path` for other pages on this site and absolute HTTP(S) URLs for external resources.
- When renaming a download, update site links in the same change. Update links in replay descriptions after the new URLs are live.
- List the most important materials first. The homepage shows the first two material links and adds a More link when further materials are available. The archive lists every material. An empty `resources` array is valid.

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
Run `npm run check:content` to validate the record format, numbering, link syntax and dated download filenames.
Pull request checks also compare with the base branch to catch removed seminar numbers and reassigned video IDs.
Review the recording title, speaker credit, external links and publication permission.

### YouTube recording metadata

For new recordings, publish the YouTube title in the form `Hyperseminar #N: Topic – Speaker Name`.
Omit the speaker suffix when `speaker` is `null`.
The topic comes from the record's `title`.
If the full title exceeds YouTube's 100-character limit, add `youtubeTopic` to the record with a shorter version of the topic that preserves the meaning and speaker credit.

Use the speaker's agreed abstract as one or more plain-text paragraphs in the YouTube description.
An introductory `Speaker:`, `Time:` or `Abstract:` field is optional.
Links may appear in prose or bullets.
Use `Resources:` on its own line to start an optional final section of labeled links.
From seminar #6, include every website material URL somewhere in the description.
Expand site-relative paths such as `~/hyperseminar/06/slides.pdf` to `https://multihistory.org/hyperseminar/06/slides.pdf`.
Changing a website material URL from seminar #6 onward triggers a live description check.
The check verifies URL syntax and the presence of the expected links. It does not test link reachability.
Seminar #5 is exempt from the link coverage check because its published description omits the slides and links to a different copy of the unfolding paper.
For example

```text
[Speaker-approved abstract]

Resources:

- Research article — https://example.org/article
```

Replace the example text and link with the actual abstract and resources.
Omit the resources section when there are no links.
Keep the description within 5,000 characters, with unique resource URLs and no angle brackets.
Keep the title, time and speaker (when identified) in the session's local `Description.md` planning record.
Review the abstract's mathematical claims, wording, attribution and links before publication.

#### Check YouTube metadata in CI

Pull requests validate the actual published YouTube title, description and channel for new or changed recording metadata, starting with seminar #5 as the first recording to adopt the standard.
The initial rollout checks seminar #5 against its published YouTube metadata.
The title is compared with the title generated from the manifest, and the description is checked for an abstract and correctly formatted resource links.
Earlier recordings are exempt from these new metadata checks.
Changes to material files or other site content without recording metadata changes do not make a YouTube API request.
An unavailable recording, metadata mismatch or missing credential fails the live check when there is a recording to validate.

To configure the live check, a repository maintainer must enable the [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) in a Google Cloud project, create an API key in [Credentials](https://console.cloud.google.com/apis/credentials) and restrict the key to the YouTube Data API v3.
Store the key as the Actions repository secret `YOUTUBE_API_KEY` under Settings → Secrets and variables → Actions.
The [YouTube API authorization guide](https://developers.google.com/youtube/data/guides/authentication) explains the credentials required to read public metadata.
Keep the key outside the repository.
GitHub withholds repository secrets from fork pull requests, so a maintainer must use a branch in this repository to run the live check for a fork contribution with new recording metadata.

With `YOUTUBE_API_KEY` supplied in the local environment, run `npm run check:youtube` to check all recordings from #5 onward.
Run `npm run check:youtube -- --base origin/main` to check only additions and recording metadata changes relative to the main branch.

## Open a pull request

- Use Conventional Commits for commit messages and pull request titles.
- Write short, self-contained summary bullets. Add context when the purpose is unclear.
- Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).

## Before publication

- Run `npm ci`, `npm run check:content`, `npm test`, `npm run build` and `npm run check:rendered`. Fix any errors before publishing.
- For newly added or changed recording metadata from #5 onward, run the YouTube metadata check.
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
