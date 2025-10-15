import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AgenceService, Agence } from '../../services/agence.service';

@Component({
  selector: 'app-agence-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container py-4">
      <h2 class="mb-4">Nos agences en Tunisie</h2>
      
      <div *ngIf="loading" class="text-center my-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
      </div>
      
      <div *ngIf="error" class="alert alert-danger">
        {{ error }}
      </div>
      
      <div *ngIf="agences.length > 0" class="row">
        <div *ngFor="let agence of agences" class="col-md-6 col-lg-4 mb-4">
          <div class="card h-100 shadow-sm">
            <div *ngIf="agence.image" class="card-img-container">
              <img [src]="agence.image" class="card-img-top" [alt]="agence.nom" style="height: 180px; object-fit: cover;">
            </div>
            <div *ngIf="!agence.image" class="card-img-container bg-light d-flex align-items-center justify-content-center" style="height: 180px;">
              <i class="bi bi-building fs-1 text-muted"></i>
            </div>
            <div class="card-body">
              <h5 class="card-title">{{ agence.nom }}</h5>
              <p class="card-text">
                <i class="bi bi-geo-alt me-2"></i>{{ agence.adresse }}, {{ agence.ville }}<br>
                <i class="bi bi-telephone me-2"></i>{{ agence.telephone }}<br>
                <i class="bi bi-envelope me-2"></i>{{ agence.email }}<br>
                <i class="bi bi-clock me-2"></i>{{ formatHoraires(agence.horairesOuverture, agence.horairesFermeture) }}
              </p>
              <div class="d-flex justify-content-between align-items-center mt-3">
                <button class="btn btn-outline-primary" [routerLink]="['/agences', agence.id]">
                  Voir les détails
                </button>
                <span class="badge bg-info">{{ getVehiculeCount(agence) }} véhicules</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div *ngIf="!loading && agences.length === 0 && !error" class="alert alert-info">
        Aucune agence disponible pour le moment.
      </div>
    </div>
  `,
  styles: [`
    .card {
      transition: transform 0.3s ease;
      border-radius: 8px;
      overflow: hidden;
    }
    
    .card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important;
    }
    
    .card-img-container {
      overflow: hidden;
    }
    
    .card-img-top {
      transition: transform 0.3s ease;
    }
    
    .card:hover .card-img-top {
      transform: scale(1.05);
    }
  `]
})
export class AgenceListComponent implements OnInit {
  agences: Agence[] = [];
  loading = true;
  error: string | null = null;
  
  constructor(private agenceService: AgenceService) {}
  
  ngOnInit(): void {
    this.loadAgences();
  }
  
  loadAgences(): void {
    this.loading = true;
    this.error = null;
    
    this.agenceService.getAllAgences().subscribe({
      next: (data) => {
        this.agences = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des agences:', err);
        this.error = 'Impossible de charger les agences. Veuillez réessayer plus tard.';
        this.loading = false;
      }
    });
  }
  
  formatHoraires(horairesOuverture: string, horairesFermeture: string): string {
    return this.agenceService.formatHoraires(horairesOuverture, horairesFermeture);
  }
  
  getVehiculeCount(agence: Agence): number {
    return agence.vehicules?.length || 0;
  }
} 