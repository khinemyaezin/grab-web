import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isApiError } from "@khinemyaezin/seller-api";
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@khinemyaezin/seller-ui/components/field";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@khinemyaezin/seller-ui/components/select";
import type { InviteStaffFormValues, MerchantRoleItem } from "@/features/staff/types";

const inviteSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  role: z.string().min(1, "Select a store role"),
});

export type InviteStaffDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: MerchantRoleItem[];
  initialEmail?: string;
  initialRole?: string;
  isSubmitting: boolean;
  onInvite: (values: InviteStaffFormValues) => Promise<void>;
};

export function InviteStaffDialog({
  open,
  onOpenChange,
  roles,
  initialEmail = "",
  initialRole,
  isSubmitting,
  onInvite,
}: InviteStaffDialogProps) {
  const fallbackRole = roles[0]?.code ?? "";
  const form = useForm<InviteStaffFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: initialEmail,
      role: initialRole ?? fallbackRole,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        email: initialEmail,
        role: initialRole ?? fallbackRole,
      });
    }
  }, [open, initialEmail, initialRole, fallbackRole, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await onInvite(values);
      onOpenChange(false);
    } catch (error) {
      const message = isApiError(error)
        ? error.detail || error.message
        : "Unable to send invitation.";
      form.setError("email", { message });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form noValidate onSubmit={handleSubmit} style={{ display: "contents" }}>
          <DialogHeader>
            <DialogTitle>Invite team member</DialogTitle>
            <DialogDescription>
              Send an invitation by email to join your store team.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field data-invalid={Boolean(form.formState.errors.email)}>
              <FieldLabel htmlFor="invite-staff-email">Email address</FieldLabel>
              <Input
                id="invite-staff-email"
                type="email"
                placeholder="teammate@company.com"
                disabled={isSubmitting}
                aria-invalid={Boolean(form.formState.errors.email)}
                {...form.register("email")}
              />
              <FieldDescription>
                Invite an existing user or a new teammate. They can accept after signing in or
                registering with this email.
              </FieldDescription>
              <FieldError>{form.formState.errors.email?.message}</FieldError>
            </Field>

            <Field data-invalid={Boolean(form.formState.errors.role)}>
              <FieldLabel htmlFor="invite-staff-role">Store role</FieldLabel>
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
                      id="invite-staff-role"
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
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Send invitation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
