# Context for AI agents editing this website

Read this whole file and [CONTRIBUTING.md](CONTRIBUTING.md) before changing anything.

## 1. What this site is

**Multihistory Science** is an independent record of a research collaboration. Its members worked on the foundational, technical and mathematical aspects of the Wolfram Physics Project (WPP). The site documents who originated which streams of ideas, using public evidence (code, papers, bulletins, recordings, credits) and the members' own personal statements.

The owner's stated purpose, to keep in mind on every edit: *the goal is not to appropriate anything from the Wolfram Physics Project. It is to identify who originated particular streams of ideas, reflect it, and keep that record in a place that is independent of the Wolfram Physics Project.*

- **Owner and editor:** Carlos Zapata-Carratalá (https://zapatacarratala.me).
- **Members:** Carlos Zapata-Carratalá, Max Piskunov, Xerxes Arsiwalla, Nikolay (Nik) Murzin, Utkarsh Bajaj, Pavel Hajek, Richard Assar. Others who worked on the project's foundations may join.
- **GitHub organisation:** https://github.com/Multihistory

## 2. Editorial rules (most important)

1. **Every claim needs a source or a statement.** Each timeline entry carries public evidence (`sources`) and/or a member's personal statement (`statement`). Never add a date, credit or attribution without one. If something cannot be verified, leave it out or say plainly that it rests on a member's account ("By Pavel's account, …").
2. **Be conservative about origination.** Distinguish *originator* from *principal developer*, *co-developer*, *implementer* and *participant*. Examples already decided:
   - Max wrote SetReplace and originated local multiway systems. He did **not** originate causal graphs, which predate him.
   - Xerxes co-developed the homotopy-type framing with Jonathan Gorard. Gorard co-authored every one of those papers, so do not claim sole origination.
   - Several of Nik's packages are officially credited to "Wolfram Research", so describe him as "principal code author per the public commit history", not "creator".
3. **Personal statements are verbatim.** Files in `src/data/statements/` hold members' own words. Never edit them unless the member, or the owner on their behalf, asks. Fix only obvious transcription errors, and tell the owner.
4. **Use neutral, factual wording** for disputes, departures and decisions by Stephen Wolfram or Wolfram organisations. Write "his position at the Wolfram Foundation ended" or "that collaboration ended". Do not speculate about motives or judge other people's contributions.
5. **No Wolfram branding.** Use no logos, trade dress or names as branding. "Wolfram Physics Project" appears only to identify the project being documented. Keep the footer disclaimer in `src/data/site.ts`.
6. **People's profile links** (`people.json` → `href`) go to a personal or institutional page, GitHub, ORCID or Google Scholar. Never use a single paper or a Wolfram site. Wolfram sites are fine as *evidence* links in the timeline.
7. **Names and terms**
   - Xerxes Arsiwalla, Jonathan Gorard, Nikolay (Nik) Murzin, Richard Assar
   - Nicolas Behr (CNRS / IRIF), Josh Grochow (formally Joshua A. Grochow, CU Boulder), Alexander (Alex) Kolpakov (University of Austin)
   - Marzke–Wheeler, hypergraph rewriting, Arity Science

## 3. Tech stack and commands

- [Astro](https://astro.build) 7, a static site with no client framework. See [Development](README.md#development) for the Node.js version and local commands.
- Fonts come from Fontsource packages: Source Serif 4 (headings), Source Sans 3 (body), Source Code Pro (mono).
- Pushes to `main` deploy `dist/` through GitHub Actions to GitHub Pages at https://multihistory.org/. The custom domain is configured in Settings → Pages. No `CNAME` file is needed. GitHub redirects https://multihistory.github.io/ to it. GitHub Pages ignores `public/_headers`.

## 4. File map

```
src/data/site.ts                   site settings, navigation links and disclaimer
src/data/home.ts                   introduction, guide covers, featured people and milestones
src/data/hyperseminars.json        recordings, speakers, thumbnails and materials
src/data/research.ts               research guide slugs, titles, questions and tags
src/data/people.json               member profiles
src/data/statements/*.md           personal statements, one file per member (verbatim)
src/data/timeline.json             entries for the detailed timeline
src/data/streams.json              streams of ideas on /topics/
src/data/projects.json             active projects on /projects/
src/data/resources.json            code and tools on /resources/

src/pages/index.astro              homepage and section navigation
src/pages/hyperseminar.astro       recordings and materials
src/pages/guides/index.astro       list of research guides
src/pages/guides/[slug].astro      individual guide pages
src/pages/statements.astro         statements anchored by member slug (#pavel-hajek)
src/pages/timeline.astro           detailed timeline with person filter (?person=<slug>)
src/pages/website/[...page].astro  redirects for legacy /website/ URLs
src/layouts/Layout.astro           header, navigation, footer and metadata
src/components/Timeline.astro      timeline drawn as a causal-graph spine
src/lib/multihistory.ts            profiles, photos, statements, timeline sorting and link()
src/styles/global.css              palette, fonts and shared classes
src/assets/*.jpg                   member photos
src/assets/home/*.jpg              guide covers
src/assets/hyperseminar/           recording thumbnails by seminar number
public/multihistory-mark.svg       homepage and header mark
public/hyperseminar/               downloadable seminar materials
scripts/check_content.mjs          content validation used locally and in CI
scripts/check_rendered_hyperseminars.mjs  built homepage and archive validation
scripts/check_youtube.mjs          published YouTube metadata validation
scripts/youtube_format.mjs         YouTube title and description conventions
scripts/*.test.mjs                validation tests
```

## 5. Data formats

**Hyperseminar** (`hyperseminars.json`). Follow the [hyperseminar format](CONTRIBUTING.md#add-a-hyperseminar) for recording data and associated files, and [YouTube metadata conventions](CONTRIBUTING.md#youtube-recording-metadata) for new recordings.

**Person** (`people.json`, in display order):

```json
{ "slug": "pavel-hajek", "name": "Pavel Hajek", "href": "https://p135246.github.io/",
  "photo": "Pavel.jpg", "color": "#3a72b8", "focus": "one-line description of their contributions" }
```

`photo` is a file in `src/assets/`, or `null` to show initials. `href` may be `""`, which shows the name unlinked (currently the case for Utkarsh Bajaj, who has no verified profile page). `color` identifies the person in the timeline dots and cards; keep it distinct from the others.

**Timeline entry** (`timeline.json`; sorted by date when rendered, oldest first):

```json
{ "date": "2025-01-16", "type": "Course", "people": ["pavel-hajek", "carlos-zapata-carratala"],
  "html": "One or two factual sentences; inline <a>, <code> allowed.",
  "sources": [{ "label": "Project", "href": "https://…" }],
  "statement": "pavel-hajek" }
```

- `date` is `YYYY-MM-DD`, `YYYY-MM` or `YYYY`. A year-only date sorts at the start of its year, so prefer a month.
- `type` is free text. In use: Code, Paper, Bulletin, Talk, Livestream, Course, Credit, Role, Grant, Event, Post, Idea, Statement, Milestone.
- Always include the `sources` array. Use `"sources": []` when the only evidence is a personal statement.
- `statement` is a slug or a list of slugs. It adds links to the corresponding statements.
- Edit `home.milestones` in `src/data/home.ts` to change the homepage timeline. The legacy `key` field has no effect.
- `context: true` with `people: []` marks a milestone of the WPP itself, drawn as a grey hollow node and toggled by the "Project milestones" checkbox.

**Stream** (`streams.json`): `{ "title", "years", "people": [slugs], "html", "evidence": [ {label, href} ] }`.

**Project** (`projects.json`): `{ "title", "status", "people", "html", "links" }`. `status` is free text, e.g. "Concluding", "Paper in preparation", "Ongoing".

**Resource** (`resources.json`): `{ "name", "kind", "people", "href", "html" }`.

**Statement** (`statements/<slug>.md`): front matter `person: <slug>`, `received: YYYY-MM-DD`, and an optional `note:` that is shown next to the date (e.g. "Initial notes, to be expanded."). The body is Markdown. Members without a statement have a card marked "Statement forthcoming."

**Internal links in data files** are written `~/path`, e.g. `~/statements/#pavel-hajek` or `~/timeline/?person=max-piskunov`. `link()` resolves them against `site.base`, so they keep working if the site moves under a sub-path. In `.astro` files, build internal links with `href("/path")` from `src/data/site.ts`.

## 6. Visual design

Use a computational notebook style inspired by multiway and causal graph diagrams.

- **Tokens** (in `global.css`; the light value, then the dark one):
  - paper `#fcfbf7` / `#14171c`, panel `#ffffff` / `#1b1f26`, ink `#1f2430` / `#e9e6dd`, muted `#5f6774` / `#a3aab6`, rule `#e4e0d4` / `#2a2f39`
  - state boxes: pale yellow `#fff3cc` / dark amber `#3a3216`, with border `#d4a72c` in both
  - multiway arrows: grey-blue `#7a879f` / `#8793ab`
  - accent / causal orange `#d4651c` / `#ee8b45`, branch green `#4c8a58` / `#7fbd8c`, links `#24589a` / `#88b6f0`
- **Light and dark:** the site follows the visitor's setting (`prefers-color-scheme`); there is no switch.
  - Every colour that differs between the two schemes is a token in `global.css`, with its dark value in the `@media (prefers-color-scheme: dark)` block there.
  - Page styles use the tokens. A new colour goes into `global.css` with both values, not into a page.
  - Colours drawn over photos and video covers (the play button, for example) are the same in both schemes and stay where they are used.
  - The dark scheme is slate with warm off-white text.
- "Cells" (`.cell`) are cards on the panel colour (white, or slate in the dark scheme) with a thin warm border. Section labels (`.label`) are orange monospace with a dot.
- **Hero and logo:** the token–event diamond has a blue input token, two amber events and a shared blue output token. The homepage image alternative text and the SVG descriptions give the directed graph as a Wolfram Language expression. The same mark is used in the header and social card. The favicon uses heavier strokes for small sizes.
- **Motion:** keep animations subtle and CSS-only. Respect `prefers-reduced-motion`. Client scripts handle homepage navigation and carousels, timeline filters and legacy redirects.

## 7. Editorial decisions (ask the owner before changing these)

- **Name:** the site is "Multihistory Science".
- **Search engines:** keep `site.noindex: false` on the public site to enable the sitemap and canonical links. Legacy redirect pages retain `noindex`.
- **Infrageometry attribution:**
  - the "dictionary" of differential geometry on discrete combinatorial structures was Carlos's initial vision (2023, in discussion with Xerxes Arsiwalla and Jonathan Gorard), and Stephen Wolfram supported it;
  - Carlos and Wolfram came to differ on the approach and its mathematical foundations, and that collaboration ended around June 2024;
  - from October 2025 Pavel developed infrageometry with Wolfram, on Wolfram's vision of emergent spacetime;
  - "infracalculus" and "infrageometry" appear in Wolfram's writings as his terms.
- **Pavel's role** is "research fellow" in the timeline (his CV title); Carlos's statement says "postdoc". Both stand.
- **Gorard** is mentioned as a co-author and collaborator, not listed as a member.
- **Grant:** the Templeton grant 63655 page names Carlos Zapata-Carratalá and Stephen Wolfram as project leaders. The co-investigators (Behr, Grochow, Kolpakov) come from Carlos's statement; the public grant page does not name them.

## 8. Verification status and known gaps

- **YouTube upload dates** for the following Wolfram Institute livestreams come from the owner. Verify them against YouTube when possible.
  - `CY9ZwYiftxA` (2023-09-12), `93ZZFGYltgM` (2023-09-19), `NdlDlcK78_g` (2023-09-27)
  - `IggArVlZR_k` (2024-10-25), `gLUEcUj3gn0` (2024-10-28)
  - `pRnj-4I6Hc0` (2025-11-11)
  - `27jGLskGDdY` (2025-03-18; Pavel's CV says April 2025)
- **Utkarsh Bajaj:** Carlos recalls working with him at a winter school where Utkarsh did a project on discrete difference operators on graphs. The only matching public record is the 2025 Winter School, where Utkarsh co-mentored a project on vector fields on graphs and their derivations. He has no verified profile link.
- **Xerxes and the infrageometry working sessions:** he is not listed on the 2023 "Research Working Session: Infrageometry" livestreams; his part in the idea's beginnings rests on Carlos's statement.
- **Richard Assar:** there is no evidence of involvement in the 2019–2020 founding work. His record starts with a January 2022 Winter School project.
- **Max Piskunov** has no photo. Do not use the file named `Max.jpg` from the arity.science repository: it is Max Schich, a different person.
- **`MultiwayGeneralizedShift`** (Pavel) needs a login on the Function Repository, so it rests on his statement. `GromovHausdorffDistance` is publicly credited to him.

## 9. Open tasks

- Collect personal statements from Max, Xerxes, Nik, Utkarsh and Richard. Add each as `src/data/statements/<slug>.md`, then link timeline entries to it with `statement` where it adds information.
- Update the draft project list in `src/data/projects.json` as members report changes.
