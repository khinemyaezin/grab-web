import { SellerPlatform } from "@khinemyaezin/seller-contracts";
import { HateoasLink } from "@khinemyaezin/seller-api";
import {
  EntryLinkProvider,
  PlatformProvider,
  NotFoundPage,
  ExtensionRegistry,
  ExtensionProvider,
} from "@khinemyaezin/seller-ui";
import { Navigate, Route, Routes } from "react-router";
import ProductListPage from "@/features/products/list/product-list-page";
import ProductEditPage from "@/features/products/edit/product-edit-page";
import ProductVariantEditPage from "@/features/products/variant-edit/product-variant-edit-page";
import QuickListingCreatePage from "@/features/products/quick-list/quick-listing-create-page";
import QuickListingEditPage from "@/features/products/quick-list-edit/quick-listing-edit-page";
import { SalesChannelLinkProvider } from "@/features/products/api/sales-channel-link";
import ProductCreateRoute from "./ProductCreateRoute";
import "../styles.css";

export type AppRoutesProps = {
  link: HateoasLink;
  platform?: SellerPlatform;
  extensions?: ExtensionRegistry;
  salesChannelLink?: HateoasLink | null;
};

export default function AppRoutes({
  link,
  platform,
  extensions,
  salesChannelLink,
}: AppRoutesProps) {
  return (
    <div className="seller-product-mfe">
      <ExtensionProvider extensions={extensions}>
        <PlatformProvider platform={platform}>
          <EntryLinkProvider link={link}>
            <SalesChannelLinkProvider link={salesChannelLink}>
              <Routes>
                <Route index element={<ProductListPage />} />
                <Route path="new" element={<ProductCreateRoute />} />
                <Route path="quick-list" element={<QuickListingCreatePage />} />
                <Route path="quick-list/:productId" element={<QuickListingEditPage />} />
                <Route path=":productId" element={<ProductEditPage />} />
                <Route path=":productId/variants" element={<Navigate to=".." relative="path" />} />
                <Route path=":productId/variants/:variantId" element={<ProductVariantEditPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </SalesChannelLinkProvider>
          </EntryLinkProvider>
        </PlatformProvider>
      </ExtensionProvider>
    </div>
  );
}
