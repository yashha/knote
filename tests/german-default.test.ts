import { z } from "zod";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.FLOWPLAN_DATA_DIR = mkdtempSync(join(tmpdir(), "flowplan-german-"));
process.env.APP_URL = "https://flowplan.example.test";
const { run, id, one } = await import("../modules/platform/db");
const { CATALOG_LOCALES, DEFAULT_LOCALE, IN_TRANSLATION, LANGUAGES, LOCALES, docsLanguage, isLocale, localeTag, pickLocale, textLocale, translate } = await import("../modules/i18n/i18n");
const { userLocale, fixedLanguage, setFixedLanguage } = await import("../modules/platform/user-locale");
const { hookConfigSchema } = await import("../modules/notifications/notification-templates");
const { ensureCatalog, SERVER_CATALOGS } = await import("../modules/i18n/i18n-catalogs-server");
const { localizedMessage } = await import("../modules/i18n/i18n-errors");
const mail = await import("../modules/notifications/mail");

// German is the default language: whoever names no language Flowplan speaks
// (no profile language, no cookie, no supported browser language, no stored
// preference) gets German. Every language in LANGUAGES is offered, including
// Japanese and the catalogue languages.

test("German is the default and every language in LANGUAGES is offered", () => {
  assert.equal(DEFAULT_LOCALE, "de");
  assert.deepEqual(LOCALES, Object.keys(LANGUAGES));
  assert.deepEqual(LOCALES, ["de", "en", "en-US", "es", "fr", "hi", "pl", "pt", "zh", "ru", "ja", "zh-Hant"]);
  assert.deepEqual([...IN_TRANSLATION], []);
  assert.equal(LANGUAGES.ja.name, "日本語");
  assert.equal(localeTag("ja"), "ja-JP");
  assert.equal(localeTag("de"), "de-DE");
  for (const code of LOCALES) {
    assert.ok(isLocale(code), `${code} is offered`);
    assert.ok(CATALOG_LOCALES.includes(code), `${code} keeps its catalogue`);
    assert.ok(SERVER_CATALOGS.includes(code) === (textLocale(code) !== "de" && textLocale(code) !== "en"), `${code} loader`);
  }
  assert.equal(isLocale("de"), true);
  assert.equal(isLocale("xx"), false);
  assert.equal(textLocale("ja"), "ja");
  assert.equal(textLocale("en-US"), "en");
  // Docs: German, French and Chinese keep their docs; others read English.
  assert.equal(docsLanguage("de"), "de");
  assert.equal(docsLanguage("fr"), "fr");
  assert.equal(docsLanguage("zh"), "zh");
  for (const code of ["en", "en-US", "es", "hi", "pl", "pt", "ru", "ja", "zh-Hant"]) assert.equal(docsLanguage(code), "en", code);
  assert.equal(translate("de")("Anmelden", "Sign in"), "Anmelden");
});

test("no offered language from the reader: German; an offered one is kept", () => {
  assert.equal(pickLocale(null, null), "de");
  assert.equal(pickLocale(undefined, ""), "de");
  assert.equal(pickLocale("xx", "it-IT;q=0.9"), "de");
  assert.equal(pickLocale(undefined, "de-DE,de;q=0.9"), "de");
  assert.equal(pickLocale(undefined, "en-US"), "en-US");
  assert.equal(pickLocale(undefined, "ja-JP,ja;q=0.9"), "ja");
  assert.equal(pickLocale(undefined, "fr-FR,fr;q=0.9"), "fr");
  assert.equal(pickLocale(undefined, "es-ES"), "es");
  assert.equal(pickLocale(undefined, "hi-IN"), "hi");
  assert.equal(pickLocale(undefined, "zh-CN"), "zh");
  assert.equal(pickLocale("en", "de"), "en");
  assert.equal(pickLocale("fr", "ja"), "fr");
  assert.equal(pickLocale("de", "en-GB"), "de");
  assert.equal(pickLocale(undefined, "it-IT,es;q=0.9"), "es");
  assert.equal(pickLocale(undefined, "en-US;q=0.5,fr;q=0.9"), "fr");
  assert.equal(pickLocale("xx", "pl-PL,en;q=0.5"), "pl");
});

test("a missing Japanese or English text shows in English; German is the source", async () => {
  await ensureCatalog("ja");
  assert.equal(translate("ja")("Ein Text ohne Übersetzung", "A text without a translation"), "A text without a translation");
  assert.equal(translate("en")("Ein Text ohne Übersetzung", "A text without a translation"), "A text without a translation");
  assert.equal(translate("en-US")("Offen", "Open||state"), "Open");
  assert.equal(translate("de")("Ein Text ohne Übersetzung", "A text without a translation"), "Ein Text ohne Übersetzung");
});

