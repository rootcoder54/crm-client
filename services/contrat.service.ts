"use server";

import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createContrat(data: {
  dateDebut: Date;
  dateFin: Date;
  type?: string;
  reconduction?: string;
  clientId: string;
}) {
  return auditedMutation("CREATE", { entity: "Contrat", route: "/client/contrat" }, (tx) => tx.contrat.create({
    data: {
      ...formFields(data, ["dateDebut", "dateFin", "type", "reconduction"]),
      client: { connect: { id: data.clientId, ...active.own } },
    },
  }), (result) => result.id);
}

export async function getContratById(id: string) {
  return prisma.contrat.findUnique({ where: { id, ...active.withClient } });
}

export async function getContratsByClient(clientId: string) {
  return prisma.contrat.findMany({ where: { clientId, ...active.withClient } });
}

export async function updateContrat(
  id: string,
  data: Partial<{
    dateDebut: Date;
    dateFin: Date;
    type: string;
    reconduction: string;
  }>
) {
  return auditedMutation("UPDATE", { entity: "Contrat", route: "/client/contrat" }, (tx) => tx.contrat.update({
    where: { id, ...active.withClient },
    data: formFields(data, ["dateDebut", "dateFin", "type", "reconduction"]),
  }), (result) => result.id);
}

export async function deleteContrat(id: string) {
  const [record] = await moveToTrash("contratId", [id], (tx, selected) =>
    tx.contrat.findMany({ where: { id: { in: selected }, ...active.withClient } }),
  );
  return record;
}
