import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangleIcon } from "lucide-react";
import { isApiError } from "@khinemyaezin/seller-api";
import { usePlatform } from "@khinemyaezin/seller-ui";
import { Alert, AlertDescription, AlertTitle } from "@khinemyaezin/seller-ui/components/alert";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@khinemyaezin/seller-ui/components/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@khinemyaezin/seller-ui/components/select";
import type {
  MerchantMemberItem,
  MerchantRoleItem,
  UpdateMemberRoleFormValues,
} from "@/features/staff/types";

const updateMemberRoleSchema = z.object({
  role: z.string().min(1, "Select a store role"),
});

export type UpdateMemberRoleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: MerchantMemberItem | null;
  roles: MerchantRoleItem[];
  isSubmitting: boolean;
  onUpdateRole: (values: UpdateMemberRoleFormValues) => Promise<void>;
};

export function UpdateMemberRoleDialog({
  open,
  onOpenChange,
  member,
  roles,
  isSubmitting,
  onUpdateRole,
}: UpdateMemberRoleDialogProps) {
  const currentRole = member?.role ?? "";
  const form = useForm<UpdateMemberRoleFormValues>({
    resolver: zodResolver(updateMemberRoleSchema),
    defaultValues: {
      role: currentRole,
    },
  });

  const platform = usePlatform();
  const snapshot = platform?.session.getSnapshot?.();
  const sessionUserId =
    snapshot && "user" in snapshot && snapshot.user
      ? ((snapshot.user as { id?: string; sub?: string }).id ??
        (snapshot.user as { id?: string; sub?: string }).sub)
      : undefined;
  const sessionEmail =
    snapshot && "user" in snapshot && snapshot.user
      ? (snapshot.user as { email?: string }).email
      : undefined;
  const isSelf = Boolean(
    member &&
    ((sessionUserId && member.userId === sessionUserId) ||
      (sessionEmail && member.email && member.email.toLowerCase() === sessionEmail.toLowerCase())),
  );
  const selectedRole = useWatch({ control: form.control, name: "role" });
  const isUnchanged = Boolean(member && selectedRole === member.role);
  const isSelfAdminDowngrade = Boolean(
    isSelf &&
    member?.role === "MERCHANT_ADMIN" &&
    selectedRole &&
    selectedRole !== "MERCHANT_ADMIN",
  );

  useEffect(() => {
    if (open && member) {
      form.reset({ role: member.role });
    }
  }, [open, member, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await onUpdateRole(values);
      onOpenChange(false);
    } catch (error) {
      const message = isApiError(error)
        ? error.detail || error.message
        : "Unable to update member role.";
      form.setError("role", { message });
    }
  });

  const memberLabel = member?.email ?? member?.userId ?? member?.memberId ?? "this member";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form noValidate onSubmit={handleSubmit} style={{ display: "contents" }}>
          <DialogHeader>
            <DialogTitle>Change member role</DialogTitle>
            <DialogDescription>Choose a store role for {memberLabel}.</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            {isSelfAdminDowngrade && (
              <Alert variant="destructive">
                <AlertTriangleIcon />
                <AlertTitle>Admin access will be removed</AlertTitle>
                <AlertDescription>
                  Changing your own role will immediately remove your Store Admin access and sign
                  out your active store session.
                </AlertDescription>
              </Alert>
            )}
            <Field data-invalid={Boolean(form.formState.errors.role)}>
              <FieldLabel htmlFor="update-member-role">Store role</FieldLabel>
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    disabled={isSubmitting}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      id="update-member-role"
                      className="w-full"
                      aria-invalid={Boolean(form.formState.errors.role)}
                    >
                      <SelectValue placeholder="Choose a role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.code} value={role.code}>
                          {role.name} ({role.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError>{form.formState.errors.role?.message}</FieldError>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={isSubmitting}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting || isUnchanged}>
              {isSubmitting ? "Saving..." : "Save role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
