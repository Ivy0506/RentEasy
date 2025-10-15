import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map, tap, switchMap, retry } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Router } from '@angular/router';

export interface WishlistItem {
  id: number;
  dateAjout: string;
  vehicule: {
    id: number;
    couleur: string;
    matricule: string;
    tarifJournalier: number;
    disponible: boolean;
    imageUrl: string;
    annee: number;
    carburant: string;
    transmission: string;
    boite: string;
    kilometrage: number;
    modele: any;
    marque: any;
    categorie: {
      id: number;
      nom: string;
      description: string;
    };
    agence: {
      id: string;
      nom: string;
      email: string;
      matriculeFiscal: string;
      telephone: string;
      adresse: string;
      ville: string;
      pays: string;
      codePostal: number;
      horairesOuverture: string;
      horairesFermeture: string;
      image: string;
      adminAgenceId: string;
    };
  };
  client: {
    id: string;
    nom: string;
    prenom: string;
    email: string;
    role: string;
    telephone: string;
    adresse: string;
    actif: boolean;
    dateInscription: string;
    agenceId: string | null;
  };
}

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private apiUrl = `${environment.apiUrl}/wishlist`;

  constructor(
    private http: HttpClient,
    private router: Router
  ) { }

  // Récupérer tous les articles de la wishlist
  getWishlist(): Observable<WishlistItem[]> {
    // Check if in development mode without real backend
    if (!environment.production && !environment.useRealBackend) {
      console.log('Mode développement sans backend réel: simulation de données de wishlist');
      return of(this.generateMockWishlistItems());
    }
    
    console.log('Récupération de la wishlist depuis', this.apiUrl);
    
    // Vérifier si l'utilisateur est connecté
    const userStr = localStorage.getItem('user');
    let token = localStorage.getItem('access_token');
    
    // Si pas de token direct, essayer de le récupérer depuis l'objet user
    if (!token && userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user && user.token) {
          token = user.token;
          console.log('Token récupéré depuis l\'objet user');
          
          // Synchroniser les deux méthodes de stockage
          localStorage.setItem('access_token', user.token);
        }
      } catch (e) {
        console.error('Erreur lors de la récupération du token depuis l\'objet user:', e);
      }
    }
    
    if (!token) {
      console.warn('Tentative de récupération de la wishlist sans token d\'authentification');
      // En mode développement, retourner des données fictives même si non connecté
      if (!environment.production) {
        console.log('Mode développement: retour de données fictives malgré absence de connexion');
        return of(this.generateMockWishlistItems());
      }
      
      // Rediriger vers la page de connexion
      this.router.navigate(['/login'], { 
        queryParams: { 
          authError: 'missing_token',
          returnUrl: '/wishlist'
        } 
      });
      
      return throwError(() => new Error('Vous devez être connecté pour accéder à votre liste de souhaits'));
    }
    
    // Vérifier si le token est valide (format JWT)
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        console.error('Format de token invalide:', token);
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        
        this.router.navigate(['/login'], { 
          queryParams: { 
            authError: 'invalid_token',
            returnUrl: '/wishlist'
          } 
        });
        
        return throwError(() => new Error('Token d\'authentification invalide'));
      }
      
      // Vérifier l'expiration du token
      const payload = JSON.parse(atob(parts[1]));
      console.log('Payload du token:', payload);
      
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        console.warn('Le token a expiré!');
        
        // Supprimer les données d'authentification périmées
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        localStorage.removeItem('userId');
        
        // Rediriger vers la page de connexion
        this.router.navigate(['/login'], { 
          queryParams: { 
            tokenExpired: true,
            returnUrl: '/wishlist'
          } 
        });
        
        return throwError(() => new Error('Votre session a expiré. Veuillez vous reconnecter.'));
      }
      
      // Vérifier le rôle dans le token
      if (payload.role && payload.role !== 'client') {
        console.warn(`Rôle incorrect dans le token: ${payload.role}, attendu: client`);
      }
    } catch (e) {
      console.error('Erreur lors de l\'analyse du token JWT:', e);
    }
    
    console.log('Token d\'authentification trouvé, envoi de la requête...');
    
    // Créer des en-têtes HTTP explicites pour s'assurer que le token est bien envoyé
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
    
    // Ajouter le token d'autorisation
    if (token) {
      if (token.startsWith('Bearer ')) {
        headers = headers.set('Authorization', token);
      } else {
        headers = headers.set('Authorization', `Bearer ${token}`);
      }
    }
    
    // Afficher les en-têtes pour le débogage
    console.log('En-têtes de la requête:', headers.keys());
    console.log('Token utilisé:', token.substring(0, 15) + '...');
    
    return this.http.get<WishlistItem[]>(this.apiUrl, { headers })
      .pipe(
        retry(1), // Réessayer une fois en cas d'erreur
        tap(items => {
          console.log(`${items.length} articles récupérés dans la wishlist`);
        }),
        catchError(err => {
          console.error('Erreur lors de la récupération de la wishlist:', err);
          
          if (err.status === 401) {
            console.warn('Erreur d\'authentification (401) lors de la récupération de la wishlist');
            // Si en développement, retourner des données fictives
            if (!environment.production) {
              console.log('Mode développement: retour de données fictives malgré erreur 401');
              return of(this.generateMockWishlistItems());
            }
            
            // Rediriger vers la page de connexion
            this.router.navigate(['/login'], { 
              queryParams: { 
                authError: 'unauthorized',
                returnUrl: '/wishlist'
              } 
            });
          } else if (err.status === 403) {
            console.warn('Erreur d\'autorisation (403) lors de la récupération de la wishlist');
            
            // Vérifier le token JWT pour débogage
            if (token) {
              try {
                const parts = token.split('.');
                if (parts.length === 3) {
                  const payload = JSON.parse(atob(parts[1]));
                  console.log('Payload du token:', payload);
                  
                  if (payload.exp && payload.exp * 1000 < Date.now()) {
                    console.warn('Le token a expiré!');
                    
                    // Supprimer les données d'authentification périmées
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('user');
                    localStorage.removeItem('userId');
                    
                    // Rediriger vers la page de connexion
                    this.router.navigate(['/login'], { 
                      queryParams: { 
                        tokenExpired: true,
                        returnUrl: '/wishlist'
                      } 
                    });
                  } else {
                    // Le token n'a pas expiré mais on a quand même un 403
                    console.warn('Token valide mais accès refusé (403). Problème de permissions ou de rôle.');
                    
                    // Forcer une reconnexion pour rafraîchir le token
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('user');
                    localStorage.removeItem('userId');
                    
                    this.router.navigate(['/login'], { 
                      queryParams: { 
                        authError: 'forbidden',
                        returnUrl: '/wishlist'
                      } 
                    });
                  }
                }
              } catch (e) {
                console.error('Erreur lors de l\'analyse du token JWT:', e);
              }
            }
            
            // Si en développement, retourner des données fictives
            if (!environment.production) {
              console.log('Mode développement: retour de données fictives malgré erreur 403');
              return of(this.generateMockWishlistItems());
            }
          }
          
          return this.handleError(err);
        })
      );
  }

  // Ajouter un véhicule à la wishlist
  addToWishlist(vehiculeId: number): Observable<WishlistItem> {
    // Check if in development mode without real backend
    if (!environment.production && !environment.useRealBackend) {
      console.log('Mode développement sans backend réel: simulation d\'ajout à la wishlist');
      return of(this.createMockWishlistItem(vehiculeId));
    }
    
    console.log(`Ajout du véhicule #${vehiculeId} à la wishlist via ${this.apiUrl}`);
    
    // Vérifier l'authentification
    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    
    if (!userStr || !token) {
      console.error('Tentative d\'ajout à la wishlist sans être connecté');
      return throwError(() => new Error('Vous devez être connecté pour ajouter un véhicule à votre liste de souhaits'));
    }
    
    // Créer des en-têtes HTTP explicites
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
    
    // Ajouter le token d'autorisation
    if (token) {
      if (token.startsWith('Bearer ')) {
        headers = headers.set('Authorization', token);
      } else {
        headers = headers.set('Authorization', `Bearer ${token}`);
      }
    }
    
    return this.http.post<WishlistItem>(this.apiUrl, { vehiculeId }, { headers })
      .pipe(
        tap(item => {
          console.log('Véhicule ajouté à la wishlist avec succès:', item);
        }),
        catchError(err => {
          console.error('Erreur lors de l\'ajout à la wishlist:', err);
          
          // Messages d'erreur spécifiques selon le code HTTP
          if (err.status === 401) {
            return throwError(() => new Error('Vous devez être connecté pour ajouter un véhicule à votre liste de souhaits'));
          } else if (err.status === 400) {
            return throwError(() => new Error('Ce véhicule est déjà dans votre liste de souhaits'));
          } else if (err.status === 404) {
            return throwError(() => new Error('Le véhicule que vous essayez d\'ajouter n\'existe pas'));
          } else if (err.status === 403) {
            // Vérifier le token JWT pour débogage
            if (token) {
              try {
                const parts = token.split('.');
                if (parts.length === 3) {
                  const payload = JSON.parse(atob(parts[1]));
                  console.log('Payload du token:', payload);
                }
              } catch (e) {
                console.error('Erreur lors de l\'analyse du token JWT:', e);
              }
            }
            
            return throwError(() => new Error('Vous n\'avez pas les permissions nécessaires pour ajouter ce véhicule à votre liste de souhaits'));
          }
          
          return this.handleError(err);
        })
      );
  }

  // Supprimer un article de la wishlist
  removeFromWishlist(wishlistItemId: number): Observable<{ message: string }> {
    // Check if in development mode without real backend
    if (!environment.production && !environment.useRealBackend) {
      console.log('Mode développement sans backend réel: simulation de suppression de la wishlist');
      return of({ message: 'Item supprimé avec succès' });
    }
    
    console.log(`Suppression de l'article #${wishlistItemId} de la wishlist`);
    
    // Vérifier l'authentification
    const token = localStorage.getItem('access_token');
    
    // Créer des en-têtes HTTP explicites
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
    
    // Ajouter le token d'autorisation
    if (token) {
      if (token.startsWith('Bearer ')) {
        headers = headers.set('Authorization', token);
      } else {
        headers = headers.set('Authorization', `Bearer ${token}`);
      }
    }
    
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${wishlistItemId}`, { headers })
      .pipe(
        tap(response => {
          console.log('Article supprimé de la wishlist avec succès:', response);
        }),
        catchError(this.handleError)
      );
  }

  // Supprimer par ID de véhicule (alternative)
  removeVehicleFromWishlist(vehiculeId: number): Observable<{ message: string }> {
    // Check if in development mode without real backend
    if (!environment.production && !environment.useRealBackend) {
      console.log('Mode développement sans backend réel: simulation de suppression par véhicule');
      return of({ message: 'Véhicule supprimé de la wishlist avec succès' });
    }
    
    console.log(`Suppression du véhicule #${vehiculeId} de la wishlist`);
    
    // Vérifier l'authentification
    const token = localStorage.getItem('access_token');
    
    // Créer des en-têtes HTTP explicites
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
    
    // Ajouter le token d'autorisation
    if (token) {
      if (token.startsWith('Bearer ')) {
        headers = headers.set('Authorization', token);
      } else {
        headers = headers.set('Authorization', `Bearer ${token}`);
      }
    }
    
    return this.http.delete<{ message: string }>(`${this.apiUrl}/vehicle/${vehiculeId}`, { headers })
      .pipe(
        tap(response => {
          console.log('Véhicule supprimé de la wishlist avec succès:', response);
        }),
        catchError(err => {
          // Si l'endpoint n'existe pas, essayer avec l'approche standard
          if (err.status === 404) {
            console.log('Endpoint de suppression par véhicule non trouvé, récupération de la wishlist pour trouver l\'ID...');
            return this.getWishlist().pipe(
              switchMap(items => {
                const item = items.find(i => i.vehicule.id === vehiculeId);
                if (item) {
                  console.log(`Véhicule trouvé dans la wishlist avec l'ID ${item.id}, tentative de suppression...`);
                  return this.removeFromWishlist(item.id);
                } else {
                  console.log('Véhicule non trouvé dans la wishlist');
                  return of({ message: 'Véhicule non trouvé dans la wishlist' });
                }
              })
            );
          }
          return this.handleError(err);
        })
      );
  }

  // Vérifier si un véhicule est dans la wishlist
  isInWishlist(vehiculeId: number, wishlistItems: WishlistItem[]): boolean {
    return wishlistItems.some(item => item.vehicule.id === vehiculeId);
  }
  
  // Vérifier si un véhicule est dans la wishlist (version asynchrone)
  checkIsInWishlist(vehiculeId: number): Observable<boolean> {
    return this.getWishlist().pipe(
      map(items => this.isInWishlist(vehiculeId, items)),
      catchError(err => {
        console.error('Erreur lors de la vérification de la wishlist:', err);
        return of(false);
      })
    );
  }
  
  // Handle API errors
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'Une erreur est survenue lors de l\'opération.';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = `Code: ${error.status}, Message: ${error.message}`;
      
      if (error.status === 401) {
        errorMessage = 'Vous devez être connecté pour accéder à votre liste de favoris';
      } else if (error.status === 403) {
        errorMessage = 'Vous n\'avez pas les permissions nécessaires pour accéder à cette ressource';
        console.error('Erreur 403 Forbidden - Détails:', error);
        
        // Vérifier si le token est présent et valide
        const token = localStorage.getItem('access_token');
        if (token) {
          console.log('Token présent mais droits insuffisants. Longueur du token:', token.length);
          
          try {
            // Tenter de décoder le token JWT pour voir s'il est valide
            const parts = token.split('.');
            if (parts.length === 3) {
              const payload = JSON.parse(atob(parts[1]));
              console.log('Token payload:', payload);
              
              // Vérifier si le token a expiré
              if (payload.exp && payload.exp * 1000 < Date.now()) {
                console.warn('Le token a expiré!');
                errorMessage = 'Votre session a expiré, veuillez vous reconnecter';
              }
              
              // Vérifier les rôles/permissions
              if (payload.role) {
                console.log('Rôle de l\'utilisateur:', payload.role);
              }
            }
          } catch (e) {
            console.error('Erreur lors du décodage du token:', e);
          }
        }
      } else if (error.status === 404) {
        errorMessage = 'Cette ressource n\'existe pas ou a été supprimée';
      }
      
      if (error.error?.message) {
        errorMessage = Array.isArray(error.error.message) 
          ? error.error.message.join(', ') 
          : error.error.message;
      }
    }
    
    console.error('WishlistService error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
  
  // Generate mock wishlist data for development
  private generateMockWishlistItems(): WishlistItem[] {
    return [
      {
        id: 1,
        dateAjout: new Date().toISOString(),
        vehicule: {
          id: 1,
          couleur: 'Rouge',
          matricule: 'AB-123-CD',
          tarifJournalier: 75,
          disponible: true,
          imageUrl: 'assets/images/cars/default-car.jpg',
          annee: 2022,
          carburant: 'Essence',
          transmission: 'Automatique',
          boite: 'Auto',
          kilometrage: 15000,
          modele: { id: 1, nom: 'Corolla' },
          marque: { id: 1, nom: 'Toyota' },
          categorie: {
            id: 1,
            nom: 'Berline',
            description: 'Voiture familiale confortable'
          },
          agence: {
            id: '1',
            nom: 'RentEasy Tunis',
            email: 'tunis@renteasy.com',
            matriculeFiscal: '12345678',
            telephone: '+216 71 123 456',
            adresse: '123 Avenue Habib Bourguiba',
            ville: 'Tunis',
            pays: 'Tunisie',
            codePostal: 1000,
            horairesOuverture: '08:00',
            horairesFermeture: '18:00',
            image: 'assets/images/agencies/agency1.jpg',
            adminAgenceId: '2'
          }
        },
        client: {
          id: '1',
          nom: 'Utilisateur',
          prenom: 'Test',
          email: 'test@example.com',
          role: 'client',
          telephone: '+216 xx xxx xxx',
          adresse: '123 Rue de Test',
          actif: true,
          dateInscription: new Date().toISOString(),
          agenceId: null
        }
      },
      {
        id: 2,
        dateAjout: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        vehicule: {
          id: 2,
          couleur: 'Bleu',
          matricule: 'EF-456-GH',
          tarifJournalier: 60,
          disponible: true,
          imageUrl: 'assets/images/cars/default-car.jpg',
          annee: 2021,
          carburant: 'Diesel',
          transmission: 'Manuelle',
          boite: 'Manuel',
          kilometrage: 25000,
          modele: { id: 2, nom: 'Clio' },
          marque: { id: 2, nom: 'Renault' },
          categorie: {
            id: 2,
            nom: 'Citadine',
            description: 'Petite voiture idéale pour la ville'
          },
          agence: {
            id: '1',
            nom: 'RentEasy Tunis',
            email: 'tunis@renteasy.com',
            matriculeFiscal: '12345678',
            telephone: '+216 71 123 456',
            adresse: '123 Avenue Habib Bourguiba',
            ville: 'Tunis',
            pays: 'Tunisie',
            codePostal: 1000,
            horairesOuverture: '08:00',
            horairesFermeture: '18:00',
            image: 'assets/images/agencies/agency1.jpg',
            adminAgenceId: '2'
          }
        },
        client: {
          id: '1',
          nom: 'Utilisateur',
          prenom: 'Test',
          email: 'test@example.com',
          role: 'client',
          telephone: '+216 xx xxx xxx',
          adresse: '123 Rue de Test',
          actif: true,
          dateInscription: new Date().toISOString(),
          agenceId: null
        }
      }
    ];
  }
  
  // Create a mock wishlist item for development
  private createMockWishlistItem(vehiculeId: number): WishlistItem {
    return {
      id: Math.floor(Math.random() * 1000) + 3, // Random ID to avoid conflicts
      dateAjout: new Date().toISOString(),
      vehicule: {
        id: vehiculeId,
        couleur: 'Noir',
        matricule: 'XY-789-ZA',
        tarifJournalier: 85,
        disponible: true,
        imageUrl: 'assets/images/cars/default-car.jpg',
        annee: 2023,
        carburant: 'Hybride',
        transmission: 'Automatique',
        boite: 'Auto',
        kilometrage: 5000,
        modele: { id: 3, nom: 'Modèle Simulé' },
        marque: { id: 3, nom: 'Marque Simulée' },
        categorie: {
          id: 3,
          nom: 'SUV',
          description: 'Véhicule spacieux et polyvalent'
        },
        agence: {
          id: '1',
          nom: 'RentEasy Tunis',
          email: 'tunis@renteasy.com',
          matriculeFiscal: '12345678',
          telephone: '+216 71 123 456',
          adresse: '123 Avenue Habib Bourguiba',
          ville: 'Tunis',
          pays: 'Tunisie',
          codePostal: 1000,
          horairesOuverture: '08:00',
          horairesFermeture: '18:00',
          image: 'assets/images/agencies/agency1.jpg',
          adminAgenceId: '2'
        }
      },
      client: {
        id: '1',
        nom: 'Utilisateur',
        prenom: 'Test',
        email: 'test@example.com',
        role: 'client',
        telephone: '+216 xx xxx xxx',
        adresse: '123 Rue de Test',
        actif: true,
        dateInscription: new Date().toISOString(),
        agenceId: null
      }
    };
  }
} 