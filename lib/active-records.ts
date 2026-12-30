import type { Prisma } from "@prisma/client";

// A child is hidden as long as it or any of its parents is in the trash.
// Keeping these predicates separate preserves independent deletions on restore.
const own = { trash: null };
const withClient = { ...own, client: own };
const optionalClient = { OR: [{ clientId: null }, { client: own }] };
const requete = { ...own, AND: [optionalClient] } satisfies Prisma.RequeteWhereInput;
const intervention = {
  ...own,
  AND: [optionalClient, { OR: [{ requeteId: null }, { requete }] }],
} satisfies Prisma.InterventionWhereInput;

export const active = {
  own,
  withClient,
  requete,
  intervention,
  itemFacture: { ...own, facture: withClient },
  itemIntervention: {
    ...own,
    OR: [{ interventionId: null }, { Intervention: intervention }],
  } satisfies Prisma.ItemInterventionWhereInput,
  // A shared document stays available through its other active interventions.
  document: {
    ...own,
    OR: [{ Intervention: { none: {} } }, { Intervention: { some: intervention } }],
  } satisfies Prisma.DocumentWhereInput,
};

// Server actions receive untrusted objects. A form must never be able to write
// trash entries (or other relations) through a nested Prisma mutation.
export function formFields<T extends object, K extends keyof T>(data: T, keys: K[]) {
  const values = {} as Pick<T, K>;
  for (const key of keys) values[key] = data[key];
  return values;
}
