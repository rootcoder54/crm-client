import { notFound } from "next/navigation";
import MoveToTrashDialog from "@/components/crm/move-to-trash-dialog";
import { deleteBase, getBaseById } from "@/services/base.service";

export default async function DeletePage({ params }: {
  params: Promise<{ id: string; baseId: string }>;
}) {
  const { id, baseId } = await params;
  const base = await getBaseById(baseId);
  if (!base || base.clientId !== id) notFound();

  return (
    <MoveToTrashDialog
      title={base.societe}
      returnUrl={`/client/base/${id}`}
      action={deleteBase.bind(null, baseId)}
    />
  );
}
