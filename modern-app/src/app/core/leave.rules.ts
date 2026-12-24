import { Balance, LeaveKind, LeaveRequest } from './models';

/** Business rules for leave requests, all in one place. Dates are 'YYYY-MM-DD' strings. */

const ONE_DAY = 24 * 60 * 60 * 1000;
const OVERDUE_AFTER_DAYS = 5;
const LONG_LEAVE_DAYS = 3;

/** What is wrong with a request. A rule that is met leaves its field empty. */
export interface RequestErrors {
  past?: string;
  range?: string;
  weekend?: string;
  balance?: string;
  overlap?: string;
}

// from leave-rules.service.js: toTime. Counts in UTC, so summer time never adds or drops an hour.
function toTime(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

// from leave-rules.service.js: toIso. The local calendar date, as 'YYYY-MM-DD'.
export function toIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// from leave-rules.service.js: todayIso
export function todayIso(): string {
  return toIso(new Date());
}

// from leave-rules.service.js: isWeekend. getUTCDay: 0 = Sunday, 6 = Saturday.
export function isWeekend(isoDate: string): boolean {
  const day = new Date(toTime(isoDate)).getUTCDay();
  return day === 0 || day === 6;
}

// from leave-rules.service.js: workingDays. Monday to Friday, both dates included.
export function workingDays(from: string | null, to: string | null): number {
  if (!from || !to || to < from) { return 0; }
  let count = 0;
  for (let time = toTime(from); time <= toTime(to); time += ONE_DAY) {
    const day = new Date(time).getUTCDay();
    if (day !== 0 && day !== 6) { count += 1; }
  }
  return count;
}

// from leave-rules.service.js: overlaps. Two ranges overlap when neither ends before the other starts.
export function overlaps(aFrom: string, aTo: string, bFrom: string, bTo: string): boolean {
  return aFrom <= bTo && bFrom <= aTo;
}

// from leave-rules.service.js: daysWaiting, isOverdue, isLongLeave (approvals worklist colours)
export function daysWaiting(createdAt: string): number {
  const submittedOn = toIso(new Date(createdAt));
  return Math.round((toTime(todayIso()) - toTime(submittedOn)) / ONE_DAY);
}

export function isOverdue(createdAt: string): boolean {
  return daysWaiting(createdAt) > OVERDUE_AFTER_DAYS;
}

export function isLongLeave(days: number): boolean {
  return days >= LONG_LEAVE_DAYS;
}

/** The balance of one leave type: 'Casual' reads balance.casual. */
export function balanceOf(balance: Balance, kind: LeaveKind): number {
  return balance[kind.toLowerCase() as keyof Balance];
}

// from apply.controller.js: pendingDays. Approved requests are already taken off the balance.
export function pendingDays(activeLeaves: LeaveRequest[], kind: LeaveKind): number {
  return activeLeaves
    .filter((leave) => leave.status === 'Pending' && leave.type === kind)
    .reduce((total, leave) => total + leave.days, 0);
}

// from apply.controller.js: validate, the balance rule
function balanceError(kind: LeaveKind, days: number, balance: Balance, activeLeaves: LeaveRequest[]): string | undefined {
  const pending = pendingDays(activeLeaves, kind);
  const available = balanceOf(balance, kind) - pending;
  if (days <= available) { return undefined; }
  const pendingNote = pending ? ` (${pending} already pending)` : '';
  return `Not enough ${kind} balance: ${days} days requested, ${available} available${pendingNote}.`;
}

// from apply.controller.js: validate, the overlap rule
function overlapError(from: string, to: string, activeLeaves: LeaveRequest[]): string | undefined {
  const clash = activeLeaves.find((leave) => overlaps(from, to, leave.from, leave.to));
  return clash ? `You already have a leave request for these dates (${clash.id}).` : undefined;
}

// from apply.controller.js: validate, the rules on the dates themselves
function dateErrors(from: string | null, to: string | null): RequestErrors {
  const errors: RequestErrors = {};
  if (from && from < todayIso()) { errors.past = 'From date cannot be in the past.'; }
  if (from && to && to < from) { errors.range = 'To date must be on or after the from date.'; }
  const dates = [from, to].filter((date) => date !== null);
  if (dates.some(isWeekend)) { errors.weekend = 'From date and to date must be weekdays.'; }
  return errors;
}

// from apply.controller.js: validate
export function checkRequest(
  kind: LeaveKind, from: string | null, to: string | null, balance: Balance, activeLeaves: LeaveRequest[],
): RequestErrors {
  const errors = dateErrors(from, to);
  if (from && to && !errors.range) {
    errors.balance = balanceError(kind, workingDays(from, to), balance, activeLeaves);
    errors.overlap = overlapError(from, to, activeLeaves);
  }
  return errors;
}

// from approvals.controller.js: approveOne, the balance check before approving
export function approvalError(leave: LeaveRequest, balance: Balance): string | null {
  const available = balanceOf(balance, leave.type);
  if (leave.days <= available) { return null; }
  const unit = available === 1 ? 'day' : 'days';
  return `Cannot approve: ${leave.days} days requested, only ${available} ${leave.type} ${unit} left.`;
}
