import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AvisService, Avis } from '../../services/avis.service';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-mes-avis',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container py-4">
      <h2 class="mb-4">Mes avis</h2>
      
      <div *ngIf="loading" class="text-center">
        <div class="spinner-border" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
      </div>
      
      <div *ngIf="error" class="alert alert-danger">
        {{ error }}
      </div>
      
      <div *ngIf="!loading && !error">
        <div *ngIf="avis.length === 0" class="alert alert-info">
          <i class="bi bi-info-circle me-2"></i>
          Vous n'avez pas encore donné d'avis. Consultez les véhicules pour en laisser un !
        </div>
        
        <div *ngIf="avis.length > 0" class="row">
          <div *ngFor="let item of avis" class="col-md-6 mb-4">
            <div class="card h-100">
              <div class="card-header d-flex justify-content-between align-items-center">
                <div class="text-warning">{{ formatRating(item.note) }}</div>
                <button (click)="deleteAvis(item.id)" class="btn btn-sm btn-outline-danger">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
              <div class="card-body">
                <p class="card-text">{{ item.commentaire }}</p>
              </div>
              <div class="card-footer bg-transparent">
                <div class="d-flex justify-content-between align-items-center">
                  <div>
                    <strong>Véhicule:</strong> 
                    {{ getVehiculeLabel(item) }}
                  </div>
                  <button *ngIf="item.vehicule" class="btn btn-sm btn-outline-primary" [routerLink]="['/vehicules', item.vehicule.id]">
                    Voir le véhicule
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .text-warning {
      color: #ffc107;
    }
  `]
})
export class MesAvisComponent implements OnInit {
  avis: Avis[] = [];
  loading = true;
  error: string | null = null;
  
  constructor(
    private avisService: AvisService,
    private authService: AuthService
  ) {}
  
  ngOnInit(): void {
    this.loadAvis();
  }
  
  loadAvis(): void {
    this.loading = true;
    this.error = null;
    
    this.avisService.getMesAvis().subscribe({
      next: (data) => {
        this.avis = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des avis:', err);
        this.error = 'Impossible de charger vos avis. Veuillez réessayer plus tard.';
        this.loading = false;
      }
    });
  }
  
  deleteAvis(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet avis ?')) {
      this.avisService.deleteAvis(id).subscribe({
        next: () => {
          this.avis = this.avis.filter(a => a.id !== id);
          alert('Avis supprimé avec succès');
        },
        error: (err) => {
          console.error('Erreur lors de la suppression:', err);
          alert('Erreur lors de la suppression de l\'avis');
        }
      });
    }
  }
  
  formatRating(note: number): string {
    return this.avisService.formatRating(note);
  }
  
  getVehiculeLabel(avis: Avis): string {
    if (!avis.vehicule) {
      return 'Véhicule non disponible';
    }
    
    const marque = avis.vehicule.marque?.nom || '';
    const modele = avis.vehicule.modele?.nom || '';
    
    if (marque && modele) {
      return `${marque} ${modele}`;
    } else {
      return `Véhicule #${avis.vehicule.id}`;
    }
  }
} 