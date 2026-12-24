import { formatDate } from '@angular/common';

import { DATE_FORMAT } from '../core/constants';
import { daysWaiting } from '../core/leave.rules';
import { LeaveRequest } from '../core/models';

/** The CSV export of the Approvals screen. */

const TITLES = ['ID', 'Employee', 'Type', 'Dates', 'Days', 'Waiting', 'Reason'];
const LOCALE = 'en-US';   // Angular's built-in locale; the format below has no local words but month names

/** Text goes between quotes, and a quote inside it is doubled. Numbers are written as they are. */
function csvValue(value: string | number): string {
  return typeof value === 'number' ? String(value) : `"${value.replace(/"/g, '""')}"`;
}

function csvLine(values: (string | number)[]): string {
  return values.map(csvValue).join(',');
}

export function approvalsCsv(leaves: LeaveRequest[]): string {
  const lines = leaves.map((leave) => {
    const from = formatDate(leave.from, DATE_FORMAT, LOCALE);
    const to = formatDate(leave.to, DATE_FORMAT, LOCALE);
    return csvLine([leave.id, leave.empName, leave.type, `${from} - ${to}`, leave.days, daysWaiting(leave.createdAt), leave.reason]);
  });
  return [csvLine(TITLES), ...lines].join('\n');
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
