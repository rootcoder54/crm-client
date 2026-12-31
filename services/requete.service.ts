"use server";
import { prisma } from "@/lib/db";
import { active } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";
import { Prisma, type Requete } from "@prisma/client";
import { z } from "zod";
import { requirePermission } from "@/lib/permissions";

// Request forms edit scalar fields. Document bytes go through the attachment endpoint.
const draftFields = z.object({
  sujet: z.string().nullish(),
  description: z.string().nullish(),
  type: z.string().nullish(),
  observation: z.string().nullish(),
  logiciel: z.string().nullish(),
  demandeur: z.string().nullish(),
  technicien: z.string().nullish(),
  dateDebut: z.coerce.date().nullish(),
  clientId: z.string().nullish(),
});

const requeteFields = draftFields.extend({
  dateCloture: z.coerce.date().nullish(),
  etat: z.string().nullish(),
  isTacheClient: z.boolean().optional(),
});

async function checkClient(tx: Prisma.TransactionClient, id?: string | null) {
  if (id) await tx.client.findUniqueOrThrow({ where: { id, ...active.own }, select: { id: true } });
}

export async function createRequete(data: {
  sujet: string;
  description?: string;
  type?: string;
  observation?: string;
  logiciel?: string;
  demandeur?: string;
  technicien?: string;
  dateDebut: Date;
  dateCloture?: Date;
  etat?: string;
  isTacheClient?: boolean;
  clientId?: string;
}) {
  await requirePermission("/requete", "create");
  return auditedMutation("CREATE", { entity: "Requete", route: "/requete" }, async (tx) => {
    const fields = requeteFields.parse(data);
    await checkClient(tx, fields.clientId);
    return tx.requete.create({ data: fields });
  }, (result) => result.id);
}

export async function getRequeteById(id: string) {
  await requirePermission("/requete", "read");
  return prisma.requete.findUnique({
    where: { id, ...active.requete },
    include: { Intervention: { where: active.intervention } }
  });
}

export async function getRequeteAvecPiecesJointes(id: string) {
  await requirePermission("/requete", "read");
  return prisma.requete.findUnique({
    where: { id, ...active.requete },
    include: {
      piecesJointes: {
        select: { id: true, nom: true, taille: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      },
    },
  });
}

export async function getRequetesByClient(clientId: string) {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({ where: { clientId, ...active.requete } });
}

export async function getAllRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    where: active.requete,
    include: { client: true, Intervention: { where: active.intervention } },
    orderBy: { createdAt: "desc" }
  });
}

export async function getRequetesTech() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    where: { ...active.requete, technicien: { not: null } },
    orderBy: { createdAt: "desc" },
    distinct: ["technicien"]
  });
}

export async function getDraftRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    where: { ...active.requete, status: "draft" },
    include: { client: true, Intervention: { where: active.intervention } },
    orderBy: { updatedAt: "desc" }
  });
}

export async function getNumberOfDraftRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.count({
    where: { ...active.requete, status: "draft" }
  });
}

export async function getSubmittedRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    where: { ...active.requete, status: "submitted" },
    include: { client: true, Intervention: { where: active.intervention } },
    orderBy: { dateDebut: "desc" }
  });
}
export async function updateRequete(
  id: string,
  data: Partial<
    Omit<
      Parameters<typeof createRequete>[0],
      "clientId" | "sujet" | "dateDebut"
    >
  >
) {
  await requirePermission("/requete", "update", "requete_edite");
  return auditedMutation("UPDATE", { entity: "Requete", route: "/requete" }, async (tx) => {
    const fields = requeteFields.parse(data);
    await checkClient(tx, fields.clientId);
    return tx.requete.update({ where: { id, ...active.requete }, data: fields });
  }, (result) => result.id);
}

export async function autoSaveRequete(
  requete: Pick<Requete, "id"> & Partial<Requete>, status?: "initialize" | "submitted",
) {
  await requirePermission("/requete", "create");
  const { id } = requete;
  const data = draftFields.parse(requete);
  const where = { id, status: "draft", ...active.requete };
  try {
    if (status !== "submitted") {
      return await prisma.$transaction(async (tx) => {
        await checkClient(tx, data.clientId);
        // An older tab editing a purged draft must not recreate it on the next keystroke.
        if (status === "initialize") {
          return tx.requete.upsert({ where, update: data, create: { ...data, id } });
        }
        return tx.requete.update({ where, data });
      });
    }
    return await auditedMutation("CREATE", { entity: "Requete", route: "/requete" }, async (tx) => {
      await checkClient(tx, data.clientId);
      const saved = await tx.requete.update({ where, data: { ...data, status } });
      if (saved.clientId) {
        await tx.client.update({ where: { id: saved.clientId, ...active.own }, data: { dateLastVisite: saved.dateDebut } });
      }
      return saved;
    }, (result) => result.id);
  } catch (error) {
    // A late autosave or repeated validation cannot reopen a submitted ticket.
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2025", "P2002"].includes(error.code)) {
      const saved = await prisma.requete.findUnique({ where: { id, ...active.requete } });
      if (saved?.status === "submitted") return saved;
    }
    throw error;
  }
}

export async function clotureRequete(id: string, date: Date, etat: string) {
  await requirePermission("/requete", "update", "requete_cloture");
  return auditedMutation("CLOSE", { entity: "Requete", route: "/requete" }, (tx) => tx.requete.update({
    where: { id, ...active.requete },
    data: {
      dateCloture: date,
      etat
    }
  }), (result) => result.id);
}

export async function deleteRequete(id: string) {
  const [record] = await moveToTrash("requeteId", [id], (tx, selected) =>
    tx.requete.findMany({ where: { id: { in: selected }, ...active.requete } }),
  );
  return record;
}

export async function deleteRequetes(ids: string[], scope: { status: "submitted" | "draft" } | { clientId: string }) {
  const filter = z.union([
    z.object({ status: z.enum(["submitted", "draft"]) }),
    z.object({ clientId: z.string().min(1) }),
  ]).parse(scope);
  await moveToTrash("requeteId", ids, (tx, selected) =>
    tx.requete.findMany({
      where: { id: { in: selected }, ...active.requete, ...filter },
      select: { id: true, sujet: true },
    }),
  );
}
