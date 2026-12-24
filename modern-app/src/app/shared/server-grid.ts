import { ColDef, GridApi } from 'ag-grid-community';

/** Helpers for grids whose rows are sorted and filtered by the SERVER. */

/** Settings for every column: AG Grid must keep the server's order instead of sorting itself. */
export const SERVER_SORTED_COLUMN: ColDef = {
  comparator: () => 0,
  suppressHeaderMenuButton: true,
};

/** The sort order the user chose in the column headings, as query parameters. */
export function sortParams<T>(gridApi: GridApi<T>, defaultSort: Record<string, string>): Record<string, string> {
  const sorted = gridApi.getColumnState()
    .filter((column) => column.sort)
    .sort((a, b) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0));
  if (sorted.length === 0) { return defaultSort; }
  // Rows with equal values need a fixed order, or they could jump between pages: add the ID.
  return {
    _sort: [...sorted.map((column) => column.colId), 'id'].join(','),
    _order: [...sorted.map((column) => column.sort), 'asc'].join(','),
  };
}

/**
 * The server reads a "contains" filter as a regular expression, so characters that are special
 * there must be escaped: a user typing "(" means the character "(".
 */
export function escapeForServer(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
