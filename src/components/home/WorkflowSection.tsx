import { useState } from "react";
import { ArrowRight, Check, FolderClosed, LockKeyhole, Sparkles, SpellCheck } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import Link from "@/lib/link";

const SWATCHES = [
  { id: "ink", hex: "#1a1916" },
  { id: "terracotta", hex: "#c2410c" },
  { id: "cobalt", hex: "#1d4ed8" },
  { id: "forest", hex: "#0f766e" },
] as const;

export default function WorkflowSection() {
  const t = useTranslations("home.features");
  const ill = useTranslations("home.redesign.illustrations");
  const wf = useTranslations("home.redesign.studio.workflow");

  const [aiTab, setAiTab] = useState<"polish" | "grammar">("polish");
  const [accentHex, setAccentHex] = useState<string>("#c2410c");
  const [density, setDensity] = useState<"balanced" | "compact">("balanced");
  const [storageTab, setStorageTab] = useState<"local" | "import">("local");

  return (
    <section
      className="workflow-section landing-section"
      id="workflow"
      aria-labelledby="workflow-title"
    >
      <div className="landing-shell">
        <div className="landing-section-heading">
          <h2 id="workflow-title">{wf("title")}</h2>
          <p>{wf("subtitle")}</p>
        </div>

        <div className="wf-chapters">
          {/* Chapter 1: Writing, refined */}
          <article className="wf-row">
            <div className="wf-copy">
              <h3>{wf("c1Title")}</h3>
              <p className="wf-body">{wf("c1Body")}</p>
              <div className="wf-segmented" role="tablist" aria-label={wf("c1Title")}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={aiTab === "polish"}
                  className={`wf-tab${aiTab === "polish" ? " is-active" : ""}`}
                  onClick={() => setAiTab("polish")}
                >
                  <Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>{t("ai.item1")}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={aiTab === "grammar"}
                  className={`wf-tab${aiTab === "grammar" ? " is-active" : ""}`}
                  onClick={() => setAiTab("grammar")}
                >
                  <SpellCheck size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>{t("ai.item2")}</span>
                </button>
              </div>
              <div className="wf-cta">
                <Link href="/app/dashboard/resumes" className="landing-button landing-button-white">
                  <span>{wf("c1Cta")}</span>
                  <ArrowRight size={14} strokeWidth={1.8} className="landing-cta-arrow" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="wf-visual">
              <div className="wf-halftone" aria-hidden="true" />
              <div className="wf-sheet" key={aiTab}>
                {aiTab === "polish" ? (
                  <>
                    <div className="wf-sheet-head">
                      <span>{ill("experience")}</span>
                      <span className="wf-sheet-note">{ill("polished")}</span>
                    </div>
                    <p className="wf-draft">{ill("before")}</p>
                    <p className="wf-final">
                      <mark className="sb-hl-yellow">{ill("after")}</mark>
                    </p>
                    <div className="wf-sheet-foot">
                      <span>{ill("clear")}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ill("yourVoice")}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="wf-sheet-head">
                      <span>{ill("experience")}</span>
                      <span className="wf-sheet-note">{ill("corrected")}</span>
                    </div>
                    <p className="wf-proof">
                      {ill("grammarStart")}
                      <del>{ill("grammarError")}</del>{" "}
                      <mark className="sb-hl-mint">{ill("grammarCorrect")}</mark>
                      {ill("grammarEnd")}
                    </p>
                    <div className="wf-sheet-foot">
                      <span>{ill("grammarError")}</span>
                      <ArrowRight size={13} className="landing-cta-arrow" aria-hidden="true" />
                      <strong>{ill("grammarCorrect")}</strong>
                    </div>
                  </>
                )}
              </div>
            </div>
          </article>

          {/* Chapter 2: Live Interactive Mini-Resume Playground */}
          <article className="wf-row wf-row-reverse">
            <div className="wf-copy">
              <h3>{wf("c2Title")}</h3>
              <p className="wf-body">{wf("c2Body")}</p>

              <div className="wf-style-controls">
                <div className="wf-swatches" role="radiogroup" aria-label={wf("ariaAccent")}>
                  {SWATCHES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={accentHex === s.hex}
                      aria-label={s.id}
                      className={`wf-swatch${accentHex === s.hex ? " is-active" : ""}`}
                      style={{ "--dot": s.hex } as React.CSSProperties}
                      onClick={() => setAccentHex(s.hex)}
                    />
                  ))}
                </div>

                <div className="wf-segmented" role="tablist" aria-label={wf("ariaDensity")}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={density === "balanced"}
                    className={`wf-tab${density === "balanced" ? " is-active" : ""}`}
                    onClick={() => setDensity("balanced")}
                  >
                    {wf("densityBalanced")}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={density === "compact"}
                    className={`wf-tab${density === "compact" ? " is-active" : ""}`}
                    onClick={() => setDensity("compact")}
                  >
                    {wf("densityCompact")}
                  </button>
                </div>
              </div>

              <div className="wf-cta">
                <Link href="/app/dashboard/resumes" className="landing-button landing-button-white">
                  <span>{wf("c2Cta")}</span>
                  <ArrowRight size={14} strokeWidth={1.8} className="landing-cta-arrow" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="wf-visual">
              <div className="wf-halftone" aria-hidden="true" />
              <div
                className={`wf-live-resume is-${density}`}
                style={{ "--live-accent": accentHex } as React.CSSProperties}
              >
                <div className="wf-lr-header">
                  <div>
                    <strong className="wf-lr-name">{wf("c2Name")}</strong>
                    <span className="wf-lr-role">{wf("c2Role")}</span>
                  </div>
                  <span className="wf-lr-bar" aria-hidden="true" />
                </div>
                <div className="wf-lr-section">{wf("c2Sec")}</div>
                <div className="wf-lr-company">{wf("c2Company")}</div>
                <ul className="wf-lr-list">
                  <li>{wf("c2Bullet1")}</li>
                  <li>{wf("c2Bullet2")}</li>
                </ul>
              </div>
            </div>
          </article>

          {/* Chapter 3: Privacy & Multi-format Export */}
          <article className="wf-row">
            <div className="wf-copy">
              <h3>{wf("c3Title")}</h3>
              <p className="wf-body">{wf("c3Body")}</p>
              <div className="wf-segmented" role="tablist" aria-label={wf("c3Title")}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={storageTab === "local"}
                  className={`wf-tab${storageTab === "local" ? " is-active" : ""}`}
                  onClick={() => setStorageTab("local")}
                >
                  <LockKeyhole size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>{t("storage.item1")}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={storageTab === "import"}
                  className={`wf-tab${storageTab === "import" ? " is-active" : ""}`}
                  onClick={() => setStorageTab("import")}
                >
                  <span>{wf("c3TabImport")}</span>
                </button>
              </div>
              <div className="wf-cta">
                <Link href="/app/dashboard/resumes" className="landing-button landing-button-dark">
                  <span>{wf("c3Cta")}</span>
                </Link>
              </div>
            </div>

            <div className="wf-visual">
              <div className="wf-halftone" aria-hidden="true" />
              <div className="wf-sheet" key={storageTab}>
                {storageTab === "local" ? (
                  <>
                    <div className="wf-sheet-head">
                      <span>{ill("yourDevice")}</span>
                      <LockKeyhole size={14} strokeWidth={1.8} aria-hidden="true" />
                    </div>
                    <div className="sb-folder">
                      <FolderClosed size={14} strokeWidth={1.7} aria-hidden="true" />
                      <span>{ill("yourResume")}</span>
                    </div>
                    <div className="sb-file">
                      <strong>resume.json</strong>
                      <span>{ill("backup")}</span>
                      <Check size={14} strokeWidth={1.9} aria-hidden="true" />
                    </div>
                    <div className="sb-file">
                      <strong>resume.pdf</strong>
                      <span>{ill("apply")}</span>
                      <Check size={14} strokeWidth={1.9} aria-hidden="true" />
                    </div>
                  </>
                ) : (
                  <div className="sb-export-grid wf-export-grid">
                    {[
                      { name: "PDF", sub: wf("c3ImportPdf"), swatch: "#fdffa2" },
                      { name: "Markdown", sub: wf("c3ImportMd"), swatch: "#a7f3d0" },
                      { name: "JSON", sub: wf("c3ImportJson"), swatch: "#ffc2d4" },
                      { name: "Folder", sub: ill("localTitle"), swatch: "#92a8ba" },
                    ].map((fmt) => (
                      <div className="sb-export-item" key={fmt.name}>
                        <span className="sb-swatch-bar" style={{ background: fmt.swatch }} />
                        <strong>{fmt.name}</strong>
                        <span>{fmt.sub}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
