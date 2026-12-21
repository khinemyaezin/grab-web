import type { ExtensionFieldErrors, SlotValidationErrors } from "@khinemyaezin/seller-contracts";

export interface FormattedErrorToast {
  message: string;
  description?: string;
}

function flattenErrors(errors: SlotValidationErrors | ExtensionFieldErrors): string[] {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(errors)) {
    if (typeof value === "string") {
      if (value) lines.push(value);
      continue;
    }
    const separator = key.indexOf("::");
    const groupId = separator >= 0 ? key.slice(0, separator) : key;
    for (const message of Object.values(value)) {
      if (typeof message !== "string" || !message) continue;
      lines.push(groupId ? `${groupId}: ${message}` : message);
    }
  }
  return lines;
}

export function formatExtensionErrorsForToast(
  errors?: SlotValidationErrors | ExtensionFieldErrors,
  fallbackMessage = "Validation failed. Please check the highlighted fields.",
): FormattedErrorToast {
  if (!errors || Object.keys(errors).length === 0) {
    return { message: fallbackMessage };
  }

  const errorMessages = flattenErrors(errors);

  if (errorMessages.length === 0) {
    return { message: fallbackMessage };
  }

  if (errorMessages.length === 1) {
    return {
      message: "Validation Error",
      description: errorMessages[0],
    };
  }

  return {
    message: `Validation failed (${errorMessages.length} errors)`,
    description: errorMessages.map((msg) => `• ${msg}`).join("\n"),
  };
}

type ProblemLike = {
  status?: number;
  title?: string;
  detail?: string;
  message?: string;
  data?: ProblemLike;
  problem?: ProblemLike;
  response?: {
    status?: number;
    data?: ProblemLike;
  };
};

function unwrapProblem(error: unknown): ProblemLike | null {
  if (!error || typeof error !== "object") {
    return null;
  }
  const candidate = error as ProblemLike;
  return candidate.problem ?? candidate.data ?? candidate.response?.data ?? candidate;
}

export function formatError(error: unknown, fallback: string): string {
  const problem = unwrapProblem(error);
  const detail = problem?.detail?.trim();
  if (detail) {
    return detail;
  }
  const title = problem?.title?.trim();
  if (title) {
    return title;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }
  const message = problem?.message?.trim();
  if (message) {
    return message;
  }
  return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }
  const candidate = error as ProblemLike;
  return (
    candidate.status ??
    candidate.problem?.status ??
    candidate.data?.status ??
    candidate.response?.status ??
    candidate.response?.data?.status
  );
}

export function formatLoadError(error: unknown, resourceName: string): string {
  const status = getErrorStatus(error);
  if (status === 404) {
    return `${resourceName} not found. It may have been removed or belongs to another merchant.`;
  }
  if (status === 401 || status === 403) {
    return `You do not have permission to view this ${resourceName.toLowerCase()}.`;
  }
  return formatError(error, `Failed to load ${resourceName.toLowerCase()}.`);
}
