import { notFound } from "next/navigation";
import DetailRequete from "@/components/requete/detail-requete";
import { getRequeteAvecPiecesJointes } from "@/services/requete.service";

export default async function DetailRequetePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const requete = await getRequeteAvecPiecesJointes(id);
  if (!requete) notFound();
  return (
    <div className="crm-workspace">
      <DetailRequete requete={requete} />
    </div>
  );
}
