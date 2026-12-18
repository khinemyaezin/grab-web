import { useEffect, useMemo, useRef } from "react";
import { Controller, FormProvider, useForm, useFormContext, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircleIcon } from "lucide-react";
import { hasLink, isApiError, SellerApiLinks } from "@khinemyaezin/seller-api";
import { useContextBar } from "@khinemyaezin/seller-ui";
import { Alert, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@khinemyaezin/seller-ui/components/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import {
  ROLE_KIND,
  type AuthorityOptionItem,
  type EditRoleFormValues,
  type MerchantRoleItem,
  type StaffRolesLifecycleEvent,
} from "@/features/staff/types";
import { AuthorityPermissionsTable } from "../../ui/authority-permissions-table";
import { useRoleEditSubmit } from "./use-role-edit-submit";

const editRoleSchema = z.object({
  authorityCodes: z.array(z.string()).min(1, "Select at least one permission"),
});

function hasAuthorityChanges(initial: string[], current: string[]): boolean {
  if (initial.length !== current.length) {
    return true;
  }
  const initialSet = new Set(initial);
  return current.some((code) => !initialSet.has(code));
}

export type RoleEditFormProps = {
  merchantId: string;
  role: MerchantRoleItem;
  authorities: AuthorityOptionItem[];
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function RoleEditForm(props: RoleEditFormProps) {
  const form = useForm<EditRoleFormValues>({
    resolver: zodResolver(editRoleSchema),
    defaultValues: { authorityCodes: [...props.role.authorities] },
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

  const { submit, isPending } = useRoleEditSubmit({
    merchantId,
    role,
    onLifecycleEvent,
  });

  const isSystem = role.kind === ROLE_KIND.SYSTEM;
  const canGrant = hasLink(role._links, SellerApiLinks.merchantRole.grantAuthority);
  const canRevoke = hasLink(role._links, SellerApiLinks.merchantRole.revokeAuthority);
  const readOnly = !canGrant && !canRevoke;
  const selectedCodes = useWatch({ control, name: "authorityCodes" }) ?? [];
  const authoritiesKey = role.authorities.slice().sort().join(",");
  const seedKey = `${role.code}:${authoritiesKey}`;
  const seed = useMemo<EditRoleFormValues>(
    () => ({ authorityCodes: authoritiesKey ? authoritiesKey.split(",") : [] }),
    [authoritiesKey],
  );
  const lastSeedKeyRef = useRef(seedKey);
  const initialSet = useMemo(() => new Set(role.authorities), [role.authorities]);

  useEffect(() => {
    if (lastSeedKeyRef.current === seedKey) {
      return;
    }
    lastSeedKeyRef.current = seedKey;
    reset(seed);
  }, [seedKey, seed, reset]);

  const dirty = !readOnly && hasAuthorityChanges(role.authorities, selectedCodes);

  const isOptionDisabled = (code: string, checked: boolean) => {
    if (readOnly || isPending) {
      return true;
    }
    if (checked) {
      return initialSet.has(code) && !canRevoke;
    }
    return !initialSet.has(code) && !canGrant;
  };

  const submitValues = async (values: EditRoleFormValues) => {
    if (readOnly) {
      return;
    }
    clearErrors("root");

    try {
      await submit(values);
      reset({ authorityCodes: values.authorityCodes });
    } catch (error) {
      const message = isApiError(error)
        ? error.detail || error.message
        : "Failed to update permissions.";
      setError("root", { type: "server", message });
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
      clearErrors();
      reset({ authorityCodes: [...role.authorities] });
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
          {isSystem && readOnly ? (
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {role.authorities.map((authCode) => (
                  <Badge key={authCode} variant="outline">
                    {authCode}
                  </Badge>
                ))}
              </div>
            </CardContent>
          ) : (
            <Controller
              control={control}
              name="authorityCodes"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} aria-invalid={fieldState.invalid}>
                  <FieldError className="px-(--card-spacing)" errors={[fieldState.error]} />

                  <AuthorityPermissionsTable
                    authorities={authorities}
                    selectedCodes={field.value ?? []}
                    idPrefix={role.code}
                    disabled={readOnly || isPending}
                    invalid={fieldState.invalid}
                    isOptionDisabled={isOptionDisabled}
                    showDescriptions
                    onChange={field.onChange}
                  />
                </Field>
              )}
            />
          )}
        </Card>
      </div>
    </form>
  );
}
