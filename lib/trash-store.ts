import { createHash } from "node:crypto";
import type { Prisma, TrashEntry } from "@prisma/client";
import { z } from "zod";
import { getAuditTitle } from "./audit-messages";
import { evaluatePermission, type PermissionRule } from "./permission-rules";
import { deleteAffected, trashImpact } from "./trash-impact";

const targets = {
  clientId: { entity: "Client", label: "Client", route: "/client" },
  requeteId: { entity: "Requete", label: "Requête", route: "/requete", legacy: "requete_delete" },
  factureId: { entity: "Facture", label: "Facture", route: "/facture" },
  contactId: { entity: "Contact", label: "Contact", route: "/client/contact" },
  contratId: { entity: "Contrat", label: "Contrat", route: "/client/contrat" },
  baseId: { entity: "Base", label: "Base", route: "/client/base" },
  logicielId: { entity: "Logiciel", label: "Logiciel", route: "/client/logiciel" },
  interventionId: { entity: "Intervention", label: "Intervention", route: "/intervention" },
  itemInterventionId: {
    entity: "ItemIntervention", label: "Ligne d’intervention", route: "/requete/intervention",
    permission: "/requete", legacy: "requete_intervention",
  },
  itemFactureId: { entity: "ItemFacture", label: "Ligne de facture", route: "/facture" },
  documentId: { entity: "Document", label: "Document", route: "/document" },
  articleId: { entity: "Article", label: "Article", route: "/article", permission: "/frequents" },
  videoId: { entity: "Video", label: "Vidéo", route: "/video" },
} satisfies Partial<Record<keyof TrashEntry, {
  entity: string; label: string; route: string; permission?: string; legacy?: string;
}>>;

export type TrashTarget = keyof typeof targets;
type Actor = { userId: string; actorUsername: string | null };
type Tx = Prisma.TransactionClient;
const keys = Object.keys(targets) as TrashTarget[];
const idList = z.array(z.string().min(1)).nonempty();

function canManage(rules: PermissionRule[], key: TrashTarget) {
  const target = targets[key];
  const route = "permission" in target ? target.permission : target.route;
  const legacy = "legacy" in target ? target.legacy : undefined;
  return evaluatePermission(rules, route, "read") && evaluatePermission(rules, route, "delete", legacy);
}

async function rulesFor(tx: Tx, userId: string) {
  const user = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: { roles: { select: { name: true, url: true, accessLevel: true } } },
  });
  return user.roles;
}

function logRow(actor: Actor, action: "DELETE" | "RESTORE" | "PURGE", key: TrashTarget, id: string, title: string | null) {
  const { entity, label, route } = targets[key];
  const verb = { DELETE: "Mise à la corbeille", RESTORE: "Restauration", PURGE: "Suppression définitive" }[action];
  return {
    ...actor, action, entity, entityId: id, route,
    details: [verb, label, title].filter(Boolean).join(" · ").slice(0, 500),
  };
}

export type ReadSelection<T> = (tx: Tx, ids: string[]) => Promise<T[]>;

export async function trashSelection<T extends { id: string }>(
  tx: Tx, actor: Actor, key: TrashTarget, ids: string[], read: ReadSelection<T>,
) {
  const selected = [...new Set(idList.parse(ids))];
  if (!canManage(await rulesFor(tx, actor.userId), key)) {
    throw new Error("Suppression non autorisée.");
  }
  const rows = await read(tx, selected);
  if (rows.length !== selected.length) throw new Error("La sélection a changé. Actualisez la liste.");
  const deletedAt = new Date();
  await tx.trashEntry.createMany({
    data: rows.map((row) => ({
      [key]: row.id, deletedAt, deletedBy: actor.actorUsername || "Utilisateur",
    })),
  });
  await tx.log.createMany({
    data: rows.map((row) => logRow(actor, "DELETE", key, row.id, getAuditTitle(targets[key].entity, row))),
  });
  return rows;
}

