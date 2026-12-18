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
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Switch } from "@khinemyaezin/seller-ui/components/switch";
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
  name: z
    .string()
    .trim()
    .min(1, "Role name is required")
    .min(2, "Role name must be at least 2 characters"),
  description: z.string().trim().optional(),
  active: z.boolean(),
  authorityCodes: z.array(z.string()).min(1, "Select at least one permission"),
});

function hasAuthorityChanges(initial: string[], current: string[]): boolean {
  if (initial.length !== current.length) {
    return true;
  }
  const initialSet = new Set(initial);
  return current.some((code) => !initialSet.has(code));
}

function hasRoleChanges(
  role: MerchantRoleItem,
  current: {
    name: string;
    description?: string;
    active: boolean;
    authorityCodes: string[];
  },
): boolean {
  if (current.name.trim() !== role.name) {
    return true;
  }
  if ((current.description?.trim() ?? "") !== (role.description ?? "")) {
    return true;
  }
  if (current.active !== role.active) {
    return true;
  }
  return hasAuthorityChanges(role.authorities, current.authorityCodes);
}

function toFormValues(role: MerchantRoleItem): EditRoleFormValues {
  return {
    name: role.name,
    description: role.description ?? "",
    active: role.active,
    authorityCodes: [...role.authorities],
  };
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
    defaultValues: toFormValues(props.role),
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
    register,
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
  const canUpdate = hasLink(role._links, SellerApiLinks.merchantRole.updateRole);
  const readOnly = !canUpdate;

  const watchedName = useWatch({ control, name: "name" }) ?? role.name;
  const watchedDescription = useWatch({ control, name: "description" }) ?? "";
  const watchedActive = useWatch({ control, name: "active" }) ?? role.active;
  const selectedCodes = useWatch({ control, name: "authorityCodes" }) ?? [];

  const authoritiesKey = role.authorities.slice().sort().join(",");
  const seedKey = `${role.code}:${role.name}:${role.description ?? ""}:${role.active}:${authoritiesKey}`;
  const seed = useMemo<EditRoleFormValues>(
    () => ({
      name: role.name,
      description: role.description ?? "",
      active: role.active,
      authorityCodes: authoritiesKey ? authoritiesKey.split(",") : [],
    }),
    [role.name, role.description, role.active, authoritiesKey],
  );
  const lastSeedKeyRef = useRef(seedKey);

  useEffect(() => {
    if (lastSeedKeyRef.current === seedKey) {
      return;
    }
    lastSeedKeyRef.current = seedKey;
    reset(seed);
  }, [seedKey, seed, reset]);

  const dirty =
    !readOnly &&
    hasRoleChanges(role, {
      name: watchedName,
      description: watchedDescription,
      active: watchedActive,
      authorityCodes: selectedCodes,
    });

  const submitValues = async (values: EditRoleFormValues) => {
    if (readOnly) {
      return;
    }
    clearErrors("root");

    try {
      await submit(values);
      reset({
        name: values.name.trim(),
        description: values.description?.trim() ?? "",
        active: values.active,
        authorityCodes: [...values.authorityCodes],
      });
    } catch (error) {
      const message = isApiError(error) ? error.detail || error.message : "Failed to update role.";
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
      reset(toFormValues(role));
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
                <Field data-invalid={Boolean(errors.name)}>
                  <FieldLabel htmlFor="edit-role-name">Role name</FieldLabel>
                  <Input
                    id="edit-role-name"
                    disabled={readOnly || isPending}
                    readOnly={readOnly}
                    aria-invalid={Boolean(errors.name)}
                    {...register("name")}
                  />
                  <FieldError errors={[errors.name]} />
                </Field>

                <Field>
                  <FieldLabel htmlFor="edit-role-code">Role code</FieldLabel>
                  <Input id="edit-role-code" value={role.code} disabled readOnly />
                </Field>
              </div>

              {(!readOnly || role.description) && (
                <Field>
                  <FieldLabel htmlFor="edit-role-description">Description</FieldLabel>
                  <Textarea
                    id="edit-role-description"
                    placeholder="Optional summary of responsibilities"
                    rows={3}
                    disabled={readOnly || isPending}
                    readOnly={readOnly}
                    {...register("description")}
                  />
                </Field>
              )}

              <Controller
                control={control}
                name="active"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="edit-role-active">Active</FieldLabel>
                      <FieldDescription>
                        Inactive roles cannot be assigned to new staff members or invitations.
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id="edit-role-active"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={readOnly || isPending}
                    />
                  </Field>
                )}
              />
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
