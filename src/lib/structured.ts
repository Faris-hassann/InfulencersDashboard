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
const IMAGE_HINT = "Paste an image address that starts with https://, or a website path such as /assets/hubs/2.webp";
export const imageHint = IMAGE_HINT;
export const linkHint = LINK_HINT;

const icons = [["book", "Book"], ["briefcase", "Briefcase"], ["calendar", "Calendar"], ["report", "Report"], ["graduation", "Graduation cap"], ["handshake", "Handshake"], ["messages", "Messages"], ["mic", "Microphone"], ["news", "Newspaper"], ["shield", "Shield"], ["sparkles", "Sparkles"], ["star", "Star"], ["users", "People"]] as const;
const topics = [["influencer-industry", "Influencer industry"], ["ai-future", "AI & future"], ["cybersecurity", "Cybersecurity"], ["marketing-economy", "Marketing & economy"], ["ethics-regulations", "Ethics & regulations"], ["social-impact", "Social impact"], ["research-publications", "Research & publications"]] as const;

const textLabels: Record<string, string> = {
  offerTitle: "Heading above the description", exploreTitle: "Heading above the link cards",
  coursesTitle: "Courses heading", coursesIntro: "Courses introduction", researchTitle: "Research heading", researchIntro: "Research introduction",
  topicsTitle: "Categories heading", formatsTitle: "Formats heading", formatArticles: "What articles are", formatResearch: "What academic research is", formatReports: "What reports are", formatBooks: "What books are", formatPodcasts: "What podcasts are", archiveTitle: "Archive heading", glossaryTitle: "Glossary heading", referencesTitle: "References heading",
  servicesTitle: "Consultation services heading", requestTitle: "Steps heading", requestNote: "Note under the steps",
  criteriaTitle: "Criteria heading", criteriaIntro: "Criteria introduction", stepsTitle: "Selection steps heading", benefitsTitle: "Benefits heading", noticeTitle: "Notice heading", notice: "Notice text", storiesTitle: "Success stories heading", pathsTitle: "Application or membership heading", pathTalentTitle: "Talent card title", pathTalentText: "Talent card text", pathMemberTitle: "Membership card title", pathMemberText: "Membership card text",
  eventsTitle: "Events heading",
};
const longText = /Intro$|Text$|Note$|^notice$|^format[A-Z](?!.*Title)/;

const titled = (long = true): Field[] => [both("title", "Title"), both("text", "Text", { long, max: 3000 })];
const titledBlank = { title: b, text: b };

