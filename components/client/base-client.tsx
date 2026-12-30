"use client";
import { useRouter } from "next/navigation";
import { usePermission } from "@/hooks/use-permission";
import { deleteBases } from "@/services/base.service";
import { Base } from "@prisma/client";
import { DataTable } from "../datatables";
import { Plus, Trash2 } from "lucide-react";

const BaseClient = ({
  bases,
  clientId,
}: {
  bases: Base[];
  clientId: string;
}) => {
  const router = useRouter();
  const canDelete = usePermission("/client/base", "delete");

  return (
    <DataTable
      emptyState={{
        icon: "databases",
        title: "Aucune base pour ce client",
        description:
          "Enregistrez une base pour retrouver ses informations et suivre les sauvegardes de ce client.",
        action: {
          label: "Ajouter une base",
          href: `/client/base/${clientId}/add`,
        },
      }}
      action={[
        {
          label: "Nouvelle Base",
          icon: <Plus />,
          url: `/client/base/${clientId}/add`,
          variantbtn: "secondary",
        },
      ]}
      chemins={[
        { title: "Clients", url: "/client" },
        { title: "Details", url: `/client/detail/${clientId}` },
        { title: "Bases", url: "#" },
      ]}
      selectAction={[
        {
          label: "Supprimer",
          icon: <Trash2 />,
          url: (rowId) => `/client/base/${clientId}/delete/${rowId}`,
          variantbtn: "danger",
          hide: !canDelete,
          multiple: {
            description: "Les bases sélectionnées pour ce client seront déplacées dans la corbeille.",
            run: async (ids) => {
              await deleteBases(ids, clientId);
              router.refresh();
            },
          },
        },
      ]}
      data={bases}
      hideList={[
        "clientId",
        "createdAt",
        "updatedAt",
        "commentaire",
        "chemin",
        "date",
      ]}
      notData="Aucun Base trouvé"
      storageKey="base-datatable"
    />
  );
};

export default BaseClient;
