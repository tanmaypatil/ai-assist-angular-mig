import { Injectable } from '@angular/core';
import {
  HttpContextToken, HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { ErrorService } from './error.service';

/** Error codes a request expects, e.g. [404] when looking up an unknown employee. They show no banner. */
export const EXPECTED_ERRORS = new HttpContextToken<number[]>(() => []);

function messageFor(status: number): string {
  if (status <= 0) { return 'Could not reach the server. Check your connection and try again.'; }
  if (status >= 500) { return `The server had a problem (error ${status}). Please try again.`; }
  return `The request could not be completed (error ${status}). Please try again.`;
}

/** Shows the app-wide banner for any failed request. The screen itself is left as it was. */
@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  constructor(private errors: ErrorService) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        const expected = request.context.get(EXPECTED_ERRORS).includes(error.status);
        if (!expected) { this.errors.show(messageFor(error.status)); }
        return throwError(() => error);   // callers still see the failure
      }),
    );
  }
}
