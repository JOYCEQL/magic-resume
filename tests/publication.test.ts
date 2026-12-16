import assert from "node:assert/strict";
import test from "node:test";
import {
  getAuthorDelimiter,
  getPublicationAuthors,
  getPublicationDoi,
  getPublicationLink,
  groupPublicationsByStatus,
  hasDateInVenue,
  hasPublicationContent,
  isInlinePublicationNote,
  normalizePublicationLayout,
  parsePublicationNoteTokens,
  splitVenueCitation,
  withTrailingPeriod,
} from "../src/lib/publication";
import { validateResume } from "../src/lib/resume-import-schema";
import { createResumeFromAIResult } from "../src/app/app/dashboard/resumes/utils";
import { generateResumeMarkdown } from "../src/utils/markdown";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import type { Publication, ResumeData } from "../src/types/resume";

const publication = (patch: Partial<Publication> = {}): Publication => ({
  id: "p1", title: "", authors: "", highlightedAuthor: "", venue: "", date: "", status: "", link: "", description: "", visible: true, ...patch,
});

test("publication links accept http(s), DOIs and bare domains only", () => {
  assert.equal(getPublicationLink("10.1234/abc.5"), "https://doi.org/10.1234/abc.5");
  assert.equal(getPublicationLink("doi: 10.1234/abc"), "https://doi.org/10.1234/abc");
  assert.equal(getPublicationLink("arxiv.org/abs/2401.00001"), "https://arxiv.org/abs/2401.00001");
  assert.equal(getPublicationLink("https://example.com/paper"), "https://example.com/paper");
  for (const value of ["", "javascript:alert(1)", "ftp://example.com", "https://user:pw@example.com", "not a link"]) {
    assert.equal(getPublicationLink(value), null, value);
  }
});

test("authors split on semicolons/newlines and highlight ignores contribution markers", () => {
  assert.deepEqual(getPublicationAuthors("Lin, A.*; Wang, J.\nChen M.†", "lin, a."), [
    { name: "Lin, A.*", highlighted: true },
    { name: "Wang, J.", highlighted: false },
    { name: "Chen M.†", highlighted: false },
  ]);
  assert.ok(getPublicationAuthors("林知远；王晓", "").every((author) => !author.highlighted));
});

test("authors split supports Chinese comma and enumeration marks with highlight", () => {
  assert.deepEqual(getPublicationAuthors("张三，李四，王五", "李四"), [
    { name: "张三", highlighted: false },
    { name: "李四", highlighted: true },
    { name: "王五", highlighted: false },
  ]);
  assert.deepEqual(getPublicationAuthors("张三、李四*、王五", "李四"), [
    { name: "张三", highlighted: false },
    { name: "李四*", highlighted: true },
    { name: "王五", highlighted: false },
  ]);
});

test("empty publications are detected", () => {
  assert.equal(hasPublicationContent(publication()), false);
  assert.equal(hasPublicationContent(publication({ venue: " NeurIPS " })), true);
});

test("PDF import keeps publications and adds the section only when present", () => {
  const { resume } = validateResume({
    basic: { name: "Alex Lin" },
    publications: [{ title: "Paper", authors: "Alex Lin; Ming Chen", status: "guessed", description: ["Equal contribution"] }, {}],
  });
  assert.equal(resume.publications.length, 2);

  const created = createResumeFromAIResult(resume, "cv", "en");
  assert.equal(created.publications.length, 1);
  assert.equal(created.publications[0].status, "");
  assert.equal(created.publications[0].description, "Equal contribution");
  assert.equal(created.menuSections.at(-1)?.id, "publications");
  assert.equal(created.menuSections.at(-1)?.title, "Publications");

  const withoutPapers = createResumeFromAIResult({ basic: { name: "Alex" } }, "cv");
  assert.ok(!withoutPapers.menuSections.some((section) => section.id === "publications"));
});

