"use client";
import { useRouter } from "next/navigation";
import { usePermission } from "@/hooks/use-permission";
import { deleteItemsIntervention } from "@/services/itemIntervention.service";
import { Intervention, ItemIntervention, Requete } from "@prisma/client";
import { DataTable } from "../datatables";
import { Plus, Trash } from "lucide-react";

const InterventionRequete = ({
  requete,
  items
}: {
  requete: Requete & { Intervention: Intervention[] };
  items: ItemIntervention[];
}) => {
  const router = useRouter();
  const canDeleteItems = usePermission("/requete", "delete", "requete_intervention");
  return (
    <DataTable
      chemins={[
        { title: "Requête", url: "/requete" },
        { title: "Interventions", url: "#" }
      ]}
      action={[
        {
          label: "Nouvelle Intervention",
          icon: <Plus />,
          url: `/requete/intervention/${requete.id}/add`,
          variantbtn: "blue",
          hide: requete.etat === "CLOTURER"
        }
      ]}
      selectAction={[
        {
          label: "Supprimer",
          icon: <Trash />,
          url: (rowId) => `/requete/intervention/${requete.id}/delete/${rowId}`,
          variantbtn: "danger",
          hide: !canDeleteItems || !!requete.dateCloture || requete.etat === "CLOTURER",
          multiple: {
            description: "Les lignes d’intervention sélectionnées seront définitivement supprimées de cette requête.",
            run: async (ids) => {
              await deleteItemsIntervention(ids, requete.id);
              router.refresh();
            },
          },
        }
      ]}
      data={items}
      hideList={["interventionId"]}
    />
  );
};

export default InterventionRequete;
