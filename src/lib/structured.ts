/** Describes the forms for hubs, courses/research and the website alert. */
export type Field =
  | { type: "both"; key: string; label: string; long?: boolean; optional?: boolean; hint?: string; max?: number }
  | { type: "text"; key: string; label: string; input?: "text" | "url" | "date" | "number"; optional?: boolean; hint?: string; max?: number; placeholder?: string }
  | { type: "image"; key: string; label: string; optional?: boolean; hint?: string }
  | { type: "select"; key: string; label: string; options: readonly (readonly [string, string])[]; hint?: string }
  | { type: "bothList"; key: string; label: string; item: string; long?: boolean }
  | { type: "list"; key: string; label: string; item: string; fields: Field[]; hint?: string; blank: Record<string, unknown> }
  | { type: "group"; key: string; label: string; fields: Field[]; /** Can be switched off, which stores null. */ toggle?: string; blank?: Record<string, unknown> };
export type Section = { title: string; description: string; fields: Field[]; open?: boolean };

export const emptyBoth = () => ({ en: "", ar: "" });
const b = emptyBoth();
const both = (key: string, label: string, extra: Partial<Extract<Field, { type: "both" }>> = {}): Field => ({ type: "both", key, label, max: 250, ...extra });
const LINK_HINT = "A page of the website, such as /join/, or a full address that starts with https://";
const IMAGE_HINT = "Paste a Google Drive link (share the file as “Anyone with the link”), another image address that starts with https://, or a website path such as /assets/hubs/2.webp";
export const imageHint = IMAGE_HINT;
export const linkHint = LINK_HINT;

const topics = [["influencer-industry", "Influencer industry"], ["ai-future", "AI & future"], ["cybersecurity", "Cybersecurity"], ["marketing-economy", "Marketing & economy"], ["ethics-regulations", "Ethics & regulations"], ["social-impact", "Social impact"], ["research-publications", "Research & publications"]] as const;

const textLabels: Record<string, string> = {
  offerTitle: "Heading above the description",
  coursesTitle: "Courses heading", coursesIntro: "Courses introduction", researchTitle: "Research heading", researchIntro: "Research introduction",
  topicsTitle: "Categories heading", formatsTitle: "Formats heading", formatArticles: "What articles are", formatResearch: "What academic research is", formatReports: "What reports are", formatBooks: "What books are", formatPodcasts: "What podcasts are", archiveTitle: "Archive heading", glossaryTitle: "Glossary heading", referencesTitle: "References heading",
  servicesTitle: "Consultation services heading", requestTitle: "Steps heading", requestNote: "Note under the steps",
  criteriaTitle: "Criteria heading", criteriaIntro: "Criteria introduction", stepsTitle: "Selection steps heading", benefitsTitle: "Benefits heading", noticeTitle: "Notice heading", notice: "Notice text", storiesTitle: "Success stories heading", pathsTitle: "Application or membership heading", pathTalentTitle: "Talent card title", pathTalentText: "Talent card text", pathMemberTitle: "Membership card title", pathMemberText: "Membership card text",
  reportsTitle: "Reports heading", cardsTitle: "Event cards heading", eventsTitle: "Heading above the events from your news",
};
const longText = /Intro$|Text$|Note$|^notice$|^format[A-Z](?!.*Title)/;

const titled = (long = true): Field[] => [both("title", "Title"), both("text", "Text", { long, max: 3000 })];
const titledBlank = { title: b, text: b };

const hubSpecific: Record<string, Section[]> = {
  "consultation-hub": [
    { title: "How to request a consultation", description: "Numbered steps, in order.", fields: [{ type: "bothList", key: "steps", label: "Steps", item: "step" }] },
  ],
  "stardom-hub": [
    { title: "What we look for", description: "Selection criteria.", fields: [{ type: "list", key: "criteria", label: "Criteria", item: "criterion", blank: titledBlank, fields: titled() }] },
    { title: "How selection works", description: "Numbered steps, in order.", fields: [{ type: "bothList", key: "steps", label: "Steps", item: "step" }] },
    { title: "What selected talents receive", description: "Support offered to selected talents.", fields: [{ type: "list", key: "benefits", label: "Benefits", item: "benefit", blank: titledBlank, fields: titled() }] },
  ],
};

