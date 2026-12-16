import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isApiError } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@khinemyaezin/seller-ui/components/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { ScrollArea } from "@khinemyaezin/seller-ui/components/scroll-area";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import { buildRoleCode, groupAuthoritiesByModule } from "@/features/staff/lib/staff-helpers";
import type {
  AuthorityOptionItem,
  CreateRoleFormValues,
  CreateRolePayload,
} from "@/features/staff/types";
import { AuthorityGroupsGrid } from "../ui/authority-groups-grid";

const createRoleSchema = z.object({
  name: z.string().trim().min(2, "Role name is required"),
  code: z
    .string()
    .trim()
    .regex(/^[A-Z][A-Z0-9_]*$/, "Use uppercase letters, numbers, and underscores only"),
  description: z.string().optional(),
  authorityCodes: z.array(z.string()).min(1, "Select at least one permission"),
});

export type CreateRoleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  authorities: AuthorityOptionItem[];
  isSubmitting: boolean;
  onCreateRole: (payload: CreateRolePayload) => Promise<void>;
};

export function CreateRoleDialog({
  open,
  onOpenChange,
  authorities,
  isSubmitting,
  onCreateRole,
}: CreateRoleDialogProps) {
  const codeManuallyEditedRef = useRef(false);
  const form = useForm<CreateRoleFormValues>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      authorityCodes: [],
    },
  });

  const watchedName = useWatch({ control: form.control, name: "name" });
  const selectedCodes = useWatch({ control: form.control, name: "authorityCodes" }) ?? [];

  useEffect(() => {
    if (open) {
      codeManuallyEditedRef.current = false;
      form.reset({ name: "", code: "", description: "", authorityCodes: [] });
    }
  }, [open, form]);

  useEffect(() => {
    if (!codeManuallyEditedRef.current) {
      form.setValue("code", buildRoleCode(watchedName ?? ""), { shouldValidate: false });
    }
  }, [watchedName, form]);

  const toggleAuthority = (code: string, checked: boolean) => {
    const current = form.getValues("authorityCodes");
    const next = checked
      ? Array.from(new Set([...current, code]))
      : current.filter((item) => item !== code);
    form.setValue("authorityCodes", next, { shouldValidate: true });
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await onCreateRole({
        code: values.code,
        name: values.name,
        description: values.description?.trim() || undefined,
        authorityCodes: values.authorityCodes,
      });
      onOpenChange(false);
    } catch (error) {
      const message = isApiError(error)
        ? error.detail || error.message
        : "Unable to create custom role.";
      form.setError("code", { message });
    }
  });

  const groups = groupAuthoritiesByModule(authorities);
  const codeField = form.register("code");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create custom role</DialogTitle>
          <DialogDescription>
            Choose merchant-scoped permissions to grant to staff assigned this role.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field>
            <FieldLabel htmlFor="role-name">Role name</FieldLabel>
            <Input
              id="role-name"
              placeholder="e.g. Catalog Manager"
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <FieldError>{form.formState.errors.name?.message}</FieldError>
          </Field>

          <Field>
            <FieldLabel htmlFor="role-code">Role code</FieldLabel>
            <Input
              id="role-code"
              placeholder="CATALOG_MANAGER"
              aria-invalid={Boolean(form.formState.errors.code)}
              {...codeField}
              onChange={(event) => {
                codeManuallyEditedRef.current = true;
                void codeField.onChange(event);
              }}
            />
            <FieldDescription>Unique uppercase identifier for this store role.</FieldDescription>
            <FieldError>{form.formState.errors.code?.message}</FieldError>
          </Field>

          <Field>
            <FieldLabel htmlFor="role-description">Description</FieldLabel>
            <Textarea
              id="role-description"
              placeholder="Optional summary of responsibilities"
              rows={2}
              {...form.register("description")}
            />
          </Field>

          <Field>
            <FieldLabel>Permissions</FieldLabel>
            <ScrollArea className="max-h-56 rounded-md border p-3">
              <AuthorityGroupsGrid
                groups={groups}
                selectedCodes={selectedCodes}
                idPrefix="create-role-auth"
                layout="stack"
                showDescriptions
                onToggle={toggleAuthority}
              />
            </ScrollArea>
            <FieldError>{form.formState.errors.authorityCodes?.message}</FieldError>
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
