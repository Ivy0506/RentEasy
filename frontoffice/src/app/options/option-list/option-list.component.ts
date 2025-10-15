import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { OptionService, Option } from '../../services/option.service';

@Component({
  selector: 'app-option-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container mt-4">
      <h2>Options disponibles</h2>
      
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
            Aucune option disponible pour le moment.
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
export class OptionListComponent implements OnInit {
  options: Option[] = [];
  loading = true;
  error = '';

  constructor(private optionService: OptionService) {}

  ngOnInit(): void {
    this.loadOptions();
  }

  loadOptions(): void {
    this.loading = true;
    this.optionService.getOptions().subscribe({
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