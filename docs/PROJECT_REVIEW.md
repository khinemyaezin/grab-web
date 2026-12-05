# E-Commerce Seller Platform (`grab-web`) — Architecture & Code Review Report

> **Audience:** Developers new to React evaluating whether this codebase follows modern industry standards.  
> **Scope:** Full review of `grab-web` (5 Vite applications, 3 shared packages, build tooling, CI/CD, and architectural guardrails — **518 TypeScript source files** and **94 test files**).

---

## 1. Executive Summary

### The Short Answer: Is This Project Industry Standard?

**Yes — with an important distinction.**

1. **The React & Frontend Tech Stack is 100% Modern Industry Standard.**  
   React 19, TypeScript (`strict: true`), Vite, TanStack Query, React Hook Form, Zod, React Router, Tailwind CSS v4, Radix UI / shadcn/ui, Vitest, React Testing Library, MSW, pnpm workspaces, and Turborepo represent the gold-standard modern React stack in 2025–2026.
2. **The System Architecture is Enterprise-Grade (Above Average Complexity).**  
   This is **not** a typical single-app e-commerce storefront (like a Next.js shop). It is a **multi-team B2B Seller Admin Portal** built with **Micro-Frontends (Module Federation)**, **HATEOAS hypermedia APIs**, a **Host-owned SSE Event Bus**, and a **Cross-MFE Extension Slot System**. Large companies (Grab, Shopify, Amazon, Atlassian) use these patterns when 4–10+ independent teams ship features into one portal, but for a solo developer or small startup, this architecture introduces steep cognitive overhead.

### Industry Standard Scorecard

| Area | Technology / Pattern Used | Industry Standard? | Grade |
| :--- | :--- | :--- | :---: |
| **Monorepo & Build** | pnpm Workspaces + Turborepo + Vite | Standard | **A** |
| **Language & Type Safety** | TypeScript 5.9 (`strict: true`), only 16 `any` across 518 files | Standard | **A** |
| **Server State & Data Fetching** | TanStack Query v5 (`useQuery`, `useMutation`) | Standard | **A-** |
| **Forms & Validation** | React Hook Form + Zod (in some MFEs) | Standard | **B+** |
| **Component Architecture** | Feature-based folders + `Page → View → Form → Fieldset` | Standard | **A** |
| **Design System & Styling** | Tailwind CSS v4 + shadcn/ui + Radix UI | Standard | **B** |
| **Auth & Security** | BFF `HttpOnly` Cookies + Dynamic CSRF + `useSyncExternalStore` | Enterprise Standard | **A** |
| **Micro-Frontends** | `@module-federation/vite` + Extension Slots + Event Bus | Enterprise / Niche | **B+** |
| **API Style** | HATEOAS / HAL+JSON (`_links`, `followLink`) | Niche (Enterprise Java/Spring) | **B** |
| **Testing & QA** | Vitest + Testing Library + MSW + Custom Boundary Scripts | Standard (uneven coverage) | **B-** |

---

## 2. Project Snapshot (By the Numbers)

| App / Package | Role | Source Files | Test Files |
| :--- | :--- | :---: | :---: |
| `apps/grab-seller` | Shell Host (Layout, Auth, SSE, Routing, Port 3000) | 48 | 11 |
| `apps/grab-seller-product` | Remote MFE — Product Catalog & Variants (Port 3001) | 110 | 34 |
| `apps/grab-seller-inventory` | Remote MFE — Locations, Stock, Widgets (Port 3002) | 121 | 4 |
| `apps/grab-seller-account` | Remote MFE — Onboarding & Storefronts (Port 3004) | 63 | 23 |
| `apps/grab-seller-pricing` | Remote MFE — Pricing Rules & Widgets (Port 3005) | 26 | 3 |
| `packages/seller-contracts` | Shared Types, Event Topics, Slot Contracts, Schemas | 22 | 1 |
| `packages/seller-api` | Fetch Client, CSRF, HATEOAS Resolver, SSE Stream | 24 | 9 |
| `packages/seller-ui` | Design System, Platform/Slot Contexts, Custom Hooks | 104 | 9 |
| **Total** | | **518** | **94** |

---

## 3. Deep-Dive Review: What, Why, Industry Standard, Pros & Cons

