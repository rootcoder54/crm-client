import "server-only";
import { revalidatePath } from "next/cache";
import { currentActor } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { trashSelection, type ReadSelection, type TrashTarget } from "@/lib/trash-store";

export async function moveToTrash<T extends { id: string }>(
  target: TrashTarget, ids: string[], read: ReadSelection<T>,
) {
  const actor = await currentActor();
  const records = await prisma.$transaction((tx) => trashSelection(tx, actor, target, ids, read));
  revalidatePath("/corbeille");
  return records;
}
