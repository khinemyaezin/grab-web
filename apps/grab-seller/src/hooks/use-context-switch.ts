import { useMutation } from "@tanstack/react-query";
import type { AccessContextOption } from "@khinemyaezin/seller-contracts";
import { useAuth } from "../app/AuthContext";

const MANUAL_SWITCH_ID = "__manual__";

export function formatRoleLabel(role: string): string {
  return role
    .replace(/^ROLE_/, "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

type SwitchVariables =
  { type: "select"; assignmentId: string; selectHref: string } | { type: "manual" };

export function useContextSwitch() {
  const { selectContext, switchContext } = useAuth();

  const mutation = useMutation<void, Error, SwitchVariables>({
    mutationFn: async (variables) => {
      if (variables.type === "select") {
        await selectContext(variables.selectHref);
        return;
      }
      await switchContext();
    },
    onError: (error, variables) => {
      console.error(
        variables.type === "select"
          ? "[ContextSwitch] Failed to select access context"
          : "[ContextSwitch] Failed to open IAM context picker",
        error,
      );
    },
  });

  const switchingId = mutation.isPending
    ? mutation.variables?.type === "select"
      ? mutation.variables.assignmentId
      : MANUAL_SWITCH_ID
    : null;

  const errorMessage = mutation.isError
    ? mutation.variables?.type === "select"
      ? "Unable to switch context. Please try again."
      : "Unable to open context selector."
    : null;

  const selectOption = (option: AccessContextOption) => {
    if (mutation.isPending || !option.selectHref) return;
    mutation.mutate({
      type: "select",
      assignmentId: option.assignmentId,
      selectHref: option.selectHref,
    });
  };

  const openManualPicker = () => {
    if (mutation.isPending) return;
    mutation.mutate({ type: "manual" });
  };

  return {
    isSwitching: mutation.isPending,
    switchingId,
    errorMessage,
    selectOption,
    openManualPicker,
  };
}