### 3.1 Monorepo Tooling (`pnpm` + `Turborepo` + `Vite`)

- **What:** All 5 apps and 3 shared libraries live in a single Git repository managed by **pnpm workspaces** and orchestrated by **Turborepo** (`turbo.json`). Each app is bundled by **Vite** with shared config factories in `tools/vite/`.
- **Why:** In a multi-app project, keeping shared UI components (`seller-ui`), API logic (`seller-api`), and TypeScript contracts (`seller-contracts`) in one repo lets developers make atomic changes across packages and apps without publishing npm versions for every edit. Turborepo caches build/lint/test results so unchanged packages aren't rebuilt.
- **Industry Standard?** **Yes — 100% standard.** `pnpm + Turborepo + Vite` is currently the most popular modern JavaScript/TypeScript monorepo stack.
- **Pros:**
  - Single `pnpm verify` command runs type generation, lint, typecheck, tests, build, formatting, and boundary checks.
  - Shared Vite factories (`createHostConfig`, `createRemoteConfig`) prevent configuration copy-paste drift across 5 apps.
  - Fast local startup and incremental caching via Turborepo.
- **Cons:**
  - Requires understanding build dependency ordering (`^build` in `turbo.json` — packages must build before apps consume their `dist/`).
  - Higher setup complexity than a single `vite.config.ts` app.

---

### 3.2 Micro-Frontend (MFE) Architecture with Module Federation

- **What:** Instead of one big React bundle, the portal is split into a **Shell Host** (`grab-seller`) and **4 Remote MFEs** (`product`, `inventory`, `account`, `pricing`) loaded dynamically at runtime via `@module-federation/vite`. The Shell loads remotes inside `<RemoteBoundary>` (`apps/grab-seller/src/components/RemoteBoundary.tsx`), which combines `React.lazy`, `<Suspense>`, and an `ErrorBoundary` with a retry button. Each MFE also has a `StandaloneApp.tsx` so developers can run one domain independently.
- **Why:** Allows separate teams to own, test, and deploy Product, Inventory, Pricing, and Account independently. If the Inventory service goes down, `RemoteErrorBoundary` catches the failure so the rest of the Seller Portal keeps working.
- **Industry Standard?** **Enterprise standard for large orgs; NOT standard for small/medium teams.** Most e-commerce apps start as a **Modular Monolith** (one React/Vite or Next.js app with clean feature folders) and only split into MFEs when team size exceeds ~20–30 frontend engineers.
- **Pros:**
  - True fault isolation (`RemoteErrorBoundary` prevents a broken remote from crashing the entire app).
  - Enforced domain boundaries via automated script `scripts/check-boundaries.mjs` (blocks cross-MFE imports).
  - Independent deployments and team autonomy.
- **Cons:**
  - **High complexity for beginners:** Requires syncing shared singleton versions (`react`, `react-router`, `@tanstack/react-query`, `react-hook-form`), generating cross-MFE TypeScript types (`pnpm mf:types`), managing proxy routes, and isolating CSS.
  - **Runtime version-mismatch risk:** If one remote upgrades a shared library without aligning `SHARED_DEPENDENCIES` in `tools/vite/shared.ts`, subtle runtime crashes happen.
  - **Debugging is harder:** Stack traces cross federated virtual chunks (e.g., `_virtual_mf___mfe_internal__...`).

---

### 3.3 React Component Architecture & Folder Structure

- **What:** Every MFE organizes code by **business feature** (`src/features/products/`, `src/features/storefront/`, `src/features/inventory/`), not by generic technical folders (`src/components/`, `src/hooks/`). Inside each feature, screens follow a documented **4-layer responsibility split** (`.agent/rules/03-screen-layers.md`):
  `Page (*-page.tsx) → View (*-view.tsx) → Form / Table / Filter → Fieldset (*-fieldset.tsx)`
  - Example: `StorefrontEditPage` (route params + breadcrumbs) → `StorefrontEditView` (data fetch + header actions) → `StorefrontEditForm` (React Hook Form + dirty bar) → `StorefrontFieldset` (pure inputs).
