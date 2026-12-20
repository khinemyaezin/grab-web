import { Navigate, Route, Routes } from "react-router";
import { NotFoundPage } from "@khinemyaezin/seller-ui";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import type { SellerPlatform } from "@khinemyaezin/seller-contracts";
import StaffMembersPage from "@/features/staff/members/staff-members-page";
import RoleNewPage from "@/features/staff/roles/create/role-new-page";
import RoleEditPage from "@/features/staff/roles/edit/role-edit-page";
import StaffRolesPage from "@/features/staff/roles/list/staff-roles-page";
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
          <Route index element={<Navigate to="members" replace />} />
          <Route path="members" element={<StaffMembersPage />} />
          <Route path="permissions">
            <Route index element={<StaffRolesPage />} />
            <Route path="new" element={<RoleNewPage />} />
            <Route path=":roleCode" element={<RoleEditPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AccountProviders>
    </div>
  );
}
