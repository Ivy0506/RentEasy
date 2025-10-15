import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { VehiculeService, Vehicule } from '../../services/vehicule.service';
import { CategorieService, Categorie } from '../../services/categorie.service';
import { VehiculeWithPromotion } from '../../services/promotion.service';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Component({
  selector: 'app-vehicules-categories',
  templateUrl: './vehicules-categories.component.html',
  styles: [`
    .category-section {
      margin-bottom: 3rem;
    }
    
    .category-title {
      position: relative;
      margin-bottom: 1.5rem;
      font-size: 1.75rem;
      font-weight: 600;
    }
    
    .category-title::after {
      content: '';
      display: block;
      width: 60px;
      height: 3px;
      background-color: #dc3545;
      margin-top: 8px;
    }
    
    .category-description {
      color: #6c757d;
      max-width: 700px;
      margin-bottom: 1.5rem;
    }
    
    .vehicle-card {
      transition: transform 0.3s ease, box-shadow 0.3s ease;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      border-radius: 8px;
      overflow: hidden;
      height: 100%;
    }
    
    .vehicle-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 20px rgba(0,0,0,0.15);
    }
    
    .vehicle-img {
      height: 180px;
      object-fit: cover;
    }
    
    .vehicle-info {
      padding: 1rem;
    }
    
    .vehicle-price {
      font-weight: bold;
      color: #dc3545;
      font-size: 1.2rem;
    }
    
    .specs-list {
      display: flex;
      margin: 0;
      padding: 0;
      list-style-type: none;
      font-size: 0.85rem;
    }
    
    .specs-list li {
      margin-right: 1rem;
      display: flex;
      align-items: center;
    }
    
    .specs-list i {
      margin-right: 0.25rem;
      color: #6c757d;
    }
    
    .btn-more {
      margin-top: 1rem;
      font-weight: 500;
    }
    
    .empty-message {
      padding: 2rem;
      text-align: center;
      background-color: #f8f9fa;
      border-radius: 8px;
      margin-bottom: 2rem;
    }
    
    .loading-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 200px;
    }
  `],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class VehiculesCategoriesComponent implements OnInit {
  categories: Categorie[] = [];
  vehiculesByCategory: { [key: number]: VehiculeWithPromotion[] } = {};
  loading = false;
  error = '';

  constructor(
    private vehiculeService: VehiculeService,
    private categorieService: CategorieService
  ) { }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading = true;
    this.categorieService.getAllCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.loadVehiclesForCategories();
      },
      error: (err) => {
        console.error('Erreur lors du chargement des catégories:', err);
        this.error = 'Erreur lors du chargement des catégories';
        this.loading = false;
      }
    });
  }

  loadVehiclesForCategories(): void {
    // Utiliser forkJoin pour charger les véhicules de toutes les catégories en parallèle
    const observables: Observable<any>[] = this.categories.map(category => {
      return this.vehiculeService.getVehiculesWithPromotionsByCategorie(category.id).pipe(
        map(vehicules => {
          this.vehiculesByCategory[category.id] = vehicules;
          return vehicules;
        }),
        catchError(err => {
          console.error(`Erreur lors du chargement des véhicules pour la catégorie ${category.id}:`, err);
          return of([]);
        })
      );
    });

    forkJoin(observables).subscribe({
      complete: () => {
        this.loading = false;
      }
    });
  }

  hasVehicles(categoryId: number): boolean {
    return this.vehiculesByCategory[categoryId]?.length > 0;
  }

  // Méthode pour vérifier si un véhicule est en promotion
  vehiculeEnPromotion(vehicule: VehiculeWithPromotion): boolean {
    return vehicule.hasPromotion;
  }

  // Pour l'intégration avec le service de favoris/wishlist
  isFavori(vehiculeId: number): boolean {
    return this.vehiculeService.isFavori(vehiculeId);
  }

  toggleFavori(vehiculeId: number): void {
    this.vehiculeService.toggleFavori(vehiculeId);
  }

  getMarqueName(vehicule: any): string {
    if (!vehicule || !vehicule.marque) return '';
    if (typeof vehicule.marque === 'object' && vehicule.marque !== null) {
      return vehicule.marque.nom || '';
    }
    return vehicule.marque as string;
  }

  getModeleName(vehicule: any): string {
    if (!vehicule || !vehicule.modele) return '';
    if (typeof vehicule.modele === 'object' && vehicule.modele !== null) {
      return vehicule.modele.nom || '';
    }
    return vehicule.modele as string;
  }
} 