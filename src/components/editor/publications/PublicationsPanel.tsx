import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "framer-motion";
import { BookOpen, Check, ChevronDown, Eye, EyeOff, GripVertical, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ThemeModal from "@/components/shared/ThemeModal";
import Field from "@/components/editor/Field";
import { useResumeStore } from "@/store/useResumeStore";
import { generateUUID } from "@/utils/uuid";
import { cn } from "@/lib/utils";
import { cleanAuthorName, getPublicationLink, normalizePublicationLayout, PUBLICATION_STATUSES, splitAuthors } from "@/lib/publication";
import type { Publication } from "@/types/resume";
import PublicationLayoutSelector from "./PublicationLayoutSelector";

function PublicationItem({ item, expanded, onToggle, onChange, onDelete }: {
  item: Publication;
  expanded: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<Publication>) => void;
  onDelete: () => void;
}) {
  const t = useTranslations("workbench.publicationsPanel");
  const controls = useDragControls();
  const id = useId();
  const [deleting, setDeleting] = useState(false);
  const invalidLink = !!item.link.trim() && !getPublicationLink(item.link);

  const resumeOwnerName = useResumeStore((state) => state.activeResume?.basic?.name?.trim() || "");
  const authorList = useMemo(() => splitAuthors(item.authors), [item.authors]);
  const currentHighlighted = cleanAuthorName(item.highlightedAuthor || "");

  const inputField = (field: "title" | "venue" | "link") => (
    <div className="space-y-1.5">
      <label htmlFor={`${id}-${field}`} className="text-sm font-medium">{t(`labels.${field}`)}</label>
      {field === "title" ? (
        <Textarea id={`${id}-${field}`} value={item[field]} onChange={(event) => onChange({ [field]: event.target.value })}
          placeholder={t(`placeholders.${field}`)} rows={2} className="min-h-[68px] resize-y leading-relaxed" />
      ) : (
        <Input id={`${id}-${field}`} value={item[field]} onChange={(event) => onChange({ [field]: event.target.value })}
          placeholder={t(`placeholders.${field}`)} aria-invalid={field === "link" && invalidLink}
          aria-describedby={field === "link" && invalidLink ? `${id}-link-error` : undefined} />
      )}
      {field === "link" && invalidLink && <p id={`${id}-link-error`} className="text-xs text-destructive">{t("invalidLink")}</p>}
    </div>
  );

  return (
    <Reorder.Item
      value={item}
      layout="position"
      dragListener={false}
      dragControls={controls}
      className={cn(
        "rounded-lg border overflow-hidden flex group",
        "bg-card hover:border-primary/20",
        "border-border"
      )}
    >
      <div
        onPointerDown={(event) => {
          if (expanded) return;
          controls.start(event);
        }}
        aria-label={t("reorder")}
        title={t("reorder")}
        className={cn(
          "w-12 flex items-center justify-center border-r shrink-0 touch-none",
          "border-border",
          expanded
            ? "cursor-not-allowed"
            : "cursor-grab hover:bg-muted/50"
        )}
      >
        <GripVertical
          className={cn(
            "w-4 h-4 text-muted-foreground",
            expanded && "opacity-50",
            "transform transition-transform group-hover:scale-110"
          )}
        />
      </div>

      <div className="flex-1 min-w-0">
        <div
          role="button"
          tabIndex={0}
          aria-expanded={expanded}
          aria-controls={`${id}-content`}
          onClick={onToggle}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onToggle();
            }
          }}
          className={cn(
            "px-4 py-4 flex items-center justify-between",
            expanded && "bg-muted/10",
            "cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          )}
        >
          <div className="min-w-0 flex-1">
            <h3 className={cn("font-medium truncate text-foreground", item.visible === false && "text-muted-foreground")}>
              {item.title || t("untitled")}
            </h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {[item.venue, item.date, item.status && t(`statuses.${item.status}`)].filter(Boolean).join(" · ") || t("itemHint")}
            </p>
          </div>
          <div className="flex items-center gap-2 ms-4 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "text-sm",
                item.visible !== false
                  ? "hover:bg-gray-100 text-gray-500 dark:hover:bg-secondary dark:text-muted-foreground"
                  : "hover:bg-gray-100 text-gray-400 dark:hover:bg-secondary dark:text-muted-foreground"
              )}
              aria-label={item.visible === false ? t("show") : t("hide")}
              title={item.visible === false ? t("show") : t("hide")}
              onClick={(event) => {
                event.stopPropagation();
                onChange({ visible: item.visible === false });
              }}
            >
              {item.visible === false ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4 text-primary" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "text-sm",
                "dark:hover:bg-red-900/50 dark:text-red-400 hover:bg-red-50 text-red-600"
              )}
              aria-label={t("delete")}
              title={t("delete")}
              onClick={(event) => {
                event.stopPropagation();
                setDeleting(true);
              }}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
            <motion.div
              initial={false}
              animate={{ rotate: expanded ? 180 : 0 }}
            >
              <ChevronDown className="w-5 h-5 text-muted-foreground" />
            </motion.div>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="content"
              id={`${id}-content`}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ height: { duration: 0.25, ease: [0.4, 0, 0.2, 1] }, opacity: { duration: 0.2 } }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 space-y-4" onClick={(event) => event.stopPropagation()}>
                <div className="h-px w-full bg-border" />
          {inputField("title")}
          <div className="space-y-1.5">
            <label htmlFor={`${id}-authors`} className="text-sm font-medium">{t("labels.authors")}</label>
            <Textarea
              id={`${id}-authors`}
              value={item.authors}
              onChange={(event) => onChange({ authors: event.target.value })}
              placeholder={t("placeholders.authors")}
              rows={2}
              className="min-h-[68px] resize-y leading-relaxed"
              aria-describedby={`${id}-authors-hint`}
            />
            <p id={`${id}-authors-hint`} className="text-xs leading-relaxed text-muted-foreground">{t("authorsHint")}</p>

            {authorList.length > 0 && (
              <div className="rounded-lg border border-border/80 bg-muted/30 p-2.5 space-y-2 mt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground flex items-center gap-1.5">
                    <span className="inline-block w-1 h-3 rounded-full bg-primary" />
                    <span>{t("selectSelf")}</span>
                    <span className="text-[11px] text-muted-foreground font-normal">（{t("selectSelfHint")}）</span>
                  </span>
                  {currentHighlighted && (
                    <button
                      type="button"
                      onClick={() => onChange({ highlightedAuthor: "" })}
                      className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2"
                    >
                      {t("clearHighlight")}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {authorList.map((author, index) => {
                    const clean = cleanAuthorName(author);
                    const isSelected = !!currentHighlighted && clean.toLocaleLowerCase() === currentHighlighted.toLocaleLowerCase();
                    const isOwner = !!resumeOwnerName && clean.toLocaleLowerCase() === resumeOwnerName.toLocaleLowerCase();
                    return (
                      <button
                        key={`${author}-${index}`}
                        type="button"
                        onClick={() => onChange({ highlightedAuthor: isSelected ? "" : clean })}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-all cursor-pointer select-none",
                          isSelected
                            ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                            : "bg-background border border-border/80 hover:bg-muted text-foreground hover:border-primary/50"
                        )}
                        title={isSelected ? t("clearHighlight") : `${t("selectSelf")}: ${clean}`}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                        <span>{author}</span>
                        {isOwner && !isSelected && (
                          <span className="ms-0.5 rounded px-1 py-0.2 text-[10px] bg-muted text-muted-foreground font-normal">
                            {t("selfBadge")}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          {inputField("venue")}
          <div className="grid grid-cols-2 items-start gap-3">
            <Field label={t("labels.date")} value={item.date} onChange={(date) => onChange({ date })} type="date" />
            <div>
              <label htmlFor={`${id}-status`} className="mb-1.5 block text-sm font-medium">{t("labels.status")}</label>
              <Select value={item.status || "none"} onValueChange={(value) => onChange({ status: value === "none" ? "" : value as Publication["status"] })}>
                <SelectTrigger id={`${id}-status`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("statuses.none")}</SelectItem>
                  {PUBLICATION_STATUSES.map((status) => <SelectItem key={status} value={status}>{t(`statuses.${status}`)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {inputField("link")}
          <details className="group" open={item.description ? true : undefined}>
            <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">{t("labels.description")}</summary>
            <label htmlFor={`${id}-description`} className="sr-only">{t("labels.description")}</label>
            <Textarea id={`${id}-description`} value={item.description} onChange={(event) => onChange({ description: event.target.value })}
              placeholder={t("placeholders.description")} rows={3} className="mt-3 min-h-[80px] resize-y" />
          </details>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ThemeModal isOpen={deleting} title={item.title || t("untitled")} onClose={() => setDeleting(false)} onConfirm={onDelete} />
    </Reorder.Item>
  );
}

export default function PublicationsPanel() {
  const t = useTranslations("workbench.publicationsPanel");
  const resumeId = useResumeStore((state) => state.activeResume?.id);
  const publications = useResumeStore(
    (state) => state.activeResume?.publications
  );
  const publicationLayout = useResumeStore((state) =>
    normalizePublicationLayout(state.activeResume?.globalSettings?.publicationLayout)
  );
  const publicationGroupByStatus = useResumeStore((state) =>
    Boolean(state.activeResume?.globalSettings?.publicationGroupByStatus)
  );
  const updateResume = useResumeStore((state) => state.updateResume);
  const updateGlobalSettings = useResumeStore((state) => state.updateGlobalSettings);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  if (!resumeId) return null;
  const items = publications ?? [];
  const save = (nextPublications: Publication[]) =>
    updateResume(resumeId, { publications: nextPublications });
  const add = () => {
    const id = generateUUID();
    save([...items, { id, title: "", authors: "", highlightedAuthor: "", venue: "", date: "", status: "", link: "", description: "", visible: true }]);
    setExpandedId(id);
  };

  return (
    <div className="space-y-4 p-4" data-testid="publications-panel">
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-5 py-8 text-center">
          <BookOpen className="mx-auto mb-3 h-7 w-7 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-medium">{t("emptyTitle")}</h3>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("emptyDescription")}</p>
          <Button onClick={add} className="mt-5"><Plus className="me-2 h-4 w-4" />{t("addFirst")}</Button>
        </div>
      ) : (
        <>
          <PublicationLayoutSelector
            layout={publicationLayout}
            groupByStatus={publicationGroupByStatus}
            onLayoutChange={(layout) => updateGlobalSettings({ publicationLayout: layout })}
            onGroupByStatusChange={(checked) => updateGlobalSettings({ publicationGroupByStatus: checked })}
          />
          <Reorder.Group axis="y" values={items} onReorder={save} className="space-y-3">
            {items.map((item) => <PublicationItem key={item.id} item={item} expanded={expandedId === item.id}
              onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
              onChange={(patch) => save(items.map((entry) => entry.id === item.id ? { ...entry, ...patch } : entry))}
              onDelete={() => { save(items.filter((entry) => entry.id !== item.id)); if (expandedId === item.id) setExpandedId(null); }} />)}
          </Reorder.Group>
          <Button onClick={add} variant="outline" className="w-full border-dashed"><Plus className="me-2 h-4 w-4" />{t("add")}</Button>
        </>
      )}
    </div>
  );
}
