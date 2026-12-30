"use server";
import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createArticle(data: {
  titre: string;
  description: string;
  contenu?: string;
}) {
  return auditedMutation("CREATE", { entity: "Article", route: "/article" }, (tx) => tx.article.create({
    data: {
      ...formFields(data, ["titre", "description", "contenu"]),
    },
  }), (result) => result.id);
}

export async function getArticleById(id: string) {
  return prisma.article.findUnique({ where: { id, ...active.own } });
}

export async function getAllArticles() {
  return prisma.article.findMany({ where: active.own });
}

export async function updateArticle(
  id: string,
  data: Partial<Parameters<typeof createArticle>[0]>
) {
  return auditedMutation("UPDATE", { entity: "Article", route: "/article" }, (tx) => tx.article.update({
    where: { id, ...active.own },
    data: formFields(data, ["titre", "description", "contenu"]),
  }), (result) => result.id);
}

export async function deleteArticle(id: string) {
  const [record] = await moveToTrash("articleId", [id], (tx, selected) =>
    tx.article.findMany({ where: { id: { in: selected }, ...active.own } }),
  );
  return record;
}

export async function deleteArticles(ids: string[]) {
  await moveToTrash("articleId", ids, (tx, selected) =>
    tx.article.findMany({
      where: { id: { in: selected }, ...active.own },
      select: { id: true, titre: true },
    }),
  );
}
