import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repository = fileURLToPath(new URL("../", import.meta.url));
const manifestPath = "src/data/hyperseminars.json";
const slides = "~/hyperseminar/02/combinatorial-geometry-presentation-2026-11-20.pdf";

function checkFixture(t, { update, updateBase, files = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), "hyperseminar-content-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  function write(path, content) {
    const localPath = join(root, path);
    mkdirSync(dirname(localPath), { recursive: true });
    writeFileSync(localPath, content);
  }

  mkdirSync(join(root, "src/data"), { recursive: true });
  copyFileSync(join(repository, "src/data/site.ts"), join(root, "src/data/site.ts"));
  mkdirSync(join(root, "scripts"));
  for (const script of ["check_content.mjs", "hyperseminar_manifest.mjs", "youtube_format.mjs"]) {
    copyFileSync(join(repository, "scripts", script), join(root, "scripts", script));
  }

  const seminars = ["Opening session", "Set rewriting", "Combinatorial geometry"].map((title, number) => ({
    number,
    title,
    date: `2026-11-${String(6 + 7 * number).padStart(2, "0")}`,
    speaker: null,
    videoId: `v${String(number).padStart(10, "0")}`,
    cover: `src/assets/hyperseminar/0${number}/thumbnail.png`,
    resources: [],
  }));
  seminars[2].resources.push(
    { label: "Slides", href: slides, kind: "presentation" },
    { label: "Introduction", href: "~/guides/" },
    { label: "Related paper", href: "https://example.org/article" },
  );
  const args = ["scripts/check_content.mjs"];
  if (updateBase) {
    const baseSeminars = structuredClone(seminars);
    updateBase(baseSeminars);
    write(manifestPath, JSON.stringify(baseSeminars));
    const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
    git("init", "--quiet");
    git("add", "--force", "--", manifestPath);
    const tree = git("write-tree");
    args.push("--base", git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit-tree", tree, "-m", "Base manifest"));
  }
  update?.(seminars);
  write(manifestPath, JSON.stringify(seminars));
  for (const seminar of seminars) {
    write(seminar.cover, "fixture");
    for (const resource of seminar.resources) {
      const path = resource.href.match(/^~(\/hyperseminar\/\d+\/[^/?#]+)/)?.[1];
      if (path) write(`public${path}`, "fixture");
    }
  }
  for (const [path, content] of Object.entries(files)) {
    if (content === null) rmSync(join(root, path));
    else write(path, content);
  }
  return spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
}

test("dated material names and site-relative links pass validation", (t) => {
  const result = checkFixture(t);
  assert.equal(result.status, 0, result.stderr);
});

test("validates the committed YouTube description for opted-in recordings", (t) => {
  function addRecord(seminars, description) {
    for (const number of [3, 4, 5]) {
      seminars.push({
        ...seminars[1],
        number,
        videoId: `v000000000${number}`,
        cover: `src/assets/hyperseminar/0${number}/thumbnail.png`,
      });
    }
    seminars[5].youtubeDescription = { abstract: description };
  }

  const valid = checkFixture(t, { update: (seminars) => addRecord(seminars, "We study finite geometry.") });
  assert.equal(valid.status, 0, valid.stderr);

  const invalid = checkFixture(t, { update: (seminars) => addRecord(seminars, "Abstract:") });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /Hyperseminar #5: The YouTube description must contain a nonempty abstract/);
});

test("titles use a spaced en dash for subtitles and keep hyphens within words", (t) => {
  const valid = checkFixture(t, {
    update: (seminars) => { seminars[2].title = "Graph-based rewriting? – Preliminary discussion"; },
  });
  assert.equal(valid.status, 0, valid.stderr);

  const invalid = checkFixture(t, {
    update: (seminars) => {
      seminars[0].title = " Set rewriting\n";
      seminars[1].title = "Geometry from Rewriting? - Preliminary discussion";
      seminars[2].title = "Combinatorial geometry — A discussion";
    },
  });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /Hyperseminar #0: title must be a nonempty, trimmed line/);
  for (const number of [1, 2]) {
    assert.ok(invalid.stderr.includes(`Hyperseminar #${number}: use a spaced en dash (–) before a subtitle`));
  }
});

test("material names need a topic, material kind and date in lowercase kebab case", (t) => {
  for (const filename of ["presentation.pdf", "slides-2026-11-20.pdf", "geometry_slides-2026-11-20.pdf"]) {
    const result = checkFixture(t, {
      update: (seminars) => { seminars[2].resources[0].href = `~/hyperseminar/02/${filename}`; },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /lowercase topic and material kind followed by YYYY-MM-DD/);
    assert.ok(result.stderr.includes(filename));
  }
});

test("a material name must end with the date of its seminar", (t) => {
  const result = checkFixture(t, {
    update: (seminars) => { seminars[2].resources[0].href = slides.replace("2026-11-20", "2026-11-27"); },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /material filename date must match the Hyperseminar date/);
});

test("all seminar dates must be valid calendar dates", (t) => {
  const result = checkFixture(t, {
    update: (seminars) => {
      delete seminars[0].date;
      seminars[1].date = "2026-02-29";
    },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Hyperseminar #0: date must be a calendar date/);
  assert.match(result.stderr, /Hyperseminar #1: date must be a calendar date/);
});

test("internal resource links use a tilde prefix", (t) => {
  const result = checkFixture(t, {
    update: (seminars) => {
      seminars[2].resources[1].href = "/guides/";
      seminars[2].resources[2].href = "https://multihistory.org/guides/";
    },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /resource 2: expected an HTTP\(S\) URL or a site-relative ~\/path/);
  assert.match(result.stderr, /resource 3: use a site-relative ~\/path for links to this site/);
});

test("the founding slides are a local PDF identified by material kind", (t) => {
  const result = checkFixture(t, {
    update: (seminars) => { delete seminars[2].resources[0].kind; },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /include one local PDF with kind "presentation"/);
});

test("a material path must belong to the same seminar", (t) => {
  const result = checkFixture(t, {
    update: (seminars) => { seminars[2].resources[0].href = slides.replace("/02/", "/01/"); },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /use a direct material file path within ~\/hyperseminar\/02\//);
});

test("local downloads must exist and be referenced", (t) => {
  const missing = checkFixture(t, { files: { [`public${slides.slice(1)}`]: null } });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /referenced file is missing/);
  const unreferenced = checkFixture(t, { files: { "public/hyperseminar/02/extra.pdf": "fixture" } });
  assert.equal(unreferenced.status, 1);
  assert.match(unreferenced.stderr, /extra\.pdf: file is not referenced/);
});

test("the base comparison rejects removed seminar numbers and reassigned video IDs", (t) => {
  const result = checkFixture(t, {
    updateBase: (seminars) => {
      [seminars[0].videoId, seminars[1].videoId] = [seminars[1].videoId, seminars[0].videoId];
      seminars.push({ number: 3, videoId: "v0000000003" });
    },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Hyperseminar #3: previously published numbers must be retained/);
  assert.match(result.stderr, /Hyperseminar #0: YouTube video v0000000001 was previously associated with this number/);
});
