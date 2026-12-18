# Contributing

## Edit content

- Write neutrally. Cite a public source or a member's statement for each historical claim and attribution. Check that each link opens and supports the claim.
- Flag unverified claims.
- Preserve authors' wording unless asked to edit it. Keep drafts private until publication is authorised.
- Edit a personal statement only if the member asks or the owner asks on their behalf. Tell the owner about any transcription corrections.
- Link profiles to personal or institutional pages, GitHub, ORCID or Google Scholar.

## Update the site

- Prefer editing `src/data/` over changing page markup.
- Follow the existing design. Keep the footer disclaimer. Do not use Wolfram branding.
- Add a redirect for each URL you change or remove.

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
