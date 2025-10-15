import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PaymentService } from '../../services/payment.service';
import { ReservationService, ReservationStatus } from '../../services/reservation.service';
import { catchError, finalize, of, timer, switchMap, takeUntil, Subject, tap, retry, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-payment-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-8">
          <div class="card shadow">
            <div class="card-body text-center p-5">
              <div *ngIf="loading" class="mb-4">
                <div class="spinner-border text-primary" role="status">
                  <span class="visually-hidden">Vérification du paiement...</span>
                </div>
                <p class="mt-3">{{ loadingMessage }}</p>
                <div class="progress" style="height: 5px;">
                  <div class="progress-bar progress-bar-striped progress-bar-animated" 
                       [style.width.%]="progressValue"></div>
                </div>
              </div>
              
              <div *ngIf="!loading && success" class="text-success">
                <i class="bi bi-check-circle-fill display-1"></i>
                <h2 class="mt-4">Paiement réussi !</h2>
                <p class="lead">Votre réservation a été confirmée.</p>
                <div class="alert alert-success">
                  <i class="bi bi-info-circle me-2"></i>
                  Le statut de votre réservation a été mis à jour avec succès.
                </div>
                <div class="mt-4">
                  <button class="btn btn-primary me-2" (click)="goToReservations()">
                    <i class="bi bi-list-ul me-2"></i>Voir mes réservations
                  </button>
                  <a class="btn btn-outline-primary" [routerLink]="['/']">
                    <i class="bi bi-house me-2"></i>Retour à l'accueil
                  </a>
                </div>
              </div>
              
              <div *ngIf="!loading && !success" class="text-danger">
                <i class="bi bi-x-circle-fill display-1"></i>
                <h2 class="mt-4">Une erreur est survenue</h2>
                <p class="lead">{{ error || 'Impossible de confirmer le paiement.' }}</p>
                <div class="alert alert-warning" *ngIf="canRetry">
                  <i class="bi bi-exclamation-triangle me-2"></i>
                  Nous allons réessayer de vérifier votre paiement.
                </div>
                <div class="mt-4">
                  <button *ngIf="canRetry" class="btn btn-primary me-2" (click)="retryVerification()">
                    <i class="bi bi-arrow-clockwise me-2"></i>Réessayer
                  </button>
                  <button class="btn btn-outline-danger" (click)="contactSupport()">
                    <i class="bi bi-headset me-2"></i>Contacter le support
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PaymentSuccessComponent implements OnInit, OnDestroy {
  loading = true;
  success = false;
  error: string | null = null;
  loadingMessage = 'Vérification du paiement en cours...';
  progressValue = 0;
  canRetry = true;
  private destroy$ = new Subject<void>();
  private maxRetries = 5;
  private currentRetry = 0;
  private progressInterval: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private paymentService: PaymentService,
    private reservationService: ReservationService
  ) {}

  ngOnInit() {
    this.startProgressBar();
    this.verifyPayment();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }
  }

  private startProgressBar() {
    this.progressValue = 0;
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }
    this.progressInterval = setInterval(() => {
      if (this.progressValue < 90) {
        this.progressValue += 10;
      }
    }, 1000);
  }

  private updateLoadingMessage(attempt: number) {
    const messages = [
      'Vérification du paiement en cours...',
      'Confirmation de la transaction...',
      'Mise à jour du statut de la réservation...',
      'Vérification finale...',
      'Presque terminé...'
    ];
    this.loadingMessage = messages[Math.min(attempt, messages.length - 1)];
  }

  verifyPayment() {
    const sessionId = this.route.snapshot.queryParamMap.get('session_id');
    
    if (!sessionId) {
      this.error = 'Session de paiement non trouvée.';
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = null;
    this.startProgressBar();

    // Utiliser pollPaymentStatus pour une vérification plus robuste
    this.paymentService.pollPaymentStatus(sessionId)
      .pipe(
        takeUntil(this.destroy$),
        tap(response => {
          console.log('Résultat de la vérification:', response);
          this.updateLoadingMessage(this.currentRetry);
        }),
        switchMap(response => {
          if (response.success && response.reservationId) {
            // Forcer la confirmation du paiement
            return this.paymentService.confirmPayment(response.reservationId, sessionId).pipe(
              tap(() => {
                console.log('Paiement confirmé avec succès');
                this.loadingMessage = 'Confirmation du paiement réussie...';
              }),
              // Retry la confirmation si elle échoue
              retry(2),
              switchMap(() => {
                // Attendre un peu puis vérifier le statut de la réservation
                return timer(1500).pipe(
                  switchMap(() => this.reservationService.getReservationById(response.reservationId).pipe(
                    tap(reservation => {
                      if (reservation.statut !== ReservationStatus.APPROUVEE && 
                          reservation.statut !== ReservationStatus.TERMINEE) {
                        throw new Error('Le statut de la réservation n\'a pas été mis à jour correctement');
                      }
                    })
                  ))
                );
              })
            );
          }
          return throwError(() => new Error(response.message || 'Échec de la vérification du paiement'));
        }),
        catchError(error => {
          console.error('Erreur lors de la vérification:', error);
          return of({ success: false, error: error.message });
        }),
        finalize(() => {
          this.loading = false;
          if (this.progressInterval) {
            clearInterval(this.progressInterval);
          }
          this.progressValue = 100;
        })
      )
      .subscribe({
        next: (result: any) => {
          if (result.success === false) {
            this.success = false;
            this.error = result.error;
            this.canRetry = this.currentRetry < this.maxRetries;
          } else {
            this.success = true;
          }
        },
        error: (err) => {
          console.error('Erreur finale:', err);
          this.success = false;
          this.error = err.message || 'Une erreur est survenue lors de la vérification du paiement.';
          this.canRetry = this.currentRetry < this.maxRetries;
        }
      });
  }

  retryVerification() {
    if (this.currentRetry < this.maxRetries) {
      this.currentRetry++;
      this.verifyPayment();
    } else {
      this.error = 'Nombre maximum de tentatives atteint. Veuillez contacter le support.';
      this.canRetry = false;
    }
  }

  goToReservations() {
    this.router.navigate(['/reservations']);
  }

  contactSupport() {
    // Vous pouvez personnaliser cette fonction selon vos besoins
    const supportEmail = 'support@renteasy.com';
    const subject = 'Problème de paiement - Réservation';
    const sessionId = this.route.snapshot.queryParamMap.get('session_id');
    const body = `Problème avec le paiement.\nSession ID: ${sessionId}`;
    
    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
} 