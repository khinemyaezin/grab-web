import { useEffect, useMemo } from "react";
import { Controller, FormProvider, useForm, useFormContext, useWatch } from "react-hook-form";
import { AlertCircleIcon } from "lucide-react";
import { hasLink, isApiError, SellerApiLinks } from "@khinemyaezin/seller-api";
import { useContextBar } from "@khinemyaezin/seller-ui";
import { Alert, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@khinemyaezin/seller-ui/components/card";
import { Field, FieldGroup, FieldLabel } from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import { useToggleRoleAuthority } from "@/features/staff/api";
import { groupAuthoritiesByModule } from "@/features/staff/lib/staff-helpers";
import type {
  AuthorityOptionItem,
  MerchantRoleItem,
  StaffRolesLifecycleEvent,
} from "@/features/staff/types";
import { AuthorityGroupsGrid } from "../../ui/authority-groups-grid";

type EditRoleFormValues = {
  authorityCodes: string[];
};

function hasAuthorityChanges(initial: string[], current: string[]): boolean {
  if (initial.length !== current.length) {
    return true;
  }
  const initialSet = new Set(initial);
  return current.some((code) => !initialSet.has(code));
}

function canMutateRole(role: MerchantRoleItem): boolean {
  if (role.kind === "SYSTEM") {
    return false;
  }
  return (
    hasLink(role._links, SellerApiLinks.merchantRole.grantAuthority) ||
    hasLink(role._links, SellerApiLinks.merchantRole.revokeAuthority)
  );
}

export type RoleEditFormProps = {
  merchantId: string;
  role: MerchantRoleItem;
  authorities: AuthorityOptionItem[];
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function RoleEditForm(props: RoleEditFormProps) {
  const form = useForm<EditRoleFormValues>({
    defaultValues: { authorityCodes: props.role.authorities },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  return (
    <FormProvider {...form}>
      <RoleEditFormContent {...props} />
    </FormProvider>
  );
}

function RoleEditFormContent({
  merchantId,
  role,
  authorities,
  onLifecycleEvent,
}: RoleEditFormProps) {
  const {
    control,
    setError,
    clearErrors,
    reset,
    handleSubmit,
    formState: { errors },
  } = useFormContext<EditRoleFormValues>();

  const toggleAuthorityMutation = useToggleRoleAuthority(merchantId);

  const isSystem = role.kind === "SYSTEM";
  const readOnly = !canMutateRole(role);
  const selectedCodes = useWatch({ control, name: "authorityCodes" }) ?? [];
  const authoritiesKey = role.authorities.slice().sort().join(",");
  const groups = useMemo(() => groupAuthoritiesByModule(authorities), [authorities]);

  useEffect(() => {
    reset({ authorityCodes: role.authorities });
  }, [role.code, authoritiesKey, reset, role.authorities]);

  const dirty = !readOnly && hasAuthorityChanges(role.authorities, selectedCodes);

  const submitValues = async (values: EditRoleFormValues) => {
    if (readOnly) {
      return;
    }
    clearErrors("root");
    const initialSet = new Set(role.authorities);
    const nextSet = new Set(values.authorityCodes);
    const toGrant = values.authorityCodes.filter((code) => !initialSet.has(code));
    const toRevoke = role.authorities.filter((code) => !nextSet.has(code));

    try {
      for (const authorityCode of toGrant) {
        await toggleAuthorityMutation.mutateAsync({ role, authorityCode, enabled: true });
      }
      for (const authorityCode of toRevoke) {
        await toggleAuthorityMutation.mutateAsync({ role, authorityCode, enabled: false });
      }
      reset({ authorityCodes: values.authorityCodes });
      onLifecycleEvent?.({ type: "authorityUpdated", roleName: role.name });
    } catch (error) {
      const message = isApiError(error)
        ? error.detail || error.message
        : "Failed to update permissions.";
      setError("root", { type: "server", message });
      onLifecycleEvent?.({ type: "authorityUpdateFailed", message });
      throw error;
    }
  };

  useContextBar({
    dirty,
    onSave: async () => {
      let valid = false;
      await handleSubmit(
        async (values) => {
          valid = true;
          await submitValues(values);
        },
        () => {
          valid = false;
        },
      )();
      if (!valid) {
        throw new Error("Form validation failed");
      }
    },
    onDiscard: () => {
      reset({ authorityCodes: role.authorities });
    },
    groupId: "staff-role-edit",
    label: "Edit Role",
  });

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(async (values) => {
          try {
            await submitValues(values);
          } catch {
            // Error surfaced on the form and via lifecycle event.
          }
        })(event);
      }}
      noValidate
    >
      <div className="w-full grid gap-6">
        {errors.root?.message && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>{errors.root.message}</AlertTitle>
          </Alert>
        )}

        <Card>
          <CardContent>
            <FieldGroup>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="edit-role-name">Role name</FieldLabel>
                  <Input id="edit-role-name" value={role.name} disabled readOnly />
                </Field>

                <Field>
                  <FieldLabel htmlFor="edit-role-code">Role code</FieldLabel>
                  <Input id="edit-role-code" value={role.code} disabled readOnly />
                </Field>
              </div>

              {role.description && (
                <Field>
                  <FieldLabel htmlFor="edit-role-description">Description</FieldLabel>
                  <Textarea
                    id="edit-role-description"
                    value={role.description}
                    rows={3}
                    disabled
                    readOnly
                  />
                </Field>
              )}
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
          </CardHeader>
          <CardContent>
            {isSystem ? (
              <div className="flex flex-wrap gap-1.5">
                {role.authorities.map((authCode) => (
                  <Badge key={authCode} variant="outline">
                    {authCode}
                  </Badge>
                ))}
              </div>
            ) : (
              <Controller
                control={control}
                name="authorityCodes"
                rules={{
                  validate: (value) =>
                    value && value.length > 0 ? true : "Select at least one permission",
                }}
                render={({ field, fieldState }) => (
                  <>
                    {fieldState.invalid && fieldState.error?.message && (
                      <Alert variant="destructive" className="mb-4">
                        <AlertCircleIcon />
                        <AlertTitle>{fieldState.error.message}</AlertTitle>
                      </Alert>
                    )}

                    <AuthorityGroupsGrid
                      groups={groups}
                      selectedCodes={field.value ?? []}
                      idPrefix={role.code}
                      disabled={readOnly || toggleAuthorityMutation.isPending}
                      showDescriptions
                      layout="stack"
                      onToggle={(code, checked) => {
                        if (readOnly) {
                          return;
                        }
                        const current = field.value ?? [];
                        const next = checked
                          ? Array.from(new Set([...current, code]))
                          : current.filter((item) => item !== code);
                        field.onChange(next);
                      }}
                    />
                  </>
                )}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
