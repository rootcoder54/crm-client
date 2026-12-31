import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before, type TestContext } from "node:test";
import { PrismaClient } from "@prisma/client";
import { active } from "../lib/active-records";
import { legacyAuditMessage } from "../lib/audit-messages";
import { listTrash, previewPurgeSelection, purgeSelection, restoreSelection, trashSelection } from "../lib/trash-store";

const directory = mkdtempSync(join(tmpdir(), "crm-trash-"));
const template = join(directory, "empty.db");
const actor = { userId: "operator", actorUsername: "Essai" };
const date = new Date("2026-12-30T09:00:00Z");

before(() => {
  writeFileSync(template, "", { flag: "wx" });
  execFileSync(process.execPath, [join("node_modules", "prisma", "build", "index.js"), "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: "file:" + template },
  });
});
after(() => rmSync(directory, { recursive: true, force: true }));

async function fixture(t: TestContext) {
  const path = join(directory, t.name + ".db");
  copyFileSync(template, path);
  const db = new PrismaClient({ datasourceUrl: "file:" + path });
  t.after(() => db.$disconnect());
  await db.user.create({ data: { id: actor.userId, username: actor.actorUsername } });
  await db.client.create({ data: {
    id: "client", nomClient: "Entreprise",
    contacts: { create: { nom: "Contact" } },
    contrats: { create: { dateDebut: date, dateFin: date } },
    Facture: { create: ["a", "b"].map((id) => ({
      id, numero: "F-" + id, date, totalTTC: 1500,
      itemFactures: { create: { reference: id, libelle: "Prestation", quantity: 1, unitPrice: 1500, total: 1500 } },
    })) },
    Requete: { create: [
      { id: "draft", sujet: "En préparation" },
      { id: "ticket", sujet: "Assistance", status: "submitted",
        piecesJointes: { create: { id: "file", nom: "test.txt", fichier: Buffer.from("abcd"), taille: 4 } } },
    ] },
  } });
  // The intervention is linked to the client only through the ticket.
  await db.intervention.create({ data: {
    id: "work", numero: "Intervention", requeteId: "ticket", service: "Support",
    intervenant: "Technicien", dateCloture: date,
    items: { create: { date, debut: "09:00", fin: "10:00" } },
    document: { create: ["shared", "private"].map((id) => ({ id, nom: id, fichier: Buffer.from("pdf") })) },
  } });
  await db.intervention.create({ data: {
    numero: "Indépendante", service: "Support", intervenant: "Technicien", dateCloture: date,
    document: { connect: { id: "shared" } },
  } });
  return {
    db,
    preview: (...ids: string[]) => db.$transaction((tx) => previewPurgeSelection(tx, actor, ids)),
    purge: (version: string, ...ids: string[]) => db.$transaction((tx) => purgeSelection(tx, actor, ids, version)),
    list: () => db.$transaction((tx) => listTrash(tx, actor.userId)),
    restore: (...ids: string[]) => db.$transaction((tx) => restoreSelection(tx, actor, ids)),
    trashClient: () => db.$transaction((tx) => trashSelection(tx, actor, "clientId", ["client"],
      (tx, ids) => tx.client.findMany({ where: { id: { in: ids }, ...active.own } }))),
    trashInvoices: (...ids: string[]) => db.$transaction((tx) => trashSelection(tx, actor, "factureId", ids,
      (tx, ids) => tx.facture.findMany({ where: { id: { in: ids }, ...active.withClient } }))),
    trashTicket: () => db.$transaction((tx) => trashSelection(tx, actor, "requeteId", ["ticket"],
      (tx, ids) => tx.requete.findMany({ where: { id: { in: ids }, ...active.requete } }))),
  };
}

