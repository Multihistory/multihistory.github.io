import { expectedResourceUrls } from "./youtube_format.mjs";
import { readFileSync, realpathSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkYouTubeTitle, checkYouTubeDescription, firstStandardSeminarNumber } from "./youtube_format.mjs";
import { metadataPath, parseSeminars, readBaseSeminars } from "./hyperseminar_manifest.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const channelId = "UCDVqBhecL0UYEGo9-FT8YmA";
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
    candidates = selectSeminars(seminars, args.length > 0 ? readBaseSeminars(args[1]) : []);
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

  const errors = await checkPublishedSeminars(candidates, apiKey);
  if (errors.length > 0) {
    console.error("YouTube verification failed.");
    for (const error of errors) console.error(`- ${error.replaceAll(apiKey, "[redacted]")}`);
    process.exitCode = 1;
  } else {
    console.log(`Verified published YouTube metadata for ${candidates.length} Hyperseminar(s).`);
  }
}

export function selectSeminars(seminars, baseSeminars = []) {
  const previousByNumber = new Map(baseSeminars.map((seminar) => [seminar.number, seminar]));
  return seminars.filter((seminar) => {
    if (seminar.number < firstStandardSeminarNumber) return false;
    if (!isDeepStrictEqual(expectedResourceUrls(seminar), expectedResourceUrls(previousByNumber.get(seminar.number)))) return true;
    const previous = previousByNumber.get(seminar.number);
    return !previous || youtubeFields.some((field) => seminar[field] !== previous[field]);
  });
}

export async function checkPublishedSeminars(seminars, apiKey, request = fetch) {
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
      if (snippet.channelId !== channelId) errors.push(`${context}: recording is not on the Multihistory Science YouTube channel.`);
      for (const error of checkYouTubeTitle(seminar, snippet.title)) errors.push(`${context}: ${error}`);
      for (const error of checkYouTubeDescription(snippet.description, seminar)) errors.push(`${context}: ${error}`);
    }
  }
  return errors;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
