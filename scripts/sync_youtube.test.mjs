import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { syncYouTubeMetadata } from "./sync_youtube.mjs";
import { expectedYouTubeTitle, youtubeChannelId } from "./youtube_format.mjs";

const env = {
  YOUTUBE_OAUTH_CLIENT_ID: "client",
  YOUTUBE_OAUTH_CLIENT_SECRET: "secret",
  YOUTUBE_OAUTH_REFRESH_TOKEN: "refresh",
};
const token = { access_token: "access" };
const seminar = {
  number: 6, videoId: "abcdefghijk", title: "Graph limits", speaker: "Ada Smith",
  youtubeDescription: "We discuss sequences of graphs.",
};
const metadata = { categoryId: "27", tags: ["graphs"], defaultLanguage: "en", defaultAudioLanguage: "en" };
const published = {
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
  for (const change of [{ number: 4 }, { youtubeDescription: "" }, { title: "x".repeat(101) }]) {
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
  const desired = { ...seminar, youtubeTopic: "Limits" };
  const snippet = { ...metadata, title: expectedYouTubeTitle(desired), description: desired.youtubeDescription };
  const updated = { ...published, snippet: { ...snippet, channelId: youtubeChannelId } };
  const request = responses(token, { items: [published] }, updated, token, { items: [updated] });
  const options = { apply: true, env, request };
  assert.deepEqual(await syncYouTubeMetadata([desired], options), [{ number: 6, fields: ["title", "description"] }]);
  assert.deepEqual(await syncYouTubeMetadata([desired], options), []);
  const calls = request.mock.calls.map((call) => call.arguments);
  assert.deepEqual(calls.map(([, options]) => options.method ?? "GET"), ["POST", "GET", "PUT", "POST", "GET"]);
  const [[oauthUrl, oauth], [readUrl, read], [writeUrl, write]] = calls;
  assert.equal(String(oauthUrl), "https://oauth2.googleapis.com/token");
  assert.deepEqual(Object.fromEntries(oauth.body), {
    client_id: "client", client_secret: "secret", refresh_token: "refresh", grant_type: "refresh_token",
  });
  assert.ok(readUrl.searchParams.get("part").split(",").includes("status"));
  for (const field of ["privacyStatus", ...Object.keys(metadata)]) {
    assert.ok(readUrl.searchParams.get("fields").includes(field));
  }
  assert.equal(read.headers.Authorization, "Bearer access");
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
  const request = responses(token, { items: [published] }, published);
  await assert.rejects(syncYouTubeMetadata([seminar], { apply: true, env, request }), /#6.*confirm/);
});

test("a newer main after the first update prevents the second write", async () => {
  const next = { ...seminar, number: 7, videoId: "12345678901" };
  const items = [published, { ...published, id: next.videoId }];
  const updated = { ...published, snippet: { ...published.snippet, description: seminar.youtubeDescription } };
  const request = responses(token, { items }, updated);
  const checks = [];
  function beforeUpdate() {
    checks.push(request.mock.callCount());
    if (checks.length === 2) throw new Error("main advanced");
  }

  const options = { apply: true, env, request, beforeUpdate };
  await assert.rejects(syncYouTubeMetadata([seminar, next], options), /main advanced/);
  assert.deepEqual(checks, [2, 3]);
  const calls = request.mock.calls.map((call) => call.arguments[1]);
  assert.deepEqual(calls.map((options) => options.method ?? "GET"), ["POST", "GET", "PUT"]);
  assert.equal(JSON.parse(calls[2].body).id, seminar.videoId);
});
