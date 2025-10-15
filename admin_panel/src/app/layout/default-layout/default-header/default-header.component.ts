import { CommonModule, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, OnInit, OnDestroy } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../services/authService/auth.service';
import { User } from '../../../models/user';
import { environment } from '../../../../environments/environment';
import { NotificationService } from '../../../services/notification.service';
import { Subscription } from 'rxjs';
import { Notification, NotificationRole } from '../../../models/notification.model';
import { MessageService } from '../../../services/message.service';

import {
  AvatarComponent,
  BadgeComponent,
  BreadcrumbRouterComponent,
  ColorModeService,
  ContainerComponent,
  DropdownComponent,
  DropdownDividerDirective,
  DropdownHeaderDirective,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective,
  HeaderComponent,
  HeaderNavComponent,
  HeaderTogglerDirective,
  NavItemComponent,
  SidebarToggleDirective
} from '@coreui/angular';

import { IconDirective } from '@coreui/icons-angular';

@Component({
  selector: 'app-default-header',
  templateUrl: './default-header.component.html',
  styleUrls: ['./default-header.component.scss'],
  imports: [CommonModule, ContainerComponent, HeaderTogglerDirective, SidebarToggleDirective, IconDirective, HeaderNavComponent, RouterLink, NgTemplateOutlet, BreadcrumbRouterComponent, DropdownComponent, DropdownToggleDirective, AvatarComponent, DropdownMenuDirective, DropdownItemDirective, DropdownDividerDirective]
})
export class DefaultHeaderComponent extends HeaderComponent implements OnInit, OnDestroy {

  readonly #colorModeService = inject(ColorModeService);
  readonly colorMode = this.#colorModeService.colorMode;

  readonly colorModes = [
    { name: 'light', text: 'Light', icon: 'cilSun' },
    { name: 'dark', text: 'Dark', icon: 'cilMoon' },
    { name: 'auto', text: 'Auto', icon: 'cilContrast' }
  ];

  readonly icons = computed(() => {
    const currentMode = this.colorMode();
    return this.colorModes.find(mode => mode.name === currentMode)?.icon ?? 'cilSun';
  });

  currentUser: User | null = null;
  userImage: string | null = null;
  newReservationsCount: number = 0;
  alerts: any[] = [];
  private alertsSub: Subscription | undefined;
  notifications: Notification[] = [];
  unreadCount = 0;
  private notificationsSub: Subscription | null = null;
  currentRole: NotificationRole = NotificationRole.SUPER_ADMIN; // Set this based on user role
  unreadMessageCount: number = 0;

  notificationTypeMap: { [key: string]: { icon: string, label: string } } = {
    'FAIBLE_RESERVATION': { icon: 'icon-warning', label: 'Taux de réservation faible' },
    'AGENCY_PAYMENT_RECEIVED': { icon: 'icon-credit-card', label: 'Paiement reçu' },
    'NEW_USER_REGISTRATION': { icon: 'icon-user', label: 'Nouvel utilisateur inscrit' },
    'NEW_VEHICLE_ADDED': { icon: 'icon-car', label: 'Nouveau véhicule ajouté' },
    'RESERVATION_CREATED': { icon: 'icon-calendar', label: 'Nouvelle réservation' },
    'RESERVATION_MODIFIED': { icon: 'icon-calendar', label: 'Réservation modifiée' },
    'RESERVATION_CANCELLED': { icon: 'icon-calendar', label: 'Réservation annulée' },
    'CLIENT_ISSUE_REPORTED': { icon: 'icon-warning', label: 'Problème signalé par un client' },
    'VEHICLE_RETURN_DELAYED': { icon: 'icon-warning', label: 'Retour de véhicule en retard' },
    'ROLE_PERMISSION_CHANGED': { icon: 'icon-user', label: 'Changement de rôle' },
    'PAYMENT_RECEIVED': { icon: 'icon-credit-card', label: 'Paiement reçu' },
    'PAYMENT_FAILED': { icon: 'icon-credit-card', label: 'Échec de paiement' },
    'PAYMENT_REFUNDED': { icon: 'icon-credit-card', label: 'Remboursement effectué' },
    'NEW_AGENCY_ADDED': { icon: 'icon-user', label: 'Nouvelle agence ajoutée' },
    'NEW_ADMIN_ADDED': { icon: 'icon-user', label: 'Nouvel admin ajouté' },
    'VEHICLE_STATUS_CHANGED': { icon: 'icon-car', label: 'Statut du véhicule modifié' },
    // Add more as needed
  };

  constructor(
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router,
    private messageService: MessageService
  ) {
    super();
    this.loadCurrentUser();
  }

