import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private router: Router) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const isDevelopmentMode = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    
    if (isDevelopmentMode) {
      console.log(`API Request: ${request.method} ${request.url}`);
    }
    
    // Check if this is an auth-related URL
    const isAuthUrl = request.url.includes('/auth/');
    
    // Get token from localStorage
    let token = localStorage.getItem('access_token');
    
    if (!token) {
      // Try to get token from user object as fallback
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user && user.token) {
            token = user.token;
            // Sync the token to access_token storage
            localStorage.setItem('access_token', user.token);
          }
        } catch (e) {
          console.error('Error parsing user data:', e);
        }
      }
    }
    
    // Add token to non-auth requests if it exists
    if (token && !isAuthUrl) {
      try {
        // Remove Bearer prefix if present for validation
        const tokenToValidate = token.startsWith('Bearer ') ? token.substring(7) : token;
        
        // Validate token format
        const parts = tokenToValidate.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          
          // Check token expiration
          if (payload.exp && payload.exp * 1000 < Date.now()) {
            console.warn('Token has expired');
            this.handleTokenExpiration();
            return next.handle(request).pipe(
              catchError(error => throwError(() => error))
            );
          }
          
          // Check role for protected endpoints
          if (request.url.includes('/wishlist') || 
              request.url.includes('/reservations') || 
              request.url.includes('/favoris')) {
            if (!payload.role || payload.role !== 'client') {
              console.warn(`Invalid role for protected resource: ${payload.role}`);
              this.handleInvalidRole();
              return next.handle(request).pipe(
                catchError(error => throwError(() => error))
              );
            }
          }
          
          // Add token to request headers
          request = request.clone({
            setHeaders: {
              Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
              'Accept': 'application/json',
              'Content-Type': 'application/json'
            }
          });
          
          if (isDevelopmentMode) {
            console.log('Token added to request headers');
            console.log('Request URL:', request.url);
            console.log('Headers:', request.headers.keys());
            console.log('User role:', payload.role);
          }
        } else {
          console.error('Invalid token format');
          this.handleTokenExpiration();
        }
      } catch (e) {
        console.error('Error processing token:', e);
        this.handleTokenExpiration();
      }
    }
    
    return next.handle(request).pipe(
      tap(event => {
        if (isDevelopmentMode && event.type !== 0) {
          console.log('API Response received:', event);
        }
      }),
      catchError((error: HttpErrorResponse) => {
        if (isDevelopmentMode) {
          console.error(`API Error (${error.status}):`, error);
        }
        
        if (error.status === 401) {
          // Don't redirect for auth URLs
          if (!isAuthUrl) {
            this.handleTokenExpiration();
          }
        } else if (error.status === 403) {
          // Handle forbidden error
          if (!isAuthUrl) {
            this.handleForbiddenError();
          }
        }
        
        return throwError(() => error);
      })
    );
  }

  private handleTokenExpiration() {
    // Clear auth data
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    
    // Redirect to login
    this.router.navigate(['/login'], {
      queryParams: {
        tokenExpired: true,
        returnUrl: window.location.pathname
      }
    });
  }

  private handleInvalidRole() {
    // Clear auth data
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    
    // Redirect to login
    this.router.navigate(['/login'], {
      queryParams: {
        authError: 'forbidden',
        message: 'Vous n\'avez pas les permissions nécessaires pour accéder à cette ressource.',
        returnUrl: window.location.pathname
      }
    });
  }

  private handleForbiddenError() {
    // Clear auth data
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    
    // Redirect to login
    this.router.navigate(['/login'], {
      queryParams: {
        authError: 'forbidden',
        message: 'Accès refusé. Veuillez vous reconnecter avec un compte ayant les permissions nécessaires.',
        returnUrl: window.location.pathname
      }
    });
  }
} 