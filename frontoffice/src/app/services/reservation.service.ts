import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError, of, switchMap, map, tap, forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { Router } from '@angular/router';
import { AvailabilityHelper } from './availability-helper';
import { Vehicule } from './vehicule.service';

export enum ReservationStatus {
  EN_ATTENTE = 'en_attente',
  PENDING_PAYMENT = 'pending_payment',
  APPROUVEE = 'approuvee',
  ANNULEE = 'annulee',
  TERMINEE = 'terminee',
  // Legacy values for backward compatibility
  PAYEE = 'approuvee',
  COMPLETED = 'terminee',
  CONFIRMED = 'approuvee'
}

export interface Option {
  id: number;
  nom: string;
  description: string;
  prix: number;
}

export interface Reglement {
  id: number;
  date: string;
  montant: number;
  methode: string;
  status: string;
}

export interface Reservation {
  id: number;
  dateDebut: string;
  dateFin: string;
  vehiculeId: number;
  clientId: number;
  statut: ReservationStatus;
  montantTotal: number;
  optionIds?: number[];
  createdAt?: string;
  updatedAt?: string;
  prixTotal: number;
  // Promotion-related fields
  promotionId?: number;
  pourcentageReduction?: number;
  prixOriginal?: number;
  vehicule: {
    id: number;
    marque: string;
    modele: string;
    annee: number;
    carburant: string;
    transmission: string;
    boite: string;
    kilometrage: number;
    imageUrl: string;
    agence: {
      id: number;
      nom: string;
      adresse: string;
      telephone: string;
      horairesOuverture: string;
      horairesFermeture: string;
    };
  };
  options: Option[];
  reglements: Reglement[];
  stripeSessionId?: string;
}

export interface Client {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  reservations: Reservation[];
}

export interface ReservationTarif {
  prixBase: number;
  prixOptions: number;
  prixTotal: number;
}

