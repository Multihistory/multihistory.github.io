import assert from "node:assert/strict";
import { test } from "node:test";
import { checkYouTubeDescription, checkYouTubeTitle, expectedYouTubeTitle } from "./youtube_format.mjs";

const seminar = { number: 6, title: "Rewriting and geometry", speaker: "Pavel Hájek" };

test("titles are derived from number, topic and speaker", () => {
  const title = "Hyperseminar #6: Rewriting and geometry – Pavel Hájek";
  assert.equal(expectedYouTubeTitle(seminar), title);
  assert.deepEqual(checkYouTubeTitle(seminar, title), []);
  assert.notDeepEqual(checkYouTubeTitle(seminar, title.replace(" – ", " - ")), []);
  assert.notDeepEqual(checkYouTubeTitle(seminar, title.replace("#6", "#7")), []);
});

test("discussions omit credit; a shortened topic can override the title", () => {
  const discussion = { ...seminar, speaker: null };
  const shortened = { ...seminar, youtubeTopic: "Geometry" };
  assert.equal(expectedYouTubeTitle(discussion), "Hyperseminar #6: Rewriting and geometry");
  assert.deepEqual(checkYouTubeTitle(discussion), []);
  assert.equal(expectedYouTubeTitle(shortened), "Hyperseminar #6: Geometry – Pavel Hájek");
  assert.deepEqual(checkYouTubeTitle(shortened), []);
  assert.notDeepEqual(checkYouTubeTitle(shortened, expectedYouTubeTitle(seminar)), []);
});

test("title character limits, empty values, angles and placeholders", () => {
  const discussion = { ...seminar, speaker: null };
  const prefixLength = [...expectedYouTubeTitle({ ...discussion, title: "" })].length;
  const title = "🧮".repeat(100 - prefixLength);
  assert.deepEqual(checkYouTubeTitle({ ...discussion, title }), []);
  assert.notDeepEqual(checkYouTubeTitle({ ...discussion, title: `${title}🧮` }), []);
  for (const invalid of [
    { ...seminar, youtubeTopic: "" },
    { ...seminar, title: " Topic " },
    { ...seminar, speaker: " " },
    { ...seminar, speaker: "Speaker Name" },
    { ...seminar, title: "<Topic>" },
  ]) {
    assert.notDeepEqual(checkYouTubeTitle(invalid), []);
  }
});

test("abstract-only descriptions and optional introductory metadata", () => {
  const abstract = "We study hypergraph rewriting.\n\nWe discuss geometric examples.";
  assert.deepEqual(checkYouTubeDescription(abstract), []);
  assert.deepEqual(checkYouTubeDescription(`Abstract:\n${abstract}`), []);
  assert.deepEqual(checkYouTubeDescription(`Speaker: Pavel Hájek\n**Time:** Friday 16:00 CET\n\n${abstract}`), []);
  assert.deepEqual(checkYouTubeDescription(`Abstract: ${abstract}`), []);
  assert.deepEqual(checkYouTubeDescription("We discuss the thermodynamic Bethe ansatz (TBA)."), []);
  assert.deepEqual(checkYouTubeDescription(`Speaker: Pavel Hájek\n${abstract}`, seminar), []);
  assert.notDeepEqual(checkYouTubeDescription(`Speaker: Wrong Name\n${abstract}`, seminar), []);
});

test("optional resources require consistent labeled HTTP(S) links", () => {
  const abstract = "We study finite geometry.\n\nResources:\n";
  assert.deepEqual(checkYouTubeDescription(`${abstract}- Paper — https://arxiv.org/abs/1234.56789\n- Code — https://github.com/Multihistory`), []);
  assert.deepEqual(checkYouTubeDescription(`${abstract}- [Paper] — https://arxiv.org/abs/1234.56789\n- [Code] — https://github.com/Multihistory`), []);
  for (const resources of [
    "",
    "- https://arxiv.org/abs/1234.56789",
    "- Paper: https://arxiv.org/abs/1234.56789",
    "- Paper — ftp://arxiv.org/abs/1234.56789",
    "- Paper — https:///arxiv.org/abs/1234.56789",
    "- Paper — https://arxiv.org/%xy",
    "- [] — https://arxiv.org/abs/1234.56789",
    "- [Paper] — https://arxiv.org/abs/1234.56789\n- Code — https://github.com/Multihistory",
    "- Paper — https://arxiv.org/\n- Other paper — https://arxiv.org",
    "- Descriptive label — https://arxiv.org/abs/1234.56789",
  ]) {
    assert.notDeepEqual(checkYouTubeDescription(`${abstract}${resources}`), []);
  }
});

test("descriptions reject missing abstracts, incomplete headings and placeholders", () => {
  for (const invalid of [
    "",
    "Abstract:",
    "**Abstract:**",
    "[Speaker-approved abstract]",
    "Abstract",
    "Speaker: Pavel Hájek\nTime: 16:00 CET",
    "Speaker:\nWe study rewriting.",
    "# Hyperseminar #6: Geometry",
    "https://arxiv.org/abs/1234.56789",
    "Resources:\n- Paper — https://arxiv.org/abs/1234.56789",
    "We study rewriting.\n- Paper — https://arxiv.org/abs/1234.56789",
    "We study rewriting.\nResources",
    "We study rewriting.\n[Abstract: state the question or subject]",
    "We study rewriting.\nTODO",
    "We study rewriting.\nResources:\n- Paper — https://example.org/",
    "We study <geometry>.",
  ]) {
    assert.notDeepEqual(checkYouTubeDescription(invalid), []);
  }
});

test("description abstracts cannot be replaced by standalone resource links", () => {
  const url = "https://arxiv.org/abs/1234.56789";
  for (const link of [
    `- Paper: ${url}`,
    `- Paper - ${url}`,
    `* Paper ${url}`,
    `Paper: ${url}`,
    `- Research paper: ${url}`,
    `- Presentation (PDF): ${url}`,
    `Presentation (PDF): ${url}`,
    `- [A maintained repository] - ${url}`,
    `- A longer resource label for the whole session — ${url}`,
    `- A longer resource label for the whole session - ${url}`,
  ]) {
    assert.deepEqual(checkYouTubeDescription(link), [
      "Use 'Resources:' before standalone resource links.",
      "The YouTube description must contain a nonempty abstract.",
    ]);
    assert.deepEqual(checkYouTubeDescription(`We study finite geometry.\n${link}`), [
      "Use 'Resources:' before standalone resource links.",
    ]);
  }
  assert.deepEqual(checkYouTubeDescription(`Abstract: - Paper: ${url}`), [
    "Use 'Resources:' before standalone resource links.",
    "The YouTube description must contain a nonempty abstract.",
  ]);
  assert.deepEqual(checkYouTubeDescription(`We extend results from ${url} to finite graphs.`), []);
  assert.deepEqual(checkYouTubeDescription(`- We extend results from ${url} to finite graphs.`), []);
  assert.deepEqual(checkYouTubeDescription(`- We extend the results presented in ${url}`), []);
  assert.deepEqual(checkYouTubeDescription(`We extend the construction described here: ${url}`), []);
  assert.deepEqual(checkYouTubeDescription(`We generalize: ${url}`), []);
});

test("description character limit counts Unicode characters", () => {
  const description = "We study geometry. ";
  const text = description + "🧮".repeat(5000 - [...description].length);
  assert.deepEqual(checkYouTubeDescription(text), []);
  assert.notDeepEqual(checkYouTubeDescription(`${text}🧮`), []);
});
