import { href, site } from "../src/data/site.ts";

export const firstStandardSeminarNumber = 5;
export const youtubeChannelId = "UCDVqBhecL0UYEGo9-FT8YmA";
export const youtubeFormatPaths = ["scripts/youtube_format.mjs", "src/data/site.ts"];

export function expectedYouTubeTitle(seminar) {
  const topic = seminar.youtubeTopic ?? seminar.title;
  const credit = seminar.speaker ? ` – ${seminar.speaker}` : "";
  return `Hyperseminar #${seminar.number}: ${topic}${credit}`;
}

export function checkYouTubeTitle(seminar, actualTitle = expectedYouTubeTitle(seminar)) {
  const errors = [];
  const topic = seminar.youtubeTopic ?? seminar.title;
  if (!isTrimmedLine(topic) || hasPlaceholder(topic)) {
    errors.push("The YouTube topic must be a nonempty, trimmed line without placeholders.");
  }
  if (seminar.speaker !== null && (!isTrimmedLine(seminar.speaker) || hasPlaceholder(seminar.speaker))) {
    errors.push("The speaker credit must be a nonempty, trimmed name or null.");
  }
  if (typeof actualTitle !== "string") return [...errors, "The YouTube title must be a string."];
  const expected = expectedYouTubeTitle(seminar);
  if (actualTitle.normalize("NFC") !== expected.normalize("NFC")) errors.push(`The YouTube title must be '${expected}'.`);
  if ([...actualTitle].length > 100) errors.push("The YouTube title exceeds 100 characters.");
  if (/[<>]/.test(actualTitle)) errors.push("The YouTube title contains angle brackets.");
  return errors;
}

