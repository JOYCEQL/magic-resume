import type { Publication, PublicationLayout, PublicationStatus } from "@/types/resume";

export const PUBLICATION_STATUSES = ["published", "accepted", "preprint", "submitted"] as const;

export const publicationStatusLabels: Record<"zh" | "en", Record<PublicationStatus, string>> = {
  zh: { "": "", published: "已发表", accepted: "已录用", preprint: "预印本", submitted: "在投" },
  en: { "": "", published: "Published", accepted: "Accepted", preprint: "Preprint", submitted: "Submitted" },
};

export const getPublicationStatusLabel = (status: PublicationStatus, locale: string) =>
  publicationStatusLabels[locale === "en" || locale === "ar" ? "en" : "zh"][status] || "";

export function normalizePublicationLayout(value?: unknown): PublicationLayout {
  return value === "compact" ? "compact" : "stacked";
}

/** Only link to HTTP(S), including bare DOIs and protocol-less web addresses. */
export function getPublicationLink(value: string) {
  const trimmed = value.trim();
  const doi = trimmed.replace(/^doi:\s*/i, "");
  if (!doi || /[\s\u0000-\u001f\u007f]/.test(doi)) return null;
  const candidate = /^10\.\d{4,9}\/.+/i.test(doi)
    ? `https://doi.org/${doi}`
    : /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Extract normalized DOI identifier (e.g. "10.1016/j.jhep.2025.11.004") when the link points to a DOI. */
export function getPublicationDoi(value: string): string | null {
  const href = getPublicationLink(value);
  if (!href) return null;
  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase();
    if (host !== "doi.org" && host !== "dx.doi.org") return null;
    const rawPath = url.pathname.replace(/^\/+/, "");
    const decoded = (() => {
      try {
        return decodeURIComponent(rawPath);
      } catch {
        return rawPath;
      }
    })();
    return /^10\.\d{4,9}\/.+/i.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

/** Clean symbols like equal contribution asterisks or dagger marks */
export function cleanAuthorName(name: string): string {
  return name.replace(/[\s*†‡#]+$/, "").trim();
}

/** Delimiters: semicolons and newlines first, then Chinese commas/enumeration marks, then commas */
export function splitAuthors(authors: string): string[] {
  if (!authors.trim()) return [];
  if (/[;；\n]/.test(authors)) {
    return authors.split(/[;；\n]/).map((s) => s.trim()).filter(Boolean);
  }
  if (/[，、]/.test(authors)) {
    return authors.split(/[，、]/).map((s) => s.trim()).filter(Boolean);
  }
  if (/,/.test(authors)) {
    return authors.split(/,/).map((s) => s.trim()).filter(Boolean);
  }
  return [authors.trim()];
}

export function getAuthorDelimiter(authors: string): string {
  if (authors.includes("、")) return "、";
  if (authors.includes("，")) return "，";
  if (authors.includes("；")) return "；";
  if (/[;\n]/.test(authors)) return "; ";
  if (authors.includes(",")) return ", ";
  return "; ";
}

/** Semicolons/newlines/commas delimit authors; commas can belong to "Surname, Initials" when semicolons exist. */
export function getPublicationAuthors(authors: string, highlightedAuthor: string) {
  const highlight = cleanAuthorName(highlightedAuthor).toLocaleLowerCase();
  return splitAuthors(authors).map((name) => ({
    name,
    highlighted: !!highlight && cleanAuthorName(name).toLocaleLowerCase() === highlight,
  }));
}

export function hasPublicationContent(publication: Publication) {
  return [publication.title, publication.authors, publication.venue, publication.date, publication.link, publication.description]
    .some((value) => value?.trim());
}

export function endsWithTerminalPunctuation(value: string): boolean {
  return /[.。?？!！;；:：]$/.test(value.trim());
}

export function withTrailingPeriod(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return endsWithTerminalPunctuation(trimmed) ? trimmed : `${trimmed}.`;
}

/** Avoid repeating year/date when the venue string already embeds it (e.g. "NeurIPS 2025" or "J Hepatol. 2026;84(3):512-526"). */
export function hasDateInVenue(venue: string, formattedDate: string): boolean {
  const v = venue.trim();
  const d = formattedDate.trim();
  if (!v || !d) return false;
  if (v.includes(d)) return true;
  if (/^\d{4}$/.test(d)) {
    return new RegExp(`(?<!\\d)${d}(?!\\d)`).test(v);
  }
  return false;
}

export interface VenueCitationParts {
  journal: string;
  citationDetail: string;
}

/**
 * Conservatively split "Journal. 2026;84(3):512-526" into italicized journal name
 * and upright volume/issue/page details, without splitting conference names like "NeurIPS 2025".
 */
export function splitVenueCitation(venue: string): VenueCitationParts {
  const trimmed = venue.trim();
  if (!trimmed) return { journal: "", citationDetail: "" };

  const match = trimmed.match(/^(.+?)(?:(?<=\.)\s+|[,，]\s+|\s+)(\d{4}\s*[;,]\s*\d.*)$/);
  if (!match) {
    return { journal: trimmed, citationDetail: "" };
  }

  return {
    journal: match[1].trim(),
    citationDetail: match[2].trim(),
  };
}

export function isInlinePublicationNote(description: string): boolean {
  const trimmed = description.trim();
  return trimmed.length > 0 && !trimmed.includes("\n") && trimmed.length <= 120;
}

export type PublicationNoteToken =
  | { type: "text"; text: string }
  | { type: "bracket"; text: string }
  | { type: "italic"; text: string };

const NOTE_TOKEN_REGEX = /(\[[^\[\]]+\]|【[^【】]+】|\*([^\s*](?:[^*]*[^\s*])?)\*)/g;

/**
 * Parse compact inline notes so bracket tags like "[SCI 一区, IF: 26.8]" are emphasized
 * and intentional "*Journal*" spans render italic without affecting footnote markers like "* Equal contribution".
 */
export function parsePublicationNoteTokens(note: string): PublicationNoteToken[] {
  const tokens: PublicationNoteToken[] = [];
  let cursor = 0;

  for (const match of note.matchAll(NOTE_TOKEN_REGEX)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      tokens.push({ type: "text", text: note.slice(cursor, index) });
    }

    const full = match[0];
    if (match[2] !== undefined) {
      tokens.push({ type: "italic", text: match[2] });
    } else {
      tokens.push({ type: "bracket", text: full });
    }

    cursor = index + full.length;
  }

  if (cursor < note.length) {
    tokens.push({ type: "text", text: note.slice(cursor) });
  }

  return tokens;
}

export type PublicationGroupKey = "all" | "published" | "inProgress";

export interface PublicationGroup {
  key: PublicationGroupKey;
  items: Publication[];
}

const IN_PROGRESS_STATUSES = new Set<PublicationStatus>(["preprint", "submitted"]);

export function groupPublicationsByStatus(items: Publication[], enabled: boolean): PublicationGroup[] {
  if (!enabled || items.length === 0) {
    return items.length ? [{ key: "all", items }] : [];
  }

  const published: Publication[] = [];
  const inProgress: Publication[] = [];
  for (const item of items) {
    if (IN_PROGRESS_STATUSES.has(item.status)) {
      inProgress.push(item);
    } else {
      published.push(item);
    }
  }

  if (!published.length || !inProgress.length) {
    return [{ key: "all", items }];
  }

  return [
    { key: "published", items: published },
    { key: "inProgress", items: inProgress },
  ];
}

export function getPublicationGroupHeading(key: PublicationGroupKey, locale: string): string {
  if (key !== "inProgress") return "";
  return locale === "en" || locale === "ar" ? "Manuscripts Under Review / Preprints" : "在投 / 预印本";
}
