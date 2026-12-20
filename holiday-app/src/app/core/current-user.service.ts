import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/** There is no real login: the header checkbox says whether you are an HR admin. Kept in localStorage. */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private static readonly STORAGE_KEY = 'holiday.isHrAdmin';
  private readonly hrAdmin = new BehaviorSubject<boolean>(
    localStorage.getItem(CurrentUserService.STORAGE_KEY) === 'true');

  readonly isHrAdmin$: Observable<boolean> = this.hrAdmin.asObservable();

  get isHrAdmin(): boolean {
    return this.hrAdmin.value;
  }

  setHrAdmin(value: boolean): void {
    localStorage.setItem(CurrentUserService.STORAGE_KEY, String(value));
    this.hrAdmin.next(value);
  }
}
