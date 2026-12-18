# Data Fetching, API & Server State

This document establishes standards for API discovery, HATEOAS traversal, TanStack React Query, and DTO modeling.

---

## 1. End-to-End API Flow

All business API operations MUST follow this explicit flow:

```text
Shell entry link
  → MFE EntryLinkProvider
  → Feature root discovery query (e.g. useRoot)
  → Relation / capability link (e.g. searchProducts, createSellableProduct)
  → Optional URL-template expansion (resolveUrlTemplate)
  → Domain API service in api/ (api.followLink)
  → TanStack Query hook in api/ (useQuery / useMutation)
  → Screen / View / Form
```

---

## 2. HATEOAS & Capability Signals

- **No Hardcoded URLs**: Backend endpoint paths MUST NOT be hardcoded in UI components or hooks.
- **Links as Capabilities**: An action link is an authorization and capability signal. UI views and components MUST gate rendering or enabling actions by checking `hasLink` / `resolveLink` before allowing the user to trigger them.
- **Link Scoping**: Resource-specific action links SHOULD be resolved from that resource's `_links` field.
- **Link Passing**: Pass links down via component props or hook/mutation arguments. Do NOT store links in global stores.

---

## 3. Pure API Services (`api/*.ts`)

Every domain feature maintains pure TypeScript services under `api/`:

```ts
import type { PlatformApiClient } from "@khinemyaezin/seller-contracts";
import type { HateoasLink } from "@khinemyaezin/seller-api";

export const catalogService = {
  getFullProduct: (api: PlatformApiClient, link: HateoasLink, headers?: Record<string, string>) =>
    api.followLink<GetFullProductResponse>(link, "GET", undefined, undefined, headers),

  createSellableProduct: (
    api: PlatformApiClient,
    link: HateoasLink,
    request: CreateSellableProductRequest,
  ) => api.followLink<CreateSellableProductResponse>(link, "POST", request),
};
```

### Rules:

- Services MUST be React-free (no hooks, no JSX).
- Services MUST accept `api: PlatformApiClient` as first parameter, typed `HateoasLink`, method payload, and optional headers.
- Services MUST NOT show toasts, trigger navigation, or manipulate React state.

---

## 4. TanStack Query Conventions

Query hooks wrap domain services to manage server state:

### A. Structured Query Keys & Invalidation

Always define stable, structured query keys and export centralized cache invalidation functions:

```ts
export function invalidateProductsQueries(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ["products"] });
}

export function invalidateProductDetailQueries(queryClient: QueryClient, productId: string) {
  return queryClient.invalidateQueries({ queryKey: ["product", productId] });
}

export function invalidateProductQueries(queryClient: QueryClient, productId?: string) {
  const promises = [invalidateProductsQueries(queryClient)];
  if (productId) {
    promises.push(invalidateProductDetailQueries(queryClient, productId));
  }
  return Promise.all(promises);
}
```

### B. Enabled Guards & API Client Injection (`useQuery`)

Query hooks obtain the client instance via `useApi()` from `@khinemyaezin/seller-ui`, accept an optional `link?: HateoasLink`, and guard execution with `enabled: !!link` (plus any other required params) so missing capabilities never fire requests:

```ts
export function useProductGet(link?: HateoasLink, productId?: string) {
  const api = useApi();
  const resolvedLink = link && productId ? resolveUrlTemplate({ productId }, link) : undefined;

  return useQuery<GetFullProductResponse>({
    queryKey: ["product", productId],
    queryFn: async () => catalogService.getFullProduct(api, resolvedLink!),
    enabled: Boolean(resolvedLink),
    staleTime: 5 * 60 * 1000,
  });
}
```

### C. Thin Mutation Wrappers (`useMutation`)

`useMutation` wrappers in `api/` MUST stay thin: `mutationFn` plus optional query invalidation (`onSuccess` / `onError` cache or transport handling). They MUST NOT read React Hook Form, validate extension slots, display toasts, or trigger navigation.

**Required Variable Shape (`{ link, request? }`)**:

- Pass a **required** `link: HateoasLink` (and `request` when the endpoint accepts a payload) in the `useMutation` variables parameter rather than capturing an optional `link?: HateoasLink` in the hook closure.
- This enforces that callers validate the HATEOAS link (via `hasLink` / `resolveLink`) **before** invoking `mutate` / `mutateAsync`, preventing unauthorized or unavailable capability calls at compile time.

```ts
// Mutation without request body
export function useProductDeleteMutation() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<DeleteProductResponse, Error, { link: HateoasLink }>({
    mutationFn: ({ link }) => catalogService.deleteProduct(api, link),
    onSuccess: (resp) => {
      invalidateProductQueries(queryClient, resp.productId);
    },
  });
}

// Mutation with request body
export function useCreateSellableProductMutation() {
  const api = useApi();

  return useMutation<
    CreateSellableProductResponse,
    Error,
    { link: HateoasLink; request: CreateSellableProductRequest }
  >({
    mutationFn: ({ link, request }) => catalogService.createSellableProduct(api, link, request),
  });
}
```

---

## 5. Type & DTO Separation

Keep domain and transport types separated into discrete files under `types/`:

| File Pattern        | Purpose                                     | Example                                                          |
| :------------------ | :------------------------------------------ | :--------------------------------------------------------------- |
| **`*.response.ts`** | Backend response schemas and HATEOAS models | `GetFullProductResponse`, `CatalogRoot`                          |
| **`*.request.ts`**  | Backend request DTOs                        | `CreateSellableProductRequest`, `ProductSearchRequest`           |
| **`*.model.ts`**    | UI/domain presentation models               | `Product`, `ProductVariant`, `CategoryLeaf`                      |
| **`*.form.ts`**     | Editable form state schemas                 | `ProductFormValue`, `ProductFilterFormValue`                     |
| **`lib/*`**         | Pure adapters converting between types      | `to-product-form-value.ts`, `create-sellable-product-request.ts` |

> [!TIP]
> Complex create and edit workflows MUST use pure adapters in `lib/` instead of building nested request DTOs inside JSX or mutation callbacks. Pure adapters must be unit tested.
