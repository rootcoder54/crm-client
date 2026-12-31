import { notFound } from "next/navigation";
import ContratClient from "@/components/client/contrat-client";
import { getClientById } from "@/services/client.service";

interface pageProps {
  params: Promise<{ id: string }>;
}
const PageContratClient = async ({ params }: pageProps) => {
  const { id } = await params;
  const client = await getClientById(id);
  if (!client) notFound();
  return <ContratClient contrats={client.contrats} clientId={id} />;
};

export default PageContratClient;
