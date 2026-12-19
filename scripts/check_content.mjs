import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const metadataPath = "src/data/hyperseminars.json";
const coverDirectory = "src/assets/hyperseminar";
const materialDirectory = "public/hyperseminar";
const legacyMaterialUrls = new Set([
  "/hyperseminar/02/multihistory-initial-meeting.pdf",
  "/hyperseminar/03/multihistory-hyperseminar-2026-11-27.pdf",
]);
const siteOrigin = "https://multihistory.org";
const errors = [];

function main() {
  let seminars;
  try {
    seminars = JSON.parse(readFileSync(join(root, metadataPath), "utf8"));
  } catch (error) {
    console.error(`${metadataPath}: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  if (!Array.isArray(seminars) || seminars.length === 0) {
    console.error(`${metadataPath}: expected a nonempty array of Hyperseminars starting with #0.`);
    process.exitCode = 1;
    return;
  }

  const expectedCovers = new Set();
  const expectedMaterials = new Set();
  const referencedLegacyUrls = new Set();
  const videoIds = new Set();
  const seminarDirectories = new Set();
  for (const [number, seminar] of seminars.entries()) {
    const context = `Hyperseminar #${number}`;
    const folder = String(number).padStart(2, "0");
    seminarDirectories.add(folder);
    if (!isObject(seminar)) {
      errors.push(`${context}: expected a record.`);
      continue;
    }
    checkFields(seminar, ["number", "title", "speaker", "videoId", "cover", "resources"], context);
    if (seminar.number !== number) errors.push(`${context}: expected number ${number}, found ${JSON.stringify(seminar.number)}.`);
    if (!isText(seminar.title)) errors.push(`${context}: title must be a nonempty string.`);
    if (seminar.speaker !== null && !isText(seminar.speaker)) errors.push(`${context}: speaker must be a nonempty string or null.`);
    if (typeof seminar.videoId !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(seminar.videoId)) {
      errors.push(`${context}: videoId must be an 11-character YouTube video ID.`);
    } else if (videoIds.has(seminar.videoId)) {
      errors.push(`${context}: duplicate YouTube video ID ${seminar.videoId}.`);
    } else {
      videoIds.add(seminar.videoId);
    }
    const allowedCovers = ["jpg", "png"].map((extension) => `${coverDirectory}/${folder}/thumbnail.${extension}`);
    if (!allowedCovers.includes(seminar.cover)) {
      errors.push(`${context}: cover must be ${allowedCovers.join(" or ")}.`);
    } else {
      expectedCovers.add(seminar.cover);
    }
    checkResources(seminar.resources, folder, context, expectedMaterials, referencedLegacyUrls);
  }

  for (const href of legacyMaterialUrls) {
    if (!referencedLegacyUrls.has(href)) errors.push(`${href}: retain this published legacy material URL in its Hyperseminar record.`);
  }
  checkInventory(coverDirectory, seminarDirectories, expectedCovers);
  checkInventory(materialDirectory, seminarDirectories, expectedMaterials);
  checkBase(seminars, process.argv.slice(2));

  if (errors.length > 0) {
    console.error(`${metadataPath}: content validation failed.`);
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
  } else {
    console.log(`Validated ${seminars.length} Hyperseminars and ${expectedMaterials.size} local material files.`);
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function checkFields(value, allowed, context) {
  for (const field of Object.keys(value)) {
    if (!allowed.includes(field)) errors.push(`${context}: unexpected field ${field}.`);
  }
}

function checkResources(resources, folder, seminarContext, expectedMaterials, referencedLegacyUrls) {
  if (!Array.isArray(resources)) {
    errors.push(`${seminarContext}: resources must be an array.`);
    return;
  }
  const hrefs = new Set();
  for (const [index, resource] of resources.entries()) {
    const context = `${seminarContext}, resource ${index + 1}`;
    if (!isObject(resource)) {
      errors.push(`${context}: expected a resource record.`);
      continue;
    }
    checkFields(resource, ["label", "href", "download"], context);
    if (!isText(resource.label)) errors.push(`${context}: label must be a nonempty string.`);
    if ("download" in resource && typeof resource.download !== "boolean") errors.push(`${context}: download must be boolean when present.`);
    if (!isText(resource.href)) {
      errors.push(`${context}: href must be a nonempty string.`);
      continue;
    }
    if (hrefs.has(resource.href)) errors.push(`${context}: duplicate resource URL ${resource.href}.`);
    hrefs.add(resource.href);

    const pathname = localMaterialPath(resource.href, folder, context);
    if (pathname !== undefined) {
      expectedMaterials.add(`public${pathname}`);
      if (legacyMaterialUrls.has(resource.href)) referencedLegacyUrls.add(resource.href);
    }
  }
}

function localMaterialPath(href, folder, context) {
  const siteRelative = href.startsWith("/") && !href.startsWith("//");
  if ((!siteRelative && !/^https?:\/\//i.test(href)) || /[\s\\]/.test(href) || /%(?![\da-f]{2})/i.test(href)) {
    errors.push(`${context}: expected an HTTP(S) URL or a site-relative path, found ${href}.`);
    return;
  }
  let url;
  let decodedPath;
  try {
    url = new URL(href, siteOrigin);
    if (!siteRelative && url.hostname !== new URL(siteOrigin).hostname) return;
    decodedPath = decodeURIComponent(url.pathname);
    if (siteRelative) {
      const rawPath = href.split(/[?#]/)[0];
      if (/%(?:2f|5c)/i.test(rawPath) || /(?:^|\/)\.{1,2}(?:\/|$)/.test(decodeURIComponent(rawPath))) {
        errors.push(`${context}: use a site-relative path without dot segments or escaped path separators, found ${href}.`);
        return;
      }
    }
  } catch {
    errors.push(`${context}: invalid URL ${href}.`);
    return;
  }
  if (!/^\/hyperseminar\/.+/i.test(decodedPath)) return;
  const pathname = url.pathname;
  const prefix = `/hyperseminar/${folder}/`;
  if (!siteRelative || !pathname.startsWith(prefix) || href.split(/[?#]/)[0] !== pathname) {
    errors.push(`${context}: use a site-relative material URL in ${prefix}, found ${href}.`);
    return;
  }
  const filename = pathname.slice(prefix.length);
  if (!legacyMaterialUrls.has(pathname) && !/^[a-z0-9]+(?:_[a-z0-9]+)*\.[a-z0-9]+$/.test(filename)) {
    errors.push(`${context}: material filename must be lowercase snake_case with a lowercase extension, found ${filename}.`);
    return;
  }
  return pathname;
}

function checkInventory(directory, seminarDirectories, expectedFiles) {
  const actualFiles = new Set();
  for (const folder of listEntries(directory)) {
    if (folder.name === ".DS_Store") continue;
    const folderPath = `${directory}/${folder.name}`;
    if (!folder.isDirectory() || !seminarDirectories.has(folder.name)) {
      errors.push(`${folderPath}: expected a directory matching an existing, padded Hyperseminar number.`);
      continue;
    }
    for (const file of listEntries(folderPath)) {
      if (file.name === ".DS_Store") continue;
      const filePath = `${folderPath}/${file.name}`;
      if (!file.isFile()) {
        errors.push(`${filePath}: expected a regular file.`);
        continue;
      }
      if (lstatSync(join(root, filePath)).size === 0) errors.push(`${filePath}: file is empty.`);
      actualFiles.add(filePath);
    }
  }
  for (const file of expectedFiles) {
    if (!actualFiles.has(file)) errors.push(`${file}: referenced file is missing or has different capitalization.`);
  }
  for (const file of actualFiles) {
    if (!expectedFiles.has(file)) errors.push(`${file}: file is not referenced in ${metadataPath}.`);
  }
}

function listEntries(directory) {
  try {
    const path = join(root, directory);
    if (!lstatSync(path).isDirectory()) {
      errors.push(`${directory}: expected a regular directory.`);
      return [];
    }
    return readdirSync(path, { withFileTypes: true });
  } catch (error) {
    if (error.code !== "ENOENT") errors.push(`${directory}: ${error.message}`);
    return [];
  }
}

function checkBase(seminars, args) {
  if (args.length === 0) return;
  if (args.length !== 2 || args[0] !== "--base") {
    errors.push("Usage: node scripts/check_content.mjs [--base <git-revision>]");
    return;
  }
  let baseSeminars;
  try {
    const options = { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
    const revision = execFileSync("git", ["rev-parse", "--verify", "--end-of-options", `${args[1]}^{commit}`], options).trim();
    const listing = execFileSync("git", ["ls-tree", "-r", "--name-only", revision, "--", metadataPath], options).trim();
    if (listing.length === 0) return;
    baseSeminars = JSON.parse(execFileSync("git", ["show", `${revision}:${metadataPath}`], options));
  } catch (error) {
    errors.push(`Cannot read base revision ${args[1]}: ${error.stderr?.trim() || error.message}`);
    return;
  }
  if (!Array.isArray(baseSeminars) || !baseSeminars.every((seminar) => isObject(seminar) && Number.isInteger(seminar.number) && isText(seminar.videoId))) {
    errors.push(`Base revision ${args[1]}: invalid Hyperseminar manifest.`);
    return;
  }
  const numbers = new Set(seminars.filter(isObject).map((seminar) => seminar.number));
  const numbersByVideo = new Map(seminars.filter(isObject).map((seminar) => [seminar.videoId, seminar.number]));
  for (const previous of baseSeminars) {
    if (!numbers.has(previous.number)) errors.push(`Hyperseminar #${previous.number}: previously published numbers must be retained.`);
    if (numbersByVideo.has(previous.videoId) && numbersByVideo.get(previous.videoId) !== previous.number) {
      errors.push(`Hyperseminar #${previous.number}: YouTube video ${previous.videoId} was previously associated with this number and must remain there.`);
    }
  }
}

main();
