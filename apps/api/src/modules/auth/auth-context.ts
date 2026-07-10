import type { PrismaClient } from "@prisma/client";

type Db = PrismaClient;

export async function loadUserAccess(db: Db, tenantId: string, userId: string) {
  const user = await db.user.findFirst({
    where: {
      id: userId,
      status: "active",
      deletedAt: null
    }
  });

  if (!user) {
    return null;
  }

  const userRoles = await db.userRole.findMany({
    where: {
      tenantId,
      userId
    },
    include: {
      role: {
        include: {
          rolePermissions: {
            include: {
              permission: true
            }
          }
        }
      }
    }
  });

  const roles = userRoles
    .map((item) => item.role)
    .filter((role) => role.status === "active" && role.deletedAt === null);
  const permissions = [...new Set(roles.flatMap((role) => role.rolePermissions.map((rp) => rp.permission.code)))].sort();

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status
    },
    roles: roles.map((role) => ({
      id: role.id,
      name: role.name,
      slug: role.slug
    })),
    permissions
  };
}
