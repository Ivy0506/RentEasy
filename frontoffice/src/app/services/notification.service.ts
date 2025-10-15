import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { tap, catchError, retry } from 'rxjs/operators';

export interface NotificationPreferences {
  emailNotifications: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  type: string;
  message: string;
  read: boolean;
  data?: any;
  createdAt: Date;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = `${environment.apiUrl}/notifications`;
  private unreadCountSubject = new BehaviorSubject<number>(0);
  unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(private http: HttpClient) {
    console.log('NotificationService initialized with API URL:', this.apiUrl);
    this.updateUnreadCount();
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Une erreur est survenue';
    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      // Erreur côté serveur
      if (error.status === 401) {
        errorMessage = 'Session expirée, veuillez vous reconnecter';
      } else if (error.status === 403) {
        errorMessage = 'Accès non autorisé';
      } else if (error.status === 404) {
        errorMessage = 'Ressource non trouvée';
      } else {
        errorMessage = `${error.status}: ${error.error?.message || 'Erreur serveur'}`;
      }
    }
    console.error('Erreur de notification:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }

  // Get all notifications for the current user
  getNotifications(): Observable<Notification[]> {
    console.log('Fetching notifications from:', this.apiUrl);
    return this.http.get<Notification[]>(this.apiUrl, { headers: this.getHeaders() }).pipe(
      tap(notifications => {
        console.log('Received notifications:', notifications);
        this.updateUnreadCount();
      }),
      retry(1),
      catchError(error => {
        console.error('Error fetching notifications:', error);
        return throwError(() => error);
      })
    );
  }

  // Mark a notification as read
  markAsRead(notificationId: string): Observable<any> {
    console.log('Attempting to mark notification as read:', notificationId);
    
    return this.http.put(
      `${this.apiUrl}/${notificationId}/mark-read`,
      {},
      { headers: this.getHeaders() }
    ).pipe(
      tap(() => {
        console.log('Notification marked as read successfully');
        this.updateUnreadCount();
      }),
      catchError(error => {
        console.error('Error marking notification as read:', error);
        return throwError(() => error);
      })
    );
  }

  // Get unread notifications count
  public updateUnreadCount() {
    if (!localStorage.getItem('access_token')) {
      console.log('No token available, skipping unread count update');
      this.unreadCountSubject.next(0);
      return;
    }

    this.http.get<number>(`${this.apiUrl}/unread-count`, { headers: this.getHeaders() }).pipe(
      retry(1),
      catchError(error => {
        console.error('Error fetching unread count:', error);
        return throwError(() => error);
      })
    ).subscribe({
      next: (count) => {
        console.log('Unread count updated:', count);
        this.unreadCountSubject.next(count);
      },
      error: (error) => {
        if (error.status === 401) {
          console.log('Session expired or unauthorized');
          this.unreadCountSubject.next(0);
        }
      }
    });
  }

  // Get notification preferences
  getNotificationPreferences(): Observable<NotificationPreferences> {
    return this.http.get<NotificationPreferences>(`${this.apiUrl}/preferences`, { headers: this.getHeaders() }).pipe(
      retry(1),
      catchError(this.handleError)
    );
  }

  // Update notification preferences
  updateNotificationPreferences(preferences: NotificationPreferences): Observable<NotificationPreferences> {
    return this.http.put<NotificationPreferences>(`${this.apiUrl}/preferences`, preferences, { headers: this.getHeaders() }).pipe(
      retry(1),
      catchError(this.handleError)
    );
  }

  // Toggle email notifications
  toggleEmailNotifications(enabled: boolean): Observable<NotificationPreferences> {
    return this.updateNotificationPreferences({ emailNotifications: enabled });
  }

  // Mark all notifications as read
  markAllAsRead(): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/all/read`, {}, { headers: this.getHeaders() }).pipe(
      tap(() => {
        console.log('All notifications marked as read');
        this.updateUnreadCount();
      }),
      retry(1),
      catchError(error => {
        console.error('Error marking all notifications as read:', error);
        return throwError(() => error);
      })
    );
  }

  // Delete a notification
  deleteNotification(notificationId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${notificationId}`, { headers: this.getHeaders() }).pipe(
      tap(() => {
        console.log('Notification deleted:', notificationId);
        this.updateUnreadCount();
      }),
      retry(1),
      catchError(error => {
        console.error('Error deleting notification:', error);
        return throwError(() => error);
      })
    );
  }

  // Delete all notifications
  deleteAllNotifications(): Observable<void> {
    return this.http.delete<void>(this.apiUrl, { headers: this.getHeaders() }).pipe(
      tap(() => this.updateUnreadCount()),
      retry(1),
      catchError(this.handleError)
    );
  }

  // Get current unread count value
  getCurrentUnreadCount(): number {
    return this.unreadCountSubject.value;
  }
} 