test("client and its related records are restored without resurrecting a separate deletion", async (t) => {
  const { db, trashClient, trashInvoices, restore, list } = await fixture(t);
  const original = await db.facture.findUniqueOrThrow({ where: { id: "b" }, include: { itemFactures: true } });
  await trashInvoices("a");
  await trashClient();
  assert.equal(await db.client.count({ where: active.own }), 0);
  assert.equal(await db.contact.count({ where: active.withClient }), 0);
  assert.equal(await db.contrat.count({ where: active.withClient }), 0);
  assert.equal(await db.requete.count({ where: active.requete }), 0);
  assert.equal(await db.itemFacture.count({ where: active.itemFacture }), 0);
  assert.equal(await db.itemIntervention.count({ where: active.itemIntervention }), 0);
  await assert.rejects(trashInvoices("b"));
  const rows = (await list())!.rows;
  assert.equal(rows.length, 2);
  const parent = rows.find((row) => row.type === "Client")!;
  const invoice = rows.find((row) => row.type === "Facture")!;
  assert.match(parent.associations, /1 facture/);
  assert.equal(invoice.parentInTrash, true);
  assert.match((await restore(invoice.id)).error!, /fiche parente/);
  assert.equal((await restore(parent.id)).count, 1);
  assert.equal(await db.contact.count({ where: active.withClient }), 1);
  assert.equal(await db.contrat.count({ where: active.withClient }), 1);
  assert.equal(await db.requete.count({ where: active.requete }), 2);
  assert.equal(await db.itemIntervention.count({ where: active.itemIntervention }), 1);
  assert.deepEqual(await db.facture.findMany({
    where: active.withClient, include: { itemFactures: { where: active.own } },
  }), [original]);
  assert.equal((await list())!.rows[0].parentInTrash, false);
  assert.equal((await restore(invoice.id)).count, 1);
  assert.equal(await db.itemFacture.count({ where: active.itemFacture }), 2);
});

test("tickets preserve attachments and interventions, including shared documents", async (t) => {
  const { db, trashClient, trashTicket, restore, list } = await fixture(t);
  const file = () => db.pieceJointeRequete.findUnique({ where: { id: "file", requete: active.requete } });
  const original = await file();
  assert.ok(original);
  await trashTicket();
  assert.equal(await file(), null);
  assert.equal(await db.itemIntervention.count({ where: active.itemIntervention }), 0);
  assert.deepEqual(await db.document.findMany({ where: active.document, select: { id: true } }), [{ id: "shared" }]);
  assert.equal(await db.requete.count({ where: active.requete }), 1);
  const ticket = (await list())!.rows[0];
  assert.equal(ticket.associations, "1 intervention · 1 fichier");
  assert.equal(ticket.client, "Entreprise");
  assert.equal(ticket.deletedBy, "Essai");
  assert.ok(!JSON.stringify(ticket).includes("test.txt"));
  await trashClient();
  const rows = (await list())!.rows;
  assert.equal((await restore(...rows.map((row) => row.id))).count, 2);
  assert.deepEqual(await file(), original);
  assert.equal(await db.document.count({ where: active.document }), 2);
  assert.equal(await db.itemIntervention.count({ where: active.itemIntervention }), 1);
  assert.equal((await list())!.rows.length, 0);
});

test("batch operations are atomic, deduplicated and audited even after a stale selection", async (t) => {
  const { db, trashInvoices, restore, list } = await fixture(t);
  await assert.rejects(trashInvoices("a", "missing"));
  assert.equal(await db.log.count(), 0);
  assert.equal((await list())!.rows.length, 0);
  await trashInvoices("a", "b", "b");
  const ids = (await list())!.rows.map((row) => row.id);
  assert.equal(ids.length, 2);
  assert.ok((await restore(ids[0], "missing")).error);
  assert.equal(await db.facture.count({ where: active.withClient }), 0);
  assert.equal((await restore(...ids, ids[0])).count, 2);
  assert.ok((await restore(...ids)).error);
  const logs = await db.log.findMany({ where: { entityId: "a" }, orderBy: { timestamp: "asc" } });
  assert.equal(await db.log.count(), 4);
  assert.deepEqual(logs.map((log) => legacyAuditMessage(log)).sort(), [
    "Mise à la corbeille · Facture · F-a", "Restauration · Facture · F-a",
  ]);
});

