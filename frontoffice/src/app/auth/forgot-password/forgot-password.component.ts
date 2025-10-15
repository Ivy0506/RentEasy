import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container mt-5">
      <div class="row justify-content-center">
        <div class="col-md-6">
          <div class="card">
            <div class="card-header">
              <h3 class="text-center">Réinitialisation de mot de passe</h3>
            </div>
            <div class="card-body">
              <div *ngIf="error" class="alert alert-danger">
                {{ error }}
              </div>
              <div *ngIf="success" class="alert alert-success">
                {{ success }}
              </div>
              
              <div *ngIf="!emailSent">
                <p class="text-muted mb-4">
                  Veuillez entrer votre adresse email ci-dessous. Vous recevrez un lien pour réinitialiser votre mot de passe.
                </p>
                <form (ngSubmit)="onSubmit()" #resetForm="ngForm">
                  <div class="mb-3">
                    <label for="email" class="form-label">Email</label>
                    <input 
                      type="email" 
                      class="form-control" 
                      id="email" 
                      name="email"
                      [(ngModel)]="email"
                      required
                      email
                      #emailInput="ngModel">
                    <div *ngIf="emailInput.invalid && (emailInput.dirty || emailInput.touched)" class="text-danger">
                      <small *ngIf="emailInput.errors?.['required']">L'email est requis</small>
                      <small *ngIf="emailInput.errors?.['email']">L'email n'est pas valide</small>
                    </div>
                  </div>
                  <div class="d-grid gap-2">
                    <button 
                      type="submit" 
                      class="btn btn-primary"
                      [disabled]="!resetForm.form.valid || loading">
                      <span *ngIf="!loading">Envoyer le lien de réinitialisation</span>
                      <span *ngIf="loading" class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    </button>
                    <a routerLink="/login" class="btn btn-link">Retour à la connexion</a>
                  </div>
                </form>
              </div>
              
              <div *ngIf="emailSent">
                <div class="text-center mb-4">
                  <i class="bi bi-envelope-check text-success" style="font-size: 3rem;"></i>
                  <h4 class="mt-3">Email envoyé</h4>
                  <p>Si l'adresse email existe dans notre système, vous recevrez bientôt un email avec un lien pour réinitialiser votre mot de passe.</p>
                </div>
                <div class="d-grid">
                  <a routerLink="/login" class="btn btn-primary">Retour à la connexion</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class ForgotPasswordComponent {
  email: string = '';
  loading: boolean = false;
  error: string = '';
  success: string = '';
  emailSent: boolean = false;

  constructor(private authService: AuthService) {}

  onSubmit(): void {
    if (!this.email) {
      this.error = 'Veuillez saisir votre adresse email';
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';

    this.authService.requestPasswordReset(this.email).subscribe({
      next: (response) => {
        this.loading = false;
        this.emailSent = true;
        this.success = response.message || 'Si cette adresse existe, un email a été envoyé avec les instructions pour réinitialiser votre mot de passe.';
      },
      error: (err) => {
        this.loading = false;
        if (err.error?.message) {
          this.error = Array.isArray(err.error.message) 
            ? err.error.message.join(', ') 
            : err.error.message;
        } else {
          this.error = 'Une erreur est survenue. Veuillez réessayer plus tard.';
        }
        console.error('Erreur lors de la demande de réinitialisation:', err);
      }
    });
  }
} 