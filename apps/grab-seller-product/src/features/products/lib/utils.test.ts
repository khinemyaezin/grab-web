import { describe, expect, it } from "vitest";
import { generateSlug, SLUG_PATTERN } from "./utils";

describe("generateSlug", () => {
  it("strips punctuation, collapses separators, and trims hyphens", () => {
    expect(generateSlug("  Men's T-Shirt (100% Cotton)!!  ")).toBe("men-s-t-shirt-100-cotton");
    expect(generateSlug("Air Max 90 / Red")).toBe("air-max-90-red");
    expect(generateSlug("   ---   ")).toBe("");
  });

  it("matches SLUG_PATTERN for generated slugs and rejects invalid slugs", () => {
    expect(SLUG_PATTERN.test(generateSlug("Summer Hat 2026"))).toBe(true);
    expect(SLUG_PATTERN.test("Invalid_Slug")).toBe(false);
    expect(SLUG_PATTERN.test("-leading-dash")).toBe(false);
    expect(SLUG_PATTERN.test("trailing-dash-")).toBe(false);
  });
});
