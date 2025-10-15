// src/app/interceptors/auth.interceptor.ts
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/authService/auth.service';
import { catchError, switchMap, throwError } from 'rxjs';
import { Router } from '@angular/router';

export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Skip interceptor for requests to public endpoints
  const isPublicEndpoint =
    req.url.includes('/login') ||
    req.url.includes('/register') ||
    req.url.includes('/public');

  // Skip interceptor for token refresh request to avoid infinite loop
  const isRefreshRequest = req.url.includes('/refresh-token');

  if (isPublicEndpoint || isRefreshRequest) {
    console.log('🌐 Public endpoint or refresh request:', req.url);
    return next(req);
  }

  const token = localStorage.getItem('token');

  console.log(`🔐 Request to ${req.url}`);
  console.log(`🔑 Token exists: ${!!token}`);

  if (token) {
    // ✅ Vérification safe du contenu du token
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      console.log('✅ Payload JWT :', payload);

      // Check token expiration
      const expiryDate = new Date(payload.exp * 1000);
      const now = new Date();

      if (expiryDate < now) {
        console.error('⏱️ Token has expired!', {
          expiryDate,
          now,
          diff: (expiryDate.getTime() - now.getTime()) / 1000 + ' seconds'
        });

        // Redirect to login when token is expired
        console.log('🚪 Redirecting to login due to expired token');
        authService.logout();
        router.navigate(['/login']);
        return throwError(() => new Error('Token expired'));
      }
    } catch (err) {
      console.warn('❌ Token invalide ou mal formé', err);
    }

    // Add the Authorization header
    console.log('🔒 Adding Authorization header');

    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log('📤 Final request headers:', authReq.headers.keys().map(key => `${key}: ${authReq.headers.get(key)}`));

    return next(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        // If we get a 401 Unauthorized error
        if (error.status === 401) {
          console.log('🔄 Unauthorized error. Logging out and redirecting to login.');
          // Just logout and redirect to login
          authService.logout();
          router.navigate(['/login']);
        }
        return throwError(() => error);
      })
    );
  } else {
    console.warn('⚠️ No token found in localStorage for authenticated request');
    // Redirect to login
    router.navigate(['/login']);
  }

  // If we get here, no token was found
  console.log('📤 Request proceeding without auth token');
  return next(req);
};
