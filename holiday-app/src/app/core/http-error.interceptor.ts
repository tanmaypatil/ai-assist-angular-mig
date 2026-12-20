import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { ErrorService } from './error.service';

/** Shows the app-wide banner for any failed request. Class-based, as written in the Angular 15 days. */
@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  constructor(private errors: ErrorService) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 404) {
          this.errors.show(error.status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : `The server had a problem (error ${error.status}). Please try again.`);
        }
        return throwError(() => error);
      }),
    );
  }
}
