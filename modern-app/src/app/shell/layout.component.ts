import { ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map } from 'rxjs/operators';
import { Observable } from 'rxjs';

import { CurrentUserService } from '../core/current-user.service';
import { ErrorService } from '../core/error.service';
import { BreadcrumbService } from './breadcrumb.service';

const COLLAPSED_KEY = 'leave.navCollapsed';

/** The frame around every screen: left menu, error banner and breadcrumbs. */
@Component({
  selector: 'app-layout',
  standalone: false,
  templateUrl: './layout.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LayoutComponent {
  readonly error$: Observable<string | null>;
  navCollapsed = localStorage.getItem(COLLAPSED_KEY) === 'true';

  constructor(
    private router: Router,
    private currentUser: CurrentUserService,
    private errors: ErrorService,
    private breadcrumbs: BreadcrumbService,
  ) {
    this.error$ = this.errors.message$;

    // Another screen: new breadcrumbs, and the old error is gone. A change of page number or
    // filter (only the part after "?") is the same screen.
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.split('?')[0]),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe((path) => this.onScreenChange(path));

    this.currentUser.switched$.pipe(takeUntilDestroyed()).subscribe(() => this.leaveSupervisorScreen());
  }

  setCollapsed(collapsed: boolean): void {
    this.navCollapsed = collapsed;
    localStorage.setItem(COLLAPSED_KEY, String(collapsed));
  }

  dismissError(): void {
    this.errors.clear();
  }

  private onScreenChange(path: string): void {
    const data = this.currentScreen().data;
    this.breadcrumbs.build(data['title'], data['crumbs'] ?? [], path);
    this.errors.clear();
  }

  /** After switching to an employee, supervisor-only screens are no longer allowed. */
  private leaveSupervisorScreen(): void {
    if (this.currentScreen().data['supervisorOnly'] && !this.currentUser.isSupervisor) {
      this.router.navigateByUrl('/apply');
    }
  }

  /** The innermost active route: the screen inside this frame. */
  private currentScreen(): ActivatedRouteSnapshot {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) { route = route.firstChild; }
    return route;
  }
}