const hubSpecific: Record<string, Section[]> = {
  "consultation-hub": [
    { title: "Consultation services", description: "The services visitors can request. Their names are also the choices in the request form.", fields: [{ type: "list", key: "consultations", label: "Services", item: "service", blank: { id: "", title: b, scope: b, audience: b, deliverables: [], format: b }, fields: [both("title", "Name", { max: 150 }), both("scope", "What it covers", { long: true, max: 2000 }), both("audience", "Who it is for", { long: true, max: 2000 }), { type: "bothList", key: "deliverables", label: "What the client receives", item: "line" }, both("format", "Format", { max: 500 })] }] },
    { title: "How to request a consultation", description: "Numbered steps, in order.", fields: [{ type: "bothList", key: "steps", label: "Steps", item: "step" }] },
  ],
  "stardom-hub": [
    { title: "What we look for", description: "Selection criteria.", fields: [{ type: "list", key: "criteria", label: "Criteria", item: "criterion", blank: titledBlank, fields: titled() }] },
    { title: "How selection works", description: "Numbered steps, in order.", fields: [{ type: "bothList", key: "steps", label: "Steps", item: "step" }] },
    { title: "What selected talents receive", description: "Support offered to selected talents.", fields: [{ type: "list", key: "benefits", label: "Benefits", item: "benefit", blank: titledBlank, fields: titled() }] },
    { title: "Success stories", description: "Publish a story only with the member’s written approval. The section stays hidden while it is empty.", fields: [{ type: "list", key: "stories", label: "Stories", item: "story", blank: { name: b, image: "", story: b, link: "" }, fields: [both("name", "Name", { max: 150 }), { type: "image", key: "image", label: "Photo", optional: true, hint: IMAGE_HINT }, both("story", "Story", { long: true, max: 3000 }), { type: "text", key: "link", label: "Link", optional: true, max: 2048, hint: LINK_HINT }] }] },
  ],
  "knowledge-hub": [
    { title: "Reports", description: "Reports listed in the archive of this hub. Articles, books and podcasts come from their own collections.", fields: [{ type: "list", key: "reports", label: "Reports", item: "report", blank: { title: b, text: b, image: "", date: "", topic: "influencer-industry", href: "" }, fields: [both("title", "Title"), both("text", "Summary", { long: true, max: 1000 }), { type: "image", key: "image", label: "Image", hint: IMAGE_HINT }, { type: "text", key: "date", label: "Date", input: "date", optional: true }, { type: "select", key: "topic", label: "Category", options: topics }, { type: "text", key: "href", label: "Link", max: 2048, hint: LINK_HINT }] }] },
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
    { title: "Photo", description: "Shown on the home page and on the hub page.", fields: [{ type: "image", key: "image", label: "Photo", hint: IMAGE_HINT }, both("alt", "Photo description for screen readers", { max: 300 })] },
    ...(hubSpecific[slug] ?? []),
    { title: "Services", description: "Listed on this page and in “Our Services” on the home page.", fields: [{ type: "list", key: "services", label: "Services", item: "service", blank: { number: "", ...titledBlank }, fields: [{ type: "text", key: "number", label: "Number", max: 4, optional: true, placeholder: "07", hint: "Sets the order on the home page." }, ...titled()] }] },
    { title: "Application form", description: "The questions stay the same; only the wording changes.", fields: [{ type: "group", key: "form", label: "", fields: [both("title", "Form title", { max: 150 }), both("intro", "Form introduction", { long: true, max: 1000 }), both("button", "Button label", { max: 80 })] }] },
    { title: "Link cards", description: "Cards near the end of the page that lead to other pages.", fields: [{ type: "list", key: "links", label: "Cards", item: "card", blank: { icon: "sparkles", href: "", ...titledBlank }, fields: [both("title", "Title", { max: 150 }), both("text", "Text", { max: 500 }), { type: "text", key: "href", label: "Link", max: 2048, hint: LINK_HINT }, { type: "select", key: "icon", label: "Icon", options: icons }] }] },
    { title: "Headings & notes", description: "Section headings and short notes on this page.", fields: [{ type: "group", key: "texts", label: "", fields: Object.keys(textLabels).filter(key => key in texts).map(key => both(key, textLabels[key], { max: 2000, long: longText.test(key) })) }] },
    { title: "Search engines", description: "The title and description Google shows for this page.", fields: [{ type: "group", key: "seo", label: "", fields: [both("title", "Search title", { max: 150, hint: "About 60 characters fit in a search result." }), both("description", "Search description", { long: true, max: 400, hint: "About 155 characters fit in a search result." })] }] },
  ];
}

