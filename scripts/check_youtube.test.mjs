import assert from "node:assert/strict";
import test from "node:test";
import { checkPublishedSeminars, selectSeminars } from "./check_youtube.mjs";
import { expectedYouTubeTitle } from "./youtube_format.mjs";

const channelId = "UCDVqBhecL0UYEGo9-FT8YmA";

function seminar(number) {
  return { number, title: "A mathematical question", speaker: "Kai Cieliebak", videoId: `v${String(number).padStart(10, "0")}` };
}

function video(record) {
  return {
    id: record.videoId,
    snippet: { channelId, title: expectedYouTubeTitle(record), description: "A discussion of a mathematical question." },
  };
}

test("selects new or changed metadata from #5 onward", () => {
  const legacy = seminar(4);
  const current = seminar(5);
  const next = seminar(6);
  assert.deepEqual(selectSeminars([legacy, current]), [current]);
  assert.deepEqual(selectSeminars([legacy, current], [legacy, current]), []);
  assert.deepEqual(selectSeminars([legacy, current, next], [legacy, current]), [next]);
  assert.deepEqual(selectSeminars([{ ...legacy, title: "Changed title" }, current], [legacy, current]), []);
  for (const change of [
    { title: "Revised title" }, { speaker: null }, { videoId: "abcdefghijk" }, { youtubeTopic: "Short topic" },
  ]) {
    const changed = { ...current, ...change };
    assert.deepEqual(selectSeminars([legacy, changed], [legacy, current]), [changed]);
  }
  assert.deepEqual(selectSeminars([{ ...current, resources: [] }], [current]), []);
});

test("changes to website resource URLs trigger verification from #6 onward", () => {
  const paper = { label: "Paper", href: "https://arxiv.org/abs/1234.56789" };
  const slides = { label: "Slides", href: "~/hyperseminar/06/slides.pdf" };
  const record = { ...seminar(6), resources: [paper, slides] };
  assert.deepEqual(selectSeminars([record], [seminar(6)]), [record]);
  assert.deepEqual(selectSeminars([seminar(6)], [record]), [seminar(6)]);
  assert.deepEqual(selectSeminars([{ ...record, resources: [slides, { ...paper, label: "Article" }] }], [record]), []);
  assert.deepEqual(selectSeminars([{ ...seminar(5), resources: [paper] }], [seminar(5)]), []);
});

test("fetches at most 50 IDs at a time without putting the API key in the URL", async () => {
  const records = Array.from({ length: 51 }, (_, index) => seminar(index + 6));
  const batchSizes = [];
  const request = async (url, options) => {
    assert.equal(url.origin, "https://youtube.googleapis.com");
    assert.equal(url.searchParams.get("part"), "snippet");
    assert.equal(url.searchParams.get("key"), null);
    assert.equal(options.headers["X-Goog-Api-Key"], "mock-key");
    assert.ok(options.signal instanceof AbortSignal);
    const ids = url.searchParams.get("id").split(",");
    batchSizes.push(ids.length);
    return Response.json({ items: records.filter((record) => ids.includes(record.videoId)).map(video) });
  };
  assert.deepEqual(await checkPublishedSeminars(records, "mock-key", request), []);
  assert.deepEqual(batchSizes, [50, 1]);
});

test("reports inaccessible recordings, wrong channels and invalid published metadata", async () => {
  const [first, second, third] = [seminar(6), seminar(7), seminar(8)];
  const wrongChannel = video(second);
  wrongChannel.snippet.channelId = "different-channel";
  const wrongMetadata = video(third);
  wrongMetadata.snippet.title = "Incorrect title";
  wrongMetadata.snippet.description = "";
  const errors = await checkPublishedSeminars([first, second, third], "mock-key", async () => Response.json({ items: [wrongChannel, wrongMetadata] }));
  assert.ok(errors.some((error) => error.includes("#6") && error.includes("did not return")));
  assert.ok(errors.some((error) => error.includes("#7") && error.includes("channel")));
  assert.ok(errors.some((error) => error.includes("#8") && error.includes("title")));
  assert.ok(errors.some((error) => error.includes("#8") && error.includes("abstract")));
});

test("reports API errors and timeouts without exposing response bodies or transport errors", async () => {
  const records = [seminar(6)];
  const denied = await checkPublishedSeminars(records, "mock-key", async () => new Response("mock-key", { status: 403 }));
  assert.ok(denied[0].includes("HTTP 403"));
  const malformed = await checkPublishedSeminars(records, "mock-key", async () => Response.json({ invalid: true }));
  assert.ok(malformed[0].includes("video list"));
  const unavailable = await checkPublishedSeminars(records, "mock-key", async () => { throw new Error("mock-key"); });
  assert.ok(unavailable[0].includes("Could not retrieve"));
  const timedOut = await checkPublishedSeminars(records, "mock-key", async () => { throw new DOMException("mock-key", "TimeoutError"); });
  assert.ok(timedOut[0].includes("timed out"));
  assert.ok([...denied, ...malformed, ...unavailable, ...timedOut].every((error) => !error.includes("mock-key")));
});
