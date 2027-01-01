import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mock, test } from "node:test";
import { syncYouTubeMetadata } from "./sync_youtube.mjs";
import { expectedYouTubeDescription, expectedYouTubeTitle, youtubeChannelId } from "./youtube_format.mjs";

const env = {
  YOUTUBE_OAUTH_CLIENT_ID: "client",
  YOUTUBE_OAUTH_CLIENT_SECRET: "secret",
  YOUTUBE_OAUTH_REFRESH_TOKEN: "refresh",
};
const token = { access_token: "access" };
const seminar = {
  number: 6, videoId: "abcdefghijk", title: "Graph limits", speaker: "Ada Smith",
  resources: [],
  youtubeDescription: { abstract: "We discuss sequences of graphs." },
};
const metadata = { categoryId: "27", tags: ["graphs"], defaultLanguage: "en", defaultAudioLanguage: "en" };
const published = {
  etag: '"original"',
  id: seminar.videoId,
  status: { privacyStatus: "public" },
  snippet: { channelId: youtubeChannelId, title: expectedYouTubeTitle(seminar), description: "Earlier abstract.", ...metadata },
};

function responses(...bodies) {
  return mock.fn(async () => Response.json(bodies.shift()));
}

test("unmanaged recordings need no credentials or requests", async () => {
  const request = responses();
  const { youtubeDescription, ...unmanaged } = seminar;
  assert.deepEqual(await syncYouTubeMetadata([unmanaged], { apply: true, env: {}, request }), []);
  assert.equal(request.mock.callCount(), 0);
});

