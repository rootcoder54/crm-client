"use client";

import {
  ColumnFiltersState,
  flexRender,
  functionalUpdate,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  type Updater,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { SelectionActions, SelectionConfirmation, type PendingAction, type SelectionAction } from "./selection-actions";
import { nextActiveRow, restoredRowIndex } from "./selection-state";
import React, { useEffect, useRef } from "react";
import DataToolBar from "./toolbar";
import { useTableStorage } from "./use-table-storage";
import { buildColumns } from "./columns";
import { VariantProps } from "class-variance-authority";
import { Button, buttonVariants } from "@/components/ui/button";
import Header from "./header";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";
import { RiFileExcel2Line } from "react-icons/ri";
import { dateRangeFilter } from "./dateRangeFilter";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { usePathname, useRouter } from "next/navigation";
import { DataTableEmptyState, type DataTableEmptyConfig } from "./empty-state";
import { printFilteredTable, type PrintTableConfig } from "@/lib/print-filtered-table";
import { Printer } from "lucide-react";

interface DataTableProps<TData extends Record<string, unknown>> {
  data: TData[];
  onRowSelect?: (id: string) => void;
  onDoubleClickLink?: string;
  notData?: string;
  searchId?: string;
  globalSearch?: boolean;
  rowHref?: (row: TData) => string;
  searchPlaceholder?: string;
  hideList?: string[];
  chemins?: { title: string; url: string }[];
  isHeader?: boolean;
  titre?: string;
  description?: string;
  action?:
  | {
    label: string;
    icon?: React.ReactNode;
    url: string;
    variantbtn: VariantProps<typeof buttonVariants>["variant"];
    hide?: boolean;
    target?: boolean;
  }[]
  | React.ReactNode[];
  selectAction?: (SelectionAction & { hide?: boolean | ((row: TData) => boolean) })[];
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
  columnStyles?: Record<
    string,
    (value: unknown, row: TData) => React.ReactNode
  >;
  exportName?: string;
  printConfig?: PrintTableConfig;
  storageKey?: string;
  /** @deprecated Empty states now use contextual vector icons. */
  emptyImg?: string;
  emptyState?: DataTableEmptyConfig;
  headerEmpty?: { nom: string }[];
}

export function DataTable<TData extends Record<string, unknown>>({
  data,
  titre,
  description,
  onRowSelect,
  onDoubleClickLink,
  notData,
  searchId,
  globalSearch = false,
  rowHref,
  searchPlaceholder,
  hideList,
  chemins,
  isHeader = true,
  action,
  selectAction,
  popFilter,
  dateChose,
  dateChoseTitle,
  columnStyles,
  exportName,
  printConfig,
  storageKey = "datatable",
  emptyState,
  headerEmpty,
}: DataTableProps<TData>) {
  const tableRef = useRef<HTMLTableElement>(null);
  const scrollSpace = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const selectionKey = `${storageKey}:${pathname}`;
  const restoredFocus = useRef<string | null>(null);
  const contextRow = useRef<string | null>(null);
  const [sorting, setSorting] = useTableStorage<SortingState>(
    `${storageKey}-sorting`,
    [],
  );
  const [columnFilters, setColumnFilters] = useTableStorage<ColumnFiltersState>(
    `${storageKey}-filters`,
    [],
  );
  const [pagination, setPagination, paginationReady] = useTableStorage(
    `${storageKey}-pagination`,
    { pageIndex: 0, pageSize: 10 },
  );
  const [rowSelection, setRowSelection, selectionReady] = useTableStorage<RowSelectionState>(
    `${selectionKey}-row-selection`,
    {},
    `${storageKey}-row-selection`,
  );
  const [activeId, setActiveId, focusReady] = useTableStorage<string | null>(
    `${selectionKey}-active-row`, null,
  );
  const ready = selectionReady && focusReady && paginationReady;
  const [pendingAction, setPendingAction] = React.useState<PendingAction | null>(null);

  const columns = React.useMemo(
    () => buildColumns(data, columnStyles, dateChose ? [dateChose] : []),
    [data, columnStyles, dateChose],
  );

  const initialVisibility: VisibilityState = hideList
    ? hideList.reduce((acc, key) => ({ ...acc, [key]: false }), {})
    : {};
  const [columnVisibility, setColumnVisibility] =
    useTableStorage<VisibilityState>(`${storageKey}-visibility`, {
      id: false,
      ...initialVisibility,
    });

  const router = useRouter();
  const [globalFilter, setGlobalFilter] = useTableStorage(`${selectionKey}-search`, "");

  function updateSelection(change: Updater<RowSelectionState>) {
    restoredFocus.current = selectionKey;
    const next = functionalUpdate(change, rowSelection);
    setActiveId(nextActiveRow(rowSelection, next, activeId));
    setRowSelection(next);
  }

  function rememberRow(id: string) {
    restoredFocus.current = selectionKey;
    if (!rowSelection[id]) setRowSelection({ [id]: true });
    setActiveId(id);
  }

  const resetPage = () => setPagination((page) => ({ ...page, pageIndex: 0 }));

  const table = useReactTable({
    data,
    columns,
    onSortingChange: (change) => { setSorting(change); resetPage(); },
    enableRowSelection: ready,
    enableMultiRowSelection: true,
    autoResetPageIndex: false,
    onColumnFiltersChange: (change) => { setColumnFilters(change); resetPage(); },
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
    onGlobalFilterChange: (change) => { setGlobalFilter(change); resetPage(); },
    globalFilterFn: "includesString",
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    filterFns: {
      dateRange: dateRangeFilter,
    },
    onRowSelectionChange: updateSelection,
    state: {
      sorting,
      globalFilter,
      columnFilters,
      columnVisibility,
      rowSelection,
      pagination,
    },
  });

  const selectedRows = table.getFilteredSelectedRowModel().rows;
  const selectedIds = selectedRows.map((row) => row.id);
  const hiddenCount = table.getSelectedRowModel().rows.length - selectedIds.length;
  const singleId = selectedIds.length === 1 ? selectedIds[0] : "";
  useEffect(() => {
    if (singleId) onRowSelect?.(singleId);
  }, [onRowSelect, singleId]);

  const orderedRows = table.getPrePaginationRowModel().rows;
  const filteredRowCount = orderedRows.length;
  const pageCount = table.getPageCount();
  const hasActiveFilters = Boolean(globalFilter) || columnFilters.length > 0;

  useEffect(() => {
    if (!ready || !data.length) return;
    if (restoredFocus.current !== selectionKey) {
      const index = restoredRowIndex(orderedRows, rowSelection, activeId);
      if (index >= 0) {
        const page = Math.floor(index / pagination.pageSize);
        if (page !== pagination.pageIndex) {
          table.setPageIndex(page);
          return;
        }
        const id = orderedRows[index].id;
        const frame = requestAnimationFrame(() => {
          const row = tableRef.current?.querySelector<HTMLTableRowElement>(`tr[data-row-id="${CSS.escape(id)}"]`);
          if (row && scrollSpace.current) {
            // The last rows also need enough space below them to reach the middle of the screen.
            const rect = row.getBoundingClientRect();
            const pageBottom = document.documentElement.scrollHeight - window.scrollY;
            const gap = (window.innerHeight - rect.height) / 2 - (pageBottom - rect.bottom);
            if (gap > 0) scrollSpace.current.style.height = `${Math.ceil(gap)}px`;
            row.focus({ preventScroll: true });
            row.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
          }
          restoredFocus.current = selectionKey;
        });
        return () => cancelAnimationFrame(frame);
      }
      restoredFocus.current = selectionKey;
    }
    const lastPage = Math.max(0, pageCount - 1);
    if (pagination.pageIndex > lastPage) table.setPageIndex(lastPage);
  }, [selectionKey, ready, data.length, activeId,
    rowSelection, orderedRows, pagination, pageCount, table]);

  const actions = (selectAction ?? []).filter(({ hide }) =>
    typeof hide === "function" ? !selectedRows.some((row) => hide(row.original)) : !hide,
  );
  const selectionControls = (selectedIds.length > 0 || hiddenCount > 0) && (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="text-sm" role="status">
        {selectedIds.length} ligne{selectedIds.length > 1 ? "s" : ""} sélectionnée{selectedIds.length > 1 ? "s" : ""}
        {hiddenCount > 0 && ` (+${hiddenCount} hors filtre)`}
      </span>
      <Button variant="outline" size="icon" className="size-8" title="Effacer la sélection"
        aria-label="Effacer la sélection" onClick={() => table.resetRowSelection(true)}>
        <X />
      </Button>
      <SelectionActions actions={actions} ids={selectedIds} onMultiple={setPendingAction} />
    </div>
  );

  const resetFilters = () => {
    table.setGlobalFilter("");
    table.resetColumnFilters(true);
    table.setPageIndex(0);
  };

  const printRows = () => {
    if (!printConfig) return;
    // Le modèle avant pagination respecte le tri, la recherche et les filtres actifs.
    const rows = table.getPrePaginationRowModel().rows.map((row) => row.original);
    if (!printFilteredTable(printConfig, rows)) {
      toast.error("Le navigateur a bloqué la fenêtre d’impression.");
    }
  };

  const exportExcel = async () => {
    try {
      const data = table.getFilteredRowModel().rows.map((row) => {
        return row
          .getVisibleCells()
          .filter((cell) => cell.column.id !== "select")
          .reduce(
            (acc, cell) => {
              acc[cell.column.id] = cell.getValue();
              return acc;
            },
            {} as Record<string, unknown>,
          );
      });
      const response = await fetch("/api/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = exportName ? exportName + ".xlsx" : "data.xlsx";
        a.click();
        URL.revokeObjectURL(url);
      } else {
        toast.error("Impossible d’exporter les données. Réessayez.");
      }
    } catch {
      toast.error(
        "Impossible d’exporter les données. Vérifiez votre connexion.",
      );
    }
  };

  return (
    <div className="w-full pb-5">
      {isHeader && <Header chemins={chemins} action={action} selectionControls={!selectionControls} />}
      {pendingAction && (
        <SelectionConfirmation
          action={pendingAction}
          onCancel={() => setPendingAction(null)}
          onDone={(ids) => {
            table.setRowSelection((previous) => {
              const next = { ...previous };
              ids.forEach((id) => delete next[id]);
              return next;
            });
            setPendingAction(null);
          }}
        />
      )}
      <div className="space-y-3 px-3">
        {titre && <h2 className="text-xl pt-5 font-bold">{titre}</h2>}
        {description && <p className="wrap-break-word">{description}</p>}
      </div>
      <div className="overflow-hidden">
        <DataToolBar
          globalSearch={globalSearch}
          table={table}
          searchId={searchId}
          searchPlaceholder={searchPlaceholder}
          popFilter={popFilter}
          dateChose={dateChose}
          dateChoseTitle={dateChoseTitle}
          selectionControls={selectionControls}
        />
        <div className="flex items-center justify-between flex-wrap gap-3 px-3 pb-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {table.getFilteredRowModel().rows.length} résultat(s) correspondant aux filtres
          </p>
          <div className="flex flex-row gap-2">
            {printConfig && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!table.getPrePaginationRowModel().rows.length}
                onClick={printRows}
              >
                <Printer className="size-4" />
                Imprimer la liste filtrée
              </Button>
            )}
            {exportName && (
              <Button
                variant="outline"
                size="sm"
                onClick={exportExcel}
                disabled={!table.getFilteredRowModel().rows.length}
              >
                <RiFileExcel2Line />
                Exporter les résultats
              </Button>
            )}
          </div>
        </div>
        <ContextMenu modal={false} onOpenChange={(open) => {
          if (open && contextRow.current) rememberRow(contextRow.current);
        }}>
          <Table className="border-y w-full" ref={tableRef}>
            <TableHeader className="bg-stone-600/30">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="w-full hover:bg-stone-600/10"
                >
                  {headerGroup.headers.length > 1
                    ? headerGroup.headers.map((header, index) => {
                      return (
                        <TableHead
                          key={header.id}
                          className={cn(index !== 0 && "border-r")}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                        </TableHead>
                      );
                    })
                    : headerEmpty &&
                    headerEmpty.map((header, index) => {
                      return (
                        <TableHead key={index} className={cn("border-r")}>
                          <span>{header.nom}</span>
                        </TableHead>
                      );
                    })}
                </TableRow>
              ))}
            </TableHeader>
            <ContextMenuTrigger disabled={!selectAction || !ready} asChild>
              <TableBody>
                {table.getRowModel().rows?.length
                  ? table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      className="cursor-pointer w-full h-8 select-none"
                      data-row-id={row.id}
                      tabIndex={-1}
                      aria-selected={row.getIsSelected()}
                      data-state={row.getIsSelected() && "selected"}
                      onClickCapture={(event) => {
                        if ((event.target as Element).closest("a[href]")) rememberRow(row.id);
                      }}
                      onClick={(event) => {
                        if (!row.getCanSelect() || (event.target as Element).closest("a, button, input, [role=checkbox]")) return;
                        if (event.ctrlKey || event.metaKey) row.toggleSelected();
                        else table.setRowSelection({ [row.id]: true });
                      }}
                      onDoubleClick={(event) => {
                        if ((event.target as Element).closest("a, button, input, [role=checkbox]")) return;
                        const href = rowHref?.(row.original) ?? onDoubleClickLink;
                        if (href) {
                          rememberRow(row.id);
                          router.push(href);
                        }
                      }}
                      onPointerDownCapture={() => { contextRow.current = row.id; }}
                      onContextMenuCapture={() => { contextRow.current = row.id; }}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            cell.column.getIndex() !== 0 && "border-r",
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                  : null}
              </TableBody>
            </ContextMenuTrigger>
          </Table>
          {selectAction && (
            <ContextMenuContent aria-label="Actions sur la sélection">
              <SelectionActions actions={actions} ids={selectedIds} onMultiple={setPendingAction} inMenu />
              <ContextMenuSeparator />
              <ContextMenuItem onSelect={exportExcel}><RiFileExcel2Line />Excel</ContextMenuItem>
              <ContextMenuItem onSelect={() => table.resetRowSelection(true)}><X />Effacer la sélection</ContextMenuItem>
            </ContextMenuContent>
          )}
        </ContextMenu>
        {!table.getRowModel().rows.length && (
          <div className="border-b">
            <DataTableEmptyState
              filtered={data.length > 0 && hasActiveFilters}
              config={emptyState}
              fallbackTitle={notData}
              onReset={resetFilters}
            />
          </div>
        )}
        <div className="flex items-center gap-x-4 px-4 py-3">
          {filteredRowCount > 0 && (
            <>
              <div className="text-sm text-muted-foreground">
                Page {table.getState().pagination.pageIndex + 1} sur{" "}
                {table.getPageCount()}
              </div>
              {table.getPageCount() > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => table.setPageIndex(0)}
                    disabled={!table.getCanPreviousPage()}
                    size="sm"
                  >
                    <ChevronsLeft />
                    <span className="sr-only">Première page</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                  >
                    <ChevronLeft />
                    <span className="sr-only">Page précédente</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                  >
                    <ChevronRight />
                    <span className="sr-only">Page suivante</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                    disabled={!table.getCanNextPage()}
                  >
                    <ChevronsRight />
                    <span className="sr-only">Dernière page</span>
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <div ref={scrollSpace} key={`${selectionKey}-${pagination.pageIndex}`} aria-hidden="true" />
    </div>
  );
}
