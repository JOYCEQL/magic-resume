import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { useLocaleSwitch } from "@/hooks/useLocaleSwitch";
import { GITHUB_REPO_URL } from "@/config/constants";
import Link from "@/lib/link";
import Logo from "@/components/shared/Logo";

export default function Footer() {
  const { locale, switchLocale } = useLocaleSwitch();
  const t = useTranslations("home.redesign");
  const cols = useTranslations("home.redesign.studio.footerCols");
  const faq = useTranslations("home.faq");

  return (
    <footer className="landing-footer">
      <div className="landing-shell landing-footer-grid">
        <div className="landing-footer-brand-col">
          <Link href={`/${locale}`} className="landing-brand landing-footer-brand">
            <Logo size={26} className="landing-footer-logo" />
            <span>{locale === "zh" ? "魔方简历" : "Magic Resume"}</span>
          </Link>
          <p className="landing-footer-note">{t("footer.note")}</p>
        </div>

        <div className="landing-footer-col">
          <span className="landing-footer-heading">{cols("product")}</span>
          <Link href="/app/dashboard/resumes">{cols("editor")}</Link>
          <a href="#features">{t("nav.features")}</a>
          <a href="#workflow">{cols("workflow")}</a>
          <a href="#faq">{locale === "en" ? "FAQ" : faq("title")}</a>
        </div>

        <div className="landing-footer-col">
          <span className="landing-footer-heading">{cols("templates")}</span>
          <Link href="/app/dashboard/templates">{cols("allTpl")}</Link>
          <a href="#templates">{t("templates.classic")}</a>
          <a href="#templates">{t("templates.editorial")}</a>
          <a href="#templates">{t("templates.swiss")}</a>
        </div>

        <div className="landing-footer-col">
          <span className="landing-footer-heading">{cols("open")}</span>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
            GitHub <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          <a
            href="https://atomgit.com/JOYCEQL/magic-resume"
            target="_blank"
            rel="noopener noreferrer"
          >
            AtomGit <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          {locale === "zh" && (
            <Link href="/zh/offerin" target="_blank" rel="noopener">
              {cols("offerin")} <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="landing-footer-col">
          <span className="landing-footer-heading">{cols("lang")}</span>
          <Link href="/zh" onClick={() => switchLocale("zh")}>简体中文</Link>
          <Link href="/en" onClick={() => switchLocale("en")}>English</Link>
          <Link href="/ar" onClick={() => switchLocale("ar")}>العربية</Link>
        </div>
      </div>
    </footer>
  );
}
