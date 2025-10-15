import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaymentService } from '../../services/payment.service';
import { ReservationService, ReservationStatus } from '../../services/reservation.service';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-payment-test',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-8">
          <div class="card shadow">
            <div class="card-header">
              <h3 class="mb-0">Test de Paiement</h3>
            </div>
            <div class="card-body">
              <div class="alert alert-info">
                <i class="bi bi-info-circle me-2"></i>
                Ceci est un mode de test pour simuler des paiements.
              </div>

              <div class="mb-4">
                <h5>Carte de test Stripe</h5>
                <ul class="list-unstyled">
                  <li><strong>Numéro:</strong> 4242 4242 4242 4242</li>
                  <li><strong>Date:</strong> N'importe quelle date future</li>
                  <li><strong>CVC:</strong> N'importe quel nombre à 3 chiffres</li>
                </ul>
              </div>

              <button class="btn btn-primary" (click)="simulatePayment()" [disabled]="loading">
                <span *ngIf="!loading">Simuler un paiement</span>
                <span *ngIf="loading">
                  <span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Traitement en cours...
                </span>
              </button>

              <div *ngIf="error" class="alert alert-danger mt-3">
                {{ error }}
              </div>

              <div *ngIf="success" class="alert alert-success mt-3">
                Paiement simulé avec succès !
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PaymentTestComponent implements OnInit {
  loading = false;
  error: string | null = null;
  success = false;
  reservationId: number | null = null;

  constructor(
    private paymentService: PaymentService,
    private reservationService: ReservationService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    // Récupérer l'ID de réservation depuis l'URL ou le state
    const state = history.state;
    if (state && state.reservationId) {
      this.reservationId = state.reservationId;
    }
  }

  async simulatePayment() {
    if (!this.reservationId) {
      this.error = 'ID de réservation non trouvé';
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = false;

    try {
      // Simuler le paiement
      await this.paymentService.simulatePayment(this.reservationId).toPromise();
      
      // Attendre un peu pour laisser le temps à la base de données de se mettre à jour
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Vérifier le statut de la réservation
      const reservation = await this.reservationService.getReservationById(this.reservationId).toPromise();
      
      if (reservation && (reservation.statut === ReservationStatus.APPROUVEE || 
          reservation.statut === ReservationStatus.TERMINEE)) {
        this.success = true;
        setTimeout(() => {
          this.router.navigate(['/reservations']);
        }, 1500);
      } else if (!reservation) {
        throw new Error('Réservation non trouvée');
      } else {
        throw new Error('Le statut de la réservation n\'a pas été mis à jour');
      }
    } catch (error: any) {
      console.error('Erreur lors de la simulation du paiement:', error);
      this.error = error.message || 'Une erreur est survenue lors de la simulation du paiement';
    } finally {
      this.loading = false;
    }
  }
} 