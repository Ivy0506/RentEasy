import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

interface LoginForm {
  email: string;
  motDePasse: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container mt-5">
      <div class="row justify-content-center">
        <div class="col-md-6">
          <div class="card">
            <div class="card-header">
              <h3 class="text-center">Connexion</h3>
            </div>
            <div class="card-body">
              <div *ngIf="error" class="alert alert-danger">
                {{ error }}
                <div *ngIf="showDebug">
                  <hr>
                  <small>Statut HTTP: {{ errorStatus }}</small>
                  <pre *ngIf="errorDetails" class="mt-2">{{ errorDetails | json }}</pre>
                </div>
              </div>
              <div *ngIf="successMessage" class="alert alert-success">
                {{ successMessage }}
              </div>
              <div *ngIf="tokenExpiredMessage" class="alert alert-warning">
                {{ tokenExpiredMessage }}
              </div>
              <form (ngSubmit)="onSubmit()" #loginForm="ngForm">
                <div class="mb-3">
                  <label for="email" class="form-label">Email</label>
                  <input 
                    type="email" 
                    class="form-control" 
                    id="email" 
                    name="email"
                    [(ngModel)]="formData.email"
                    required
                    email
                    #email="ngModel">
                  <div *ngIf="email.invalid && (email.dirty || email.touched)" class="text-danger">
                    <small *ngIf="email.errors?.['required']">L'email est requis</small>
                    <small *ngIf="email.errors?.['email']">L'email n'est pas valide</small>
                  </div>
                </div>
                <div class="mb-3">
                  <label for="motDePasse" class="form-label">Mot de passe</label>
                  <input 
                    type="password" 
                    class="form-control" 
                    id="motDePasse" 
                    name="motDePasse"
                    [(ngModel)]="formData.motDePasse"
                    required
                    minlength="6"
                    #motDePasse="ngModel">
                  <div *ngIf="motDePasse.invalid && (motDePasse.dirty || motDePasse.touched)" class="text-danger">
                    <small *ngIf="motDePasse.errors?.['required']">Le mot de passe est requis</small>
                    <small *ngIf="motDePasse.errors?.['minlength']">Le mot de passe doit contenir au moins 6 caractères</small>
                  </div>
                  <div class="mt-1 text-end">
                    <a routerLink="/forgot-password" class="text-muted small">Mot de passe oublié ?</a>
                  </div>
                </div>
                <div class="d-grid gap-2">
                  <button 
                    type="submit" 
                    class="btn btn-primary"
                    [disabled]="!loginForm.form.valid || loading">
                    <span *ngIf="!loading">Se connecter</span>
                    <span *ngIf="loading" class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  </button>
                  <a routerLink="/register" class="btn btn-link">Pas encore inscrit ? Créer un compte</a>
                </div>
              </form>
              
              <div class="mt-3">
                <button *ngIf="!showDebug" (click)="toggleDebug()" class="btn btn-sm btn-outline-secondary">
                  Afficher les informations de débogage
                </button>
                <button *ngIf="showDebug" (click)="toggleDebug()" class="btn btn-sm btn-outline-secondary">
                  Masquer les informations de débogage
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class LoginComponent {
  formData: LoginForm = {
    email: '',
    motDePasse: ''
  };

  error = '';
  errorStatus = '';
  errorDetails: any = null;
  loading = false;
  successMessage = '';
  tokenExpiredMessage = '';
  showDebug = true;
  returnUrl = '/';

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    // Check URL parameters
    this.route.queryParams.subscribe(params => {
      if (params['registered'] === 'success') {
        this.successMessage = 'Inscription réussie ! Vous pouvez maintenant vous connecter.';
      }
      if (params['reset'] === 'success') {
        this.successMessage = 'Votre mot de passe a été réinitialisé avec succès ! Vous pouvez maintenant vous connecter.';
      }
      if (params['tokenExpired'] === 'true') {
        this.tokenExpiredMessage = 'Votre session a expiré. Veuillez vous reconnecter.';
      }
      if (params['authError'] === 'forbidden') {
        this.error = params['message'] || 'Accès refusé. Veuillez vous reconnecter pour accéder à cette ressource.';
        this.errorStatus = '403 Forbidden';
        this.errorDetails = { 
          message: params['message'] || 'Vous n\'avez pas les permissions nécessaires ou votre session a expiré.',
          role: params['role']
        };
      }
      if (params['authError'] === 'invalid_token') {
        this.error = 'Votre token d\'authentification est invalide. Veuillez vous reconnecter.';
        this.errorStatus = 'Token invalide';
      }
      if (params['authError'] === 'missing_token') {
        this.error = 'Vous devez être connecté pour accéder à cette ressource.';
        this.errorStatus = 'Token manquant';
      }
      if (params['returnUrl']) {
        this.returnUrl = params['returnUrl'];
      }
    });
    
    // Clear localStorage if there are auth errors
    if (this.tokenExpiredMessage || this.error) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      localStorage.removeItem('userId');
    }
  }

  toggleDebug() {
    this.showDebug = !this.showDebug;
  }

  onSubmit(): void {
    if (!this.formData.email || !this.formData.motDePasse) {
      this.error = 'Veuillez remplir tous les champs';
      return;
    }

    this.loading = true;
    this.error = '';
    this.errorDetails = null;
    this.errorStatus = '';
    this.successMessage = '';
    this.tokenExpiredMessage = '';

    console.log(`Tentative de connexion pour l'email: ${this.formData.email}`);
    console.log('URL API utilisée:', this.authService['apiUrl']);

    this.authService.login(this.formData.email, this.formData.motDePasse).subscribe({
      next: (response) => {
        this.loading = false;
        console.log('Connexion réussie:', response);
        
        // Vérifier si le token est bien stocké
        const token = localStorage.getItem('access_token');
        const user = localStorage.getItem('user');
        console.log('Token stocké:', token ? 'Oui' : 'Non');
        console.log('User stocké:', user ? 'Oui' : 'Non');
        
        // Analyser le token pour débogage
        if (token) {
          try {
            const parts = token.split('.');
            if (parts.length === 3) {
              const payload = JSON.parse(atob(parts[1]));
              console.log('Payload du token:', payload);
              
              // Vérifier le rôle de l'utilisateur
              if (payload.role) {
                console.log('Rôle de l\'utilisateur:', payload.role);
              }
            }
          } catch (e) {
            console.error('Erreur lors de l\'analyse du token JWT:', e);
          }
        }
        
        // Redirection avec légère temporisation pour s'assurer que tout est bien enregistré
        setTimeout(() => {
          console.log('Redirection vers: /');
          this.router.navigate(['/']);
        }, 300);
      },
      error: (err) => {
        this.loading = false;
        
        // Enregistrer les détails de l'erreur pour le débogage
        this.errorStatus = `${err.status} ${err.statusText}`;
        this.errorDetails = err.error;
        
        console.error('Erreur complète:', err);
        
        if (err.error?.message) {
          this.error = Array.isArray(err.error.message) 
            ? err.error.message.join(', ') 
            : err.error.message;
        } else if (err.status === 401) {
          this.error = 'Identifiants incorrects. Vérifiez votre email et mot de passe.';
        } else if (err.status === 403) {
          this.error = 'Accès refusé. Vous n\'avez pas les permissions nécessaires.';
        } else if (err.status === 0) {
          this.error = 'Impossible de contacter le serveur. Vérifiez votre connexion internet ou le serveur backend.';
        } else {
          this.error = `Erreur lors de la connexion (${err.status}). Veuillez réessayer.`;
        }
        
        console.error('Erreur de connexion:', err);
      }
    });
  }
}
