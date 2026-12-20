import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Observable } from 'rxjs';

import { CurrentUserService } from './core/current-user.service';
import { ErrorService } from './core/error.service';

@Component({
  selector: 'app-root',
  standalone: false,
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  // Added by the Angular 22 update: keeps the pre-22 behaviour (check on every change detection pass).
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AppComponent {
  isHrAdmin$: Observable<boolean>;
  error$: Observable<string | null>;

  constructor(private currentUser: CurrentUserService, private errors: ErrorService) {
    this.isHrAdmin$ = this.currentUser.isHrAdmin$;
    this.error$ = this.errors.message$;
  }

  toggleHrAdmin(checked: boolean): void {
    this.currentUser.setHrAdmin(checked);
  }

  dismissError(): void {
    this.errors.clear();
  }
}
