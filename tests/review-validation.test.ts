import { describe, expect, it } from "vitest";
import { reviewSchema } from "@/lib/validation/review";

describe("reviewSchema", () => {
  it("accepts a minimal rating-only review", () => {
    expect(reviewSchema.safeParse({ rating: 5 }).success).toBe(true);
  });

  it("accepts a full review", () => {
    const result = reviewSchema.safeParse({
      rating: 4,
      testimonial: "Great trainer",
      name: "Ana",
      website: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects out-of-range and fractional ratings", () => {
    for (const rating of [0, 6, -1, 3.5]) {
      expect(reviewSchema.safeParse({ rating }).success).toBe(false);
    }
  });

  it("rejects a filled honeypot", () => {
    expect(reviewSchema.safeParse({ rating: 5, website: "https://spam.example" }).success).toBe(
      false,
    );
  });

  it("rejects over-length testimonial and name", () => {
    expect(reviewSchema.safeParse({ rating: 5, testimonial: "x".repeat(1001) }).success).toBe(
      false,
    );
    expect(reviewSchema.safeParse({ rating: 5, name: "x".repeat(81) }).success).toBe(false);
  });

  it("trims testimonial and name", () => {
    const result = reviewSchema.safeParse({ rating: 3, testimonial: "  hi  ", name: " Bob " });
    expect(result.success && result.data.testimonial === "hi" && result.data.name === "Bob").toBe(
      true,
    );
  });
});
