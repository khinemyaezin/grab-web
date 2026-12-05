import { AlertCircle, Check, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { Skeleton } from "@khinemyaezin/seller-ui/components/skeleton";
import { useAuth } from "../app/AuthContext";
import { useAccessContexts } from "../hooks/use-access-contexts";
import { formatRoleLabel, useContextSwitch } from "../hooks/use-context-switch";

export function ContextSwitcher() {
  const { user } = useAuth();
  const { data: contexts = [], isLoading, isError, refetch } = useAccessContexts();
  const { isSwitching, switchingId, errorMessage, selectOption, openManualPicker } =
    useContextSwitch();

  const currentAssignmentId = user?.currentAccessContext?.assignmentId;

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuLabel className="text-muted-foreground text-xs">
          Switch context
        </DropdownMenuLabel>

        {errorMessage && (
          <div
            role="alert"
            className="text-destructive flex items-center gap-1.5 px-2 py-1.5 text-xs"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-1.5 p-2" aria-label="Loading contexts">
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-full" />
          </div>
        ) : isError ? (
          <div className="space-y-1">
            <div className="text-muted-foreground px-2 py-1 text-xs">
              Failed to load access contexts.
            </div>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                void refetch();
              }}
            >
              <RefreshCw className="mr-2 size-4" />
              Retry
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={isSwitching}
              onSelect={(event) => {
                event.preventDefault();
                openManualPicker();
              }}
            >
              <ExternalLink className="mr-2 size-4" />
              Open context picker
            </DropdownMenuItem>
          </div>
        ) : contexts.length === 0 ? (
          <div className="text-muted-foreground px-2 py-1.5 text-xs">No contexts available</div>
        ) : (
          contexts.map((option) => {
            const isActive = option.assignmentId === currentAssignmentId;
            const isOptionSwitching = switchingId === option.assignmentId;
            const disabled = isSwitching || (!isActive && !option.selectHref);

            return (
              <DropdownMenuItem
                key={option.assignmentId}
                disabled={disabled}
                aria-current={isActive ? "true" : undefined}
                onSelect={(event) => {
                  if (isActive) return;
                  event.preventDefault();
                  selectOption(option);
                }}
                className="flex items-start justify-between gap-2 py-2"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="truncate font-medium">{option.title}</div>
                  {option.subtitle && (
                    <div className="text-muted-foreground truncate text-xs">{option.subtitle}</div>
                  )}
                  {option.roleCodes.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {option.roleCodes.map((role) => (
                        <Badge key={role} variant="secondary" className="px-1.5 py-0 text-[10px]">
                          {formatRoleLabel(role)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                  {isOptionSwitching ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : isActive ? (
                    <Check className="size-4" />
                  ) : null}
                </div>
              </DropdownMenuItem>
            );
          })
        )}

        {!isError && contexts.length > 0 && (
          <DropdownMenuItem
            disabled={isSwitching}
            onSelect={(event) => {
              event.preventDefault();
              openManualPicker();
            }}
            className="text-muted-foreground text-xs"
          >
            <ExternalLink className="mr-2 size-3.5" />
            Open full context picker
          </DropdownMenuItem>
        )}
      </DropdownMenuGroup>
    </>
  );
}
