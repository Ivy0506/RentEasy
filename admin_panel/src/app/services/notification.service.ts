import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { Notification, NotificationRole, NotificationPreferences } from '../models/notification.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = `${environment.apiUrl}/notifications`;
  private alertsSubject = new BehaviorSubject<Notification[]>([]);

  constructor(private http: HttpClient) {}

  // Main method to get notifications (auto-filtered by backend for current user)
  getNotifications(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.apiUrl).pipe(
      map(notifications => {
        this.setAlerts(notifications);
        return notifications;
      })
    );
  }

  // Query notifications for a specific user/role/agency (for backoffice use)
  getNotificationsByUserRoleAgency(userId: string, role: NotificationRole, agencyId?: string): Observable<Notification[]> {
    return this.http.post<Notification[]>(`${this.apiUrl}/by-user`, {
      userId,
      role,
      agencyId
    });
  }

  // Get notifications for super admin
  getSuperAdminNotifications(): Observable<Notification[]> {
    return this.getNotificationsByUserRoleAgency('', NotificationRole.SUPER_ADMIN);
  }

  // Get notifications for agency admin (ADMIN_AGENCE)
  getAgencyAdminNotifications(agencyId: string): Observable<Notification[]> {
    return this.getNotificationsByUserRoleAgency('', NotificationRole.ADMIN_AGENCE, agencyId);
  }

  // Mark all notifications as read
  markAllAsRead(): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/mark-all-read`, {});
  }

  // Unread count
  getUnreadCount(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/unread-count`);
  }

  setAlerts(alerts: Notification[]) {
    this.alertsSubject.next(alerts);
  }

  getAlerts(): Observable<Notification[]> {
    return this.alertsSubject.asObservable();
  }

  markAsRead(notificationId: string): Observable<Notification> {
    return this.http.put<Notification>(`${this.apiUrl}/${notificationId}/mark-read`, {}).pipe(
      map(updatedNotification => {
        const currentAlerts = this.alertsSubject.value;
        const updatedAlerts = currentAlerts.map(alert => 
          alert.id === notificationId ? { ...alert, read: true } : alert
        );
        this.setAlerts(updatedAlerts);
        return updatedNotification;
      })
    );
  }

  getNotificationPreferences(): Observable<NotificationPreferences> {
    return this.http.get<NotificationPreferences>(`${this.apiUrl}/preferences`);
  }

  updateNotificationPreferences(preferences: NotificationPreferences): Observable<NotificationPreferences> {
    return this.http.put<NotificationPreferences>(`${this.apiUrl}/preferences`, preferences);
  }
} 