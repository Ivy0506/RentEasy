import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Review } from '../models/review';

@Injectable({
    providedIn: 'root'
})
export class ReviewService {
    private apiUrl = `${environment.apiUrl}/avis`;

    constructor(private http: HttpClient) { }

    private getHeaders(): HttpHeaders {
        const token = localStorage.getItem('token');
        return new HttpHeaders({
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        });
    }

    // Get all reviews (admin/super admin)
    getAllReviews(): Observable<Review[]> {
        return this.http.get<Review[]>(this.apiUrl, { headers: this.getHeaders() });
    }

    // Get reviews by the current client
    getMyReviews(): Observable<Review[]> {
        return this.http.get<Review[]>(`${this.apiUrl}/me`, { headers: this.getHeaders() });
    }

    // Get reviews for a specific vehicle
    getVehicleReviews(vehicleId: string): Observable<Review[]> {
        return this.http.get<Review[]>(`${this.apiUrl}/vehicle/${vehicleId}`, { headers: this.getHeaders() });
    }

    // Create a review (client)
    createReview(review: Partial<Review>): Observable<Review> {
        return this.http.post<Review>(this.apiUrl, review, { headers: this.getHeaders() });
    }

    // Update a review (client)
    updateReview(id: string, review: Partial<Review>): Observable<Review> {
        return this.http.put<Review>(`${this.apiUrl}/${id}`, review, { headers: this.getHeaders() });
    }

    // Delete own review (client)
    deleteReview(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
    }

    // Delete any review (admin/super admin)
    deleteReviewAsAdmin(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/admin/${id}`, { headers: this.getHeaders() });
    }

    // Archive a review (admin/super admin)
    archiveReview(id: string): Observable<Review> {
        return this.http.put<Review>(`${this.apiUrl}/archive/${id}`, {}, { headers: this.getHeaders() });
    }
} 