import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable } from 'rxjs';

import { CurrentUserService } from './current-user.service';
import { Employee } from './models';

/** Every screen waits for the current user before it opens. */
@Injectable({ providedIn: 'root' })
export class CurrentUserResolver implements Resolve<Employee> {
  constructor(private currentUser: CurrentUserService) {}

  resolve(): Observable<Employee> {
    return this.currentUser.ready();
  }
}
