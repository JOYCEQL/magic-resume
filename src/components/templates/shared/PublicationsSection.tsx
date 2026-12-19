import { Fragment, memo, type ReactNode } from "react";
import type { GlobalSettings, Publication } from "@/types/resume";
import { useLocale } from "@/i18n/compat/client";
import {
  getAuthorDelimiter,
  getPublicationAuthors,
  getPublicationDoi,
  getPublicationGroupHeading,
  getPublicationLink,
  getPublicationStatusLabel,
  groupPublicationsByStatus,
  hasDateInVenue,
  hasPublicationContent,
  isInlinePublicationNote,
  normalizePublicationLayout,
  parsePublicationNoteTokens,
  splitVenueCitation,
  withTrailingPeriod,
} from "@/lib/publication";
import { formatDateString, normalizeDateFormat } from "@/lib/utils";
import SectionWrapper from "./SectionWrapper";

function PublicationAuthors({
  authors,
  highlightedAuthor,
  trailingPeriod = false,
}: {
  authors: string;
  highlightedAuthor: string;
  trailingPeriod?: boolean;
}) {
  const list = getPublicationAuthors(authors, highlightedAuthor);
  if (!list.length) return null;
  const delimiter = getAuthorDelimiter(authors);

  return (
    <>
      {list.map((author, index) => (
        <span key={index}>
          {index > 0 && delimiter}
          {author.highlighted ? <strong>{author.name}</strong> : author.name}
        </span>
      ))}
      {trailingPeriod && !/[.。?？!！;；:：]$/.test(list[list.length - 1].name.trim()) && "."}
    </>
  );
}

interface PublicationItemProps {
  item: Publication;
  index: number;
  locale: string;
  formattedDate: string;
  globalSettings?: GlobalSettings;
}

function StackedPublicationItem({
  item,
  locale,
  formattedDate,
  globalSettings,
}: PublicationItemProps) {
  const link = getPublicationLink(item.link);
  const doi = getPublicationDoi(item.link);
  const status = getPublicationStatusLabel(item.status, locale);
  const hasAuthors = getPublicationAuthors(item.authors, item.highlightedAuthor).length > 0;

  return (
    <article
      data-publication-id={item.id}
      className="break-inside-avoid"
      style={{ marginTop: globalSettings?.paragraphSpacing ?? 12, overflowWrap: "anywhere" }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        {item.title && (
          <h4 className="min-w-0 flex-1 font-bold" style={{ fontSize: globalSettings?.subheaderSize ?? 16 }}>
            {item.title}
          </h4>
        )}
        {formattedDate && <span className="shrink-0 text-subtitleFont">{formattedDate}</span>}
      </div>
      {hasAuthors && (
        <p>
          <PublicationAuthors authors={item.authors} highlightedAuthor={item.highlightedAuthor} />
        </p>
      )}
      {(item.venue || status || link) && (
        <div className="flex flex-wrap items-baseline gap-x-2 text-subtitleFont">
          {item.venue && <span className="italic">{item.venue}</span>}
          {status && (
            <span>
              {item.venue && <span aria-hidden="true">· </span>}
              {status}
            </span>
          )}
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="underline underline-offset-2"
              aria-label={`${(locale === "en" || locale === "ar") ? "Read paper" : "查看论文"}: ${item.title}`}
            >
              {doi ? "DOI" : (locale === "en" || locale === "ar") ? "Paper" : "论文链接"}
            </a>
          )}
        </div>
      )}
      {item.description && <p className="mt-1 whitespace-pre-wrap">{item.description}</p>}
    </article>
  );
}

function PublicationNoteContent({
  note,
  themeColor,
}: {
  note: string;
  themeColor?: string;
}) {
  const tokens = parsePublicationNoteTokens(note);
  return (
    <>
      {tokens.map((token, index) => {
        if (token.type === "bracket") {
          return (
            <strong key={index} className="font-semibold">
              {token.text}
            </strong>
          );
        }
        if (token.type === "italic") {
          return (
            <span key={index} className="italic font-medium" style={{ color: themeColor || undefined }}>
              {token.text}
            </span>
          );
        }
        return <Fragment key={index}>{token.text}</Fragment>;
      })}
    </>
  );
}

