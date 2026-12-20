import { useMemo } from "react";

export type CountryOption = {
  countryCode: string;
  name: string;
};

const REGION_DISPLAY_NAMES =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

function formatCountryName(countryCode: string): string {
  if (!REGION_DISPLAY_NAMES) return countryCode;
  try {
    return REGION_DISPLAY_NAMES.of(countryCode) ?? countryCode;
  } catch {
    return countryCode;
  }
}

export function useCountryOptions(countryCodes?: string[]): CountryOption[] {
  return useMemo(() => {
    if (!countryCodes?.length) return [];
    return countryCodes
      .map((countryCode) => ({
        countryCode,
        name: formatCountryName(countryCode),
      }))
      .sort((left, right) => left.name.localeCompare(right.name, "en"));
  }, [countryCodes]);
}