// Never fetch attachment bytes or document contents to list or restore records.
const parent = { select: { trash: { select: { id: true } } } };
const clientRef = { select: { nomClient: true, ...parent.select } };
const requestRef = { select: { ...parent.select, client: clientRef } };
const interventionRef = {
  select: { ...parent.select, client: clientRef, requete: requestRef },
};
const children = { where: { trash: null } };
const summaries = {
  client: { select: {
    nomClient: true,
    _count: { select: {
      contacts: children, contrats: children, bases: children, logiciels: children,
      interventions: children, Requete: children, Facture: children,
    } },
  } },
  requete: { select: {
    sujet: true, status: true, client: clientRef,
    _count: { select: { Intervention: children, piecesJointes: true } },
  } },
  facture: { select: {
    numero: true, client: clientRef, _count: { select: { itemFactures: children } },
  } },
  contact: { select: { nom: true, client: clientRef } },
  contrat: { select: { type: true, client: clientRef } },
  base: { select: { societe: true, client: clientRef } },
  logiciel: { select: { nom: true, client: clientRef } },
  intervention: { select: {
    numero: true, client: clientRef, requete: requestRef,
    _count: { select: { items: children, document: children } },
  } },
  itemIntervention: { select: { debut: true, fin: true, description: true, Intervention: interventionRef } },
  itemFacture: { select: { libelle: true, facture: { select: { ...parent.select, client: clientRef } } } },
  document: { select: { nom: true, Intervention: interventionRef } },
  article: { select: { titre: true } },
  video: { select: { nom: true } },
} satisfies Prisma.TrashEntryInclude;
type Entry = Prisma.TrashEntryGetPayload<{ include: typeof summaries }>;

function describe(entry: Entry, restoring?: Set<string>) {
  const key = keys.find((field) => entry[field] !== null);
  if (!key) throw new Error("Entrée de corbeille invalide.");
  const target = targets[key];
  const item = entry.itemIntervention;
  const intervention = entry.intervention ?? item?.Intervention;
  const ticket = entry.requete ?? intervention?.requete;
  const invoice = entry.facture ?? entry.itemFacture?.facture;
  const client = entry.base?.client ?? entry.contact?.client ?? entry.contrat?.client ??
    entry.logiciel?.client ?? invoice?.client ?? intervention?.client ?? ticket?.client;
  const row = entry.client ?? entry.requete ?? entry.facture ?? entry.contact ?? entry.contrat ??
    entry.base ?? entry.logiciel ?? entry.intervention ?? entry.itemFacture ??
    entry.document ?? entry.article ?? entry.video;
  const title = item ? item.description?.trim().slice(0, 160) || [item.debut, item.fin].join(" – ")
    : getAuditTitle(target.entity, row);
  const stillHidden = (parent?: { id: string } | null) => !!parent && !restoring?.has(parent.id);
  const parentsHidden = [
    entry.itemFacture?.facture.trash, item?.Intervention?.trash, intervention?.requete?.trash,
    client?.trash, ticket?.client?.trash,
  ].some(stillHidden);
  // For shared documents, one active path is enough to make the document visible.
  const links = entry.document?.Intervention ?? [];
  const documentHidden = links.length > 0 && links.every((link) => [
    link.trash, link.client?.trash, link.requete?.trash, link.requete?.client?.trash,
  ].some(stillHidden));
  return {
    key, title, client: client?.nomClient, parentInTrash: parentsHidden || documentHidden,
    label: entry.requete?.status === "draft" ? "Brouillon" : target.label,
  };
}

function associations(entry: Entry, rules: PermissionRule[]) {
  const labels: string[] = [];
  function add(count: number, label: string, route: string) {
    if (count > 0 && evaluatePermission(rules, route, "read")) {
      labels.push(`${count} ${label}${count > 1 ? "s" : ""}`);
    }
  }
  if (entry.client) {
    const counts = entry.client._count;
    add(counts.Requete, "requête", "/requete");
    add(counts.Facture, "facture", "/facture");
    add(counts.contacts, "contact", "/client/contact");
    add(counts.contrats, "contrat", "/client/contrat");
    add(counts.interventions, "intervention", "/intervention");
    add(counts.bases, "base", "/client/base");
    add(counts.logiciels, "logiciel", "/client/logiciel");
  }
  if (entry.requete) {
    const counts = entry.requete._count;
    add(counts.Intervention, "intervention", "/requete");
    add(counts.piecesJointes, "fichier", "/requete");
  }
  if (entry.facture) add(entry.facture._count.itemFactures, "ligne", "/facture");
  if (entry.intervention) {
    add(entry.intervention._count.items, "ligne", "/intervention");
    add(entry.intervention._count.document, "document", "/document");
  }
  return labels.join(" · ");
}

export async function listTrash(tx: Tx, userId: string) {
  const rules = await rulesFor(tx, userId);
  if (!evaluatePermission(rules, "/corbeille", "read")) return null;
  const allowed = keys.filter((key) => canManage(rules, key));
  const entries = await tx.trashEntry.findMany({
    where: { OR: allowed.map((key) => ({ [key]: { not: null } })) },
    orderBy: [{ deletedAt: "desc" }, { id: "asc" }],
    include: summaries,
  });
  return {
    canRestore: evaluatePermission(rules, "/corbeille", "update"),
    canPurge: evaluatePermission(rules, "/corbeille", "delete"),
    rows: entries.map((entry) => {
      const info = describe(entry);
      return {
        id: entry.id,
        element: info.title || info.label + " sans titre",
        type: info.label,
        client: evaluatePermission(rules, "/client", "read") ? info.client || "" : "",
        associations: associations(entry, rules),
        deletedAt: entry.deletedAt.toISOString(),
        deletedBy: entry.deletedBy,
        parentInTrash: info.parentInTrash,
      };
    }),
  };
}

