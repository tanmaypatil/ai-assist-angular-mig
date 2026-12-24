import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { map, tap } from 'rxjs/operators';

import { API_BASE, PAGE_SIZE } from './constants';
import { LeaveRequest, LeaveStatus, NewLeaveRequest, Page } from './models';

const URL = `${API_BASE}/leaves`;

@Injectable({ providedIn: 'root' })
export class LeaveService {
  private readonly changed = new Subject<void>();

  /** Tells when a request was created or its status changed. */
  readonly changed$: Observable<void> = this.changed.asObservable();

  constructor(private http: HttpClient) {}

  /** One employee's requests, newest first. */
  mine(empId: string, page: number): Observable<Page<LeaveRequest>> {
    return this.page({ empId, _sort: 'createdAt,id', _order: 'desc,desc' }, page);
  }

  /** Pending requests of a supervisor's direct reports. gridParams: sort order and column filters. */
  pendingFor(supervisorId: string, page: number, gridParams: Record<string, string>): Observable<Page<LeaveRequest>> {
    return this.page({ supervisorId, status: 'Pending', ...gridParams }, page);
  }

  /** The same requests, all pages at once (CSV export). */
  allPendingFor(supervisorId: string, gridParams: Record<string, string>): Observable<LeaveRequest[]> {
    const params = new HttpParams({ fromObject: { supervisorId, status: 'Pending', ...gridParams } });
    return this.http.get<LeaveRequest[]>(URL, { params });
  }

  pendingCount(supervisorId: string): Observable<number> {
    return this.page({ supervisorId, status: 'Pending' }, 1).pipe(map((page) => page.total));
  }

  /** Pending and approved requests of one employee (for the overlap and balance rules). */
  active(empId: string): Observable<LeaveRequest[]> {
    const params = new HttpParams({ fromObject: { empId, status: ['Pending', 'Approved'] } });
    return this.http.get<LeaveRequest[]>(URL, { params });
  }

  /** Latest requests of one employee, by leave date. */
  recentFor(empId: string, limit: number): Observable<LeaveRequest[]> {
    const params = new HttpParams({ fromObject: { empId, _sort: 'from', _order: 'desc', _limit: limit } });
    return this.http.get<LeaveRequest[]>(URL, { params });
  }

  /** Requests of any status that touch a date range, for the calendar. */
  between(from: string, to: string): Observable<LeaveRequest[]> {
    const params = new HttpParams({ fromObject: { from_lte: to, to_gte: from } });
    return this.http.get<LeaveRequest[]>(URL, { params });
  }

  create(request: NewLeaveRequest): Observable<LeaveRequest> {
    return this.http.post<LeaveRequest>(URL, request).pipe(tap(() => this.changed.next()));
  }

  setStatus(leave: LeaveRequest, status: LeaveStatus, comment?: string): Observable<LeaveRequest> {
    const changes = comment === undefined ? { status } : { status, comment };
    return this.http.patch<LeaveRequest>(`${URL}/${leave.id}`, changes).pipe(tap(() => this.changed.next()));
  }

  private page(filters: Record<string, string>, page: number): Observable<Page<LeaveRequest>> {
    const params = new HttpParams({ fromObject: { ...filters, _page: page, _limit: PAGE_SIZE } });
    return this.http.get<LeaveRequest[]>(URL, { params, observe: 'response' }).pipe(
      map((response) => ({
        items: response.body ?? [],
        total: Number(response.headers.get('X-Total-Count')),
      })),
    );
  }
}
