"use server";
import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";
import { requirePermission } from "@/lib/permissions";
import { getRequeteById } from "./requete.service";

export async function createItemIntervention(data: {
  date: Date;
  debut: string;
  fin: string;
  description?: string;
  interventionId?: string;
}) {
  await requirePermission("/requete", "update", "requete_intervention");
  return auditedMutation("CREATE", { entity: "ItemIntervention", route: "/requete/intervention" }, (tx) => tx.itemIntervention.create({
    data: {
      ...formFields(data, ["date", "debut", "fin", "description"]),
      Intervention: data.interventionId ? { connect: { id: data.interventionId, ...active.intervention } } : undefined,
    },
  }), (result) => result.id);
}

export async function getItemInterventionById(id: string) {
  return prisma.itemIntervention.findUnique({ where: { id, ...active.itemIntervention } });
}

export async function getItemsByIntervention(interventionId: string) {
  return prisma.itemIntervention.findMany({ where: { interventionId, ...active.itemIntervention } });
}

export async function getItemsByRequete(requeteId: string) {
  const requete = await getRequeteById(requeteId);
  if (!requete || !requete.Intervention[0]) {
    return [];
  }
  return prisma.itemIntervention.findMany({
    where: { interventionId: requete.Intervention[0].id, ...active.itemIntervention }
  });
}

export async function updateItemIntervention(
  id: string,
  data: Partial<{ date: Date; debut: string; fin: string; description: string }>
) {
  return auditedMutation("UPDATE", { entity: "ItemIntervention", route: "/requete/intervention" }, (tx) => tx.itemIntervention.update({
    where: { id, ...active.itemIntervention },
    data: formFields(data, ["date", "debut", "fin", "description"]),
  }), (result) => result.id);
}

export async function deleteItemIntervention(id: string) {
  const [record] = await moveToTrash("itemInterventionId", [id], (tx, selected) =>
    tx.itemIntervention.findMany({ where: { id: { in: selected }, ...active.itemIntervention } }),
  );
  return record;
}

export async function deleteItemsIntervention(ids: string[], requeteId: string) {
  if (typeof requeteId !== "string" || !requeteId) throw new Error("Requête requise");
  await moveToTrash("itemInterventionId", ids, (tx, selected) =>
    tx.itemIntervention.findMany({
      where: {
        id: { in: selected },
        ...active.itemIntervention,
        Intervention: {
          requeteId,
          requete: { dateCloture: null, OR: [{ etat: null }, { etat: { not: "CLOTURER" } }] },
        },
      },
      select: { id: true, description: true },
    }),
  );
}