export async function restoreSelection(tx: Tx, actor: Actor, ids: string[]) {
  const selected = new Set(idList.parse(ids));
  const rules = await rulesFor(tx, actor.userId);
  const denied = "Vous n’avez pas les droits pour restaurer cette sélection.";
  if (!evaluatePermission(rules, "/corbeille", "update")) return { error: denied };
  const where = { id: { in: [...selected] } };
  const entries = await tx.trashEntry.findMany({ where, include: summaries });
  const conflict = "La corbeille a changé. Actualisez la liste.";
  if (entries.length !== selected.size) return { error: conflict };
  const logs = [];
  for (const entry of entries) {
    const { key, title, parentInTrash } = describe(entry, selected);
    if (!canManage(rules, key)) return { error: denied };
    if (parentInTrash) {
      return { error: "Restaurez d’abord la fiche parente ou sélectionnez-la avec cet élément." };
    }
    logs.push(logRow(actor, "RESTORE", key, entry[key]!, title));
  }
  const { count } = await tx.trashEntry.deleteMany({ where });
  if (count !== entries.length) throw new Error(conflict);
  await tx.log.createMany({ data: logs });
  return { count };
}

const changed = "La sélection ou ses éléments associés ont changé. Actualisez la liste et vérifiez la sélection.";

async function planPurge(tx: Tx, actor: Actor, ids: string[]) {
  const parsed = idList.safeParse(ids);
  if (!parsed.success) return { error: "Sélectionnez au moins une fiche dans la corbeille." };
  const selected = [...new Set(parsed.data)].sort();
  const rules = await rulesFor(tx, actor.userId);
  const denied = "Vous n’avez pas les droits pour supprimer définitivement ces fiches et leurs éléments associés.";
  if (!evaluatePermission(rules, "/corbeille", "delete")) return { error: denied };
  const entries = await tx.trashEntry.findMany({
    where: { id: { in: selected } }, include: summaries, orderBy: { id: "asc" },
  });
  if (entries.length !== selected.length) return { error: changed };

  const records = entries.map((entry) => {
    const { key, label, title } = describe(entry);
    return { key, label, title, id: entry[key]! };
  });
  if (records.some(({ key }) => !canManage(rules, key))) return { error: denied };
  const { affected, files, missingSelection } = await trashImpact(tx, entries);
  const associated: string[] = [];
  for (const key of keys) {
    const count = affected[key].length - records.filter((record) => record.key === key).length;
    if (!count) continue;
    if (!canManage(rules, key)) return { error: denied };
    const label = targets[key].label.toLocaleLowerCase("fr");
    associated.push(`${count} ${count > 1 ? label.replace(/^([^ ]+)/, "$1s") : label}`);
  }
  if (missingSelection) {
    return { error: "Des éléments associés sont déjà dans la corbeille séparément. Sélectionnez-les aussi ou supprimez-les définitivement en premier." };
  }
  if (files.length) associated.push(`${files.length} pièce${files.length > 1 ? "s jointes" : " jointe"}`);

  // Bind the confirmation to these exact trash entries and dependencies, even if counts stay the same.
  const version = createHash("sha256")
    .update(JSON.stringify([actor.userId, selected, records, affected, files])).digest("hex");
  const labels = records.map(({ label, title }) => `${label} · ${title || "Sans titre"}`);
  return { selected, records, affected, preview: { version, labels, associated } };
}

export async function previewPurgeSelection(tx: Tx, actor: Actor, ids: string[]) {
  const plan = await planPurge(tx, actor, ids);
  return plan.preview ? { preview: plan.preview } : { error: plan.error };
}

export async function purgeSelection(tx: Tx, actor: Actor, ids: string[], version: string) {
  const plan = await planPurge(tx, actor, ids);
  if (!plan.preview) return { error: plan.error };
  if (plan.preview.version !== version) return { error: changed };

  // Restrict foreign keys protect all other trash entries. Any failure rolls back the whole selection.
  const { count } = await tx.trashEntry.deleteMany({ where: { id: { in: plan.selected } } });
  if (count !== plan.selected.length) throw new Error(changed);
  await deleteAffected(tx, plan.affected);
  await tx.log.createMany({
    data: plan.records.map(({ key, id, title }) => logRow(actor, "PURGE", key, id, title)),
  });
  return { count };
}
