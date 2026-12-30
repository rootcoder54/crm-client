"use client";
import { usePermission } from "@/hooks/use-permission";
import { deleteVideos } from "@/services/video.service";

import { DataTable } from "@/components/datatables";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { fetcher } from "@/lib/fetcher";
import { Video } from "@prisma/client";
import { useQuery } from "@tanstack/react-query";
import { AlertCircleIcon, FileBox, Plus, SquarePen, Trash } from "lucide-react";
import { LoaderOne } from "@/components/ui/loader";
import Link from "next/link";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";

const PageVideoAstuce = () => {
  const canDelete = usePermission("/video", "delete");
  const {
    refetch,
    isError,
    isPending,
    data: videos
  } = useQuery<Video[]>({
    queryKey: ["videos"],
    queryFn: () => fetcher(`/api/video`)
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
            <p>Une erreur est survenue lors du chargement des Videos.</p>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="crm-workspace">
      <div className="crm-panel crm-table-panel">
        <DataTable
          emptyState={{
            icon: "videos",
            title: "Aucune vidéo publiée",
            description:
              "Ajoutez une première vidéo pour enrichir les ressources pratiques du centre d’aide.",
            action: { label: "Ajouter une vidéo", href: "/video/add" }
          }}
          chemins={[
            { title: "Videos", url: "/video" },
            { title: "Listes", url: "#" }
          ]}
          action={[
            {
              label: "Nouvelle Video",
              icon: <Plus />,
              url: "/video/add",
              variantbtn: "default"
            }
          ]}
          selectAction={[
            {
              label: "Details",
              icon: <FileBox />,
              url: (rowId) => `/video/details/${rowId}`,
              variantbtn: "blue"
            },
            {
              label: "Editer",
              icon: <SquarePen />,
              url: (rowId) => `/video/edite/${rowId}`,
              variantbtn: "outline"
            },
            {
              label: "Supprimer",
              icon: <Trash />,
              url: (rowId) => `/video/delete/${rowId}`,
              variantbtn: "danger",
              hide: !canDelete,
              multiple: {
                description: "Les vidéos sélectionnées seront déplacées dans la corbeille.",
                run: async (ids) => {
                  await deleteVideos(ids);
                  await refetch();
                },
              },
            }
          ]}
          columnStyles={{
            nom: (value, row) => (
              <Link
                href={`/video/details/${row.id}`}
                className="font-medium hover:underline"
              >
                {row.nom.length > 30 ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>{row.nom.slice(0, 30) + "..."}</span>
                    </TooltipTrigger>
                    <TooltipContent className="w-[560px] p-4" side="bottom">
                      <p>{value as string}</p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <span>{value as string}</span>
                )}
              </Link>
            )
          }}
          data={videos || []}
          hideList={["createdAt", "updatedAt", "detail", "url"]}
          searchId="nom"
          searchPlaceholder="Recherche le nom..."
        />
      </div>
    </div>
  );
};

export default PageVideoAstuce;
