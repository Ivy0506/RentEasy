import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  DashboardStats,
  VehicleStats,
  RevenueStats
} from '../models/statistics';

@Injectable({
  providedIn: 'root'
})
export class StatisticsService {
  private apiUrl = `${environment.apiUrl}/statistics`;

  constructor(private http: HttpClient) {}

  getDashboardStatistics(agenceId?: string): Observable<DashboardStats> {
    let params = new HttpParams();
    if (agenceId) params = params.set('agenceId', agenceId);
    return this.http.get<DashboardStats>(`${this.apiUrl}/dashboard`, { params });
  }

  getVehicleStatistics(agenceId?: string): Observable<VehicleStats[]> {
    let params = new HttpParams();
    if (agenceId) params = params.set('agenceId', agenceId);
    return this.http.get<VehicleStats[]>(`${this.apiUrl}/vehicles`, { params });
  }

  getRevenueStatistics(agenceId?: string): Observable<RevenueStats> {
    let params = new HttpParams();
    if (agenceId) params = params.set('agenceId', agenceId);
    return this.http.get<RevenueStats>(`${this.apiUrl}/revenue`, { params });
  }

  getDashboardStats(token: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard`, {
      headers: new HttpHeaders({ Authorization: `Bearer ${token}` })
    });
  }

  getSuperAdminStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/super-admin`);
  }
} 