test("trash and source permissions are rechecked before writing any row", async (t) => {
  const { db, trashInvoices, trashTicket, restore, list } = await fixture(t);
  await trashTicket();
  await trashInvoices("a");
  const ids = (await list())!.rows.map((row) => row.id);
  await db.userRole.create({ data: {
    name: "requete_delete", url: "/requete", accessLevel: 0, userId: actor.userId,
  } });
  assert.deepEqual((await list())!.rows.map((row) => row.type), ["Facture"]);
  assert.ok((await restore(...ids)).error);
  await db.userRole.create({ data: {
    name: "facture", url: "/facture", accessLevel: 1, userId: actor.userId,
  } });
  await assert.rejects(trashInvoices("b"), /autorisée/);
  assert.equal((await list())!.rows.length, 0);
  await db.userRole.deleteMany();
  await db.userRole.create({ data: {
    name: "corbeille", url: "/corbeille", accessLevel: 1, userId: actor.userId,
  } });
  assert.equal((await list())!.canRestore, false);
  assert.ok((await restore(...ids)).error);
  await db.userRole.updateMany({ data: { accessLevel: 0 } });
  assert.equal(await list(), null);
  assert.ok((await restore(...ids)).error);
  assert.equal(await db.trashEntry.count(), 2);
  assert.equal(await db.log.count({ where: { action: "RESTORE" } }), 0);
});

test("a document needs one visible intervention or a parent in the same restore", async (t) => {
  const { db, list, trashTicket, restore } = await fixture(t);
  await db.$transaction((tx) => trashSelection(tx, actor, "documentId", ["private", "shared"],
    (tx, ids) => tx.document.findMany({
      where: { id: { in: ids }, ...active.document }, select: { id: true, nom: true },
    })));
  await trashTicket();
  const rows = (await list())!.rows;
  const shared = rows.find((row) => row.element === "shared")!;
  const linked = rows.find((row) => row.element === "private")!;
  assert.equal(shared.parentInTrash, false);
  assert.equal(linked.parentInTrash, true);
  assert.ok((await restore(linked.id)).error);
  assert.equal((await restore(shared.id)).count, 1);
  assert.equal((await restore(linked.id, rows.find((row) => row.type === "Requête")!.id)).count, 2);
  assert.equal(await db.document.count({ where: active.document }), 2);
});

test("a late autosave cannot change a deleted draft or attach a record to a deleted client", async (t) => {
  const { db, trashClient, list, restore } = await fixture(t);
  await db.$transaction((tx) => trashSelection(tx, actor, "requeteId", ["draft"],
    (tx, ids) => tx.requete.findMany({ where: { id: { in: ids }, ...active.requete } })));
  await assert.rejects(db.requete.upsert({
    where: { id: "draft", status: "draft", ...active.requete },
    update: { sujet: "À ignorer" }, create: { id: "draft", sujet: "À ignorer" },
  }));
  await trashClient();
  await assert.rejects(db.contact.create({
    data: { nom: "Contact tardif", client: { connect: { id: "client", ...active.own } } },
  }));
  const ids = (await list())!.rows.map((row) => row.id);
  assert.equal((await restore(...ids)).count, 2);
  const draft = await db.requete.findUniqueOrThrow({ where: { id: "draft", ...active.requete } });
  assert.equal(draft.sujet, "En préparation");
  assert.equal(draft.status, "draft");
  assert.equal(await db.contact.count(), 1);
});

test("the database rejects trash entries with no target or several targets", async (t) => {
  const { db } = await fixture(t);
  await assert.rejects(db.trashEntry.create({ data: { deletedBy: "Essai" } }));
  await assert.rejects(db.trashEntry.create({ data: {
    deletedBy: "Essai", clientId: "client", factureId: "a",
  } }));
  assert.equal(await db.trashEntry.count(), 0);
});