export function checkYouTubeDescription(description, seminar) {
  if (typeof description !== "string") return ["The YouTube description must be a string."];
  const errors = [];
  if ([...description].length > 5000) errors.push("The YouTube description exceeds 5000 characters.");
  if (/[<>]/.test(description)) errors.push("The YouTube description contains angle brackets.");

  const abstract = [];
  const links = new Set();
  let resources;
  for (const rawLine of description.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (resources !== undefined) {
      resources.push(line);
    } else if (line === "Resources:") {
      resources = [];
    } else {
      checkInlineLinks(line, errors, links);
      const metadata = line.match(/^(?:\*\*)?(Speaker|Time):(?:\*\*)?\s*(.*)$/);
      if (metadata && abstract.length === 0) {
        const value = metadata[2].trim();
        if (!value || hasPlaceholder(value)) errors.push(`The ${metadata[1]} field must have a value.`);
        if (metadata[1] === "Speaker" && seminar && value.normalize("NFC") !== seminar.speaker?.normalize("NFC")) {
          errors.push("The description's speaker credit must match the Hyperseminar record.");
        }
        continue;
      }
      if (/^(?:#{1,6}\s+|Hyperseminar #\d+:)/.test(line)) continue;
      const paragraph = line.replace(/^(?:\*\*)?Abstract:(?:\*\*)?\s*/i, "");
      if (paragraph) abstract.push(paragraph);
    }
  }
  if (!abstract.some((paragraph) => /\p{L}/u.test(paragraph.replace(/https?:\/\/\S+/gi, "")))) {
    errors.push("The YouTube description must contain a nonempty abstract.");
  }
  if (hasPlaceholder(description) || abstract.some(hasPlaceholder)) errors.push("The YouTube description contains placeholders.");
  if (resources !== undefined) checkResources(resources, errors, links);
  for (const url of expectedResourceUrls(seminar)) {
    if (!links.has(url)) errors.push(`Missing website resource URL '${url}'.`);
  }
  return errors;
}

export function expectedYouTubeDescription({ youtubeDescription, resources }) {
  const { abstract, additionalResources = [] } = youtubeDescription;
  const lines = [...resources, ...additionalResources].map(({ label, href }) => `- ${label} — ${absoluteResourceUrl(href)}`);
  return lines.length ? `${abstract}\n\nResources:\n\n${lines.join("\n")}` : abstract;
}

export function checkManagedYouTubeDescription(seminar) {
  if (seminar.number < firstStandardSeminarNumber) {
    return [`YouTube metadata synchronization starts at Hyperseminar #${firstStandardSeminarNumber}.`];
  }
  const description = seminar.youtubeDescription;
  if (typeof description?.abstract !== "string" || !description.abstract.trim() ||
      description.abstract !== description.abstract.trim() ||
      Object.keys(description).some((key) => !["abstract", "additionalResources"].includes(key))) {
    return ["youtubeDescription must contain a nonempty, trimmed abstract and optional additionalResources."];
  }
  if (description.abstract.split(/\r?\n/).some((line) => line.trim() === "Resources:")) {
    return ["The Resources section is generated. Keep it out of youtubeDescription.abstract."];
  }
  const { additionalResources = [] } = description;
  if (!Array.isArray(additionalResources) || additionalResources.some((item) =>
    !item || Object.keys(item).some((key) => !["label", "href"].includes(key)) || !isTrimmedLine(item.href) || !resourceUrl(item.href)
  )) {
    return ["youtubeDescription.additionalResources must be an array of labels and absolute HTTP(S) links."];
  }
  if (!Array.isArray(seminar.resources) || [...seminar.resources, ...additionalResources].some((item) =>
    !isTrimmedLine(item?.label) || !isTrimmedLine(item.href) || (!/^~\/[^/\\\s]/.test(item.href) && !resourceUrl(item.href))
  )) {
    return ["Each YouTube resource needs a single-line label and valid URL."];
  }
  return checkYouTubeDescription(expectedYouTubeDescription(seminar), seminar);
}

function isTrimmedLine(value) {
  return typeof value === "string" && value.length > 0 && value === value.trim() && !/[\r\n]/.test(value);
}

function hasPlaceholder(value) {
  return /^(?:TODO|TBD|FIXME|TBA)(?::.*)?$/i.test(value.trim())
    || /\[(?:speaker-approved abstract|abstract|description|speaker name|session title|topic|descriptive label|resource url|url|day, date, time and time zone)(?:\s*:[^\]]*)?\]/i.test(value)
    || /^(?:speaker name|session title|topic|descriptive label|abstract(?: text)?|description(?: text)?|resource url|url|insert (?:the )?abstract(?: here)?)$/i.test(value.trim());
}

export function expectedResourceUrls(seminar) {
  // Seminar #5 omits the presentation and links to a different copy of the unfolding paper.
  if (!seminar || seminar.number < 6) return [];
  return (seminar.resources ?? []).map(({ href }) => absoluteResourceUrl(href)).sort();
}

function checkInlineLinks(line, errors, links) {
  for (const [token] of line.matchAll(/\bhttps?:\/\/\S*/gi)) {
    const bare = trimInlineUrl(token);
    const url = resourceUrl(token);
    const unwrapped = bare === token ? null : resourceUrl(bare);
    if (!url && !unwrapped) {
      errors.push(`Invalid HTTP(S) URL '${token}'.`);
      continue;
    }
    if (url) links.add(url);
    if (unwrapped) links.add(unwrapped);
  }
}

function trimInlineUrl(token) {
  const unmatched = new Set();
  let open = 0;
  for (const [index, character] of token.split("").entries()) {
    if (character === "(") open++;
    if (character === ")") {
      if (open > 0) open--;
      else unmatched.add(index);
    }
  }
  let end = token.length;
  while (end > 0 && (/[.,;:!?]/u.test(token[end - 1]) || unmatched.has(end - 1))) end--;
  return token.slice(0, end);
}

function checkResources(resources, errors, links) {
  if (resources.length === 0) {
    errors.push("The Resources section must contain labeled links or be omitted.");
    return;
  }
  const urls = new Set();
  let bracketedLabels;
  for (const line of resources) {
    const match = line.match(/^-\s+(.+?)\s+—\s+(\S+)$/u);
    if (!match) {
      errors.push(`Use '- Label — URL' for every resource, found '${line}'.`);
      continue;
    }
    const [, label, href] = match;
    const bracketed = label.startsWith("[") && label.endsWith("]");
    const text = bracketed ? label.slice(1, -1).trim() : label;
    if (!/[\p{L}\p{N}]/u.test(text) || /^https?:\/\//i.test(text) || hasPlaceholder(text) || (label.startsWith("[") && !bracketed)) {
      errors.push(`Add a descriptive label for '${href}'.`);
    }
    if (bracketedLabels !== undefined && bracketedLabels !== bracketed) {
      errors.push("Use a consistent resource label style, with or without brackets.");
    }
    bracketedLabels = bracketed;

    const url = resourceUrl(href);
    if (url === null) {
      errors.push(`Invalid HTTP(S) resource URL '${href}'.`);
    } else if (/^https?:\/\/(?:www\.)?example\.(?:com|org|net)(?:[/:?#]|$)/i.test(url)) {
      errors.push(`Replace the example resource URL '${href}'.`);
    } else if (urls.has(url)) {
      errors.push(`Duplicate resource URL '${href}'.`);
    } else {
      urls.add(url);
      links.add(url);
    }
  }
}

function resourceUrl(href) {
  if (!/^https?:\/\/[^/\s?#]/i.test(href) || /[\s\\<>]/.test(href) || /%(?![\da-f]{2})/i.test(href)) return null;
  try {
    return new URL(href).href;
  } catch {
    return null;
  }
}

export function absoluteResourceUrl(path) {
  return path.startsWith("~/") ? new URL(href(path.slice(1)), site.url).href : resourceUrl(path);
}
