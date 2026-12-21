import { describe, expect, it } from "vitest";
import { unsubscribeToken, unsubscribeUrl, verifyUnsubscribeToken } from "@/lib/email/unsubscribe";

const ID = "123e4567-e89b-42d3-a456-426614174000";

describe("unsubscribe tokens", () => {
  it("verifies its own token and rejects others", () => {
    const token = unsubscribeToken(ID);
    expect(verifyUnsubscribeToken(ID, token)).toBe(true);
    expect(verifyUnsubscribeToken(ID, "0".repeat(40))).toBe(false);
    expect(verifyUnsubscribeToken(ID, token.slice(0, -1) + "x")).toBe(false);
    // token is bound to the profile id
    expect(verifyUnsubscribeToken("aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa", token)).toBe(false);
  });

  it("builds a signed URL", () => {
    const url = unsubscribeUrl(ID, "es");
    expect(url).toContain(`/api/unsubscribe?u=${ID}&t=${unsubscribeToken(ID)}&lang=es`);
  });
});
