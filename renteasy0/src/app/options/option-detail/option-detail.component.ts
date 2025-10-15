import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { OptionService, Option } from '../../services/option.service';

@Component({
  selector: 'app-option-detail',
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
      
      <div *ngIf="loading" class="text-center">
        <div class="spinner-border" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
      </div>
      
      <div *ngIf="error" class="alert alert-danger">
        {{ error }}
      </div>
      
      <div *ngIf="option" class="card">
        <div class="card-header bg-primary text-white">
          <h3 class="card-title mb-0">{{ option.nom }}</h3>
        </div>
        <div class="card-body">
          <div class="row">
            <div class="col-md-8">
              <p class="lead">{{ option.description }}</p>
            </div>
            <div class="col-md-4 text-end">
              <div class="display-6 text-primary">{{ option.tarif | currency:'EUR' }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card {
      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
  `]
})
export class OptionDetailComponent implements OnInit {
  option: Option | null = null;
  loading = true;
  error = '';
  
  constructor(
    private optionService: OptionService,
    private route: ActivatedRoute
  ) {}
  
  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      if (id) {
        this.loadOption(id);
      } else {
        this.error = 'ID de l\'option non valide';
        this.loading = false;
      }
    });
  }
  
  loadOption(id: number): void {
    this.loading = true;
    this.optionService.getOptionById(id).subscribe({
      next: (data) => {
        this.option = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Erreur lors du chargement de l\'option';
        this.loading = false;
        console.error('Erreur lors du chargement de l\'option', err);
      }
    });
  }
} 