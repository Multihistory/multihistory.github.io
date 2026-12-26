import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const gitOptions = { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
export const metadataPath = "src/data/hyperseminars.json";

export function readBaseSeminars(base) {
  const revision = resolveRevision(base);
  if (listFiles(revision, metadataPath).length === 0) return [];
  return parseSeminars(execFileSync("git", ["show", `${revision}:${metadataPath}`], gitOptions));
}

export function listBaseFiles(base, directory) {
  return listFiles(resolveRevision(base), directory);
}

export function parseSeminars(text) {
  const seminars = JSON.parse(text);
  if (!Array.isArray(seminars) || seminars.length === 0 || !seminars.every((seminar) => seminar && Number.isInteger(seminar.number) && typeof seminar.videoId === "string" && seminar.videoId.trim())) {
    throw new Error(`Invalid Hyperseminar manifest ${metadataPath}.`);
  }
  return seminars;
}

function resolveRevision(base) {
  return execFileSync("git", ["rev-parse", "--verify", "--end-of-options", `${base}^{commit}`], gitOptions).trim();
}

function listFiles(revision, path) {
  return execFileSync("git", ["ls-tree", "-r", "-z", "--name-only", revision, "--", path], gitOptions).split("\0").filter(Boolean);
}
