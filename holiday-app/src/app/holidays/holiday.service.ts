import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { Holiday, Office } from './holiday.model';

@Injectable({ providedIn: 'root' })
export class HolidayService {
  private readonly baseUrl = '/api/holidays';

  constructor(private http: HttpClient) {}

  /** Holidays of one year, for one office (its own plus company-wide ones) or for all offices. */
  list(year: number, office: Office | ''): Observable<Holiday[]> {
    let params = new HttpParams()
      .set('date_gte', `${year}-01-01`)
      .set('date_lte', `${year}-12-31`)
      .set('_sort', 'date');
    if (office) {
      params = params.append('office', office).append('office', 'All');
    }
    return this.http.get<Holiday[]>(this.baseUrl, { params });
  }

  /** Emits null when the holiday does not exist. */
  get(id: number): Observable<Holiday | null> {
    return this.http.get<Holiday>(`${this.baseUrl}/${id}`).pipe(catchError(() => of(null)));
  }

  create(holiday: Holiday): Observable<Holiday> {
    return this.http.post<Holiday>(this.baseUrl, holiday);
  }

  update(id: number, holiday: Holiday): Observable<Holiday> {
    return this.http.put<Holiday>(`${this.baseUrl}/${id}`, { ...holiday, id });
  }
}
