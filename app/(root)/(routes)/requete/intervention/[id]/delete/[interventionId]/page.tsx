import { notFound } from "next/navigation";
import MoveToTrashDialog from "@/components/crm/move-to-trash-dialog";
import { deleteItemIntervention, getItemInterventionById } from "@/services/itemIntervention.service";
import { getInterventionById } from "@/services/intervention.service";

export default async function DeletePage({ params }: {
  params: Promise<{ id: string; interventionId: string }>;
}) {
  const { id, interventionId } = await params;
  const item = await getItemInterventionById(interventionId);
  if (!item?.interventionId) notFound();
  const intervention = await getInterventionById(item.interventionId);
  if (intervention?.requeteId !== id) notFound();

  return (
    <MoveToTrashDialog
      title={item.description || `${item.debut} – ${item.fin}`}
      returnUrl={`/requete/detail/${id}`}
      action={deleteItemIntervention.bind(null, interventionId)}
    />
  );
}
