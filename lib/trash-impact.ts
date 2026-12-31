import type { Prisma, TrashEntry } from "@prisma/client";
import type { TrashTarget } from "./trash-store";

type Tx = Prisma.TransactionClient;
type Affected = Record<TrashTarget, string[]>;
const select = { id: true, trash: { select: { id: true } } };

// Follow both paths to an intervention. Fetch only identifiers, never file contents.
export async function trashImpact(tx: Tx, entries: TrashEntry[]) {
  const selected = new Set(entries.map((entry) => entry.id));
  let missingSelection = false;
  function collect(key: TrashTarget, children: { id: string; trash: { id: string } | null }[] = []) {
    const ids = new Set<string>();
    for (const entry of entries) {
      const id = entry[key];
      if (id) ids.add(id);
    }
    for (const child of children) {
      // Never silently erase a separate entry, even if a database cascade would do so.
      if (child.trash && !selected.has(child.trash.id)) missingSelection = true;
      ids.add(child.id);
    }
    return [...ids].sort();
  }

  const clients = collect("clientId");
  const byClient = { where: { clientId: { in: clients } }, select };
  const tickets = collect("requeteId", clients.length ? await tx.requete.findMany(byClient) : []);
  const invoices = collect("factureId", clients.length ? await tx.facture.findMany(byClient) : []);
  const interventions = collect("interventionId", clients.length || tickets.length
    ? await tx.intervention.findMany({
      where: { OR: [{ clientId: { in: clients } }, { requeteId: { in: tickets } }] }, select,
    }) : []);
  const files = tickets.length ? await tx.pieceJointeRequete.findMany({
    where: { requeteId: { in: tickets } }, select: { id: true }, orderBy: { id: "asc" },
  }) : [];

  const affected: Affected = {
    clientId: clients, requeteId: tickets, factureId: invoices, interventionId: interventions,
    contactId: collect("contactId", clients.length ? await tx.contact.findMany(byClient) : []),
    contratId: collect("contratId", clients.length ? await tx.contrat.findMany(byClient) : []),
    baseId: collect("baseId", clients.length ? await tx.base.findMany(byClient) : []),
    logicielId: collect("logicielId", clients.length ? await tx.logiciel.findMany(byClient) : []),
    itemFactureId: collect("itemFactureId", invoices.length ? await tx.itemFacture.findMany({
      where: { factureId: { in: invoices } }, select,
    }) : []),
    itemInterventionId: collect("itemInterventionId", interventions.length ? await tx.itemIntervention.findMany({
      where: { interventionId: { in: interventions } }, select,
    }) : []),
    // The join table cascades but the document itself does not. Keep shared and unrelated files.
    documentId: collect("documentId", interventions.length ? await tx.document.findMany({
      where: { Intervention: { some: {}, every: { id: { in: interventions } } } }, select,
    }) : []),
    articleId: collect("articleId"),
    videoId: collect("videoId"),
  };
  return { affected, files, missingSelection };
}

export async function deleteAffected(tx: Tx, affected: Affected) {
  // Remove children first so overlapping roots cannot change any subsequent count.
  // PieceJointeRequete rows and document links are removed by their foreign keys.
  const remove = {
    itemFactureId: (where) => tx.itemFacture.deleteMany({ where }),
    itemInterventionId: (where) => tx.itemIntervention.deleteMany({ where }),
    documentId: (where) => tx.document.deleteMany({ where }),
    interventionId: (where) => tx.intervention.deleteMany({ where }),
    requeteId: (where) => tx.requete.deleteMany({ where }),
    factureId: (where) => tx.facture.deleteMany({ where }),
    contactId: (where) => tx.contact.deleteMany({ where }),
    contratId: (where) => tx.contrat.deleteMany({ where }),
    baseId: (where) => tx.base.deleteMany({ where }),
    logicielId: (where) => tx.logiciel.deleteMany({ where }),
    clientId: (where) => tx.client.deleteMany({ where }),
    articleId: (where) => tx.article.deleteMany({ where }),
    videoId: (where) => tx.video.deleteMany({ where }),
  } satisfies Record<TrashTarget, (where: { id: { in: string[] } }) => Promise<{ count: number }>>;
  for (const key of Object.keys(remove) as TrashTarget[]) {
    const ids = affected[key];
    if (!ids.length) continue;
    const { count } = await remove[key]({ id: { in: ids } });
    if (count !== ids.length) throw new Error("Les éléments associés ont changé.");
  }
}
