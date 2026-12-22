import { describe, expect, it } from "vitest";
import { formatError, formatLoadError } from "./error-formatter";

describe("error-formatter", () => {
  it("prefers RFC 7807 problem detail over title and fallback", () => {
    expect(
      formatError(
        { problem: { status: 409, title: "Conflict", detail: "SKU already exists for merchant." } },
        "Fallback",
      ),
    ).toBe("SKU already exists for merchant.");
    expect(formatError({ data: { title: "Bad Request" } }, "Fallback")).toBe("Bad Request");
    expect(formatError(new Error("Network error"), "Fallback")).toBe("Network error");
    expect(formatError(null, "Fallback")).toBe("Fallback");
  });

  it("formats 404 and 403 load errors clearly", () => {
    expect(formatLoadError({ status: 404 }, "Product")).toContain("Product not found");
    expect(formatLoadError({ response: { status: 403 } }, "Variant")).toContain(
      "do not have permission",
    );
  });
});