  ngOnInit(): void {
    this.alertsSub = this.notificationService.getAlerts().subscribe(alerts => {
      this.alerts = alerts;
      console.log('Header received alerts:', alerts); // Debug log
    });

    this.notificationService.getNotifications().subscribe({
      next: (notifications: Notification[]) => {
        this.notifications = notifications;
        this.updateUnreadCount();
      },
      error: (error: any) => {
        console.error('Error loading notifications:', error);
      }
    });

    // Subscribe to notification updates
    this.notificationsSub = this.notificationService.getAlerts().subscribe(notifications => {
      this.notifications = notifications;
      this.updateUnreadCount();
    });
    this.loadUnreadMessageCount();
  }

  ngOnDestroy(): void {
    this.alertsSub?.unsubscribe();
    if (this.notificationsSub) {
      this.notificationsSub.unsubscribe();
    }
  }

  public sidebarId = () => 'sidebar1';

  loadCurrentUser() {
    this.authService.getCurrentUser().subscribe({
      next: (user: any) => {
        // Defensive mapping in case some fields are missing
        this.currentUser = {
          id: user.id,
          email: user.email,
          nom: user.nom || '',
          prenom: user.prenom || '',
          telephone: user.telephone || '',
          actif: user.actif !== undefined ? user.actif : true,
          agenceId: user.agenceId,
          agences: user.agences,
          role: user.role,
          image: user.image,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        };
        this.userImage = user.image ? environment.apiUrl + user.image : './assets/images/default-avatar.png';
        
        // Set the current role based on user's role
        this.currentRole = user.role === 'SUPER_ADMIN' ? NotificationRole.SUPER_ADMIN : NotificationRole.ADMIN_AGENCE;
        
        // Load notifications after user is loaded
        this.loadNotifications();
      },
      error: (error) => {
        console.error('Error loading current user:', error);
      }
    });
  }

  logout() {
    this.authService.logout();
  }

  getAlertIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'FAIBLE_RESERVATION': 'warning',
      'VEHICULE_INDISPO': 'error',
      'COMMENTAIRE_CLIENT': 'comment'
    };
    return icons[type] || 'info';
  }

  getNotificationDisplay(type: string) {
    return this.notificationTypeMap[type] || { icon: 'icon-info', label: type };
  }

  get filteredAlerts() {
    // Only show notifications with a mapped type, most recent 10
    return this.alerts
      .filter(alert => !!this.notificationTypeMap[alert.type])
      .slice(0, 10);
  }

  get showAllAlerts() {
    return this.alerts.slice(0, 10);
  }

  loadNotifications() {
    this.notificationService.getNotifications().subscribe({
      next: (notifications) => {
        this.notifications = notifications;
        this.updateUnreadCount();
      },
      error: (error) => {
        console.error('Error loading notifications:', error);
      }
    });
  }

  loadUnreadMessageCount() {
    this.messageService.getUnreadMessageCount().subscribe({
      next: (response) => {
        this.unreadMessageCount = response.count;
      },
      error: (error) => {
        console.error('Error loading unread message count:', error);
        this.unreadMessageCount = 0; // Reset count on error
      }
    });
  }

  loadUnreadCount() {
    this.notificationService.getUnreadCount().subscribe({
      next: (count) => {
        this.unreadCount = count;
      },
      error: (error) => {
        console.error('Error loading unread count:', error);
      }
    });
  }

  updateUnreadCount() {
    this.unreadCount = this.notifications.filter(n => !n.read).length;
  }

  markAsRead(notification: Notification) {
    if (!notification.read) {
      this.notificationService.markAsRead(notification.id)
        .subscribe(() => {
          notification.read = true;
          this.updateUnreadCount();
        });
    }
  }

  markAllAsRead() {
    const unreadNotifications = this.notifications.filter(n => !n.read);
    unreadNotifications.forEach(notification => {
      this.notificationService.markAsRead(notification.id)
        .subscribe(() => {
          notification.read = true;
          this.updateUnreadCount();
        });
    });
  }

  navigateToNotification(notification: Notification) {
    if (notification.relatedId) {
      // Navigate based on notification type
      switch (notification.type) {
        case 'RESERVATION_CREATED':
        case 'RESERVATION_MODIFIED':
        case 'RESERVATION_CANCELLED':
          this.router.navigate(['/reservations', notification.relatedId]);
          break;
        case 'NEW_VEHICLE_ADDED':
        case 'VEHICLE_STATUS_CHANGED':
          this.router.navigate(['/vehicles', notification.relatedId]);
          break;
        // Add more cases as needed
      }
    }
    this.markAsRead(notification);
  }

  getAgencyName(notification: any): string | undefined {
    return notification.agencyName || notification.agenceNom || undefined;
  }

}
