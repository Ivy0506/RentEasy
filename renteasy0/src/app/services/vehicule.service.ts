import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, map, catchError, of, throwError, tap } from 'rxjs';
import { Categorie } from './categorie.service';
import { environment } from '../../environments/environment';
import { WishlistService } from './wishlist.service';
import { PromotionService, VehiculeWithPromotion } from './promotion.service';

export interface Vehicule {
  id: number;
  marque: string;
  modele: string;
  tarifJournalier: number;
  disponible: boolean;
  categorieId: number;
  agenceId: string;
  imageUrl: string;
  annee: number;
  carburant: string;
  transmission: string;
  boite: string;
  kilometrage: number;
  couleur?: string;
  matricule?: string;
  categorie?: Categorie;
  agence?: {
    id: string;
    nom: string;
    adresse: string;
    telephone?: string;
    horairesOuverture?: string;
    horairesFermeture?: string;
  };
  promotion?: {
    id: number;
    pourcentageReduction: number;
    dateDebut: string;
    dateFin: string;
  };
}

export interface VehiculeFilters {
  marque?: string;
  modele?: string;
  categorieId?: number;
  minTarif?: number;
  maxTarif?: number;
  disponible?: boolean;
  minAnnee?: number;
  maxAnnee?: number;
  carburant?: string;
  transmission?: string;
  pickupLocation?: string;
  dropLocation?: string;
  pickupDate?: string;
  pickupTime?: string;
  returnDate?: string;
  returnTime?: string;
}

export interface VehiculeSort {
  field: string;
  direction: 'asc' | 'desc';
}

export interface VehiculeResponse {
  data: Vehicule[];
  total: number;
  page: number;
  limit: number;
}

@Injectable({
  providedIn: 'root'
})
export class VehiculeService {
  private apiUrl = `${environment.apiUrl}/vehicules`;
  private wishlistItems: any[] = [];

  constructor(
    private http: HttpClient,
    private wishlistService: WishlistService,
    private promotionService: PromotionService
  ) { 
    // Load wishlist items
    this.loadWishlist();
  }

