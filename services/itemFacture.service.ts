"use server";
import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createItemFacture(data: {
  reference: string;
  libelle: string;
  quantity: number;
  unitPrice: number;
  remise?: number;
  tva?: number;
  total: number;
  factureId: string;
}) {
  return auditedMutation("CREATE", { entity: "ItemFacture", route: "/facture" }, (tx) => tx.itemFacture.create({
    data: {
      reference: data.reference,
      libelle: data.libelle,

      quantity:
        typeof data.quantity === "string"
          ? parseInt(data.quantity, 10)
          : data.quantity,
      unitPrice:
        typeof data.unitPrice === "string"
          ? parseInt(data.unitPrice, 10)
          : data.unitPrice,

      remise:
        typeof data.remise === "string" ? parseFloat(data.remise) : data.remise,

      tva: typeof data.tva === "string" ? parseFloat(data.tva) : data.tva,
      total:
        typeof data.total === "string" ? parseFloat(data.total) : data.total,

      facture: { connect: { id: data.factureId, ...active.withClient } }
    }
  }), (result) => result.id);
}

export async function getItemFactureById(id: string) {
  return prisma.itemFacture.findUnique({ where: { id, ...active.itemFacture } });
}

export async function getItemsByFacture(factureId: string) {
  return prisma.itemFacture.findMany({ where: { factureId, ...active.itemFacture } });
}

export async function updateItemFacture(
  id: string,
  data: Partial<Omit<Parameters<typeof createItemFacture>[0], "factureId">>
) {
  return auditedMutation("UPDATE", { entity: "ItemFacture", route: "/facture" }, (tx) => tx.itemFacture.update({
    where: { id, ...active.itemFacture },
    data: formFields(data, ["reference", "libelle", "quantity", "unitPrice", "remise", "tva", "total"]),
  }), (result) => result.id);
}

export async function deleteItemFacture(id: string) {
  const [record] = await moveToTrash("itemFactureId", [id], (tx, selected) =>
    tx.itemFacture.findMany({ where: { id: { in: selected }, ...active.itemFacture } }),
  );
  return record;
}
