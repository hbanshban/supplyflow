import type { Prisma, PrismaClient } from "@prisma/client";

type AuditClient = PrismaClient | Prisma.TransactionClient;

function toJsonValue(value: unknown) {
  if (value === undefined) {
    return undefined;
  }

  return JSON.parse(
    JSON.stringify(value, (_key, nestedValue) =>
      typeof nestedValue === "bigint" ? nestedValue.toString() : nestedValue
    )
  ) as Prisma.InputJsonValue;
}

export async function writeAudit(
  db: AuditClient,
  input: {
    tenantId?: string;
    actorUserId?: string;
    action: string;
    entityType: string;
    entityId?: string;
    beforeData?: unknown;
    afterData?: unknown;
    metadata?: unknown;
  }
) {
  await db.auditLog.create({
    data: {
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeData: toJsonValue(input.beforeData),
      afterData: toJsonValue(input.afterData),
      metadata: toJsonValue(input.metadata)
    }
  });
}
