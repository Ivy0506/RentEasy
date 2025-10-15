import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { ReservationService, Reservation, ReservationStatus } from '../../services/reservation.service';
import { AuthService } from '../../services/auth.service';
import { FormsModule } from '@angular/forms';
import { Subscription, timer } from 'rxjs';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-reservation-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="container py-4">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2 class="mb-0">Mes Réservations</h2>
        <div>
          <button class="btn btn-outline-secondary me-2" (click)="refreshReservations()" [disabled]="loading">
            <i class="bi" [ngClass]="{'bi-arrow-clockwise': !loading, 'bi-arrow-clockwise spin': loading}"></i> 
            {{ loading ? 'Actualisation...' : 'Actualiser' }}
          </button>
        </div>
      </div>
      
      <ul class="nav nav-tabs mb-4">
        <li class="nav-item">
          <button class="nav-link" [class.active]="activeFilter === 'all'" (click)="setFilter('all')">
            Toutes <span class="badge bg-secondary ms-1">{{ allReservations.length }}</span>
          </button>
        </li>
        <li class="nav-item">
          <button class="nav-link" [class.active]="activeFilter === 'pending'" (click)="setFilter('pending')">
            En attente <span class="badge bg-warning text-dark ms-1">{{ pendingReservations.length }}</span>
          </button>
        </li>
        <li class="nav-item">
          <button class="nav-link" [class.active]="activeFilter === 'paid'" (click)="setFilter('paid')">
            Payées <span class="badge bg-success ms-1">{{ paidReservations.length }}</span>
          </button>
        </li>
        <li class="nav-item" *ngIf="cancelledReservations.length > 0">
          <button class="nav-link" [class.active]="activeFilter === 'cancelled'" (click)="setFilter('cancelled')">
            Annulées <span class="badge bg-danger ms-1">{{ cancelledReservations.length }}</span>
          </button>
        </li>
      </ul>
      
      <!-- Loading indicator -->
      <div *ngIf="loading && !filteredReservations.length" class="text-center my-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
        <p class="mt-2">Chargement de vos réservations...</p>
      </div>
      
      <!-- Error message -->
      <div *ngIf="error" class="alert alert-danger mb-4">
        <div class="d-flex justify-content-between align-items-center">
          <div>
            <i class="bi bi-exclamation-triangle-fill me-2"></i> {{ error }}
          </div>
          <button class="btn btn-sm btn-outline-danger" (click)="refreshReservations()">
            Réessayer
          </button>
        </div>
      </div>
      
      <!-- Reservations list -->
      <div class="row" *ngIf="!loading || filteredReservations.length > 0; else noReservations">
        <div class="col-md-6 mb-4" *ngFor="let reservation of filteredReservations">
          <div class="card h-100 shadow-sm" [ngClass]="{'border-warning': reservation.statut === ReservationStatus.EN_ATTENTE, 
                                           'border-success': reservation.statut === ReservationStatus.APPROUVEE,
                                           'border-danger': reservation.statut === ReservationStatus.ANNULEE}">
            <div class="card-header d-flex justify-content-between align-items-start">
              <h5 class="mb-0">
                <span *ngIf="reservation.vehicule.marque">
                  {{ getVehiculeName(reservation.vehicule) }}
                </span>
                <span *ngIf="!reservation.vehicule.marque">
                  Véhicule #{{ reservation.vehiculeId }}
                </span>
              </h5>
              <span class="badge" [ngClass]="{
                'badge-en_attente': reservation.statut === ReservationStatus.EN_ATTENTE,
                'badge-payee': reservation.statut === ReservationStatus.APPROUVEE,
                'badge-annulee': reservation.statut === ReservationStatus.ANNULEE,
                'badge-terminee': reservation.statut === ReservationStatus.TERMINEE
              }">
                {{ getStatusLabel(reservation.statut) }}
              </span>
            </div>
            
            <div class="card-body">
              <div class="mb-3">
                <p class="mb-1"><i class="bi bi-calendar3"></i> <strong>Du</strong> {{ formatDate(reservation.dateDebut) }} <strong>au</strong> {{ formatDate(reservation.dateFin) }}</p>
                <p class="mb-1"><i class="bi bi-cash-coin"></i> <strong>Prix:</strong> {{ reservation.prixTotal }} TND</p>
                <p class="mb-1"><i class="bi bi-building"></i> <strong>Agence:</strong> {{ reservation.vehicule.agence.nom || 'Non spécifiée' }}</p>
                <p *ngIf="reservation.promotionId" class="mb-1 text-danger">
                  <i class="bi bi-tag-fill"></i> <strong>Promotion:</strong> -{{ reservation.pourcentageReduction }}%
                </p>
                <p *ngIf="reservation.stripeSessionId" class="mb-1 text-muted small">
                  <i class="bi bi-info-circle"></i> Session de paiement: {{ reservation.stripeSessionId | slice:0:12 }}...
                </p>
              </div>
              
              <div class="d-flex flex-wrap gap-2 mt-3">
                <button class="btn btn-outline-primary btn-sm" [routerLink]="['/reservations', reservation.id]">
                  <i class="bi bi-eye"></i> Détails
                </button>
                
                <button *ngIf="reservation.statut === ReservationStatus.EN_ATTENTE" 
                        class="btn btn-primary btn-sm"
                        [routerLink]="['/payment/checkout', reservation.id]">
                  <i class="bi bi-credit-card"></i> Payer
                </button>

                <!-- Bouton de test en mode développement -->
                <button *ngIf="reservation.statut === ReservationStatus.EN_ATTENTE && isDevelopment" 
                        class="btn btn-warning btn-sm"
                        [routerLink]="['/payment/test', reservation.id]">
                  <i class="bi bi-bug"></i> Test Paiement
                </button>
                
                <button *ngIf="reservation.statut === ReservationStatus.EN_ATTENTE" 
                        class="btn btn-outline-danger btn-sm"
                        (click)="cancelReservation(reservation.id)">
                  <i class="bi bi-x-circle"></i> Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- No reservations -->
      <ng-template #noReservations>
        <div class="alert alert-info my-4" *ngIf="!loading">
          <i class="bi bi-info-circle me-2"></i> 
          <span *ngIf="activeFilter === 'all'">Vous n'avez pas encore de réservations.</span>
          <span *ngIf="activeFilter === 'paid'">Vous n'avez pas encore de réservations payées.</span>
          <span *ngIf="activeFilter === 'pending'">Vous n'avez pas de réservations en attente.</span>
          <span *ngIf="activeFilter === 'cancelled'">Vous n'avez pas de réservations annulées.</span>
          <a routerLink="/vehicules" class="alert-link ms-2">Découvrir nos véhicules</a>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .badge {
      padding: 0.5em 1em;
      font-size: 0.75rem;
    }
    .badge-en_attente {
      background-color: #ffc107;
      color: #000;
    }
    .badge-payee {
      background-color: #28a745;
      color: #fff;
    }
    .badge-annulee {
      background-color: #dc3545;
      color: #fff;
    }
    .badge-terminee {
      background-color: #6c757d;
      color: #fff;
    }
    .card {
      transition: transform 0.2s ease;
      border-radius: 8px;
      overflow: hidden;
      border-width: 2px;
    }
    .card:hover {
      transform: translateY(-5px);
    }
    .card-header {
      background-color: #f8f9fa;
      border-bottom: 1px solid rgba(0,0,0,0.1);
    }
    .nav-tabs .nav-link {
      cursor: pointer;
    }
    .spin {
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  `]
})
export class ReservationListComponent implements OnInit, OnDestroy {
  allReservations: Reservation[] = [];
  paidReservations: Reservation[] = [];
  pendingReservations: Reservation[] = [];
  cancelledReservations: Reservation[] = [];
  filteredReservations: Reservation[] = [];
  loading = false;
  error: string | null = null;
  ReservationStatus = ReservationStatus;
  activeFilter: 'all' | 'paid' | 'pending' | 'cancelled' = 'all';
  isDevelopment = !environment.production;
  
  private autoRefreshSubscription: Subscription | null = null;

  constructor(
    private reservationService: ReservationService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadReservations();
    
    this.setupAutoRefresh();
  }
  
  ngOnDestroy(): void {
    if (this.autoRefreshSubscription) {
      this.autoRefreshSubscription.unsubscribe();
    }
  }
  
  setupAutoRefresh(): void {
    this.autoRefreshSubscription = timer(0, 30000).subscribe(() => {
      this.silentRefresh();
    });
  }

  silentRefresh(): void {
    this.reservationService.getReservations().subscribe({
      next: (data) => {
        this.updateReservationsData(data);
      },
      error: (err) => {
        console.error('Erreur lors de l\'actualisation silencieuse:', err);
      }
    });
  }

  refreshReservations(): void {
    this.loadReservations();
  }
  
  setFilter(filter: 'all' | 'paid' | 'pending' | 'cancelled'): void {
    this.activeFilter = filter;
    this.applyFilter();
  }
  
  applyFilter(): void {
    switch (this.activeFilter) {
      case 'paid':
        this.filteredReservations = this.paidReservations;
        break;
      case 'pending':
        this.filteredReservations = this.pendingReservations;
        break;
      case 'cancelled':
        this.filteredReservations = this.cancelledReservations;
        break;
      case 'all':
      default:
        this.filteredReservations = this.allReservations;
        break;
    }
  }
  
  updateReservationsData(data: Reservation[]): void {
    this.allReservations = data;
    this.paidReservations = data.filter(r => r.statut === ReservationStatus.APPROUVEE);
    this.pendingReservations = data.filter(r => r.statut === ReservationStatus.EN_ATTENTE);
    this.cancelledReservations = data.filter(r => 
      r.statut === ReservationStatus.ANNULEE || 
      r.statut === ReservationStatus.TERMINEE
    );
    this.applyFilter();
  }

  loadReservations(): void {
    this.loading = true;
    this.error = null;
    
    this.reservationService.getMyReservations().subscribe({
      next: (data) => {
        this.updateReservationsData(data);
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur getMyReservations:', err);
        
        // In dev mode, try to generate mock data if API call fails
        if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
          console.log('Mode développement: génération de données de secours');
          // Create mock data as fallback
          const mockData = this.createMockReservations();
          this.updateReservationsData(mockData);
        } else {
          this.error = err.message || 'Erreur lors du chargement des réservations';
        }
        
        this.loading = false;
      }
    });
  }

  // Fallback for development mode if getMyReservations fails
  private createMockReservations(): Reservation[] {
    return [
      {
        id: 1,
        dateDebut: new Date().toISOString().split('T')[0],
        dateFin: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        vehiculeId: 1,
        clientId: 1,
        statut: ReservationStatus.EN_ATTENTE,
        montantTotal: 500,
        prixTotal: 500,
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
        dateDebut: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dateFin: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        vehiculeId: 2,
        clientId: 1,
        statut: ReservationStatus.PAYEE,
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

  cancelReservation(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir annuler cette réservation ?')) {
      this.reservationService.cancelReservation(id).subscribe({
        next: () => {
          this.loadReservations();
        },
        error: (err) => {
          this.error = 'Erreur lors de l\'annulation de la réservation';
          console.error('Erreur:', err);
        }
      });
    }
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('fr-FR').format(date);
  }

  getStatusBadgeClass(status: ReservationStatus): string {
    switch (status) {
      case ReservationStatus.EN_ATTENTE:
        return 'badge-en_attente';
      case ReservationStatus.APPROUVEE:
        return 'badge-payee';
      case ReservationStatus.ANNULEE:
        return 'badge-annulee';
      case ReservationStatus.TERMINEE:
        return 'badge-terminee';
      default:
        return 'badge-secondary';
    }
  }

  getStatusLabel(status: ReservationStatus): string {
    switch (status) {
      case ReservationStatus.EN_ATTENTE:
        return 'En attente de paiement';
      case ReservationStatus.APPROUVEE:
        return 'Réservation approuvée';
      case ReservationStatus.ANNULEE:
        return 'Réservation annulée';
      case ReservationStatus.TERMINEE:
        return 'Réservation terminée';
      default:
        return status;
    }
  }

  getVehiculeName(vehicule: any): string {
    if (!vehicule) return 'N/A';
    const marque = vehicule.marque?.nom || '';
    const modele = vehicule.modele?.nom || '';
    const annee = vehicule.annee ? ` (${vehicule.annee})` : '';
    return `${marque} ${modele}${annee}`.trim();
  }

  getMarqueName(vehicule: any): string {
    return vehicule.marque?.nom || 'N/A';
  }

  getModeleName(vehicule: any): string {
    return vehicule.modele?.nom || 'N/A';
  }

  getVehicleName(vehicule: any): string {
    if (!vehicule) return 'N/A';
    return `${vehicule.marque?.nom || ''} ${vehicule.modele?.nom || ''}${vehicule.annee ? ' (' + vehicule.annee + ')' : ''}`.trim();
  }

  goToPayment(reservationId: number): void {
    this.router.navigate(['/payment/checkout', reservationId]);
  }

  // Filter reservations that are not cancelled or completed
  private filterActiveReservations(reservations: Reservation[]): Reservation[] {
    return reservations.filter(r => 
      r.statut !== ReservationStatus.ANNULEE &&
      r.statut !== ReservationStatus.TERMINEE
    );
  }
} 