- **Why:** New React developers often put routing, API fetching, form validation, and 500 lines of JSX into one giant component ("God Component"). Splitting responsibilities keeps files small (typically 30–170 lines), readable, and independently unit-testable.
- **Industry Standard?** **Yes — textbook modern best practice.** Feature-based ("Bulletproof React") folder structure + separation of container/route logic from presentational/fieldset UI is what senior React teams strive for.
- **Pros:**
  - Very easy to locate everything related to a feature in one folder.
  - Clear mental model: Pages handle URL/shell integration; Views fetch data; Forms manage form state; Fieldsets render inputs.
  - Consistent naming conventions (`use-*`, `*-page.tsx`, `*-view.tsx`, `*-form.tsx`, `*-fieldset.tsx`).
- **Cons:**
  - Can feel verbose for very simple screens (many small files to jump between). The project's own rules wisely note: *"Skip a layer whenever it would be a simple pass-through."*

---

### 3.4 Server State Management (`TanStack Query` — No Redux!)

- **What:** All backend API data (products, variants, storefronts, inventory) is fetched, cached, and mutated using **TanStack Query v5** (`useQuery`, `useMutation`), configured once in `apps/grab-seller/src/app/query-client.ts` with smart retry logic (never retries HTTP `4xx` errors; retries network/`5xx` up to 2 times; `staleTime: 30_000`). Notably, there is **no Redux or Zustand** anywhere in the codebase.
- **Why:** In React, beginners often put API responses into `useState` + `useEffect` or Redux, then struggle with loading spinners, race conditions, caching, pagination flicker, and stale data. TanStack Query solves all server-state concerns out of the box (e.g., `placeholderData: (prev) => prev` in `useProductSearch` prevents table flicker while paginating).
- **Industry Standard?** **Yes — #1 industry standard in modern React.** Replacing Redux with TanStack Query for server data + React Context/hooks for lightweight UI/session state is the dominant modern pattern.
- **Pros:**
  - Eliminates manual `useEffect` data-fetching bugs (race conditions, forgotten cleanup, duplicate requests).
  - Automatic caching, background refetching, and targeted cache invalidation (`invalidateProductQueries`).
  - Clean multi-tenant safety: `App.tsx` purges cached queries on logout/session switch (`queryClient.removeQueries(...)`) so Merchant A's data never leaks to Merchant B.
- **Cons:**
  - `queryFn` callbacks currently don't pass TanStack Query's `signal` (`AbortSignal`) to `api.followLink`, missing automatic cancellation of stale in-flight requests.
  - Query keys are inline arrays (`["product", productId]`) rather than a centralized **Query Key Factory** object, which increases typo risk as the app grows.
  - `StandaloneApp.tsx` files instantiate `new QueryClient()` with defaults instead of sharing `createShellQueryClient()`, causing slightly different retry/cache behavior in standalone dev mode vs. hosted mode.

---

### 3.5 Client & Session State (`useSyncExternalStore` + Frozen Platform Contract)

- **What:** Instead of keeping authentication state inside normal `useState` (which can duplicate across MFEs or cause excessive re-renders), `ShellPlatformProvider.tsx` builds a single `Object.freeze(...)` `SellerPlatform` object containing `session`, `api`, `events`, `navigation`, and `config`. Components read auth state via `useSessionSnapshot()` (`packages/seller-ui/src/hooks/use-session.ts`), which wraps React's built-in **`useSyncExternalStore`**. React Contexts shared across MFEs are stored on `globalThis` using `Symbol.for(...)` (`packages/seller-ui/src/context/platform-provider.tsx`).
- **Why:**
  - `useSyncExternalStore` is React 18/19's official hook for safely subscribing to an external mutable store without tearing during concurrent rendering.
  - `Symbol.for(...)` guarantees that even if Module Federation evaluates a module twice, Host and Remotes still reference the **exact same React Context object**.
  - `RefreshCoordinator.ts` deduplicates concurrent token-refresh calls so 5 simultaneous `401` responses trigger only 1 refresh request.
- **Industry Standard?** **Advanced React standard.** `useSyncExternalStore` is official React best practice for external stores; `Symbol.for` context singletons are a clever MFE-specific workaround.
- **Pros:**
  - Single source of truth for auth across all 5 apps (zero dual-session bugs).
  - `Object.freeze` prevents remotes from accidentally mutating shared platform APIs.
  - Clean concurrency control in `RefreshCoordinator`.