test("purging a ticket permanently removes private files but preserves shared documents", async (t) => {
  const { db, trashTicket, list, preview, purge, restore } = await fixture(t);
  await trashTicket();
  const id = (await list())!.rows[0].id;
  const plan = (await preview(id)).preview!;
  assert.deepEqual(plan.labels, ["Requête · Assistance"]);
  assert.deepEqual(plan.associated, [
    "1 intervention", "1 ligne d’intervention", "1 document", "1 pièce jointe",
  ]);
  assert.equal(await db.pieceJointeRequete.count(), 1);
  assert.equal((await purge(plan.version, id)).count, 1);
  assert.ok((await restore(id)).error);
  assert.equal(await db.requete.findUnique({ where: { id: "ticket" } }), null);
  assert.equal(await db.pieceJointeRequete.count(), 0);
  assert.equal(await db.itemIntervention.count(), 0);
  assert.equal(await db.intervention.count(), 1);
  assert.deepEqual(await db.document.findMany({ select: { id: true } }), [{ id: "shared" }]);
  assert.equal(await db.client.count(), 1);
  assert.equal(await db.requete.count(), 1);
  const log = await db.log.findFirstOrThrow({ where: { action: "PURGE" } });
  assert.equal(log.entityId, "ticket");
  assert.equal(legacyAuditMessage(log), "Suppression définitive · Requête · Assistance");
});

test("a client purge requires separate trash entries to be selected and counts overlapping children once", async (t) => {
  const { db, trashInvoices, trashTicket, trashClient, list, preview, purge } = await fixture(t);
  await db.intervention.update({ where: { id: "work" }, data: { clientId: "client" } });
  await trashInvoices("a");
  await trashTicket();
  await trashClient();
  const rows = (await list())!.rows;
  const parent = rows.find((row) => row.type === "Client")!.id;
  assert.match((await preview(parent)).error!, /séparément/);
  assert.ok((await purge("", parent)).error);
  assert.equal(await db.trashEntry.count(), 3);
  const ids = rows.map((row) => row.id);
  const plan = (await preview(...ids)).preview!;
  assert.ok(plan.associated.includes("1 intervention"));
  assert.ok(plan.associated.includes("1 facture"));
  assert.ok(plan.associated.includes("2 lignes de facture"));
  assert.equal((await purge(plan.version, parent, ...ids.reverse())).count, 3);
  assert.equal(await db.trashEntry.count(), 0);
  assert.equal(await db.client.count(), 0);
  assert.equal(await db.contact.count(), 0);
  assert.equal(await db.contrat.count(), 0);
  assert.equal(await db.requete.count(), 0);
  assert.equal(await db.facture.count(), 0);
  assert.equal(await db.itemFacture.count(), 0);
  assert.equal(await db.log.count({ where: { action: "PURGE" } }), 3);
  assert.deepEqual(await db.$queryRaw`PRAGMA foreign_key_check`, []);
});

test("a stale preview, restored record or direct business ID never authorizes a purge", async (t) => {
  const { db, trashInvoices, list, preview, purge, restore } = await fixture(t);
  await trashInvoices("a", "b");
  const ids = (await list())!.rows.map((row) => row.id);
  assert.ok((await preview()).error);
  assert.ok((await preview("client")).error);
  const plan = (await preview(...ids)).preview!;
  assert.ok((await purge(plan.version, ids[0])).error);
  assert.ok((await purge(plan.version, "a")).error);
  const line = await db.itemFacture.findFirstOrThrow({ where: { factureId: "a" } });
  await db.itemFacture.update({ where: { id: line.id }, data: { id: "replacement" } });
  assert.ok((await purge(plan.version, ...ids)).error);
  const latest = (await preview(...ids)).preview!;
  assert.equal((await restore(ids[0])).count, 1);
  assert.ok((await purge(latest.version, ...ids)).error);
  assert.equal(await db.facture.count(), 2);
  assert.equal(await db.trashEntry.count(), 1);
  assert.equal(await db.log.count({ where: { action: "PURGE" } }), 0);
});

