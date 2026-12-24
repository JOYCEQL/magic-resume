import { useTranslations } from "@/i18n/compat/client";
import { useGitHubStars } from "@/hooks/useGitHubStars";
import Link from "@/lib/link";
import editor640 from "@/assets/landing/editor-640.webp";
import editor1280 from "@/assets/landing/editor-1280.webp";
import editor2560 from "@/assets/landing/editor-2560.webp";

export default function HeroSection() {
  const t = useTranslations("home.redesign");
  const studio = useTranslations("home.redesign.studio");
  const hero = useTranslations("home.hero");
  const liveStars = useGitHubStars(true);
  const rawProofs = studio.raw("proofs") as string[];
  const proofs = rawProofs.map((item, idx) =>
    idx === 0 && typeof liveStars === "number"
      ? item.replace(/11,700\+/, liveStars.toLocaleString("en-US"))
      : item
  );

  return (
    <>
      <section className="landing-hero" aria-labelledby="hero-title">
        {/* Full-bleed Sunlit Architectural Studio Photograph */}
        <div className="hero-photo-backdrop" aria-hidden="true">
          <img
            src="/landing/studio-hero-desk.webp"
            alt=""
            width={1344}
            height={756}
            loading="eager"
            {...{ fetchpriority: "high" }}
          />
        </div>
        <div className="hero-grid-overlay" aria-hidden="true" />

        <div className="landing-shell hero-top-copy">
          <h1 id="hero-title" className="landing-hero-title">
            {hero("title")}
          </h1>
          <p className="landing-hero-subtitle">{hero("subtitle")}</p>
          <div className="hero-cta-row">
            <Link
              href="/app/dashboard/resumes"
              className="landing-button landing-button-dark"
            >
              {hero("cta")}
            </Link>
            <a
              href="#templates"
              className="landing-button landing-button-white"
            >
              {hero("secondary")}
            </a>
          </div>
        </div>

        {/* Real Magic Resume Workspace Resting Cleanly on the Photographed Studio Desk */}
        <div className="hero-desk-stage">
          <div className="hero-display-shell">
            <Link
              href="/app/dashboard/resumes"
              className="hero-sticky-note"
              aria-label={studio("stickyNote")}
            >
              <span>{studio("stickyNote")}</span>
            </Link>

            <Link
              href="/app/dashboard/resumes"
              className="hero-display-frame"
              aria-label={hero("cta")}
            >
              <img
                src={editor1280}
                srcSet={`${editor640} 640w, ${editor1280} 1280w, ${editor2560} 2560w`}
                sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1200px) 74vw, 820px"
                alt={t("hero.editorAlt")}
                width={3976}
                height={2028}
                loading="eager"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Monochrome Studio Proof Strip grounding the desk edge */}
      <div className="studio-proof-strip">
        <div className="landing-shell studio-proof-inner">
          {proofs.map((item) => (
            <span className="studio-proof-item" key={item}>
              {item}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
