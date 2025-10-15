import { Component, OnInit } from '@angular/core';
import { NotificationService } from '../../services/notification.service';
import { NotificationType, NotificationRole, NotificationConfig, NotificationPreferences } from '../../models/notification.model';

@Component({
  selector: 'app-notification-settings',
  templateUrl: './notification-settings.component.html',
  styleUrls: ['./notification-settings.component.scss']
})
export class NotificationSettingsComponent implements OnInit {
  notificationConfigs: NotificationConfig[] = [
    // Super Admin Notifications
    {
      type: NotificationType.NEW_USER_REGISTRATION,
      description: 'New user (client or admin) registered',
      defaultRecipient: NotificationRole.SUPER_ADMIN,
      exampleTrigger: 'User signs up',
      enabled: true
    },
    {
      type: NotificationType.NEW_VEHICLE_ADDED,
      description: 'New vehicle added to any agency',
      defaultRecipient: NotificationRole.SUPER_ADMIN,
      exampleTrigger: 'Vehicle created',
      enabled: true
    },
    // Add more notification configs here...
  ];

  preferences: NotificationPreferences | null = null;
  currentRole: NotificationRole = NotificationRole.SUPER_ADMIN;
  agencyId?: string;

  constructor(private notificationService: NotificationService) {}

  ngOnInit() {
    this.loadPreferences();
  }

  loadPreferences() {
    this.notificationService.getNotificationPreferences(this.currentRole, this.agencyId)
      .subscribe(prefs => {
        this.preferences = prefs;
        this.updateConfigsEnabledState();
      });
  }

  updateConfigsEnabledState() {
    if (this.preferences) {
      this.notificationConfigs.forEach(config => {
        config.enabled = this.preferences!.enabledNotifications.includes(config.type);
      });
    }
  }

  toggleNotification(config: NotificationConfig) {
    if (!this.preferences) return;

    const index = this.preferences.enabledNotifications.indexOf(config.type);
    if (index === -1) {
      this.preferences.enabledNotifications.push(config.type);
    } else {
      this.preferences.enabledNotifications.splice(index, 1);
    }

    this.notificationService.updateNotificationPreferences(this.preferences)
      .subscribe(updatedPrefs => {
        this.preferences = updatedPrefs;
        this.updateConfigsEnabledState();
      });
  }

  changeRole(role: NotificationRole) {
    this.currentRole = role;
    this.loadPreferences();
  }
} 