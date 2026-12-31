"use client";
import { usePermission } from "@/hooks/use-permission";
import { deleteRequetes } from "@/services/requete.service";
import { Client, Requete } from "@prisma/client";
import { AlertCircleIcon, FileBox } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetcher } from "@/lib/fetcher";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DataTable } from "@/components/datatables";
import { LoaderOne } from "@/components/ui/loader";
import Link from "next/link";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";

interface RequeteWithClient extends Requete {
  client?: Client | null;
}

const PageRequete = () => {
  const queryClient = useQueryClient();
  const canDelete = usePermission("/requete", "delete", "requete_delete");
  const {
    refetch,
    isError,
    isPending,
    data: requetes
  } = useQuery<RequeteWithClient[]>({
    queryKey: ["requeteDraft"],
    queryFn: () => fetcher(`/api/requete/draft`)
  });

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center w-full justify-center text-center">
        <LoaderOne />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="m-4">
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle> Erreur de donnée </AlertTitle>
          <AlertDescription>
            <p>Une erreur est survenue lors du chargement des requêtes.</p>
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  const listes =
    requetes.map((requete) => ({
      ...requete,
      client: requete.client?.nomClient || "Pas de client",
      sujet: requete.sujet || "Aucun objet",
      type: requete.type || "----",
      demandeur: requete.demandeur || "Pas de demandeur"
    })) || [];

  return (
    <div className="crm-workspace">
      <div className="crm-panel crm-table-panel">
        <DataTable
          emptyState={{
            icon: "drafts",
            title: "Aucune requête en brouillon",
            description:
              "Les requêtes commencées et non finalisées apparaîtront ici. Vous pourrez les reprendre à tout moment."
          }}
          chemins={[
            { title: "Requête", url: "/requete" },
            { title: "Requête Brouillon", url: "/draft" }
          ]}
          headerEmpty={[{ nom: "Sujet" }, { nom: "Type" }, { nom: "Demandeur" }, { nom: "Client" }]}
          titre="Liste des Requêtes Brouillons"
          selectAction={[
            {
              label: "Voir",
              icon: <FileBox />,
              url: (rowId) => `/draft/${rowId}`,
              variantbtn: "blue"
            },
            {
              label: "Supprimer",
              icon: <AlertCircleIcon />,
              url: (rowId) => `/draft/${rowId}/delete`,
              variantbtn: "danger",
              hide: !canDelete,
              multiple: {
                description: "Les brouillons sélectionnés et leurs pièces jointes seront déplacés dans la corbeille.",
                run: async (ids) => {
                  await deleteRequetes(ids, { status: "draft" });
                  await Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: ["draft-count"] })]);
                },
              },
            }
          ]}
          data={listes}
          dateChose="dateDebut"
          dateChoseTitle="Filter par Date"
          columnStyles={{
            sujet: (value, row) => (
              <Link
                href={`/draft/${row.id}`}
                className="font-medium hover:underline"
              >
                {row.sujet && row.sujet.length > 30 ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>{row.sujet.slice(0, 30) + "..."}</span>
                    </TooltipTrigger>
                    <TooltipContent className="w-[560px] p-4" side="bottom">
                      <p>{value as string}</p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <span>{value as string}</span>
                )}
              </Link>
            ),
            type: (value) => (
              <span className="uppercase">{value as string}</span>
            )
          }}
          hideList={[
            "createdAt",
            "updatedAt",
            "dateCloture",
            "Intervention",
            "logiciel",
            "observation",
            "clientId",
            "dateDebut",
            "description",
            "isTacheClient",
            "etat",
            "status",
            "technicien"
          ]}
          searchId="sujet"
          searchPlaceholder="Rechercher un sujet..."
          exportName="liste_requetes"
          storageKey="requete-draft-datatable"
        />
      </div>
    </div>
  );
};

export default PageRequete;