test("the Japanese catalogue translates every text, placeholders kept", () => {
  const en = z.record(z.string(), z.string()).parse(JSON.parse(readFileSync(new URL("../locales/en.json", import.meta.url), "utf8")));
  const ja = z.record(z.string(), z.string()).parse(JSON.parse(readFileSync(new URL("../locales/ja.json", import.meta.url), "utf8")));
  const placeholders = (text: string) => (text.match(/\{\d+\}/g) || []).sort().join();
  const missing = Object.keys(en).filter((key) => !ja[key]);
  assert.deepEqual(missing, []);
  const broken = Object.keys(en).filter((key) => placeholders(key) !== placeholders(ja[key]));
  assert.deepEqual(broken, []);
});

test("texts and server messages come out in German and in Japanese", async () => {
  assert.equal(translate("de")("Anmelden", "Sign in"), "Anmelden");
  assert.equal(localizedMessage("Seite nicht gefunden.", "de"), "Seite nicht gefunden.");
  assert.equal(localizedMessage("Eigenschaft „Status“ wurde nicht gefunden.", "de"), "Eigenschaft „Status“ wurde nicht gefunden.");
  await ensureCatalog("ja");
  assert.equal(translate("ja")("Anmelden", "Sign in"), "ログイン");
  assert.equal(localizedMessage("Seite nicht gefunden.", "ja"), "ページが見つかりません。");
  assert.equal(localizedMessage("Eigenschaft „Status“ wurde nicht gefunden.", "ja"), "プロパティ「Status」が見つかりませんでした。");
  await ensureCatalog("fr");
  assert.equal(translate("fr")("Anmelden", "Sign in"), "Se connecter");
});

const account = async (locale: string | null) => {
  const uid = id();
  await run("INSERT INTO users(id,subject,name,email,locale) VALUES(?,?,?,?,?)", uid, `local:${uid}`, "Hana", `${uid}@example.test`, locale);
  return uid;
};

test("a person without a stored language gets German; a stored offered one is kept, an unknown one ignored", async () => {
  assert.equal(await userLocale(await account(null)), "de");
  assert.equal(await userLocale(await account("tlh")), "de");
  assert.equal(await userLocale(await account("en")), "en");
  assert.equal(await userLocale(await account("ja")), "ja");
  for (const stored of ["de", "fr", "zh", "es", "hi"]) assert.equal(await userLocale(await account(stored)), stored, stored);
  // An unknown profile language counts as none (the browser decides) and is not written again.
  const uid = await account("tlh");
  await run("UPDATE users SET language='tlh' WHERE id=?", uid);
  assert.equal(await fixedLanguage(uid), null);
  assert.equal(await setFixedLanguage(uid, "tlh"), null);
  assert.equal((await one<{ language: string | null }>("SELECT language FROM users WHERE id=?", uid))?.language, null);
  assert.equal(await setFixedLanguage(uid, "en"), "en");
  assert.equal(await setFixedLanguage(uid, "de"), "de");
  assert.equal(await fixedLanguage(uid), "de");
});

test("a chat webhook with no stored language speaks German; a stored one is kept, an unknown one ignored", () => {
  const config = hookConfigSchema.parse({ digestTime: "07:30" });
  assert.equal(config.language, "de");
  assert.equal(config.digestTime, "07:30");
  assert.equal(hookConfigSchema.parse({ language: "en-US" }).language, "en-US");
  assert.equal(hookConfigSchema.parse({ language: "fr" }).language, "fr");
  assert.equal(hookConfigSchema.parse({ language: "ja" }).language, "ja");
  assert.equal(hookConfigSchema.parse({ language: "tlh", digestTime: "07:30" }).language, "de");
  assert.equal(hookConfigSchema.parse({ language: "tlh", digestTime: "07:30" }).digestTime, "07:30");
});

test("an e-mail to a person without a stored language is in German", async () => {
  process.env.SMTP_HOST = "smtp.example.test";
  process.env.SMTP_FROM = "Flowplan <flowplan@example.test>";
  const sent: { to: string; subject: string; text: string; html: string }[] = [];
  mail.setMailSender(async (m) => {
    sent.push(m);
    return undefined;
  });
  try {
    const uid = await account(null);
    assert.equal(await mail.queueShareMail({ userId: uid, inviter: "Ada", pageId: id(), page: "Plan", workspace: "Team" }), true);
    await mail.flushMailQueue();
    const message = sent.find((m) => m.to === `${uid}@example.test`);
    assert.ok(message, "sent");
    assert.equal(message.subject, "Ada hat „Plan“ mit dir geteilt");
    assert.match(message.text, /Arbeitsbereich „Team“/);
    assert.match(message.html, /<html lang="de">/);
  } finally {
    mail.setMailSender(undefined);
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_FROM;
  }
});
