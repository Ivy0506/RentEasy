import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvisService, Avis, AvisCreateDto } from '../../services/avis.service';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-avis-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="avis-container mt-4">
      <h3 class="mb-3">Avis des clients 
        <span class="badge bg-primary ms-2">{{ avisList.length }}</span>
      </h3>
      
      <!-- Formulaire pour ajouter un avis -->
      <div *ngIf="isLoggedIn && !hasSubmittedReview" class="card mb-4">
        <div class="card-body">
          <h5 class="card-title">Donnez votre avis</h5>
          <div class="mb-3">
            <label for="note" class="form-label">Note</label>
            <div class="star-rating">
              <span *ngFor="let star of [1, 2, 3, 4, 5]" 
                    (click)="newAvis.note = star" 
                    [class.active]="star <= newAvis.note"
                    class="star">★</span>
            </div>
          </div>
          <div class="mb-3">
            <label for="commentaire" class="form-label">Commentaire</label>
            <textarea id="commentaire" rows="3" class="form-control" 
                      [(ngModel)]="newAvis.commentaire" name="commentaire"></textarea>
          </div>
          <button class="btn btn-primary" (click)="submitAvis()" [disabled]="isSubmitting">
            <span *ngIf="!isSubmitting">Soumettre</span>
            <span *ngIf="isSubmitting">Envoi en cours...</span>
          </button>
        </div>
      </div>
      
      <div *ngIf="!isLoggedIn" class="alert alert-info mb-4">
        <i class="bi bi-info-circle-fill me-2"></i>
        Vous devez être <a routerLink="/login" [queryParams]="{returnUrl: currentUrl}">connecté</a> pour laisser un avis.
      </div>
      
      <!-- Chargement des avis -->
      <div *ngIf="isLoading" class="text-center my-4">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
        <p class="mt-2">Chargement des avis...</p>
      </div>
      
      <!-- Liste des avis -->
      <div *ngIf="!isLoading && avisList.length > 0; else noAvis">
        <div *ngFor="let avis of avisList" class="card mb-3">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <h5 class="card-title">{{ avis.client ? avis.client.prenom || 'Client' : 'Client' }} {{ avis.client && avis.client.nom ? avis.client.nom.charAt(0) + '.' : '' }}</h5>
                <div class="text-warning mb-2">{{ formatRating(avis.note) }}</div>
                <p class="card-text">{{ avis.commentaire }}</p>
                <small class="text-muted" *ngIf="avis.createdAt">Publié le {{ formatDate(avis.createdAt) }}</small>
              </div>
              <button *ngIf="isUserAvis(avis)" 
                      class="btn btn-sm btn-outline-danger" 
                      (click)="deleteAvis(avis.id)"
                      [disabled]="isDeleting">
                <i class="bi bi-trash3"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <ng-template #noAvis>
        <div class="alert alert-secondary" *ngIf="!isLoading">
          <i class="bi bi-chat-left-text me-2"></i>
          Aucun avis pour ce véhicule. Soyez le premier à donner votre avis !
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .star-rating {
      display: flex;
      font-size: 1.5rem;
      color: #ccc;
    }
    .star {
      cursor: pointer;
      margin-right: 5px;
    }
    .star:hover, .star.active {
      color: #ffc107;
    }
  `]
})
export class AvisListComponent implements OnInit, OnChanges {
  @Input() vehiculeId?: number;
  
  avisList: Avis[] = [];
  isLoggedIn = false;
  userId: string | null = null;
  hasSubmittedReview = false;
  isSubmitting = false;
  isDeleting = false;
  isLoading = true;
  currentUrl = '';
  
  newAvis: AvisCreateDto = {
    note: 0,
    commentaire: '',
    vehiculeId: 0
  };
  
  constructor(
    private avisService: AvisService,
    private authService: AuthService
  ) {
    this.currentUrl = window.location.pathname;
  }
  
  ngOnInit(): void {
    console.log('AvisListComponent initialized');
    this.isLoggedIn = this.authService.isLoggedIn();
    if (this.isLoggedIn) {
      const user = this.authService.getUser();
      this.userId = user?.id || null;
    }
    
    if (this.vehiculeId) {
      this.newAvis.vehiculeId = this.vehiculeId;
      this.loadAvis();
    } else {
      console.warn('Aucun ID de véhicule fourni au composant AvisListComponent');
      this.isLoading = false;
    }
  }
  
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['vehiculeId'] && !changes['vehiculeId'].firstChange) {
      console.log(`vehiculeId changé: ${changes['vehiculeId'].previousValue} -> ${changes['vehiculeId'].currentValue}`);
      if (this.vehiculeId) {
        this.newAvis.vehiculeId = this.vehiculeId;
        this.loadAvis();
      }
    }
  }
  
  loadAvis(): void {
    if (!this.vehiculeId) {
      console.error('Impossible de charger les avis: vehiculeId est undefined ou null');
      this.isLoading = false;
      return;
    }
    
    console.log(`Chargement des avis pour le véhicule #${this.vehiculeId}`);
    this.isLoading = true;
    
    this.avisService.getAvisByVehicule(this.vehiculeId).subscribe({
      next: (avis) => {
        console.log(`${avis.length} avis chargés pour le véhicule #${this.vehiculeId}:`, avis);
        
        // Trier les avis par date de création (du plus récent au plus ancien)
        this.avisList = avis.sort((a, b) => {
          if (!a.createdAt || !b.createdAt) return 0;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        
        this.checkUserHasReviewed();
        this.isLoading = false;
      },
      error: (err) => {
        console.error(`Erreur lors du chargement des avis pour le véhicule #${this.vehiculeId}:`, err);
        this.isLoading = false;
        this.avisList = []; // Vider la liste en cas d'erreur
      }
    });
  }
  
  checkUserHasReviewed(): void {
    if (this.isLoggedIn && this.userId) {
      this.hasSubmittedReview = this.avisList.some(avis => 
        avis.client && avis.client.id === this.userId
      );
    }
  }
  
  submitAvis(): void {
    if (this.newAvis.note === 0) {
      alert('Veuillez donner une note');
      return;
    }
    
    if (!this.vehiculeId) {
      alert('Erreur: ID du véhicule manquant');
      return;
    }
    
    if (!this.newAvis.commentaire.trim()) {
      alert('Veuillez saisir un commentaire');
      return;
    }
    
    this.isSubmitting = true;
    this.newAvis.vehiculeId = this.vehiculeId;
    
    console.log('Soumission d\'un nouvel avis:', this.newAvis);
    
    this.avisService.createAvis(this.newAvis).subscribe({
      next: (avis) => {
        console.log('Avis créé avec succès:', avis);
        // Recharger tous les avis pour avoir la liste à jour
        this.loadAvis();
        this.hasSubmittedReview = true;
        this.newAvis = {
          note: 0,
          commentaire: '',
          vehiculeId: this.vehiculeId || 0
        };
        this.isSubmitting = false;
      },
      error: (err) => {
        console.error('Erreur lors de la soumission de l\'avis:', err);
        this.isSubmitting = false;
        
        let errorMsg = 'Erreur lors de la soumission de l\'avis.';
        if (err.status === 401) {
          errorMsg = 'Vous devez être connecté pour laisser un avis.';
        } else if (err.error && err.error.message) {
          errorMsg = err.error.message;
        }
        
        alert(errorMsg + ' Veuillez réessayer.');
      }
    });
  }
  
  deleteAvis(avisId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet avis ?')) {
      this.isDeleting = true;
      this.avisService.deleteAvis(avisId).subscribe({
        next: () => {
          console.log(`Avis #${avisId} supprimé avec succès`);
          this.avisList = this.avisList.filter(avis => avis.id !== avisId);
          this.hasSubmittedReview = false;
          this.isDeleting = false;
        },
        error: (err) => {
          console.error('Erreur lors de la suppression de l\'avis:', err);
          this.isDeleting = false;
          alert('Erreur lors de la suppression de l\'avis. Veuillez réessayer.');
        }
      });
    }
  }
  
  isUserAvis(avis: Avis): boolean {
    if (!this.isLoggedIn || !this.userId || !avis.client) return false;
    return this.userId === avis.client.id;
  }
  
  formatRating(note: number): string {
    return this.avisService.formatRating(note);
  }
  
  formatDate(date: string | undefined): string {
    if (!date) return '';
    try {
      const formattedDate = new Date(date).toLocaleDateString();
      return formattedDate;
    } catch (e) {
      console.error('Erreur lors du formatage de la date:', e);
      return date;
    }
  }
} 