  private loadWishlist(): void {
    this.wishlistService.getWishlist().subscribe({
      next: (items) => {
        this.wishlistItems = items;
      },
      error: (err) => {
        console.error('Erreur lors du chargement de la liste de souhaits:', err);
      }
    });
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  private handleError(error: HttpErrorResponse) {
    console.error('Erreur lors de la récupération des véhicules populaires:', error);
    return throwError(() => error);
  }

  getVehicules(
    page: number = 1,
    limit: number = 10,
    filters?: VehiculeFilters,
    sort?: VehiculeSort
  ): Observable<VehiculeResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params = params.set(key, value.toString());
        }
      });
    }

    if (sort) {
      params = params.set('sortField', sort.field);
      params = params.set('sortDirection', sort.direction);
    }

    // Récupérer le token d'authentification
    const token = localStorage.getItem('access_token');
    let headers = {};
    if (token) {
      headers = { 'Authorization': `Bearer ${token}` };
    }

    return this.http.get<any>(this.apiUrl, { 
      params,
      headers
    }).pipe(
      map(response => {
        // Vérifier si la réponse est un tableau ou un objet
        if (Array.isArray(response)) {
          // Si c'est un tableau, créer un objet VehiculeResponse
          return {
            data: response,
            total: response.length,
            page: page,
            limit: limit
          } as VehiculeResponse;
        } else if (response && response.data) {
          // Si c'est déjà un objet VehiculeResponse, le retourner tel quel
          return response as VehiculeResponse;
        } else {
          // Cas par défaut, retourner un objet vide
          console.error('Format de réponse inattendu:', response);
          return {
            data: [],
            total: 0,
            page: page,
            limit: limit
          } as VehiculeResponse;
        }
      })
    );
  }

  getVehiculeById(id: number): Observable<Vehicule> {
    return this.http.get<Vehicule>(`${this.apiUrl}/${id}`);
  }

  getVehiculesByCategorie(categorieId: number): Observable<Vehicule[]> {
    return this.getVehicules(1, 100, { categorieId }).pipe(
      map(response => response.data)
    );
  }

  // Nouvelle implémentation avec WishlistService
  toggleFavori(vehiculeId: number): void {
    const isAlreadyInWishlist = this.isFavori(vehiculeId);
    
    // Vérifier l'authentification
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      console.error('Tentative de modification de la wishlist sans être connecté');
      return;
    }
    
    console.log(`Tentative de ${isAlreadyInWishlist ? 'suppression' : 'ajout'} du véhicule #${vehiculeId} ${isAlreadyInWishlist ? 'de' : 'à'} la wishlist`);
    
    if (isAlreadyInWishlist) {
      // Trouver l'id de l'élément dans la wishlist
      const wishlistItem = this.wishlistItems.find(item => item.vehicule.id === vehiculeId);
      if (wishlistItem) {
        this.wishlistService.removeFromWishlist(wishlistItem.id).subscribe({
          next: () => {
            console.log(`Véhicule #${vehiculeId} supprimé de la wishlist avec succès`);
            this.wishlistItems = this.wishlistItems.filter(item => item.vehicule.id !== vehiculeId);
          },
          error: (err) => {
            console.error('Erreur lors de la suppression de l\'article:', err);
          }
        });
      }
    } else {
      this.wishlistService.addToWishlist(vehiculeId).subscribe({
        next: (item) => {
          console.log(`Véhicule #${vehiculeId} ajouté à la wishlist avec succès:`, item);
          this.wishlistItems.push(item);
        },
        error: (err) => {
          console.error(`Erreur lors de l'ajout du véhicule #${vehiculeId} à la liste de souhaits:`, err);
        }
      });
    }
  }

  isFavori(vehiculeId: number): boolean {
    return this.wishlistItems.some(item => item.vehicule.id === vehiculeId);
  }

  getVehiculesDisponibles(): Observable<Vehicule[]> {
    // Récupérer le token d'authentification
    const token = localStorage.getItem('access_token');
    let headers = {};
    if (token) {
      headers = { 'Authorization': `Bearer ${token}` };
    }
    
    return this.http.get<any>(`${this.apiUrl}/disponibles`, { headers }).pipe(
      map(response => {
        // Vérifier si la réponse est un tableau ou un objet
        if (Array.isArray(response)) {
          return response;
        } else if (response && response.data) {
          return response.data;
        } else {
          console.error('Format de réponse inattendu:', response);
          return [];
        }
      })
    );
  }

  getVehiculesDisponiblesRecherche(payload: {
    pickupLocation: string;
    dropLocation: string;
    pickupDate: string;
    pickupTime: string;
    returnDate: string;
    returnTime: string;
  }): Observable<Vehicule[]> {
    console.log('Recherche de véhicules disponibles avec payload:', payload);
    
    // Validation des paramètres requis
    if (!payload.pickupDate || !payload.returnDate) {
      console.error('Erreur: dates manquantes pour la recherche de véhicules');
      return of([]);
    }
    
    // S'assurer que les dates sont correctement formatées (YYYY-MM-DD)
    const dateDebut = this.formatDateIfNeeded(payload.pickupDate);
    const dateFin = this.formatDateIfNeeded(payload.returnDate);
    
    // Créer les paramètres pour l'URL - exactement selon le format que vous avez fourni
    let params = new HttpParams()
      .set('dateDebut', dateDebut)
      .set('dateFin', dateFin);
    
    // Ajouter l'agenceId seulement si elle est sélectionnée
    if (payload.pickupLocation) {
      params = params.set('agenceId', payload.pickupLocation);
    }
    
    // Utiliser l'endpoint de recherche spécifique
    const searchUrl = `${this.apiUrl}/recherche`;
    console.log('URL de recherche complète:', `${searchUrl}?${params.toString()}`);
    
    // Préparer les headers avec le token d'authentification si disponible
    let headers = {};
    const token = localStorage.getItem('access_token');
    if (token) {
      headers = {
        'Authorization': `Bearer ${token}`,
        'Accept': '*/*'
      };
    } else {
      console.warn('Aucun token d\'authentification trouvé');
    }
    
    return this.http.get<any>(searchUrl, {
      params,
      headers
    }).pipe(
      map(response => {
        console.log('Réponse API recherche (raw):', response);
        
        // Extraction des données selon le format de la réponse
        const vehicules = Array.isArray(response) ? response : 
                         (response && response.data ? response.data : []);
        
        console.log('Véhicules disponibles récupérés:', vehicules.length);
        if (vehicules.length > 0) {
          console.log('Premier véhicule récupéré:', vehicules[0]);
        }
        
        // Si aucun véhicule trouvé et en mode de développement, créer des véhicules de test
        if (vehicules.length === 0 && !environment.production && !environment.useRealBackend) {
          console.log('Aucun véhicule trouvé, création de véhicules de test pour le développement');
          return this.getMockVehiclesForTesting(payload.pickupLocation);
        }
        
        // Marquer tous les véhicules comme disponibles pour l'affichage
        return vehicules.map((vehicule: any) => {
          return {
            ...vehicule,
            disponible: true,
            isAvailable: true,
            // Assurer que ces propriétés existent, même avec des valeurs par défaut
            tarifJournalier: vehicule.tarifJournalier || 0,
            imageUrl: vehicule.imageUrl || 'assets/images/default-car.jpg'
          };
        });
      }),
      catchError(error => {
        console.error('Erreur lors de la recherche de véhicules disponibles:', error);
        if (error.status === 404) {
          console.log('Endpoint de recherche non trouvé, l\'API pourrait ne pas supporter cette fonctionnalité');
        } else if (error.status === 401) {
          console.log('Non autorisé: vérifiez que vous êtes connecté et que le token est valide');
        } else if (error.status === 400) {
          console.log('Erreur de requête: vérifiez le format des paramètres', error.error);
        }
        
        // En cas d'erreur et en mode de développement sans backend réel, retourner des véhicules de test
        if (!environment.production && !environment.useRealBackend) {
          console.log('Utilisation de véhicules de test suite à une erreur API');
          return of(this.getMockVehiclesForTesting(payload.pickupLocation));
        }
        
        return of([]);
      })
    );
  }
  
  // Méthode utilitaire pour s'assurer que les dates sont au format YYYY-MM-DD
  private formatDateIfNeeded(dateStr: string): string {
    if (!dateStr) return '';
    
    // Si la date est déjà au format YYYY-MM-DD, la retourner telle quelle
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }
    
    // Format DD/MM/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const parts = dateStr.split('/');
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        console.error('Date invalide:', dateStr);
        return dateStr; // Retourner la date originale en cas d'erreur
      }
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      
      return `${year}-${month}-${day}`;
    } catch (error) {
      console.error('Erreur lors du formatage de la date:', error);
      return dateStr;
    }
  }
  
  // Génère des véhicules fictifs pour le développement
  private getMockVehiclesForTesting(agenceId: string): Vehicule[] {
    console.log(`Génération de véhicules de test pour l'agence: ${agenceId}`);
    const mockVehicles: Vehicule[] = [
      {
        id: 1001,
        couleur: 'Noir',
        matricule: 'TEST-001',
        tarifJournalier: 65,
        disponible: true,
        imageUrl: 'assets/images/vehicles/car1.jpg',
        annee: 2023,
        carburant: 'Diesel',
        transmission: 'Automatique',
        boite: 'Automatique',
        kilometrage: 5000,
        marque: 'Toyota',
        modele: 'Corolla',
        categorieId: 1,
        agenceId: agenceId,
        agence: {
          id: agenceId,
          nom: 'Agence Mahdia',
          adresse: 'Rue de Mahdia',
          telephone: '12345678',
          horairesOuverture: '08:00',
          horairesFermeture: '18:00'
        },
        categorie: {
          id: 1,
          nom: 'Berline',
          description: 'Voiture familiale'
        }
      },
      {
        id: 1002,
        couleur: 'Blanc',
        matricule: 'TEST-002',
        tarifJournalier: 80,
        disponible: true,
        imageUrl: 'assets/images/vehicles/car2.jpg',
        annee: 2022,
        carburant: 'Essence',
        transmission: 'Manuelle',
        boite: 'Manuelle',
        kilometrage: 8000,
        marque: 'Renault',
        modele: 'Clio',
        categorieId: 2,
        agenceId: agenceId,
        agence: {
          id: agenceId,
          nom: 'Agence Mahdia',
          adresse: 'Rue de Mahdia',
          telephone: '12345678',
          horairesOuverture: '08:00',
          horairesFermeture: '18:00'
        },
        categorie: {
          id: 2,
          nom: 'Compacte',
          description: 'Petite voiture économique'
        }
      },
      {
        id: 1003,
        couleur: 'Gris',
        matricule: 'TEST-003',
        tarifJournalier: 120,
        disponible: true,
        imageUrl: 'assets/images/vehicles/car3.jpg',
        annee: 2023,
        carburant: 'Hybride',
        transmission: 'Automatique',
        boite: 'Automatique',
        kilometrage: 3000,
        marque: 'BMW',
        modele: 'X3',
        categorieId: 3,
        agenceId: agenceId,
        agence: {
          id: agenceId,
          nom: 'Agence Mahdia',
          adresse: 'Rue de Mahdia',
          telephone: '12345678',
          horairesOuverture: '08:00',
          horairesFermeture: '18:00'
        },
        categorie: {
          id: 3,
          nom: 'SUV',
          description: 'Véhicule spacieux et polyvalent'
        }
      }
    ];
    
    return mockVehicles;
  }

  // Méthode simplifiée pour vérifier la disponibilité (sans appel API)
  checkVehiculeAvailability(vehiculeId: number, dateDebut: string, dateFin: string): Observable<{available: boolean, message?: string}> {
    console.log(`Vérification de disponibilité pour le véhicule #${vehiculeId} du ${dateDebut} au ${dateFin}`);
    
    // On récupère les informations du véhicule pour vérifier son statut général
    return this.getVehiculeById(vehiculeId).pipe(
      map(vehicule => {
        console.log('Statut de disponibilité du véhicule:', vehicule.disponible);
        
        // Si le véhicule est marqué comme non disponible dans le système,
        // il n'est pas disponible quelle que soit la période
        if (!vehicule.disponible) {
          return { 
            available: false, 
            message: 'Ce véhicule n\'est pas disponible actuellement.' 
          };
        }
        
        // Comme nous n'avons pas d'endpoint pour vérifier la disponibilité spécifique,
        // nous considérons que tous les véhicules actifs sont disponibles
        return { 
          available: true,
          message: 'Véhicule disponible pour la période demandée.'
        };
      }),
      catchError(error => {
        console.error('Erreur lors de la récupération du véhicule:', error);
        return of({ 
          available: false, 
          message: 'Impossible de vérifier la disponibilité de ce véhicule.' 
        });
      })
    );
  }

  // Récupérer les véhicules d'une catégorie avec les infos de promotion
  getVehiculesWithPromotionsByCategorie(categorieId: number): Observable<VehiculeWithPromotion[]> {
    return this.promotionService.getVehiculesWithPromotions().pipe(
      map(vehicules => vehicules.filter(vehicule => vehicule.categorie?.id === categorieId))
    );
  }

  // Récupérer tous les véhicules avec informations de promotion
  getVehiculesWithPromotions(): Observable<VehiculeWithPromotion[]> {
    console.log('Appel de getVehiculesWithPromotions');
    console.log('URL:', `${this.apiUrl}/with-promotions`);
    console.log('Headers:', this.getHeaders());

    // Utiliser l'URL complète depuis l'environnement
    const url = `${environment.apiUrl}/vehicules/promotions`;
    console.log('URL finale:', url);

    return this.promotionService.getVehiculesWithPromotions().pipe(
      tap((response: VehiculeWithPromotion[]) => {
        console.log('Réponse reçue:', response);
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('Erreur détaillée:', {
          status: error.status,
          statusText: error.statusText,
          url: error.url,
          error: error.error,
          message: error.message
        });

        if (error.status === 400) {
          console.error('Erreur de requête - Vérifiez les paramètres et les headers');
        } else if (error.status === 401) {
          console.error('Erreur d\'authentification - Token invalide ou expiré');
        } else if (error.status === 404) {
          console.error('Endpoint non trouvé - Vérifiez l\'URL');
        }

        return throwError(() => error);
      })
    );
  }

  // Vérifier si un véhicule est en promotion
  checkPromotion(vehiculeId: number): Observable<boolean> {
    return this.promotionService.getVehiculesWithPromotions().pipe(
      map(vehicules => {
        const vehicule = vehicules.find(v => v.id === vehiculeId);
        return vehicule ? vehicule.hasPromotion : false;
      })
    );
  }

  // Méthode pour récupérer toutes les marques depuis le backend
  getAllMarques(): Observable<any[]> {
    console.log('Récupération des marques depuis le backend');
    return this.http.get<any[]>(`${environment.apiUrl}/marques`).pipe(
      map(response => {
        console.log('Marques reçues:', response);
        return response;
      }),
      catchError(error => {
        console.error('Erreur lors de la récupération des marques:', error);
        return of([]);
      })
    );
  }

  // Méthode pour récupérer les modèles pour une marque spécifique
  getModelesByMarque(marqueId: number): Observable<any[]> {
    console.log(`Récupération des modèles pour la marque ${marqueId}`);
    return this.http.get<any[]>(`${environment.apiUrl}/modeles/marque/${marqueId}`).pipe(
      map(response => {
        console.log('Modèles reçus:', response);
        return response;
      }),
      catchError(error => {
        console.error('Erreur lors de la récupération des modèles:', error);
        return of([]);
      })
    );
  }

  // Méthode pour récupérer tous les modèles
  getAllModeles(): Observable<any[]> {
    console.log('Récupération de tous les modèles depuis le backend');
    return this.http.get<any[]>(`${environment.apiUrl}/modeles`).pipe(
      map(response => {
        console.log('Tous les modèles reçus:', response);
        return response;
      }),
      catchError(error => {
        console.error('Erreur lors de la récupération de tous les modèles:', error);
        return of([]);
      })
    );
  }

  // Méthode pour récupérer les véhicules populaires
  getPopularVehicles(limit: number = 3): Observable<VehiculeWithPromotion[]> {
    console.log('Récupération des véhicules populaires');
    
    // Utiliser directement la méthode de secours car l'endpoint /populaires n'est pas disponible
    return this.getFallbackPopularVehicles(limit);
  }

  // Méthode de secours pour obtenir les véhicules populaires
  private getFallbackPopularVehicles(limit: number): Observable<VehiculeWithPromotion[]> {
    console.log('Utilisation de la méthode de secours pour les véhicules populaires');
    
    interface VehiculeResponse {
      data?: Vehicule[];
      total?: number;
      page?: number;
      limit?: number;
    }

    return this.http.get<VehiculeResponse>(`${environment.apiUrl}/vehicules`, {
      headers: this.getHeaders(),
      params: new HttpParams()
        .set('limit', limit.toString())
        .set('page', '1')
        .set('disponible', 'true')
    }).pipe(
      map(response => {
        // Vérifier si la réponse est un tableau ou un objet avec data
        const vehicules = Array.isArray(response) ? response as Vehicule[] : 
                         (response && response.data ? response.data : []);
        
        console.log('Véhicules récupérés par la méthode de secours:', vehicules);
        
        // Transformer les véhicules en VehiculeWithPromotion avec des valeurs par défaut pour les champs optionnels
        return vehicules.map(vehicule => ({
          ...vehicule,
          disponible: true,
          isAvailable: true,
          tarifJournalier: vehicule.tarifJournalier || 0,
          imageUrl: vehicule.imageUrl || 'assets/images/default-car.jpg',
          couleur: vehicule.couleur || 'Non spécifiée',
          matricule: vehicule.matricule || 'Non spécifié',
          hasPromotion: false,
          prixOriginal: vehicule.tarifJournalier || 0,
          prixPromo: vehicule.tarifJournalier || 0,
          pourcentageReduction: 0
        } as VehiculeWithPromotion));
      }),
      catchError(error => {
        console.error('Erreur également sur l\'endpoint de secours:', error);
        // En mode développement, retourner des véhicules fictifs
        if (!environment.production) {
          const mockVehicles = this.getMockVehiclesForTesting('1')
            .slice(0, limit)
            .map(v => ({
              ...v,
              couleur: v.couleur || 'Non spécifiée',
              matricule: v.matricule || 'Non spécifié',
              hasPromotion: false,
              prixOriginal: v.tarifJournalier,
              prixPromo: v.tarifJournalier,
              pourcentageReduction: 0
            } as VehiculeWithPromotion));
          return of(mockVehicles);
        }
        return of([]);
      })
    );
  }
} 