import { NgModule, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HolidaysModule } from './holidays/holidays.module';
import { HttpErrorInterceptor } from './core/http-error.interceptor';

// Started on Angular 15 as an NgModule app and upgraded release by release to 22.
// HttpClientModule was replaced by provideHttpClient(withInterceptorsFromDi()) by the v18 update,
// so the class-based interceptor below still works unchanged.
@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AppRoutingModule, HolidaysModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: HttpErrorInterceptor, multi: true },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
