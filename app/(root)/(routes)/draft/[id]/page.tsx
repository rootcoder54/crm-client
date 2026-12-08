import { notFound, redirect } from "next/navigation";
import DraftRequete from "@/components/requete/draft-requete";
import { getRequeteAvecPiecesJointes } from "@/services/requete.service";

export default async function DetailDraft({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getRequeteAvecPiecesJointes(id);
  if (!result) notFound();
  if (result.status !== "draft") redirect(`/requete/detail/${id}`);
  const { piecesJointes, ...requete } = result;
  return <DraftRequete key={id} requeteDraft={requete} piecesJointes={piecesJointes} />;
}
