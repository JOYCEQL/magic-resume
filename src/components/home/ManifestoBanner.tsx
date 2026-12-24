import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import Link from "@/lib/link";

export default function ManifestoBanner() {
  const locale = useLocale();
  const manifesto = useTranslations("home.redesign.studio.manifesto");
  const assetLocale = locale === "zh" ? "zh" : "en";

  return (
    <section className="manifesto-section" aria-labelledby="manifesto-quote">
      <div className="landing-shell">
        <div className="manifesto-banner">
          <img
            src="/landing/studio-manifesto.webp"
            alt=""
            width={1344}
            height={756}
            loading="lazy"
            className="manifesto-bg"
            aria-hidden="true"
          />
          <div className="manifesto-scrim" aria-hidden="true" />

          <div className="manifesto-content">
            <h2 id="manifesto-quote">{manifesto("quote")}</h2>
            <p>{manifesto("subtitle")}</p>

            <div className="manifesto-action">
              <Link
                href="/app/dashboard/resumes"
                className="landing-button landing-button-butter"
              >
                <span>{manifesto("cta")}</span>
                <ArrowRight size={15} strokeWidth={1.8} className="landing-cta-arrow" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="manifesto-mini-sheet" aria-hidden="true">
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
    </section>
  );
}
