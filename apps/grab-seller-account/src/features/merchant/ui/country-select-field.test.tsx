// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import * as sellerUi from "@khinemyaezin/seller-ui";
import { CountrySelectField } from "./country-select-field";

vi.mock("@khinemyaezin/seller-ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@khinemyaezin/seller-ui")>();
  return {
    ...actual,
    useApi: vi.fn(),
  };
});

type TestFormValues = {
  countryCode: string;
};

function Harness({
  countriesLink,
  defaultCountryCode = "",
  onSubmit = vi.fn(),
}: {
  countriesLink?: HateoasLink;
  defaultCountryCode?: string;
  onSubmit?: (values: TestFormValues) => void;
}) {
  const form = useForm<TestFormValues>({
    defaultValues: { countryCode: defaultCountryCode },
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CountrySelectField<TestFormValues>
          name="countryCode"
          id="countryCode"
          label="Country"
          requiredMessage="Country is required"
          countriesLink={countriesLink}
        />
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  );
}

describe("CountrySelectField", () => {
  let queryClient: QueryClient;
  const mockFollowLink = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
    vi.mocked(sellerUi.useApi).mockReturnValue({
      followLink: mockFollowLink,
    } as unknown as ReturnType<typeof sellerUi.useApi>);
  });

  it("renders a NativeSelect with sorted country names and preserves the initial value", async () => {
    mockFollowLink.mockResolvedValue({
      _embedded: {
        regionCountryResponseList: [{ countryCode: "SG" }, { countryCode: "MY" }],
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <Harness countriesLink={{ href: "/api/region/countries" }} defaultCountryCode="SG" />
      </QueryClientProvider>,
    );

    const select = screen.getByLabelText("Country");
    expect(select.tagName).toBe("SELECT");

    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Malaysia" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "Singapore" })).toBeInTheDocument();
    });

    expect(select).toHaveValue("SG");
    const optionNames = Array.from(select.querySelectorAll("option")).map((o) => o.textContent);
    expect(optionNames).toEqual(["Select a country", "Malaysia", "Singapore"]);
  });

  it("falls back to ISO text input with 2-letter validation when countriesLink is omitted", async () => {
    const onSubmit = vi.fn();
    render(
      <QueryClientProvider client={queryClient}>
        <Harness onSubmit={onSubmit} />
      </QueryClientProvider>,
    );

    const input = screen.getByLabelText("Country");
    expect(input.tagName).toBe("INPUT");

    fireEvent.change(input, { target: { value: "SGP" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Must be a 2-letter ISO country code")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
