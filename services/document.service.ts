import { prisma } from "@/lib/db";
import { active } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";

export async function getDocumentById(id: string) {
  return prisma.document.findUnique({ where: { id, ...active.document } });
}

export async function getAllDocuments() {
  return prisma.document.findMany({ where: active.document });
}

export async function deleteDocument(id: string) {
  const [record] = await moveToTrash("documentId", [id], (tx, selected) =>
    tx.document.findMany({ where: { id: { in: selected }, ...active.document } }),
  );
  return record;
}
