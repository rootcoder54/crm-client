"use server";
import { prisma } from "@/lib/db";
import { auditedMutation, auditedSelectionDelete } from "@/lib/audit";
import { requirePermission } from "@/lib/permissions";

export async function createFacture(data: {
  numero: string;
  date: Date;
  type?: string;
  acquittee?: boolean;
  numeroOrdre?: number;
  modeReglement?: string;
  devise?: string;
  observation?: string;
  totalHT?: number;
  remise?: number;
  totalTTC?: number;
  totalTVA?: number;
  clientId: string;
}) {
  return auditedMutation("CREATE", { entity: "Facture", route: "/facture" }, (tx) => tx.facture.create({ data }), (result) => result.id);
}

export async function getFactureById(id: string) {
  return prisma.facture.findUnique({
    where: { id },
    include: { itemFactures: true, client: true },
  });
}

export async function getFacturesByClient(clientId: string) {
  return prisma.facture.findMany({
    where: { clientId },
    include: { itemFactures: true },
  });
}

export async function getAllFactures() {
  return prisma.facture.findMany({
    include: { itemFactures: true, client: true },
  });
}

export const maxorder = async () => {
  const dernier = await prisma.facture.findFirst({
    orderBy: {
      numeroOrdre: "desc",
    },
    select: {
      numeroOrdre: true,
    },
  });

  return dernier?.numeroOrdre ?? 0;
};

export async function updateFacture(
  id: string,
  data: Partial<
    Omit<Parameters<typeof createFacture>[0], "numero" | "date" | "clientId">
  >,
) {
  return auditedMutation("UPDATE", { entity: "Facture", route: "/facture" }, (tx) => tx.facture.update({ where: { id }, data }), (result) => result.id);
}

export async function deleteFacture(id: string) {
  await requirePermission("/facture", "delete");
  return auditedMutation("DELETE", { entity: "Facture", route: "/facture" }, (tx) => tx.facture.delete({ where: { id } }), (result) => result.id);
}

export async function deleteFactures(ids: string[]) {
  const meta = { entity: "Facture", route: "/facture" };
  await auditedSelectionDelete(ids, meta, (tx, selected) => {
    const where = { id: { in: selected } };
    return {
      records: tx.facture.findMany({ where, select: { id: true, numero: true } }),
      remove: tx.facture.deleteMany({ where }),
    };
  });
}
