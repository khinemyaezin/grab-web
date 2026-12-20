import { useAuth } from "../../app/AuthContext";
import { useEntryLink } from "../../app/EntryLinkContext";
import { RemoteBoundary } from "../../components/RemoteBoundary";

const loadStaff = () => import("grab_seller_account/StaffRoutes");

export function StaffRemote() {
  const { platform } = useAuth();
  const merchantLink = useEntryLink("merchant");

  if (!merchantLink) {
    return null;
  }

  return (
    <RemoteBoundary
      loader={loadStaff}
      label="Team & Staff"
      key="seller-account-staff"
      remoteProps={{
        platform,
        link: merchantLink,
      }}
    />
  );
}
