import { useState } from "react";
import { ArrowUpRight, Expand } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import Link from "@/lib/link";

const TEMPLATES = ["classic", "minimalist", "editorial", "swiss"] as const;
type TemplateId = (typeof TEMPLATES)[number];

export default function TemplateShowcase() {
  const locale = useLocale();
  const t = useTranslations("home.redesign");
  const meta = useTranslations("home.redesign.studio.templateMeta");
  const [selected, setSelected] = useState<TemplateId>("editorial");
  const [preview, setPreview] = useState(false);

  const assetLocale = locale === "zh" ? "zh" : "en";

  return (
    <section
      className="landing-templates landing-section"
      id="templates"
      aria-labelledby="templates-title"
    >
      <div className="landing-shell">
        <div className="landing-section-heading">
          <h2 id="templates-title">{t("templates.title")}</h2>
          <p>{t("templates.description")}</p>
          <div className="landing-templates-cta">
            <Link
              href="/app/dashboard/templates"
              className="landing-button landing-button-white"
            >
              <span>{t("templates.all")}</span>
              <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Programa Double-Framed Craft Cards (outer #fcfbf9 + inner 1px dashed #eeece6 spec-sheet border) */}
        <div className="landing-template-grid">
          {TEMPLATES.map((id) => (
            <button
              key={id}
              type="button"
              className="landing-template-card"
              onClick={() => {
                setSelected(id);
                setPreview(true);
              }}
              aria-haspopup="dialog"
              aria-label={t("templates.preview", {
                name: t(`templates.${id}`),
              })}
            >
              <span className="landing-template-inner">
                <span className="landing-template-mount">
                  <img
                    src={`/landing/${assetLocale}-${id}.webp`}
                    alt={t("templates.alt", { name: t(`templates.${id}`) })}
                    width={800}
                    height={1132}
                    loading="lazy"
                  />
                </span>
                <span className="landing-template-foot">
                  <span className="landing-template-meta">
                    <span className="landing-template-name">
                      {t(`templates.${id}`)}
                    </span>
                    <span className="landing-template-sub">{meta(id)}</span>
                  </span>
                  <Expand size={14} strokeWidth={1.6} className="landing-template-icon" aria-hidden="true" />
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-h-[90dvh] max-w-[560px] overflow-y-auto">
          <DialogTitle>{t(`templates.${selected}`)}</DialogTitle>
          <DialogDescription>
            {t("templates.previewDescription")}
          </DialogDescription>
          <img
            src={`/landing/${assetLocale}-${selected}.webp`}
            alt={t("templates.alt", { name: t(`templates.${selected}`) })}
            width={800}
            height={1132}
            className="w-full rounded-[8px] border border-[#eeece6]"
          />
          <Link
            href="/app/dashboard/templates"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[6px] bg-[#fdffa2] px-5 text-sm font-medium text-[#1a1916] shadow-[0_1px_2px_rgba(0,0,0,0.2),0_0_0_1px_rgba(229,225,146,0.85)] transition-colors hover:bg-[#f4f686]"
          >
            {t("templates.all")}
            <ArrowUpRight size={15} />
          </Link>
        </DialogContent>
      </Dialog>
    </section>
  );
}
