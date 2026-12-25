import { describe, expect, test } from "bun:test";
import { isBotUserAgent, isInternalVisit, isNotCustomer } from "./bot-filter";

const IPHONE_IG =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22G100 Instagram 400.0.0";
const ANDROID_FB =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36";
const CUBOT =
  "Mozilla/5.0 (Linux; Android 12; CUBOT P50) AppleWebKit/537.36 Chrome/150.0 Mobile Safari/537.36";

describe("isBotUserAgent", () => {
  test("cliente de celular não é robô", () => {
    expect(isBotUserAgent(IPHONE_IG)).toBe(false);
    expect(isBotUserAgent(ANDROID_FB)).toBe(false);
    expect(isBotUserAgent(CUBOT)).toBe(false);
  });
  test("robôs conhecidos", () => {
    expect(
      isBotUserAgent(
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.8010.0 Safari/537.36",
      ),
    ).toBe(true);
    expect(
      isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"),
    ).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 ... Chrome-Lighthouse")).toBe(true);
    expect(isBotUserAgent("facebookexternalhit/1.1")).toBe(true);
    expect(isBotUserAgent("")).toBe(true);
    expect(isBotUserAgent(null)).toBe(true);
  });
});

describe("isInternalVisit", () => {
  test("testes internos", () => {
    expect(
      isInternalVisit({ user_agent: "Mozilla/5.0 (Macintosh) Claude/5.1231.2 Chrome/150" }),
    ).toBe(true);
    expect(isInternalVisit({ user_agent: IPHONE_IG, referrer: "http://localhost:8200/" })).toBe(
      true,
    );
    expect(isInternalVisit({ user_agent: IPHONE_IG, utm_source: "teste" })).toBe(true);
  });
  test("visita do anúncio conta", () => {
    expect(
      isNotCustomer({
        user_agent: IPHONE_IG,
        referrer: "https://instagram.com/",
        utm_source: "facebook",
      }),
    ).toBe(false);
  });
});
