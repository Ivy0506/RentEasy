import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { PaymentService } from '../../services/payment.service';
import { ReservationService, ReservationStatus } from '../../services/reservation.service';
import { catchError, finalize, of, retry, throwError, tap } from 'rxjs';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-payment-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-8">
          <div class="card shadow">
            <div class="card-body text-center p-5">
              <h2 class="mb-4">Paiement de la réservation</h2>
              
              <div *ngIf="loading" class="mb-4">
                <div class="spinner-border text-primary" role="status">
                  <span class="visually-hidden">Chargement...</span>
                </div>
                <p class="mt-3">{{ loadingMessage }}</p>
              </div>
              
              <div *ngIf="error" class="alert alert-danger">
                {{ error }}
                <div class="mt-3">
                  <button *ngIf="canRetry" class="btn btn-outline-primary me-2" (click)="processCheckout()">
                    <i class="bi bi-arrow-clockwise me-1"></i> Réessayer
                  </button>
                  <a [routerLink]="['/reservations']" class="btn btn-outline-secondary">
                    Retour aux réservations
                  </a>
                </div>
              </div>
              
              <div *ngIf="!loading && !error" class="d-grid gap-3">
                <div class="alert alert-info mb-3">
                  <i class="bi bi-info-circle me-2"></i> Vous allez être redirigé vers notre processeur de paiement sécurisé Stripe.
                </div>
                
                <div class="mb-3">
                  <img src="https://stripe.com/img/v3/home/social.png" alt="Stripe Secure Payment" class="img-fluid" style="max-width: 200px;">
                </div>
                
                <button (click)="processCheckout()" class="btn btn-primary btn-lg">
                  <i class="bi bi-credit-card me-2"></i> Procéder au paiement
                </button>
                <a [routerLink]="['/reservations']" class="btn btn-outline-secondary">
                  Annuler
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card {
      border-radius: 12px;
      border: none;
    }
    .btn-primary {
      background-color: #5469d4;
      border-color: #5469d4;
    }
    .btn-primary:hover {
      background-color: #4254c5;
      border-color: #4254c5;
    }
  `]
})
export class PaymentCheckoutComponent implements OnInit {
  reservationId: number = 0;
  loading: boolean = false;
  error: string | null = null;
  loadingMessage: string = 'Préparation de votre paiement, veuillez patienter...';
  canRetry: boolean = true;
  retryCount: number = 0;
  maxRetries: number = 3;
  ReservationStatus = ReservationStatus; // Pour utiliser l'enum dans le code

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private paymentService: PaymentService,
    private reservationService: ReservationService
  ) {}

  ngOnInit(): void {
    const reservationIdParam = this.route.snapshot.paramMap.get('reservationId');
    if (reservationIdParam) {
      this.reservationId = +reservationIdParam;
      this.verifyReservation();
    } else {
      this.error = 'Aucune réservation spécifiée';
    }
  }
  
  /**
   * Vérifie si le statut d'une réservation permet le paiement
   * @param status Le statut à vérifier
   * @returns true si le paiement est possible
   */
  isPaymentAllowed(status: string): boolean {
    // Statuts qui permettent le paiement
    const allowedStatuses = [
      ReservationStatus.EN_ATTENTE,
      'en_attente',
      'pending',
      'pending_payment'
    ];
    
    return allowedStatuses.includes(status as any);
  }
  
  /**
   * Vérifie si une réservation est déjà payée
   * @param status Le statut à vérifier
   * @returns true si la réservation est déjà payée
   */
  isAlreadyPaid(status: string): boolean {
    // Statuts considérés comme "déjà payés"
    const paidStatuses = [
      ReservationStatus.PAYEE,
      'payee',
      'paid',
      'completed'
    ];
    
    return paidStatuses.includes(status as any);
  }
  
  verifyReservation(): void {
    if (!this.reservationId) {
      this.error = 'Identifiant de réservation invalide';
      return;
    }
    
    this.loading = true;
    this.loadingMessage = 'Vérification de la réservation...';
    
    this.reservationService.getReservationById(this.reservationId)
      .pipe(
        catchError(err => {
          console.error('Erreur lors de la vérification de la réservation:', err);
          this.error = 'Cette réservation ne peut pas être trouvée ou n\'est plus disponible';
          this.loading = false;
          this.canRetry = false;
          return throwError(() => err);
        })
      )
      .subscribe(reservation => {
        console.log('Statut de la réservation:', reservation.statut);
        
        if (this.isAlreadyPaid(reservation.statut)) {
          this.error = 'Cette réservation a déjà été payée';
          this.loading = false;
          this.canRetry = false;
          
          // Rediriger vers la liste des réservations après 3 secondes
          setTimeout(() => {
            this.router.navigate(['/reservations']);
          }, 3000);
        } else if (!this.isPaymentAllowed(reservation.statut)) {
          this.error = `Cette réservation ne peut pas être payée (statut: ${reservation.statut})`;
          this.loading = false;
          this.canRetry = false;
        } else {
          this.loading = false;
        }
      });
  }

  processCheckout(): void {
    if (!this.reservationId) {
      this.error = 'Identifiant de réservation invalide';
      return;
    }

    this.loading = true;
    this.error = null;
    this.loadingMessage = 'Création de la session de paiement...';
    this.retryCount++;

    // Construire l'URL de succès absolue
    const successUrl = `${window.location.origin}/payment/success`;
    const cancelUrl = `${window.location.origin}/reservations`;

    // Essayer d'abord avec le service de paiement standard
    this.paymentService.createCheckoutSession(this.reservationId, successUrl, cancelUrl)
      .pipe(
        // La gestion de retry est maintenant dans le service
        finalize(() => {
          if (this.error) {
            this.loading = false;
            this.canRetry = this.retryCount < this.maxRetries;
          }
        }),
        catchError(err => {
          console.error('Erreur lors de la création de la session de paiement:', err);
          this.error = err.message || 'Une erreur est survenue lors de la création de la session de paiement';
          return throwError(() => err);
        })
      )
      .subscribe(async (response) => {
        try {
          await this.paymentService.redirectToCheckout(response.sessionId);
        } catch (err: any) {
          console.error('Erreur lors de la redirection vers Stripe:', err);
          this.error = err.message || 'Une erreur est survenue lors de la redirection vers la page de paiement';
          this.loading = false;
        }
      });
  }
  
  /**
   * Méthode alternative utilisant le service de réservation
   * pour créer une session Stripe
   */
  tryReservationStripeSession(): Observable<{ sessionId: string }> {
    this.loadingMessage = 'Tentative alternative de paiement...';
    
    return this.reservationService.createStripeSession(this.reservationId)
      .pipe(
        tap(response => {
          console.log('Session de paiement créée avec succès via service de réservation:', response);
        }),
        catchError(err => {
          console.error('Erreur service de réservation:', err);
          this.error = 'Erreur lors de la tentative alternative de paiement';
          return throwError(() => err);
        })
      );
  }
} 