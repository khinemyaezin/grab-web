import { useState } from "react";
import {
  ApiError,
  type HalLinks,
  type HateoasLink,
  resolveLink,
  SellerApiLinks,
} from "@khinemyaezin/seller-api";
import { usePlatform } from "@khinemyaezin/seller-ui";
import {
  useC2CApplicationGet,
  useRetailerApplicationGet,
} from "@/features/merchant/api/use-account";
import type {
  C2CApplicationStatusResponse,
  CreateSellerAccountResponse,
  RetailerApplicationStatusResponse,
} from "@/features/merchant/types";

export type OnboardingStepId = "account-registration" | "profile-details" | "review";

export type ApplicationState = C2CApplicationStatusResponse | RetailerApplicationStatusResponse;

export type UseOnboardingFlowOptions = {
  createApplicationLink?: HateoasLink;
  getApplicationLink?: HateoasLink;
  onSuccess?: () => void;
  variant: "c2c" | "retailer";
};

type BasicInfoFallback = {
  displayName?: string;
  primaryMarketCountryCode?: string;
};

type OnboardingOverrides = {
  forHref?: string;
  stepId?: OnboardingStepId;
  applicationId?: string;
  completeProfileLink?: HateoasLink;
  submitApplicationLink?: HateoasLink;
  basicInfoFallback?: BasicInfoFallback;
  reapplying?: boolean;
};

function isNotFoundError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.status === 404;
  }
  return typeof error === "object" && error !== null && "status" in error && error.status === 404;
}

function isProfileCompleted(
  variant: "c2c" | "retailer",
  applicationState?: ApplicationState,
): boolean {
  if (!applicationState?.completedContactInfo) {
    return false;
  }
  if (variant === "retailer") {
    return (
      "completedBusinessRegistration" in applicationState &&
      Boolean(applicationState.completedBusinessRegistration)
    );
  }
  return (
    "completedAddressInfo" in applicationState && Boolean(applicationState.completedAddressInfo)
  );
}

function deriveStepId(
  variant: "c2c" | "retailer",
  applicationState: ApplicationState | undefined,
  error: unknown,
): OnboardingStepId {
  if (isNotFoundError(error)) {
    return "account-registration";
  }
  if (applicationState?.completedBasicInfo && isProfileCompleted(variant, applicationState)) {
    return "review";
  }
  if (applicationState?.completedBasicInfo) {
    return "profile-details";
  }
  return "account-registration";
}

export function useOnboardingFlow({
  getApplicationLink,
  onSuccess,
  variant,
}: UseOnboardingFlowOptions) {
  const platform = usePlatform();

  const c2cQuery = useC2CApplicationGet(variant === "c2c" ? getApplicationLink : undefined);
  const retailerQuery = useRetailerApplicationGet(
    variant === "retailer" ? getApplicationLink : undefined,
  );

  const query = variant === "c2c" ? c2cQuery : retailerQuery;
  const { data: applicationState, error, refetch, isLoading } = query;

  const currentHref = getApplicationLink?.href;
  const [overrides, setOverrides] = useState<OnboardingOverrides | undefined>(undefined);
  const activeOverrides = overrides?.forHref === currentHref ? overrides : undefined;

  const derivedStepId = deriveStepId(variant, applicationState, error);
  const activeStepId = activeOverrides?.stepId ?? derivedStepId;

  const resolvedProfileLink =
    activeOverrides?.completeProfileLink ??
    resolveLink(applicationState?._links, SellerApiLinks.merchant.updateMerchant);

  const resolvedSubmitLink =
    activeOverrides?.submitApplicationLink ??
    resolveLink(applicationState?._links, SellerApiLinks.merchantApplication.submitApplication);

  const reapplyLink =
    variant === "retailer"
      ? resolveLink(
          applicationState?._links,
          SellerApiLinks.merchantApplication.createB2cApplication,
        )
      : resolveLink(
          applicationState?._links,
          SellerApiLinks.merchantApplication.createC2cApplication,
        );

  const isReapplying = Boolean(activeOverrides?.reapplying);
  const resolvedApplicationId = isReapplying
    ? activeOverrides?.applicationId
    : (applicationState?.merchantId ?? activeOverrides?.applicationId);

  function onBasicInfoSuccess(links: HalLinks, created?: CreateSellerAccountResponse) {
    const link = resolveLink(links, SellerApiLinks.merchant.updateMerchant);
    setOverrides((prev) => {
      const base = prev?.forHref === currentHref ? prev : undefined;
      return {
        ...base,
        forHref: currentHref,
        stepId: "profile-details",
        reapplying: false,
        applicationId: created?.merchantId ?? base?.applicationId,
        completeProfileLink: link ?? base?.completeProfileLink,
        basicInfoFallback: created?.displayName
          ? { displayName: created.displayName }
          : base?.basicInfoFallback,
      };
    });
    void refetch();
  }

  function resetToNewApplication() {
    setOverrides({
      forHref: currentHref,
      stepId: "account-registration",
      reapplying: true,
    });
  }

  function onProfileSuccess(links: HalLinks) {
    const link = resolveLink(links, SellerApiLinks.merchantApplication.submitApplication);
    setOverrides((prev) => {
      const base = prev?.forHref === currentHref ? prev : undefined;
      return {
        ...base,
        forHref: currentHref,
        stepId: "review",
        submitApplicationLink: link ?? base?.submitApplicationLink,
      };
    });
    void refetch();
  }

  async function onSubmitSuccess() {
    await refetch();
    if (platform) {
      try {
        await platform.session.refresh();
      } catch {
        // Best effort
      }
      platform.events.emit("seller-merchant:registration-success:v1", {});
    }
    onSuccess?.();
  }

  return {
    activeStepId: isLoading && !activeOverrides?.stepId ? undefined : activeStepId,
    applicationId: resolvedApplicationId,
    applicationState: isReapplying ? undefined : applicationState,
    initialDisplayName: isReapplying
      ? activeOverrides?.basicInfoFallback?.displayName
      : (applicationState?.displayName ?? activeOverrides?.basicInfoFallback?.displayName),
    initialMarketCountryCode: isReapplying
      ? activeOverrides?.basicInfoFallback?.primaryMarketCountryCode
      : (applicationState?.primaryMarketCountryCode ??
        activeOverrides?.basicInfoFallback?.primaryMarketCountryCode),
    completeProfileLink: resolvedProfileLink,
    submitApplicationLink: resolvedSubmitLink,
    reapplyLink,
    isReapplying,
    onBasicInfoSuccess,
    onProfileSuccess,
    onSubmitSuccess,
    resetToNewApplication,
    refetch,
    isLoading,
  };
}
