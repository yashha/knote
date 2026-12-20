"use client";
// Replaces the root layout when it fails itself (#47): its own document,
// without the app's styles and language provider, so the text follows the
// browser's language and the look stays plain.
import { useLayoutSync } from "@/modules/ui/ui/effects";
import { LOCALE_COOKIE, pickLocale, translate, type Locale } from "@/modules/i18n/i18n";
import { CHECK_EVENT, STALE_CHUNK_EVENT } from "@/modules/platform/stale-copy";

// As the server picks it: the chosen language (cookie), else the browser's
// languages in their order ("fr-FR, en-US" → en-US), else the default.
type BrowserLanguages = Pick<Navigator, "language" | "onLine"> & { languages?: Navigator["languages"] };

function browserLocale(browser: BrowserLanguages): Locale {
  const cookie = typeof document === "undefined" ? null : document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`))?.[1];
  const languages = browser.languages?.length ? browser.languages : [browser.language || ""];
  return pickLocale(cookie, languages.join(","));
}

// This page cannot wait for a catalogue: German is the source language, so
// it needs none; other languages show the English text until it is loaded.
export default function GlobalError({ error, retry, reset, browser }: { error: unknown; retry: () => void; reset: () => void; browser: BrowserLanguages }) {
  const t = translate(browserLocale(browser));
  const offline = browser.onLine === false;
  useLayoutSync(() => {
    console.error(error);
    // Perhaps a page of an older build (modules/platform/stale-copy.ts, #61, #182): it
    // loads the live one once when the server runs a newer build.
    const chunk = error instanceof Object && "name" in error && error.name === "ChunkLoadError";
    window.dispatchEvent(new Event(chunk ? STALE_CHUNK_EVENT : CHECK_EVENT));
  }, [error]);
  return (
    <html lang={browserLocale(browser)}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "Canvas", color: "CanvasText", colorScheme: "light dark" }}>
        <title>K-Note</title>
        <main role="alert" style={{ maxWidth: 420, margin: "18vh auto 0", padding: "0 20px", textAlign: "center", lineHeight: 1.5 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>
            {offline
              ? t("Nicht offline verfügbar – versuche es wieder, wenn du online bist.", "Not available offline – try again when you're online.")
              : t("Etwas ist schiefgelaufen.", "Something went wrong.")}
          </h1>
          <button type="button" style={{ font: "inherit", padding: "8px 16px", borderRadius: 8, cursor: "pointer" }} onClick={() => (browser.onLine ? retry() : reset())}>
            {t("Erneut versuchen", "Try again")}
          </button>
        </main>
      </body>
    </html>
  );
}
