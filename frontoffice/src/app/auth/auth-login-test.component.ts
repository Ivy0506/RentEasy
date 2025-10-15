import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

/**
 * Composant de test pour diagnostiquer les problèmes de connexion
 * Ce composant permet d'envoyer directement des requêtes HTTP au serveur sans passer par le service AuthService
 */
@Component({
  selector: 'app-auth-login-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container mt-5">
      <div class="card">
        <div class="card-header bg-warning">
          <h3>Outil de test de connexion</h3>
          <p class="text-danger mb-0">
            <i class="bi bi-exclamation-triangle-fill me-2"></i>
            Cet outil est uniquement pour le développement et le test. À retirer en production!
          </p>
        </div>
        <div class="card-body">
          <h4>Test direct de connexion</h4>
          <div class="mb-3">
            <label class="form-label">Email</label>
            <input type="email" class="form-control" [(ngModel)]="email">
          </div>
          <div class="mb-3">
            <label class="form-label">Mot de passe</label>
            <input type="password" class="form-control" [(ngModel)]="password">
          </div>
          <button class="btn btn-primary mb-4" (click)="testLogin()">
            Tester la connexion directe
          </button>

          <div *ngIf="response" class="alert" [ngClass]="{'alert-success': !error, 'alert-danger': error}">
            <h5>Réponse du serveur:</h5>
            <pre>{{ response | json }}</pre>
          </div>

          <hr>

          <h4>Vérification du token actuel</h4>
          <p>Token actuel dans localStorage: {{ getStoredToken() }}</p>
          <p>User actuel dans localStorage: {{ getStoredUser() }}</p>
          
          <button class="btn btn-secondary mb-3" (click)="checkCurrentSession()">
            Vérifier la session actuelle
          </button>
          
          <div *ngIf="sessionStatus" class="alert" [ngClass]="{'alert-success': sessionValid, 'alert-danger': !sessionValid}">
            <h5>Statut de la session:</h5>
            <p>{{ sessionStatus }}</p>
          </div>
          
          <button class="btn btn-outline-danger mb-3" (click)="clearLocalStorage()">
            Effacer localStorage (déconnexion forcée)
          </button>

          <hr>
          
          <h4>Test de réinitialisation de mot de passe</h4>
          
          <div class="mb-3">
            <label class="form-label">Email pour réinitialisation</label>
            <input type="email" class="form-control" [(ngModel)]="resetEmail">
          </div>
          <button class="btn btn-warning mb-3" (click)="requestResetPassword()">
            Demander réinitialisation de mot de passe
          </button>
          
          <div *ngIf="resetRequestResponse" class="alert" [ngClass]="{'alert-success': !resetRequestError, 'alert-danger': resetRequestError}">
            <h5>Réponse de demande de réinitialisation:</h5>
            <pre>{{ resetRequestResponse | json }}</pre>
          </div>
          
          <div class="mb-3 mt-4">
            <label class="form-label">Token de réinitialisation</label>
            <input type="text" class="form-control" [(ngModel)]="resetToken">
          </div>
          <div class="mb-3">
            <label class="form-label">Nouveau mot de passe</label>
            <input type="password" class="form-control" [(ngModel)]="newPassword">
          </div>
          <button class="btn btn-danger mb-3" (click)="resetPassword()">
            Réinitialiser le mot de passe
          </button>
          
          <div *ngIf="resetResponse" class="alert" [ngClass]="{'alert-success': !resetError, 'alert-danger': resetError}">
            <h5>Réponse de réinitialisation:</h5>
            <pre>{{ resetResponse | json }}</pre>
          </div>
          
          <hr>
          
          <h4>Vérification des chemins d'API</h4>
          <p>URL de base de l'API: {{ environment.apiUrl }}</p>
          <p>URL de connexion: {{ apiUrlAuth }}/login</p>
          <p>URL de demande de réinitialisation: {{ apiUrlAuth }}/request-password-reset</p>
          <p>URL de réinitialisation: {{ apiUrlAuth }}/reset-password</p>
        </div>
      </div>
    </div>
  `
})
export class AuthLoginTestComponent {
  email: string = '';
  password: string = '';
  response: any = null;
  error: boolean = false;
  sessionStatus: string = '';
  sessionValid: boolean = false;
  
  // Rendu public pour le template
  apiUrlAuth = `${environment.apiUrl}/auth`;
  
  // Propriétés pour le test de réinitialisation
  resetEmail: string = '';
  resetToken: string = '';
  newPassword: string = '';
  resetRequestResponse: any = null;
  resetRequestError: boolean = false;
  resetResponse: any = null;
  resetError: boolean = false;
  
  // Pour accéder à environment dans le template
  environment = environment;

  constructor(private http: HttpClient) {}

  testLogin() {
    this.response = null;
    this.error = false;

    console.log(`Test direct de connexion pour ${this.email}`);
    console.log('URL de l\'API:', this.apiUrlAuth);

    // Envoi direct de la requête HTTP sans passer par le service AuthService
    this.http.post(`${this.apiUrlAuth}/login`, { 
      email: this.email, 
      motDePasse: this.password 
    }).subscribe({
      next: (response) => {
        this.response = response;
        this.error = false;
        console.log('Connexion réussie:', response);
      },
      error: (err) => {
        this.response = err;
        this.error = true;
        console.error('Erreur de connexion:', err);
      }
    });
  }

  getStoredToken(): string {
    const token = localStorage.getItem('access_token');
    if (!token) return 'Aucun token trouvé';
    if (token.length > 20) {
      return token.substring(0, 10) + '...' + token.substring(token.length - 10);
    }
    return token;
  }

  getStoredUser(): string {
    const userStr = localStorage.getItem('user');
    if (!userStr) return 'Aucun utilisateur trouvé';
    try {
      const user = JSON.parse(userStr);
      return `${user.prenom} ${user.nom} (${user.email})`;
    } catch (e) {
      return 'Utilisateur invalide';
    }
  }

  checkCurrentSession() {
    const token = localStorage.getItem('access_token');
    if (!token) {
      this.sessionStatus = 'Aucun token trouvé. Vous n\'êtes pas connecté.';
      this.sessionValid = false;
      return;
    }

    // Tenter de récupérer le profil utilisateur pour vérifier si le token est valide
    this.http.get(`${environment.apiUrl}/users/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).subscribe({
      next: (response) => {
        this.sessionValid = true;
        this.sessionStatus = 'Session valide. Vous êtes connecté.';
        console.log('Profil utilisateur:', response);
      },
      error: (err) => {
        this.sessionValid = false;
        this.sessionStatus = `Session invalide. Erreur: ${err.status} ${err.statusText}`;
        console.error('Erreur de session:', err);
      }
    });
  }

  clearLocalStorage() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    this.sessionStatus = 'Session terminée. LocalStorage effacé.';
    this.sessionValid = false;
  }
  
  // Méthode pour tester la demande de réinitialisation
  requestResetPassword() {
    this.resetRequestResponse = null;
    this.resetRequestError = false;
    
    console.log(`Demande de réinitialisation pour ${this.resetEmail}`);
    console.log('URL de réinitialisation:', `${this.apiUrlAuth}/request-password-reset`);
    
    this.http.post(`${this.apiUrlAuth}/request-password-reset`, {
      email: this.resetEmail
    }).subscribe({
      next: (response) => {
        this.resetRequestResponse = response;
        this.resetRequestError = false;
        console.log('Demande de réinitialisation réussie:', response);
      },
      error: (err) => {
        this.resetRequestResponse = err;
        this.resetRequestError = true;
        console.error('Erreur lors de la demande de réinitialisation:', err);
      }
    });
  }
  
  // Méthode pour tester la réinitialisation du mot de passe
  resetPassword() {
    this.resetResponse = null;
    this.resetError = false;
    
    if (!this.resetToken || !this.newPassword) {
      alert('Veuillez saisir un token et un nouveau mot de passe');
      return;
    }
    
    console.log(`Réinitialisation du mot de passe avec le token: ${this.resetToken.substring(0, 10)}...`);
    console.log('URL de réinitialisation:', `${this.apiUrlAuth}/reset-password`);
    
    // Afficher dans la console les données exactes envoyées au serveur
    const payload = { token: this.resetToken, newPassword: this.newPassword };
    console.log('Payload envoyé:', payload);
    
    this.http.post(`${this.apiUrlAuth}/reset-password`, payload).subscribe({
      next: (response) => {
        this.resetResponse = response;
        this.resetError = false;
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