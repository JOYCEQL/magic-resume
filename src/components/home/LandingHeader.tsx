import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Menu, X } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { useLocaleSwitch } from "@/hooks/useLocaleSwitch";
import type { Locale } from "@/i18n/config";
import Link from "@/lib/link";
import Logo from "@/components/shared/Logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LandingGitHubStars } from "./LandingGitHubStars";
import { ContactPopover } from "@/components/shared/ContactPopover";
import atomGitIcon from "@/assets/landing/atomgit.png";

const LANDING_LOCALES: { code: Locale; short: string; label: string }[] = [
  { code: "zh", short: "中", label: "简体中文" },
  { code: "en", short: "EN", label: "English" },
  { code: "ar", short: "ع", label: "العربية" },
];

function AtomGitLink() {
  return (
    <a
      href="https://atomgit.com/JOYCEQL/magic-resume"
      target="_blank"
      rel="noopener noreferrer"
      className="landing-icon-button"
      title="AtomGit"
    >
      <img src={atomGitIcon} width={18} height={18} alt="AtomGit" />
    </a>
  );
}

export default function LandingHeader() {
  const { locale, switchLocale } = useLocaleSwitch();
  const t = useTranslations("home.redesign");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className={`landing-header${scrolled ? " is-scrolled" : ""}`}>
      <a className="landing-skip" href="#main-content">
        {t("nav.skip")}
      </a>
      <div className="landing-nav-shell">
        <Link
          href={`/${locale}`}
          className="landing-brand"
          aria-label={t("nav.home")}
        >
          <span className="landing-brand-mark">
            <Logo size={24} className="landing-brand-logo" />
          </span>
          <span className="landing-brand-text">
            {locale === "zh" ? "魔方简历" : "Magic Resume"}
          </span>
        </Link>

        <div className="landing-header-actions">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="landing-icon-button landing-language cursor-pointer"
                aria-label={t("nav.language")}
              >
                {LANDING_LOCALES.find((item) => item.code === locale)?.short ?? "中"}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[136px]">
              {LANDING_LOCALES.map((item) => (
                <DropdownMenuItem
                  key={item.code}
                  asChild
                  className="cursor-pointer justify-between"
                >
                  <Link
                    href={`/${item.code}`}
                    onClick={() => switchLocale(item.code)}
                  >
                    <span>{item.label}</span>
                    {locale === item.code && <Check className="h-3.5 w-3.5" />}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {locale === "zh" && (
            <div className="landing-header-github">
              <Link
                href="/zh/offerin"
                target="_blank"
                rel="noopener"
                className="landing-github-button cursor-pointer gap-1"
                title="AI 面试助手"
              >
                <span>AI 面试助手</span>
                <ArrowUpRight size={13} className="opacity-60" />
              </Link>
            </div>
          )}

          <ContactPopover
            renderWrapper={(popover) => (
              <div className="landing-header-github">{popover}</div>
            )}
          />

          <div className="landing-header-github">
            <LandingGitHubStars />
          </div>

          <div className="landing-header-github">
            <AtomGitLink />
          </div>

          <Link
            href="/app/dashboard/resumes"
            className="landing-button landing-button-mint landing-nav-cta"
          >
            {t("start")}
          </Link>

          <button
            type="button"
            className="landing-icon-button landing-menu-toggle"
            aria-expanded={open}
            aria-controls="landing-menu"
            aria-label={open ? t("nav.close") : t("nav.menu")}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="landing-mobile-nav"
          id="landing-menu"
          aria-label={t("nav.label")}
        >
          {locale === "zh" && (
            <Link
              href="/zh/offerin"
              target="_blank"
              rel="noopener"
              className="landing-github-button cursor-pointer w-full justify-center gap-1"
              onClick={() => setOpen(false)}
            >
              <span>AI 面试助手</span>
              <ArrowUpRight size={14} className="opacity-60" />
            </Link>
          )}

          <div className="landing-mobile-utilities">
            <ContactPopover />
            <LandingGitHubStars />
            <AtomGitLink />
          </div>

          <Link
            href="/app/dashboard/resumes"
            className="landing-button landing-button-mint"
            onClick={() => setOpen(false)}
          >
            <span>{t("start")}</span>
            <ArrowUpRight size={15} />
          </Link>
        </nav>
      )}
    </header>
  );
}
