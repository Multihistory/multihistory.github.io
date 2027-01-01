import { expectedResourceUrls } from "./youtube_format.mjs";
import { readFileSync, realpathSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkYouTubeTitle, checkYouTubeDescription, expectedYouTubeDescription, firstStandardSeminarNumber, youtubeChannelId, youtubeFormatPaths } from "./youtube_format.mjs";
import { fileMatchesBase, metadataPath, parseSeminars, readBaseSeminars } from "./hyperseminar_manifest.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const youtubeFields = ["number", "videoId", "title", "speaker", "youtubeTopic"];

async function main(args) {
  if (args.length > 0 && (args.length !== 2 || args[0] !== "--base")) {
    console.error("Usage: node scripts/check_youtube.mjs [--base <git-revision>]");
    process.exitCode = 1;
    return;
  }

  let candidates;
  try {
    const seminars = parseSeminars(readFileSync(join(root, metadataPath), "utf8"));
    const base = args[1];
    const formatChanged = base !== undefined && youtubeFormatPaths.some((path) => !fileMatchesBase(base, path));
    candidates = selectSeminars(seminars, base === undefined ? [] : readBaseSeminars(base), { formatChanged });
  } catch (error) {
    console.error(`Cannot select Hyperseminars to verify: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (candidates.length === 0) {
    console.log("No new or changed Hyperseminar YouTube metadata to verify.");
    return;
  }
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    console.error("YouTube verification requires YOUTUBE_API_KEY. Configure this repository's Actions secret, or set it in the local environment when running the check manually.");
    process.exitCode = 1;
    return;
  }

  const errors = await checkPublishedSeminars(candidates, apiKey, fetch, { allowManagedChanges: args.length > 0 });
  if (errors.length > 0) {
    console.error("YouTube verification failed.");
    for (const error of errors) console.error(`- ${error.replaceAll(apiKey, "[redacted]")}`);
    process.exitCode = 1;
  } else {
    console.log(`Verified published YouTube metadata for ${candidates.length} Hyperseminar(s).`);
  }
}

export function selectSeminars(seminars, baseSeminars = [], { formatChanged = false } = {}) {
  const previousByNumber = new Map(baseSeminars.map((seminar) => [seminar.number, seminar]));
  return seminars.filter((seminar) => {
    if (seminar.number < firstStandardSeminarNumber) return false;
    if (!isDeepStrictEqual(expectedResourceUrls(seminar), expectedResourceUrls(previousByNumber.get(seminar.number)))) return true;
    const previous = previousByNumber.get(seminar.number);
    if (!previous || youtubeFields.some((field) => seminar[field] !== previous[field])) return true;
    if (!Object.hasOwn(seminar, "youtubeDescription")) return false;
    return formatChanged || !Object.hasOwn(previous, "youtubeDescription")
      || expectedYouTubeDescription(seminar) !== expectedYouTubeDescription(previous);
  });
}

export async function checkPublishedSeminars(seminars, apiKey, request = fetch, { allowManagedChanges = false } = {}) {
  const errors = [];
  for (let offset = 0; offset < seminars.length; offset += 50) {
    const batch = seminars.slice(offset, offset + 50);
    const url = new URL("https://youtube.googleapis.com/youtube/v3/videos");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("id", batch.map((seminar) => seminar.videoId).join(","));
    url.searchParams.set("fields", "items(id,snippet(channelId,title,description))");

    let response;
    let body;
    try {
      response = await request(url, {
        headers: { "X-Goog-Api-Key": apiKey },
        signal: AbortSignal.timeout(15000),
        redirect: "error",
      });
      if (!response.ok) {
        errors.push(`YouTube Data API returned HTTP ${response.status}. Check the API key, enabled API, quota and service availability.`);
        break;
      }
      body = await response.json();
    } catch (error) {
      errors.push(error?.name === "TimeoutError" ? "YouTube Data API request timed out." : "Could not retrieve a valid response from the YouTube Data API.");
      break;
    }
    if (!Array.isArray(body?.items)) {
      errors.push("The YouTube Data API response did not contain a video list.");
      break;
    }
    const itemsById = new Map(body.items.filter((item) => item && typeof item.id === "string").map((item) => [item.id, item.snippet]));
    for (const seminar of batch) {
      const context = `Hyperseminar #${seminar.number} (${seminar.videoId})`;
      if (!itemsById.has(seminar.videoId)) {
        errors.push(`${context}: YouTube did not return the recording. Verify its ID and public accessibility.`);
        continue;
      }
      const snippet = itemsById.get(seminar.videoId);
      if (!snippet || typeof snippet.title !== "string" || typeof snippet.description !== "string") {
        errors.push(`${context}: YouTube did not return complete recording metadata.`);
        continue;
      }
      if (snippet.channelId !== youtubeChannelId) errors.push(`${context}: recording is not on the Multihistory Science YouTube channel.`);
      if (allowManagedChanges && Object.hasOwn(seminar, "youtubeDescription")) continue;
      for (const error of checkYouTubeTitle(seminar, snippet.title)) errors.push(`${context}: ${error}`);
      for (const error of checkYouTubeDescription(snippet.description, seminar)) errors.push(`${context}: ${error}`);
      if (Object.hasOwn(seminar, "youtubeDescription") && snippet.description !== expectedYouTubeDescription(seminar)) {
        errors.push(`${context}: the published description differs from youtubeDescription.`);
      }
    }
  }
  return errors;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
