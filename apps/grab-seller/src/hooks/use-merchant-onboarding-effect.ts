import { useEffect } from "react";
import { useNavigate } from "react-router";
import { routes } from "@khinemyaezin/seller-contracts";
import { useAuth } from "../app/AuthContext";

const GLOBAL_SCOPE_KEY = "*";

export function useMerchantOnboardingEffect() {
  const navigate = useNavigate();
  const { platform } = useAuth();

  useEffect(() => {
    const unsubRegSuccess = platform.events.subscribe(
      "seller-merchant:registration-success:v1",
      async () => {
        try {
          await platform.session.refresh();
        } catch {
          // Best effort refresh
        }

        const snapshot = platform.session.getSnapshot();
        if (snapshot.status !== "authenticated") {
          return;
        }

        const hasMerchantContext = snapshot.user.accessContexts.some(
          (ctx) => ctx.scopeId !== GLOBAL_SCOPE_KEY,
        );
        if (!hasMerchantContext) {
          return;
        }

        if (snapshot.user.contextSelectionRequired) {
          if (platform.session.switchContext) {
            try {
              await platform.session.switchContext();
              return;
            } catch (err) {
              console.warn("[Onboarding] Failed to bind merchant access context", err);
            }
          }
          return;
        }

        navigate(routes.home, { replace: true });
      },
    );

    return () => {
      unsubRegSuccess();
    };
  }, [navigate, platform]);
}
