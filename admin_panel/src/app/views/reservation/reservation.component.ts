import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { ReservationService } from '../../services/reservation.service';
import { AuthService } from '../../services/authService/auth.service';
import { Reservation } from '../../models/reservation';
import { AgenceService } from '../../services/agenceService/agence.service';
import { Router } from '@angular/router';
import { Agence } from '../../models/agence';
import { Client } from '../../models/client';
import { ListResponseModel } from '../../models/listResponseModel';
import { ClientDetailsDialogComponent } from '../../components/client-details-dialog/client-details-dialog.component';
import { ActivityService } from '../../services/activity.service';

@Component({
  selector: 'app-reservation',
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule, 
    FormsModule, 
    ReactiveFormsModule,
    MatDialogModule
  ],
  templateUrl: './reservation.component.html',
  styleUrl: './reservation.component.scss'
})
export class ReservationComponent implements OnInit {
  reservations: Reservation[] = [];
  agencies: Agence[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  selectedReservation: Reservation | null = null;
  showClientModal = false;
  selectedClient: Client | null = null;

  // Confirmation modal
  showConfirmationModal = false;
  confirmationReservation: Reservation | null = null;
  confirmationNote: string = '';

  // User role management
  currentUser: any = null;
  userRole: string | null = null;
  userAgencyId: string | null = null;
  isSuperAdmin: boolean = false;
  isAdminAgence: boolean = false;

  // Filter options
  statusFilter: string = 'all';
  agencyFilter: string = 'all';
  clientFilter: string = '';

  constructor(
    private reservationService: ReservationService,
    private agenceService: AgenceService,
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private activityService: ActivityService
  ) { }

  ngOnInit(): void {
    this.getCurrentUser();
    this.restrictAccess();
    this.loadReservations();
  }

  restrictAccess(): void {
    // Prevent admin_agence from accessing administration sections
    if (this.isAdminAgence) {
      // Check if current URL contains admin paths that should be restricted
      const currentUrl = this.router.url;
      const restrictedPaths = ['/administration', '/users', '/settings'];

      if (restrictedPaths.some(path => currentUrl.includes(path))) {
        console.log('Access restricted: Redirecting to dashboard');
        this.router.navigate(['/dashboard']);
      }
    }
  }

  getCurrentUser(): void {
    this.isLoading = true;
    console.log('Getting current user information...');

    const userRole = this.authService.getRole();
    this.isSuperAdmin = userRole === 'SUPER_ADMIN';
    this.isAdminAgence = userRole === 'ADMIN_AGENCE';
    this.userRole = userRole;
    this.userAgencyId = this.authService.getAgenceId();

    console.log('User role:', this.userRole);
    console.log('Is Super Admin:', this.isSuperAdmin);
    console.log('Is Admin Agence:', this.isAdminAgence);
    console.log('User agency ID:', this.userAgencyId);

    // Load agencies only for super admin
    if (this.isSuperAdmin) {
      this.loadAgencies();
    }

    this.loadReservations();
  }

  loadAgencies(): void {
    this.agenceService.getAllAgences().subscribe({
      next: (data: Agence[]) => {
        this.agencies = Array.isArray(data) ? data : [];
        console.log('Loaded agencies:', this.agencies);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading agencies:', error);
        this.errorMessage = 'Erreur lors du chargement des agences';
      }
    });
  }

  loadReservations(): void {
    this.isLoading = true;
    this.errorMessage = null;

    console.log('[ReservationComponent] Loading reservations...');
    const request = this.authService.isAdminAgence() 
      ? this.reservationService.getAgencyReservations()
      : this.reservationService.getAllReservations();

    request.subscribe({
      next: (response: ListResponseModel<Reservation>) => {
        console.log('[ReservationComponent] FULL API Response:', JSON.stringify(response));
        
        // Vérifier si response.data est un tableau
        if (Array.isArray(response)) {
          console.log('[ReservationComponent] Response is an array, not using .data');
          this.reservations = response;
        } else if (response && Array.isArray(response.data)) {
          console.log('[ReservationComponent] Using response.data');
          this.reservations = response.data;
        } else {
          console.error('[ReservationComponent] Unexpected response format:', response);
          this.reservations = [];
        }
        
        console.log('[ReservationComponent] Reservations before processing:', this.reservations);
        if (this.reservations.length > 0) {
          this.processReservationData();
        } else {
          console.error('[ReservationComponent] No reservations to process');
        }
        
        this.isLoading = false;
        console.log('[ReservationComponent] Reservations loaded:', this.reservations);
      },
      error: (error) => {
        this.errorMessage = 'Erreur lors du chargement des réservations';
        this.isLoading = false;
        console.error('[ReservationComponent] Error loading reservations:', error);
        this.reservations = [];
      }
    });
  }

  processReservationData(): void {
    console.log("Processing reservation data with", this.reservations.length, "reservations");
    
    // Create a backup of original reservations array
    const originalReservations = [...this.reservations];
    
    try {
      // Process each reservation one by one
      this.reservations.forEach((reservation, index) => {
        console.log(`Processing reservation ${index} (ID: ${reservation.id})`);
        
        try {
          // Dates
          if (reservation.dateDebut) {
            const dateDebut = new Date(reservation.dateDebut);
            reservation._dateDebutFormatted = dateDebut.toLocaleDateString();
          } else {
            reservation._dateDebutFormatted = 'Date inconnue';
          }

          if (reservation.dateFin) {
            const dateFin = new Date(reservation.dateFin);
            reservation._dateFinFormatted = dateFin.toLocaleDateString();
          } else {
            reservation._dateFinFormatted = 'Date inconnue';
          }

          // Statut
          reservation._statutFormatted = this.formatStatus(reservation.statut);

          // Client
          console.log(`Processing client for reservation ${reservation.id}:`, reservation.client);
          const client = reservation.client;
          if (client) {
            if (typeof client === 'object') {
              const nom = client.nom || '';
              const prenom = client.prenom || '';
              reservation._clientName = `${prenom} ${nom}`.trim() || 'Client sans nom';
              reservation._clientEmail = client.email || 'Email non disponible';
            } else {
              reservation._clientName = `Client #${client}`;
              reservation._clientEmail = 'Email non disponible';
            }
          } else {
            reservation._clientName = 'Client inconnu';
            reservation._clientEmail = 'Email non disponible';
          }

          // Véhicule
          console.log(`Processing vehicule for reservation ${reservation.id}:`, reservation.vehicule);
          const vehicule = reservation.vehicule;
          if (vehicule) {
            if (typeof vehicule === 'object') {
              // Vérifier si marque est un objet ou une chaîne
              let marqueNom = '';
              if (vehicule.marque) {
                if (typeof vehicule.marque === 'object') {
                  marqueNom = vehicule.marque.nom || '';
                } else {
                  marqueNom = vehicule.marque || '';
                }
              }
              
              // Vérifier si modele est un objet ou une chaîne
              let modeleNom = '';
              if (vehicule.modele) {
                if (typeof vehicule.modele === 'object') {
                  modeleNom = vehicule.modele.nom || '';
                } else {
                  modeleNom = vehicule.modele || '';
                }
              }
              
              const matricule = vehicule.matricule || 'Non spécifié';
              reservation._vehiculeInfo = `${marqueNom} ${modeleNom} (${matricule})`.trim();
              if (reservation._vehiculeInfo.startsWith(' ')) {
                reservation._vehiculeInfo = reservation._vehiculeInfo.trim();
              }
              if (reservation._vehiculeInfo === '()') {
                reservation._vehiculeInfo = 'Véhicule sans détails';
              }
            } else {
              reservation._vehiculeInfo = `Véhicule #${vehicule}`;
            }
          } else {
            reservation._vehiculeInfo = 'Véhicule non spécifié';
          }

          // Agence
          if (vehicule && typeof vehicule === 'object' && vehicule.agence) {
            const agence = vehicule.agence;
            if (typeof agence === 'object') {
              reservation._agenceName = agence.nom || 'Agence sans nom';
            } else {
              reservation._agenceName = `Agence #${agence}`;
            }
          } else {
            reservation._agenceName = 'Agence non spécifiée';
          }
          
          console.log(`Successfully processed reservation ${reservation.id}`);
        } catch (error) {
          console.error(`Error processing reservation ${reservation.id}:`, error);
          // Valeurs par défaut en cas d'erreur
          reservation._dateDebutFormatted = 'Date non disponible';
          reservation._dateFinFormatted = 'Date non disponible';
          reservation._statutFormatted = reservation.statut || 'Inconnu';
          reservation._clientName = 'Client non disponible';
          reservation._clientEmail = 'Email non disponible';
          reservation._vehiculeInfo = 'Véhicule non disponible';
          reservation._agenceName = 'Agence non disponible';
        }
      });
    } catch (error) {
      console.error("Fatal error during reservation processing:", error);
      // Restore original reservations if processing failed completely
      this.reservations = originalReservations;
    }

    console.log("Processed reservations:", this.reservations);
    
    // Si après traitement le tableau est vide mais qu'il y avait des réservations au départ
    if (this.reservations.length === 0 && originalReservations.length > 0) {
      console.error("ERROR: All reservations were lost during processing. Restoring original data.");
      this.reservations = originalReservations;
      
      // Appliquer des valeurs par défaut pour l'affichage
      this.reservations.forEach(r => {
        r._dateDebutFormatted = r.dateDebut ? r.dateDebut.toString() : 'Date inconnue';
        r._dateFinFormatted = r.dateFin ? r.dateFin.toString() : 'Date inconnue';
        r._statutFormatted = this.formatStatus(r.statut) || 'Inconnu';
        r._clientName = 'Client';
        r._clientEmail = 'Email non disponible';
        r._vehiculeInfo = 'Véhicule';
        r._agenceName = 'Agence';
      });
    }
  }

  viewClientDetails(reservation: Reservation): void {
    console.log("Viewing client details for reservation:", reservation.id);
    try {
      if (reservation && reservation.client) {
        // Utiliser MatDialog au lieu du modal custom
        const clientData = typeof reservation.client === 'object' 
          ? { ...reservation.client }
          : { 
              id: String(reservation.client), 
              nom: "Client", 
              prenom: `#${reservation.client}`, 
              email: "Information limitée",
              telephone: "Non disponible",
              role: "CLIENT"
            } as Client;
        
        this.dialog.open(ClientDetailsDialogComponent, {
          width: '500px',
          data: { client: clientData }
        });
      } else {
        this.errorMessage = "Informations client non disponibles";
      }
    } catch (error) {
      console.error("Erreur lors de l'affichage des détails client:", error);
      this.errorMessage = "Erreur lors de l'affichage des détails client";
    }
  }

  updateReservationStatus(reservation: Reservation, newStatus: string): void {
    if (!reservation || !reservation.id) {
      this.errorMessage = "Réservation invalide";
      return;
    }

    this.reservationService.updateReservationStatus(reservation.id.toString(), newStatus).subscribe({
      next: (response: Reservation) => {
        console.log('Reservation status updated:', response);
        this.successMessage = 'Statut de la réservation mis à jour avec succès';
        
        // Log the activity
        const title = `Réservation ${this.getStatusLabel(newStatus).toLowerCase()}`;
        const description = `La réservation de ${reservation._clientName} pour le véhicule ${reservation._vehiculeInfo} a été ${this.getStatusLabel(newStatus).toLowerCase()}.`;
        
        this.activityService.logReservation(
          title,
          description,
          this.userAgencyId || '',
          reservation.id,
          newStatus
        ).subscribe({
          next: () => console.log('Activity logged successfully'),
          error: (err) => console.error('Error logging activity:', err)
        });

        this.loadReservations();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error updating reservation status:', error);
        this.errorMessage = 'Erreur lors de la mise à jour du statut: ' + (error.message || 'Une erreur est survenue');
      }
    });
  }

  deleteReservation(reservation: Reservation): void {
    if (!reservation || !reservation.id) {
      this.errorMessage = "Réservation invalide";
      return;
    }

    // Vérifier que l'admin d'agence a le droit de supprimer cette réservation
    if (this.isAdminAgence && this.userAgencyId) {
      const vehicule = reservation.vehicule;
      if (vehicule && typeof vehicule === 'object' && vehicule.agence) {
        const agence = vehicule.agence;
        const agenceId = typeof agence === 'object' ? agence.id : agence;
        if (agenceId !== this.userAgencyId) {
          this.errorMessage = "Vous n'avez pas les droits pour supprimer cette réservation";
          return;
        }
      }
    }

    if (confirm("Êtes-vous sûr de vouloir supprimer cette réservation ?")) {
      console.log(`Deleting reservation ${reservation.id}`);

      this.reservationService.deleteReservation(reservation.id.toString())
        .subscribe({
          next: () => {
            console.log("Reservation deleted successfully");

            // Supprimer de la liste locale
            this.reservations = this.reservations.filter(r => r.id !== reservation.id);

            this.successMessage = `Réservation #${reservation.id} supprimée avec succès`;
            setTimeout(() => this.successMessage = null, 3000);
          },
          error: (error) => {
            console.error("Error deleting reservation:", error);
            this.errorMessage = "Erreur lors de la suppression: " + (error.message || error);
          }
        });
    }
  }

  formatStatus(status: string): string {
    if (!status) return 'Inconnu';
    switch (status.toLowerCase()) {
      case 'en_attente': return 'En attente';
      case 'pending_payment': return 'Paiement en attente';
      case 'approuvee': return 'Approuvée';
      case 'confirmee': return 'Confirmée';
      case 'annulee': return 'Annulée';
      case 'terminee': return 'Terminée';
      case 'en_cours': return 'En cours';
      default: return status;
    }
  }

  getStatusClass(status: string): string {
    if (!status) return 'bg-secondary';
    switch (status.toLowerCase()) {
      case 'en_attente': return 'bg-warning text-dark';
      case 'pending_payment': return 'bg-info text-white';
      case 'approuvee': return 'bg-success text-white';
      case 'confirmee': return 'bg-success text-white';
      case 'annulee': return 'bg-danger text-white';
      case 'terminee': return 'bg-secondary text-white';
      case 'en_cours': return 'bg-primary text-white';
      default: return 'bg-secondary';
    }
  }

  get filteredReservations(): Reservation[] {
    console.log('Filtre actuel:', {
      statusFilter: this.statusFilter,
      agencyFilter: this.agencyFilter,
      clientFilter: this.clientFilter,
      reservationsCount: this.reservations.length
    });
    
    const filtered = this.reservations.filter(reservation => {
      // Filtre par statut
      if (this.statusFilter !== 'all' && reservation.statut?.toLowerCase() !== this.statusFilter.toLowerCase()) {
        return false;
      }
      // Filtre par agence (super admin)
      if (this.isSuperAdmin && this.agencyFilter !== 'all') {
        if (reservation._agenceName && reservation.vehicule && reservation.vehicule.agence) {
          const agenceId = typeof reservation.vehicule.agence === 'object' ? reservation.vehicule.agence.id : reservation.vehicule.agence;
          if (agenceId !== this.agencyFilter) {
            return false;
          }
        } else {
          return false;
        }
      }
      // Filtre par client (super admin)
      if (this.isSuperAdmin && this.clientFilter) {
        const search = this.clientFilter.toLowerCase();
        if (!(reservation._clientName?.toLowerCase().includes(search) || reservation._clientEmail?.toLowerCase().includes(search))) {
          return false;
        }
      }
      return true;
    });
    
    console.log('Après filtrage:', filtered.length);
    // Si aucun résultat mais qu'il y a des réservations, on retourne un tableau vide (pour afficher un message spécial dans le template)
    return filtered;
  }

  resetFilters(): void {
    this.statusFilter = 'all';
    this.agencyFilter = 'all';
    this.clientFilter = '';
  }

  // Simplified confirmation methods without promotion functionality
  openConfirmationModal(reservation: Reservation): void {
    try {
      console.log("Opening confirmation modal for reservation:", reservation.id);
      if (reservation) {
        // Créer une copie pour éviter les problèmes de référence
        this.confirmationReservation = { ...reservation };
        this.confirmationNote = '';
        this.showConfirmationModal = true;
      } else {
        this.errorMessage = "Réservation invalide";
      }
    } catch (error) {
      console.error("Erreur lors de l'ouverture de la modal de confirmation:", error);
      this.errorMessage = "Erreur lors de l'ouverture de la modal de confirmation";
    }
  }

  closeConfirmationModal(): void {
    try {
      console.log("Closing confirmation modal");
      this.showConfirmationModal = false;
      // Délai court pour permettre à l'animation de se terminer avant de vider les données
      setTimeout(() => {
        this.confirmationReservation = null;
        this.confirmationNote = '';
      }, 100);
    } catch (error) {
      console.error("Erreur lors de la fermeture de la modal de confirmation:", error);
      // Forcer la fermeture en cas d'erreur
      this.showConfirmationModal = false;
      this.confirmationReservation = null;
      this.confirmationNote = '';
    }
  }

  getVehicleCategory(reservation: Reservation): string {
    if (!reservation || !reservation.vehicule) {
      return 'Non spécifié';
    }

    const vehicule = reservation.vehicule;
    if (typeof vehicule === 'object' && vehicule.categorie) {
      if (typeof vehicule.categorie === 'object') {
        return vehicule.categorie.nom || 'Non spécifié';
      }
      return `Catégorie #${vehicule.categorie}`;
    }

    return 'Non spécifié';
  }

  refuseReservation(): void {
    if (!this.confirmationReservation || !this.confirmationReservation.id) {
      this.errorMessage = "Réservation invalide";
      return;
    }

    // Vérifier que l'admin d'agence a le droit de refuser cette réservation
    if (this.isAdminAgence && this.userAgencyId) {
      const vehicule = this.confirmationReservation.vehicule;
      if (vehicule && typeof vehicule === 'object' && vehicule.agence) {
        const agence = vehicule.agence;
        const agenceId = typeof agence === 'object' ? agence.id : agence;
        if (agenceId !== this.userAgencyId) {
          this.errorMessage = "Vous n'avez pas les droits pour refuser cette réservation";
          this.closeConfirmationModal();
          return;
        }
      }
    }

    this.updateReservationStatus(this.confirmationReservation, 'annulee');
    this.closeConfirmationModal();
  }

  confirmReservation(): void {
    if (!this.confirmationReservation || !this.confirmationReservation.id) {
      this.errorMessage = "Réservation invalide";
      return;
    }

    // Vérifier que l'admin d'agence a le droit de confirmer cette réservation
    if (this.isAdminAgence && this.userAgencyId) {
      const vehicule = this.confirmationReservation.vehicule;
      if (vehicule && typeof vehicule === 'object' && vehicule.agence) {
        const agence = vehicule.agence;
        const agenceId = typeof agence === 'object' ? agence.id : agence;
        if (agenceId !== this.userAgencyId) {
          this.errorMessage = "Vous n'avez pas les droits pour confirmer cette réservation";
          this.closeConfirmationModal();
          return;
        }
      }
    }

    this.updateReservationStatus(this.confirmationReservation, 'confirmee');
    this.closeConfirmationModal();
  }

  canManageReservation(reservation: Reservation): boolean {
    // Super admin peut tout gérer
    if (this.isSuperAdmin) {
      return true;
    }

    // Admin d'agence ne peut gérer que les réservations de son agence
    if (this.isAdminAgence && this.userAgencyId && reservation.vehicule) {
      const vehicule = reservation.vehicule;
      if (typeof vehicule === 'object' && vehicule.agence) {
        const agence = vehicule.agence;
        const agenceId = typeof agence === 'object' ? agence.id : agence;
        return agenceId === this.userAgencyId;
      }
    }

    return false;
  }

  getStatusLabel(status: string): string {
    const statusMap: { [key: string]: string } = {
      'en_attente': 'En attente',
      'confirmee': 'Confirmée',
      'annulee': 'Annulée',
      'terminee': 'Terminée',
      'en_cours': 'En cours'
    };
    return statusMap[status] || status;
  }
}
