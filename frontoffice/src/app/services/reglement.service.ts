import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export enum ReglementStatus {
  EN_ATTENTE = 'en_attente',
  APPROUVE = 'approuve',
  REFUSE = 'refuse',
  ANNULE = 'annule'
}

export interface Reglement {
  id: number;
  date: string;
  montant: number;
  methode: string;
  status: ReglementStatus;
  reservationId: number;
  reference?: string;
  stripeSessionId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReglementService {
  private apiUrl = `${environment.apiUrl}/reglements`;

  constructor(private http: HttpClient) {}

  getReglements(): Observable<Reglement[]> {
    return this.http.get<Reglement[]>(this.apiUrl).pipe(
      map(reglements => this.normalizeReglements(reglements)),
      catchError(error => {
        console.error('Erreur lors de la récupération des règlements:', error);
        return of([]);
      })
    );
  }

  getReglementsByReservation(reservationId: number): Observable<Reglement[]> {
    return this.http.get<Reglement[]>(`${this.apiUrl}/reservation/${reservationId}`).pipe(
      map(reglements => this.normalizeReglements(reglements)),
      catchError(error => {
        console.error(`Erreur lors de la récupération des règlements pour la réservation ${reservationId}:`, error);
        return of([]);
      })
    );
  }

  createReglement(reglement: Partial<Reglement>): Observable<Reglement> {
    return this.http.post<Reglement>(this.apiUrl, reglement).pipe(
      map(reglement => this.normalizeReglement(reglement)),
      catchError(error => {
        console.error('Erreur lors de la création du règlement:', error);
        throw error;
      })
    );
  }

  updateReglementStatus(reglementId: number, status: ReglementStatus): Observable<Reglement> {
    return this.http.patch<Reglement>(`${this.apiUrl}/${reglementId}/status`, { status }).pipe(
      map(reglement => this.normalizeReglement(reglement)),
      catchError(error => {
        console.error(`Erreur lors de la mise à jour du statut du règlement ${reglementId}:`, error);
        throw error;
      })
    );
  }

  private normalizeReglement(reglement: any): Reglement {
    return {
      ...reglement,
      status: this.normalizeStatus(reglement.status)
    };
  }

  private normalizeReglements(reglements: any[]): Reglement[] {
    return reglements.map(reglement => this.normalizeReglement(reglement));
  }

  private normalizeStatus(status: string): ReglementStatus {
    switch(status.toLowerCase()) {
      case 'en_attente':
      case 'pending':
        return ReglementStatus.EN_ATTENTE;
      case 'approuve':
      case 'approved':
      case 'success':
        return ReglementStatus.APPROUVE;
      case 'refuse':
      case 'rejected':
        return ReglementStatus.REFUSE;
      case 'annule':
      case 'canceled':
        return ReglementStatus.ANNULE;
      default:
        console.warn(`Statut de règlement inconnu: ${status}`);
        return ReglementStatus.EN_ATTENTE;
    }
  }
} 