import { useState } from "react";
import {
  ArrowRight,
  Check,
  FileImage,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/compat/client";

const CARD_SWATCHES = [
  { id: "ink", hex: "#1a1916" },
  { id: "terracotta", hex: "#c2410c" },
  { id: "cobalt", hex: "#1d4ed8" },
  { id: "forest", hex: "#0f766e" },
] as const;

export default function FeaturesSection() {
  const locale = useLocale();
  const t = useTranslations("home.features");
  const ill = useTranslations("home.redesign.illustrations");
  const bento = useTranslations("home.redesign.studio.bento");
  const [cardAccent, setCardAccent] = useState<string>("#c2410c");

  const assetLocale = locale === "zh" ? "zh" : "en";

  return (
    <section
      className="landing-features landing-section"
      id="features"
      aria-labelledby="features-title"
    >
      <div className="landing-shell">
        <div className="landing-section-heading">
          <h2 id="features-title">{t("title")}</h2>
          <p>{t("subtitle")}</p>
        </div>

        {/* 6 Materially Distinct Art-Directed Studio Cards */}
        <div className="studio-bento-6">
          {/* 1. AI Polish: Dark espresso AI command bar + organic highlighter brush stroke */}
          <article className="sb-card">
            <div className="sb-head">
              <h3>{t("ai.item1")}</h3>
              <p>{t("ai.item1_description")}</p>
            </div>
            <div className="sb-stage sb-stage-polish" aria-hidden="true">
              <div className="sb-cmd-pill">
                <span className="sb-cmd-spark">
                  <Sparkles size={13} strokeWidth={2} />
                </span>
                <span className="sb-cmd-label">{ill("polished")}</span>
                <span className="sb-cmd-apply">
                  <Check size={11} strokeWidth={2.5} />
                  {bento("applyAction")}
                </span>
              </div>

              <div className="sb-manuscript">
                <p className="sb-strike">{ill("before")}</p>
                <p className="sb-manuscript-after">
                  <mark className="sb-brush-yellow">{ill("after")}</mark>
                </p>
              </div>
            </div>
          </article>

          {/* 2. Grammar Check: Ruled editorial proofreader sheet + coral wave + mint loupe */}
          <article className="sb-card">
            <div className="sb-head">
              <h3>{t("ai.item2")}</h3>
              <p>{t("ai.item2_description")}</p>
            </div>
            <div className="sb-stage sb-stage-proof" aria-hidden="true">
              <div className="sb-ruled-paper">
                <div className="sb-ruled-margin" />
                <div className="sb-ruled-content">
                  <span className="sb-ruled-head">{ill("experience")}</span>
                  <p className="sb-ruled-sentence">
                    {ill("grammarStart")}
                    <span className="sb-wave-err">{ill("grammarError")}</span>{" "}
                    <mark className="sb-hl-mint">{ill("grammarCorrect")}</mark>
                    {ill("grammarEnd")}
                  </p>
                </div>
              </div>

              <div className="sb-proof-loupe">
                <span className="sb-mint-check">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                <span className="sb-callout-old">{ill("grammarError")}</span>
                <ArrowRight size={12} className="landing-cta-arrow sb-callout-arrow" />
                <strong className="sb-callout-new">{ill("grammarCorrect")}</strong>
              </div>
            </div>
          </article>

          {/* 3. Local-First Privacy: Tactile warm-linen folder pocket with real resume sliding out */}
          <article className="sb-card">
            <div className="sb-head">
              <h3>{t("storage.item1")}</h3>
              <p>{t("storage.item1_description")}</p>
            </div>
            <div className="sb-stage sb-stage-folder" aria-hidden="true">
              <div className="sb-pocket-wrap">
                <div className="sb-pocket-back">
                  <span className="sb-pocket-tab">~/Resumes</span>
                </div>

                {/* Real printed resume & JSON config tucked inside the physical folder */}
                <div className="sb-pocket-doc sb-pocket-json">
                  <span className="sb-json-tag">JSON</span>
                  <code>{`{"local": true}`}</code>
                </div>
                <div className="sb-pocket-doc sb-pocket-resume">
                  <img
                    src={`/landing/${assetLocale}-minimalist.webp`}
                    alt=""
                    width={800}
                    height={1132}
                    loading="lazy"
                  />
                </div>

                <div className="sb-pocket-front">
                  <span className="sb-pocket-lock">
                    <LockKeyhole size={14} strokeWidth={1.9} />
                  </span>
                  <span className="sb-pocket-label">{bento("localBadge")}</span>
                </div>
              </div>
            </div>
          </article>

          {/* 4. Multi-Format Export: Real A4 PDF sheet + Mint PNG + Dark Espresso JSON/MD code card */}
          <article className="sb-card">
            <div className="sb-head">
              <h3>{t("storage.item2")}</h3>
              <p>{t("storage.item2_description")}</p>
            </div>
            <div className="sb-stage sb-stage-trio" aria-hidden="true">
              <div className="sb-trio-deck">
                <div className="sb-trio-card sb-trio-png">
                  <span className="sb-trio-pill sb-trio-pill-mint">PNG</span>
                  <FileImage size={20} strokeWidth={1.5} className="sb-trio-icon" />
                  <span className="sb-trio-cap">{ill("share")}</span>
                </div>

                <div className="sb-trio-card sb-trio-pdf">
                  <span className="sb-trio-pill sb-trio-pill-yellow">PDF · A4</span>
                  <div className="sb-trio-thumb">
                    <img
                      src={`/landing/${assetLocale}-classic.webp`}
                      alt=""
                      width={800}
                      height={1132}
                      loading="lazy"
                    />
                  </div>
                </div>

                <div className="sb-trio-card sb-trio-code">
                  <span className="sb-trio-pill sb-trio-pill-dark">JSON / MD</span>
                  <pre className="sb-trio-pre">{`# Resume\n- PDF\n- .json`}</pre>
                </div>
              </div>
            </div>
          </article>

          {/* 5. Real-time WYSIWYG: Real miniature studio split with actual Editorial A4 resume */}
          <article className="sb-card">
            <div className="sb-head">
              <h3>{bento("wysiwygTitle")}</h3>
              <p>{bento("wysiwygDesc")}</p>
            </div>
            <div className="sb-stage sb-stage-wy" aria-hidden="true">
              <div className="sb-wy-window">
                <div className="sb-wy-topbar">
                  <span className="sb-wy-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="sb-wy-sync">
                    <i className="sb-wy-sync-dot" />
                    0ms
                  </span>
                </div>
                <div className="sb-wy-split">
                  <div className="sb-wy-left">
                    <div className="sb-wy-input is-active">
                      <span className="sb-wy-k">{bento("fieldName")}</span>
                      <span className="sb-wy-v">
                        {bento("sampleName")}
                        <i className="sb-wy-caret" />
                      </span>
                    </div>
                    <div className="sb-wy-input">
                      <span className="sb-wy-k">{bento("fieldRole")}</span>
                      <span className="sb-wy-v">{bento("sampleRole")}</span>
                    </div>
                  </div>
                  <div className="sb-wy-right">
                    <img
                      src={`/landing/${assetLocale}-editorial.webp`}
                      alt=""
                      width={800}
                      height={1132}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* 6. Typography & Color Control: Millimeter drafting ruler + Interactive Pantone Swatch Tabs */}
          <article className="sb-card">
            <div className="sb-head">
              <h3>{bento("styleTitle")}</h3>
              <p>{bento("styleDesc")}</p>
            </div>
            <div
              className="sb-stage sb-stage-draft"
              style={{ "--card-accent": cardAccent } as React.CSSProperties}
            >
              <div className="sb-ruler" aria-hidden="true" />
              <div className="sb-draft-workspace">
                <div
                  className="sb-swatch-tabs"
                  role="radiogroup"
                  aria-label={bento("themeLabel")}
                >
                  {CARD_SWATCHES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={cardAccent === s.hex}
                      aria-label={s.id}
                      className={`sb-swatch-tab${cardAccent === s.hex ? " is-active" : ""}`}
                      style={{ "--tab-c": s.hex } as React.CSSProperties}
                      onClick={() => setCardAccent(s.hex)}
                    />
                  ))}
                </div>

                <div className="sb-draft-sheet" aria-hidden="true">
                  <div className="sb-draft-accent-bar" />
                  <div className="sb-draft-inner">
                    <span className="sb-draft-name">{bento("sampleName")}</span>
                    <span className="sb-draft-role">{bento("sampleRole")}</span>
                    <span className="sb-draft-divider" />
                    <span className="sb-draft-meta">
                      {bento("fontValue")} · 1.5×
                    </span>
                    <span className="sb-draft-skill">{bento("sampleSkill")}</span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
