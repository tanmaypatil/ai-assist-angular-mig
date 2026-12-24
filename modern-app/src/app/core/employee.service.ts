import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { API_BASE, SCROLL_PAGE_SIZE } from './constants';
import { EXPECTED_ERRORS } from './http-error.interceptor';
import { Balance, Employee, LeaveKind, Page } from './models';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  constructor(private http: HttpClient) {}

  /** One page of employees, optionally of one team. gridParams: sort order and column filters. */
  list(page: number, team: string, gridParams: Record<string, string>): Observable<Page<Employee>> {
    let params = new HttpParams({ fromObject: { _page: page, _limit: SCROLL_PAGE_SIZE, ...gridParams } });
    if (team) { params = params.set('team', team); }
    return this.http.get<Employee[]>(`${API_BASE}/employees`, { params, observe: 'response' }).pipe(
      map((response) => ({
        items: response.body ?? [],
        total: Number(response.headers.get('X-Total-Count')),
      })),
    );
  }

  /** Emits null when the ID does not exist. That is an expected answer, so it shows no error banner. */
  get(id: string): Observable<Employee | null> {
    const context = new HttpContext().set(EXPECTED_ERRORS, [404]);
    return this.http.get<Employee>(`${API_BASE}/employees/${encodeURIComponent(id)}`, { context }).pipe(
      catchError((error: HttpErrorResponse) => error.status === 404 ? of(null) : throwError(() => error)),
    );
  }

  /** Takes days off one leave type's balance. */
  deductBalance(employee: Employee, kind: LeaveKind, days: number): Observable<Employee> {
    const key = kind.toLowerCase() as keyof Balance;
    const balance: Balance = { ...employee.balance, [key]: employee.balance[key] - days };
    return this.http.patch<Employee>(`${API_BASE}/employees/${employee.id}`, { balance });
  }
}
