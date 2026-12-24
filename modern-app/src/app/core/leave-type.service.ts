import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_BASE } from './constants';
import { LeaveType } from './models';

@Injectable({ providedIn: 'root' })
export class LeaveTypeService {
  constructor(private http: HttpClient) {}

  all(): Observable<LeaveType[]> {
    return this.http.get<LeaveType[]>(`${API_BASE}/leaveTypes`);
  }

  save(leaveType: LeaveType): Observable<LeaveType> {
    const changes = {
      daysPerYear: leaveType.daysPerYear,
      carryForward: leaveType.carryForward,
      noticeDays: leaveType.noticeDays,
      description: leaveType.description,
    };
    return this.http.patch<LeaveType>(`${API_BASE}/leaveTypes/${leaveType.id}`, changes);
  }
}
