import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';

import { CurrentUserService } from './current-user.service';

/** Only HR admins may add or edit holidays; everyone else goes back to the list. */
@Injectable({ providedIn: 'root' })
export class HrAdminGuard implements CanActivate {
  constructor(private currentUser: CurrentUserService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    return this.currentUser.isHrAdmin ? true : this.router.parseUrl('/holidays');
  }
}
