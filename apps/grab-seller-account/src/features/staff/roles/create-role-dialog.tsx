import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isApiError } from "@khinemyaezin/seller-api";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Checkbox } from "@khinemyaezin/seller-ui/components/checkbox";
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
import { Label } from "@khinemyaezin/seller-ui/components/label";
import { ScrollArea } from "@khinemyaezin/seller-ui/components/scroll-area";
import { Textarea } from "@khinemyaezin/seller-ui/components/textarea";
import { buildRoleCode, groupAuthoritiesByModule } from "@/features/staff/lib/staff-helpers";
import type { AuthorityOptionItem, CreateRolePayload } from "@/features/staff/types";

const createRoleSchema = z.object({
  name: z.string().trim().min(2, "Role name is required"),
  code: z
    .string()
    .trim()
    .regex(/^[A-Z][A-Z0-9_]*$/, "Use uppercase letters, numbers, and underscores only"),
  description: z.string().optional(),
  authorityCodes: z.array(z.string()).min(1, "Select at least one permission"),
});

type CreateRoleFormValues = z.infer<typeof createRoleSchema>;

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
            <Input id="role-name" placeholder="e.g. Catalog Manager" {...form.register("name")} />
            <FieldError>{form.formState.errors.name?.message}</FieldError>
          </Field>

          <Field>
            <FieldLabel htmlFor="role-code">Role code</FieldLabel>
            <Input
              id="role-code"
              placeholder="CATALOG_MANAGER"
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
              <div className="space-y-4">
                {groups.map((group) => (
                  <div key={group.moduleKey} className="space-y-2">
                    <div className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                      {group.moduleKey}
                    </div>
                    <div className="space-y-2">
                      {group.items.map((item) => {
                        const checked = selectedCodes.includes(item.code);
                        const checkboxId = `create-role-auth-${item.code}`;
                        return (
                          <div key={item.code} className="flex items-start gap-2.5">
                            <Checkbox
                              id={checkboxId}
                              checked={checked}
                              onCheckedChange={(state) =>
                                toggleAuthority(item.code, state === true)
                              }
                            />
                            <Label
                              htmlFor={checkboxId}
                              className="flex cursor-pointer flex-col items-start gap-0.5 font-normal"
                            >
                              <span className="text-sm font-medium">{item.name}</span>
                              {item.description && (
                                <span className="text-muted-foreground text-xs">
                                  {item.description}
                                </span>
                              )}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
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
