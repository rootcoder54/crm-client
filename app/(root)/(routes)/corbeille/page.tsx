"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { PageIntro, QueryState } from "@/components/crm/workspace";
import { DataTable } from "@/components/datatables";
import HeaderPage from "@/components/features/header-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getTrash, permanentlyDeleteTrash, previewTrashDeletion, restoreTrash } from "@/services/trash.service";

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
          description={data.canPurge
            ? "Sélectionnez une ou plusieurs fiches pour les restaurer ou les supprimer définitivement avec leurs éléments associés."
            : data.canRestore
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
                successMessage: "Restauration effectuée.",
                run: async (ids) => {
                  const result = await restoreTrash(ids);
                  if (result.error) return result.error;
                  await queryClient.invalidateQueries();
                },
              },
            }, {
              label: "Supprimer définitivement",
              icon: <Trash2 />,
              variantbtn: "danger",
              hide: !data.canPurge,
              multiple: {
                description: "Cette action est irréversible. Les fiches ci-dessous et leurs éléments associés ne pourront plus être restaurés.",
                successMessage: "Suppression définitive effectuée.",
                prepare: async (ids) => {
                  const result = await previewTrashDeletion(ids);
                  if (!result.preview) return { error: result.error };
                  const { version, labels, associated } = result.preview;
                  return {
                    details: (
                      <div className="space-y-3 text-sm">
                        <ul className="max-h-40 overflow-y-auto rounded-md border bg-muted/50 px-3 divide-y">
                          {labels.map((label, index) => <li key={ids[index]} className="break-words py-2">{label}</li>)}
                        </ul>
                        {associated.length > 0 && (
                          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
                            <p className="font-semibold text-destructive">Également supprimés</p>
                            <p className="mt-1">{associated.join(" · ")}</p>
                          </div>
                        )}
                      </div>
                    ),
                    run: async () => {
                      const response = await permanentlyDeleteTrash(ids, version);
                      if (response.error) return response.error;
                      await queryClient.invalidateQueries();
                    },
                  };
                },
              },
            }] : undefined}
            columnStyles={{
              element: (_, row) => (
                <div className="max-w-xs whitespace-normal">
                  <span className="font-medium">{row.element}</span>
                  {row.parentInTrash && (
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      La fiche parente est aussi dans la corbeille.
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
