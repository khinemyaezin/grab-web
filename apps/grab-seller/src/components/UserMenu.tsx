import { LogOutIcon, MailIcon, StoreIcon } from "lucide-react";
import { Link } from "react-router";
import { UserAvatarDetails } from "@khinemyaezin/seller-ui";
import { Badge } from "@khinemyaezin/seller-ui/components/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@khinemyaezin/seller-ui/components/dropdown-menu";
import { routes, type User } from "@khinemyaezin/seller-contracts";
import { usePendingInvitations } from "../hooks/use-pending-invitations";
import { ContextSwitcher } from "./ContextSwitcher";

export type UserMenuProps = {
  user: User;
  onLogout: () => void;
  trigger: React.ReactNode;
};

export function UserMenu({ user, onLogout, trigger }: UserMenuProps) {
  const { data: pendingInvitations = [] } = usePendingInvitations();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
        align="end"
        sideOffset={4}
      >
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
            <UserAvatarDetails avatar={user.avatar} email={user.email} />
          </div>
        </DropdownMenuLabel>
        <ContextSwitcher />
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to={`/${routes.onboarding}`}>
            <StoreIcon className="mr-2 size-4" />
            Onboarding
          </Link>
        </DropdownMenuItem>
        {pendingInvitations.length > 0 && (
          <DropdownMenuItem asChild>
            <Link to={`/${routes.onboarding}`}>
              <MailIcon className="mr-2 size-4" />
              <span className="flex-1">Invitations</span>
              <Badge variant="default" className="ml-2">
                {pendingInvitations.length}
              </Badge>
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onLogout} variant="destructive">
          <LogOutIcon className="mr-2 size-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
