"use client";

import { VariantProps } from "class-variance-authority";
import { Button, buttonVariants } from "../ui/button";
import { Table } from "@tanstack/react-table";
import { X } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import DataTableFilter from "./data-filter";
import DateFilter from "./date-table-filter";
import { cn } from "@/lib/utils";
import Link from "next/link";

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
  isHeader?: boolean;
  selectAction?: {
    label: string;
    icon?: React.ReactNode;
    url: string;
    variantbtn: VariantProps<typeof buttonVariants>["variant"];
    hide?: boolean;
  }[];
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
  isHeader,
  selectAction,
}: DataTableToolbarProps<TData>) {
  const isFiltered =
    table.getState().columnFilters.length > 0 ||
    table.getState().sorting.length > 0 ||
    !!table.getState().globalFilter;

  const filtreValeur = safeGetColumn(table, searchId ?? "");

  const deselectRows = () => {
    table.setRowSelection({});
  };

  return (
    <div className="flex flex-col gap-3 px-3 pb-3 border-b my-4">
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
                title={filter.dataFilter}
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
      {table.getFilteredSelectedRowModel().rows.length !== 0 && (
        <div>
          {selectAction && !isHeader && (
            <div className="flex items-center justify-end gap-2 px-5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={"outline"}
                    size={"icon"}
                    className="size-8"
                    onClick={deselectRows}
                    aria-label="Annuler la sélection"
                  >
                    <X />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Déselectionné</p>
                </TooltipContent>
              </Tooltip>
              {selectAction.map((act, index) => (
                <Button
                  key={index}
                  variant={act.variantbtn}
                  asChild
                  size="sm"
                  className={cn(act.hide && "hidden")}
                >
                  <Link href={act.url} className="dark:text-foreground">
                    {act.icon}
                    <span className="sr-only md:not-sr-only">{act.label}</span>
                  </Link>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DataToolBar;
