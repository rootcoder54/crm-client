import { notFound } from "next/navigation";
import MoveToTrashDialog from "@/components/crm/move-to-trash-dialog";
import { deleteClient, getClientById } from "@/services/client.service";

export default async function DeletePage({ params }: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await getClientById(id);
  if (!client) notFound();

  return (
    <MoveToTrashDialog
      title={client.nomClient}
      returnUrl="/client"
      action={deleteClient.bind(null, id)}
    />
  );
}
