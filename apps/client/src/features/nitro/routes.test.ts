import { describe, expect, it } from "vitest";
import { walletEntry } from "./routes";

describe("Nitro Wallet deep links", () => {
  it("opens a document or an offer directly, including after sign in", () => {
    expect(walletEntry("/documents/doc_123", "?profile=self")).toBe("document");
    expect(walletEntry("/offers/lead_123/offer_123", "?profile=self")).toBe("proposal");
    expect(walletEntry("/offers/lead_123/offer_123/", "?compare=offer_123&against=offer_234")).toBe(
      "proposal",
    );
  });
  it("distinguishes a comparison from the two lists", () => {
    expect(walletEntry("/offers", "?profile=self&compare=offer_123&against=offer_234")).toBe(
      "compare",
    );
    expect(walletEntry("/offers", "?profile=self")).toBe("offers");
    expect(walletEntry("/documents", "?profile=self")).toBe("docs");
  });
  it("leaves specialised request, notification and upload routes to the router", () => {
    expect(walletEntry("/offers", "?lead=lead_123&section=quality")).toBeNull();
    expect(walletEntry("/offers", "?lead=lead_123&compare=offer_123")).toBeNull();
    expect(walletEntry("/offers/notifications", "?profile=self")).toBeNull();
    expect(walletEntry("/documents", "?upload=1")).toBeNull();
  });
});
