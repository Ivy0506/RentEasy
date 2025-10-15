import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { VehiculeService, Vehicule, VehiculeFilters, VehiculeSort } from '../../services/vehicule.service';
import { CategorieService, Categorie } from '../../services/categorie.service';
import { VehiculeWithPromotion, PromotionService } from '../../services/promotion.service';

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

// Ajouter ces interfaces au début du fichier, après les imports existants
interface Marque {
  id: number;
  nom: string;
  logoUrl?: string;
  description?: string;
  active?: boolean;
}

// Define Modele interface locally
interface Modele {
  id: number;
  nom: string;
  imageUrl?: string;
  description?: string;
  active?: boolean;
  marqueId?: number;
}

@Component({
  selector: 'app-vehicule-list',
  templateUrl: './vehicule-list.component.html',
  styleUrls: ['./vehicule-list.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule]
})
export class VehiculeListComponent implements OnInit {
  vehicules: VehiculeWithPromotion[] = [];
  categories: Categorie[] = [];
  vehiculesByCategorie: { [key: number]: VehiculeWithPromotion[] } = {};
  filteredVehicules: VehiculeWithPromotion[] = []; // Pour stocker les véhicules après filtrage/tri
  allVehicules: VehiculeWithPromotion[] = []; // Stocker tous les véhicules avant filtrage
  totalItems = 0;
  currentPage = 1;
  itemsPerPage = 10;
  loading = false;
  error = '';
  Math = Math; // Pour utiliser Math dans le template

  // Filtres
  filters: VehiculeFilters = {};
  marques: Marque[] = []; // Changé pour accepter des objets au lieu de simples chaînes
  modelesDisponibles: Modele[] = [];
  allModeles: Modele[] = []; // Changé pour accepter des objets
  carburantsDisponibles: string[] = ['Essence', 'Diesel', 'Hybride', 'Électrique']; // Types de carburant disponibles
  allCarburants: string[] = ['Essence', 'Diesel', 'Hybride', 'Électrique']; // Tous les types de carburant
  areFiltersActive = false; // Pour le message "Aucun résultat"
  
  // Options de tri
  sortOptions: { field: string; label: string }[] = [
    { field: 'tarifJournalier', label: 'Prix' },
    { field: 'marque', label: 'Marque' },
    { field: 'modele', label: 'Modèle' },
    { field: 'annee', label: 'Année' }
  ];
  currentSort: VehiculeSort = { field: 'tarifJournalier', direction: 'asc' };

  constructor(
    private vehiculeService: VehiculeService,
    private categorieService: CategorieService,
    private promotionService: PromotionService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.filters.categorieId = params['categorieId'] ? Number(params['categorieId']) : undefined;
      this.filters.pickupLocation = params['pickupLocation'];
      this.filters.dropLocation = params['dropLocation'];
      this.filters.pickupDate = params['pickupDate'];
      this.filters.pickupTime = params['pickupTime'];
      this.filters.returnDate = params['returnDate'];
      this.filters.returnTime = params['returnTime'];

      // Charger les marques depuis le backend
      this.loadMarques();

      // Si tous les critères sont présents, on fait la recherche avancée
      if (
        this.filters.pickupLocation && this.filters.dropLocation &&
        this.filters.pickupDate && this.filters.pickupTime &&
        this.filters.returnDate && this.filters.returnTime
      ) {
        this.rechercheVehiculesDisponibles();
      } else {
        this.loadCategories();
      }
    });

    if (this.modelesDisponibles) {
      this.modelesDisponibles = this.modelesDisponibles.map(m =>
        typeof m === 'string' ? { id: 0, nom: m } : m
      );
    }
  }

  rechercheVehiculesDisponibles() {
    this.loading = true;
    this.vehiculeService.getVehiculesDisponiblesRecherche({
      pickupLocation: this.filters.pickupLocation!,
      dropLocation: this.filters.dropLocation!,
      pickupDate: this.filters.pickupDate!,
      pickupTime: this.filters.pickupTime!,
      returnDate: this.filters.returnDate!,
      returnTime: this.filters.returnTime!
    }).subscribe({
      next: (vehicules) => {
        // Après avoir récupéré les véhicules disponibles, on charge les infos de promotion
        this.promotionService.getVehiculesWithPromotions().subscribe({
          next: (vehiculesWithPromo) => {
            // Enrichir les véhicules avec les infos de promotion
            this.allVehicules = vehicules.map(v => {
              const withPromo = vehiculesWithPromo.find(vp => vp.id === v.id);
              return withPromo || {
                ...v,
                hasPromotion: false,
                prixOriginal: v.tarifJournalier,
                prixPromo: null,
                pourcentageReduction: null,
                couleur: '',
                matricule: '',
                agence: { id: v.agenceId, nom: '', email: '', ville: '', pays: '', image: '' }
              } as unknown as VehiculeWithPromotion;
            });
            this.updateFilterOptions(this.allVehicules);
            this.applyFiltersAndSort();
            this.loading = false;
          },
          error: () => {
            // Fallback en cas d'erreur
            this.allVehicules = vehicules.map(v => ({
              ...v,
              hasPromotion: false,
              prixOriginal: v.tarifJournalier,
              prixPromo: null,
              pourcentageReduction: null,
              couleur: '',
              matricule: '',
              agence: { id: v.agenceId, nom: '', email: '', ville: '', pays: '', image: '' }
            } as unknown as VehiculeWithPromotion));
            this.updateFilterOptions(this.allVehicules);
            this.applyFiltersAndSort();
            this.loading = false;
          }
        });
      },
      error: (err) => {
        this.error = 'Erreur lors de la recherche de véhicules disponibles';
        this.loading = false;
      }
    });
  }

  loadCategories(): void {
    this.loading = true;
    console.log('Chargement des catégories...');
    this.categorieService.getAllCategories().subscribe({
      next: (categories) => {
        console.log('Catégories chargées:', categories);
        if (categories && categories.length > 0) {
          this.categories = categories;
          // Initialiser vehiculesByCategorie avec des tableaux vides pour chaque catégorie
          this.vehiculesByCategorie = {};
          this.categories.forEach(categorie => {
            this.vehiculesByCategorie[categorie.id] = [];
          });
          // Charger les véhicules une fois que les catégories sont chargées
          this.loadVehicules();
        } else {
          console.error('Aucune catégorie trouvée');
          this.error = 'Aucune catégorie trouvée';
          this.loading = false;
        }
      },
      error: (err) => {
        console.error('Erreur lors du chargement des catégories:', err);
        this.error = `Erreur lors du chargement des catégories: ${err.message || 'Erreur inconnue'}`;
        this.loading = false;
      }
    });
  }

  loadVehicules(): void {
    this.loading = true;
    this.error = '';
    console.log('Chargement des véhicules...');
    
    // Utiliser le service promotions pour obtenir tous les véhicules avec info de promotion
    this.getVehiculesWithPromotions();
  }

  getVehiculesWithPromotions(): void {
    this.promotionService.getVehiculesWithPromotions().subscribe({
      next: (vehicules: VehiculeWithPromotion[]) => {
        console.log('Véhicules avec promotions chargés:', vehicules);
        this.allVehicules = vehicules;
        this.updateFilterOptions(this.allVehicules);
        this.applyFiltersAndSort();
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Erreur lors du chargement des véhicules:', err);
        this.error = `Erreur lors du chargement des véhicules: ${err.message || 'Erreur inconnue'}`;
        this.loading = false;
      }
    });
  }

  updateFilterOptions(vehicules: VehiculeWithPromotion[]): void {
    // Si les marques et modèles n'ont pas pu être chargés depuis le backend,
    // les extraire des véhicules comme solution de secours
    if (this.marques.length === 0) {
      this.marques = Array.from(
        new Set(vehicules.map(v => typeof v.marque === 'object' ? (v.marque as any).id : v.marque))
      )
      .filter(marque => marque)
      .map(marqueId => {
        const vehicule = vehicules.find(v => 
          (typeof v.marque === 'object' ? (v.marque as any).id : v.marque) === marqueId
        );
        return typeof vehicule?.marque === 'object' 
          ? vehicule.marque 
          : { id: marqueId, nom: vehicule?.marque || 'Inconnu' };
      })
      .sort((a, b) => a.nom.localeCompare(b.nom));
    }
    
    if (this.allModeles.length === 0) {
      this.allModeles = Array.from(
        new Set(vehicules.map(v => typeof v.modele === 'object' ? (v.modele as any).id : v.modele))
      )
      .filter(modele => modele)
      .map(modeleId => {
        const vehicule = vehicules.find(v => 
          (typeof v.modele === 'object' ? (v.modele as any).id : v.modele) === modeleId
        );
        return typeof vehicule?.modele === 'object' 
          ? vehicule.modele 
          : { id: modeleId, nom: vehicule?.modele || 'Inconnu' };
      })
      .sort((a, b) => a.nom.localeCompare(b.nom));
    }
    
    console.log('Marques disponibles:', this.marques);
    console.log('Tous les modèles:', this.allModeles);
    
    // Mettre à jour les modèles disponibles basés sur les filtres actuels
    this.updateAvailableModels();
  }

  applyFiltersAndSort(): void {
    console.log('Application des filtres:', this.filters);
    
    // Vérifier si des filtres sont actifs
    this.areFiltersActive = Object.entries(this.filters).some(([key, val]) => 
      val !== undefined && val !== null && val !== '' && 
      // Ignorer les valeurs numériques qui sont 0 car elles peuvent être valides
      !(typeof val === 'number' && val === 0)
    );

    // Copie des véhicules pour le filtrage
    let tempVehicules = [...this.allVehicules];
    console.log('Nombre de véhicules avant filtrage:', tempVehicules.length);

    // Filtrage par catégorie
    if (this.filters.categorieId) {
      tempVehicules = tempVehicules.filter(v => 
        v.categorie && v.categorie.id === Number(this.filters.categorieId)
      );
      console.log('Après filtrage par catégorie:', tempVehicules.length);
    }
    
    // Filtrage par marque
    if (this.filters.marque) {
      let marqueId: string | number;
      
      if (typeof this.filters.marque === 'object' && this.filters.marque !== null) {
        const marqueObj = this.filters.marque as unknown as Marque;
        marqueId = (marqueObj as any).id;
      } else {
        marqueId = this.filters.marque as string;
      }
        
      tempVehicules = tempVehicules.filter(v => {
        let vMarqueId: string | number;
        if (typeof v.marque === 'object' && v.marque !== null) {
          vMarqueId = (v.marque as any).id;
        } else {
          vMarqueId = v.marque as string | number;
        }
        return vMarqueId == marqueId;
      });
      console.log('Après filtrage par marque:', tempVehicules.length);
    }
    
    // Filtrage par modèle
    if (this.filters.modele) {
      let modeleId: string | number;
      
      if (typeof this.filters.modele === 'object' && this.filters.modele !== null) {
        const modeleObj = this.filters.modele as unknown as Modele;
        modeleId = (modeleObj as any).id;
      } else {
        modeleId = this.filters.modele as string;
      }
        
      tempVehicules = tempVehicules.filter(v => {
        let vModeleId: string | number;
        if (typeof v.modele === 'object' && v.modele !== null) {
          vModeleId = (v.modele as any).id;
        } else {
          vModeleId = v.modele as string | number;
        }
        return vModeleId == modeleId;
      });
      console.log('Après filtrage par modèle:', tempVehicules.length);
    }
    
    // Filtrage par carburant
    if (this.filters.carburant) {
      tempVehicules = tempVehicules.filter(v => v.carburant === this.filters.carburant);
      console.log('Après filtrage par carburant:', tempVehicules.length);
    }
    
    // Filtrage par tarif minimum
    if (this.filters.minTarif !== undefined && this.filters.minTarif !== null) {
      tempVehicules = tempVehicules.filter(v => v.tarifJournalier >= Number(this.filters.minTarif));
      console.log('Après filtrage par tarif min:', tempVehicules.length);
    }
    
    // Filtrage par tarif maximum
    if (this.filters.maxTarif !== undefined && this.filters.maxTarif !== null) {
      tempVehicules = tempVehicules.filter(v => v.tarifJournalier <= Number(this.filters.maxTarif));
      console.log('Après filtrage par tarif max:', tempVehicules.length);
    }
    
    // Filtrage par année minimum
    if (this.filters.minAnnee !== undefined && this.filters.minAnnee !== null) {
      tempVehicules = tempVehicules.filter(v => v.annee >= Number(this.filters.minAnnee));
      console.log('Après filtrage par année min:', tempVehicules.length);
    }
    
    // Filtrage par année maximum
    if (this.filters.maxAnnee !== undefined && this.filters.maxAnnee !== null) {
      tempVehicules = tempVehicules.filter(v => v.annee <= Number(this.filters.maxAnnee));
      console.log('Après filtrage par année max:', tempVehicules.length);
    }

    // Filtrage par lieu de prise en charge
    if (this.filters.pickupLocation) {
      tempVehicules = tempVehicules.filter(v => 
        v.agence && v.agence.id.toString() === this.filters.pickupLocation
      );
      console.log('Après filtrage par lieu de prise en charge:', tempVehicules.length);
    }
    
    // Filtrage par disponibilité
    if (this.filters.pickupDate && this.filters.returnDate) {
      tempVehicules = tempVehicules.filter(v => v.disponible === true);
      console.log('Après filtrage par disponibilité:', tempVehicules.length);
    }

    // Tri
    tempVehicules.sort((a, b) => {
      let fieldA, fieldB;
      
      // Adaptation pour les champs marque et modèle qui peuvent être des objets
      if (this.currentSort.field === 'marque') {
        fieldA = typeof a.marque === 'object' ? (a.marque as any).nom : a.marque;
        fieldB = typeof b.marque === 'object' ? (b.marque as any).nom : b.marque;
      } else if (this.currentSort.field === 'modele') {
        fieldA = typeof a.modele === 'object' ? (a.modele as any).nom : a.modele;
        fieldB = typeof b.modele === 'object' ? (b.modele as any).nom : b.modele;
      } else {
        fieldA = (a as any)[this.currentSort.field];
        fieldB = (b as any)[this.currentSort.field];
      }
      
      // S'assurer que les valeurs sont comparables
      if (typeof fieldA === 'string') fieldA = fieldA.toLowerCase();
      if (typeof fieldB === 'string') fieldB = fieldB.toLowerCase();

      let comparison = 0;
      if (fieldA > fieldB) {
        comparison = 1;
      } else if (fieldA < fieldB) {
        comparison = -1;
      }

      return this.currentSort.direction === 'desc' ? comparison * -1 : comparison;
    });

    // Mettre à jour les véhicules filtrés
    this.filteredVehicules = tempVehicules;
    this.totalItems = this.filteredVehicules.length;
    
    // Pagination
    this.vehicules = this.filteredVehicules.slice(
      (this.currentPage - 1) * this.itemsPerPage, 
      this.currentPage * this.itemsPerPage
    );
    
    console.log('Véhicules filtrés et triés:', this.vehicules.length);
    this.groupVehiculesByCategorie();

    // Add this mapping after fetching vehicles:
    this.vehicules = this.vehicules.map(v => ({
      ...v,
      marque: typeof v.marque === 'string' ? { id: 0, nom: v.marque } : v.marque,
      modele: typeof v.modele === 'string' ? { id: 0, nom: v.modele } : v.modele
    }));
  }

  groupVehiculesByCategorie(): void {
    console.log('Groupement des véhicules par catégorie...');
    // Réinitialiser complètement l'objet
    this.vehiculesByCategorie = {};
    // Utiliser les véhicules filtrés et triés pour le groupement
    if (!this.filteredVehicules || this.filteredVehicules.length === 0) {
      console.log('Aucun véhicule à grouper');
      return;
    }
    // Créer un tableau pour chaque catégorie qui a des véhicules
    this.filteredVehicules.forEach(vehicule => {
      if (vehicule.categorie && vehicule.categorie.id) {
        if (!this.vehiculesByCategorie[vehicule.categorie.id]) {
          this.vehiculesByCategorie[vehicule.categorie.id] = [];
        }
        this.vehiculesByCategorie[vehicule.categorie.id].push(vehicule);
      }
    });
    console.log('Véhicules groupés par catégorie:', this.vehiculesByCategorie);
  }

  getCategorieName(categorieId: number): string {
    const categorie = this.categories.find(c => c.id === categorieId);
    return categorie ? categorie.nom : 'Catégorie inconnue';
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.applyFiltersAndSort(); // Re-tranche la liste déjà filtrée/triée
  }

  onFilterChange(): void {
    console.log('Changement de filtre détecté:', this.filters);
    
    // Mise à jour des marques disponibles si une catégorie est sélectionnée
    if (this.filters.categorieId) {
      this.updateAvailableMarques();
    }
    
    // Mise à jour des modèles disponibles en fonction de la marque et/ou catégorie
    this.updateAvailableModels();
    
    // Mise à jour des carburants disponibles en fonction des filtres précédents
    this.updateAvailableCarburants();
    
    this.currentPage = 1;
    this.applyFiltersAndSort();
  }

  onSortChange(field: string): void {
    if (this.currentSort.field === field) {
      this.currentSort.direction = this.currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.currentSort = { field, direction: 'asc' };
    }
    this.applyFiltersAndSort(); // Réappliquer le tri
  }

  toggleFavori(vehiculeId: number): void {
    this.vehiculeService.toggleFavori(vehiculeId);
  }

  isFavori(vehiculeId: number): boolean {
    return this.vehiculeService.isFavori(vehiculeId);
  }

  resetFilters(): void {
    console.log('Réinitialisation des filtres');
    this.filters = {};
    this.areFiltersActive = false;
    this.loadMarques();  // Recharger toutes les marques
    this.modelesDisponibles = [...this.allModeles];  // Réinitialiser les modèles disponibles
    this.carburantsDisponibles = [...this.allCarburants];  // Réinitialiser les carburants disponibles
    this.currentPage = 1;
    this.applyFiltersAndSort();
  }

  private ensureModeleType(modele: string | Modele): Modele {
    if (typeof modele === 'string') {
      return { id: 0, nom: modele };
    }
    return modele;
  }

  updateAvailableModels(): void {
    console.log('Mise à jour des modèles disponibles...');
    
    let vehiculesFiltres = [...this.allVehicules];
    
    // Filtrer d'abord par catégorie si sélectionnée
    if (this.filters.categorieId) {
      vehiculesFiltres = vehiculesFiltres.filter(v => 
        v.categorie && v.categorie.id === Number(this.filters.categorieId)
      );
    }
    
    if (this.filters.marque) {
      let marqueId: string | number;
      
      if (typeof this.filters.marque === 'object' && this.filters.marque !== null) {
        const marqueObj = this.filters.marque as unknown as Marque;
        marqueId = (marqueObj as any).id;
      } else {
        marqueId = this.filters.marque as string;
      }
      
      // Filtrer les véhicules par la marque sélectionnée
      vehiculesFiltres = vehiculesFiltres.filter(v => {
        let vMarqueId = typeof v.marque === 'object' ? (v.marque as any).id : v.marque;
        return vMarqueId == marqueId;
      });
      
      // Charger les modèles pour cette marque spécifique depuis le backend
      this.vehiculeService.getModelesByMarque(Number(marqueId)).subscribe({
        next: (modeles) => {
          console.log(`Modèles disponibles pour la marque ${marqueId}:`, modeles);
          
          // Si catégorie sélectionnée, filtrer davantage les modèles selon les véhicules filtrés
          if (this.filters.categorieId) {
            const modelesIds = vehiculesFiltres
              .map(v => typeof v.modele === 'object' ? (v.modele as any).id : v.modele)
              .filter((id, index, self) => id && self.indexOf(id) === index);
            
            this.modelesDisponibles = modeles.filter(modele => 
              modelesIds.includes((modele as any).id)
            );
          } else {
            this.modelesDisponibles = modeles;
          }
          
          // Réinitialiser le modèle si la marque change et que le modèle actuel n'est plus disponible
          if (this.filters.modele) {
            let modeleId: string | number;
            
            if (typeof this.filters.modele === 'object' && this.filters.modele !== null) {
              const modeleObj = this.filters.modele as unknown as Modele;
              modeleId = (modeleObj as any).id;
            } else {
              modeleId = this.filters.modele as string;
            }
            
            const modeleExiste = this.modelesDisponibles.some(m => {
              let mId: string | number;
              if (typeof m === 'object' && m !== null) {
                mId = (m as any).id;
              } else {
                mId = m as string | number;
              }
              return mId == modeleId;
            });
            
            if (!modeleExiste) {
              console.log(`Le modèle ${modeleId} n'est plus disponible, réinitialisation.`);
              this.filters.modele = undefined;
            }
          }
        },
        error: (err) => {
          console.error(`Erreur lors du chargement des modèles pour la marque ${marqueId}:`, err);
          // En cas d'erreur, utiliser la méthode alternative
          // Filtrer les véhicules par catégorie et marque
          
          this.modelesDisponibles = vehiculesFiltres
            .map(v => v.modele)
            .filter((modele, index, self) => {
              if (!modele) return false;
              
              return self.findIndex(m => {
                let mId: string | number;
                let modeleId: string | number;
                
                if (typeof m === 'object' && m !== null) {
                  mId = (m as any).id;
                } else {
                  mId = m as string | number;
                }
                
                if (typeof modele === 'object' && modele !== null) {
                  modeleId = (modele as any).id;
                } else {
                  modeleId = modele as string | number;
                }
                
                return mId === modeleId;
              }) === index;
            })
            .sort((a, b) => {
              const nomA = typeof a === 'object' && a !== null ? (a as any).nom : String(a);
              const nomB = typeof b === 'object' && b !== null ? (b as any).nom : String(b);
              return nomA.localeCompare(nomB);
            }) as Modele[];
        }
      });
    } else {
      // Si aucune marque n'est sélectionnée, mais une catégorie l'est
      if (this.filters.categorieId) {
        // Extraire les modèles disponibles dans cette catégorie
        const modelesIds = vehiculesFiltres
          .map(v => typeof v.modele === 'object' ? (v.modele as any).id : v.modele)
          .filter((id, index, self) => id && self.indexOf(id) === index);
        
        this.modelesDisponibles = this.allModeles.filter(modele => 
          modelesIds.includes((modele as any).id)
        );
      } else {
        // Si ni catégorie ni marque n'est sélectionnée, afficher tous les modèles
      this.modelesDisponibles = [...this.allModeles];
    }
      console.log('Modèles disponibles:', this.modelesDisponibles);
    }

    if (this.modelesDisponibles) {
      this.modelesDisponibles = this.modelesDisponibles.map(m => this.ensureModeleType(m));
    }
  }

  vehiculeEnPromotion(vehicule: VehiculeWithPromotion): boolean {
    return vehicule.hasPromotion;
  }

  // Méthode utilitaire pour obtenir le nom de la marque de manière sûre
  getMarqueName(vehicule: VehiculeWithPromotion): string {
    if (!vehicule || !vehicule.marque) return '';
    
    if (typeof vehicule.marque === 'object' && vehicule.marque !== null) {
      const marqueObj = vehicule.marque as any;
      return marqueObj.nom || '';
    }
    
    return vehicule.marque as string;
  }

  // Méthode utilitaire pour obtenir le nom du modèle de manière sûre
  getModeleName(vehicule: VehiculeWithPromotion): string {
    if (!vehicule || !vehicule.modele) return '';
    
    if (typeof vehicule.modele === 'object' && vehicule.modele !== null) {
      const modeleObj = vehicule.modele as any;
      return modeleObj.nom || '';
    }
    
    return vehicule.modele as string;
  }

  // Méthode utilitaire pour obtenir le texte alternatif des images
  getVehiculeAltText(vehicule: VehiculeWithPromotion): string {
    if (!vehicule) return '';
    return this.getMarqueName(vehicule) + ' ' + this.getModeleName(vehicule);
  }

  // Nouvelle méthode pour charger les marques
  loadMarques(): void {
    console.log('Chargement des marques...');
    this.vehiculeService.getAllMarques().subscribe({
      next: (marques) => {
        console.log('Marques chargées:', marques);
        this.marques = marques;
        // Charger tous les modèles
        this.loadAllModeles();
      },
      error: (err) => {
        console.error('Erreur lors du chargement des marques:', err);
        // En cas d'erreur, on utilisera la méthode alternative qui extrait les marques des véhicules
      }
    });
  }

  // Nouvelle méthode pour charger tous les modèles
  loadAllModeles(): void {
    console.log('Chargement de tous les modèles...');
    this.vehiculeService.getAllModeles().subscribe({
      next: (modeles) => {
        console.log('Tous les modèles chargés:', modeles);
        this.allModeles = modeles;
        this.updateAvailableModels();
      },
      error: (err) => {
        console.error('Erreur lors du chargement des modèles:', err);
        // En cas d'erreur, on utilisera la méthode alternative qui extrait les modèles des véhicules
      }
    });
  }

  // Méthode pour filtrer les marques disponibles en fonction de la catégorie sélectionnée
  updateAvailableMarques(): void {
    console.log('Mise à jour des marques disponibles pour la catégorie:', this.filters.categorieId);
    
    // Si une catégorie est sélectionnée, filtrer les marques disponibles dans cette catégorie
    if (this.filters.categorieId) {
      // Filtrer les véhicules par catégorie
      const vehiculesFiltres = this.allVehicules.filter(v => 
        v.categorie && v.categorie.id === Number(this.filters.categorieId)
      );
      
      // Extraire les marques uniques de ces véhicules
      const marquesId = vehiculesFiltres
        .map(v => typeof v.marque === 'object' ? (v.marque as any).id : v.marque)
        .filter((id, index, self) => id && self.indexOf(id) === index);
      
      // Filtrer les marques disponibles
      this.marques = this.marques.filter(marque => marquesId.includes((marque as any).id));
      console.log('Marques disponibles après filtrage par catégorie:', this.marques);
      
      // Si la marque actuellement sélectionnée n'est plus disponible, la réinitialiser
      if (this.filters.marque) {
        const marqueId = typeof this.filters.marque === 'object' ? (this.filters.marque as any).id : this.filters.marque;
        if (!marquesId.includes(marqueId)) {
          console.log(`La marque ${marqueId} n'est plus disponible, réinitialisation.`);
          this.filters.marque = undefined;
          this.filters.modele = undefined; // Réinitialiser également le modèle
        }
      }
    } else {
      // Si aucune catégorie n'est sélectionnée, charger toutes les marques
      this.loadMarques();
    }
  }

  // Méthode pour filtrer les carburants disponibles en fonction des filtres précédents
  updateAvailableCarburants(): void {
    console.log('Mise à jour des carburants disponibles...');
    
    // Filtrer les véhicules selon les critères actuels (catégorie et marque)
    let vehiculesFiltres = [...this.allVehicules];
    
    // Filtrage par catégorie
    if (this.filters.categorieId) {
      vehiculesFiltres = vehiculesFiltres.filter(v => 
        v.categorie && v.categorie.id === Number(this.filters.categorieId)
      );
    }
    
    // Filtrage par marque
    if (this.filters.marque) {
      let marqueId = typeof this.filters.marque === 'object' ? (this.filters.marque as any).id : this.filters.marque;
      vehiculesFiltres = vehiculesFiltres.filter(v => {
        let vMarqueId = typeof v.marque === 'object' ? (v.marque as any).id : v.marque;
        return vMarqueId == marqueId;
      });
    }
    
    // Filtrage par modèle
    if (this.filters.modele) {
      let modeleId = typeof this.filters.modele === 'object' ? (this.filters.modele as any).id : this.filters.modele;
      vehiculesFiltres = vehiculesFiltres.filter(v => {
        let vModeleId = typeof v.modele === 'object' ? (v.modele as any).id : v.modele;
        return vModeleId == modeleId;
      });
    }
    
    // Extraire les types de carburant uniques disponibles
    this.carburantsDisponibles = vehiculesFiltres
      .map(v => v.carburant)
      .filter((carburant, index, self) => carburant && self.indexOf(carburant) === index);
    
    console.log('Carburants disponibles après filtrage:', this.carburantsDisponibles);
    
    // Si le carburant actuellement sélectionné n'est plus disponible, le réinitialiser
    if (this.filters.carburant && !this.carburantsDisponibles.includes(this.filters.carburant)) {
      console.log(`Le carburant ${this.filters.carburant} n'est plus disponible, réinitialisation.`);
      this.filters.carburant = undefined;
    }
  }
} 