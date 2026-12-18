import openingCover from "../assets/hyperseminar/00/thumbnail.jpg";
import arityCover from "../assets/hyperseminar/01/thumbnail.jpg";
import kickoffCover from "../assets/hyperseminar/02/thumbnail.jpg";
import publishingCover from "../assets/hyperseminar/03/thumbnail.jpg";
import hyperseminarCover from "../assets/hyperseminar/04/thumbnail.png";
import lorentzCover from "../assets/home/hyperseminar-5.png";
import geometryCover from "../assets/home/emergent-geometry.jpg";
import spacetimeCover from "../assets/home/emergent-spacetime.jpg";
import { site } from "./site";

export const foundingSeminar = {
  number: 2,
  title: "Kick-Starting Multihistory Science",
  label: "Hyperseminar #2 · Pavel Hájek",
  videoId: "ssW5TOolokQ",
  cover: kickoffCover,
  resources: [
    { label: "Presentation (PDF)", href: "/hyperseminar/02/multihistory-initial-meeting.pdf" },
    { label: "Whiteboard (PNG)", href: "/hyperseminar/02/whiteboard.png" },
    { label: "Excalidraw", href: "/hyperseminar/02/whiteboard.excalidraw", download: true },
  ],
} as const;

export const initialSeminars = [
  { number: 0, title: "Opening session", label: "Hyperseminar #0", videoId: "7yZdt7J2mkc", cover: openingCover, resources: [] },
  { number: 1, title: "Arity Science Findings", label: "Hyperseminar #1 · Carlos Zapata-Carratalá", videoId: "7u6_pvzH_qA", cover: arityCover, resources: [] },
  foundingSeminar,
] as const;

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
  seminars: [
    ...initialSeminars,
    {
      number: 3,
      title: "Communicating Computational Research in AI Era",
      label: "Hyperseminar #3 · Pavel Hájek",
      videoId: "Gt77ciPD0kk",
      cover: publishingCover,
      resources: [
        { label: "Presentation (PDF)", href: "/hyperseminar/03/multihistory-hyperseminar-2026-11-27.pdf" },
      ],
    },
    {
      number: 4,
      title: "Geometry from Rewriting? - Preliminary discussion",
      label: "Hyperseminar #4 · 4 December 2026",
      videoId: "3nvTsRoRjEY",
      cover: hyperseminarCover,
      resources: [
        { label: "Whiteboard (recovered views PDF)", href: "/hyperseminar/04/whiteboard.pdf" },
        { label: "EmergentGeometry (README)", href: "https://github.com/Multihistory/EmergentGeometry#readme" },
        { label: "ProtoGeometry guide", href: "https://www.wolframcloud.com/obj/hajek_pavel/ProtoGeometry/Documentation/guide/ProtoGeometryBranches.nb" },
      ],
    },
    {
      number: 5,
      title: "Why Lorentz Invariance Requires Multihistories & Token Deduplication",
      label: "Hyperseminar #5 · Max Piskunov",
      videoId: "9VTmw3LzvDM",
      cover: lorentzCover,
      resources: [
        { label: "Presentation (PDF)", href: "/hyperseminar/05/presentation.pdf" },
        { label: "Token Deduplication Validity (draft)", href: "https://github.com/maxitg/SetReplace/blob/folding/Research/TokenDeduplicationValidity/TokenDeduplicationValidity.md" },
        { label: "Folded Evolution (draft)", href: "https://github.com/maxitg/SetReplace/blob/folding/Research/FoldedEvolution/FoldedEvolution.md" },
        { label: "Petri-net unfolding paper", href: "https://archive.model.in.tum.de/um/bibdb/esparza/erv-unf-fmsd.pdf" },
        { label: "Sprinkling theorem", href: "https://arxiv.org/abs/gr-qc/0605006" },
        { label: "SetReplace", href: "https://github.com/maxitg/SetReplace" },
      ],
    },
  ].reverse(),
  guideCovers: {
    spacetime: spacetimeCover,
    geometry: geometryCover,
    physics: null,
  },
};
