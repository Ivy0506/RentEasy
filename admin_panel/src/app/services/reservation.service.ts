import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Reservation } from '../models/reservation';
import { ListResponseModel } from '../models/listResponseModel';

@Injectable({
    providedIn: 'root'
})
export class ReservationService {
    private apiUrl = `${environment.apiUrl}/reservations`;

    constructor(private http: HttpClient) { }

    private getHeaders(): HttpHeaders {
        const token = localStorage.getItem('token');
        return new HttpHeaders({
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        });
    }

    // Get all reservations (admin/super admin)
    getAllReservations(): Observable<ListResponseModel<Reservation>> {
        return this.http.get<ListResponseModel<Reservation>>(this.apiUrl);
    }

    // Get all reservations for admin (with additional details)
    getAllReservationsAdmin(): Observable<Reservation[]> {
        return this.http.get<Reservation[]>(`${this.apiUrl}/admin`, { headers: this.getHeaders() });
    }

    // Get agency-specific reservations
    getAgencyReservations(): Observable<ListResponseModel<Reservation>> {
        return this.http.get<ListResponseModel<Reservation>>(`${this.apiUrl}/agence`);
    }

    // Get reservations for the current client
    getMyReservations(): Observable<Reservation[]> {
        return this.http.get<Reservation[]>(`${this.apiUrl}/me`, { headers: this.getHeaders() });
    }

    // Get reservation by ID
    getReservationById(id: string): Observable<Reservation> {
        return this.http.get<Reservation>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
    }

    // Create a new reservation
    createReservation(reservation: Reservation): Observable<Reservation> {
        return this.http.post<Reservation>(this.apiUrl, reservation, { headers: this.getHeaders() });
    }

    // Update a reservation
    updateReservation(id: string, reservation: Partial<Reservation>): Observable<Reservation> {
        return this.http.patch<Reservation>(`${this.apiUrl}/${id}`, reservation, { headers: this.getHeaders() });
    }

    // Update reservation status
    updateReservationStatus(id: string, status: string, additionalData?: any): Observable<Reservation> {
        const payload = additionalData
            ? { statut: status, ...additionalData }
            : { statut: status };

        return this.http.patch<Reservation>(
            `${this.apiUrl}/${id}/status`,
            payload,
            { headers: this.getHeaders() }
        );
    }

    // Delete a reservation
    deleteReservation(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
    }
} 