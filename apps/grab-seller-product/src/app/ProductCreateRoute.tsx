import { Navigate } from "react-router";
import { useRoot } from "@/features/products/api/use-root";
import { canQuickCreateProduct } from "@/features/products/lib/catalog-capabilities";
import ProductCreatePage from "@/features/products/create/product-create-page";

export default function ProductCreateRoute() {
  const { data } = useRoot();

  if (canQuickCreateProduct(data)) {
    return <Navigate to="../quick-list" replace />;
  }

  return <ProductCreatePage />;
}
