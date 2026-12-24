import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { CurrentUserService } from './current-user.service';

/** Employees who open a supervisor screen go to Apply for leave instead. */
@Injectable({ providedIn: 'root' })
export class SupervisorGuard implements CanActivate {
  constructor(private currentUser: CurrentUserService, private router: Router) {}

  canActivate(): Observable<boolean | UrlTree> {
    // Angular runs guards before resolvers, so the guard waits for the user itself.
    return this.currentUser.ready().pipe(
      map(() => this.currentUser.isSupervisor ? true : this.router.parseUrl('/apply')),
    );
  }
}
