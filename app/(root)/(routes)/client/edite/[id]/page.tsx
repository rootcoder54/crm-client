import { notFound } from "next/navigation";
import EditeClient from "@/components/client/edite-client";
import { getClientById } from "@/services/client.service";

interface EditeClientProps {
  params: Promise<{ id: string }>;
}
const EditeClientPage = async ({ params }: EditeClientProps) => {
  const { id } = await params;
  const client = await getClientById(id);
  if (!client) notFound();
  return (
    <div>
      <EditeClient client={client} />
    </div>
  );
};

export default EditeClientPage;
