import { themeQuartz } from 'ag-grid-community';
import { LeaveKind } from './models';

/** Relative: the web server in front of the app forwards /api to this app's own API. */
export const API_BASE = '/api';
export const PAGE_SIZE = 5;
/** Rows fetched at a time by a grid that loads while scrolling. */
export const SCROLL_PAGE_SIZE = 20;
export const TEAMS = ['Platform', 'Payments', 'Cards', 'Lending', 'Risk', 'Data'];
export const LEAVE_KINDS: LeaveKind[] = ['Annual', 'Sick', 'Casual'];
export const DATE_FORMAT = 'dd MMM yyyy';

/** The look of every grid, close to the legacy app's: compact striped rows, bold headings, Bootstrap's font. */
export const GRID_THEME = themeQuartz.withParams({
  fontFamily: 'inherit',
  fontSize: 14,
  headerHeight: 32,
  headerFontWeight: 700,
  headerBackgroundColor: '#f3f3f3',
  headerColumnBorder: true,
  rowHeight: 34,
  oddRowBackgroundColor: '#f3f3f3',
  rowHoverColor: 'transparent',
  wrapperBorderRadius: 0,
  cellHorizontalPadding: 6,
  columnBorder: true,
});
