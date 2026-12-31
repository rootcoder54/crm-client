import { getAllClients } from "@/services/client.service";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const clients = await getAllClients();

    const listes = clients
      .map(({ Requete, _count, ...client }) => {
        // La date mémorisée sur le client peut correspondre à une requête supprimée.
        const lastRequest = Requete[0]?.dateDebut ?? null;
        return {
          ...client,
          dateLastVisite: lastRequest,
          derniereRequete: lastRequest ? format(lastRequest, "dd MMM yyyy", { locale: fr }) : null,
          activite: client.activite || "Pas d'activité",
          Requete: _count.Requete ? `${_count.Requete} requête(s)` : null,
        };
      })
      .sort((a, b) => (b.dateLastVisite?.getTime() ?? 0) - (a.dateLastVisite?.getTime() ?? 0));

    return NextResponse.json(listes);
  } catch (error) {
    return new NextResponse(`Internal Error :${error}`, { status: 500 });
  }
}
