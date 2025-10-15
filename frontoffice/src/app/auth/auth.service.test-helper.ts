import { Component } from '@angular/core';
import { AuthService } from './auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * Composant de test pour la réinitialisation de mot de passe.
 * Ce composant permet de tester les fonctionnalités de réinitialisation du mot de passe
 * directement depuis l'interface utilisateur sans passer par les emails.
 * 
 * Peut être ajouté temporairement à une route pour le développement.
 */
@Component({
  selector: 'app-password-reset-tester',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container mt-5">
      <div class="card">
        <div class="card-header bg-warning">
          <h3>Outil de test pour la réinitialisation de mot de passe</h3>
          <p class="text-danger mb-0">
            <i class="bi bi-exclamation-triangle-fill me-2"></i>
            Cet outil est uniquement pour le développement et le test. À retirer en production!
          </p>
        </div>
        <div class="card-body">
          <h4>Étape 1: Demande de réinitialisation</h4>
          <div class="mb-3">
            <label class="form-label">Email</label>
            <input type="email" class="form-control" [(ngModel)]="email">
          </div>
          <button class="btn btn-primary mb-4" (click)="requestReset()">
            Demander réinitialisation
          </button>

          <div *ngIf="requestResponse" class="alert" [ngClass]="{'alert-success': !requestError, 'alert-danger': requestError}">
            <pre>{{ requestResponse | json }}</pre>
          </div>

          <hr>

          <h4>Étape 2: Réinitialisation avec token</h4>
          <div class="mb-3">
            <label class="form-label">Token</label>
            <input type="text" class="form-control" [(ngModel)]="token">
          </div>
          <div class="mb-3">
            <label class="form-label">Nouveau mot de passe</label>
            <input type="password" class="form-control" [(ngModel)]="newPassword">
          </div>
          <button class="btn btn-danger mb-4" (click)="resetPassword()">
            Réinitialiser le mot de passe
          </button>

          <div *ngIf="resetResponse" class="alert" [ngClass]="{'alert-success': !resetError, 'alert-danger': resetError}">
            <pre>{{ resetResponse | json }}</pre>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PasswordResetTesterComponent {
  email: string = '';
  token: string = '';
  newPassword: string = '';
  
  requestResponse: any = null;
  resetResponse: any = null;
  requestError: boolean = false;
  resetError: boolean = false;

  constructor(private authService: AuthService) {}

  requestReset() {
    this.requestResponse = null;
    this.requestError = false;

    this.authService.requestPasswordReset(this.email).subscribe({
      next: (response) => {
        this.requestResponse = response;
        console.log('Demande de réinitialisation réussie:', response);
      },
      error: (err) => {
        this.requestResponse = err;
        this.requestError = true;
        console.error('Erreur lors de la demande de réinitialisation:', err);
      }
    });
  }

  resetPassword() {
    this.resetResponse = null;
    this.resetError = false;

    this.authService.resetPassword(this.token, this.newPassword).subscribe({
      next: (response) => {
        this.resetResponse = response;
        console.log('Réinitialisation réussie:', response);
      },
      error: (err) => {
        this.resetResponse = err;
        this.resetError = true;
        console.error('Erreur lors de la réinitialisation:', err);
      }
    });
  }
} 