export function hubSections(slug: string, texts: Record<string, unknown>): Section[] {
  return [
    { title: "Name & introduction", description: "Used on this hub’s page, the home page and links from other hubs.", open: true, fields: [
      both("title", "Hub name"),
      both("tagline", "Tagline", { max: 500, hint: "Shown on the home page, and on this page when “Text under the headline” is empty." }),
      both("description", "Description", { long: true, max: 5000 }),
      both("headline", "Page headline", { optional: true, hint: "Leave empty to use the hub name." }),
      both("intro", "Text under the headline", { long: true, optional: true, max: 1000, hint: "Leave empty to use the tagline." }),
    ] },
    ...(hubSpecific[slug] ?? []),
    { title: "Services", description: "Listed on this page and in “Our Services” on the home page.", fields: [{ type: "list", key: "services", label: "Services", item: "service", blank: { number: "", ...titledBlank }, fields: [{ type: "text", key: "number", label: "Number", max: 4, optional: true, placeholder: "07", hint: "Sets the order on the home page." }, ...titled()] }] },
    { title: "Headings & notes", description: "Section headings and short notes on this page.", fields: [{ type: "group", key: "texts", label: "", fields: Object.keys(textLabels).filter(key => key in texts).map(key => both(key, textLabels[key], { max: 2000, long: longText.test(key) })) }] },
  ];
}

type Kind = { hub: string; hubName: string; plural: string; singular: string; hint: string; badge: { en: string; ar: string }; outline?: { en: string; ar: string }; points: { en: string; ar: string }; /** Label of the points section. */ pointsLabel: string };
/** The image cards of each hub. Every card has its own page on the website. */
export const cardKinds = {
  courses: { hub: "educational-hub", hubName: "Educational Hub", plural: "Courses", singular: "course", hint: "Cards with an image. Each one opens its own details page.", badge: { en: "Course", ar: "دورة" }, outline: { en: "Course outline", ar: "محاور الدورة" }, points: { en: "Key messages", ar: "أبرز الرسائل" }, pointsLabel: "Key points" },
  research: { hub: "educational-hub", hubName: "Educational Hub", plural: "Research", singular: "research", hint: "Cards with an image. Each one opens its own details page.", badge: { en: "Research", ar: "بحث" }, outline: { en: "Research outline", ar: "محاور البحث" }, points: { en: "Key findings", ar: "أبرز النتائج" }, pointsLabel: "Key points" },
  consultations: { hub: "consultation-hub", hubName: "Consultation Hub", plural: "Consultation services", singular: "service", hint: "Cards with an image and a details page. Their names are also the choices in the request form.", badge: { en: "Consultation", ar: "استشارة" }, outline: { en: "Session outline", ar: "محاور الجلسة" }, points: { en: "What you receive", ar: "ما الذي تحصل عليه" }, pointsLabel: "What the client receives" },
  reports: { hub: "knowledge-hub", hubName: "Knowledge Hub", plural: "Reports", singular: "report", hint: "Cards with an image and a details page. Articles, books and podcasts come from their own collections.", badge: { en: "Report", ar: "تقرير" }, outline: { en: "Contents", ar: "المحتويات" }, points: { en: "Key findings", ar: "أبرز النتائج" }, pointsLabel: "Key findings" },
  stories: { hub: "stardom-hub", hubName: "Stardom Hub", plural: "Success stories", singular: "success story", hint: "Cards with an image and a details page. Publish a story only with the member’s written approval.", badge: { en: "Success story", ar: "قصة نجاح" }, points: { en: "Achievements", ar: "أبرز الإنجازات" }, pointsLabel: "Achievements" },
  events: { hub: "community-hub", hubName: "Community Hub", plural: "Events & initiatives", singular: "event", hint: "Cards with an image and a details page. Events you publish as news also appear on this hub.", badge: { en: "Event", ar: "فعالية" }, outline: { en: "Programme", ar: "البرنامج" }, points: { en: "Topics discussed", ar: "موضوعات النقاش" }, pointsLabel: "Topics" },
} satisfies Record<string, Kind>;
export type CardKind = keyof typeof cardKinds;
export const isCardKind = (value: unknown): value is CardKind => typeof value === "string" && Object.hasOwn(cardKinds, value);
/** Where a card leads on the website. */
export const cardPage = (kind: CardKind, slug: string, link?: string) => link || `/${cardKinds[kind].hub}/${kind}/${slug}/`;

