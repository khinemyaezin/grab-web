import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const infoFieldVariants = cva("flex flex-col gap-1", {
  variants: {
    variant: {
      default: "",
      outline: "rounded-md border border-border p-3",
      muted: "rounded-md border border-transparent bg-muted/50 p-3",
    },
  },
  defaultVariants: {
    variant: "outline",
  },
});

function InfoFieldGroup({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="info-field-group"
      className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", className)}
      {...props}
    />
  );
}

function InfoField({
  className,
  variant = "outline",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof infoFieldVariants>) {
  return (
    <div
      data-slot="info-field"
      data-variant={variant}
      className={cn(infoFieldVariants({ variant, className }))}
      {...props}
    />
  );
}

function InfoFieldLabel({ className, ...props }: React.ComponentProps<"dt">) {
  return (
    <dt
      data-slot="info-field-label"
      className={cn("text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

function InfoFieldValue({ className, ...props }: React.ComponentProps<"dd">) {
  return (
    <dd
      data-slot="info-field-value"
      className={cn("text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}

export { InfoField, InfoFieldGroup, InfoFieldLabel, InfoFieldValue, infoFieldVariants };