- **Cons:**
  - Harder for React beginners to follow the indirection (`ShellPlatformProvider` → `sessionBridge` ref → `AuthProvider` `useLayoutEffect` binding → `useSessionSnapshot`).
  - Relying on `globalThis` symbols is a subtle MFE necessity that looks unusual compared to standard React apps.

---

### 3.6 Forms & Validation (`React Hook Form` + `FormProvider` + `Zod`)

- **What:** Forms use **React Hook Form** (`useForm`, `FormProvider`, `useFormContext`, `useWatch`). Parent `*-form.tsx` components create the form instance and wrap child `*-fieldset.tsx` components in `<FormProvider>` so nested inputs don't need dozens of prop drills. Dirty state integrates with a global save/discard bar via `useContextBar`. Pricing and Inventory widgets validate via **Zod** + `@hookform/resolvers/zod`.
- **Why:** React Hook Form uses **uncontrolled inputs** under the hood, avoiding full-form re-renders on every keystroke (critical for large e-commerce product/variant forms with dozens of fields).
- **Industry Standard?** **Yes — the undisputed industry standard for React forms.**
- **Pros:**
  - High performance on complex forms (`useWatch` isolates re-renders to only the fields watching a value).
  - Clean separation: `Form` owns lifecycle/submit, `Fieldset` owns inputs via `useFormContext`.
  - Good UX pattern with `useContextBar` (sticky Save / Discard bar when `isDirty` is true).
- **Cons:**
  - **Inconsistent validation strategy:** Some forms use Zod (`pricing-create-form.tsx`, `item-popover-create-form.tsx`), while `packages/seller-contracts/src/schemas/pricing.ts` defines **JSON Schemas** (not Zod, despite `docs/Current_System_Architecture.md` claiming they are Zod schemas!), and other forms rely on manual RHF rules or backend `ProblemDetail` errors.
  - Forms reset via `useEffect(() => reset(seed), [reset, seed])`. In React Hook Form v7.43+, passing `values: seed` to `useForm({ values: seed })` is the newer, cleaner pattern that avoids an extra render cycle from `useEffect`.

---

### 3.7 Cross-MFE Composition: Extension Slots & Event Bus + SSE

- **What:**
  - **Extension Slots (`ExtensionSlot`, `SlotProvider`, `useProductExtensions`):** The Product MFE doesn't import Pricing or Inventory code. Instead, it renders named slots (`CREATE_PRICING`, `EDIT_INVENTORY`). The Shell injects lazy-loaded widgets from `grab-seller-pricing` and `grab-seller-inventory` into those slots, and `SlotProvider` coordinates validation, dirty tracking, and resets across MFEs when the user clicks "Save".
  - **Host-Owned SSE (`EventStreamProvider`):** A single Server-Sent Events connection (`fetch + ReadableStream`) lives in the Shell and translates backend workflow messages into typed `platform.events` topics for any interested MFE.
- **Why:** E-commerce product editing naturally spans multiple domains (Product details + Pricing + Inventory stock). Slots let one screen feel unified to the seller while keeping the 3 codebases completely decoupled. One shared SSE connection prevents opening 5 duplicate HTTP streams per browser tab.
- **Industry Standard?** **Enterprise platform pattern** (similar to Backstage, Spotify, Shopify App Bridge, or Eclipse/VS Code extension points).
- **Pros:**
  - Zero tight coupling between Product, Pricing, and Inventory MFEs.
  - Single SSE connection with automatic reconnect, `Last-Event-ID` persistence in `sessionStorage`, and multi-tenant scope isolation.
- **Cons:**
  - **High abstraction cost:** Debugging why a "Save" button didn't trigger validation across `ProductVariantEditForm → SlotProvider → ExtensionSlot → PricingEditWidget → useRhfSlotHandle` requires tracing 5+ layers of indirection.
  - Contains a subtle React remounting bug in `use-product-extensions.tsx` (detailed in Section 4).

---

### 3.8 Networking, Security & HATEOAS (`@khinemyaezin/seller-api`)

