import type { CSSProperties, ReactNode } from "react";
import { Header } from "@khinemyaezin/seller-ui";
import onboardingBg from "../ui/onboarding-bg.png";
import onboardingBgDark from "../ui/onboarding-bg-dark.png";

export type OnboardingPageLayoutProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

const BACKDROP_STYLE = {
  "--onboarding-bg-light": `url("${onboardingBg}")`,
  "--onboarding-bg-dark": `url("${onboardingBgDark}")`,
} as CSSProperties;

const OVERLAY_MASK = "linear-gradient(to right, black 0%, black 40%, transparent 68%)";
const OVERLAY_STYLE: CSSProperties = {
  maskImage: OVERLAY_MASK,
  WebkitMaskImage: OVERLAY_MASK,
};

/**
 * Shared split-backdrop shell for merchant onboarding and selection routes.
 */
export function OnboardingPageLayout({ title, description, children }: OnboardingPageLayoutProps) {
  return (
    <main className="relative flex min-h-svh overflow-hidden bg-background">
      <div
        aria-hidden="true"
        style={BACKDROP_STYLE}
        className="pointer-events-none absolute inset-0 hidden bg-cover bg-right lg:block lg:bg-[image:var(--onboarding-bg-light)] dark:lg:bg-[image:var(--onboarding-bg-dark)]"
      />
      <div
        aria-hidden="true"
        style={OVERLAY_STYLE}
        className="pointer-events-none absolute inset-0 z-[5] hidden bg-white/75 backdrop-blur-xl lg:block dark:bg-background/80"
      />

      <div className="relative z-10 flex w-full items-center justify-center p-6 md:p-10 lg:w-1/2 lg:justify-start lg:pl-14 xl:w-[44%] xl:pl-20">
        <div className="w-full max-w-md space-y-8">
          <Header title={title} description={description} />
          {children}
        </div>
      </div>
    </main>
  );
}
