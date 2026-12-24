import { ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CurrentUserService } from './core/current-user.service';
import { Employee } from './core/models';

/** The header with the "Signed in as" switcher, and the page below it. */
@Component({
  selector: 'app-root',
  standalone: false,
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AppComponent {
  employees: Employee[] = [];
  selectedUserId = '';

  constructor(private currentUser: CurrentUserService) {
    this.currentUser.ready().pipe(takeUntilDestroyed()).subscribe((user) => {
      this.employees = this.currentUser.all;
      this.selectedUserId = user.id;
    });
  }

  userLabel(employee: Employee): string {
    const role = employee.role === 'supervisor' ? ', supervisor' : '';
    return `${employee.name} (${employee.id})${role}`;
  }

  switchUser(event: Event): void {
    this.selectedUserId = (event.target as HTMLSelectElement).value;
    this.currentUser.switchTo(this.selectedUserId);
  }
}