export function programSections(isNew: boolean): Section[] {
  return [
    { title: "Title & summary", description: "Shown on the card in the Educational Hub and at the top of the page.", open: true, fields: [
      ...(isNew ? [{ type: "select", key: "kind", label: "Type", options: [["courses", "Course"], ["research", "Research"]] }, { type: "text", key: "slug", label: "Page address", max: 120, placeholder: "digital-marketing-seminar", hint: "Filled in from the English title. It cannot be changed after saving." }] as Field[] : []),
      both("title", "Title"),
      both("badge", "Label", { max: 150, hint: "For example: Seminar, or Conference paper." }),
      both("date", "Date shown to visitors", { max: 100, hint: "For example: July 2026." }),
      both("summary", "Summary", { long: true, max: 1000 }),
      { type: "text", key: "position", label: "Order in the list", input: "number", hint: "Lower numbers come first." },
    ] },
    { title: "Photos", description: "The first photo is the cover. At least one is needed.", open: isNew, fields: [{ type: "list", key: "images", label: "Photos", item: "photo", blank: { src: "", alt: b, width: null, height: null, focus: "" }, fields: [{ type: "image", key: "src", label: "Photo", hint: IMAGE_HINT }, both("alt", "Photo description for screen readers", { max: 300 }), { type: "text", key: "focus", label: "Part to keep when cropped", optional: true, placeholder: "50% 30%", hint: "Horizontal and vertical position. Leave empty for the usual crop." }] }] },
    { title: "Details", description: "Paragraphs and a short table of facts.", open: isNew, fields: [{ type: "bothList", key: "overview", label: "Paragraphs", item: "paragraph", long: true }, { type: "list", key: "facts", label: "Facts", item: "fact", blank: { label: b, value: b }, fields: [both("label", "Label", { max: 150 }), both("value", "Value", { max: 1000 })] }] },
    { title: "Outline", description: "Numbered topics.", open: isNew, fields: [both("outlineTitle", "Heading", { max: 150 }), { type: "list", key: "outline", label: "Topics", item: "topic", blank: titledBlank, fields: titled() }] },
    { title: "Key points", description: "Highlighted list, such as key messages or findings.", open: isNew, fields: [both("pointsTitle", "Heading", { max: 150 }), { type: "bothList", key: "points", label: "Points", item: "point", long: true }] },
    { title: "Media coverage", description: "Articles and press releases about it.", fields: [{ type: "list", key: "coverage", label: "Coverage", item: "entry", blank: { title: b, source: b, href: "", newsId: null }, fields: [both("title", "Title", { max: 500 }), both("source", "Source", { max: 300 }), { type: "text", key: "href", label: "Link to the article", optional: true, max: 2048, hint: LINK_HINT }, { type: "text", key: "newsId", label: "News record ID", input: "number", optional: true, hint: "Links to one of your own news records instead. The ID is in the News table." }] }] },
    { title: "Published study", description: "For research with its own page at a publisher.", fields: [{ type: "group", key: "paper", label: "", toggle: "This study is published online", blank: { href: "", doi: "", journal: "", published: "", volume: "", issue: "", pages: "", issn: "" }, fields: [{ type: "text", key: "href", label: "Link to the study", input: "url", max: 2048 }, { type: "text", key: "doi", label: "DOI", optional: true, max: 200 }, { type: "text", key: "journal", label: "Journal", optional: true, max: 300 }, { type: "text", key: "published", label: "Published on", input: "date" }, { type: "text", key: "volume", label: "Volume", optional: true, max: 40 }, { type: "text", key: "issue", label: "Issue", optional: true, max: 40 }, { type: "text", key: "pages", label: "Pages", optional: true, max: 40 }, { type: "text", key: "issn", label: "ISSN", optional: true, max: 40 }] }] },
    { title: "Search engines", description: "The title Google shows. The summary is used as the description.", open: isNew, fields: [both("seoTitle", "Search title", { max: 150, hint: "About 60 characters fit in a search result." })] },
  ];
}

export const blankProgram = () => ({
  kind: "courses", slug: "", position: 1, title: emptyBoth(), badge: emptyBoth(), date: emptyBoth(), seoTitle: emptyBoth(), summary: emptyBoth(),
  facts: [], overview: [], outlineTitle: { en: "Course outline", ar: "محاور الدورة" }, outline: [], pointsTitle: { en: "Key messages", ar: "أبرز الرسائل" }, points: [],
  images: [{ src: "", alt: emptyBoth(), width: null, height: null, focus: "" }], coverage: [], paper: null,
});

export const websiteUrl = (process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:5173").replace(/\/$/, "");
/** The address an editor's browser can load: website paths and Google Drive links included. */
export function previewUrl(value: string) {
  const drive = value.match(/drive\.google\.com\/(?:file\/d\/|.*[?&]id=)([\w-]+)/);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w600`;
  return value.startsWith("/") ? websiteUrl + value : value;
}
