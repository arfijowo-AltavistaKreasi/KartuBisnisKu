import { describe, expect, it } from "vitest";
import { EMPTY_CARD, validateCardLinks, type CardData, type CardLink } from "@/lib/cards";

function card(links: CardLink[]): CardData {
  return { ...EMPTY_CARD, links };
}

describe("validateCardLinks", () => {
  it("accepts a card with no links", () => {
    expect(validateCardLinks(card([]))).toBeNull();
  });

  it("rejects an invalid WhatsApp number", () => {
    expect(validateCardLinks(card([{ type: "wa", value: "abc" }]))).toMatch(/WhatsApp/);
  });

  it("rejects an invalid email", () => {
    expect(validateCardLinks(card([{ type: "email", value: "not-an-email" }]))).toMatch(/Email/);
  });

  it("rejects an invalid URL", () => {
    expect(validateCardLinks(card([{ type: "website", value: "http://" }]))).toMatch(/Link/);
  });

  it("requires a name for a custom button", () => {
    expect(
      validateCardLinks(card([{ type: "custom", value: "https://example.com", label: "" }])),
    ).toMatch(/custom/i);
  });

  it("accepts valid links", () => {
    expect(
      validateCardLinks(
        card([
          { type: "wa", value: "081234567890" },
          { type: "email", value: "a@b.com" },
          { type: "website", value: "example.com" },
          { type: "custom", value: "https://example.com", label: "Katalog" },
        ]),
      ),
    ).toBeNull();
  });
});
