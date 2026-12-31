"use server";

import { prisma } from "@/lib/db";
import { active } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createClient(data: {
  nomClient: string;
  sigle?: string;
  adresse?: string;
  telephone?: string;
  activite?: string;
  numero?: string;
  dateInscription?: string;
}) {
  return auditedMutation("CREATE", { entity: "Client", route: "/client" }, (tx) => tx.client.create({
    data: {
      nomClient: data.nomClient,
      sigle: data.sigle,
      adresse: data.adresse,
      telephone: data.telephone,
      activite: data.activite,
      numero: data.numero,
      dateInscription: data.dateInscription
        ? new Date(data.dateInscription)
        : undefined
    }
  }), (result) => result.id);
}

export async function getClientById(id: string) {
  return prisma.client.findUnique({
    where: { id, ...active.own },
    include: {
      contacts: { where: active.own },
      contrats: { where: active.own },
      interventions: { where: active.intervention },
      logiciels: { where: active.own },
      Facture: { where: active.own },
      bases: { where: active.own }
    }
  });
}

export async function getAllClients() {
  return prisma.client.findMany({
    where: active.own,
    include: {
      _count: { select: { Requete: { where: active.own } } },
      Requete: {
        where: { ...active.own, status: "submitted", dateDebut: { not: null } },
        select: { dateDebut: true },
        orderBy: { dateDebut: "desc" },
        take: 1,
      },
    }
  });
}

export async function updateClient(
  id: string,
  data: Partial<Omit<Parameters<typeof createClient>[0], "nomClient">>
) {
  return auditedMutation("UPDATE", { entity: "Client", route: "/client" }, (tx) => tx.client.update({
    where: { id, ...active.own },
    data: {
      sigle: data.sigle,
      adresse: data.adresse,
      telephone: data.telephone,
      activite: data.activite,
      numero: data.numero,
      dateInscription: data.dateInscription
        ? new Date(data.dateInscription)
        : undefined
    }
  }), (result) => result.id);
}

export async function lastVisite(id: string, date: Date | null) {
  return prisma.client.update({
    where: { id, ...active.own },
    data: {
      dateLastVisite: date
    }
  });
}

export async function deleteClient(id: string) {
  const [record] = await moveToTrash("clientId", [id], (tx, selected) =>
    tx.client.findMany({ where: { id: { in: selected }, ...active.own } }),
  );
  return record;
}

export async function deleteClients(ids: string[]) {
  await moveToTrash("clientId", ids, (tx, selected) =>
    tx.client.findMany({
      where: { id: { in: selected }, ...active.own },
      select: { id: true, nomClient: true },
    }),
  );
}
