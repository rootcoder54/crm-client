"use server";
import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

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
  return auditedMutation("CREATE", { entity: "Facture", route: "/facture" }, (tx) => tx.facture.create({
    data: {
      ...formFields(data, ["numero", "date", "type", "acquittee", "numeroOrdre", "modeReglement", "devise", "observation", "totalHT", "remise", "totalTTC", "totalTVA"]),
      client: { connect: { id: data.clientId, ...active.own } },
    },
  }), (result) => result.id);
}

export async function getFactureById(id: string) {
  return prisma.facture.findUnique({
    where: { id, ...active.withClient },
    include: { itemFactures: { where: active.own }, client: true },
  });
}

export async function getFacturesByClient(clientId: string) {
  return prisma.facture.findMany({
    where: { clientId, ...active.withClient },
    include: { itemFactures: { where: active.own } },
  });
}

export async function getAllFactures() {
  return prisma.facture.findMany({
    where: active.withClient,
    include: { itemFactures: { where: active.own }, client: true },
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
  return auditedMutation("UPDATE", { entity: "Facture", route: "/facture" }, (tx) => tx.facture.update({
    where: { id, ...active.withClient },
    data: formFields(data, ["type", "acquittee", "numeroOrdre", "modeReglement", "devise", "observation", "totalHT", "remise", "totalTTC", "totalTVA"]),
  }), (result) => result.id);
}

export async function deleteFacture(id: string) {
  const [record] = await moveToTrash("factureId", [id], (tx, selected) =>
    tx.facture.findMany({ where: { id: { in: selected }, ...active.withClient } }),
  );
  return record;
}

export async function deleteFactures(ids: string[]) {
  await moveToTrash("factureId", ids, (tx, selected) =>
    tx.facture.findMany({
      where: { id: { in: selected }, ...active.withClient },
      select: { id: true, numero: true },
    }),
  );
}
