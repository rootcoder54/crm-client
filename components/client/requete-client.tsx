"use client";
import { usePermission } from "@/hooks/use-permission";
import { deleteRequetes } from "@/services/requete.service";
import { Requete } from "@prisma/client";
import {
  CalendarCheck2,
  FileArchive,
  Plus,
  SquarePen,
  Trash,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/fetcher";
import { DataTable } from "@/components/datatables";
import { LoaderOne } from "../ui/loader";

export const RequeteClient = ({ id }: { id: string }) => {
  const canDelete = usePermission("/requete", "delete", "requete_delete");
  const { data: requetes, refetch } = useQuery<Requete[]>({
    queryKey: ["requete-client", id],
    queryFn: () => fetcher(`/api/client/requete/${id}`),
  });
  if (!requetes) {
    return (
      <div className="h-24 flex items-center w-full justify-center text-center">
        <LoaderOne />
      </div>
    );
  }
  return (
    <DataTable
      emptyState={{
        icon: "requests",
        title: "Aucune requête pour ce client",
        description:
          "Les demandes associées à ce client apparaîtront ici pour en suivre le traitement.",
      }}
      chemins={[
        { title: "Client", url: "/client" },
        { title: "Details", url: "/client/detail/" + id },
        { title: "Listes", url: "#" },
      ]}
      action={[
        {
          label: "Nouvelle Requête",
          icon: <Plus />,
          url: "/requete/add",
          variantbtn: "secondary",
        },
      ]}
      selectAction={[
        {
          label: "Interventions",
          icon: <FileArchive />,
          url: (rowId) => `/requete/intervention/${rowId}`,
          variantbtn: "blue",
        },
        {
          label: "Clôture",
          icon: <CalendarCheck2 />,
          url: (rowId) => `/requete/cloture/${rowId}`,
          variantbtn: "gray",
          hide: (row) => !!row.dateCloture,
        },
        {
          label: "Editer",
          icon: <SquarePen />,
          url: (rowId) => `/requete/edite/${rowId}`,
          variantbtn: "outline",
        },
        {
          label: "Supprimer",
          icon: <Trash />,
          url: (rowId) => `/requete/delete/${rowId}`,
          variantbtn: "danger",
          hide: !canDelete,
          multiple: {
            description: "Les requêtes sélectionnées, leurs interventions et leurs pièces jointes seront déplacées dans la corbeille.",
            run: async (ids) => {
              await deleteRequetes(ids, { clientId: id });
              await refetch();
            },
          },
        },
      ]}
      data={requetes}
      hideList={[
        "createdAt",
        "updatedAt",
        "client",
        "dateCloture",
        "Intervention",
        "dateDebut",
        "logiciel",
        "observation",
        "clientId",
        "isTacheClient",
      ]}
      searchId="sujet"
      searchPlaceholder="Rechercher une requête"
      storageKey="req-datatable"
    />
  );
};
