import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ReservationService, ReservationStatus } from '../../services/reservation.service';
import { AuthService } from '../../services/auth.service';
import { ReglementService, ReglementStatus } from '../../services/reglement.service';

// Nouveau enum pour les statuts de paiement
export enum PaymentStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

// On récupère les statuts alternatifs depuis l'enum ReservationStatus
const { EN_ATTENTE, PENDING_PAYMENT, APPROUVEE, TERMINEE, ANNULEE } = ReservationStatus;

@Component({
  selector: 'app-reservation-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './reservation-detail.component.html',
  styleUrls: ['./reservation-detail.component.css']
})
export class ReservationDetailComponent implements OnInit {
  reservation: any = null;
  reglements: any[] = [];
  loading = false;
  error: string | null = null;
  ReservationStatus = ReservationStatus;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private reservationService: ReservationService,
    private reglementService: ReglementService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadReservation(id);
    }
  }

  loadReservation(id: number): void {
    this.loading = true;
    this.error = null;
    
    this.reservationService.getReservationById(id).subscribe({
      next: (data) => {
        this.reservation = data;
        this.loadReglements(id);
      },
      error: (err) => {
        this.error = 'Erreur lors du chargement de la réservation';
        this.loading = false;
        console.error('Erreur:', err);
      }
    });
  }

  loadReglements(reservationId: number): void {
    this.reglementService.getReglementsByReservation(reservationId).subscribe({
      next: (reglements) => {
        this.reglements = this.filterDuplicateReglements(reglements);
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des règlements:', err);
        this.loading = false;
      }
    });
  }

  private filterDuplicateReglements(reglements: any[]): any[] {
    const seen = new Set();
    return reglements.filter(reglement => {
      const key = reglement.stripeSessionId || reglement.reference || reglement.id;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  cancelReservation(): void {
    if (this.reservation && confirm('Êtes-vous sûr de vouloir annuler cette réservation ?')) {
      this.reservationService.cancelReservation(this.reservation.id).subscribe({
        next: () => {
          this.loadReservation(this.reservation.id);
        },
        error: (err) => {
          this.error = 'Erreur lors de l\'annulation de la réservation';
          console.error('Erreur:', err);
        }
      });
    }
  }

  markAsPaid(): void {
    if (this.reservation && confirm('Êtes-vous sûr de vouloir confirmer le paiement de cette réservation ?')) {
      this.reservationService.markAsPaid(this.reservation.id).subscribe({
        next: () => {
          this.loadReservation(this.reservation.id);
        },
        error: (err) => {
          this.error = 'Erreur lors de la confirmation du paiement';
          console.error('Erreur:', err);
        }
      });
    }
  }

  rejectReservation(): void {
    if (this.reservation && confirm('Êtes-vous sûr de vouloir refuser cette réservation ?')) {
      this.reservationService.rejectReservation(this.reservation.id).subscribe({
        next: () => {
          this.loadReservation(this.reservation.id);
        },
        error: (err) => {
          this.error = 'Erreur lors du refus de la réservation';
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

  getReglementStatusBadgeClass(status: string): string {
    switch (status.toLowerCase()) {
      case ReglementStatus.APPROUVE:
        return 'badge bg-success';
      case ReglementStatus.EN_ATTENTE:
        return 'badge bg-warning text-dark';
      case ReglementStatus.REFUSE:
        return 'badge bg-danger';
      case ReglementStatus.ANNULE:
        return 'badge bg-secondary';
      default:
        return 'badge bg-info';
    }
  }

  getReglementStatusLabel(status: string): string {
    switch (status.toLowerCase()) {
      case ReglementStatus.APPROUVE:
        return 'Approuvé';
      case ReglementStatus.EN_ATTENTE:
        return 'En attente';
      case ReglementStatus.REFUSE:
        return 'Refusé';
      case ReglementStatus.ANNULE:
        return 'Annulé';
      default:
        return status;
    }
  }

  getMarqueName(vehicule: any): string {
    if (!vehicule) return 'Marque inconnue';
    return typeof vehicule.marque === 'object' ? vehicule.marque.nom : vehicule.marque;
  }

  getModeleName(vehicule: any): string {
    if (!vehicule) return 'Modèle inconnu';
    return typeof vehicule.modele === 'object' ? vehicule.modele.nom : vehicule.modele;
  }

  getVehicleName(vehicule: any): string {
    return `${this.getMarqueName(vehicule)} ${this.getModeleName(vehicule)}`;
  }

  goToPayment(): void {
    if (!this.reservation) return;
    this.router.navigate(['/payment/checkout', this.reservation.id]);
  }
}