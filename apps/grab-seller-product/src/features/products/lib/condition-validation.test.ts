import { describe, expect, it } from "vitest";
import {
  formatConditionLabel,
  MAX_CONDITION_NOTE_LENGTH,
  normalizeCondition,
  requiresConditionNote,
  validateCondition,
  validateConditionNote,
} from "./condition-validation";

describe("condition-validation", () => {
  it("normalizes unknown or missing conditions to NEW", () => {
    expect(normalizeCondition(undefined)).toBe("NEW");
    expect(normalizeCondition("used")).toBe("USED");
    expect(normalizeCondition("REFURBISHED")).toBe("REFURBISHED");
  });

  it("requires notes only for USED and REFURBISHED", () => {
    expect(requiresConditionNote("NEW")).toBe(false);
    expect(requiresConditionNote("USED")).toBe(true);
    expect(requiresConditionNote("REFURBISHED")).toBe(true);
    expect(validateConditionNote("", "NEW")).toBe(true);
    expect(validateConditionNote("   ", "USED")).not.toBe(true);
    expect(validateConditionNote("   ", "REFURBISHED")).not.toBe(true);
    expect(validateConditionNote("Minor scratches", "USED")).toBe(true);
  });

  it("enforces max 500 characters", () => {
    const overLimit = "a".repeat(MAX_CONDITION_NOTE_LENGTH + 1);
    expect(validateConditionNote(overLimit, "NEW")).not.toBe(true);
    expect(validateConditionNote("a".repeat(MAX_CONDITION_NOTE_LENGTH), "USED")).toBe(true);
  });

  it("validates condition enum and formats labels", () => {
    expect(validateCondition("NEW")).toBe(true);
    expect(validateCondition("INVALID")).not.toBe(true);
    expect(formatConditionLabel("REFURBISHED")).toBe("Refurbished");
  });
});
