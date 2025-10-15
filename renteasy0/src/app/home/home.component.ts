import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { AgenceService, Agence } from '../services/agence.service';
import { HomePromotionsComponent } from './home-promotions/home-promotions.component';
import { VehiculeService, Vehicule } from '../services/vehicule.service';
import { ReservationService } from '../services/reservation.service';
import { finalize, catchError, of, forkJoin } from 'rxjs';
import { AvailabilityHelper } from '../services/availability-helper';
import { environment } from '../../environments/environment';
import { DefaultProfileImageComponent } from '../shared/components/default-profile-image/default-profile-image.component';
import { CountUpDirective } from '../shared/directives/count-up.directive';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    HomePromotionsComponent,
    DefaultProfileImageComponent,
    CountUpDirective
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  supportEmail = environment.supportEmail;
  pickupDate: string = '';
  returnDate: string = '';
  pickupTime: string = '';
  returnTime: string = '';
  pickupLocation: string = '';
  dropLocation: string = '';
  errorMsg: string = '';
  minDate: string = new Date().toISOString().split('T')[0];
  
  // Propriétés internes
  private lastSearchPayload: any = null;

  agences: Agence[] = [];
  
  // Pour les véhicules disponibles suite à la recherche
  availableVehicles: (Vehicule & { isAvailable?: boolean, unavailabilityMessage?: string })[] = [];
  searchPerformed: boolean = false;
  isLoading: boolean = false;
  searchError: string = '';

  // Liste des véhicules populaires réels (sera remplie depuis l'API)
  popularVehicles: any[] = [];

  // Testimonials data
  testimonials = [
    {
      name: 'Jean Dupont',
      location: 'Paris',
      text: 'Service exceptionnel ! La voiture était impeccable et le processus de location très simple.',
      rating: 5
    },
    {
      name: 'Marie Martin',
      location: 'Lyon',
      text: 'Une expérience de location premium. Le service client est très professionnel et attentif.',
      rating: 5
    },
    {
      name: 'Pierre Dubois',
      location: 'Marseille',
      text: 'Véhicules de grande qualité et processus de réservation fluide. Je recommande !',
      rating: 5
    }
  ];

  // Newsletter
  newsletterEmail: string = '';
  isNewsletterSubmitting: boolean = false;
  newsletterSuccess: boolean = false;
  newsletterError: string = '';

  constructor(
    private router: Router, 
    private agenceService: AgenceService,
    private vehiculeService: VehiculeService,
    private reservationService: ReservationService
  ) { }

  ngOnInit(): void {
    this.agenceService.getAllAgences().subscribe({
      next: (agences: Agence[]) => this.agences = agences,
      error: () => this.agences = []
    });
    
    // Chargement des véhicules populaires
    this.loadPopularVehicles();
  }

  getMinReturnDate(): string {
    return this.pickupDate || this.minDate;
  }

  validateDates(): boolean {
    if (!this.pickupDate || !this.returnDate) {
      this.errorMsg = 'Veuillez sélectionner les dates de prise et de retour';
      return false;
    }

    const pickup = new Date(this.pickupDate);
    const return_ = new Date(this.returnDate);

    // Vérifie que la date de retour est strictement supérieure à la date de prise
    if (return_ <= pickup) {
      this.errorMsg = 'La date de retour doit être strictement postérieure à la date de prise (au moins un jour de différence)';
      return false;
    }

    this.errorMsg = '';
    return true;
  }

  onSubmit() {
    if (!this.pickupLocation || !this.pickupDate || !this.returnDate) {
      this.errorMsg = 'Veuillez sélectionner une agence et les dates de prise et retour';
      return;
    }

    if (!this.validateDates()) {
      return;
    }

    // Définir automatiquement dropLocation égal à pickupLocation
    this.dropLocation = this.pickupLocation;
    
    // S'assurer que les heures par défaut sont définies
    this.pickupTime = this.pickupTime || '09:00';
    this.returnTime = this.returnTime || '18:00';

    this.errorMsg = '';
    this.searchError = '';
    this.isLoading = true;
    this.searchPerformed = true;
    
    // Formater les dates dans le format YYYY-MM-DD attendu par l'API
    const pickupDateFormatted = this.formatDateForAPI(this.pickupDate);
    const returnDateFormatted = this.formatDateForAPI(this.returnDate);
    
    // Préparation des données de recherche
    const searchPayload = {
      pickupLocation: this.pickupLocation,
      dropLocation: this.pickupLocation, // Même agence pour prise et retour
      pickupDate: pickupDateFormatted,
      pickupTime: this.pickupTime,
      returnDate: returnDateFormatted,
      returnTime: this.returnTime
    };
    
    // Sauvegarder le payload pour pouvoir réessayer plus tard
    this.lastSearchPayload = searchPayload;

    console.log('Envoi de la recherche avec les paramètres:', searchPayload);

    // Effectuer la recherche directement avec le VehiculeService
    this.vehiculeService.getVehiculesDisponiblesRecherche(searchPayload)
      .pipe(
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe({
        next: (vehicles) => {
          // Stocker les véhicules (déjà marqués comme disponibles par le service)
          this.availableVehicles = vehicles;
          console.log(`${vehicles.length} véhicules trouvés pour la recherche`);
          
          // Si aucun véhicule n'est disponible
          if (vehicles.length === 0) {
            this.searchError = 'Aucun véhicule disponible pour cette période et cette agence.';
          } else {
            this.searchError = ''; // Effacer le message d'erreur s'il y a des véhicules
          }
        },
        error: (err) => {
          console.error('Erreur lors de la recherche de véhicules:', err);
          this.searchError = 'Une erreur s\'est produite lors de la recherche. Veuillez réessayer.';
          this.availableVehicles = []; // Réinitialiser la liste en cas d'erreur
        }
      });
  }

  // Méthode pour formater une date au format YYYY-MM-DD requis par l'API
  private formatDateForAPI(dateStr: string): string {
    // Si la date est déjà au format YYYY-MM-DD, la retourner telle quelle
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }
    
    // Format DD/MM/YYYY (format européen)
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const parts = dateStr.split('/');
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    
    try {
      // Sinon, construire une date et la formater
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        console.error('Date invalide:', dateStr);
        return ''; // Retourner une chaîne vide en cas d'erreur
      }
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      
      return `${year}-${month}-${day}`;
    } catch (error) {
      console.error('Erreur lors du formatage de la date:', error);
      return '';
    }
  }

  // Redirection vers la page de détail d'un véhicule
  viewVehicleDetails(vehiculeId: number) {
    // Formater les dates pour les query params
    const pickupDateFormatted = this.formatDateForAPI(this.pickupDate);
    const returnDateFormatted = this.formatDateForAPI(this.returnDate);
    
    // Construction des query params
    const queryParams = {
      pickupLocation: this.pickupLocation,
      dropLocation: this.pickupLocation,
      pickupDate: pickupDateFormatted,
      pickupTime: this.pickupTime,
      returnDate: returnDateFormatted,
      returnTime: this.returnTime
    };

    // Redirection vers la page détail avec les paramètres de la recherche
    this.router.navigate(['/vehicules', vehiculeId], { queryParams });
  }

  // Redirection vers la liste complète des véhicules avec les critères de recherche
  viewAllVehicles() {
    // Formater les dates pour les query params
    const pickupDateFormatted = this.formatDateForAPI(this.pickupDate);
    const returnDateFormatted = this.formatDateForAPI(this.returnDate);
    
    const queryParams = {
      pickupLocation: this.pickupLocation,
      dropLocation: this.pickupLocation,
      pickupDate: pickupDateFormatted,
      pickupTime: this.pickupTime,
      returnDate: returnDateFormatted,
      returnTime: this.returnTime
    };

    this.router.navigate(['/vehicules'], { queryParams });
  }

  onNewsletterSubmit() {
    if (!this.newsletterEmail) {
      return;
    }
    
    this.isNewsletterSubmitting = true;
    this.newsletterSuccess = false;
    this.newsletterError = '';
    
    // Simuler une requête API avec un délai
    setTimeout(() => {
      if (this.isValidEmail(this.newsletterEmail)) {
        // Succès
        this.newsletterSuccess = true;
        this.newsletterEmail = '';
        console.log('Inscription newsletter réussie avec email:', this.newsletterEmail);
        
        // Dans un environnement réel, vous appelleriez votre API ici
        // this.userService.subscribeToNewsletter(this.newsletterEmail).subscribe({
        //   next: () => {
        //     this.newsletterSuccess = true;
        //     this.newsletterEmail = '';
        //   },
        //   error: (err) => {
        //     this.newsletterError = "Une erreur s'est produite. Veuillez réessayer.";
        //   },
        //   complete: () => {
        //     this.isNewsletterSubmitting = false;
        //   }
        // });
      } else {
        this.newsletterError = 'Veuillez saisir une adresse email valide.';
      }
      this.isNewsletterSubmitting = false;
    }, 1500);
  }
  
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  }

  // Nouvelle méthode pour compter les véhicules disponibles
  getAvailableVehiclesCount(): number {
    if (!this.availableVehicles || this.availableVehicles.length === 0) {
      return 0;
    }
    // Compter les véhicules qui sont marqués comme disponibles
    return this.availableVehicles.filter(v => v.isAvailable === true || v.disponible === true).length;
  }

  // Vérifier si un véhicule est disponible
  isVehicleAvailable(vehicule: any): boolean {
    // Un véhicule est disponible si isAvailable est true ou si disponible est true (si isAvailable n'est pas défini)
    return vehicule && (vehicule.isAvailable === true || (vehicule.isAvailable === undefined && vehicule.disponible === true));
  }

  // Récupérer le nom complet d'affichage pour un véhicule (marque + modèle)
  getDisplayName(vehicule: any): string {
    if (!vehicule) return 'Véhicule inconnu';
    
    // Déterminer la marque à afficher
    let brandName = '';
    if (typeof vehicule.marque === 'string') {
      brandName = vehicule.marque;
    } else if (
      vehicule.modele && 
      typeof vehicule.modele === 'object' && 
      vehicule.modele.marque && 
      typeof vehicule.modele.marque === 'object' && 
      vehicule.modele.marque.nom
    ) {
      brandName = vehicule.modele.marque.nom;
    } else if (vehicule.modele?.marque?.nom) {
      // Format alternatif
      brandName = vehicule.modele.marque.nom;
    } else {
      brandName = 'Marque inconnue';
    }

    // Déterminer le modèle à afficher
    let modelName = '';
    if (typeof vehicule.modele === 'string') {
      modelName = vehicule.modele;
    } else if (
      vehicule.modele && 
      typeof vehicule.modele === 'object' && 
      vehicule.modele.nom
    ) {
      modelName = vehicule.modele.nom;
    } else if (vehicule.modele?.nom) {
      // Format alternatif
      modelName = vehicule.modele.nom;
    } else if (typeof vehicule.modele === 'number') {
      modelName = `Modèle #${vehicule.modele}`;
    } else {
      modelName = 'Modèle inconnu';
    }

    return `${brandName} ${modelName}`;
  }

  // Récupérer le nom de l'agence pour l'affichage
  getAgenceName(vehicule: any): string {
    if (
      vehicule && 
      vehicule.agence && 
      typeof vehicule.agence === 'object' && 
      vehicule.agence.nom
    ) {
      return vehicule.agence.nom;
    } else if (vehicule?.agence?.nom) {
      // Format alternatif
      return vehicule.agence.nom;
    }
    return 'Agence indisponible';
  }

  // Méthode pour charger les véhicules populaires
  loadPopularVehicles(): void {
    this.vehiculeService.getPopularVehicles(3).subscribe({
      next: (vehicles) => {
        console.log('Véhicules populaires chargés:', vehicles);
        this.popularVehicles = vehicles;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des véhicules populaires:', err);
        // Garder la liste vide en cas d'erreur
      }
    });
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  }
}
