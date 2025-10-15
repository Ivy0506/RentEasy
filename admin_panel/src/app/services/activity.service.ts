import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Activity } from '../models/activity';

@Injectable({
  providedIn: 'root'
})
export class ActivityService {
  private apiUrl = `${environment.apiUrl}/activities`;
  private recentActivities = new BehaviorSubject<Activity[]>([]);
  private readonly STORAGE_KEY = 'recent_activities';

  constructor(private http: HttpClient) {
    this.loadActivitiesFromStorage();
  }

  private loadActivitiesFromStorage(): void {
    const storedActivities = localStorage.getItem(this.STORAGE_KEY);
    if (storedActivities) {
      try {
        const activities = JSON.parse(storedActivities);
        this.recentActivities.next(activities);
        console.log('Loaded activities from storage:', activities);
      } catch (e) {
        console.error('Error parsing stored activities:', e);
        this.recentActivities.next([]);
      }
    }
  }

  private saveActivitiesToStorage(activities: Activity[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(activities));
      this.recentActivities.next(activities);
      console.log('Saved activities to storage:', activities);
    } catch (e) {
      console.error('Error saving activities to storage:', e);
    }
  }

  getRecentActivities(agenceId?: string, limit: number = 10): Observable<Activity[]> {
    // For now, we'll use local storage instead of API
    return this.recentActivities.pipe(
      map(activities => {
        console.log('Filtering activities for agency:', agenceId);
        console.log('All activities:', activities);
        
        let filtered = activities;
        if (agenceId) {
          filtered = activities.filter(a => a.agenceId === agenceId);
          console.log('Filtered activities:', filtered);
        }
        
        return filtered
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
          .slice(0, limit);
      })
    );
  }

  addActivity(activity: Omit<Activity, 'id' | 'timestamp'>): Observable<Activity> {
    const newActivity: Activity = {
      ...activity,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date()
    };

    console.log('Adding new activity:', newActivity);

    const currentActivities = this.recentActivities.value;
    const updatedActivities = [newActivity, ...currentActivities];
    this.saveActivitiesToStorage(updatedActivities);

    return of(newActivity);
  }

  // Helper method to create activity objects
  createActivity(
    type: Activity['type'],
    title: string,
    description: string,
    agenceId?: string,
    metadata?: Activity['metadata']
  ): Observable<Activity> {
    console.log('Creating activity:', { type, title, description, agenceId, metadata });
    return this.addActivity({
      type,
      title,
      description,
      agenceId: agenceId || '',
      metadata
    });
  }

  // Convenience methods for common activities
  logReservation(title: string, description: string, agenceId: string, reservationId: string, status: string): Observable<Activity> {
    return this.createActivity('RESERVATION', title, description, agenceId, {
      entityId: reservationId,
      entityType: 'reservation',
      status
    });
  }

  logVehicle(title: string, description: string, agenceId: string, vehicleId: string, status: string): Observable<Activity> {
    return this.createActivity('VEHICULE', title, description, agenceId, {
      entityId: vehicleId,
      entityType: 'vehicle',
      status
    });
  }

  logClient(title: string, description: string, agenceId: string, clientId: string, action: string): Observable<Activity> {
    return this.createActivity('CLIENT', title, description, agenceId, {
      entityId: clientId,
      entityType: 'client',
      action
    });
  }

  logPayment(title: string, description: string, agenceId: string, paymentId: string, amount: number): Observable<Activity> {
    return this.createActivity('PAIEMENT', title, description, agenceId, {
      entityId: paymentId,
      entityType: 'payment',
      amount
    });
  }

  logMaintenance(title: string, description: string, agenceId: string, vehicleId: string, maintenanceType: string): Observable<Activity> {
    return this.createActivity('MAINTENANCE', title, description, agenceId, {
      entityId: vehicleId,
      entityType: 'maintenance',
      maintenanceType
    });
  }

  // Method to clear all activities (for testing)
  clearActivities(): void {
    console.log('Clearing all activities');
    localStorage.removeItem(this.STORAGE_KEY);
    this.recentActivities.next([]);
  }
} 