- **What:** A custom zero-bloat `fetch` wrapper (`packages/seller-api/src/client.ts`) with:
  - **BFF Cookie Auth:** `credentials: "include"` (`HttpOnly` cookies — JavaScript never touches JWT/bearer tokens).
  - **Dynamic CSRF protection:** Automatically fetches and caches a CSRF token header before `POST`/`PUT`/`PATCH`/`DELETE`.
  - **Timeouts & Typed Errors:** `AbortController`-based 30s timeout, `ApiError`, `TimeoutError`, `AbortError`, and RFC 7807 `application/problem+json` parsing.
  - **HATEOAS (`application/hal+json`):** Instead of hardcoding `/api/v1/products/123/publish`, UI reads `_links` returned by the server (`resolveLink`, `followLink`) to know both the URL and whether the user has permission to perform that action!
- **Why:**
  - `HttpOnly` cookies + CSRF are significantly safer against XSS attacks than storing JWT tokens in `localStorage`.
  - Using native `fetch` avoids adding `axios` overhead.
  - HATEOAS lets the backend control feature permissions/state transitions (e.g., if a storefront is already archived, the backend omits the `archive` link, and the UI automatically hides the button).
- **Industry Standard?**
  - **Cookie BFF + CSRF + native `fetch` wrapper:** **Yes — gold-standard security practice.**
  - **HATEOAS / HAL+JSON:** **Niche.** Popular in Spring HATEOAS enterprise backends, but uncommon in the broader React/JS ecosystem (where OpenAPI/Swagger codegen, REST with typed clients, tRPC, or GraphQL dominate).
- **Pros:**
  - Excellent security posture (no tokens in `localStorage`, automatic `401` session expiration handling).
  - Backend-driven capabilities eliminate duplicated permission `if/else` logic on the frontend.
  - Enforced via `scripts/check-hateoas-relations.mjs`.
- **Cons:**
  - **Waterfalls & Boilerplate:** Notice `fetchCsrfToken()` in `packages/seller-api/src/client.ts` (lines 334–375) performs **3 sequential HTTP requests** (`apiRoot` → `identityRoot` → `csrfLink`) before the first mutation can run! Similarly, screens often wait for `useRoot()` before fetching resource data.
  - Steep learning curve for frontend developers accustomed to standard REST endpoints or generated OpenAPI hooks.

---

### 3.9 Styling & UI Library (`Tailwind CSS v4` + `shadcn/ui` + `Radix UI`)

- **What:** Uses **Tailwind CSS v4** (`@tailwindcss/vite`), **shadcn/ui** component patterns, **Radix UI** accessible primitives (`Dialog`, `Tabs`, `Tooltip`, etc.), `lucide-react` icons, and `class-variance-authority` (`cva`) inside `@khinemyaezin/seller-ui`.
- **Why:** Tailwind v4 offers fast, zero-runtime utility styling; Radix UI gives keyboard navigation and ARIA accessibility out of the box (very hard to build from scratch); shadcn/ui lets you own the component source code rather than fighting opaque third-party CSS overrides.
- **Industry Standard?** **Yes — the #1 most popular React UI stack today.**
- **Pros:**
  - Accessible, composable UI primitives shared consistently across all 5 apps.
  - Scoped Tailwind utility wrappers (`.seller-account-mfe`, `.seller-product-mfe`) prevent MFE CSS collisions in federated builds.
- **Cons:**
  - Several dependency & copy-paste issues in `packages/seller-ui` (detailed in Section 4).

---

### 3.10 Testing, Linting & CI/CD

- **What:**
  - **Vitest + React Testing Library + MSW (Mock Service Worker)** for unit and integration tests.
  - **Type tests** (`packages/seller-contracts/src/contracts.test-d.ts`).
  - **Custom architectural guardrails:** `check:boundaries`, `check:hateoas`, `check:mf-types`.
  - **GitHub Actions CI** (`.github/workflows/ci.yml`) running MF type generation, lint, prettier, typecheck, strict typecheck, boundary checks, tests, production build, and Docker smoke tests.
- **Why:** MSW intercepts real `fetch` requests at the network layer, making tests realistic without mocking internal implementation details. Automated boundary scripts stop architectural erosion as teams grow.
- **Industry Standard?** **Yes — Vitest + Testing Library + MSW + GitHub Actions is the exact modern React standard.**
- **Pros:**
  - Strong automated guardrails (`check-boundaries.mjs` is something many mature teams wish they had).
  - Clean CI pipeline with Turborepo caching and Docker smoke verification.
