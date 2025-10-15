import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService, User } from '../auth.service';
import { ReservationService, Reservation, ReservationStatus } from '../../services/reservation.service';
import { environment } from '../../../environments/environment';
import { HttpHeaders } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  editUser: Partial<User> = {};
  isEditing = false;
  reservations: Reservation[] = [];
  loading = false;
  error = '';
  deleteMessage = '';
  deleteSuccess = false;
  
  // Pour le changement de mot de passe
  showPasswordModal = false;
  currentPassword = '';
  newPassword = '';
  passwordMessage = '';
  passwordSuccess = false;

  constructor(
    private authService: AuthService,
    private reservationService: ReservationService,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
    
    // Vérifier si l'ID utilisateur est valide
    if (!this.authService.validateUserId()) {
      this.error = 'ID utilisateur invalide. Veuillez vous reconnecter.';
      console.error('ID utilisateur invalide:', this.authService.currentUserId);
    } else {
      this.loadUserReservations();
    }
  }

  loadUserProfile(): void {
    // Essayer d'abord d'obtenir l'utilisateur depuis le service
    this.user = this.authService.currentUser;
    
    if (this.user) {
      // Si on a trouvé l'utilisateur, initialiser editUser
      this.editUser = { ...this.user };
    } else {
      // Si l'utilisateur n'est pas trouvé, essayer de rafraîchir les données
      this.loading = true;
      this.error = '';
      
      // Vérifier si l'ID utilisateur existe avant de faire la requête
      if (this.authService.currentUserId) {
        this.authService.refreshUserData().subscribe({
          next: (userData) => {
            this.user = userData;
            this.editUser = { ...this.user };
            this.loading = false;
          },
          error: (err) => {
            console.error('Impossible de récupérer les données utilisateur:', err);
            this.error = 'Impossible de récupérer vos informations. Veuillez vous reconnecter.';
            this.loading = false;
          }
        });
      } else {
        // Si aucun ID n'est trouvé, suggérer une reconnexion
        this.error = 'Session utilisateur invalide. Veuillez vous reconnecter.';
        this.loading = false;
      }
    }
  }

  loadUserReservations(): void {
    this.loading = true;
    this.error = '';
    
    // Ensure we have a valid user ID before trying to load reservations
    if (!this.authService.validateUserId()) {
      this.error = 'ID utilisateur invalide. Veuillez vous reconnecter.';
      this.loading = false;
      return;
    }
    
    console.log('Chargement des réservations utilisateur depuis le profil');
    this.reservationService.getUserReservations().subscribe({
      next: (data: Reservation[]) => {
        console.log(`${data.length} réservations récupérées avec succès`);
        this.reservations = data;
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Erreur lors du chargement des réservations:', err);
        this.error = err.message || 'Erreur lors du chargement des réservations';
        this.loading = false;
      }
    });
  }

  // Generate mock reservation data for testing in development mode
  private createMockReservations(): Reservation[] {
    return [
      {
        id: 1,
        dateDebut: new Date().toISOString().split('T')[0],
        dateFin: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        vehiculeId: 1,
        clientId: 1,
        statut: ReservationStatus.EN_ATTENTE,
        montantTotal: 450,
        prixTotal: 450,
        vehicule: {
          id: 1,
          marque: 'Toyota',
          modele: 'Corolla',
          annee: 2022,
          carburant: 'Essence',
          transmission: 'Automatique',
          boite: 'Auto',
          kilometrage: 15000,
          imageUrl: 'assets/images/cars/toyota-corolla.jpg',
          agence: {
            id: 1,
            nom: 'RentEasy Tunis',
            adresse: '123 Avenue Habib Bourguiba, Tunis',
            telephone: '+216 71 123 456',
            horairesOuverture: '08:00',
            horairesFermeture: '18:00'
          }
        },
        options: [],
        reglements: []
      },
      {
        id: 2,
        dateDebut: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dateFin: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        vehiculeId: 2,
        clientId: 1,
        statut: ReservationStatus.PAYEE,
        montantTotal: 600,
        prixTotal: 600,
        vehicule: {
          id: 2,
          marque: 'Renault',
          modele: 'Clio',
          annee: 2021,
          carburant: 'Diesel',
          transmission: 'Manuelle',
          boite: 'Manuel',
          kilometrage: 25000,
          imageUrl: 'assets/images/cars/renault-clio.jpg',
          agence: {
            id: 1,
            nom: 'RentEasy Tunis',
            adresse: '123 Avenue Habib Bourguiba, Tunis',
            telephone: '+216 71 123 456',
            horairesOuverture: '08:00',
            horairesFermeture: '18:00'
          }
        },
        options: [],
        reglements: []
      }
    ];
  }

  startEditing(): void {
    this.isEditing = true;
    this.editUser = { ...this.user };
  }

  cancelEditing(): void {
    this.isEditing = false;
    this.editUser = { ...this.user };
  }

  saveProfile(): void {
    if (!this.editUser) return;

    this.loading = true;
    this.error = '';

    this.authService.updateUser(this.editUser.id as string, this.editUser).subscribe({
      next: (updatedUser: User) => {
        this.user = updatedUser;
        this.isEditing = false;
        this.loading = false;
      },
      error: (err: Error) => {
        this.error = 'Erreur lors de la mise à jour du profil';
        this.loading = false;
        console.error('Erreur:', err);
      }
    });
  }

  getReservationStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'en_attente':
        return 'badge-warning';
      case 'approuvee':
        return 'badge-success';
      case 'annulee':
        return 'badge-danger';
      case 'terminee':
        return 'badge-secondary';
      default:
        return 'badge-info';
    }
  }

  getReservationStatusIcon(status: string): string {
    switch (status.toLowerCase()) {
      case 'en_attente':
        return 'fa-clock';
      case 'approuvee':
        return 'fa-check';
      case 'annulee':
        return 'fa-times';
      case 'terminee':
        return 'fa-check';
      default:
        return 'fa-question';
    }
  }

  // Extraction sécurisée du nom du véhicule
  getVehicleName(vehicule: any): string {
    if (!vehicule) {
      return 'Véhicule inconnu';
    }

    let marque = '';
    let modele = '';

    // Extraire la marque qui pourrait être un objet ou une chaîne
    if (typeof vehicule.marque === 'object' && vehicule.marque !== null) {
      marque = vehicule.marque.nom || 'Marque inconnue';
    } else {
      marque = vehicule.marque || 'Marque inconnue';
    }

    // Extraire le modèle qui pourrait être un objet ou une chaîne
    if (typeof vehicule.modele === 'object' && vehicule.modele !== null) {
      modele = vehicule.modele.nom || 'Modèle inconnu';
    } else {
      modele = vehicule.modele || 'Modèle inconnu';
    }

    return `${marque} ${modele}`;
  }

  confirmDeleteProfile() {
    if (confirm('Êtes-vous sûr de vouloir supprimer votre profil ? Cette action est irréversible.')) {
      this.deleteProfile();
    }
  }

  deleteProfile() {
    this.deleteMessage = '';
    this.deleteSuccess = false;
    this.loading = true;
    this.authService.deleteProfile().subscribe({
      next: (res) => {
        this.deleteMessage = res.message || 'Profil supprimé avec succès.';
        this.deleteSuccess = true;
        this.loading = false;
        setTimeout(() => {
          this.authService.logout();
          this.router.navigate(['/']);
        }, 2000);
      },
      error: (err) => {
        this.deleteMessage = err.error?.message || 'Erreur lors de la suppression du profil.';
        this.deleteSuccess = false;
        this.loading = false;
      }
    });
  }

  openChangePasswordModal() {
    this.showPasswordModal = true;
    this.currentPassword = '';
    this.newPassword = '';
    this.passwordMessage = '';
  }

  closePasswordModal() {
    this.showPasswordModal = false;
  }

  changePassword() {
    if (!this.currentPassword || !this.newPassword) {
      this.passwordMessage = 'Veuillez remplir tous les champs';
      this.passwordSuccess = false;
      return;
    }

    this.loading = true;
    this.passwordMessage = '';

    this.authService.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: (res: any) => {
        this.passwordMessage = res.message || 'Mot de passe modifié avec succès';
        this.passwordSuccess = true;
        this.loading = false;
        // Fermer le modal après 2 secondes
        setTimeout(() => {
          this.closePasswordModal();
        }, 2000);
      },
      error: (err) => {
        this.passwordMessage = err.error?.message || 'Erreur lors de la modification du mot de passe';
        this.passwordSuccess = false;
        this.loading = false;
      }
    });
  }
}
