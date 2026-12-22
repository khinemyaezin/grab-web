import { Link } from "react-router";
import { Header } from "@khinemyaezin/seller-ui";
import { Button } from "@khinemyaezin/seller-ui/components/button";
import { routes } from "@khinemyaezin/seller-contracts";
import { useAuth } from "../app/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();
  const isC2cSeller = user?.merchantType === "C2C_SELLER";

  return (
    <div className="container mx-auto max-w-5xl p-6">
      <Header
        title="Seller dashboard"
        description={
          isC2cSeller
            ? "List items quickly and manage your store."
            : "Manage your catalog and physical inventory."
        }
      >
        {isC2cSeller ? (
          <Button asChild>
            <Link to={`/${routes.quickListProduct}`}>List an Item</Link>
          </Button>
        ) : undefined}
      </Header>
      <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        {isC2cSeller
          ? "Click List an Item to post a single item to your store in seconds."
          : "Choose Products or Locations from the sidebar."}
      </div>
    </div>
  );
}
