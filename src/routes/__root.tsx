import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import appCss from "../app/globals.css?url";
import landingCss from "@/components/home/landing.css?url";
import offerinCss from "@/components/offerin/offerin.scss?url";
import appFontCss from "@/app/font.css?url";
import tiptapCss from "@/styles/tiptap.scss?url";
import sonnerCss from "sonner/dist/styles.css?url";
import { NextIntlClientProvider } from "@/i18n/compat/client";
import { useEffect, useState } from "react";
import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";
import arMessages from "@/i18n/locales/ar.json";
import { Providers } from "@/app/providers";
import { getLocaleFromPathname, getPreferredLocale } from "@/i18n/runtime";
import { LOCALE_CHANGE_EVENT } from "@/hooks/useLocaleSwitch";
import { locales, type Locale } from "@/i18n/config";
import { ReactGrab } from "@/components/dev/ReactGrab";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "baidu-site-verification",
        content: "codeva-us6tyoiVto",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { title: "Magic Resume" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      // Keep landing styles ready before client-side navigation renders the page.
      {
        rel: "stylesheet",
        href: landingCss,
      },
      // Load before route navigation, and keep one stylesheet through hydration.
      {
        rel: "stylesheet",
        href: offerinCss,
      },
    ],
  }),
  component: RootComponent,
  notFoundComponent: RootNotFound,
});

function RootComponent() {
  // Follow the resolved location so the landing theme only changes after the
  // outlet has actually left the landing page, not while the next route loads.
  const pathname = useRouterState({
    select: (state) => (state.resolvedLocation ?? state.location).pathname,
  });
  const landingLocale = getLocaleFromPathname(pathname);
  const isLandingPage =
    landingLocale !== null &&
    pathname.replace(/\/$/, "") === `/${landingLocale}`;
  const isOfferInPage = pathname.includes("/offerin");
  const forceLight = isLandingPage || isOfferInPage;

  const [locale, setLocale] = useState<Locale>(() => getPreferredLocale(pathname));

  useEffect(() => {
    const nextFromPath = getLocaleFromPathname(pathname);
    if (nextFromPath && nextFromPath !== locale) {
      setLocale(nextFromPath);
    }
  }, [pathname, locale]);

  useEffect(() => {
    const handleLocaleChange = (e: Event) => {
      const customEvent = e as CustomEvent<Locale>;
      if (customEvent.detail && locales.includes(customEvent.detail)) {
        setLocale(customEvent.detail);
      }
    };
    window.addEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    return () => {
      window.removeEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    };
  }, []);

  const messages = locale === "en" ? enMessages : locale === "ar" ? arMessages : zhMessages;

  useEffect(() => {
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  }, [locale]);

  // React does not patch <html> attributes after hydration (suppressHydrationWarning),
  // so keep lang and dir in sync with the active locale on every change.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Discover editor styles before the browser-only service chunk loads. */}
        {!forceLight && <>
          <link rel="stylesheet" href={appFontCss} />
          <link rel="stylesheet" href={tiptapCss} />
          <link rel="stylesheet" href={sonnerCss} />
        </>}
        <link rel="icon" href="/favicon.ico?v=2" />
        <link rel="icon" href="/icon.png" />
      </head>
      <body>
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone="Asia/Shanghai"
        >
          <Providers forcedTheme={forceLight ? "light" : undefined}>
            <ReactGrab />
            <Outlet />
          </Providers>
        </NextIntlClientProvider>
        <Scripts />
      </body>
    </html>
  );
}

function RootNotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <p className="text-muted-foreground">页面不存在</p>
    </main>
  );
}
