import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { InfoField, InfoFieldGroup, InfoFieldLabel, InfoFieldValue } from "./info-field";

afterEach(cleanup);

describe("InfoField", () => {
  it("renders semantic label and value pairs inside a definition list", () => {
    render(
      <InfoFieldGroup>
        <InfoField>
          <InfoFieldLabel>Website sales channel</InfoFieldLabel>
          <InfoFieldValue>Own Website</InfoFieldValue>
        </InfoField>
        <InfoField variant="muted">
          <InfoFieldLabel>Regional currency</InfoFieldLabel>
          <InfoFieldValue>SGD</InfoFieldValue>
        </InfoField>
      </InfoFieldGroup>,
    );

    const terms = screen.getAllByRole("term");
    const definitions = screen.getAllByRole("definition");
    expect(terms.map((node) => node.textContent)).toEqual([
      "Website sales channel",
      "Regional currency",
    ]);
    expect(definitions.map((node) => node.textContent)).toEqual(["Own Website", "SGD"]);
  });

  it("applies the requested variant data attribute", () => {
    const { rerender } = render(
      <InfoField data-testid="field">
        <InfoFieldLabel>Label</InfoFieldLabel>
        <InfoFieldValue>Value</InfoFieldValue>
      </InfoField>,
    );
    expect(screen.getByTestId("field").getAttribute("data-variant")).toBe("outline");

    rerender(
      <InfoField data-testid="field" variant="default">
        <InfoFieldLabel>Label</InfoFieldLabel>
        <InfoFieldValue>Value</InfoFieldValue>
      </InfoField>,
    );
    expect(screen.getByTestId("field").getAttribute("data-variant")).toBe("default");
  });
});
