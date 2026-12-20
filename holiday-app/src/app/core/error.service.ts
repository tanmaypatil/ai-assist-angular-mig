import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/** The one app-wide error message shown in the banner. */
@Injectable({ providedIn: 'root' })
export class ErrorService {
  private readonly message = new BehaviorSubject<string | null>(null);
  readonly message$: Observable<string | null> = this.message.asObservable();

  show(text: string): void {
    this.message.next(text);
  }

  clear(): void {
    this.message.next(null);
  }
}
