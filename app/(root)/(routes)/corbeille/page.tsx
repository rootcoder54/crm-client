"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, RotateCcw } from "lucide-react";
import { useSession } from "next-auth/react";
import { PageIntro, QueryState } from "@/components/crm/workspace";
import { DataTable } from "@/components/datatables";
import HeaderPage from "@/components/features/header-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getTrash, restoreTrash } from "@/services/trash.service";

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short", timeStyle: "short", timeZone: "Africa/Bamako",
});

export default function CorbeillePage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ["corbeille", session?.user?.id],
    queryFn: () => getTrash(),
    enabled: Boolean(session?.user?.id),
    gcTime: 0,
    retry: false,
  });
  if (isPending || isError) return <QueryState error={isError} retry={() => void refetch()} />;
  if (!data) return <p className="p-6" role="alert">Vous n’avez pas accès à la corbeille.</p>;

  const types = [...new Set(data.rows.map((row) => row.type))].sort();
  return (
    <div className="crm-workspace">
      <HeaderPage chemins={[{ title: "Corbeille", url: "/corbeille" }]}>
        <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
          <RefreshCw className={isFetching ? "animate-spin" : ""} /> Actualiser
        </Button>
      </HeaderPage>
      <div className="crm-list-page">
        <PageIntro
          title="Éléments supprimés"
          description={data.canRestore
            ? "Sélectionnez une ou plusieurs fiches pour les restaurer avec leurs éléments associés. Les éléments supprimés séparément restent dans la corbeille."
            : "Vous pouvez consulter les fiches supprimées. La restauration nécessite un droit supplémentaire."}
        />
        <div className="crm-panel crm-table-panel">
          <DataTable
            isHeader={false}
            data={data.rows}
            storageKey={`corbeille-${session?.user?.id}`}
            globalSearch
            searchId="element"
            searchPlaceholder="Rechercher une fiche, un client, un utilisateur…"
            hideList={["parentInTrash"]}
            popFilter={[{ dataFilter: "type", options: types.map((value) => ({ value, label: value })) }]}
            dateChose="deletedAt"
            dateChoseTitle="Date de suppression"
            emptyState={{
              icon: "inbox",
              title: "La corbeille est vide",
              description: "Les fiches supprimées auxquelles vous avez accès apparaîtront ici.",
            }}
            selectAction={data.canRestore ? [{
              label: "Restaurer",
              icon: <RotateCcw />,
              variantbtn: "blue",
              multiple: {
                description: "Les fiches sélectionnées et leurs éléments associés retrouveront leur emplacement d’origine.",
                run: async (ids) => {
                  const result = await restoreTrash(ids);
                  if (result.error) return result.error;
                  await queryClient.invalidateQueries();
                },
              },
            }] : undefined}
            columnStyles={{
              element: (_, row) => (
                <div className="max-w-xs whitespace-normal">
                  <span className="font-medium">{row.element}</span>
                  {row.parentInTrash && (
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Restaurez aussi la fiche parente.
                    </p>
                  )}
                </div>
              ),
              type: (_, row) => <Badge variant="secondary">{row.type}</Badge>,
              client: (_, row) => <div className="max-w-44 whitespace-normal">{row.client || "—"}</div>,
              associations: (_, row) => (
                <div className="max-w-xs whitespace-normal text-sm">{row.associations || "—"}</div>
              ),
              deletedAt: (_, row) => (
                <time className="whitespace-normal" dateTime={row.deletedAt}>
                  {dateFormat.format(new Date(row.deletedAt))}
                </time>
              ),
            }}
          />
        </div>
      </div>
    </div>
  );
}