function CompactPublicationItem({
  item,
  index,
  locale,
  formattedDate,
  globalSettings,
}: PublicationItemProps) {
  const link = getPublicationLink(item.link);
  const doi = getPublicationDoi(item.link);
  const hasAuthors = getPublicationAuthors(item.authors, item.highlightedAuthor).length > 0;
  const title = item.title.trim();
  const venue = item.venue.trim();
  const { journal, citationDetail } = splitVenueCitation(venue);
  const description = item.description.trim();
  // 学术引用格式中已发表状态默认省略冗余标签，仅标注预印本 / 已录用 / 在投
  const compactStatus = item.status && item.status !== "published"
    ? getPublicationStatusLabel(item.status, locale)
    : "";
  const showDate = !!formattedDate && !hasDateInVenue(venue, formattedDate);
  const inlineNote = isInlinePublicationNote(description);
  const itemSpacing = Math.max(6, Math.round((globalSettings?.paragraphSpacing ?? 12) * 0.65));

  const segments: ReactNode[] = [];

  if (hasAuthors) {
    segments.push(
      <span key="authors">
        <PublicationAuthors
          authors={item.authors}
          highlightedAuthor={item.highlightedAuthor}
          trailingPeriod
        />
      </span>
    );
  }

  if (title) {
    segments.push(
      <span key="title" className={hasAuthors ? undefined : "font-medium"}>
        {withTrailingPeriod(title)}
      </span>
    );
  }

  if (journal || compactStatus) {
    segments.push(
      <span key="venue-status">
        {journal && (
          <span
            className="italic font-medium"
            style={{ color: globalSettings?.themeColor || undefined }}
          >
            {compactStatus && !citationDetail ? journal : withTrailingPeriod(journal)}
          </span>
        )}
        {journal && citationDetail && " "}
        {citationDetail && (
          <span>{compactStatus ? citationDetail : withTrailingPeriod(citationDetail)}</span>
        )}
        {(journal || citationDetail) && compactStatus && " "}
        {compactStatus && <span>{`[${compactStatus}].`}</span>}
      </span>
    );
  }

  if (showDate) {
    segments.push(<span key="date">{withTrailingPeriod(formattedDate)}</span>);
  }

  if (inlineNote) {
    segments.push(
      <span key="note">
        <PublicationNoteContent note={description} themeColor={globalSettings?.themeColor} />
      </span>
    );
  }

  if (link) {
    segments.push(
      <a
        key="link"
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        className={doi ? "text-subtitleFont hover:underline underline-offset-2" : "text-subtitleFont underline underline-offset-2"}
        aria-label={`${(locale === "en" || locale === "ar") ? "Read paper" : "查看论文"}: ${item.title}`}
      >
        {doi ? `doi: ${doi}` : `[${(locale === "en" || locale === "ar") ? "Paper" : "论文链接"}]`}
      </a>
    );
  }

  return (
    <article
      data-publication-id={item.id}
      data-publication-layout="compact"
      className="break-inside-avoid flex items-baseline gap-2"
      style={{ marginTop: itemSpacing, overflowWrap: "anywhere" }}
    >
      <span className="shrink-0 min-w-[1.4em] tabular-nums text-subtitleFont select-none">
        {index + 1}.
      </span>
      <div className="min-w-0 flex-1">
        {segments.length > 0 && (
          <p>
            {segments.map((segment, segmentIndex) => (
              <Fragment key={segmentIndex}>
                {segmentIndex > 0 && " "}
                {segment}
              </Fragment>
            ))}
          </p>
        )}
        {description && !inlineNote && (
          <p className="mt-1 whitespace-pre-wrap text-subtitleFont">{description}</p>
        )}
      </div>
    </article>
  );
}

function PublicationsSection({
  publications = [],
  globalSettings,
  children,
}: {
  publications?: Publication[];
  globalSettings?: GlobalSettings;
  children: ReactNode;
}) {
  const locale = useLocale();
  // 历史版本直接输出原始日期；仅在用户显式选择日期格式后才格式化
  const dateFormat = normalizeDateFormat(globalSettings?.dateFormat);
  const layout = normalizePublicationLayout(globalSettings?.publicationLayout);
  const items = publications.filter((item) => item.visible !== false && hasPublicationContent(item));
  if (!items.length) return null;

  const groups = groupPublicationsByStatus(items, Boolean(globalSettings?.publicationGroupByStatus));
  const ItemRenderer = layout === "compact" ? CompactPublicationItem : StackedPublicationItem;

  return (
    <SectionWrapper sectionId="publications" style={{ marginTop: globalSettings?.sectionSpacing ?? 24 }}>
      {children}
      <div style={{ fontSize: globalSettings?.baseFontSize ?? 14, lineHeight: globalSettings?.lineHeight ?? 1.6 }}>
        {groups.map((group) => {
          const heading = getPublicationGroupHeading(group.key, locale);
          return (
            <div key={group.key}>
              {heading && (
                <h4
                  className="font-bold break-after-avoid"
                  style={{
                    marginTop: (globalSettings?.paragraphSpacing ?? 12) + 4,
                    fontSize: globalSettings?.baseFontSize ?? 14,
                  }}
                >
                  {heading}
                </h4>
              )}
              {group.items.map((item, index) => (
                <ItemRenderer
                  key={item.id}
                  item={item}
                  index={index}
                  locale={locale}
                  formattedDate={
                    item.date ? (dateFormat ? formatDateString(item.date, locale, dateFormat) : item.date) : ""
                  }
                  globalSettings={globalSettings}
                />
              ))}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

export default memo(
  PublicationsSection,
  (prev, next) =>
    prev.publications === next.publications &&
    prev.globalSettings === next.globalSettings
);
