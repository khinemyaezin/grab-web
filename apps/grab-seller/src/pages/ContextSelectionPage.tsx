import { Navigate } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  Store,
} from "lucide-react";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@khinemyaezin/seller-ui/components/card";
import { Skeleton } from "@khinemyaezin/seller-ui/components/skeleton";
import { useAuth } from "../app/AuthContext";
import { useAccessContexts } from "../hooks/use-access-contexts";
import { formatRoleLabel, useContextSwitch } from "../hooks/use-context-switch";

export default function ContextSelectionPage() {
  const { user, logout } = useAuth();
  const { data: contexts, isLoading, isError, refetch } = useAccessContexts();
  const { isSwitching, switchingId, errorMessage, selectOption, openManualPicker } =
    useContextSwitch();

  if (!isLoading && !isError && contexts && contexts.length === 0) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <div className="bg-background flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl">Select a store or workspace</CardTitle>
          <CardDescription>
            {user?.email
              ? `Signed in as ${user.email}. Choose which context to open.`
              : "Choose which access context to open."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {errorMessage && (
            <div
              role="alert"
              className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-md p-3 text-sm"
            >
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-2" aria-label="Loading contexts">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : isError ? (
            <div className="space-y-3 rounded-md border p-4 text-center">
              <p className="text-muted-foreground text-sm">
                Could not load your available access contexts.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" size="sm" onClick={() => void refetch()}>
                  <RefreshCw className="mr-2 size-4" />
                  Retry
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isSwitching}
                  onClick={openManualPicker}
                >
                  <ExternalLink className="mr-2 size-4" />
                  Open IAM picker
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {(contexts ?? []).map((option) => {
                const isOptionSubmitting = switchingId === option.assignmentId;
                return (
                  <button
                    key={option.assignmentId}
                    type="button"
                    disabled={isSwitching || !option.selectHref}
                    onClick={() => selectOption(option)}
                    className="hover:bg-accent focus-visible:ring-ring flex w-full items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="bg-primary/10 text-primary mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md">
                        <Store className="size-4" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="truncate font-medium">{option.title}</div>
                        {option.subtitle && (
                          <div className="text-muted-foreground truncate text-xs">
                            {option.subtitle}
                          </div>
                        )}
                        {option.roleCodes.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {option.roleCodes.map((role) => (
                              <Badge key={role} variant="secondary" className="text-[11px]">
                                {formatRoleLabel(role)}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-muted-foreground shrink-0">
                      {isOptionSubmitting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <ArrowRight className="size-4" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t pt-4">
          <Button variant="ghost" size="sm" disabled={isSwitching} onClick={openManualPicker}>
            <ExternalLink className="mr-2 size-4" />
            Use IAM picker
          </Button>
          <Button variant="outline" size="sm" disabled={isSwitching} onClick={() => void logout()}>
            <LogOut className="mr-2 size-4" />
            Sign out
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
