"use server";

import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";
import { requirePermission } from "@/lib/permissions";

export async function createIntervention(data: {
  numero: string;
  service: string;
  intervenant: string;
  nature?: string;
  observations?: string;
  creePar?: string;
  afacturee?: boolean;
  dateCloture: Date;
  clientId?: string;
  requeteId?: string;
}) {
  await requirePermission(data.requeteId ? "/requete" : "/intervention", "create", data.requeteId ? "requete_intervention" : undefined);
  return auditedMutation("CREATE", { entity: "Intervention", route: "/intervention" }, (tx) => tx.intervention.create({
    data: {
      ...formFields(data, ["numero", "service", "intervenant", "nature", "observations", "creePar", "afacturee", "dateCloture"]),
      client: data.clientId ? { connect: { id: data.clientId, ...active.own } } : undefined,
      requete: data.requeteId ? { connect: { id: data.requeteId, ...active.requete } } : undefined,
    },
  }), (result) => result.id);
}

export async function getInterventionById(id: string) {
  return prisma.intervention.findUnique({
    where: { id, ...active.intervention },
    include: { items: { where: active.own }, document: { where: active.own }, client: true }
  });
}

export async function getInterventionsByClient(clientId: string) {
  return prisma.intervention.findMany({ where: { clientId, ...active.intervention } });
}

export async function getInterventions() {
  return prisma.intervention.findMany({ where: active.intervention });
}

export async function updateIntervention(
  id: string,
  data: Partial<
    Omit<
      Parameters<typeof createIntervention>[0],
      "numero" | "service" | "intervenant" | "dateCloture" | "clientId"
    >
  >
) {
  return auditedMutation("UPDATE", { entity: "Intervention", route: "/intervention" }, (tx) => tx.intervention.update({
    where: { id, ...active.intervention },
    data: {
      ...formFields(data, ["nature", "observations", "creePar", "afacturee"]),
      requete: data.requeteId ? { connect: { id: data.requeteId, ...active.requete } } : undefined,
    },
  }), (result) => result.id);
}

export async function deleteIntervention(id: string) {
  const [record] = await moveToTrash("interventionId", [id], (tx, selected) =>
    tx.intervention.findMany({ where: { id: { in: selected }, ...active.intervention } }),
  );
  return record;
}
