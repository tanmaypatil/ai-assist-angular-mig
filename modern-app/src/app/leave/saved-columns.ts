import { ColumnState } from 'ag-grid-community';

/**
 * Reads the column widths, order and sorting that a user's browser remembers for the Approvals grid.
 *
 * AG Grid saves a list. The legacy app (ui-grid) saved an object with a list called "columns".
 * Both are read, so users find their own columns again after the migration. Once every user has
 * opened the new app, the legacy half of this file can go.
 */

interface LegacyColumn {
  name: string;
  width: number | string;    // a number of pixels, or '*' for "the space that is left"
  sort?: { direction?: 'asc' | 'desc'; priority?: number };
}

interface LegacyState {
  columns: LegacyColumn[];
}

export function readSavedColumns(savedText: string): ColumnState[] {
  const saved = JSON.parse(savedText) as ColumnState[] | LegacyState;
  return Array.isArray(saved) ? saved : saved.columns.map(fromLegacy);
}

function fromLegacy(column: LegacyColumn): ColumnState {
  const state: ColumnState = {
    colId: column.name,        // both apps use the same column names
    sort: column.sort?.direction ?? null,
    sortIndex: column.sort?.priority ?? null,
  };
  if (typeof column.width === 'number') {
    state.width = column.width;
    state.flex = null;         // a fixed width, no longer "the space that is left"
  }
  return state;
}