test("markdown export renders visible publications with escaped text and safe links", () => {
  const resume = {
    ...initialResumeStateEn,
    id: "r1",
    title: "CV",
    createdAt: "",
    updatedAt: "",
    templateId: "classic",
    menuSections: [{ id: "publications", title: "Publications", icon: "publications", enabled: true, order: 0 }],
    publications: [
      publication({ title: "Learning *fast*", authors: "Alex Lin; Ming Chen", highlightedAuthor: "Alex Lin", venue: "NeurIPS", date: "2025", status: "accepted", link: "10.1234/x" }),
      publication({ id: "p2", title: "Hidden", visible: false }),
    ],
  } as unknown as ResumeData;

  const markdown = generateResumeMarkdown(resume, { locale: "en" });
  assert.match(markdown, /### Learning \\\*fast\\\*/);
  assert.match(markdown, /\*\*Alex Lin\*\*; Ming Chen/);
  assert.match(markdown, /NeurIPS \| 2025 \| Accepted/);
  const resumeZh = {
    ...resume,
    publications: [publication({ title: "论文", authors: "张三，李四，王五", highlightedAuthor: "李四" })],
  } as unknown as ResumeData;
  const markdownZh = generateResumeMarkdown(resumeZh, { locale: "zh" });
  assert.match(markdownZh, /张三，\*\*李四\*\*，王五/);
});

test("publication DOI extraction handles bare DOIs, prefixes, and doi.org URLs", () => {
  assert.equal(getPublicationDoi("10.1016/j.jhep.2025.11.004"), "10.1016/j.jhep.2025.11.004");
  assert.equal(getPublicationDoi("doi: 10.1038/s41467-025-12345-x"), "10.1038/s41467-025-12345-x");
  assert.equal(getPublicationDoi("https://doi.org/10.1016/j.jhep.2025.11.004"), "10.1016/j.jhep.2025.11.004");
  assert.equal(getPublicationDoi("http://dx.doi.org/10.1234/abc"), "10.1234/abc");
  assert.equal(getPublicationDoi("https://arxiv.org/abs/2401.00001"), null);
  assert.equal(getPublicationDoi("not a link"), null);
});

test("author delimiter preserves English commas when semicolons are absent", () => {
  assert.equal(getAuthorDelimiter("San Zhang#, Si Li#, Wu Wang"), ", ");
  assert.equal(getAuthorDelimiter("Lin, A.*; Wang, J."), "; ");
  assert.equal(getAuthorDelimiter("张三，李四"), "，");
  assert.equal(getAuthorDelimiter("张三、李四"), "、");
});

test("compact citation helpers avoid duplicate periods and repeated dates", () => {
  assert.equal(normalizePublicationLayout("compact"), "compact");
  assert.equal(normalizePublicationLayout("unknown"), "stacked");
  assert.equal(withTrailingPeriod("J Hepatol"), "J Hepatol.");
  assert.equal(withTrailingPeriod("J Hepatol."), "J Hepatol.");
  assert.equal(withTrailingPeriod("Can LLMs Reason?"), "Can LLMs Reason?");
  assert.equal(hasDateInVenue("J Hepatol. 2026;84(3):512-526", "2026"), true);
  assert.equal(hasDateInVenue("NeurIPS 2025", "2025"), true);
  assert.equal(hasDateInVenue("Nat Commun", "2025"), false);
  assert.equal(isInlinePublicationNote("[SCI 一区, IF: 26.8]"), true);
  assert.equal(isInlinePublicationNote("Line 1\nLine 2"), false);
});

test("splitVenueCitation isolates upright volume/issue details from italicized journals", () => {
  assert.deepEqual(splitVenueCitation("J Hepatol. 2026;84(3):512-526"), {
    journal: "J Hepatol.",
    citationDetail: "2026;84(3):512-526",
  });
  assert.deepEqual(splitVenueCitation("Nature, 2024, 628(8006): 100-110"), {
    journal: "Nature",
    citationDetail: "2024, 628(8006): 100-110",
  });
  assert.deepEqual(splitVenueCitation("NeurIPS 2025"), {
    journal: "NeurIPS 2025",
    citationDetail: "",
  });
  assert.deepEqual(splitVenueCitation("bioRxiv"), {
    journal: "bioRxiv",
    citationDetail: "",
  });
});

test("parsePublicationNoteTokens highlights brackets and italic spans without affecting footnote stars", () => {
  assert.deepEqual(parsePublicationNoteTokens("84(3):512-526. [SCI 一区, IF: 26.8]"), [
    { type: "text", text: "84(3):512-526. " },
    { type: "bracket", text: "[SCI 一区, IF: 26.8]" },
  ]);
  assert.deepEqual(parsePublicationNoteTokens("(Under review at *Cancer Cell*)"), [
    { type: "text", text: "(Under review at " },
    { type: "italic", text: "Cancer Cell" },
    { type: "text", text: ")" },
  ]);
  assert.deepEqual(parsePublicationNoteTokens("* Equal contribution. * Corresponding author."), [
    { type: "text", text: "* Equal contribution. * Corresponding author." },
  ]);
});

test("groupPublicationsByStatus only splits when both published and in-progress items exist", () => {
  const published = publication({ id: "p1", title: "Published", status: "published" });
  const preprint = publication({ id: "p2", title: "Preprint", status: "preprint" });
  const submitted = publication({ id: "p3", title: "Submitted", status: "submitted" });

  assert.equal(groupPublicationsByStatus([published, preprint], false).length, 1);
  assert.equal(groupPublicationsByStatus([published], true)[0].key, "all");
  assert.equal(groupPublicationsByStatus([preprint, submitted], true)[0].key, "all");

  const split = groupPublicationsByStatus([published, preprint, submitted], true);
  assert.deepEqual(
    split.map((group) => [group.key, group.items.map((item) => item.id)]),
    [
      ["published", ["p1"]],
      ["inProgress", ["p2", "p3"]],
    ]
  );
});

test("markdown export supports compact citation layout and status grouping", () => {
  const resume = {
    ...initialResumeStateEn,
    id: "r2",
    title: "Academic CV",
    createdAt: "",
    updatedAt: "",
    templateId: "classic",
    globalSettings: {
      ...initialResumeStateEn.globalSettings,
      publicationLayout: "compact",
      publicationGroupByStatus: true,
    },
    menuSections: [{ id: "publications", title: "Publications", icon: "publications", enabled: true, order: 0 }],
    publications: [
      publication({
        id: "p1",
        title: "Single-cell transcriptomic analysis",
        authors: "San Zhang#, Si Li#, Liu Zhao*",
        highlightedAuthor: "San Zhang",
        venue: "J Hepatol. 2026;84(3):512-526",
        date: "2026",
        status: "published",
        description: "[SCI Q1, IF: 26.8]",
        link: "10.1016/j.jhep.2025.11.004",
      }),
      publication({
        id: "p2",
        title: "Spatial multi-omics profiling",
        authors: "San Zhang, Si Li*",
        highlightedAuthor: "San Zhang",
        venue: "bioRxiv",
        date: "2026",
        status: "preprint",
        description: "(Under review at Cancer Cell)",
      }),
    ],
  } as unknown as ResumeData;

  const markdown = generateResumeMarkdown(resume, { locale: "en" });
  assert.match(markdown, /1\. \*\*San Zhang\\#\*\*, Si Li\\#, Liu Zhao\\\*\./);
  assert.match(markdown, /\*J Hepatol\.\* 2026;84\(3\):512-526\./);
  assert.doesNotMatch(markdown, /2026\. 2026\./);
  assert.match(markdown, /\[doi: 10\.1016\/j\.jhep\.2025\.11\.004\]\(<https:\/\/doi\.org\/10\.1016\/j\.jhep\.2025\.11\.004>\)/);
  assert.match(markdown, /### Manuscripts Under Review \/ Preprints/);
  assert.match(markdown, /1\. \*\*San Zhang\*\*, Si Li\\\*\..*\*bioRxiv\* \\\[Preprint\\\]\. 2026\./);
});
