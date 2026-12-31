"use server";
import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createContact(data: {
  nom: string;
  telephone?: string;
  email?: string;
  poste?: string;
  clientId: string;
}) {
  return auditedMutation("CREATE", { entity: "Contact", route: "/client/contact" }, (tx) => tx.contact.create({
    data: {
      ...formFields(data, ["nom", "telephone", "email", "poste"]),
      client: { connect: { id: data.clientId, ...active.own } },
    },
  }), (result) => result.id);
}

export async function getContactById(id: string) {
  return prisma.contact.findUnique({ where: { id, ...active.withClient } });
}

export async function getContactsByClient(clientId: string) {
  return prisma.contact.findMany({ where: { clientId, ...active.withClient } });
}

export async function updateContact(
  id: string,
  data: Partial<{
    nom: string;
    telephone: string;
    email: string;
    poste: string;
  }>
) {
  return auditedMutation("UPDATE", { entity: "Contact", route: "/client/contact" }, (tx) => tx.contact.update({
    where: { id, ...active.withClient },
    data: formFields(data, ["nom", "telephone", "email", "poste"]),
  }), (result) => result.id);
}

export async function deleteContact(id: string) {
  const [record] = await moveToTrash("contactId", [id], (tx, selected) =>
    tx.contact.findMany({ where: { id: { in: selected }, ...active.withClient } }),
  );
  return record;
}
