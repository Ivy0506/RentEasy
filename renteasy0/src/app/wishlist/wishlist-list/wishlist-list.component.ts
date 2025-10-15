import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { WishlistService, WishlistItem } from '../../services/wishlist.service';
import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { formatDT } from '../../shared/utils/currency-formatter';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-wishlist-list',
  templateUrl: './wishlist-list.component.html',
  styles: [`
    .card {
      transition: transform 0.2s ease-in-out;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .card:hover {
      transform: translateY(-5px);
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    }

    .card-img-top {
      height: 200px;
      object-fit: cover;
    }

    .card-title {
      font-size: 1.25rem;
      margin-bottom: 0.5rem;
    }

    .list-unstyled li {
      margin-bottom: 0.5rem;
    }

    .list-unstyled i {
      margin-right: 0.5rem;
      color: #6c757d;
    }

    .btn-link {
      text-decoration: none;
    }

    .btn-link:hover {
      opacity: 0.8;
    }

    .spinner-border {
      width: 3rem;
      height: 3rem;
    }
    
    .alert-with-button {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  `],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class WishlistListComponent implements OnInit {
  wishlistItems: WishlistItem[] = [];
  loading = false;
  error = '';
  isUserLoggedIn = false;

  constructor(
    private wishlistService: WishlistService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Vérifier si l'utilisateur est connecté
    this.isUserLoggedIn = this.authService.isLoggedIn();
    console.log('État de connexion de l\'utilisateur:', this.isUserLoggedIn);
    
    if (!this.isUserLoggedIn) {
      this.error = 'Vous devez être connecté pour accéder à votre liste de souhaits.';
      return;
    }
    
    this.loadWishlist();
  }

  loadWishlist(): void {
    // Vérifier à nouveau si l'utilisateur est connecté
    if (!this.authService.isLoggedIn()) {
      this.error = 'Vous devez être connecté pour accéder à votre liste de souhaits.';
      setTimeout(() => {
        this.router.navigate(['/login'], { queryParams: { returnUrl: '/wishlist' } });
      }, 2000);
      return;
    }
    
    this.loading = true;
    this.error = '';
    
    console.log('Chargement de la wishlist...');
    
    this.wishlistService.getWishlist().subscribe({
      next: (items) => {
        this.wishlistItems = items;
        this.loading = false;
        console.log('Wishlist chargée avec succès:', items.length, 'items');
      },
      error: (err: HttpErrorResponse) => {
        console.error('Erreur lors du chargement de la liste de souhaits:', err);
        this.handleError(err);
        this.loading = false;
        
        // En mode développement, afficher des données fictives malgré l'erreur
        if (!environment.production) {
          console.log('Mode développement: affichage de données fictives malgré l\'erreur');
          this.wishlistItems = this.generateMockWishlistItems();
        }
        
        // Si erreur d'authentification, rediriger vers la page de connexion
        if (err.status === 401) {
          setTimeout(() => {
            this.router.navigate(['/login'], { queryParams: { returnUrl: '/wishlist' } });
          }, 2000);
        }
      }
    });
  }
  
  // Handle API errors with user-friendly messages
  handleError(err: HttpErrorResponse): void {
    if (err.status === 401) {
      this.error = 'Vous devez être connecté pour accéder à votre liste de favoris.';
    } else if (err.status === 404) {
      this.error = 'Le service de liste de favoris n\'est pas disponible actuellement.';
    } else if (err.status === 0) {
      this.error = 'Impossible de contacter le serveur. Vérifiez votre connexion internet ou le serveur backend.';
    } else {
      this.error = 'Erreur lors du chargement de la liste de favoris. Veuillez réessayer plus tard.';
    }
    
    if (err.error?.message) {
      this.error = Array.isArray(err.error.message) 
        ? err.error.message.join(', ') 
        : err.error.message;
    }
    
    console.error('Message d\'erreur affiché à l\'utilisateur:', this.error);
  }

  removeFromWishlist(wishlistItemId: number): void {
    console.log(`Tentative de suppression de l'article #${wishlistItemId} de la wishlist`);
    
    this.wishlistService.removeFromWishlist(wishlistItemId).subscribe({
      next: () => {
        this.wishlistItems = this.wishlistItems.filter(item => item.id !== wishlistItemId);
        console.log('Item supprimé avec succès:', wishlistItemId);
      },
      error: (err) => {
        console.error('Erreur lors de la suppression de l\'article:', err);
        this.error = 'Erreur lors de la suppression de l\'article. Veuillez réessayer.';
        
        if (err.error?.message) {
          this.error = Array.isArray(err.error.message) 
            ? err.error.message.join(', ') 
            : err.error.message;
        }
        
        // Si erreur d'authentification, rediriger vers la page de connexion
        if (err.status === 401) {
          setTimeout(() => {
            this.router.navigate(['/login'], { queryParams: { returnUrl: '/wishlist' } });
          }, 2000);
        }
      }
    });
  }
  
  // Helper method to format price
  formatPrice(price: number): string {
    return formatDT(price);
  }
  
  // Helper method to format date
  formatDate(dateString: string): string {
    if (!dateString) return 'Date inconnue';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    return new Intl.DateTimeFormat('fr-TN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(date);
  }
  
  // Méthode pour rediriger vers la page de connexion
  redirectToLogin(): void {
    this.router.navigate(['/login'], { queryParams: { returnUrl: '/wishlist' } });
  }

  // Générer des données fictives pour le développement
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
} 