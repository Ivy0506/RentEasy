import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router, ParamMap } from '@angular/router';
import { AgenceService, Agence } from '../../services/agence.service';
import { AuthService, User } from '../../services/auth.service';

@Component({
  selector: 'app-agence-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container py-4">
      <div *ngIf="loading" class="text-center my-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
      </div>
      
      <div *ngIf="error" class="alert alert-danger">
        {{ error }}
      </div>
      
      <div *ngIf="agence && !loading">
        <div class="row mb-4">
          <div class="col-12">
            <button class="btn btn-outline-primary mb-3" (click)="goBack()">
              <i class="bi bi-arrow-left"></i> Retour à la liste
            </button>
            <div class="card">
              <div class="row g-0">
                <div class="col-md-4">
                  <div *ngIf="agence.image" class="h-100">
                    <img [src]="agence.image" [alt]="agence.nom" class="img-fluid h-100" style="object-fit: cover;">
                  </div>
                  <div *ngIf="!agence.image" class="bg-light d-flex align-items-center justify-content-center" style="height: 100%;">
                    <i class="bi bi-building fs-1 text-muted p-5"></i>
                  </div>
                </div>
                <div class="col-md-8">
                  <div class="card-body">
                    <h2 class="card-title">{{ agence.nom }}</h2>
                    <div class="mt-4">
                      <h5>Informations de contact</h5>
                      <ul class="list-unstyled">
                        <li class="mb-2">
                          <i class="bi bi-geo-alt me-2"></i>
                          <strong>Adresse:</strong> {{ agence.adresse }}, {{ agence.codePostal }} {{ agence.ville }}, {{ agence.pays }}
                        </li>
                        <li class="mb-2">
                          <i class="bi bi-telephone me-2"></i>
                          <strong>Téléphone:</strong> {{ agence.telephone }}
                        </li>
                        <li class="mb-2">
                          <i class="bi bi-envelope me-2"></i>
                          <strong>Email:</strong> {{ agence.email }}
                        </li>
                        <li class="mb-2">
                          <i class="bi bi-clock me-2"></i>
                          <strong>Horaires d'ouverture:</strong> {{ formatHoraires(agence.horairesOuverture, agence.horairesFermeture) }}
                        </li>
                        <li class="mb-2">
                          <i class="bi bi-card-text me-2"></i>
                          <strong>Matricule fiscal:</strong> {{ agence.matriculeFiscal }}
                        </li>
                      </ul>
                      <button *ngIf="isLoggedIn" class="btn btn-primary mt-3" (click)="sendMessageToAgence()">
                        <i class="bi bi-chat-dots me-2"></i>Envoyer un message
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="row">
          <div class="col-12">
            <h3 class="mb-3">Véhicules disponibles</h3>
            
            <div *ngIf="agence.vehicules && agence.vehicules.length > 0" class="row">
              <div *ngFor="let vehicule of agence.vehicules" class="col-md-6 col-lg-4 mb-4">
                <div class="card h-100 shadow-sm">
                  <div *ngIf="vehicule.imageUrl" class="card-img-container">
                    <img [src]="vehicule.imageUrl" class="card-img-top" alt="Véhicule" style="height: 180px; object-fit: cover;">
                  </div>
                  <div *ngIf="!vehicule.imageUrl" class="card-img-container bg-light d-flex align-items-center justify-content-center" style="height: 180px;">
                    <i class="bi bi-car-front fs-1 text-muted"></i>
                  </div>
                  <div class="card-body">
                    <div class="badge" [ngClass]="vehicule.disponible ? 'bg-success' : 'bg-danger'">
                      {{ vehicule.disponible ? 'Disponible' : 'Non disponible' }}
                    </div>
                    <h5 class="card-title mt-2">{{ getVehiculeTitle(vehicule) }}</h5>
                    <p class="card-text">
                      <i class="bi bi-calendar me-1"></i> {{ vehicule.annee }}<br>
                      <i class="bi bi-fuel-pump me-1"></i> {{ vehicule.carburant }}<br>
                      <i class="bi bi-gear me-1"></i> {{ vehicule.transmission }}
                    </p>
                    <div class="d-flex justify-content-between align-items-center">
                      <span class="fw-bold text-primary">{{ vehicule.tarifJournalier }} TND / jour</span>
                      <button class="btn btn-sm btn-primary" [routerLink]="['/vehicules', vehicule.id]">
                        Voir les détails
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div *ngIf="!agence.vehicules || agence.vehicules.length === 0" class="alert alert-info">
              <i class="bi bi-info-circle me-2"></i>
              Aucun véhicule disponible pour cette agence actuellement.
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card {
      border-radius: 8px;
      overflow: hidden;
    }
    
    .card-img-container {
      overflow: hidden;
    }
  `]
})
export class AgenceDetailComponent implements OnInit {
  agence: Agence | null = null;
  loading = true;
  error: string | null = null;
  isLoggedIn: boolean = false;
  
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private agenceService: AgenceService,
    private authService: AuthService
  ) {}
  
  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user: User | null) => {
      this.isLoggedIn = !!user;
    });
    
    this.route.paramMap.subscribe((params: ParamMap) => {
      const id = params.get('id');
      if (id) {
        this.loadAgence(id);
      } else {
        this.error = 'ID de l\'agence non trouvé';
        this.loading = false;
      }
    });
  }
  
  loadAgence(id: string): void {
    this.loading = true;
    this.error = null;
    
    this.agenceService.getAgenceById(id).subscribe({
      next: (data) => {
        this.agence = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement de l\'agence:', err);
        this.error = 'Impossible de charger les détails de l\'agence. Veuillez réessayer plus tard.';
        this.loading = false;
      }
    });
  }
  
  formatHoraires(horairesOuverture: string, horairesFermeture: string): string {
    return this.agenceService.formatHoraires(horairesOuverture, horairesFermeture);
  }
  
  getVehiculeTitle(vehicule: any): string {
    if (vehicule.marque && vehicule.modele) {
      if (typeof vehicule.marque === 'object' && vehicule.marque.nom) {
        const marqueNom = vehicule.marque.nom;
        const modeleNom = typeof vehicule.modele === 'object' ? vehicule.modele.nom : vehicule.modele;
        return `${marqueNom} ${modeleNom}`;
      }
    }
    return `${vehicule.marque} ${vehicule.modele}`;
  }
  
  goBack(): void {
    this.router.navigate(['/agences']);
  }
  
  sendMessageToAgence(): void {
    if (this.agence) {
      this.router.navigate(['/messages'], { queryParams: { recipientAgenceId: this.agence.id } });
    }
  }
} 