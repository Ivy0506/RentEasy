import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { VehiculeService, Vehicule } from '../../services/vehicule.service';
import { CategorieService, Categorie } from '../../services/categorie.service';

// Interfaces pour les types de marques et modèles
interface MarqueObjet {
  id: number;
  nom: string;
  [key: string]: any;
}

interface ModeleObjet {
  id: number;
  nom: string;
  [key: string]: any;
}

@Component({
  selector: 'app-vehicules-by-category',
  templateUrl: './vehicules-by-category.component.html',
  styleUrls: ['./vehicules-by-category.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class VehiculesByCategoryComponent implements OnInit {
  categories: Categorie[] = [];
  vehiculesByCategorie: { [key: number]: Vehicule[] } = {};
  loading = false;
  error = '';

  constructor(
    private vehiculeService: VehiculeService,
    private categorieService: CategorieService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading = true;
    this.categorieService.getAllCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.loadVehiculesByCategories();
      },
      error: (err) => {
        console.error('Erreur lors du chargement des catégories:', err);
        this.error = 'Erreur lors du chargement des catégories';
        this.loading = false;
      }
    });
  }

  loadVehiculesByCategories(): void {
    const promises = this.categories.map(categorie => {
      return this.vehiculeService.getVehiculesByCategorie(categorie.id).toPromise();
    });

    Promise.all(promises)
      .then(results => {
        results.forEach((vehicules, index) => {
          if (vehicules) {
            this.vehiculesByCategorie[this.categories[index].id] = vehicules;
          }
        });
        this.loading = false;
      })
      .catch(err => {
        console.error('Erreur lors du chargement des véhicules:', err);
        this.error = 'Erreur lors du chargement des véhicules';
        this.loading = false;
      });
  }

  toggleFavori(vehiculeId: number): void {
    this.vehiculeService.toggleFavori(vehiculeId);
  }

  isFavori(vehiculeId: number): boolean {
    return this.vehiculeService.isFavori(vehiculeId);
  }

  // Méthode utilitaire pour obtenir le nom de la marque de manière sûre
  getMarqueName(vehicule: Vehicule): string {
    if (!vehicule || !vehicule.marque) return '';
    
    if (typeof vehicule.marque === 'object' && vehicule.marque !== null) {
      const marqueObj = vehicule.marque as MarqueObjet;
      return marqueObj.nom || '';
    }
    
    return vehicule.marque as string;
  }

  // Méthode utilitaire pour obtenir le nom du modèle de manière sûre
  getModeleName(vehicule: Vehicule): string {
    if (!vehicule || !vehicule.modele) return '';
    
    if (typeof vehicule.modele === 'object' && vehicule.modele !== null) {
      const modeleObj = vehicule.modele as ModeleObjet;
      return modeleObj.nom || '';
    }
    
    return vehicule.modele as string;
  }

  // Méthode utilitaire pour obtenir le texte alternatif des images
  getVehiculeAltText(vehicule: Vehicule): string {
    if (!vehicule) return '';
    return this.getMarqueName(vehicule) + ' ' + this.getModeleName(vehicule);
  }
} 