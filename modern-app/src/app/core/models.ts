/** The shapes of the data the API sends and receives. */

export type LeaveKind = 'Annual' | 'Sick' | 'Casual';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface Balance {
  annual: number;
  sick: number;
  casual: number;
}

export interface Employee {
  id: string;
  name: string;
  team: string;
  department: string;
  supervisorId: string | null;
  role: 'employee' | 'supervisor';
  balance: Balance;
}

/** A leave request as the form sends it; the server adds the ID. Dates are 'YYYY-MM-DD'. */
export interface NewLeaveRequest {
  empId: string;
  empName: string;
  supervisorId: string | null;
  type: LeaveKind;
  from: string;
  to: string;
  days: number;
  reason: string;
  handOverTo: string | null;
  status: LeaveStatus;
  comment: string;
  createdAt: string;
}

export interface LeaveRequest extends NewLeaveRequest {
  id: string;
}

export interface LeaveType {
  id: string;
  name: string;
  daysPerYear: number;
  carryForward: number;
  noticeDays: number;
  description: string;
}

export type ActionType = 'applied' | 'cancelled' | 'approved' | 'rejected' | 'viewed';

export interface RecentAction {
  id: number;
  userId: string;
  type: ActionType;
  label: string;
  url: string;
  at: string;
}

/** One page of a longer list. total counts all pages. */
export interface Page<T> {
  items: T[];
  total: number;
}

export interface Crumb {
  label: string;
  path: string;
}