export function cardSections(kind: CardKind, isNew: boolean): Section[] {
  const { singular, pointsLabel, outline }: Kind = cardKinds[kind];
  const isReport = kind === "reports";
  return [
    { title: "Card", description: "Shown on the hub page and at the top of the details page.", open: true, fields: [
      ...(isNew ? [{ type: "select", key: "kind", label: "Type", options: Object.entries(cardKinds).map(([value, entry]) => [value, `${entry.plural} (${entry.hubName})`] as const) }] as Field[] : []),
      both("title", kind === "stories" ? "Name" : "Title"),
      ...(isNew ? [{ type: "text", key: "slug", label: "Page address", max: 120, placeholder: "digital-marketing-seminar", hint: "Filled in from the English title. It cannot be changed after saving." }] as Field[] : []),
      both("summary", "Short text", { long: true, max: 1000 }),
      both("badge", "Label", { max: 150, optional: true, hint: "Small text above the title." }),
      ...(kind === "consultations" ? [] : [both("date", "Date shown to visitors", { max: 100, optional: true, hint: "For example: July 2026." })]),
      ...(isReport ? [
        { type: "text", key: "publishedOn", label: "Publication date", input: "date", optional: true, hint: "Used to order the archive of the Knowledge Hub." },
        { type: "select", key: "topic", label: "Category", options: topics },
        { type: "text", key: "link", label: "Open another page instead", optional: true, max: 2048, hint: `${LINK_HINT}. Leave empty to give this report its own details page.` },
      ] as Field[] : []),
    ] },
    { title: "Images", description: "The first image is the one on the card. The others appear on the details page.", open: true, fields: [{ type: "list", key: "images", label: "Images", item: "image", blank: { src: "", alt: b, width: null, height: null, focus: "" }, fields: [{ type: "image", key: "src", label: "Image", hint: IMAGE_HINT }, both("alt", "Image description for screen readers", { max: 300 }), { type: "text", key: "focus", label: "Part to keep when cropped", optional: true, placeholder: "50% 30%", hint: "Horizontal and vertical position. Leave empty for the usual crop." }] }] },
    { title: "Details page", description: "Paragraphs and a short table of facts.", open: isNew, fields: [{ type: "bothList", key: "overview", label: "Paragraphs", item: "paragraph", long: true }, { type: "list", key: "facts", label: "Facts", item: "fact", blank: { label: b, value: b }, fields: [both("label", "Label", { max: 150 }), both("value", "Value", { max: 1000 })] }] },
    ...(outline ? [{ title: outline.en, description: "Numbered topics. The section stays hidden while it is empty.", fields: [both("outlineTitle", "Heading", { max: 150 }), { type: "list", key: "outline", label: "Topics", item: "topic", blank: titledBlank, fields: titled() }] } as Section] : []),
    { title: pointsLabel, description: "Highlighted list. The section stays hidden while it is empty.", fields: [both("pointsTitle", "Heading", { max: 150 }), { type: "bothList", key: "points", label: "Points", item: "point", long: true }] },
    ...(kind === "consultations" ? [] : [{ title: "Media coverage", description: `Articles and press releases about this ${singular}.`, fields: [{ type: "list", key: "coverage", label: "Coverage", item: "entry", blank: { title: b, source: b, href: "", newsId: null }, fields: [both("title", "Title", { max: 500 }), both("source", "Source", { max: 300 }), { type: "text", key: "href", label: "Link to the article", optional: true, max: 2048, hint: LINK_HINT }, { type: "text", key: "newsId", label: "News record ID", input: "number", optional: true, hint: "Links to one of your own news records instead. The ID is in the News table." }] }] } as Section]),
    ...(kind === "research" ? [{ title: "Published study", description: "For research with its own page at a publisher.", fields: [{ type: "group", key: "paper", label: "", toggle: "This study is published online", blank: { href: "", doi: "", journal: "", published: "", volume: "", issue: "", pages: "", issn: "" }, fields: [{ type: "text", key: "href", label: "Link to the study", input: "url", max: 2048 }, { type: "text", key: "doi", label: "DOI", optional: true, max: 200 }, { type: "text", key: "journal", label: "Journal", optional: true, max: 300 }, { type: "text", key: "published", label: "Published on", input: "date" }, { type: "text", key: "volume", label: "Volume", optional: true, max: 40 }, { type: "text", key: "issue", label: "Issue", optional: true, max: 40 }, { type: "text", key: "pages", label: "Pages", optional: true, max: 40 }, { type: "text", key: "issn", label: "ISSN", optional: true, max: 40 }] }] } as Section] : []),
  ];
}

/** Wording a new card starts with; it follows the type until an editor changes it. */
export const kindDefaults = (kind: CardKind) => {
  const { badge, outline, points }: Kind = cardKinds[kind];
  return { badge: { ...badge }, outlineTitle: { ...(outline ?? { en: "Outline", ar: "المحاور" }) }, pointsTitle: { ...points } };
};
export const blankCard = (kind: CardKind) => ({
  kind, slug: "", position: 1, title: emptyBoth(), date: emptyBoth(), seoTitle: emptyBoth(), summary: emptyBoth(), ...kindDefaults(kind),
  facts: [], overview: [], outline: [], points: [],
  images: [{ src: "", alt: emptyBoth(), width: null, height: null, focus: "" }], coverage: [], paper: null,
  link: "", topic: "influencer-industry", publishedOn: "",
});

export const websiteUrl = (process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:5173").replace(/\/$/, "");
/** The address an editor's browser can load: website paths and Google Drive links included. */
export function previewUrl(value: string) {
  const drive = value.match(/(?:drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|.*[?&]id=)|googleusercontent\.com\/d\/)([\w-]+)/);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w600`;
  return value.startsWith("/") ? websiteUrl + value : value;
}
