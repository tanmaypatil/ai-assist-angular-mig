import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { EMPTY, Observable, merge, of } from 'rxjs';
import { catchError, startWith, switchMap } from 'rxjs/operators';

import { CurrentUserService } from '../core/current-user.service';
import { LeaveService } from '../core/leave.service';

interface MenuItem {
  path: string;
  label: string;
  letter: string;            // shown instead of the label when the menu is collapsed
  testId: string;
  supervisorOnly: boolean;
  showsPendingCount: boolean;
}

const MENU: MenuItem[] = [
  { path: '/apply', label: 'Apply for leave', letter: 'A', testId: 'nav-apply', supervisorOnly: false, showsPendingCount: false },
  { path: '/employees', label: 'Employees', letter: 'E', testId: 'nav-employees', supervisorOnly: false, showsPendingCount: false },
  { path: '/calendar', label: 'Leave calendar', letter: 'C', testId: 'nav-calendar', supervisorOnly: false, showsPendingCount: false },
  { path: '/approvals', label: 'Approvals', letter: 'P', testId: 'nav-approvals', supervisorOnly: true, showsPendingCount: true },
  { path: '/admin/leave-types', label: 'Leave types', letter: 'T', testId: 'nav-leave-types', supervisorOnly: true, showsPendingCount: false },
  { path: '/admin/organisation', label: 'Organisation', letter: 'O', testId: 'nav-organisation', supervisorOnly: true, showsPendingCount: false },
];

/** Left menu: links by role, the active item, the pending-approvals badge and the recent actions. */
@Component({
  selector: 'app-side-nav',
  standalone: false,
  templateUrl: './side-nav.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class SideNavComponent {
  @Input({ required: true }) collapsed = false;
  @Output() readonly collapsedChange = new EventEmitter<boolean>();

  pendingCount = 0;

  constructor(private router: Router, private currentUser: CurrentUserService, private leaveService: LeaveService) {
    // Count now, after every change to a request, and after switching user.
    merge(this.leaveService.changed$, this.currentUser.switched$).pipe(
      startWith(undefined),
      switchMap(() => this.countPending().pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((count) => { this.pendingCount = count; });
  }

  get items(): MenuItem[] {
    return MENU.filter((item) => !item.supervisorOnly || this.currentUser.isSupervisor);
  }

  /** /employees stays active on child pages such as /employees/E1003. */
  isActive(path: string): boolean {
    const [currentPath] = this.router.url.split('?');
    return currentPath === path || currentPath.startsWith(path + '/');
  }

  private countPending(): Observable<number> {
    return this.currentUser.isSupervisor ? this.leaveService.pendingCount(this.currentUser.current.id) : of(0);
  }
}
