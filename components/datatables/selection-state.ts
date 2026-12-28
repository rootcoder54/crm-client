import type { RowSelectionState } from "@tanstack/react-table";

export function nextActiveRow(
  previous: RowSelectionState,
  next: RowSelectionState,
  activeId: string | null,
) {
  const ids = Object.keys(next).filter((id) => next[id]);
  const added = ids.find((id) => !previous[id]);
  if (added) return added;
  if (activeId && next[activeId]) return activeId;
  return ids.at(-1) ?? null;
}

export function restoredRowIndex(
  orderedRows: readonly { id: string }[],
  selected: RowSelectionState,
  activeId: string | null,
) {
  if (activeId && selected[activeId]) {
    const index = orderedRows.findIndex((row) => row.id === activeId);
    if (index >= 0) return index;
  }
  // A legacy selection, or one whose active row disappeared, can still have visible members.
  return orderedRows.findIndex((row) => selected[row.id]);
}
