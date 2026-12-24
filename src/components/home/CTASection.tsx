import { useTranslations } from "@/i18n/compat/client";
import Link from "@/lib/link";

export default function CTASection() {
  const t = useTranslations("home.cta");
  const hero = useTranslations("home.hero");

  return (
    <section className="landing-closing" aria-labelledby="closing-title">
      <div className="landing-shell landing-closing-inner">
        <h2 id="closing-title">{t("title")}</h2>
        <p>{t("description")}</p>
        <div className="landing-closing-cta">
          <Link
            href="/app/dashboard/resumes"
            className="landing-button landing-button-butter"
          >
            {t("button")}
          </Link>
          <Link
            href="/app/dashboard/templates"
            className="landing-button landing-button-white"
          >
            {hero("secondary")}
          </Link>
        </div>
      </div>
    </section>
  );
}
