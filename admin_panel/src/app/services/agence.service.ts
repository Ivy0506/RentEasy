import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError, tap, of, concat, mergeMap, retry } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './authService/auth.service';
import { ListResponseModel } from '../models/list-response-model';
import { ResponseModel } from '../models/response-model';
import { Agence } from '../models/agence';

@Injectable({
  providedIn: 'root'
})
export class AgenceService {
  private apiUrls = {
    list: `${environment.apiUrl}/agence`,
    details: (id: string) => `${environment.apiUrl}/agence/${id}`,
    create: `${environment.apiUrl}/agence`,
    update: (id: string) => `${environment.apiUrl}/agence/${id}`,
    delete: (id: string) => `${environment.apiUrl}/agence/${id}`,
    myAgency: `${environment.apiUrl}/agence/my/agency`,
    dashboard: `${environment.apiUrl}/agence/dashboard/stats`
  };

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {
    console.log('AgenceService initialized with URLs:', this.apiUrls);
  }

  getAllAgencies(): Observable<Agence[]> {
    return this.http.get<Agence[]>(this.apiUrls.list).pipe(
      map(response => this.extractAgencesFromResponse(response))
    );
  }

  private extractAgencesFromResponse(response: any): Agence[] {
    // Check the response format and extract agencies array
    if (Array.isArray(response)) {
      return response;
    } else if (response && response.data && Array.isArray(response.data)) {
      return response.data;
    } else if (response && typeof response === 'object') {
      // Try to extract agencies from nested structure
      const possibleData = response.data || response.agences || response.agencies || response.items || [];
      if (Array.isArray(possibleData)) {
        return possibleData;
      }

      // If no array found but object has expected agency properties, wrap it in array
      if (response.id && (response.nom || response.name)) {
        return [response];
      }
    }

    console.warn('Unexpected response format from agencies endpoint:', response);
    return [];
  }
} 