- **Cons:**
  - Very uneven test coverage across MFEs (`inventory` has only 4 test files for 121 source files).
  - No code coverage thresholds configured in Vitest, and no active E2E tests running in CI.

---

## 4. Concrete Issues, Bugs & Tech Debt Found in This Codebase

These are specific, actionable issues verified directly in the source files:

### High Priority (Bugs & React Anti-Patterns)

1. **Toast notifications (`Sonner`) don't sync with the app's Dark/Light theme**
   - **Where:** `packages/seller-ui/src/components/ui/sonner.tsx` (line 1)
   - **What's wrong:** Imports `useTheme` from `"next-themes"`, even though the app uses its own custom `ThemeProvider` in `packages/seller-ui/src/theme.tsx`. Because `NextThemesProvider` is never mounted, `useTheme()` always falls back to `"system"` and ignores user theme toggles.
   - **Fix:** Import `useTheme` from `../../theme` and remove `"next-themes"` from `packages/seller-ui/package.json`.

2. **Dynamic wrapper components created inside `useMemo` (remounting risk)**
   - **Where:** `apps/grab-seller/src/routes/catalog/use-product-extensions.tsx` (lines 46–52)
   - **What's wrong:** Creates inline function components `(props) => <Widget ... />` inside `useMemo` and uses non-null assertions (`links[module]!`). Whenever `platform`, `pricingLink`, or `inventoryLink` changes reference, React sees a brand-new component type and **unmounts/remounts** the pricing/inventory widget, wiping out unsaved form state.
   - **Fix:** Pass `platform` and `entryLink` via Context or stable `ExtensionSlot` props instead of creating wrapper component functions dynamically; guard missing links gracefully instead of using `!`.

3. **Catch-all route redirects unknown URLs to Login; `NotFoundPage` is dead code**
   - **Where:** `apps/grab-seller/src/routes/ShellRoutes.tsx` (line 31) and `apps/grab-seller/src/pages/NotFoundPage.tsx`
   - **What's wrong:** `<Route path="/*" element={<LoginRedirectPage />} />` catches all unmatched paths and triggers an OIDC login redirect, while `NotFoundPage.tsx` is never imported anywhere.
   - **Fix:** Add an explicit `/login` route for `LoginRedirectPage` and render `<NotFoundPage />` inside `DashboardLayout` (for authenticated 404s) or as the fallback route.

4. **Misplaced `strictPort` & `@ts-nocheck` in shared Vite factories**
   - **Where:** `tools/vite/create-host-config.ts` (lines 1, 110) and `tools/vite/create-remote-config.ts` (lines 1, 80)
   - **What's wrong:** `strictPort: options.strictPort ?? true` is at the top level of the Vite config object, where Vite ignores it (`strictPort` belongs inside `server: { strictPort: ... }` and `preview: { strictPort: ... }`). Both files also start with `// @ts-nocheck`, which hid this typo from TypeScript.
   - **Fix:** Move `strictPort` inside `server` and `preview`, and remove `// @ts-nocheck`.

### Medium Priority (Dependencies, Consistency & Maintainability)

5. **Dependency bloat & duplication in `packages/seller-ui/package.json`**
   - **`lodash` for one function:** Full `lodash` (`^4.18.1`, non-tree-shakeable CJS) is imported solely for `debounce` in `packages/seller-ui/src/hooks/use-debounce.ts`. Replace with a ~15-line native `setTimeout` hook.
   - **`shadcn` in `dependencies`:** `shadcn` (`^4.13.0`) is a CLI code generator, not a runtime library, yet it's in `dependencies`.
   - **Mixed headless UI primitives:** Uses unified `radix-ui` (`^1.4.3`), still keeps 6 legacy `@radix-ui/react-*` packages in `package.json`, **and** pulls in `@base-ui/react` solely for `combobox.tsx`. Consolidating to one primitive library reduces bundle size and maintenance.
   - **Shared dependency version drift:** `react-hook-form` is pinned to `7.74.0` in `tools/vite/shared.ts` while `seller-ui` declares `^7.81.0`; `recharts` is `^3.10.1` in `grab-seller` vs. `^3.8.0` in `seller-ui`.

