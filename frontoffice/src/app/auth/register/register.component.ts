import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

// Interface pour le formulaire d'inscription
interface RegisterForm {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  confirmPassword: string;
  telephone: string;
  adresse: string;
  numeroPermis: string;
  dateDelivrancePermis: string;
  dateExpirationPermis: string;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container mt-5">
      <div class="row justify-content-center">
        <div class="col-md-8">
          <div class="card">
            <div class="card-header">
              <h3 class="text-center">Inscription</h3>
            </div>
            <div class="card-body">
              <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
              <form (ngSubmit)="onSubmit()" #registerForm="ngForm">
                <!-- Informations personnelles -->
                <h4 class="mb-3">Informations personnelles</h4>
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label for="nom" class="form-label">Nom</label>
                    <input type="text" class="form-control" id="nom" name="nom" 
                           [(ngModel)]="formData.nom" required>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label for="prenom" class="form-label">Prénom</label>
                    <input type="text" class="form-control" id="prenom" name="prenom" 
                           [(ngModel)]="formData.prenom" required>
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label for="email" class="form-label">Email</label>
                    <input type="email" class="form-control" id="email" name="email" 
                           [(ngModel)]="formData.email" required email>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label for="telephone" class="form-label">Téléphone</label>
                    <input type="tel" class="form-control" id="telephone" name="telephone" 
                           [(ngModel)]="formData.telephone" required>
                  </div>
                </div>

                <div class="mb-3">
                  <label for="adresse" class="form-label">Adresse</label>
                  <input type="text" class="form-control" id="adresse" name="adresse" 
                         [(ngModel)]="formData.adresse" required>
                </div>

                <!-- Informations du permis -->
                <h4 class="mb-3">Informations du permis de conduire</h4>
                <div class="mb-3">
                  <label for="numeroPermis" class="form-label">Numéro de permis</label>
                  <input type="text" class="form-control" id="numeroPermis" name="numeroPermis" 
                         [(ngModel)]="formData.numeroPermis" required>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label for="dateDelivrancePermis" class="form-label">Date de délivrance du permis</label>
                    <input type="date" class="form-control" id="dateDelivrancePermis" name="dateDelivrancePermis" 
                           [(ngModel)]="formData.dateDelivrancePermis" required>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label for="dateExpirationPermis" class="form-label">Date d'expiration du permis</label>
                    <input type="date" class="form-control" id="dateExpirationPermis" name="dateExpirationPermis" 
                           [(ngModel)]="formData.dateExpirationPermis" required>
                  </div>
                </div>

                <!-- Mot de passe -->
                <h4 class="mb-3">Sécurité</h4>
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label for="motDePasse" class="form-label">Mot de passe</label>
                    <input type="password" class="form-control" id="motDePasse" name="motDePasse" 
                           [(ngModel)]="formData.motDePasse" required minlength="6">
                    <div class="form-text">Le mot de passe doit contenir au moins 6 caractères.</div>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label for="confirmPassword" class="form-label">Confirmer le mot de passe</label>
                    <input type="password" class="form-control" id="confirmPassword" name="confirmPassword" 
                           [(ngModel)]="formData.confirmPassword" required>
                  </div>
                </div>

                <div class="d-grid">
                  <button type="submit" class="btn btn-primary" [disabled]="!registerForm.form.valid || loading">
                    <span *ngIf="!loading">S'inscrire</span>
                    <span *ngIf="loading" class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .form-text {
      font-size: 0.875rem;
      color: #6c757d;
    }
  `]
})
export class RegisterComponent {
  formData: RegisterForm = {
    nom: '',
    prenom: '',
    email: '',
    motDePasse: '',
    confirmPassword: '',
    telephone: '',
    adresse: '',
    numeroPermis: '',
    dateDelivrancePermis: '',
    dateExpirationPermis: ''
  };

  error = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit(): void {
    if (this.formData.motDePasse !== this.formData.confirmPassword) {
      this.error = 'Les mots de passe ne correspondent pas';
      return;
    }

    this.loading = true;
    this.error = '';

    // Créer l'objet à envoyer à l'API
    const userData = {
      nom: this.formData.nom,
      prenom: this.formData.prenom,
      email: this.formData.email,
      motDePasse: this.formData.motDePasse,
      telephone: this.formData.telephone,
      adresse: this.formData.adresse,
      numeroPermis: this.formData.numeroPermis,
      dateDelivrancePermis: this.formData.dateDelivrancePermis,
      dateExpirationPermis: this.formData.dateExpirationPermis,
      role: 'client'
    };

    this.authService.register(userData).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/confirm-email-code'], { 
          queryParams: { email: this.formData.email }
        });
      },
      error: (err) => {
        this.loading = false;
        if (err.error?.message) {
          this.error = Array.isArray(err.error.message) 
            ? err.error.message.join(', ') 
            : err.error.message;
        } else {
          this.error = 'Une erreur est survenue lors de l\'inscription';
        }
        console.error('Erreur d\'inscription:', err);
      }
    });
  }
}
