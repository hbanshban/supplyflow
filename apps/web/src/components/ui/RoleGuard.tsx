import { roleHas, mockCurrentUser, type Permission } from "@supplyflow/shared";

/**
 * PLACEHOLDER — no real authentication yet.
 * Checks the mock current user against the seed role/permission matrix so the
 * UI already exercises permission codes. Replace `mockCurrentUser` with the
 * session user once the API/auth is wired (docs/codex/API_DESIGN.md).
 */
export function RoleGuard({
  permission,
  fallback = null,
  children,
}: {
  permission: Permission;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  const allowed = roleHas(mockCurrentUser.role, permission);
  return <>{allowed ? children : fallback}</>;
}
