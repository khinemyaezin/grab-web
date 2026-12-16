import { useMemo, useRef } from "react";
import { Controller, FormProvider, useForm, useFormContext } from "react-hook-form";
import { AlertCircleIcon } from "lucide-react";
import { isApiError, type HateoasLink } from "@khinemyaezin/seller-api";
import { useContextBar } from "@khinemyaezin/seller-ui";
import { Alert, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@khinemyaezin/seller-ui/components/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import { useCreateRole } from "@/features/staff/api";
import { buildRoleCode, groupAuthoritiesByModule } from "@/features/staff/lib/staff-helpers";
import type {
  AuthorityOptionItem,
  CreateRoleFormValues,
  StaffRolesLifecycleEvent,
} from "@/features/staff/types";
import { AuthorityGroupsGrid } from "../../ui/authority-groups-grid";

const ROLE_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

const DEFAULT_CREATE_ROLE_VALUES: CreateRoleFormValues = {
  name: "",
  code: "",
  description: "",
  authorityCodes: [],
};

export type RoleNewFormProps = {
  merchantId: string;
  createRoleLink: HateoasLink;
  authorities: AuthorityOptionItem[];
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function RoleNewForm(props: RoleNewFormProps) {
  const form = useForm<CreateRoleFormValues>({
    defaultValues: DEFAULT_CREATE_ROLE_VALUES,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  return (
    <FormProvider {...form}>
      <RoleNewFormContent {...props} />
    </FormProvider>
  );
}

function RoleNewFormContent({
  merchantId,
  createRoleLink,
  authorities,
  onLifecycleEvent,
}: RoleNewFormProps) {
  const codeManuallyEditedRef = useRef(false);
  const form = useFormContext<CreateRoleFormValues>();;
  const {
    control,
    register,
    setValue,
    setError,
    clearErrors,
    reset,
    handleSubmit,
    formState: { errors, isDirty, isSubmitted, isValid },
  } = form;

  const createRoleMutation = useCreateRole(createRoleLink, merchantId);
  const groups = useMemo(() => groupAuthoritiesByModule(authorities), [authorities]);

  const submitValues = async (values: CreateRoleFormValues) => {
    clearErrors("root");
    const trimmedName = values.name.trim();
    const trimmedCode = values.code.trim();
    const trimmedDescription = values.description?.trim() || undefined;

    try {
      await createRoleMutation.mutateAsync({
        code: trimmedCode,
        name: trimmedName,
        description: trimmedDescription,
        authorityCodes: values.authorityCodes,
      });
      reset(DEFAULT_CREATE_ROLE_VALUES);
      onLifecycleEvent?.({ type: "roleCreated", roleName: trimmedName });
    } catch (error) {
      const message = isApiError(error)
        ? error.detail || error.message
        : "Unable to create custom role.";

      if (isApiError(error) && error.status === 409) {
        setError("code", { type: "server", message });
      } else {
        setError("root", { type: "server", message });
      }

      onLifecycleEvent?.({ type: "roleCreateFailed", message });
      throw error;
    }
  };

  useContextBar({
    dirty: isDirty,
    onSave: async () => {
      const isValid = await form.trigger();
      if (!isValid) {
        throw new Error("Form validation failed");
      }
      let valid = false;
      await handleSubmit(
        async (values) => {
          valid = true;
          await submitValues(values);
          codeManuallyEditedRef.current = false;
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
      codeManuallyEditedRef.current = false;
      reset(DEFAULT_CREATE_ROLE_VALUES);
    },
    groupId: "staff-role-new",
    label: "New Role",
  });

  const nameField = register("name", {
    validate: (value) => {
      const trimmed = value.trim();
      if (!trimmed) return "Role name is required";
      if (trimmed.length < 2) return "Role name must be at least 2 characters";
      return true;
    },
  });

  const codeField = register("code", {
    validate: (value) => {
      const trimmed = value.trim();
      if (!trimmed) return "Role code is required";
      if (!ROLE_CODE_PATTERN.test(trimmed)) {
        return "Use uppercase letters, numbers, and underscores only";
      }
      return true;
    },
  });

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(async (values) => {
          try {
            await submitValues(values);
            codeManuallyEditedRef.current = false;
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
                  <FieldLabel htmlFor="role-name">Role name</FieldLabel>
                  <Input
                    id="role-name"
                    placeholder="e.g. Catalog Manager"
                    aria-invalid={Boolean(errors.name)}
                    {...nameField}
                    onChange={(event) => {
                      void nameField.onChange(event);
                      if (!codeManuallyEditedRef.current) {
                        setValue("code", buildRoleCode(event.target.value), {
                          shouldDirty: true,
                          shouldValidate: isSubmitted,
                        });
                      }
                    }}
                  />
                  <FieldError errors={[errors.name]} />
                </Field>

                <Field data-invalid={Boolean(errors.code)}>
                  <FieldLabel htmlFor="role-code">Role code</FieldLabel>
                  <Input
                    id="role-code"
                    placeholder="CATALOG_MANAGER"
                    aria-invalid={Boolean(errors.code)}
                    {...codeField}
                    onChange={(event) => {
                      codeManuallyEditedRef.current = true;
                      void codeField.onChange(event);
                    }}
                  />
                  <FieldDescription>
                    Unique uppercase identifier for this store role.
                  </FieldDescription>
                  <FieldError errors={[errors.code]} />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="role-description">Description</FieldLabel>
                <Textarea
                  id="role-description"
                  placeholder="Optional summary of responsibilities"
                  rows={3}
                  {...register("description")}
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
          </CardHeader>
          <CardContent>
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
                    idPrefix="create-role-auth"
                    layout="stack"
                    showDescriptions
                    onToggle={(code, checked) => {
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
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
