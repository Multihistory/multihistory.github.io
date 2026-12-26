import type { ImageMetadata } from "astro";
import geometryCover from "../assets/home/emergent-geometry.jpg";
import spacetimeCover from "../assets/home/emergent-spacetime.jpg";
import seminarData from "./hyperseminars.json";
import { site } from "./site";

const covers = import.meta.glob<ImageMetadata>("/src/assets/hyperseminar/*/thumbnail.{jpg,png}", {
  eager: true,
  import: "default",
});
const seminars = seminarData.map((seminar) => {
  const cover = covers[`/${seminar.cover}`];
  if (!cover) throw new Error(`Hyperseminar #${seminar.number} is missing its thumbnail: ${seminar.cover}`);
  return { ...seminar, cover };
}).sort((first, second) => first.number - second.number);

export const foundingSeminar = seminars.find((seminar) => seminar.number === 2);
if (!foundingSeminar) throw new Error("Hyperseminar #2 is missing from the seminar data.");

export const foundingPresentation = foundingSeminar.resources.find((resource) => resource.kind === "presentation");
if (!foundingPresentation) throw new Error("Hyperseminar #2 is missing its presentation.");

export const initialSeminars = seminars.filter((seminar) => seminar.number <= foundingSeminar.number);

export const home = {
  introduction: "A collaboration of independent researchers studying hypergraph rewriting and its applications.",
  purpose: [
    { text: "This website records " },
    { text: "their statements", href: "/statements/" },
    { text: " and contributions and provides " },
    { text: "guides", href: "/guides/" },
    { text: " and " },
    { text: site.resources.label.toLowerCase(), href: site.resources.href },
    { text: "." },
  ],
  arityUrl: "https://arity.science/",
  researchSubtitle: "Human-owned overviews of our research areas with links to resources and instructions for AI agents",
  peopleSubtitle: "Statements by our members on their contributions — the single ways of our multihistory",
  people: [
    "pavel-hajek",
    "max-piskunov",
    "carlos-zapata-carratala",
    "richard-assar",
    "utkarsh-bajaj",
    "xerxes-arsiwalla",
  ],
  milestones: [
    { date: "2018-10-07", label: "First SetReplace commit", href: "https://github.com/maxitg/SetReplace/commit/29778d8dda29b69e33a00e9c9cf7ed062699ae0b" },
    { date: "2023-09-12", label: "Infrageometry live sessions", href: "https://www.youtube.com/watch?v=CY9ZwYiftxA" },
    { date: "2025-06-04", label: "Causality, Observers and Computation grant", href: "https://www.templeton.org/grant/causality-observers-and-computation-a-new-approach-to-fundamental-physics-and-metamathematics" },
    { date: "2026-11-02", label: "Multihistory Science begins", href: "~/timeline/" },
  ],
  seminars: [...seminars].reverse(),
  guideCovers: {
    spacetime: spacetimeCover,
    geometry: geometryCover,
    physics: null,
  },
};
