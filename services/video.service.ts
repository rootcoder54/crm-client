"use server";
import { prisma } from "@/lib/db";
import { auditedMutation, auditedSelectionDelete } from "@/lib/audit";
import { requirePermission } from "@/lib/permissions";

export async function createVideo(data: {
  nom: string;
  detail?: string;
  url: string;
  description: string;
}) {
  return auditedMutation("CREATE", { entity: "Video", route: "/video" }, (tx) => tx.video.create({ data }), (result) => result.id);
}

export async function getVideoById(id: string) {
  return prisma.video.findUnique({ where: { id } });
}

export async function getAllVideos() {
  return prisma.video.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function updateVideo(
  id: string,
  data: Partial<Omit<Parameters<typeof createVideo>[0], "nom">>
) {
  return auditedMutation("UPDATE", { entity: "Video", route: "/video" }, (tx) => tx.video.update({ where: { id }, data }), (result) => result.id);
}

export async function deleteVideo(id: string) {
  await requirePermission("/video", "delete");
  return auditedMutation("DELETE", { entity: "Video", route: "/video" }, (tx) => tx.video.delete({ where: { id } }), (result) => result.id);
}

export async function deleteVideos(ids: string[]) {
  const meta = { entity: "Video", route: "/video" };
  await auditedSelectionDelete(ids, meta, (tx, selected) => {
    const where = { id: { in: selected } };
    return {
      records: tx.video.findMany({ where, select: { id: true, nom: true } }),
      remove: tx.video.deleteMany({ where }),
    };
  });
}
