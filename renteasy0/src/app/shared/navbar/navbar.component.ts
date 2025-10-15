import { Component, OnInit, OnDestroy, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { NotificationService, Notification, NotificationPreferences } from '../../services/notification.service';
import { Subscription, interval } from 'rxjs';
import { MessageService } from '../../services/message.service';
declare var bootstrap: any;

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent implements OnInit, OnDestroy, AfterViewInit {
  isLoggedIn = false;
  user: any = null;
  notifications: Notification[] = [];
  unreadCount = 0;
  unreadMessageCount = 0;
  emailNotificationsEnabled = false;
  private subscriptions: Subscription[] = [];
  private refreshIntervalSub?: Subscription;
  private notificationDropdown: any;

  constructor(
    private auth: AuthService,
    private router: Router,
    private notificationService: NotificationService,
    private messageService: MessageService
  ) {
    // Met à jour l'état de connexion à chaque navigation
    this.subscriptions.push(
      this.router.events.subscribe(event => {
        if (event instanceof NavigationEnd) {
          this.refreshUser();
        }
      })
    );

    // Subscribe to unread count changes
    this.subscriptions.push(
      this.notificationService.unreadCount$.subscribe(
        count => this.unreadCount = count
      )
    );

    // Subscribe to unread message count changes
    this.subscriptions.push(
      this.messageService.unreadCount$.subscribe(
        (count: number) => this.unreadMessageCount = count
      )
    );
  }

  ngOnInit() {
    this.refreshUser();
    this.loadNotifications();
    this.loadNotificationPreferences();
    // Rafraîchissement auto toutes les 30s
    this.refreshIntervalSub = interval(30000).subscribe(() => {
      if (this.isLoggedIn) {
        this.loadNotifications();
      }
    });
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.refreshIntervalSub?.unsubscribe();
  }

  ngAfterViewInit() {
    // Initialiser le dropdown Bootstrap
    const dropdownElement = document.getElementById('notificationDropdown');
    if (dropdownElement) {
      this.notificationDropdown = new bootstrap.Dropdown(dropdownElement);
      
      // Écouter les événements d'ouverture/fermeture
      dropdownElement.addEventListener('show.bs.dropdown', () => {
        this.onNotificationMenuOpen();
      });
    }
  }

  refreshUser() {
    const token = localStorage.getItem('access_token');
    console.log('Access token:', token);
    
    this.isLoggedIn = this.auth.isLoggedIn();
    this.user = this.auth.getUser();
    
    console.log('User loaded:', this.user);
    console.log('isLoggedIn status:', this.isLoggedIn);

    if (this.isLoggedIn) {
      this.loadNotifications();
      this.loadNotificationPreferences();
    }
  }

  loadNotifications() {
    if (this.isLoggedIn) {
      this.notificationService.getNotifications().subscribe(
        notifications => {
          console.log('Notifications chargées:', notifications);
          this.notifications = notifications;
          // Trier les notifications par date, les plus récentes en premier
          this.notifications.sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        },
        error => console.error('Error loading notifications:', error)
      );
    }
  }

  loadNotificationPreferences() {
    if (this.isLoggedIn) {
      this.notificationService.getNotificationPreferences().subscribe(
        preferences => this.emailNotificationsEnabled = preferences.emailNotifications,
        error => console.error('Error loading notification preferences:', error)
      );
    }
  }

  toggleEmailNotifications() {
    this.notificationService.toggleEmailNotifications(!this.emailNotificationsEnabled).subscribe(
      preferences => {
        this.emailNotificationsEnabled = preferences.emailNotifications;
        console.log(`Notifications par email ${this.emailNotificationsEnabled ? 'activées' : 'désactivées'}`);
      },
      error => console.error('Error updating notification preferences:', error)
    );
  }

  markAsRead(notification: Notification, event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (!notification || !notification.id) {
      console.error('Invalid notification:', notification);
      return;
    }

    this.notificationService.markAsRead(notification.id).subscribe({
      next: () => {
        console.log('Successfully marked as read');
        notification.read = true;
        
        // Fermer le dropdown
        if (this.notificationDropdown) {
          this.notificationDropdown.hide();
        }

        // Navigation améliorée
        if (notification.type === 'PROMOTION_CREATED') {
          const data = notification.data || {};
          console.log('Navigation data:', data);

          if (data.vehiculeId) {
            // Navigation vers la page du véhicule
            this.router.navigate(['/vehicules', data.vehiculeId]).then(() => {
              console.log('Navigated to vehicle:', data.vehiculeId);
            }).catch(err => {
              console.error('Navigation error:', err);
            });
          } else if (data.promotionId) {
            // Navigation vers la promotion si pas de véhicule
            this.router.navigate(['/promotions', data.promotionId]).then(() => {
              console.log('Navigated to promotion:', data.promotionId);
            }).catch(err => {
              console.error('Navigation error:', err);
            });
          }
        }

        // Mettre à jour les notifications
        this.loadNotifications();
      },
      error: (error) => {
        console.error('Error marking as read:', error);
        this.loadNotifications();
      }
    });
  }

  markAllAsRead() {
    this.notificationService.markAllAsRead().subscribe(
      () => {
        this.notifications.forEach(n => n.read = true);
        this.loadNotifications();
      },
      error => console.error('Error marking all as read:', error)
    );
  }

  deleteNotification(notification: Notification, event: Event) {
    event.preventDefault();
    event.stopPropagation();

    this.notificationService.deleteNotification(notification.id).subscribe(
      () => {
        this.notifications = this.notifications.filter(n => n.id !== notification.id);
        this.notificationService.updateUnreadCount();
      },
      error => console.error('Error deleting notification:', error)
    );
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  onNotificationMenuOpen() {
    // Ensure notifications are loaded and marked as read when the menu is opened
    this.loadNotifications();
    this.markAllAsRead();
  }
}