6. **Unscoped Tailwind CSS in `grab-seller-pricing`**
   - **Where:** `apps/grab-seller-pricing/src/styles.css`
   - **What's wrong:** `account`, `inventory`, and `product` wrap Tailwind utilities inside `.seller-*-mfe` to isolate styles in Module Federation. `pricing` imports raw `@import "tailwindcss";`, risking global CSS cascade conflicts when its widgets mount inside the Product form.

7. **Severe test coverage gap in `grab-seller-inventory` & inactive Cypress E2E**
   - `grab-seller-inventory` is the **largest MFE** (121 source files) but has only **4 test files** (compared to 34 in `product` and 23 in `account`).
   - `apps/grab-seller/cypress/` and `cypress.config.ts` exist, yet Cypress is not in `package.json` or `.github/workflows/ci.yml`.
   - Vitest has no coverage reporting/thresholds configured.

8. **Stale documentation & schema contract drift**
   - `docs/Current_System_Architecture.md` and `turbo.json` (`MF_AUTH_TYPES_URL`) still reference `grab-seller-auth` (Port 3003), which no longer exists in `apps/`.
   - `docs/Current_System_Architecture.md` states `seller-contracts` contains "Zod schemas", whereas `packages/seller-contracts/src/schemas/pricing.ts` contains JSON Schema objects while MFEs write separate local Zod schemas.

### Low Priority (Polish)

9. **Soft ESLint enforcement**
   - `eslint.config.mjs` sets `react-hooks/exhaustive-deps`, `@typescript-eslint/no-explicit-any`, `no-console`, `eqeqeq`, and `prefer-const` to `"warn"` instead of `"error"`, allowing warnings to slip through CI.
10. **Missing `AbortSignal` forwarding in TanStack Query hooks**
    - Passing `({ signal }) => api.followLink(link, "GET", undefined, undefined, undefined, { signal })` in `useQuery` enables automatic cancellation of stale network requests on rapid filter typing or navigation.

---

## 5. Beginner's Roadmap: How to Learn React from This Project

Because this repo mixes **everyday React best practices** with **advanced MFE infrastructure**, don't start by reading `ShellPlatformProvider.tsx` or `tools/vite/`! Follow this order instead:

1. **Start with a clean CRUD feature (Standard React):**  
   Read `apps/grab-seller-account/src/features/storefront/edit/` (`storefront-edit-page.tsx` → `storefront-edit-view.tsx` → `storefront-edit-form.tsx`). This is a textbook example of modern React routing, TanStack Query, and React Hook Form.
2. **Study Data Fetching Hooks:**  
   Read `apps/grab-seller-account/src/features/merchant/api/use-account.ts` and `apps/grab-seller-product/src/features/products/api/use-products.ts` to see how `useQuery` and `useMutation` wrap API calls cleanly.
3. **Study Form Validation with Zod:**  
   Read `apps/grab-seller-pricing/src/features/pricing/widgets/pricing-create-form.tsx` to learn `useForm` + `zodResolver`.
4. **Study UI Primitives & Tests:**  
   Read `apps/grab-seller-account/src/features/storefront/edit/storefront-edit-page.test.tsx` to see how React Testing Library tests user behavior (clicks, labels, roles) instead of internal state.
5. **Save MFE Infrastructure for Last:**  
   Once you're comfortable with standard React, explore `apps/grab-seller/src/app/` (`App.tsx`, `AuthProvider.tsx`, `EventStreamProvider.tsx`, `RemoteBoundary.tsx`) and `packages/seller-ui/src/context/` to understand how enterprise platforms stitch multiple React apps together.

---

## 6. Final Verdict

If you are learning React from this codebase:
- **Adopt enthusiastically:** Feature-based folder structure, `Page → View → Form → Fieldset` separation, TypeScript strict mode, TanStack Query, React Hook Form + Zod, Tailwind + Radix/shadcn, BFF cookie auth, and Vitest + Testing Library + MSW. These skills transfer directly to almost every modern React job.
- **Treat as situational (enterprise-only):** Module Federation Micro-Frontends, Extension Slot registries, `Symbol.for` global Contexts, and HATEOAS APIs. Understand *why* they exist here (large multi-team seller portal with a Spring HATEOAS backend), but **do not** force them into small or medium React projects where a single Vite or Next.js app is faster and simpler to build.
