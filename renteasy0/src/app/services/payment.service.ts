import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError, of, lastValueFrom, timer, switchMap, retry, retryWhen, delayWhen, scan, tap, map, concatMap, take } from 'rxjs';
import { environment } from '../../environments/environment';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { ReservationService } from './reservation.service';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private apiUrl = `${environment.apiUrl}/payments`;
  private stripePromise: Promise<Stripe | null>;

  constructor(
    private http: HttpClient
  ) {
    // Initialiser Stripe avec la clé publique du service ReservationService
    this.stripePromise = loadStripe('pk_test_51RLAvbPGkliEL390PPPfCcWZ5nxrv0U29ZkR8UVxKuMKeYDethyi8beypPuspOpJ1KXf3UtRjMofXkdFyZPGTEsM00m2cb4GD3');
    
    console.log('PaymentService initialized - API URL:', this.apiUrl);
  }

  // Créer une session de paiement avec Stripe Checkout
  createCheckoutSession(
    reservationId: number,
    successUrl: string = `${window.location.origin}/reservation/success`,
    cancelUrl: string = `${window.location.origin}/reservations`
  ): Observable<{ sessionId: string }> {
    console.log(`Tentative de création de session de paiement pour la réservation #${reservationId}`);
    console.log(`URL API: ${this.apiUrl}/checkout/${reservationId}`);
    console.log('Success URL:', successUrl);
    console.log('Cancel URL:', cancelUrl);
    
    const fullSuccessUrl = successUrl.startsWith('http') ? successUrl : `${window.location.origin}${successUrl.startsWith('/') ? '' : '/'}${successUrl}`;
    const fullCancelUrl = cancelUrl.startsWith('http') ? cancelUrl : `${window.location.origin}${cancelUrl.startsWith('/') ? '' : '/'}${cancelUrl}`;
    
    return this.http.post<{ sessionId: string }>(`${this.apiUrl}/checkout/${reservationId}`, {
      successUrl: fullSuccessUrl,
      cancelUrl: fullCancelUrl
    }).pipe(
      tap(response => {
        console.log('Session de paiement créée avec succès:', response);
      }),
      retryWhen(errors => 
        errors.pipe(
          concatMap((error, i) => {
            const retryAttempt = i + 1;
            if (retryAttempt > 3) {
              return throwError(() => error);
            }
            console.log(`Tentative de création de session ${retryAttempt}/3...`, error);
            return timer(retryAttempt * 1000);
          })
        )
      ),
      catchError(err => {
        console.error('Erreur lors de la création de la session checkout (détails):', err);
        if (err.status) {
          console.error(`Status: ${err.status}, Message: ${err.statusText}`);
        }
        if (err.error) {
          console.error('Erreur détaillée:', err.error);
        }
        return throwError(() => err);
      })
    );
  }

  // Vérifier le statut d'une session de paiement
  verifyCheckoutSession(sessionId: string): Observable<{ success: boolean, message: string, reservationId: number }> {
    console.log(`Vérification de la session de paiement: ${sessionId}`);
    console.log(`URL API: ${this.apiUrl}/verify-checkout?session_id=${sessionId}`);
    
    return this.http.get<{ success: boolean, message: string, reservationId: number }>(`${this.apiUrl}/verify-checkout?session_id=${sessionId}`)
      .pipe(
        tap(response => {
          console.log('Résultat de la vérification:', response);
        }),
        retryWhen(errors => 
          errors.pipe(
            concatMap((error, i) => {
              const retryAttempt = i + 1;
              if (retryAttempt > 3) {
                return throwError(() => error);
              }
              console.log(`Tentative de vérification de session ${retryAttempt}/3...`, error);
              return timer(retryAttempt * 1500); // 1.5s, 3s, 4.5s
            })
          )
        ),
        catchError(err => {
          console.error('Erreur lors de la vérification de la session checkout (détails):', err);
          if (err.status) {
            console.error(`Status: ${err.status}, Message: ${err.statusText}`);
          }
          if (err.error) {
            console.error('Erreur détaillée:', err.error);
          }
          return throwError(() => err);
        })
      );
  }

  // Vérifier le statut d'une session de paiement auprès de Stripe directement
  verifyStripePaymentStatus(sessionId: string): Observable<{ success: boolean, message: string, reservationId: number }> {
    return this.http.get<{ success: boolean, message: string, reservationId: number }>(
      `${this.apiUrl}/check-stripe-session?session_id=${sessionId}&include_reservation=true`
    ).pipe(
      tap(response => {
        console.log('Résultat de la vérification Stripe:', response);
      }),
      retryWhen(errors => 
        errors.pipe(
          concatMap((error, i) => {
            const retryAttempt = i + 1;
            if (retryAttempt > 3) {
              return throwError(() => error);
            }
            console.log(`Vérification Stripe - Tentative ${retryAttempt}/3...`);
            return timer(retryAttempt * 1000);
          })
        )
      ),
      catchError(err => {
        console.error('Erreur lors de la vérification avec Stripe:', err);
        return throwError(() => err);
      })
    );
  }

  // Initialiser un paiement avec Stripe Elements
  initiatePayment(reservationId: number): Observable<{ clientSecret: string }> {
    return this.http.post<{ clientSecret: string }>(`${this.apiUrl}/initiate/${reservationId}`, {})
      .pipe(
        retry(2),
        catchError(err => {
          console.error('Erreur lors de l\'initialisation du paiement:', err);
          return throwError(() => err);
        })
      );
  }

  // Simuler un paiement réussi (pour les tests)
  simulatePayment(reservationId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/simulate-payment/${reservationId}`, {})
      .pipe(
        retry(2),
        catchError(err => {
          console.error('Erreur lors de la simulation du paiement:', err);
          return throwError(() => err);
        })
      );
  }

  // Obtenir l'instance Stripe
  getStripe(): Promise<Stripe | null> {
    return this.stripePromise;
  }

  // Rediriger vers Stripe Checkout
  async redirectToCheckout(sessionId: string): Promise<void> {
    const stripe = await this.stripePromise;
    if (stripe) {
      await stripe.redirectToCheckout({ sessionId });
    } else {
      throw new Error('Stripe n\'a pas pu être initialisé');
    }
  }
  
  // Confirmer manuellement un paiement (en cas de problème de webhook)
  confirmPayment(reservationId: number, sessionId: string): Observable<any> {
    console.log(`Tentative de confirmation manuelle pour reservation #${reservationId}, session: ${sessionId}`);
    
    return this.http.post(`${this.apiUrl}/confirm-payment`, { 
      reservationId, 
      sessionId,
      forceUpdate: true // Forcer la mise à jour du statut
    }).pipe(
      tap(response => {
        console.log('Résultat de la confirmation manuelle:', response);
      }),
      // Retry avec exponential backoff
      retryWhen(errors => 
        errors.pipe(
          concatMap((error, i) => {
            const retryAttempt = i + 1;
            if (retryAttempt > 3) {
              return throwError(() => error);
            }
            console.log(`Tentative de confirmation ${retryAttempt}/3...`);
            return timer(Math.pow(2, retryAttempt - 1) * 1000); // 1s, 2s, 4s
          })
        )
      ),
      // Vérifier le statut après la confirmation
      switchMap(response => {
        // Attendre un peu pour laisser le temps à la base de données de se mettre à jour
        return timer(2000).pipe(
          switchMap(() => this.verifyStripePaymentStatus(sessionId)),
          map(verificationResult => {
            if (!verificationResult.success) {
              throw new Error('Le paiement a été confirmé mais la vérification a échoué');
            }
            return response;
          })
        );
      }),
      catchError(err => {
        console.error('Erreur lors de la confirmation du paiement:', err);
        return throwError(() => err);
      })
    );
  }
  
  // Vérifier périodiquement le statut d'un paiement avec stratégie avancée
  pollPaymentStatus(sessionId: string, maxAttempts = 6, initialDelay = 2000): Observable<{ success: boolean, message: string, reservationId: number }> {
    console.log('Démarrage du polling pour vérifier le statut du paiement...');
    
    return timer(0, initialDelay).pipe(
      // Augmenter le délai entre chaque tentative (2s, 4s, 8s...)
      delayWhen((_, i) => timer(i === 0 ? 0 : Math.min(Math.pow(2, i) * 1000, 10000))),
      // Essayer différentes méthodes de vérification en alternance
      concatMap((_, attempt) => {
        console.log(`Tentative de vérification ${attempt + 1}/${maxAttempts}`);
        
        // Alterner entre les différentes méthodes de vérification
        if (attempt % 2 === 0) {
          return this.verifyCheckoutSession(sessionId).pipe(
            tap(result => console.log('Résultat vérification standard:', result)),
            catchError(err => {
              console.log('Échec vérification standard, essai méthode alternative');
              return this.verifyStripePaymentStatus(sessionId);
            })
          );
        } else {
          return this.verifyStripePaymentStatus(sessionId).pipe(
            tap(result => console.log('Résultat vérification directe:', result)),
            catchError(err => {
              console.log('Échec vérification directe, retour à méthode standard');
              return this.verifyCheckoutSession(sessionId);
            })
          );
        }
      }),
      // Arrêter le polling dès qu'on a un succès ou après le max d'essais
      map(result => {
        if (result.success) {
          console.log('Paiement vérifié avec succès!');
          return result;
        }
        throw new Error('Paiement non confirmé lors de cette vérification');
      }),
      take(1), // Arrêter dès qu'on a un succès
      retryWhen(errors => 
        errors.pipe(
          scan((count, error) => {
            if (count >= maxAttempts - 1) {
              throw error;
            }
            return count + 1;
          }, 0),
          delayWhen(count => timer(Math.min(Math.pow(2, count) * 1000, 10000)))
        )
      ),
      catchError(err => {
        console.error('Toutes les tentatives de vérification ont échoué:', err);
        return throwError(() => new Error('Le paiement n\'a pas pu être vérifié après plusieurs tentatives'));
      })
    );
  }
} 