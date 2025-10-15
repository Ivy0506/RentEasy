import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Agence {
  id: string;
  nom: string;
  email: string;
  matriculeFiscal: string;
  telephone: string;
  adresse: string;
  ville: string;
  pays: string;
  codePostal: number;
  horairesOuverture: string;
  horairesFermeture: string;
  image: string;
  adminAgenceId: string;
}

export interface Option {
  id: number;
  nom: string;
  description: string;
  tarif: string;
  active: boolean;
  agence?: Agence;
  agenceId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OptionService {
  private apiUrl = `${environment.apiUrl}/options`;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  // Obtenir la liste de toutes les options
  getOptions(): Observable<Option[]> {
    console.log('Fetching all options from:', this.apiUrl);
    return this.http.get<Option[]>(this.apiUrl, {
      headers: this.getHeaders()
    });
  }

  // Obtenir les options d'une agence spécifique
  getOptionsByAgence(agenceId: string | number): Observable<Option[]> {
    const idStr = typeof agenceId === 'number' ? agenceId.toString() : agenceId;
    const url = `${this.apiUrl}/agence/${idStr}`;
    console.log('Fetching options by agency from:', url, 'agenceId:', idStr);
    return this.http.get<Option[]>(url, {
      headers: this.getHeaders()
    });
  }

  // Méthode alternative pour obtenir les options d'une agence spécifique
  // utilisant un paramètre de requête au lieu d'un segment d'URL
  getOptionsByAgenceQuery(agenceId: string): Observable<Option[]> {
    const params = new HttpParams().set('agenceId', agenceId);
    const url = this.apiUrl;
    console.log('Fetching options by agency with query params from:', url, 'params:', params.toString());
    return this.http.get<Option[]>(url, { params });
  }

  // Obtenir les détails d'une option spécifique
  getOptionById(id: number): Observable<Option> {
    return this.http.get<Option>(`${this.apiUrl}/${id}`);
  }
} 