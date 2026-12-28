import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { metadataPath, parseSeminars } from "./hyperseminar_manifest.mjs";
import { checkManagedYouTubeDescription, checkYouTubeTitle, expectedYouTubeTitle, youtubeChannelId } from "./youtube_format.mjs";

const videosEndpoint = "https://youtube.googleapis.com/youtube/v3/videos";
const root = new URL("../", import.meta.url);

async function main(args) {
  try {
    const [option, mainSha] = args;
    const apply = args.length === 2 && option === "--apply" && /^[0-9a-f]{40}$/.test(mainSha);
    if (args.length > 0 && !apply) {
      throw new Error("Usage: npm run sync:youtube -- [--apply <main-sha>]");
    }
    if (apply && readMainTip() !== mainSha) {
      console.log("Skipping YouTube synchronization for an older revision of main.");
      return;
    }
    const seminars = parseSeminars(readFileSync(new URL(metadataPath, root), "utf8"));
    const changes = await syncYouTubeMetadata(seminars, {
      apply,
      beforeUpdate: () => {
        if (readMainTip() !== mainSha) {
          throw new Error("main advanced during YouTube synchronization. Remaining updates were skipped.");
        }
      },
    });
    for (const { number, fields } of changes) {
      console.log(`Hyperseminar #${number}: ${apply ? "updated" : "would update"} ${fields.join(" and ")}.`);
    }
    if (changes.length === 0) console.log("No managed YouTube metadata changes.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

export async function syncYouTubeMetadata(seminars, { apply = false, beforeUpdate = () => {}, env = process.env, request = fetch } = {}) {
  const managed = seminars.filter((seminar) => Object.hasOwn(seminar, "youtubeDescription"));
  if (managed.length === 0) return [];
  const videoIds = new Set(seminars.map((seminar) => seminar.videoId));
  if (videoIds.size !== seminars.length || [...videoIds].some((id) => !/^[A-Za-z0-9_-]{11}$/.test(id))) {
    throw new Error("YouTube synchronization requires a unique 11-character video ID for each Hyperseminar.");
  }
  for (const seminar of managed) {
    const errors = [...checkYouTubeTitle(seminar), ...checkManagedYouTubeDescription(seminar)];
    if (errors.length > 0) throw new Error(`Hyperseminar #${seminar.number}: ${errors.join(" ")}`);
  }

  const headers = apply
    ? { Authorization: `Bearer ${await getAccessToken(env, request)}` }
    : { "X-Goog-Api-Key": required(env, "YOUTUBE_API_KEY") };
  const changes = [];
  for (let offset = 0; offset < managed.length; offset += 50) {
    const batch = managed.slice(offset, offset + 50);
    const url = new URL(videosEndpoint);
    url.searchParams.set("part", "snippet,status");
    url.searchParams.set("id", batch.map((seminar) => seminar.videoId).join(","));
    url.searchParams.set("fields", "items(id,status(privacyStatus),snippet(channelId,title,description,categoryId,tags,defaultLanguage,defaultAudioLanguage))");
    const response = await requestJson(request, url, { headers }, "Read YouTube metadata");
    if (!Array.isArray(response?.items)) throw new Error("YouTube did not return a video list.");
    const videos = new Map(response.items.map((video) => [video.id, video]));
    for (const seminar of batch) {
      const video = videos.get(seminar.videoId);
      const current = video?.snippet;
      if (current?.channelId !== youtubeChannelId) {
        throw new Error(`Hyperseminar #${seminar.number}: recording is missing or belongs to a different YouTube channel.`);
      }
      if (!["public", "unlisted"].includes(video.status?.privacyStatus)) {
        throw new Error(`Hyperseminar #${seminar.number}: recording must be public or unlisted.`);
      }
      if (typeof current.title !== "string" || typeof current.description !== "string" || !current.categoryId) {
        throw new Error(`Hyperseminar #${seminar.number}: YouTube returned an incomplete video snippet.`);
      }
      const title = expectedYouTubeTitle(seminar);
      const description = seminar.youtubeDescription;
      const fields = [];
      const titleChanged = title.normalize("NFC") !== current.title.normalize("NFC");
      if (titleChanged) fields.push("title");
      if (description !== current.description) fields.push("description");
      if (fields.length === 0) continue;

      const snippet = { title: titleChanged ? title : current.title, description, categoryId: current.categoryId };
      for (const field of ["tags", "defaultLanguage", "defaultAudioLanguage"]) {
        if (Object.hasOwn(current, field)) snippet[field] = current[field];
      }
      changes.push({ number: seminar.number, id: seminar.videoId, fields, snippet });
    }
  }

  if (apply) {
    for (const { number, id, snippet } of changes) {
      beforeUpdate();
      const response = await requestJson(request, `${videosEndpoint}?part=snippet`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ id, snippet }),
      }, `Update Hyperseminar #${number}`);
      if (response?.id !== id || response.snippet?.title?.normalize("NFC") !== snippet.title.normalize("NFC") ||
          response.snippet?.description !== snippet.description) {
        throw new Error(`Hyperseminar #${number}: YouTube did not confirm the requested title and description.`);
      }
    }
  }
  return changes.map(({ number, fields }) => ({ number, fields }));
}

function readMainTip() {
  try {
    const ref = execFileSync("git", ["ls-remote", "--exit-code", "origin", "refs/heads/main"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 15000,
    });
    return ref.split("\t")[0];
  } catch {
    throw new Error("Could not verify the current revision of main on origin.");
  }
}

async function getAccessToken(env, request) {
  const body = new URLSearchParams({
    client_id: required(env, "YOUTUBE_OAUTH_CLIENT_ID"),
    client_secret: required(env, "YOUTUBE_OAUTH_CLIENT_SECRET"),
    refresh_token: required(env, "YOUTUBE_OAUTH_REFRESH_TOKEN"),
    grant_type: "refresh_token",
  });
  const response = await requestJson(request, "https://oauth2.googleapis.com/token", { method: "POST", body }, "Refresh YouTube OAuth token");
  if (typeof response?.access_token !== "string" || !response.access_token) {
    throw new Error("Google did not return a YouTube access token.");
  }
  return response.access_token;
}

function required(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Set ${name} before running YouTube synchronization.`);
  return value;
}

async function requestJson(request, url, options, context) {
  let response;
  try {
    response = await request(url, { ...options, signal: AbortSignal.timeout(15000), redirect: "error" });
  } catch {
    throw new Error(`${context}: could not reach the API.`);
  }
  if (!response.ok) throw new Error(`${context}: API returned HTTP ${response.status}.`);
  try {
    return await response.json();
  } catch {
    throw new Error(`${context}: API returned invalid JSON.`);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
