"use client";

import { Button } from "../ui/button";
import { Table } from "@tanstack/react-table";
import { Ban, Grid2x2X, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import DataTableFilter from "./data-filter";
import DateFilter from "./date-table-filter";

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  searchId?: string;
  globalSearch?: boolean;
  searchPlaceholder?: string;
  options?: {
    label: string;
    value: string;
    icon?: React.ComponentType<{ className?: string }>;
  }[];
  popFilter?: {
    dataFilter: string;
    icon?: React.ReactNode;
    options: {
      label: string;
      value: string;
      icon?: React.ComponentType<{ className?: string }>;
    }[];
  }[];
  dateChose?: string;
  dateChoseTitle?: string;
  selectionControls?: React.ReactNode;
}
function safeGetColumn<TData>(table: Table<TData>, id: string) {
  const exists = table.getAllColumns().some((c) => c.id === id);
  if (!exists) {
    //console.warn(`[Table] La colonne '${id}' n'existe pas.`);
    return null;
  }
  return table.getColumn(id);
}

function DataToolBar<TData>({
  table,
  searchId,
  globalSearch = false,
  searchPlaceholder,
  popFilter,
  dateChose,
  dateChoseTitle,
  selectionControls,
}: DataTableToolbarProps<TData>) {
  const isFiltered =
    table.getState().columnFilters.length > 0 ||
    table.getState().sorting.length > 0 ||
    !!table.getState().globalFilter;

  const filtreValeur = safeGetColumn(table, searchId ?? "");

  return (
    <div className="flex flex-col px-3 border-b my-4">
      <div className="flex items-center justify-start flex-wrap gap-3 px-3 my-4">
        {(globalSearch || filtreValeur) && (
          <Input
            placeholder={`${searchPlaceholder ?? "Filter"}`}
            aria-label={searchPlaceholder ?? "Rechercher"}
            value={
              globalSearch
                ? (table.getState().globalFilter ?? "")
                : ((filtreValeur?.getFilterValue() as string) ?? "")
            }
            onChange={(event) =>
              globalSearch
                ? table.setGlobalFilter(event.target.value)
                : filtreValeur?.setFilterValue(event.target.value)
            }
            className="max-w-sm"
          />
        )}
        <div className="flex flex-row gap-2">
          {filtreValeur &&
            popFilter &&
            popFilter.map((filter, index) => (
              <DataTableFilter
                key={index}
                column={safeGetColumn(table, filter.dataFilter) ?? undefined}
                title={filter.dataFilter.charAt(0).toUpperCase() + filter.dataFilter.slice(1)}
                icon={filter.icon}
                options={filter.options ?? []}
              />
            ))}
          {filtreValeur && dateChose && (
            <DateFilter
              column={safeGetColumn(table, dateChose) ?? undefined}
              title={dateChoseTitle}
            />
          )}
          {isFiltered && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="danger"
                  onClick={() => {
                    table.setGlobalFilter("");
                    table.resetColumnFilters();
                    table.resetSorting();
                    table.setPageIndex(0);
                  }}
                  className="h-8 px-2 lg:px-3"
                >
                  <X />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Effacer les filtres</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
      <div className="min-h-10">
        {selectionControls ?
          (<div className="flex px-3">{selectionControls}</div>) :
          (<div className="flex px-3">
            <div className="flex flex-wrap items-center justify-end gap-2">
              {table.getRowModel().rows.length !== 0 ?
                (<span className="text-sm flex gap-2 items-end"><Ban />Aucune ligne sélectionnée</span>)
                : (<span className="text-sm flex gap-2 items-end"><Grid2x2X />Aucune ligne dans le tableau</span>)}
            </div>
          </div>)}
      </div>
    </div>
  );
}

export default DataToolBar;
