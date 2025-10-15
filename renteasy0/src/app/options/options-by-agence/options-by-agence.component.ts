import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { OptionService, Option } from '../../services/option.service';
import { AgenceService, Agence } from '../../services/agence.service';

@Component({
  selector: 'app-options-by-agence',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container mt-4">
      <div class="row">
        <div class="col-12">
          <a routerLink="/options" class="btn btn-outline-secondary mb-3">
            <i class="bi bi-arrow-left"></i> Retour à la liste
          </a>
        </div>
      </div>
      
      <h2 *ngIf="agenceName">Options disponibles - {{ agenceName }}</h2>
      <h2 *ngIf="!agenceName">Options par agence</h2>
      
      <div class="row mt-4">
        <div *ngIf="loading" class="col-12 text-center">
          <div class="spinner-border" role="status">
            <span class="visually-hidden">Chargement...</span>
          </div>
        </div>
        
        <div *ngIf="error" class="col-12">
          <div class="alert alert-danger">
            {{ error }}
          </div>
        </div>
        
        <div *ngIf="!loading && !error && options.length === 0" class="col-12">
          <div class="alert alert-info">
            Aucune option disponible pour cette agence.
          </div>
        </div>
        
        <div *ngFor="let option of options" class="col-md-4 mb-3">
          <div class="card h-100">
            <div class="card-body">
              <h5 class="card-title">{{ option.nom }}</h5>
              <p class="card-text">{{ option.description }}</p>
              <div class="d-flex justify-content-between align-items-center">
                <span class="badge bg-primary">{{ option.tarif | currency:'EUR' }}</span>
                <a [routerLink]="['/options', option.id]" class="btn btn-sm btn-outline-primary">Détails</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card {
      transition: transform 0.2s;
    }
    .card:hover {
      transform: translateY(-5px);
      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
  `]
})
export class OptionsByAgenceComponent implements OnInit {
  options: Option[] = [];
  loading = true;
  error = '';
  agenceId: string = '';
  agenceName: string = '';
  
  constructor(
    private optionService: OptionService,
    private agenceService: AgenceService,
    private route: ActivatedRoute
  ) {}
  
  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.agenceId = id;
        this.loadAgenceName();
        this.loadOptions();
      } else {
        this.error = 'ID de l\'agence non valide';
        this.loading = false;
      }
    });
  }
  
  loadAgenceName(): void {
    this.agenceService.getAgenceById(this.agenceId).subscribe({
      next: (agence: Agence) => {
        this.agenceName = agence.nom;
      },
      error: () => {
        console.error('Erreur lors du chargement des informations de l\'agence');
      }
    });
  }
  
  loadOptions(): void {
    this.loading = true;
    this.optionService.getOptionsByAgence(this.agenceId).subscribe({
      next: (data) => {
        this.options = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Erreur lors du chargement des options';
        this.loading = false;
        console.error('Erreur lors du chargement des options', err);
      }
    });
  }
} 