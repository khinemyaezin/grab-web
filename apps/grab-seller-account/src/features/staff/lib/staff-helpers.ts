import { resolveUrlTemplate, type HateoasLink } from "@khinemyaezin/seller-api";
import type {
  AuthorityGroup,
  AuthorityOptionItem,
  MemberStatus,
  MerchantMemberItem,
  MerchantRoleItem,
} from "@/features/staff/types";

export const MERCHANT_ADMIN_ROLE = "MERCHANT_ADMIN";

export function resolveMerchantTemplateLink(
  link?: HateoasLink,
  merchantId?: string,
): HateoasLink | undefined {
  if (!link || !merchantId) {
    return undefined;
  }
  return resolveUrlTemplate({ merchantId }, link);
}

export function buildRoleCode(name: string): string {
  const normalized = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!normalized) {
    return "";
  }
  return /^[A-Z]/.test(normalized) ? normalized : `ROLE_${normalized}`;
}

export function isSoleActiveAdmin(
  member: MerchantMemberItem,
  allMembers: MerchantMemberItem[],
): boolean {
  if (member.role !== MERCHANT_ADMIN_ROLE || member.status !== "ACTIVE") {
    return false;
  }
  const activeAdminCount = allMembers.filter(
    (entry) => entry.role === MERCHANT_ADMIN_ROLE && entry.status === "ACTIVE",
  ).length;
  return activeAdminCount <= 1;
}

export function filterMembers(
  members: MerchantMemberItem[],
  statusFilter: MemberStatus | "ALL",
  searchTerm: string,
): MerchantMemberItem[] {
  const normalizedSearch = searchTerm.trim().toLowerCase();
  return members.filter((member) => {
    const matchesStatus = statusFilter === "ALL" || member.status === statusFilter;
    if (!matchesStatus) {
      return false;
    }
    if (!normalizedSearch) {
      return true;
    }
    const emailMatch = member.email?.toLowerCase().includes(normalizedSearch) ?? false;
    const roleMatch = member.role.toLowerCase().includes(normalizedSearch);
    const userIdMatch = member.userId?.toLowerCase().includes(normalizedSearch) ?? false;
    return emailMatch || roleMatch || userIdMatch;
  });
}

export function getAssignableRoles(roles: MerchantRoleItem[]): MerchantRoleItem[] {
  const assignable = roles.filter((role) => role.active && role.assignable);
  if (assignable.some((role) => role.code === MERCHANT_ADMIN_ROLE)) {
    return assignable;
  }
  return [
    {
      code: MERCHANT_ADMIN_ROLE,
      name: "Merchant Admin",
      description: "Full store administration permissions",
      kind: "SYSTEM",
      active: true,
      assignable: true,
      authorities: [],
    },
    ...assignable,
  ];
}

export function groupAuthoritiesByModule(items: AuthorityOptionItem[]): AuthorityGroup[] {
  const map = new Map<string, AuthorityOptionItem[]>();
  for (const item of items) {
    const key = item.moduleKey || "general";
    const group = map.get(key) ?? [];
    group.push(item);
    map.set(key, group);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([moduleKey, entries]) => ({
      moduleKey,
      items: entries.slice().sort((a, b) => a.name.localeCompare(b.name)),
    }));
}
