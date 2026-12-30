"use server";
import { prisma } from "@/lib/db";
import { active, formFields } from "@/lib/active-records";
import { moveToTrash } from "@/lib/trash";
import { auditedMutation } from "@/lib/audit";

export async function createVideo(data: {
  nom: string;
  detail?: string;
  url: string;
  description: string;
}) {
  return auditedMutation("CREATE", { entity: "Video", route: "/video" }, (tx) => tx.video.create({
    data: {
      ...formFields(data, ["nom", "detail", "url", "description"]),
    },
  }), (result) => result.id);
}

export async function getVideoById(id: string) {
  return prisma.video.findUnique({ where: { id, ...active.own } });
}

export async function getAllVideos() {
  return prisma.video.findMany({
    where: active.own,
    orderBy: { createdAt: "desc" },
  });
}

export async function updateVideo(
  id: string,
  data: Partial<Parameters<typeof createVideo>[0]>
) {
  return auditedMutation("UPDATE", { entity: "Video", route: "/video" }, (tx) => tx.video.update({
    where: { id, ...active.own },
    data: formFields(data, ["nom", "detail", "url", "description"]),
  }), (result) => result.id);
}

export async function deleteVideo(id: string) {
  const [record] = await moveToTrash("videoId", [id], (tx, selected) =>
    tx.video.findMany({ where: { id: { in: selected }, ...active.own } }),
  );
  return record;
}

export async function deleteVideos(ids: string[]) {
  await moveToTrash("videoId", ids, (tx, selected) =>
    tx.video.findMany({
      where: { id: { in: selected }, ...active.own },
      select: { id: true, nom: true },
    }),
  );
}
