import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createLogiciel(data: {
  nom: string;
  version: string;
  versionInterne: string;
  societe: boolean;
  poste: number;
  employe: number;
  clientServeur: boolean;
  type: string;
  dateAchat: Date;
  dossier: string;
  clientId: string;
}) {
  return auditedMutation("CREATE", { entity: "Logiciel", route: "/client/logiciel" }, (tx) => tx.logiciel.create({
    data: {
      ...formFields(data, ["nom", "version", "versionInterne", "societe", "poste", "employe", "clientServeur", "type", "dateAchat", "dossier"]),
      client: { connect: { id: data.clientId, ...active.own } },
    },
  }), (result) => result.id);
}

export async function getLogicielById(id: string) {
  return prisma.logiciel.findUnique({ where: { id, ...active.withClient } });
}

export async function getLogicielsByClient(clientId: string) {
  return prisma.logiciel.findMany({ where: { clientId, ...active.withClient } });
}

export async function updateLogiciel(id: string, data: Partial<Omit<Parameters<typeof createLogiciel>[0], "clientId">>) {
  return auditedMutation("UPDATE", { entity: "Logiciel", route: "/client/logiciel" }, (tx) => tx.logiciel.update({
    where: { id, ...active.withClient },
    data: formFields(data, ["nom", "version", "versionInterne", "societe", "poste", "employe", "clientServeur", "type", "dateAchat", "dossier"]),
  }), (result) => result.id);
}

export async function deleteLogiciel(id: string) {
  const [record] = await moveToTrash("logicielId", [id], (tx, selected) =>
    tx.logiciel.findMany({ where: { id: { in: selected }, ...active.withClient } }),
  );
  return record;
}
