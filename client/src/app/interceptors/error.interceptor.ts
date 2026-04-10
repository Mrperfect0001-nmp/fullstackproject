import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService, private toast: ToastService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401 && !req.url.includes('/auth/')) {
          // try refresh once
          return this.auth.refresh().pipe(
            switchMap((res) => {
              this.auth.setAccessToken(res.data.accessToken);
              const cloned = req.clone({
                setHeaders: {
                  Authorization: `Bearer ${res.data.accessToken}`,
                },
              });
              return next.handle(cloned);
            }),
            catchError(() => {
              this.auth.clear();
              return throwError(() => err);
            })
          );
        }

        if (err.status === 403) {
          this.toast.show('Forbidden: you do not have permission to perform this action', 'error');
        }
        if (err.status === 429) {
          this.toast.show('Too many requests. Please wait a moment before trying again.', 'error');
        }
        if (err.status === 500) {
          this.toast.show('Server error occurred. Please try again later.', 'error');
        }

        return throwError(() => err);
      })
    );
  }
}
