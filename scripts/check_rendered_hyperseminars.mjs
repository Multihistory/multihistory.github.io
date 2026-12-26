import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "parse5";
import { href } from "../src/data/site.ts";
import { metadataPath, parseSeminars } from "./hyperseminar_manifest.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const seminars = parseSeminars(read(metadataPath));
const home = parse(read("dist/index.html"));
const archive = parse(read("dist/hyperseminar/index.html"));

const recordings = [...elements(home, "ul")].find((list) => attribute(list, "id") === "recordings");
assert.ok(recordings, "The homepage must include the Hyperseminar recordings list.");
const cards = [...elements(recordings, "li")];
const cardsByVideo = new Map(cards.map((card) => [attribute([...elements(card, "a")][0], "href"), card]));
const rows = [...elements(archive, "li")].filter((row) => attribute(row, "id")?.startsWith("seminar-"));
const rowsById = new Map(rows.map((row) => [attribute(row, "id"), row]));
assert.equal(cards.length, seminars.length, "The homepage must show one card per Hyperseminar.");
assert.equal(rows.length, seminars.length, "The archive must show one entry per Hyperseminar.");

for (const seminar of seminars) {
  const { number, title, videoId } = seminar;
  const name = `Hyperseminar #${number}`;
  const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const anchor = `seminar-${number}`;
  const card = cardsByVideo.get(videoUrl);
  const row = rowsById.get(anchor);
  assert.ok(card, `${name}: missing homepage card for ${videoUrl}.`);
  assert.ok(row, `${name}: missing archive entry #${anchor}.`);

  const [video, ...cardLinks] = elements(card, "a");
  const [heading] = elements(video, "h3");
  assert.ok(heading, `${name}: missing homepage card title.`);
  assert.equal(visibleText(heading), collapseWhitespace(title), `${name}: homepage title must match the manifest.`);

  const [recording, ...archiveLinks] = elements(row, "a");
  assert.equal(attribute(recording, "href"), videoUrl, `${name}: archive entry must link to the recording.`);
  assert.equal(visibleText(recording), collapseWhitespace(`#${number} · ${title}`), `${name}: archive title must match the manifest.`);

  const materials = seminar.resources.map(({ label, href: url }) => ({
    label: collapseWhitespace(label),
    href: url.startsWith("~/") ? href(url.slice(1)) : url,
  }));
  const homepageMaterials = materials.length > 2
    ? [...materials.slice(0, 2), { label: "More →", href: href(`/hyperseminar/#${anchor}`) }]
    : materials;
  assert.deepEqual(cardLinks.map(linkDetails), homepageMaterials, `${name}: incorrect homepage material links.`);
  assert.deepEqual(archiveLinks.map(linkDetails), materials, `${name}: incorrect archive material links.`);
  if (materials.length > 2) {
    assert.equal(attribute(cardLinks.at(-1), "aria-label"), `More materials for ${name}`, `${name}: More link must have an accessible name.`);
  }
}

console.log(`Verified rendered titles and material links for ${seminars.length} Hyperseminars.`);

function* elements(node, tagName) {
  for (const child of node.childNodes ?? []) {
    if (child.tagName === tagName) yield child;
    yield* elements(child, tagName);
  }
}

function attribute(node, name) {
  return node?.attrs?.find((item) => item.name === name)?.value;
}

function visibleText(node) {
  return collapseWhitespace(textContent(node));
}

function textContent(node) {
  return node.nodeName === "#text" ? node.value : (node.childNodes ?? []).map(textContent).join("");
}

function collapseWhitespace(text) {
  return text.replace(/[\t\n\f\r ]+/g, " ").trim();
}

function linkDetails(node) {
  return { label: visibleText(node), href: attribute(node, "href") };
}
