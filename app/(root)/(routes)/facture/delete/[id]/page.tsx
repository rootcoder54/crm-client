import { notFound } from "next/navigation";
import MoveToTrashDialog from "@/components/crm/move-to-trash-dialog";
import { deleteFacture, getFactureById } from "@/services/facture.service";

export default async function DeletePage({ params }: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const facture = await getFactureById(id);
  if (!facture) notFound();

  return (
    <MoveToTrashDialog
      title={facture.numero}
      returnUrl="/facture"
      action={deleteFacture.bind(null, id)}
    />
  );
}
