"use server";
import { prisma } from "@/lib/db";
import { auditedMutation, auditedSelectionDelete } from "@/lib/audit";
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
  return auditedMutation("CREATE", { entity: "Requete", route: "/requete" }, (tx) => tx.requete.create({ data: requeteFields.parse(data) }), (result) => result.id);
}

export async function getRequeteById(id: string) {
  await requirePermission("/requete", "read");
  return prisma.requete.findUnique({
    where: { id },
    include: { Intervention: true }
  });
}

export async function getRequeteAvecPiecesJointes(id: string) {
  await requirePermission("/requete", "read");
  return prisma.requete.findUnique({
    where: { id },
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
  return prisma.requete.findMany({ where: { clientId } });
}

export async function getAllRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    include: { client: true, Intervention: true },
    orderBy: { createdAt: "desc" }
  });
}

export async function getRequetesTech() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    where: { technicien: { not: null } },
    orderBy: { createdAt: "desc" },
    distinct: ["technicien"]
  });
}

export async function getDraftRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    where: { status: "draft" },
    include: { client: true, Intervention: true },
    orderBy: { updatedAt: "desc" }
  });
}

export async function getNumberOfDraftRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.count({
    where: { status: "draft" }
  });
}

export async function getSubmittedRequetes() {
  await requirePermission("/requete", "read");
  return prisma.requete.findMany({
    where: { status: "submitted" },
    include: { client: true, Intervention: true },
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
  return auditedMutation("UPDATE", { entity: "Requete", route: "/requete" }, (tx) => tx.requete.update({ where: { id }, data: requeteFields.parse(data) }), (result) => result.id);
}

export async function autoSaveRequete(requete: Pick<Requete, "id"> & Partial<Requete>, status?: "submitted") {
  await requirePermission("/requete", "create");
  const { id } = requete;
  const data = draftFields.parse(requete);
  const where = { id, status: "draft" };
  try {
    if (status !== "submitted") {
      return await prisma.requete.upsert({ where, update: data, create: { ...data, id } });
    }
    return await auditedMutation("CREATE", { entity: "Requete", route: "/requete" }, async (tx) => {
      const saved = await tx.requete.upsert({
        where, update: { ...data, status }, create: { ...data, id, status },
      });
      if (saved.clientId) {
        await tx.client.update({ where: { id: saved.clientId }, data: { dateLastVisite: saved.dateDebut } });
      }
      return saved;
    }, (result) => result.id);
  } catch (error) {
    // A late autosave or repeated validation cannot reopen a submitted ticket.
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2025", "P2002"].includes(error.code)) {
      const saved = await prisma.requete.findUnique({ where: { id } });
      if (saved?.status === "submitted") return saved;
    }
    throw error;
  }
}

export async function clotureRequete(id: string, date: Date, etat: string) {
  await requirePermission("/requete", "update", "requete_cloture");
  return auditedMutation("CLOSE", { entity: "Requete", route: "/requete" }, (tx) => tx.requete.update({
    where: { id },
    data: {
      dateCloture: date,
      etat
    }
  }), (result) => result.id);
}

export async function deleteRequete(id: string) {
  await requirePermission("/requete", "delete", "requete_delete");
  return auditedMutation("DELETE", { entity: "Requete", route: "/requete" }, (tx) => tx.requete.delete({ where: { id } }), (result) => result.id);
}

export async function deleteRequetes(ids: string[], scope: { status: "submitted" | "draft" } | { clientId: string }) {
  const filter = z.union([
    z.object({ status: z.enum(["submitted", "draft"]) }),
    z.object({ clientId: z.string().min(1) }),
  ]).parse(scope);
  const meta = { entity: "Requete", route: "/requete", legacyName: "requete_delete" };
  await auditedSelectionDelete(ids, meta, (tx, selected) => {
    const where = { id: { in: selected }, ...filter };
    return {
      records: tx.requete.findMany({ where, select: { id: true, sujet: true } }),
      remove: tx.requete.deleteMany({ where }),
    };
  });
}
