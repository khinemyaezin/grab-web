import { useRef } from "react";
import { Controller, FormProvider, useForm, useFormContext } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircleIcon } from "lucide-react";
import { isApiError, type HateoasLink } from "@khinemyaezin/seller-api";
import { useContextBar } from "@khinemyaezin/seller-ui";
import { Alert, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Button } from "@khinemyaezin/seller-ui/components/button";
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
import type {
  AuthorityOptionItem,
  CreateRoleFormValues,
  StaffRolesLifecycleEvent,
} from "@/features/staff/types";
import { AuthorityPermissionsTable } from "../../ui/authority-permissions-table";

const ROLE_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

const createRoleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Role name is required")
    .min(2, "Role name must be at least 2 characters"),
  code: z
    .string()
    .trim()
    .min(1, "Role code is required")
    .regex(ROLE_CODE_PATTERN, "Use uppercase letters, numbers, and underscores only"),
  description: z.string().trim().optional(),
  authorityCodes: z.array(z.string()).min(1, "Select at least one permission"),
});

const DEFAULT_CREATE_ROLE_VALUES: CreateRoleFormValues = {
  name: "",
  code: "",
  description: "",
  authorityCodes: [],
};

type StarterRoleTemplate = {
  name: string;
  code: string;
  description: string;
  prefixes: string[];
};

const STARTER_ROLE_TEMPLATES: StarterRoleTemplate[] = [
  {
    name: "Catalog Manager",
    code: "CATALOG_MANAGER",
    description: "Manage products, variants, and catalog publishing.",
    prefixes: ["CATALOG_", "PRODUCT_"],
  },
  {
    name: "Inventory Clerk",
    code: "INVENTORY_CLERK",
    description: "Manage stock levels and fulfillment locations.",
    prefixes: ["INVENTORY_", "STOCK_", "LOCATION_"],
  },
  {
    name: "Order Clerk",
    code: "ORDER_CLERK",
    description: "View and process customer orders.",
    prefixes: ["ORDER_", "FULFILLMENT_"],
  },
];

function matchTemplateAuthorities(
  template: StarterRoleTemplate,
  authorities: AuthorityOptionItem[],
): string[] {
  return authorities
    .map((authority) => authority.code)
    .filter((code) => template.prefixes.some((prefix) => code.toUpperCase().startsWith(prefix)));
}

function buildRoleCode(name: string): string {
  const normalized = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!normalized) {
    return "";
  }
  return /^[A-Z]/.test(normalized) ? normalized : `ROLE_${normalized}`;
}

export type RoleNewFormProps = {
  merchantId: string;
  createRoleLink: HateoasLink;
  authorities: AuthorityOptionItem[];
  onLifecycleEvent?: (event: StaffRolesLifecycleEvent) => void;
};

export function RoleNewForm(props: RoleNewFormProps) {
  const form = useForm<CreateRoleFormValues>({
    resolver: zodResolver(createRoleSchema),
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
  const {
    control,
    register,
    setValue,
    setError,
    clearErrors,
    reset,
    handleSubmit,
    formState: { errors, isDirty, isSubmitted },
  } = useFormContext<CreateRoleFormValues>();

  const createRoleMutation = useCreateRole(merchantId);
  const isSubmitting = createRoleMutation.isPending;

  const submitValues = async (values: CreateRoleFormValues) => {
    clearErrors("root");
    const request = {
      code: values.code,
      name: values.name,
      description: values.description || undefined,
      authorityCodes: values.authorityCodes,
    };

    try {
      const created = await createRoleMutation.mutateAsync({ link: createRoleLink, request });
      reset(DEFAULT_CREATE_ROLE_VALUES);
      onLifecycleEvent?.({
        type: "roleCreated",
        roleCode: created?.code ?? request.code,
        roleName: request.name,
      });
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

  const nameField = register("name");
  const codeField = register("code");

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
          <CardHeader>
            <CardTitle>Starter templates</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {STARTER_ROLE_TEMPLATES.map((template) => (
              <Button
                key={template.code}
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => {
                  const matched = matchTemplateAuthorities(template, authorities);
                  codeManuallyEditedRef.current = true;
                  setValue("name", template.name, {
                    shouldDirty: true,
                    shouldValidate: isSubmitted,
                  });
                  setValue("code", template.code, {
                    shouldDirty: true,
                    shouldValidate: isSubmitted,
                  });
                  setValue("description", template.description, { shouldDirty: true });
                  setValue("authorityCodes", matched, {
                    shouldDirty: true,
                    shouldValidate: isSubmitted,
                  });
                }}
              >
                {template.name}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <FieldGroup>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(errors.name)}>
                  <FieldLabel htmlFor="role-name">Role name</FieldLabel>
                  <Input
                    id="role-name"
                    placeholder="e.g. Catalog Manager"
                    disabled={isSubmitting}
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
                    disabled={isSubmitting}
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
                  disabled={isSubmitting}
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
          <Controller
            control={control}
            name="authorityCodes"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} aria-invalid={fieldState.invalid}>
                <FieldError className="px-(--card-spacing)" errors={[fieldState.error]} />

                <AuthorityPermissionsTable
                  authorities={authorities}
                  selectedCodes={field.value ?? []}
                  idPrefix="create-role-auth"
                  disabled={isSubmitting}
                  invalid={fieldState.invalid}
                  showDescriptions
                  onChange={field.onChange}
                />
              </Field>
            )}
          />
        </Card>
      </div>
    </form>
  );
}