@Injectable({
  providedIn: 'root'
})
export class ReservationService {
  private apiUrl = `${environment.apiUrl}/reservations`;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private router: Router
  ) {}

  /**
   * Normalise le statut d'une réservation pour gérer les différentes valeurs possibles
   * @param status Le statut brut reçu de l'API
   * @returns Le statut normalisé sous forme d'enum ReservationStatus
   */
  normalizeStatus(status: string): ReservationStatus {
    // Correspondance entre les statuts possibles de l'API et nos enum
    switch(status.toLowerCase()) {
      case 'en_attente':
      case 'pending':
      case 'pending_payment':
        return ReservationStatus.EN_ATTENTE;
        
      case 'approuvee':
      case 'payee':
      case 'paid':
      case 'completed':
      case 'confirmed':
        return ReservationStatus.APPROUVEE;
        
      case 'annulee':
      case 'canceled':
        return ReservationStatus.ANNULEE;
        
      case 'terminee':
        return ReservationStatus.TERMINEE;
        
      default:
        console.warn(`Statut inconnu reçu de l'API: ${status}`);
        return status as ReservationStatus;
    }
  }

  // Handle HTTP errors with specific messages
  private handleReservationError(error: HttpErrorResponse): Observable<never> {
    console.error('Reservation error:', error);
    
    let errorMessage = 'Une erreur est survenue lors du traitement de la réservation';
    
    if (error.status === 400) {
      if (error.error?.message) {
        errorMessage = Array.isArray(error.error.message)
          ? error.error.message.join('\n')
          : error.error.message;
      } else {
        errorMessage = 'Données de réservation invalides';
      }
    } else if (error.status === 401) {
      errorMessage = 'Session expirée. Veuillez vous reconnecter.';
      this.router.navigate(['/login'], { 
        queryParams: { 
          returnUrl: this.router.url,
          tokenExpired: true 
        } 
      });
    } else if (error.status === 403) {
      errorMessage = 'Vous n\'avez pas les droits nécessaires pour effectuer cette opération';
    } else if (error.status === 404) {
      errorMessage = 'Réservation non trouvée';
    } else if (error.status === 409) {
      errorMessage = 'Cette réservation ne peut pas être modifiée dans son état actuel';
    }
    
    return throwError(() => new Error(errorMessage));
  }

  // GET /reservations - Liste des réservations
  getReservations(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(this.apiUrl)
      .pipe(catchError(err => this.handleReservationError(err)));
  }

  // GET /reservations/:id - Détails d'une réservation
  getReservationById(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.apiUrl}/${id}`)
      .pipe(
        map(reservation => {
          // Normaliser le statut de la réservation
          if (reservation && reservation.statut) {
            reservation.statut = this.normalizeStatus(reservation.statut);
          }
          return reservation;
        }),
        catchError(err => this.handleReservationError(err))
      );
  }

  // POST /reservations - Créer une réservation
  createReservation(reservationData: any): Observable<Reservation> {
    return this.http.post<Reservation>(this.apiUrl, reservationData)
      .pipe(catchError(err => this.handleReservationError(err)));
  }

  // DELETE /reservations/:id - Supprimer une réservation
  deleteReservation(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`)
      .pipe(catchError(err => this.handleReservationError(err)));
  }

  // PATCH /reservations/:id/status - Mettre à jour le statut d'une réservation
  updateReservationStatus(id: number, status: ReservationStatus): Observable<Reservation> {
    const userRole = this.getUserRole();
    return this.http.patch<Reservation>(`${this.apiUrl}/${id}/status`, { 
      statut: status,
      isAdminRequest: userRole.isAdmin,
      userRole: userRole.role
    }).pipe(catchError(err => this.handleReservationError(err)));
  }

  // GET /reservations/me - Mes réservations
  getMyReservations(): Observable<Reservation[]> {
    // Déléguer à getUserReservations() pour éviter la duplication de code
    console.log('getMyReservations() appelée, délégation à getUserReservations()');
    return this.getUserReservations();
  }

  // GET /reservations/agence - Réservations d'une agence
  getReservationsByAgence(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.apiUrl}/agence`)
      .pipe(catchError(err => this.handleReservationError(err)));
  }

  // GET /reservations/agence/clients - Clients avec réservations
  getClientsWithReservations(): Observable<Client[]> {
    return this.http.get<Client[]>(`${this.apiUrl}/agence/clients`)
      .pipe(catchError(err => this.handleReservationError(err)));
  }

  // GET /reservations/all - Toutes les réservations
  getAllReservations(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.apiUrl}/all`)
      .pipe(catchError(err => this.handleReservationError(err)));
  }

  // GET /reservations/:id/tarif - Tarif d'une réservation
  getReservationTarif(id: number): Observable<ReservationTarif> {
    return this.http.get<ReservationTarif>(`${this.apiUrl}/${id}/tarif`)
      .pipe(catchError(err => this.handleReservationError(err)));
  }

  // Helper method to get the user role from localStorage
  private getUserRole(): { isAdmin: boolean, role: string | null } {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        const isAdmin = user.role === 'admin-agence' || user.role === 'superadmin';
        return { isAdmin, role: user.role };
      }
    } catch (error) {
      console.error('Error getting user role:', error);
    }
    return { isAdmin: false, role: null };
  }

  // Méthodes d'aide pour les changements de statut
  cancelReservation(id: number): Observable<Reservation> {
    // For cancellation, we directly use the API endpoint
    const userRole = this.getUserRole();
    return this.http.patch<Reservation>(`${this.apiUrl}/${id}/status`, { 
      statut: ReservationStatus.ANNULEE,
      isAdminRequest: userRole.isAdmin,
      userRole: userRole.role
    }).pipe(catchError(err => this.handleReservationError(err)));
  }

  // Update reservation status to PAYEE
  markAsPaid(id: number): Observable<Reservation> {
    if (!this.authService.isLoggedIn()) {
      return throwError(() => new Error('Token d\'authentification manquant'));
    }

    return this.http.patch<Reservation>(
      `${this.apiUrl}/${id}/status`,
      { statut: ReservationStatus.PAYEE }
    ).pipe(
      catchError(error => this.handleReservationError(error))
    );
  }

  rejectReservation(id: number): Observable<Reservation> {
    // For rejecting, we directly use the API endpoint
    const userRole = this.getUserRole();
    return this.http.patch<Reservation>(`${this.apiUrl}/${id}/status`, { 
      statut: ReservationStatus.ANNULEE,
      isAdminRequest: userRole.isAdmin,
      userRole: userRole.role
    }).pipe(catchError(err => this.handleReservationError(err)));
  }

  // Helper method to ensure dates are in YYYY-MM-DD format
  private formatDateForApi(dateString: string): string {
    if (!dateString) return '';
    
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return dateString;
    }
    
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch(e) {
      console.error('Error formatting date:', e);
      return dateString;
    }
  }

  createStripeSession(reservationId: number): Observable<{ sessionId: string }> {
    console.log(`Tentative de création d'une session Stripe pour la réservation #${reservationId}`);
    
    // D'abord, essayer avec la route spécifique à Stripe
    return this.http.post<{ sessionId: string }>(`${this.apiUrl}/${reservationId}/stripe-session`, {})
      .pipe(
        tap(response => {
          console.log('Session Stripe créée avec succès:', response);
        }),
        catchError(err => {
          console.error('Erreur lors de la création de la session Stripe:', err);
          
          // Si la première méthode échoue, essayer avec un autre endpoint
          console.log('Tentative avec l\'endpoint de paiement alternatif...');
          return this.http.post<{ sessionId: string }>(`${environment.apiUrl}/payments/checkout/${reservationId}`, {})
            .pipe(
              tap(response => {
                console.log('Session Stripe créée avec succès (endpoint alternatif):', response);
              }),
              catchError(altErr => {
                console.error('Erreur avec l\'endpoint alternatif:', altErr);
                return throwError(() => altErr);
              })
            );
        })
      );
  }

  // Confirm a payment using a Stripe session ID
  confirmPayment(reservationId: number, sessionId: string): Observable<Reservation> {
    return this.http.post<Reservation>(`${this.apiUrl}/${reservationId}/confirm-payment`, { sessionId })
      .pipe(
        catchError(err => {
          console.error('Erreur confirmPayment:', err);
          return this.handleReservationError(err);
        }),
        switchMap(response => {
          // Après confirmation, récupérer les détails mis à jour de la réservation
          return this.getReservationById(reservationId);
        })
      );
  }

  // GET /reservations/user - Les réservations de l'utilisateur connecté
  getUserReservations(): Observable<Reservation[]> {
    // Vérifier si l'utilisateur est connecté
    if (!this.authService.isLoggedIn()) {
      return throwError(() => new Error('Utilisateur non connecté'));
    }
    
    // In development mode without real backend, always return mock data
    if (!environment.production && !environment.useRealBackend) {
      console.log('Mode développement sans backend réel: simulation de données de réservation');
      return of(this.generateMockReservations());
    }
    
    console.log('Récupération des réservations utilisateur depuis /reservations/me');
    
    // Utiliser l'endpoint /me qui fonctionne correctement
    return this.http.get<Reservation[]>(`${this.apiUrl}/me`)
      .pipe(
        tap(reservations => {
          console.log(`${reservations.length} réservations récupérées avec succès`);
        }),
        map(reservations => {
          // Normaliser les statuts de toutes les réservations
          return reservations.map(reservation => {
            if (reservation && reservation.statut) {
              reservation.statut = this.normalizeStatus(reservation.statut);
            }
            return reservation;
          });
        }),
        catchError(err => {
          console.error('Erreur lors de la récupération des réservations:', err);
          return this.handleReservationError(err);
        })
      );
  }
  
  // Generate mock reservation data for development
  private generateMockReservations(): Reservation[] {
    return [
      {
        id: 1,
        dateDebut: '2023-10-01',
        dateFin: '2023-10-05',
        vehiculeId: 1,
        clientId: 1,
        statut: ReservationStatus.PAYEE,
        montantTotal: 450,
        prixTotal: 450,
        vehicule: {
          id: 1,
          marque: 'Toyota',
          modele: 'Corolla',
          annee: 2022,
          carburant: 'Essence',
          transmission: 'Automatique',
          boite: 'Auto',
          kilometrage: 15000,
          imageUrl: 'assets/images/cars/toyota-corolla.jpg',
          agence: {
            id: 1,
            nom: 'RentEasy Tunis',
            adresse: '123 Avenue Habib Bourguiba, Tunis',
            telephone: '+216 71 123 456',
            horairesOuverture: '08:00',
            horairesFermeture: '18:00'
          }
        },
        options: [],
        reglements: []
      },
      {
        id: 2,
        dateDebut: '2023-11-10',
        dateFin: '2023-11-15',
        vehiculeId: 2,
        clientId: 1,
        statut: ReservationStatus.EN_ATTENTE,
        montantTotal: 600,
        prixTotal: 600,
        vehicule: {
          id: 2,
          marque: 'Renault',
          modele: 'Clio',
          annee: 2021,
          carburant: 'Diesel',
          transmission: 'Manuelle',
          boite: 'Manuel',
          kilometrage: 25000,
          imageUrl: 'assets/images/cars/renault-clio.jpg',
          agence: {
            id: 1,
            nom: 'RentEasy Tunis',
            adresse: '123 Avenue Habib Bourguiba, Tunis',
            telephone: '+216 71 123 456',
            horairesOuverture: '08:00',
            horairesFermeture: '18:00'
          }
        },
        options: [],
        reglements: []
      }
    ];
  }

  // Récupère uniquement les réservations payées de l'utilisateur
  getPaidReservations(): Observable<Reservation[]> {
    return this.getUserReservations().pipe(
      map(reservations => reservations.filter(r => r.statut === ReservationStatus.PAYEE)),
      catchError(err => {
        console.error('Erreur lors de la récupération des réservations payées:', err);
        // Fallback: essayer getMyReservations puis filtrer
        return this.getMyReservations().pipe(
          map(reservations => reservations.filter(r => r.statut === ReservationStatus.PAYEE))
        );
      })
    );
  }

  // Recherche des véhicules disponibles par période - simplifié pour éviter les appels à des endpoints inexistants
  searchAvailableVehicles(payload: {
    pickupLocation: string;
    dropLocation: string;
    pickupDate: string;
    pickupTime: string;
    returnDate: string;
    returnTime: string;
  }): Observable<Vehicule[]> {
    // Utiliser la méthode standard de récupération de tous les véhicules
    return this.http.get<Vehicule[]>(`${environment.apiUrl}/vehicules`).pipe(
      map(vehicles => {
        // Filtrer les véhicules pour ne garder que ceux de l'agence sélectionnée et qui sont disponibles
        const pickupLocationId = typeof payload.pickupLocation === 'string' ? parseInt(payload.pickupLocation, 10) : payload.pickupLocation;
        return vehicles.filter(vehicle => 
          vehicle.disponible === true && 
          vehicle.agenceId === String(pickupLocationId)
        ).map(vehicle => ({
          ...vehicle,
          isAvailable: true // Marquer comme disponible par défaut
        }));
      }),
      catchError(err => {
        console.error('Erreur lors de la recherche de véhicules disponibles:', err);
        return of([]);
      })
    );
  }

  // Vérifier si un véhicule est disponible pour une période donnée - simplifié
  checkVehicleAvailability(vehiculeId: number, startDate: string, endDate: string): Observable<boolean> {
    // Récupérer uniquement les informations du véhicule
    return this.http.get<Vehicule>(`${environment.apiUrl}/vehicules/${vehiculeId}`).pipe(
      map(vehicle => {
        // Si le véhicule existe et est marqué comme disponible, considérer qu'il est disponible
        return vehicle && vehicle.disponible === true;
      }),
      catchError(err => {
        console.error('Erreur lors de la vérification de disponibilité du véhicule:', err);
        return of(false);
      })
    );
  }
} 