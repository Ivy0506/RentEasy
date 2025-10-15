import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ListResponseModel } from '../models/listResponseModel';
import { Avis } from '../models/avis';
import { map, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AvisService {
  apiUrl = 'http://localhost:3000/avis';

  constructor(private httpClient: HttpClient) { }

  // Get all reviews (super admin)
  getAllReviews(): Observable<ListResponseModel<Avis>> {
    return this.httpClient.get<any>(this.apiUrl).pipe(
      map(response => {
        if (Array.isArray(response)) {
          return { success: true, message: 'Avis récupérés', data: response };
        }
        if (response && response.data && Array.isArray(response.data)) {
          return response;
        }
        return { success: true, message: 'Aucun avis trouvé', data: [] };
      }),
      catchError(this.handleError)
    );
  }

  // Get reviews for the current agency (admin agence)
  getAgencyReviews(): Observable<ListResponseModel<Avis>> {
    return this.httpClient.get<ListResponseModel<Avis>>(this.apiUrl + '/agence');
  }

  // Get review by ID
  getReviewById(id: number): Observable<Avis> {
    return this.httpClient.get<Avis>(`${this.apiUrl}/${id}`);
  }

  // Create new review
  createReview(review: Avis): Observable<Avis> {
    return this.httpClient.post<Avis>(this.apiUrl, review);
  }

  // Update review
  updateReview(id: number, review: Avis): Observable<Avis> {
    return this.httpClient.put<Avis>(`${this.apiUrl}/${id}`, review);
  }

  // Delete review
  deleteReview(id: number): Observable<void> {
    return this.httpClient.delete<void>(`${this.apiUrl}/${id}`);
  }

  private handleError(error: any) {
    console.error('Erreur lors de la récupération des avis', error);
    return throwError('Erreur lors de la récupération des avis');
  }
} 