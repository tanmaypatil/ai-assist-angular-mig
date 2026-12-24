import { ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, merge } from 'rxjs';
import { catchError, startWith, switchMap } from 'rxjs/operators';

import { CurrentUserService } from '../core/current-user.service';
import { RecentAction } from '../core/models';
import { RecentActionsService } from '../core/recent-actions.service';

/** "Recent actions" panel in the left menu: the current user's last 5 actions, newest first. */
@Component({
  selector: 'app-recent-actions',
  standalone: false,
  templateUrl: './recent-actions.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class RecentActionsComponent {
  actions: RecentAction[] = [];

  constructor(recentActions: RecentActionsService, currentUser: CurrentUserService) {
    // Load now, after every new action, and after switching user.
    merge(recentActions.changed$, currentUser.switched$).pipe(
      startWith(undefined),
      switchMap(() => recentActions.latest().pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((actions) => { this.actions = actions; });
  }
}
