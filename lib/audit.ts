import "server-only";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { auditMessage, getAuditTitle } from "@/lib/audit-messages";
import { canAccess, PermissionError } from "@/lib/permissions";
import { z } from "zod";

export type AuditAction =
  | "CREATE" | "UPDATE" | "DELETE" | "READ" | "CLOSE"
  | "LOGIN" | "LOGOUT";

type Metadata = {
  entity: string;
  entityId?: string | null;
  route: string;
  details?: string;
};

async function currentActor() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié");
  return {
    userId: session.user.id,
    actorUsername: session.user.username || session.user.name || null,
  };
}

/**
 * The business write and the audit event commit together or both roll back.
 * Only pass a safe summary, never passwords, cookies, tokens or full records.
 */
export async function auditedMutation<T>(
  action: Exclude<AuditAction, "READ" | "LOGIN" | "LOGOUT">,
  meta: Omit<Metadata, "entityId">,
  run: (tx: Prisma.TransactionClient) => Promise<T>,
  getId: (value: T) => string | null | undefined,
): Promise<T> {
  const actor = await currentActor();
  return prisma.$transaction(async (tx) => {
    const value = await run(tx);
    await tx.log.create({
      data: {
        action,
        entity: meta.entity,
        entityId: getId(value) ?? null,
        route: meta.route,
        details: meta.details?.slice(0, 500) ?? auditMessage(action, meta.entity, getAuditTitle(meta.entity, value)),
        ...actor,
      },
    });
    return value;
  });
}

/** Read the audit titles, delete the exact selection and log each row in one transaction. */
export async function auditedSelectionDelete(
  ids: string[],
  meta: Pick<Metadata, "entity" | "route"> & { permissionRoute?: string; legacyName?: string },
  operations: (tx: Prisma.TransactionClient, ids: string[]) => {
    records: Prisma.PrismaPromise<{ id: string }[]>;
    remove: Prisma.PrismaPromise<Prisma.BatchPayload>;
  },
) {
  const actor = await currentActor();
  const permitted = await canAccess(
    actor.userId, meta.permissionRoute ?? meta.route, "delete", meta.legacyName,
  );
  if (!permitted) throw new PermissionError("Suppression non autorisée", 403);
  const selected = [...new Set(z.array(z.string().min(1)).nonempty().parse(ids))];
  await prisma.$transaction(async (tx) => {
    const { records, remove } = operations(tx, selected);
    const rows = await records;
    const conflict = "La sélection a changé. Actualisez la liste.";
    if (rows.length !== selected.length) throw new Error(conflict);
    const { count } = await remove;
    if (count !== rows.length) throw new Error(conflict);
    await tx.log.createMany({
      data: rows.map((row) => ({
        ...actor,
        action: "DELETE",
        entity: meta.entity,
        entityId: row.id,
        route: meta.route,
        details: auditMessage("DELETE", meta.entity, getAuditTitle(meta.entity, row)),
      })),
    });
  });
}

/**
 * Audit reads after they succeed. A failed audit write rejects the read response
 * instead of silently serving an unlogged sensitive resource.
 */
export async function auditRead(meta: Metadata) {
  const actor = await currentActor();
  const pathname = meta.route.endsWith("/") && meta.route !== "/" ? meta.route.slice(0, -1) : meta.route;
  // Fenêtre glissante de 30 secondes : les chargements concurrents ne doivent
  // pas créer plusieurs consultations d'une même page.
  const timestamp = Date.now();
  const bucket = Math.floor(timestamp / 30_000);
  const dedupeKey = `${actor.userId}:${pathname}:${bucket}`;
  await prisma.$transaction(async (tx) => {
    const recent = await tx.log.findFirst({
      where: {
        userId: actor.userId,
        action: "READ",
        route: pathname,
        timestamp: { gte: new Date(timestamp - 30_000) },
      },
      select: { id: true },
    });
    if (recent) return;
    await tx.log.create({
      data: {
        action: "READ",
        entity: meta.entity,
        entityId: meta.entityId ?? null,
        route: pathname,
        details: meta.details?.slice(0, 500) ?? auditMessage("READ", meta.entity),
        dedupeKey,
        ...actor,
      },
    });
  }).catch((error: unknown) => {
    // Une seconde transaction peut avoir inséré la même visite entre-temps.
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return;
    throw error;
  });
}

export async function auditedRead<T>(
  meta: Metadata,
  run: () => Promise<T>,
): Promise<T> {
  const value = await run();
  await auditRead(meta);
  return value;
}
