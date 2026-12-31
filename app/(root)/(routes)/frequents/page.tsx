"use client";
import { usePermission } from "@/hooks/use-permission";
import { deleteArticles } from "@/services/article.service";

import { DataTable } from "@/components/datatables";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { fetcher } from "@/lib/fetcher";
import { Article } from "@prisma/client";
import { useQuery } from "@tanstack/react-query";
import { AlertCircleIcon, FileBox, Plus, SquarePen, Trash } from "lucide-react";
import { LoaderOne } from "@/components/ui/loader";
import Link from "next/link";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";

const PageFrequente = () => {
  const canDelete = usePermission("/frequents", "delete");
  const {
    refetch,
    isError,
    isPending,
    data: articles
  } = useQuery<Article[]>({
    queryKey: ["articles"],
    queryFn: () => fetcher(`/api/article`)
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
            <p>Une erreur est survenue lors du chargement des Articles.</p>
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  const listes =
    articles?.map((a) => ({
      id: a.id,
      titre: a.titre,
      decription: a.description,
      contenu: a.contenu
    })) || [];
  return (
    <div className="crm-workspace">
      <div className="crm-panel crm-table-panel">
        <DataTable
          emptyState={{
            icon: "articles",
            title: "Aucun article publié",
            description:
              "Rédigez une première réponse pour aider vos clients à utiliser vos solutions.",
            action: { label: "Rédiger un article", href: "/frequents/add" }
          }}
          chemins={[
            { title: "Questions Frequentes", url: "/frequents" },
            { title: "Listes", url: "#" }
          ]}
          action={[
            {
              label: "Nouvelle Article",
              icon: <Plus />,
              url: "/frequents/add",
              variantbtn: "secondary"
            }
          ]}
          selectAction={[
            {
              label: "Details",
              icon: <FileBox />,
              url: (rowId) => `/frequents/details/${rowId}`,
              variantbtn: "blue"
            },
            {
              label: "Editer",
              icon: <SquarePen />,
              url: (rowId) => `/frequents/edite/${rowId}`,
              variantbtn: "outline"
            },
            {
              label: "Supprimer",
              icon: <Trash />,
              url: (rowId) => `/frequents/delete/${rowId}`,
              variantbtn: "danger",
              hide: !canDelete,
              multiple: {
                description: "Les articles sélectionnés seront déplacés dans la corbeille.",
                run: async (ids) => {
                  await deleteArticles(ids);
                  await refetch();
                },
              },
            }
          ]}
          columnStyles={{
            titre: (value, row) => (
              <Link
                href={`/frequents/details/${row.id}`}
                className="font-medium hover:underline"
              >
                {row.titre.length > 30 ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>{row.titre.slice(0, 30) + "..."}</span>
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
          data={listes || []}
          hideList={["createdAt", "updatedAt", "contenu"]}
          searchId="titre"
          searchPlaceholder="Recherche le titre..."
          storageKey="frequents-datatable"
        />
      </div>
    </div>
  );
};

export default PageFrequente;
