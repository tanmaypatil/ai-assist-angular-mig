import { formatDate } from '@angular/common';

import { DATE_FORMAT } from '../core/constants';
import { daysWaiting } from '../core/leave.rules';
import { LeaveRequest } from '../core/models';

/** The CSV export of the Approvals screen. */

interface CsvColumn {
  title: string;
  value: (leave: LeaveRequest) => string | number;
}

// By column name of the grid. Columns that are not here (the tick box, the buttons) are not exported.
const CSV_COLUMNS: Record<string, CsvColumn | undefined> = {
  id: { title: 'ID', value: (leave) => leave.id },
  empName: { title: 'Employee', value: (leave) => leave.empName },
  type: { title: 'Type', value: (leave) => leave.type },
  from: { title: 'Dates', value: (leave) => `${dateText(leave.from)} - ${dateText(leave.to)}` },
  days: { title: 'Days', value: (leave) => leave.days },
  createdAt: { title: 'Waiting', value: (leave) => daysWaiting(leave.createdAt) },
  reason: { title: 'Reason', value: (leave) => leave.reason },
};

function dateText(isoDate: string): string {
  return formatDate(isoDate, DATE_FORMAT, 'en-US');   // Angular's built-in locale
}

/** Text goes between quotes, and a quote inside it is doubled. Numbers are written as they are. */
function csvValue(value: string | number): string {
  return typeof value === 'number' ? String(value) : `"${value.replace(/"/g, '""')}"`;
}

function csvLine(values: (string | number)[]): string {
  return values.map(csvValue).join(',');
}

/** columnOrder: the names of the grid's columns, from left to right as the user arranged them. */
export function approvalsCsv(leaves: LeaveRequest[], columnOrder: string[]): string {
  const columns = columnOrder.map((name) => CSV_COLUMNS[name]).filter((column) => column !== undefined);
  const titleLine = csvLine(columns.map((column) => column.title));
  const lines = leaves.map((leave) => csvLine(columns.map((column) => column.value(leave))));
  return [titleLine, ...lines].join('\n');
}

/** Lets the browser save the text as a file: the usual way is to click a link that is never shown. */
export function downloadCsv(fileName: string, text: string): void {
  const address = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(address);
}
