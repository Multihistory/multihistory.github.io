import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkManagedYouTubeDescription, checkYouTubeTitle, firstStandardSeminarNumber } from "./youtube_format.mjs";
import { metadataPath, readBaseSeminars } from "./hyperseminar_manifest.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const coverDirectory = "src/assets/hyperseminar";
const materialDirectory = "public/hyperseminar";
const site = new URL("https://multihistory.org");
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
    checkFields(seminar, ["number", "date", "title", "speaker", "videoId", "cover", "resources", "youtubeTopic", "youtubeDescription"], context);
    if (seminar.number !== number) errors.push(`${context}: expected number ${number}, found ${JSON.stringify(seminar.number)}.`);
    if (!isDate(seminar.date)) {
      errors.push(`${context}: date must be a calendar date in YYYY-MM-DD format.`);
    }
    if (!isText(seminar.title) || seminar.title !== seminar.title.trim() || /[\r\n\u2028\u2029]/.test(seminar.title)) {
      errors.push(`${context}: title must be a nonempty, trimmed line.`);
    } else if (/\s[-—]\s/u.test(seminar.title)) {
      errors.push(`${context}: use a spaced en dash (–) before a subtitle.`);
    }
    if (seminar.speaker !== null && !isText(seminar.speaker)) errors.push(`${context}: speaker must be a nonempty string or null.`);
    if ("youtubeTopic" in seminar && !isText(seminar.youtubeTopic)) errors.push(`${context}: youtubeTopic must be a nonempty string when present.`);
    if (number >= firstStandardSeminarNumber) {
      for (const error of checkYouTubeTitle(seminar)) errors.push(`${context}: ${error}`);
    }
    if (Object.hasOwn(seminar, "youtubeDescription")) {
      for (const error of checkManagedYouTubeDescription(seminar)) errors.push(`${context}: ${error}`);
    }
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
    checkResources(seminar, folder, context, expectedMaterials);
  }

  const foundingResources = seminars[2]?.resources;
  const foundingPresentations = Array.isArray(foundingResources)
    ? foundingResources.filter((resource) => resource?.kind === "presentation")
    : [];
  const foundingHref = foundingPresentations[0]?.href;
  if (foundingPresentations.length !== 1 ||
    typeof foundingHref !== "string" ||
    !/^~\/hyperseminar\/02\/[^/?#]+\.pdf(?:[?#]|$)/.test(foundingHref)) {
    errors.push('Hyperseminar #2: include one local PDF with kind "presentation" for the founding meeting links.');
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

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function checkFields(value, allowed, context) {
  for (const field of Object.keys(value)) {
    if (!allowed.includes(field)) errors.push(`${context}: unexpected field ${field}.`);
  }
}

function checkResources({ resources, date }, folder, seminarContext, expectedMaterials) {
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
    checkFields(resource, ["label", "href", "download", "kind"], context);
    if (!isText(resource.label)) errors.push(`${context}: label must be a nonempty string.`);
    if ("download" in resource && typeof resource.download !== "boolean") errors.push(`${context}: download must be boolean when present.`);
    if ("kind" in resource && resource.kind !== "presentation") errors.push(`${context}: kind must be "presentation" when present.`);
    if (!isText(resource.href)) {
      errors.push(`${context}: href must be a nonempty string.`);
      continue;
    }
    if (hrefs.has(resource.href)) errors.push(`${context}: duplicate resource URL ${resource.href}.`);
    hrefs.add(resource.href);

    const material = localMaterialPath(resource.href, folder, context);
    if (material) {
      const filename = material.split("/").at(-1);
      const match = filename.match(/^[a-z0-9]+(?:-[a-z0-9]+)+-(\d{4}-\d{2}-\d{2})\.[a-z0-9]+$/);
      if (!match) {
        errors.push(`${context}: use a lowercase topic and material kind followed by YYYY-MM-DD and a lowercase extension, found ${filename}.`);
      } else if (match[1] !== date || !isDate(date)) {
        errors.push(`${context}: material filename date must match the Hyperseminar date, found ${filename}.`);
      }
      expectedMaterials.add(material);
    }
  }
}

function localMaterialPath(href, folder, context) {
  const siteRelative = href.startsWith("~/") && !href.startsWith("~//");
  if ((!siteRelative && !/^https?:\/\//i.test(href)) || /[\s\\]/.test(href) || /%(?![\da-f]{2})/i.test(href)) {
    errors.push(`${context}: expected an HTTP(S) URL or a site-relative ~/path, found ${href}.`);
    return;
  }
  let url;
  let decodedPath;
  try {
    url = new URL(siteRelative ? href.slice(1) : href, site);
    if (!siteRelative) {
      if (url.hostname === site.hostname) {
        errors.push(`${context}: use a site-relative ~/path for links to this site, found ${href}.`);
      }
      return;
    }
    decodedPath = decodeURIComponent(url.pathname);
    const rawPath = href.slice(1).split(/[?#]/)[0];
    if (/%(?:2f|5c)/i.test(rawPath) || /(?:^|\/)\.{1,2}(?:\/|$)/.test(decodeURIComponent(rawPath))) {
      errors.push(`${context}: use a site-relative path without dot segments or escaped path separators, found ${href}.`);
      return;
    }
  } catch {
    errors.push(`${context}: invalid URL ${href}.`);
    return;
  }
  if (!/^\/hyperseminar\/.+/i.test(decodedPath)) return;
  const pathname = url.pathname;
  const prefix = `/hyperseminar/${folder}/`;
  const filename = pathname.slice(prefix.length);
  if (!pathname.startsWith(prefix) || href.split(/[?#]/)[0] !== `~${pathname}` || !/^[a-z0-9][a-z0-9._-]*\.[a-z0-9]+$/i.test(filename)) {
    errors.push(`${context}: use a direct material file path within ~${prefix}, found ${href}.`);
    return;
  }
  return `public${pathname}`;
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
    baseSeminars = readBaseSeminars(args[1]);
  } catch (error) {
    errors.push(`Cannot read base revision ${args[1]}: ${error.stderr?.trim() || error.message}`);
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
