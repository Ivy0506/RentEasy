import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-confirm-email',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container mt-5">
      <div *ngIf="loading">Confirmation en cours...</div>
      <div *ngIf="success" class="alert alert-success">{{ success }}</div>
      <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
      <a *ngIf="success" routerLink="/login" class="btn btn-primary mt-3">Se connecter</a>
    </div>
  `
})
export class ConfirmEmailComponent implements OnInit {
  loading = true;
  success = '';
  error = '';

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit() {
    const token = this.route.snapshot.paramMap.get('token');
    if (token) {
      this.http.post(`${environment.apiUrl}/auth/confirm-email`, { token }).subscribe({
        next: (res: any) => {
          this.success = res.message || 'Email confirmé avec succès !';
          this.loading = false;
        },
        error: (err) => {
          this.error = err.error?.message || 'Erreur lors de la confirmation.';
          this.loading = false;
        }
      });
    } else {
      this.error = 'Lien de confirmation invalide.';
      this.loading = false;
    }
  }
}

@Component({
  selector: 'app-confirm-email-code',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container mt-5">
      <h2>Confirmation de l'email</h2>
      <form (ngSubmit)="onSubmit()" #form="ngForm">
        <div class="mb-3">
          <label>Code reçu par email</label>
          <input type="text" class="form-control" [(ngModel)]="code" name="code" required maxlength="6" minlength="6">
        </div>
        <button class="btn btn-primary" [disabled]="loading">Valider le code</button>
      </form>
      <div *ngIf="success" class="alert alert-success mt-3">{{ success }}</div>
      <div *ngIf="error" class="alert alert-danger mt-3">{{ error }}</div>
      
      <div class="mt-3">
        <a routerLink="/login" class="btn btn-success">Se connecter</a>
        <button class="btn btn-link ms-2" (click)="resendCode()" [disabled]="loading">Renvoyer le code</button>
      </div>
    </div>
  `
})
export class ConfirmEmailCodeComponent {
  code = '';
  loading = false;
  success = '';
  error = '';
  email = '';

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router
  ) {
    // Récupère l'email dans l'URL ou via query param
    this.email = this.route.snapshot.queryParamMap.get('email') || '';
  }

  onSubmit() {
    this.loading = true;
    this.error = '';
    this.success = '';
    this.http.post(`${environment.apiUrl}/auth/confirm-email-code`, {
      email: this.email,
      code: this.code
    }).subscribe({
      next: (res: any) => {
        this.success = res.message || 'Email confirmé avec succès !';
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Code invalide ou expiré.';
        this.loading = false;
      }
    });
  }

  resendCode() {
    this.loading = true;
    this.http.post(`${environment.apiUrl}/auth/resend-confirmation-code`, { email: this.email }).subscribe({
      next: (res: any) => {
        this.success = 'Code renvoyé !';
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || "Erreur lors de l'envoi du code.";
        this.loading = false;
      }
    });
  }
} 