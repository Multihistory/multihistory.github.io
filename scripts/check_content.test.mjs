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
const legacySlides = "~/hyperseminar/02/initial-meeting.pdf";

function checkFixture(t, { update, files = {}, baseFiles = [] } = {}) {
  const root = mkdtempSync(join(tmpdir(), "hyperseminar-content-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  function write(path, content) {
    const localPath = join(root, path);
    mkdirSync(dirname(localPath), { recursive: true });
    writeFileSync(localPath, content);
  }

  const args = ["scripts/check_content.mjs"];
  if (baseFiles.length) {
    const git = (...command) => execFileSync("git", command, { cwd: root, stdio: "pipe" });
    git("init", "--quiet");
    for (const file of baseFiles) write(file, "fixture");
    git("add", "--", ...baseFiles);
    git("-c", "user.name=Test", "-c", "user.email=test@example.org", "-c", "core.hooksPath=/dev/null", "commit", "-qm", "Base");
    for (const file of baseFiles) rmSync(join(root, file));
    args.push("--base", "HEAD");
  }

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
    { label: "Slides", href: slides, kind: "presentation", legacyHrefs: [legacySlides] },
    { label: "Introduction", href: "~/guides/" },
    { label: "Related paper", href: "https://example.org/article" },
  );
  update?.(seminars);
  write(manifestPath, JSON.stringify(seminars));
  for (const seminar of seminars) {
    write(seminar.cover, "fixture");
    for (const resource of seminar.resources) {
      for (const href of [resource.href, ...(resource.legacyHrefs ?? [])]) {
        const path = href.match(/^~(\/hyperseminar\/\d+\/[^/?#]+)/)?.[1];
        if (path) write(`public${path}`, "fixture");
      }
    }
  }
  for (const [path, content] of Object.entries(files)) {
    if (content === null) rmSync(join(root, path));
    else write(path, content);
  }
  return spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
}

test("dated material names and matching copies at old URLs pass validation", (t) => {
  const result = checkFixture(t, { baseFiles: [`public${legacySlides.slice(1)}`] });
  assert.equal(result.status, 0, result.stderr);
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

test("a legacy path must belong to the same seminar", (t) => {
  const result = checkFixture(t, {
    update: (seminars) => { seminars[2].resources[0].legacyHrefs = ["~/hyperseminar/01/slides.pdf"]; },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /use a direct material file path within ~\/hyperseminar\/02\//);
});

test("legacy download copies must exist and match their canonical files", (t) => {
  const legacyFile = `public${legacySlides.slice(1)}`;
  const missing = checkFixture(t, { files: { [legacyFile]: null } });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /initial-meeting\.pdf: referenced file is missing/);
  const different = checkFixture(t, { files: { [legacyFile]: "different" } });
  assert.equal(different.status, 1);
  assert.match(different.stderr, /initial-meeting\.pdf: legacy file must match/);
});

test("base-branch downloads must remain available at their original paths", (t) => {
  const result = checkFixture(t, {
    update: (seminars) => { delete seminars[2].resources[0].legacyHrefs; },
    baseFiles: [`public${legacySlides.slice(1)}`],
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /initial-meeting\.pdf: keep previously published material paths/);
});