test("validates the entire selection before requesting credentials or writing", async () => {
  const request = responses();
  for (const change of [{ number: 4 }, { youtubeDescription: { abstract: "" } }, { title: "x".repeat(101) }]) {
    const invalid = { ...seminar, number: 7, videoId: "12345678901", ...change };
    await assert.rejects(syncYouTubeMetadata([seminar, invalid], { apply: true, env, request }), /Hyperseminar #/);
  }
  assert.equal(request.mock.callCount(), 0);
});

test("refuses a shared video ID before OAuth even when the other recording is unmanaged", async () => {
  const request = responses();
  const { youtubeDescription, ...unmanaged } = seminar;
  await assert.rejects(syncYouTubeMetadata([seminar, { ...unmanaged, number: 7 }], { apply: true, env, request }), /unique 11-character video ID/);
  assert.equal(request.mock.callCount(), 0);
});

test("preview reports only changed fields and uses just a public metadata read", async () => {
  const request = responses({ items: [published] });
  const changes = await syncYouTubeMetadata([seminar], { env: { YOUTUBE_API_KEY: "key" }, request });
  assert.deepEqual(changes, [{ number: 6, fields: ["description"] }]);
  assert.equal(request.mock.callCount(), 1);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(options.method ?? "GET", "GET");
  assert.deepEqual(options.headers, { "X-Goog-Api-Key": "key" });
  assert.equal(url.searchParams.get("id"), seminar.videoId);
  assert.equal(url.searchParams.has("key"), false);
});

test("apply refreshes OAuth, preserves snippet settings and skips a second write on rerun", async () => {
  const desired = {
    ...seminar, youtubeTopic: "Limits",
    resources: [{ label: "Slides", href: "~/hyperseminar/06/slides.pdf" }],
  };
  const latest = { categoryId: "28", tags: ["limits"], defaultLanguage: "de", defaultAudioLanguage: "fr" };
  const fresh = { ...published, etag: '"fresh"', snippet: { ...published.snippet, ...latest } };
  const snippet = { ...latest, title: expectedYouTubeTitle(desired), description: expectedYouTubeDescription(desired) };
  const updated = { ...published, snippet: { ...snippet, channelId: youtubeChannelId } };
  const request = responses(token, { items: [published] }, { items: [fresh] }, updated, token, { items: [updated] });
  const options = { apply: true, env, request };
  assert.deepEqual(await syncYouTubeMetadata([desired], options), [{ number: 6, fields: ["title", "description"] }]);
  assert.deepEqual(await syncYouTubeMetadata([desired], options), []);
  const calls = request.mock.calls.map((call) => call.arguments);
  assert.deepEqual(calls.map(([, options]) => options.method ?? "GET"), ["POST", "GET", "GET", "PUT", "POST", "GET"]);
  const [[oauthUrl, oauth], [readUrl, read], [freshUrl], [writeUrl, write]] = calls;
  assert.equal(String(oauthUrl), "https://oauth2.googleapis.com/token");
  assert.deepEqual(Object.fromEntries(oauth.body), {
    client_id: "client", client_secret: "secret", refresh_token: "refresh", grant_type: "refresh_token",
  });
  assert.ok(readUrl.searchParams.get("part").split(",").includes("status"));
  for (const field of ["privacyStatus", ...Object.keys(metadata)]) {
    assert.ok(readUrl.searchParams.get("fields").includes(field));
  }
  assert.equal(read.headers.Authorization, "Bearer access");
  assert.equal(freshUrl.searchParams.get("id"), seminar.videoId);
  assert.ok(freshUrl.searchParams.get("fields").includes("etag"));
  assert.equal(write.headers["If-Match"], fresh.etag);
  assert.equal(write.headers.Authorization, "Bearer access");
  assert.equal(String(writeUrl), "https://youtube.googleapis.com/youtube/v3/videos?part=snippet");
  assert.deepEqual(JSON.parse(write.body), { id: seminar.videoId, snippet });
});

test("a wrong channel in the last batch prevents writes to every recording", async () => {
  const records = Array.from({ length: 51 }, (_, index) => ({
    ...seminar, number: 6 + index, videoId: String(index).padStart(11, "0"),
  }));
  const items = records.map(({ videoId }) => ({ ...published, id: videoId, snippet: { ...published.snippet } }));
  items[50].snippet.channelId = "other-channel";
  const request = responses(token, { items: items.slice(0, 50) }, { items: items.slice(50) });
  await assert.rejects(syncYouTubeMetadata(records, { apply: true, env, request }), /#56.*channel/);
  assert.deepEqual(request.mock.calls.map(({ arguments: [, options] }) => options.method ?? "GET"), ["POST", "GET", "GET"]);
});

test("a recording made private after review blocks all writes", async () => {
  const next = { ...seminar, number: 7, videoId: "12345678901" };
  const hidden = { ...published, id: next.videoId, status: { privacyStatus: "private" } };
  const request = responses(token, { items: [published, hidden] });
  await assert.rejects(syncYouTubeMetadata([seminar, next], { apply: true, env, request }), /#7.*(private|public)/);
  assert.equal(request.mock.callCount(), 2);
});

test("a successful HTTP response must confirm the new metadata", async () => {
  const request = responses(token, { items: [published] }, { items: [published] }, published);
  await assert.rejects(syncYouTubeMetadata([seminar], { apply: true, env, request }), /#6.*confirm/);
});

test("a successful update that drops a tag is reported", async () => {
  const updated = { ...published, snippet: { ...published.snippet, description: expectedYouTubeDescription(seminar), tags: [] } };
  const request = responses(token, { items: [published] }, { items: [published] }, updated);
  await assert.rejects(syncYouTubeMetadata([seminar], { apply: true, env, request }), /#6.*tags/);
});

test("a newer main after the first update prevents the second write", async () => {
  const next = { ...seminar, number: 7, videoId: "12345678901" };
  const items = [published, { ...published, id: next.videoId }];
  const updated = { ...published, snippet: { ...published.snippet, description: expectedYouTubeDescription(seminar) } };
  const request = responses(token, { items }, { items: [items[0]] }, updated, { items: [items[1]] });
  const checks = [];
  function beforeUpdate() {
    checks.push(request.mock.callCount());
    if (checks.length === 2) throw new Error("main advanced");
  }

  const options = { apply: true, env, request, beforeUpdate };
  await assert.rejects(syncYouTubeMetadata([seminar, next], options), /main advanced/);
  assert.deepEqual(checks, [3, 5]);
  const calls = request.mock.calls.map((call) => call.arguments[1]);
  assert.deepEqual(calls.map((options) => options.method ?? "GET"), ["POST", "GET", "GET", "PUT", "GET"]);
  assert.equal(JSON.parse(calls[3].body).id, seminar.videoId);
});

test("apply rechecks visibility, channel, tags and video ETag just before writing", async () => {
  for (const [video, error] of [
    [{ ...published, status: { privacyStatus: "private" } }, /public or unlisted/],
    [{ ...published, snippet: { ...published.snippet, channelId: "another" } }, /channel/],
    [{ ...published, snippet: { ...published.snippet, tags: ["x"] } }, /tags/],
    [{ ...published, etag: undefined }, /ETag/],
  ]) {
    const request = responses(token, { items: [published] }, { items: [video] });
    await assert.rejects(syncYouTubeMetadata([seminar], { apply: true, env, request }), error);
    assert.deepEqual(request.mock.calls.map(({ arguments: [, options] }) => options.method ?? "GET"), ["POST", "GET", "GET"]);
  }
});

test("a concurrent edit stops the sync without an unconditional retry", async () => {
  const fresh = { ...published, etag: "bare-token" };
  const request = responses(token, { items: [published] }, { items: [fresh] });
  request.mock.mockImplementationOnce(async () => new Response(null, { status: 412 }), 3);
  await assert.rejects(syncYouTubeMetadata([seminar], { apply: true, env, request }), /HTTP 412/);
  assert.equal(request.mock.callCount(), 4);
  assert.equal(request.mock.calls[3].arguments[1].headers["If-Match"], '"bare-token"');
});

test("a recording that now matches needs no write", async () => {
  const match = { ...published, snippet: { ...published.snippet, description: expectedYouTubeDescription(seminar) } };
  const request = responses(token, { items: [published] }, { items: [match] });
  assert.deepEqual(await syncYouTubeMetadata([seminar], { apply: true, env, request }), []);
  assert.equal(request.mock.callCount(), 3);
});

const longTags = ["a", "b", "c", "d"].map((letter) => letter.repeat(100));

test("lossy tags on a later recording stop all writes at preflight", async () => {
  const next = { ...seminar, number: 7, videoId: "12345678901" };
  for (const tags of [["a"], ["é"], ["graphs", "graphs"], ["a".repeat(101)], [...longTags, "a " + "b".repeat(93)]]) {
    const video = { ...published, id: next.videoId, snippet: { ...published.snippet, tags } };
    const request = responses(token, { items: [published, video] });
    await assert.rejects(syncYouTubeMetadata([seminar, next], { apply: true, env, request }), /#7.*tags/);
    assert.equal(request.mock.callCount(), 2);
  }
});

test("accepts a single Greek character and exactly 500 characters including spaces and quotes", async () => {
  const tags = [...longTags, "a " + "b".repeat(90), "π"];
  const video = { ...published, snippet: { ...published.snippet, tags } };
  const request = responses({ items: [video] });
  assert.deepEqual(await syncYouTubeMetadata([seminar], { env: { YOUTUBE_API_KEY: "key" }, request }), [{ number: 6, fields: ["description"] }]);
});

test("apply reads the verified main manifest even on a dirty feature branch", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "youtube-sync-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const options = { cwd, encoding: "utf8", env: { PATH: process.env.PATH, HOME: cwd } };
  const git = (...args) => execFileSync("git", args, options).trim();
  git("init", "--quiet", "-b", "main");
  git("remote", "add", "origin", ".");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  mkdirSync(join(cwd, "src/data"), { recursive: true });
  const settings = join(cwd, "src/data/site.ts");
  copyFileSync(new URL("../src/data/site.ts", import.meta.url), settings);
  mkdirSync(join(cwd, "scripts"));
  for (const name of ["sync_youtube.mjs", "youtube_format.mjs", "hyperseminar_manifest.mjs"]) {
    copyFileSync(new URL(name, import.meta.url), join(cwd, "scripts", name));
  }
  const path = join(cwd, "src/data/hyperseminars.json");
  const { youtubeDescription, ...unmanaged } = seminar;
  writeFileSync(path, JSON.stringify([unmanaged]));
  git("add", "src", "scripts");
  git("commit", "--quiet", "-m", "main");
  const main = git("rev-parse", "HEAD");
  git("switch", "--quiet", "-c", "feature");
  writeFileSync(path, JSON.stringify([seminar]));
  git("commit", "--quiet", "-am", "feature");
  writeFileSync(path, "invalid local JSON");
  const output = execFileSync(process.execPath, ["scripts/sync_youtube.mjs", "--apply", main], options);
  assert.match(output, /No managed YouTube metadata changes/);

  writeFileSync(settings, 'export const site = { url: "https://staging.example.org", base: "/preview" }; export const href = (path) => path;');
  assert.throws(() => execFileSync(process.execPath, ["scripts/sync_youtube.mjs", "--apply", main], {
    ...options,
    stdio: ["ignore", "pipe", "pipe"],
  }), /src\/data\/site\.ts differs from the deployed revision/);
});
