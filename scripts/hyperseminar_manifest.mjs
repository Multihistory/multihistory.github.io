import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
export const metadataPath = "src/data/hyperseminars.json";

export function readBaseSeminars(base) {
  const contents = readBaseFile(base, metadataPath);
  return contents === null ? [] : parseSeminars(contents);
}

export function fileMatchesBase(base, path) {
  return readBaseFile(base, path) === readFileSync(join(root, path), "utf8");
}

function readBaseFile(base, path) {
  const options = { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
  const revision = execFileSync("git", ["rev-parse", "--verify", "--end-of-options", `${base}^{commit}`], options).trim();
  const listing = execFileSync("git", ["ls-tree", "-r", "--name-only", revision, "--", path], options).trim();
  if (listing.length === 0) return null;
  return execFileSync("git", ["show", `${revision}:${path}`], options);
}

export function parseSeminars(text) {
  const seminars = JSON.parse(text);
  if (!Array.isArray(seminars) || seminars.length === 0 || !seminars.every((seminar) => seminar && Number.isInteger(seminar.number) && typeof seminar.videoId === "string" && seminar.videoId.trim())) {
    throw new Error(`Invalid Hyperseminar manifest ${metadataPath}.`);
  }
  return seminars;
}
