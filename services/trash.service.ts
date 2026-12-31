"use server";

import { revalidatePath } from "next/cache";
import { currentActor } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { listTrash, restoreSelection } from "@/lib/trash-store";

export async function getTrash() {
  const { userId } = await currentActor();
  return prisma.$transaction((tx) => listTrash(tx, userId));
}

export async function restoreTrash(ids: string[]) {
  const actor = await currentActor();
  const result = await prisma.$transaction((tx) => restoreSelection(tx, actor, ids));
  if (result.count) revalidatePath("/corbeille");
  return result;
}
