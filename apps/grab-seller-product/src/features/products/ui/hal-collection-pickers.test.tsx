import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { DEFAULT_PRODUCT_FORM_VALUE } from "@/features/products/lib/product-form-defaults";
import type { ProductFormValue } from "@/features/products/types";
import CategorySearch from "./category-search";
import { VariationTypeField } from "./product-variation-type-field";
import { VariationOptionField } from "./product-variation-option-field";

vi.mock("@/features/products/api/use-root", () => ({
  useCatalogLink: (rel: string) => ({ href: `/api/v1/${rel}` }),
}));

vi.mock("@/features/products/api/use-categories", () => ({
  useCategoryLeaveSearch: () => ({
    isLoading: false,
    data: {
      _embedded: {
        categoryResponseList: [{ id: "cat-1", name: "T-Shirts" }],
      },
    },
  }),
}));

vi.mock("@/features/products/api/use-type", () => ({
  useVariationType: () => ({
    data: {
      _embedded: {
        variantTypeResponseList: [{ id: "type-1", name: "Color" }],
      },
    },
  }),
}));

vi.mock("@/features/products/api/use-option", () => ({
  useVariationOptionSearch: () => ({
    data: {
      _embedded: {
        variantOptionResponseList: [
          { id: "opt-1", name: "Red", typeId: "type-1", typeName: "Color" },
        ],
      },
    },
  }),
}));

vi.mock("@khinemyaezin/seller-ui/components/magic-search", () => ({
  MagicSearch: ({
    items,
    renderInput,
  }: {
    items: { id: string; name: string }[];
    renderInput: (props: Record<string, unknown>) => React.ReactNode;
  }) => (
    <div>
      {renderInput({})}
      <ul>
        {items.map((item) => (
          <li key={item.id}>{item.name}</li>
        ))}
      </ul>
    </div>
  ),
}));

function VariationFieldsHarness() {
  const form = useForm<ProductFormValue>({
    defaultValues: {
      ...DEFAULT_PRODUCT_FORM_VALUE,
      variationTypes: [{ uuid: "type-1", name: "Color", options: [{ uuid: "", name: "" }] }],
    },
  });

  return (
    <FormProvider {...form}>
      <VariationTypeField
        index={0}
        onRemove={vi.fn()}
        control={form.control}
        getValues={form.getValues}
        name="variationTypes.0"
      />
      <VariationOptionField
        typeIndex={0}
        index={0}
        control={form.control}
        getValues={form.getValues}
        onRemove={vi.fn()}
        showTrash={false}
        onSelectOption={vi.fn()}
        name="product"
      />
    </FormProvider>
  );
}

describe("HAL _embedded collection unwrapping in product pickers", () => {
  afterEach(() => {
    cleanup();
  });

  it("unwraps _embedded.categoryResponseList in CategorySearch", () => {
    render(<CategorySearch value="" onChange={vi.fn()} />);

    expect(screen.getByText("T-Shirts")).toBeInTheDocument();
  });

  it("unwraps _embedded.variantTypeResponseList and _embedded.variantOptionResponseList without crashing", () => {
    render(<VariationFieldsHarness />);

    expect(screen.getByText("Color")).toBeInTheDocument();
    expect(screen.getAllByText("Red").length).toBeGreaterThanOrEqual(1);
  });
});
