"use server";
import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createBase(data: {
  societe: string;
  chemin: string;
  convention: string;
  poste: number;
  employe: number;
  date: string;
  commentaire?: string;
  clientId: string;
}) {
  return auditedMutation("CREATE", { entity: "Base", route: "/client/base" }, (tx) => tx.base.create({
    data: {
      societe: data.societe,
      chemin: data.chemin,
      convention: data.convention,
      poste: data.poste,
      employe: data.employe,
      date: new Date(data.date),
      commentaire: data.commentaire,
      client: { connect: { id: data.clientId, ...active.own } }
    }
  }), (result) => result.id);
}

export async function getBaseById(id: string) {
  return prisma.base.findUnique({ where: { id, ...active.withClient } });
}

export async function getBasesByClient(clientId: string) {
  return prisma.base.findMany({ where: { clientId, ...active.withClient } });
}

export async function updateBase(
  id: string,
  data: Partial<Omit<Parameters<typeof createBase>[0], "clientId">>
) {
  return auditedMutation("UPDATE", { entity: "Base", route: "/client/base" }, (tx) => tx.base.update({
    where: { id, ...active.withClient },
    data: formFields(data, ["societe", "chemin", "convention", "poste", "employe", "date", "commentaire"]),
  }), (result) => result.id);
}

export async function deleteBase(id: string) {
  const [record] = await moveToTrash("baseId", [id], (tx, selected) =>
    tx.base.findMany({ where: { id: { in: selected }, ...active.withClient } }),
  );
  return record;
}

export async function deleteBases(ids: string[], clientId: string) {
  if (typeof clientId !== "string" || !clientId) throw new Error("Client requis");
  await moveToTrash("baseId", ids, (tx, selected) =>
    tx.base.findMany({
      where: { id: { in: selected }, ...active.withClient, clientId },
      select: { id: true, societe: true },
    }),
  );
}
