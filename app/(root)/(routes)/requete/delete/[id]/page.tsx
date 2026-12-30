import { notFound } from "next/navigation";
import MoveToTrashDialog from "@/components/crm/move-to-trash-dialog";
import { deleteRequete, getRequeteById } from "@/services/requete.service";
import { requirePermission } from "@/lib/permissions";

export default async function DeletePage({ params }: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("/requete", "delete", "requete_delete");
  const { id } = await params;
  const requete = await getRequeteById(id);
  if (!requete) notFound();

  return (
    <MoveToTrashDialog
      title={requete.sujet || "Requête sans sujet"}
      returnUrl="/requete"
      action={deleteRequete.bind(null, id)}
    />
  );
}
