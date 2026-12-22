import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ImageIcon, X } from "lucide-react";
import { Input } from "@khinemyaezin/seller-ui/components/input";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { Switch } from "@khinemyaezin/seller-ui/components/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@khinemyaezin/seller-ui/components/popover";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@khinemyaezin/seller-ui/components/table";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Checkbox } from "@khinemyaezin/seller-ui/components/checkbox";
import { Field, FieldError } from "@khinemyaezin/seller-ui/components/field";
import type { ProductFormValue, ProductMediaFormItem, Variant } from "@/features/products/types";
import { useRewritePublicationSku } from "@/features/products/lib/use-rewrite-publication-sku";
import { validateBarcode } from "@/features/products/lib/barcode-validation";
import { validateVariantSku } from "@/features/products/lib/validate-product-skus";

type VariantTableProps = {
  onAllVariantsDeleted?: () => void;
  columns?: VariantColumnExtension[];
};

type VariantColumnExtension = {
  id: string;
  header: React.ReactNode;
  cell: (variant: Variant, index: number) => React.ReactNode;
};

export function VariantTable({ columns }: VariantTableProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const { control, setValue, getValues } = useFormContext<ProductFormValue>();
  const rewritePublicationSku = useRewritePublicationSku();
  const variants = useWatch({
    control,
    name: "product.variants",
    defaultValue: [],
  });
  const medias = useWatch({
    control,
    name: "medias",
    defaultValue: [],
  });

  const variantFields = useMemo(
    () =>
      variants
        .map((field, index) => ({ field, index }))
        .filter(({ field }) => field.variations.length > 0),
    [variants],
  );

  const wouldDeleteAll =
    selectedIndices.length > 0 && selectedIndices.length >= variantFields.length;

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIndices(variantFields.map(({ index }) => index));
    } else {
      setSelectedIndices([]);
    }
  };

  function toggleSelection(index: number) {
    setSelectedIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    );
  }

  function handleDelete() {
    if (wouldDeleteAll) {
      return;
    }
    const currentVariants = getValues("product.variants") || [];
    const nextVariants = currentVariants.filter((_, idx) => !selectedIndices.includes(idx));
    setValue("product.variants", nextVariants, { shouldDirty: true });
    setSelectedIndices([]);
  }

  return (
    variantFields.length !== 0 && (
      <div>
        <div className="p-(--card-spacing) flex flex-wrap items-center justify-end gap-3">
          {wouldDeleteAll && (
            <p className="text-xs text-muted-foreground">
              At least one variant is required. Archive the product or remove option types instead.
            </p>
          )}
          {selectedIndices.length > 0 && (
            <Button
              type="button"
              variant="destructive"
              disabled={wouldDeleteAll}
              onClick={handleDelete}
            >
              Delete Selected ({selectedIndices.length})
            </Button>
          )}
        </div>
        <Table className="[&_tr>*:first-child]:pl-(--card-spacing) [&_tr>*:last-child]:pr-(--card-spacing) border-t">
          <TableCaption>List of generated product variants.</TableCaption>
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead className="w-[50px]">
                <Checkbox
                  checked={
                    selectedIndices.length === variantFields.length && variantFields.length > 0
                  }
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead className="w-[64px]">Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Barcode</TableHead>
              <TableHead>Track Stock</TableHead>
              {columns?.map((col) => (
                <TableHead key={col.id}>{col.header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {variantFields.map(({ field: variant, index }) => {
              return (
                <TableRow key={variant.matrixKey}>
                  <TableCell className="px-4 py-2">
                    <Checkbox
                      checked={selectedIndices.includes(index)}
                      onCheckedChange={() => toggleSelection(index)}
                    />
                  </TableCell>
                  <TableCell className="px-4 py-2">
                    <VariantInlineImagePicker
                      variantName={variant.name}
                      medias={medias}
                      thumbnailMediaId={variant.thumbnailMediaId ?? variant.mediaIds?.[0] ?? null}
                      onSelect={(mediaId) => {
                        setValue(`product.variants.${index}.mediaIds`, mediaId ? [mediaId] : [], {
                          shouldDirty: true,
                        });
                        setValue(`product.variants.${index}.thumbnailMediaId`, mediaId, {
                          shouldDirty: true,
                        });
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    {variant.id ? (
                      <Link to={`variants/${variant.id}`} className="hover:underline font-medium">
                        {variant.name}
                      </Link>
                    ) : (
                      variant.name
                    )}
                  </TableCell>
                  <TableCell className="px-4 py-2">
                    <Controller
                      control={control}
                      name={`product.variants.${index}.sku`}
                      rules={{
                        validate: (value) =>
                          validateVariantSku(value, index, getValues("product.variants") ?? []),
                      }}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <Input
                            {...field}
                            aria-invalid={fieldState.invalid}
                            placeholder="Variant SKU"
                            className="w-full"
                            onChange={(event) => {
                              const previous = field.value;
                              field.onChange(event);
                              rewritePublicationSku(previous, event.target.value);
                            }}
                          />
                          {fieldState.error && <FieldError>{fieldState.error?.message}</FieldError>}
                        </Field>
                      )}
                    />
                  </TableCell>
                  <TableCell className="px-4 py-2">
                    <Controller
                      control={control}
                      name={`product.variants.${index}.barcode`}
                      rules={{
                        validate: (value) => validateBarcode(value),
                      }}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <Input
                            {...field}
                            value={field.value ?? ""}
                            aria-invalid={fieldState.invalid}
                            aria-label={`Barcode for ${variant.name || variant.sku || "variant"}`}
                            placeholder="UPC / EAN / ISBN"
                            className="w-full"
                          />
                          {fieldState.error && <FieldError>{fieldState.error?.message}</FieldError>}
                        </Field>
                      )}
                    />
                  </TableCell>
                  <TableCell className="px-4 py-2">
                    <Controller
                      control={control}
                      name={`product.variants.${index}.manageInventory`}
                      render={({ field }) => (
                        <Switch
                          aria-label={`Track inventory for ${variant.name || variant.sku || "variant"}`}
                          checked={field.value === true}
                          onCheckedChange={field.onChange}
                        />
                      )}
                    />
                  </TableCell>
                  {columns?.map((col) => (
                    <TableCell key={col.id} className="px-4 py-2">
                      {col.cell(variant, index)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    )
  );
}

function VariantInlineImagePicker({
  variantName,
  medias,
  thumbnailMediaId,
  onSelect,
}: {
  variantName: string;
  medias: ProductMediaFormItem[];
  thumbnailMediaId: string | null;
  onSelect: (mediaId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = medias.find((item) => item.id === thumbnailMediaId);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-9 w-9 overflow-hidden p-0"
          aria-label={`Select image for ${variantName || "variant"}`}
          disabled={medias.length === 0}
        >
          {selected?.url ? (
            <img src={selected.url} alt={variantName} className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-4 w-4 text-muted-foreground" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="start">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Variant image</span>
            {thumbnailMediaId && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => {
                  onSelect(null);
                  setOpen(false);
                }}
              >
                <X className="h-3 w-3" /> Clear
              </Button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {medias.map((media) => {
              const isSelected = media.id === thumbnailMediaId;
              return (
                <Button
                  key={media.id}
                  type="button"
                  variant={isSelected ? "default" : "outline"}
                  className="h-12 w-12 overflow-hidden p-0"
                  aria-label="Choose gallery image"
                  onClick={() => {
                    onSelect(media.id);
                    setOpen(false);
                  }}
                >
                  <img src={media.url} alt="" className="h-full w-full object-cover" />
                </Button>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
