import assert from "node:assert/strict";
import test from "node:test";
import { checkPublishedSeminars, selectSeminars } from "./check_youtube.mjs";
import { checkManagedYouTubeDescription, expectedYouTubeDescription, expectedYouTubeTitle } from "./youtube_format.mjs";

const channelId = "UCDVqBhecL0UYEGo9-FT8YmA";

function seminar(number) {
  return { number, resources: [], title: "A mathematical question", speaker: "Kai Cieliebak", videoId: `v${String(number).padStart(10, "0")}` };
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
    { youtubeDescription: { abstract: "The revised abstract." } },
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

test("PR checks allow pending managed edits but still verify channels and unmanaged titles", async () => {
  const managed = { ...seminar(6), youtubeDescription: { abstract: "The revised abstract." } };
  const unmanaged = seminar(7);
  const first = video(managed);
  const second = video(unmanaged);
  second.snippet.title = "Old title";
  const request = async () => Response.json({ items: [first, second] });
  const strict = await checkPublishedSeminars([managed], "mock-key", request);
  assert.ok(strict.some((error) => error.includes("youtubeDescription")));
  first.snippet.title = "Old title";
  const options = { allowManagedChanges: true };
  const errors = await checkPublishedSeminars([managed, unmanaged], "mock-key", request, options);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /#7.*title/);
  first.snippet.channelId = "different-channel";
  const wrongChannel = await checkPublishedSeminars([managed], "mock-key", request, options);
  assert.match(wrongChannel[0], /#6.*channel/);
});

test("opting out alone needs no live check, even for an unavailable recording", () => {
  const unmanaged = seminar(6);
  const managed = { ...unmanaged, youtubeDescription: { abstract: "The original abstract." } };
  const revised = { ...managed, youtubeDescription: { abstract: "The revised abstract." } };
  const renamed = { ...unmanaged, title: "Another mathematical question" };
  assert.deepEqual(selectSeminars([unmanaged], [managed]), []);
  assert.deepEqual(selectSeminars([renamed], [managed]), [renamed]);
  assert.deepEqual(selectSeminars([managed], [unmanaged]), [managed]);
  assert.deepEqual(selectSeminars([revised], [managed]), [revised]);
});

test("managed descriptions include website materials and optional YouTube-only links", async () => {
  const abstract = "We study finite geometry.\n\nWe start with a triangle.";
  const record = { ...seminar(6), youtubeDescription: { abstract } };
  assert.equal(expectedYouTubeDescription(record), abstract);
  record.resources = [{ label: "Slides", href: "~/hyperseminar/06/slides.pdf" }];
  record.youtubeDescription.additionalResources = [{ label: "Code", href: "https://github.com/Multihistory" }];
  const expected = abstract + "\n\nResources:\n\n- Slides — https://multihistory.org/hyperseminar/06/slides.pdf\n- Code — https://github.com/Multihistory";
  assert.equal(expectedYouTubeDescription(record), expected);
  assert.deepEqual(checkManagedYouTubeDescription(record), []);
  const published = video(record);
  published.snippet.description = expected;
  assert.deepEqual(await checkPublishedSeminars([record], "mock-key", async () => Response.json({ items: [published] })), []);
});

test("managed validation checks the schema and the complete generated description", () => {
  const abstract = "We study finite geometry.";
  const record = { ...seminar(6), resources: [{ label: "Guide", href: "~/guides/" }] };
  for (const youtubeDescription of [
    abstract, null, {}, { abstract, resources: [] }, { abstract: "a".repeat(5000) },
    { abstract: abstract + "\nResources:\n- Code — https://github.com/Multihistory" },
    { abstract, additionalResources: null },
    { abstract, additionalResources: [null] },
    { abstract, additionalResources: [{ label: "Code", href: "javascript:alert(1)" }] },
    { abstract, additionalResources: [{ label: "Guide again", href: "https://multihistory.org/guides/" }] },
    { abstract, additionalResources: [{ label: "Extra\nline", href: "https://github.com/Multihistory" }] },
  ]) {
    assert.notDeepEqual(checkManagedYouTubeDescription({ ...record, youtubeDescription }), []);
  }
});

test("managed PR checks compare rendered text, including website labels and URLs", () => {
  const paper = { label: "Paper", href: "https://arxiv.org/abs/1234.56789" };
  const record = { ...seminar(6), resources: [paper], youtubeDescription: { abstract: "We discuss graph limits." } };
  assert.deepEqual(selectSeminars([structuredClone(record)], [record]), []);
  assert.deepEqual(selectSeminars([{ ...record, resources: [{ ...paper, download: true }] }], [record]), []);
  for (const change of [
    { resources: [] },
    { resources: [{ ...paper, label: "Article" }] },
    { resources: [{ ...paper, href: "https://arxiv.org/abs/1234.56790" }] },
    { youtubeDescription: { ...record.youtubeDescription, additionalResources: [{ label: "Code", href: "https://github.com/Multihistory" }] } },
  ]) {
    const changed = { ...record, ...change };
    assert.deepEqual(selectSeminars([changed], [record]), [changed]);
  }
});

test("a shared format change rechecks unchanged enrolled recordings", () => {
  const managed = { ...seminar(6), youtubeDescription: { abstract: "We discuss graph limits." } };
  const unmanaged = seminar(7);
  const previouslyManaged = { ...unmanaged, youtubeDescription: { abstract: "We discuss graph sequences." } };
  assert.deepEqual(selectSeminars([managed, unmanaged], [managed, previouslyManaged], { formatChanged: true }), [managed]);
  assert.deepEqual(selectSeminars([managed, unmanaged], [managed, previouslyManaged]), []);
});
