import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repository = fileURLToPath(new URL("../", import.meta.url));
const manifestPath = "src/data/hyperseminars.json";

function checkFixture(t, changes = {}) {
  const root = mkdtempSync(join(tmpdir(), "hyperseminar-content-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "scripts"));
  for (const script of ["check_content.mjs", "hyperseminar_manifest.mjs", "youtube_format.mjs"]) {
    copyFileSync(join(repository, "scripts", script), join(root, "scripts", script));
  }
  const seminars = JSON.parse(readFileSync(join(repository, manifestPath), "utf8"));
  for (const seminar of seminars) {
    for (const resource of seminar.resources) {
      resource.href = changes[resource.href] ?? resource.href;
    }
  }
  const files = [manifestPath, ...seminars.map((seminar) => seminar.cover)];
  for (const seminar of seminars) {
    for (const resource of seminar.resources) {
      if (!resource.href.startsWith("/hyperseminar/")) continue;
      const pathname = new URL(resource.href, "https://multihistory.org").pathname;
      if (/^\/hyperseminar\/\d+\/[^/]+$/.test(pathname)) files.push(`public${pathname}`);
    }
  }
  for (const file of files) {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file === manifestPath ? JSON.stringify(seminars) : "fixture");
  }
  return spawnSync(process.execPath, ["scripts/check_content.mjs"], { cwd: root, encoding: "utf8" });
}

test("all canonical material paths pass validation", (t) => {
  const result = checkFixture(t);
  assert.equal(result.status, 0, result.stderr);
});

test("previously published hyphenated filenames are rejected", (t) => {
  const result = checkFixture(t, {
    "/hyperseminar/02/presentation.pdf": "/hyperseminar/02/multihistory-initial-meeting.pdf",
    "/hyperseminar/03/presentation.pdf": "/hyperseminar/03/multihistory-hyperseminar-2026-11-27.pdf",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /material filename must be lowercase snake_case.*multihistory-initial-meeting\.pdf/);
  assert.match(result.stderr, /material filename must be lowercase snake_case.*multihistory-hyperseminar-2026-11-27\.pdf/);
});

test("the founding presentation path is required by the site", (t) => {
  const result = checkFixture(t, { "/hyperseminar/02/presentation.pdf": "/hyperseminar/02/other_slides.pdf" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /include \/hyperseminar\/02\/presentation\.pdf/);
});
