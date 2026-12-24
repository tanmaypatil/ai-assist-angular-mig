import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { map, shareReplay, tap } from 'rxjs/operators';

import { API_BASE } from './constants';
import { Employee } from './models';

const STORAGE_KEY = 'leave.currentUserId';
const DEFAULT_USER = 'E1003';

/**
 * Who is using the app. There is no real login: the switcher in the header picks a person.
 * The choice is kept in localStorage, so a reload keeps the same user.
 * Screens open only after ready() has answered, so they can use current directly.
 */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private employees: Employee[] = [];
  private user: Employee | null = null;
  private readonly switched = new Subject<void>();

  /** Tells when someone picks another user in the header. */
  readonly switched$: Observable<void> = this.switched.asObservable();

  /** Loads all employees once; everyone who asks gets the same answer. */
  private readonly firstLoad$: Observable<Employee>;

  constructor(private http: HttpClient) {
    this.firstLoad$ = this.loadEmployees(() => localStorage.getItem(STORAGE_KEY)).pipe(shareReplay(1));
  }

  ready(): Observable<Employee> {
    return this.firstLoad$;
  }

  /** Reads the employees again: balances change after an approval. */
  refresh(): Observable<Employee> {
    return this.loadEmployees(() => this.current.id);
  }

  get current(): Employee {
    if (!this.user) { throw new Error('The current user is used before ready() has answered.'); }
    return this.user;
  }

  get all(): Employee[] {
    return this.employees;
  }

  get isSupervisor(): boolean {
    return this.user !== null && this.user.role === 'supervisor';
  }

  findById(id: string | null): Employee | null {
    return this.employees.find((employee) => employee.id === id) ?? null;
  }

  switchTo(id: string): void {
    const user = this.findById(id);
    if (!user) { return; }
    localStorage.setItem(STORAGE_KEY, id);
    this.user = user;
    this.switched.next();
  }

  private loadEmployees(readUserId: () => string | null): Observable<Employee> {
    return this.http.get<Employee[]>(`${API_BASE}/employees`).pipe(
      tap((employees) => {
        this.employees = employees;
        this.user = this.findById(readUserId()) ?? this.findById(DEFAULT_USER);
      }),
      map(() => this.current),
    );
  }
}
