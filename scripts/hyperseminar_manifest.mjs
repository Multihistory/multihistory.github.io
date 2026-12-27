import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
export const metadataPath = "src/data/hyperseminars.json";

export function readBaseSeminars(base) {
  const options = { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
  const revision = execFileSync("git", ["rev-parse", "--verify", "--end-of-options", `${base}^{commit}`], options).trim();
  const listing = execFileSync("git", ["ls-tree", "-r", "--name-only", revision, "--", metadataPath], options).trim();
  if (listing.length === 0) return [];
  return parseSeminars(execFileSync("git", ["show", `${revision}:${metadataPath}`], options));
}

export function parseSeminars(text) {
  const seminars = JSON.parse(text);
  if (!Array.isArray(seminars) || seminars.length === 0 || !seminars.every((seminar) => seminar && Number.isInteger(seminar.number) && typeof seminar.videoId === "string" && seminar.videoId.trim())) {
    throw new Error(`Invalid Hyperseminar manifest ${metadataPath}.`);
  }
  return seminars;
}