test("permanent deletion rechecks trash and descendant module permissions after confirmation", async (t) => {
  const { db, trashClient, list, preview, purge } = await fixture(t);
  await trashClient();
  const id = (await list())!.rows[0].id;
  const plan = (await preview(id)).preview!;
  await db.userRole.create({ data: {
    name: "corbeille", url: "/corbeille", accessLevel: 2, userId: actor.userId,
  } });
  assert.equal((await list())!.canRestore, true);
  assert.equal((await list())!.canPurge, false);
  assert.ok((await preview(id)).error);
  assert.ok((await purge(plan.version, id)).error);
  await db.userRole.updateMany({ data: { accessLevel: 3 } });
  assert.equal((await list())!.canPurge, true);
  await db.userRole.create({ data: {
    name: "requete_delete", url: "/requete", accessLevel: 0, userId: actor.userId,
  } });
  assert.ok((await purge(plan.version, id)).error);
  await db.userRole.updateMany({ where: { name: "requete_delete" }, data: { accessLevel: 3 } });
  await db.userRole.create({ data: {
    name: "facture", url: "/facture", accessLevel: 1, userId: actor.userId,
  } });
  assert.ok((await preview(id)).error);
  assert.ok((await purge(plan.version, id)).error);
  assert.equal(await db.client.count(), 1);
  assert.equal(await db.trashEntry.count(), 1);
});

test("a failed audit write rolls back the whole permanent deletion", async (t) => {
  const { db, trashInvoices, list, preview, purge } = await fixture(t);
  await trashInvoices("a", "b");
  const ids = (await list())!.rows.map((row) => row.id);
  const plan = (await preview(...ids)).preview!;
  await db.$executeRaw`CREATE TRIGGER fail_purge BEFORE INSERT ON Log
    WHEN NEW.action = 'PURGE' BEGIN SELECT RAISE(ABORT, 'audit unavailable'); END`;
  await assert.rejects(purge(plan.version, ...ids));
  assert.equal(await db.trashEntry.count(), 2);
  assert.equal(await db.facture.count(), 2);
  assert.equal(await db.itemFacture.count(), 2);
});

test("purging an individual child leaves its parent restorable", async (t) => {
  const { db, trashInvoices, trashClient, list, preview, purge, restore } = await fixture(t);
  await trashInvoices("a");
  await trashClient();
  const rows = (await list())!.rows;
  const parent = rows.find((row) => row.type === "Client")!.id;
  const invoice = rows.find((row) => row.type === "Facture")!.id;
  const plan = (await preview(invoice)).preview!;
  assert.equal((await purge(plan.version, invoice)).count, 1);
  assert.equal((await restore(parent)).count, 1);
  assert.deepEqual(await db.facture.findMany({ select: { id: true } }), [{ id: "b" }]);
  assert.equal(await db.itemFacture.count(), 1);
  assert.equal(await db.requete.count({ where: active.requete }), 2);
});

test("mixed trash entries can be permanently deleted without affecting other data", async (t) => {
  const { db, preview, purge } = await fixture(t);
  await db.base.create({ data: {
    id: "base", clientId: "client", societe: "Entreprise", chemin: "Local", convention: "A",
    poste: 2, employe: 3, date,
  } });
  await db.logiciel.create({ data: {
    id: "software", clientId: "client", nom: "Logiciel", version: "1", versionInterne: "1",
    societe: true, poste: 2, employe: 3, clientServeur: true, type: "A", dateAchat: date, dossier: "Test",
  } });
  await db.video.create({ data: { id: "video", nom: "Vidéo", description: "Test", url: "https://example.org" } });
  await db.article.create({ data: { id: "article", titre: "Article", description: "Test" } });
  await db.trashEntry.createMany({ data: [
    { deletedBy: "Essai", baseId: "base" }, { deletedBy: "Essai", logicielId: "software" },
    { deletedBy: "Essai", videoId: "video" }, { deletedBy: "Essai", articleId: "article" },
  ] });
  const ids = (await db.trashEntry.findMany()).map((row) => row.id);
  const plan = (await preview(...ids)).preview!;
  assert.equal((await purge(plan.version, ...ids)).count, 4);
  assert.equal(await db.base.count() + await db.logiciel.count() + await db.article.count() + await db.video.count(), 0);
  assert.equal(await db.client.count(), 1);
  assert.equal(await db.facture.count(), 2);
  assert.equal(await db.trashEntry.count(), 0);
});
