import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container mt-5">
      <div class="row justify-content-center">
        <div class="col-md-6">
          <div class="card">
            <div class="card-header">
              <h3 class="text-center">Nouveau mot de passe</h3>
            </div>
            <div class="card-body">
              <div *ngIf="error" class="alert alert-danger">
                {{ error }}
              </div>
              <div *ngIf="success" class="alert alert-success">
                {{ success }}
              </div>
              
              <div *ngIf="!token" class="alert alert-danger">
                <p><i class="bi bi-exclamation-triangle-fill me-2"></i> Le lien de réinitialisation est invalide ou expiré.</p>
                <p>Veuillez demander un nouveau lien de réinitialisation.</p>
                <div class="d-grid mt-3">
                  <a routerLink="/forgot-password" class="btn btn-primary">Demander un nouveau lien</a>
                </div>
              </div>
              
              <div *ngIf="token && !resetComplete">
                <p class="text-muted mb-4">
                  Veuillez saisir votre nouveau mot de passe ci-dessous.
                </p>
                <form (ngSubmit)="onSubmit()" #resetForm="ngForm">
                  <div class="mb-3">
                    <label for="password" class="form-label">Nouveau mot de passe</label>
                    <input 
                      type="password" 
                      class="form-control" 
                      id="password" 
                      name="password"
                      [(ngModel)]="newPassword"
                      required
                      minlength="6"
                      #passwordInput="ngModel">
                    <div *ngIf="passwordInput.invalid && (passwordInput.dirty || passwordInput.touched)" class="text-danger">
                      <small *ngIf="passwordInput.errors?.['required']">Le mot de passe est requis</small>
                      <small *ngIf="passwordInput.errors?.['minlength']">Le mot de passe doit contenir au moins 6 caractères</small>
                    </div>
                  </div>
                  
                  <div class="mb-3">
                    <label for="confirmPassword" class="form-label">Confirmer le mot de passe</label>
                    <input 
                      type="password" 
                      class="form-control" 
                      id="confirmPassword" 
                      name="confirmPassword"
                      [(ngModel)]="confirmPassword"
                      required
                      #confirmInput="ngModel">
                    <div *ngIf="confirmInput.dirty && newPassword !== confirmPassword" class="text-danger">
                      <small>Les mots de passe ne correspondent pas</small>
                    </div>
                  </div>
                  
                  <div class="d-grid gap-2">
                    <button 
                      type="submit" 
                      class="btn btn-primary"
                      [disabled]="!resetForm.form.valid || newPassword !== confirmPassword || loading">
                      <span *ngIf="!loading">Réinitialiser le mot de passe</span>
                      <span *ngIf="loading" class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    </button>
                    <a routerLink="/login" class="btn btn-link">Retour à la connexion</a>
                  </div>
                </form>
              </div>
              
              <div *ngIf="resetComplete">
                <div class="text-center mb-4">
                  <i class="bi bi-check-circle text-success" style="font-size: 3rem;"></i>
                  <h4 class="mt-3">Mot de passe réinitialisé</h4>
                  <p>Votre mot de passe a été réinitialisé avec succès. Vous allez être redirigé vers la page de connexion...</p>
                </div>
                <div class="d-grid">
                  <a routerLink="/login" [queryParams]="{ reset: 'success' }" class="btn btn-primary">Se connecter</a>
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
export class ResetPasswordComponent implements OnInit {
  token: string = '';
  newPassword: string = '';
  confirmPassword: string = '';
  loading: boolean = false;
  error: string = '';
  success: string = '';
  resetComplete: boolean = false;

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Récupérer le token depuis l'URL
    this.route.queryParams.subscribe(params => {
      this.token = params['token'];
      
      if (!this.token) {
        console.error('Token de réinitialisation manquant dans l\'URL');
      } else {
        console.log('Token de réinitialisation récupéré:', this.token.substring(0, 10) + '...');
      }
    });
  }

  onSubmit(): void {
    if (!this.token) {
      this.error = 'Token de réinitialisation invalide ou manquant';
      return;
    }

    if (!this.newPassword) {
      this.error = 'Veuillez saisir un nouveau mot de passe';
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.error = 'Les mots de passe ne correspondent pas';
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';

    console.log('Envoi de la demande de réinitialisation avec token:', this.token.substring(0, 10) + '...');
    
    this.authService.resetPassword(this.token, this.newPassword).subscribe({
      next: (response) => {
        this.loading = false;
        this.resetComplete = true;
        this.success = response.message || 'Votre mot de passe a été réinitialisé avec succès.';
        console.log('Réinitialisation réussie:', response);
        
        // Rediriger vers la page de connexion après 3 secondes
        setTimeout(() => {
          this.router.navigate(['/login'], { queryParams: { reset: 'success' } });
        }, 3000);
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
        console.error('Erreur lors de la réinitialisation du mot de passe:', err);
      }
    });
  }
} 