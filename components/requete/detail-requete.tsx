"use client";

import { Requete } from "@prisma/client";
import HeaderPage from "../features/header-page";
import { Button } from "../ui/button";
import Link from "next/link";
import {
  CalendarCheck2,
  FileText,
  Menu,
  PlusCircle,
  SquarePen,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { deleteItemsIntervention, getItemsByRequete } from "@/services/itemIntervention.service";
import { DataTable } from "../datatables";
import { LoaderOne } from "../ui/loader";
import { format } from "date-fns";
import { getClientById } from "@/services/client.service";
import { Badge } from "../ui/badge";
import Writor from "../features/Writor";
import { usePermission } from "@/hooks/use-permission";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

import { PiecesJointes } from "./pieces-jointes";
import type { PieceJointe } from "@/lib/pieces-jointes";

type Item = {
  id: string;
  description: string | null;
  date: string;
  debut: string;
  fin: string;
  interventionId: string | null;
};

type RequeteDetail = Requete & { piecesJointes: PieceJointe[] };

const DetailRequete = ({ requete }: { requete: RequeteDetail }) => {
  const canDeleteItems = usePermission("/requete", "delete", "requete_intervention");
  const canCreate = usePermission("/requete", "create");
  const canDelete = usePermission("/requete", "delete", "requete_delete");
  const canClose = usePermission("/requete", "update", "requete_cloture");
  const canEdit = usePermission("/requete", "update", "requete_edite");
  const canIntervene = usePermission(
    "/requete",
    "update",
    "requete_intervention",
  );
  const [items, setitems] = useState<Item[]>();
  const [client, setClient] = useState<string>();
  const [interventionID, setInterventionID] = useState<string>("");

  useEffect(() => {
    getItemsByRequete(requete.id).then((data) => {
      const listes = data?.map((item) => ({
        ...item,
        date: format(item.date, "dd/MM/yyyy"),
      }));
      setInterventionID(listes[0]?.interventionId || "");
      setitems(listes);
    });
    if (requete.clientId) {
      getClientById(requete.clientId).then((data) => {
        setClient(data?.nomClient);
      });
    }
  }, [requete.id, requete.clientId]);

  return (
    <div>
      <HeaderPage
        chemins={[
          { title: "Requêtes", url: "/requete" },
          {
            title: requete.sujet ? "Sujet requête :" + requete.sujet : "Détail",
            url: "/requete/detail/" + requete.id,
          },
        ]}
      >
        <div className="flex md:hidden">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <Menu />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-40">
              <div className="flex flex-col space-y-2 items-start">
                {requete.etat !== "CLOTURER" && (
                  <Button asChild variant={"ghost"} hidden={!canIntervene}>
                    <Link href={`/requete/intervention/${requete.id}/add`}>
                      <PlusCircle />
                      Intervention
                    </Link>
                  </Button>
                )}
                {requete.etat !== "CLOTURER" && (
                  <Button asChild variant={"ghost"} hidden={!canEdit}>
                    <Link href={`/requete/edite/${requete.id}`}>
                      <SquarePen />
                      Editer
                    </Link>
                  </Button>
                )}
                {requete.etat !== "CLOTURER" && (
                  <Button asChild variant={"ghost"} hidden={!canClose}>
                    <Link href={`/requete/cloture/${requete.id}`}>
                      <CalendarCheck2 />
                      Clôture
                    </Link>
                  </Button>
                )}
                <Button asChild variant={"danger"} hidden={!canDelete}>
                  <Link href={`/requete/delete/${requete.id}`}>
                    <Trash2 />
                    Supprimer
                  </Link>
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div className="hidden md:flex flex-row items-center space-x-2">
          {requete.etat !== "CLOTURER" && (
            <Button size="sm" asChild variant={"outline"} hidden={!canEdit}>
              <Link href={`/requete/edite/${requete.id}`}>
                <SquarePen />
                Editer
              </Link>
            </Button>
          )}
          {requete.etat !== "CLOTURER" && (
            <Button size="sm" asChild hidden={!canClose} variant={"gray"}>
              <Link href={`/requete/cloture/${requete.id}`}>
                <CalendarCheck2 />
                Clôture
              </Link>
            </Button>
          )}
          <Button size="sm" asChild variant={"danger"} hidden={!canDelete}>
            <Link href={`/requete/delete/${requete.id}`}>
              <Trash2 />
              Supprimer
            </Link>
          </Button>
        </div>
      </HeaderPage>
      <div className="p-4">
        <div className="flex flex-col space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-0">
            {requete.type && (
              <div className="flex flex-row items-center space-x-2">
                <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Type :
                </p>
                <p className="text-sm">{requete.type.toUpperCase()}</p>
              </div>
            )}
            {requete.logiciel && (
              <div className="flex flex-row items-center space-x-2">
                <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Logiciel :
                </p>
                <p className="text-sm">{requete.logiciel}</p>
              </div>
            )}
          </div>
          <hr />
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between">
            <div className="flex flex-row items-center space-x-2">
              <FileText />
              <h2 className="text-xl md:text-xl lg:text-2xl">
                {requete.sujet}
              </h2>
              <Badge variant={"default"} className="bg-yellow-400 text-black">
                {requete.etat ? requete.etat : "En Cours"}
              </Badge>
            </div>
            <div className="flex flex-col items-end gap-1">
              <div className="flex flex-row items-center space-x-2">
                <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Crée le :
                </p>
                <p className="text-sm">
                  {requete.dateDebut
                    ? new Date(requete.dateDebut).toLocaleDateString()
                    : "N/A"}
                </p>
              </div>
              {requete.dateCloture && (
                <div className="flex flex-row items-center space-x-2">
                  <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Clôturé le :
                  </p>
                  <p className="text-sm">
                    {new Date(requete.dateCloture).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          </div>
          <hr />

          <div className="flex flex-col space-y-4">
            {client && (
              <div className="flex flex-col items-start space-x-3 gap-3">
                <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 underline">
                  Demandeur : {requete.demandeur}
                </p>
                <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 underline">
                  Client : {client}
                </p>
                <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 underline">
                  Technicien :{" "}
                  {requete.technicien ? requete.technicien : "Non assigné"}
                </p>
                <p className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 underline">
                  Observation :{" "}
                  {requete.observation ? (
                    requete.observation.length > 30 ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span>{requete.observation.substring(0, 30)}...</span>
                        </TooltipTrigger>
                        <TooltipContent
                          className="w-[350px] md:w-[560px] p-4 text-sm md:text-base"
                          side="bottom"
                        >
                          <p>{requete.observation}</p>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      requete.observation
                    )
                  ) : (
                    "Aucune observation"
                  )}
                </p>
              </div>
            )}
            {requete.description ? (
              <div className="flex flex-col items-start space-y-3 min-h-[100px] bg-sidebar shadow dark:bg-zinc-600/50 rounded-md border p-4">
                <Writor value={requete.description} />
              </div>
            ) : (
              <div className="flex flex-col items-start text-center space-y-3 min-h-[100px] bg-sidebar shadow dark:bg-zinc-600/50 rounded-md border p-4">
                <p>Aucune description disponible</p>
              </div>
            )}
          </div>

          <PiecesJointes
            key={requete.id}
            requeteId={requete.id}
            initialPieces={requete.piecesJointes}
            canAdd={!requete.dateCloture && requete.etat !== "CLOTURER" && (requete.status === "draft" ? canCreate : canEdit)}
          />

          <div className="space-y-2 crm-panel p-5">
            <div className="flex items-end justify-start flex-wrap gap-3 px-3 pb-3">
              <h3 className="text-xl md:text-2xl lg:text-3xl">Interventions</h3>
              {items && items.length > 0 && (
                <Button
                  size="sm"
                  asChild
                  variant={"secondary"}
                  className="border"
                >
                  <Link
                    target="_blank"
                    href={"/imprime/intervention/" + interventionID}
                  >
                    <FileText />
                    Aperçu de la fiche d&apos;intervention
                  </Link>
                </Button>
              )}
              {items && items.length > 0 && requete.etat !== "CLOTURER" && (
                <Button size="sm" asChild hidden={!canIntervene}>
                  <Link href={`/requete/intervention/${requete.id}/add`}>
                    <PlusCircle />
                    Ajouter une intervention
                  </Link>
                </Button>
              )}
            </div>
            {items ? (
              <DataTable
                emptyState={{
                  icon: "interventions",
                  title: "Aucune intervention enregistrée sur cette requête",
                  description:
                    (requete.etat !== "CLOTURER") ? "Ajoutez une intervention depuis cette fiche pour garder une trace du travail réalisé." : "",
                  action: (requete.etat !== "CLOTURER") ? {
                    label: "Ajouter une intervention",
                    href: "/requete/intervention/" + requete.id + "/add",
                  }:undefined,
                }}
                isHeader={false}
                data={items || []}
                notData="Pas d'intervention enregistré"
                hideList={["interventionId"]}
                searchId="description"
                searchPlaceholder="Recherche description ..."
                selectAction={[
                  {
                    label: "Supprimer",
                    icon: <Trash2 />,
                    url: (rowId) => `/requete/intervention/${requete.id}/delete/${rowId}`,
                    variantbtn: "danger",
                    hide: !canDeleteItems || !!requete.dateCloture || requete.etat === "CLOTURER",
                    multiple: {
                      description: "Les lignes d’intervention sélectionnées seront définitivement supprimées de cette requête.",
                      run: async (ids) => {
                        await deleteItemsIntervention(ids, requete.id);
                        setitems((previous) => previous?.filter((item) => !ids.includes(item.id)));
                      },
                    },
                  },
                ]}
                storageKey="intervention-datatable"
              />
            ) : (
              <div className="flex items-center w-full justify-center text-center">
                <LoaderOne />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailRequete;
