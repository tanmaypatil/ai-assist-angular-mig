import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { EMPTY, Observable, Subject } from 'rxjs';
import { catchError, concatMap, map, switchMap } from 'rxjs/operators';

import { API_BASE } from './constants';
import { CurrentUserService } from './current-user.service';
import { ActionType, RecentAction } from './models';

const URL = `${API_BASE}/actions`;
const LIMIT = 5;

interface NewAction {
  type: ActionType;
  label: string;
  url: string;
}

/** The current user's recent actions, stored in the API. */
@Injectable({ providedIn: 'root' })
export class RecentActionsService {
  private readonly toRecord = new Subject<NewAction>();
  private readonly changed = new Subject<void>();

  /** Tells when an action was recorded. */
  readonly changed$: Observable<void> = this.changed.asObservable();

  constructor(private http: HttpClient, private currentUser: CurrentUserService) {
    // Actions are recorded one after the other, in the order they happened, even when the user
    // has already left the screen. This service lives as long as the app, so it never unsubscribes.
    this.toRecord.pipe(
      concatMap((action) => this.record(action).pipe(
        catchError(() => EMPTY),   // the banner shows the error; the next action must still be recorded
      )),
    ).subscribe(() => this.changed.next());
  }

  /** The last 5 actions, newest first. */
  latest(): Observable<RecentAction[]> {
    const params = new HttpParams({
      fromObject: { userId: this.currentUser.current.id, _sort: 'id', _order: 'desc', _limit: LIMIT },
    });
    return this.http.get<RecentAction[]>(URL, { params });
  }

  add(type: ActionType, label: string, url: string): void {
    this.toRecord.next({ type, label, url });
  }

  private record(action: NewAction): Observable<void> {
    return this.latest().pipe(
      switchMap(([previous]) => {
        // Viewing the same page twice in a row is one action, not two.
        const sameViewAgain = action.type === 'viewed' && previous?.type === 'viewed' && previous.url === action.url;
        if (sameViewAgain) { return EMPTY; }
        const newAction = { userId: this.currentUser.current.id, ...action, at: new Date().toISOString() };
        return this.http.post(URL, newAction).pipe(map(() => undefined));
      }),
    );
  }
}
