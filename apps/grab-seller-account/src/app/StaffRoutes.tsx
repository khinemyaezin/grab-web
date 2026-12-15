import { Route, Routes } from "react-router";
import { NotFoundPage } from "@khinemyaezin/seller-ui";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import type { SellerPlatform } from "@khinemyaezin/seller-contracts";
import StaffManagementPage from "@/features/staff/staff-management-page";
import AccountProviders from "./AccountProviders";
import "../styles.css";

export default function StaffRoutes({
  link,
  platform,
}: {
  link: HateoasLink;
  platform?: SellerPlatform;
}) {
  return (
    <div className="seller-account-mfe">
      <AccountProviders link={link} platform={platform}>
        <Routes>
          <Route index element={<StaffManagementPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AccountProviders>
    </div>
  );
}
