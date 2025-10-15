import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { VehiculeService, Vehicule } from '../../services/vehicule.service';
import { ReservationService } from '../../services/reservation.service';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { OptionService, Option } from '../../services/option.service';
import { PromotionService, VehiculeWithPromotion } from '../../services/promotion.service';
import { AvisListComponent } from '../avis-list/avis-list.component';
import { Observable } from 'rxjs';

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

// Enum pour les étapes de réservation
enum ReservationStep {
  SELECTION_DATES = 1,
  RECAPITULATIF = 2,
  PAIEMENT = 3,
  CONFIRMATION = 4
}

@Component({
  selector: 'app-vehicule-detail',
  templateUrl: './vehicule-detail.component.html',
  styleUrls: ['./vehicule-detail.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AvisListComponent]
})
export class VehiculeDetailComponent implements OnInit {
  vehicule: Vehicule | null = null;
  loading = true;
  error = '';
  isFavori = false;
  successMsg = '';
  reserving = false;
  dateDebut: string = '';
  dateFin: string = '';
  showReservationForm = false;
  options: Option[] = [];
  selectedOptions: number[] = [];
  loadingOptions = false;
  vehiculeWithPromotion: VehiculeWithPromotion | null = null;
  hasPromotion = false;
  promotionPourcentage = 0;
  prixOriginal = 0;
  prixAvecPromotion = 0;
  
  // Variables pour le processus de réservation en étapes
  currentStep = ReservationStep.SELECTION_DATES;
  ReservationStep = ReservationStep;
  recapitulatif = {
    prixBase: 0,
    prixOptions: 0,
    taxes: 0,
    fraisService: 0,
    total: 0,
    duree: 0
  };
  
  // Nouvelles propriétés pour le formulaire amélioré
  formData = {
    dateDebut: '',
    dateFin: '',
    options: [] as number[]
  };
  
  prixJournalier = 0;
  optionsSelectionnees: Option[] = [];
  
  // Informations de paiement Stripe
  stripeCardElement: any;
  paymentProcessing = false;
  reservationId: number | null = null;
  isLoggedIn$: Observable<boolean>;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private vehiculeService: VehiculeService,
    private reservationService: ReservationService,
    private authService: AuthService,
    private optionService: OptionService,
    private promotionService: PromotionService
  ) {
    this.isLoggedIn$ = this.authService.isLoggedIn$;
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      console.log(`Initialisation du détail du véhicule #${id}`);
      this.loadVehicule(+id);
      this.checkPromotion(+id);
      
      const reserveParam = this.route.snapshot.queryParamMap.get('reserve');
      if (reserveParam === 'true') {
        setTimeout(() => {
          this.reserver();
        }, 500);
      }
    } else {
      this.error = 'ID du véhicule non trouvé';
    }
  }

  loadVehicule(id: number): void {
    this.loading = true;
    this.error = '';
    
    console.log(`Chargement des détails du véhicule #${id}`);
    
    this.vehiculeService.getVehiculeById(id).subscribe({
      next: (vehicule) => {
        console.log(`Détails du véhicule #${id} chargés avec succès:`, vehicule);
        this.vehicule = vehicule;
        this.isFavori = this.vehiculeService.isFavori(id);
        this.loading = false;
        
        if (vehicule.agence && vehicule.agence.id) {
          this.loadOptionsByAgence(vehicule.agence.id);
        } else if (vehicule.agenceId) {
          this.loadOptionsByAgence(vehicule.agenceId);
        } else {
          this.loadOptions();
        }
      },
      error: (err) => {
        this.error = 'Erreur lors du chargement du véhicule';
        this.loading = false;
        console.error(`Erreur lors du chargement du véhicule #${id}:`, err);
      }
    });
  }

  loadOptions(): void {
    this.loadingOptions = true;
    this.optionService.getOptions().subscribe({
      next: (options) => {
        this.options = options;
        this.loadingOptions = false;
      },
      error: (err) => {
        console.error('Error loading options:', err);
        this.loadingOptions = false;
        this.error = 'Impossible de charger les options. Veuillez réessayer plus tard.';
      }
    });
  }
  
  loadOptionsByAgence(agenceId: string): void {
    this.loadingOptions = true;
    this.optionService.getOptionsByAgence(agenceId).subscribe({
      next: (options) => {
        this.options = options;
        this.loadingOptions = false;
      },
      error: (err) => {
        console.error('Error loading options by agency:', err);
        this.loadOptions();
      }
    });
  }

  toggleFavori(): void {
    if (!this.vehicule) return;
    
    if (!this.authService.isLoggedIn()) {
      this.error = 'Vous devez être connecté pour ajouter un véhicule à votre liste de souhaits';
      setTimeout(() => {
        this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      }, 2000);
      return;
    }
    
    this.loading = true;
    
    if (this.isFavori) {
      // Supprimer de la liste de souhaits
      this.vehiculeService.toggleFavori(this.vehicule.id);
      this.isFavori = false;
      this.successMsg = 'Véhicule retiré de votre liste de souhaits';
      this.loading = false;
    } else {
      // Ajouter à la liste de souhaits
      this.vehiculeService.toggleFavori(this.vehicule.id);
      this.isFavori = true;
      this.successMsg = 'Véhicule ajouté à votre liste de souhaits';
      this.loading = false;
      
      // Effacer le message après 3 secondes
      setTimeout(() => {
        this.successMsg = '';
      }, 3000);
    }
  }

  toggleOption(optionId: number): void {
    const index = this.selectedOptions.indexOf(optionId);
    if (index > -1) {
      this.selectedOptions.splice(index, 1);
    } else {
      this.selectedOptions.push(optionId);
    }
    
    if (this.currentStep === ReservationStep.RECAPITULATIF) {
      this.calculerRecapitulatif();
    }
  }

  isOptionSelected(optionId: number): boolean {
    return this.selectedOptions.indexOf(optionId) > -1;
  }

  getOptionNom(optionId: number): string {
    const option = this.options.find(o => o.id === optionId);
    return option ? option.nom : '';
  }

  getOptionTarif(optionId: number): string {
    const option = this.options.find(o => o.id === optionId);
    return option ? option.tarif : '0';
  }

  reserver(): void {
    this.showReservationForm = true;
    this.successMsg = '';
    this.error = '';
    this.currentStep = ReservationStep.SELECTION_DATES;
  }

  nextStep(): void {
    if (this.currentStep === ReservationStep.SELECTION_DATES) {
      if (!this.validateDates()) {
        return;
      }
      
      // Mise à jour des données du formulaire
      this.formData.dateDebut = this.dateDebut;
      this.formData.dateFin = this.dateFin;
      this.formData.options = [...this.selectedOptions];
      
      // Récupérer les options sélectionnées complètes
      this.optionsSelectionnees = this.options.filter(opt => this.selectedOptions.includes(opt.id));
      
      // Mise à jour du prix journalier
      this.prixJournalier = this.hasPromotion ? this.prixAvecPromotion : (this.vehicule?.tarifJournalier || 0);
      
      // Vérification supplémentaire de la disponibilité avant de continuer
      if (!this.vehicule?.disponible) {
        this.error = 'Ce véhicule n\'est pas disponible pour la période sélectionnée';
        return;
      }
      
      this.calculerRecapitulatif();
      this.currentStep = ReservationStep.RECAPITULATIF;
      
    } else if (this.currentStep === ReservationStep.RECAPITULATIF) {
      if (!this.authService.isLoggedIn()) {
        this.error = 'Vous devez être connecté pour continuer';
        this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
        return;
      }
      
      // Vérification de disponibilité avant de passer au paiement
      this.checkVehicleAvailability();
      if (!this.vehicule?.disponible) {
        this.error = 'Ce véhicule n\'est plus disponible pour la période sélectionnée';
        return;
      }
      
      this.currentStep = ReservationStep.PAIEMENT;
      this.initializeStripeElements();
      
    } else if (this.currentStep === ReservationStep.PAIEMENT) {
      this.processPayment();
    }
  }

  previousStep(): void {
    if (this.currentStep === ReservationStep.RECAPITULATIF) {
      this.currentStep = ReservationStep.SELECTION_DATES;
    } else if (this.currentStep === ReservationStep.PAIEMENT) {
      this.currentStep = ReservationStep.RECAPITULATIF;
    }
  }

  validateDates(): boolean {
    if (!this.dateDebut || !this.dateFin) {
      this.error = 'Veuillez choisir une date de début et de fin.';
      return false;
    }

    const dateDebutObj = new Date(this.dateDebut);
    const dateFinObj = new Date(this.dateFin);
    const aujourdhui = new Date();
    aujourdhui.setHours(0, 0, 0, 0);

    if (dateDebutObj < aujourdhui) {
      this.error = 'La date de début ne peut pas être dans le passé.';
      return false;
    }

    if (dateFinObj < dateDebutObj) {
      this.error = 'La date de fin doit être après la date de début.';
      return false;
    }

    if (dateDebutObj.getTime() === dateFinObj.getTime()) {
      this.error = 'La reservation doit etre d\'au moins un jour';
      return false;
    }

    // Vérifier si le véhicule est disponible pour cette période
    this.checkVehicleAvailability();

    this.error = '';
    return true;
  }

  // Vérifier la disponibilité du véhicule pour la période sélectionnée
  checkVehicleAvailability(): void {
    if (!this.vehicule || !this.dateDebut || !this.dateFin) {
      return;
    }

    this.loading = true;
    this.error = '';

    // Utiliser le service simplifié qui ne dépend pas d'endpoints inexistants
    this.vehiculeService.checkVehiculeAvailability(this.vehicule.id, this.dateDebut, this.dateFin)
      .subscribe({
        next: (result) => {
          this.loading = false;
          
          if (!result.available) {
            this.error = result.message || 'Ce véhicule est déjà réservé pour cette période';
            // Bloquer le bouton de réservation
            this.vehicule!.disponible = false;
          } else {
            // S'assurer que le véhicule est marqué comme disponible
            this.vehicule!.disponible = true;
            this.error = '';
          }
        },
        error: (err) => {
          this.loading = false;
          console.error('Erreur lors de la vérification de disponibilité:', err);
          this.error = 'Erreur lors de la vérification de disponibilité';
        }
      });
  }

  calculerRecapitulatif(): void {
    if (!this.vehicule || !this.dateDebut || !this.dateFin) {
      return;
    }

    const dateDebutObj = new Date(this.dateDebut);
    const dateFinObj = new Date(this.dateFin);
    
    const diffTime = dateFinObj.getTime() - dateDebutObj.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    this.recapitulatif.duree = diffDays;
    
    let prixJournalier = this.vehicule.tarifJournalier;
    if (this.hasPromotion && this.prixAvecPromotion > 0) {
      prixJournalier = this.prixAvecPromotion;
    }
    this.recapitulatif.prixBase = diffDays * prixJournalier;
    
    let prixOptions = 0;
    for (const optionId of this.selectedOptions) {
      const option = this.options.find(o => o.id === optionId);
      if (option) {
        const optionTarif = parseFloat(option.tarif);
        if (!isNaN(optionTarif)) {
          prixOptions += diffDays * optionTarif;
        }
      }
    }
    this.recapitulatif.prixOptions = prixOptions;
    
    const taxRate = 0.19;
    this.recapitulatif.taxes = (this.recapitulatif.prixBase + this.recapitulatif.prixOptions) * taxRate;
    this.recapitulatif.fraisService = 20;
    this.recapitulatif.total = this.recapitulatif.prixBase + this.recapitulatif.prixOptions + 
                              this.recapitulatif.taxes + this.recapitulatif.fraisService;
  }

  initializeStripeElements(): void {
    // Cette méthode sera implémentée pour initialiser les éléments de paiement Stripe
    // Elle devra être appelée quand on passe à l'étape de paiement
  }

  processPayment(): void {
    if (!this.vehicule) {
      this.error = 'Données du véhicule manquantes';
      return;
    }
    
    // Vérification finale de disponibilité avant de créer la réservation
    if (!this.vehicule.disponible) {
      this.error = 'Ce véhicule n\'est pas disponible pour la période sélectionnée';
      return;
    }

    this.paymentProcessing = true;
    this.error = '';

    // Créer la réservation avec le format attendu par l'API
    const reservationData = {
      dateDebut: this.dateDebut,
      dateFin: this.dateFin,
      vehiculeId: this.vehicule.id,
      optionIds: this.selectedOptions,
      methode: 'carte'  // Définir la méthode de paiement
    };

    this.reservationService.createReservation(reservationData).subscribe({
      next: (reservation) => {
        this.reservationId = reservation.id;
        // Rediriger vers la page de paiement Stripe
        this.router.navigate(['/payment/checkout', reservation.id]);
      },
      error: (err) => {
        this.paymentProcessing = false;
        if (err.error && err.error.message) {
          // Si le message est un tableau, le joindre
          this.error = Array.isArray(err.error.message) 
            ? err.error.message.join('\n') 
            : err.error.message;
        } else if (err.message && err.message.includes('déjà réservé')) {
          this.error = 'Ce véhicule est déjà réservé pour cette période';
          this.vehicule!.disponible = false;
        } else {
          this.error = err.message || 'Erreur lors de la création de la réservation';
        }
        console.error('Erreur réservation:', err);
      }
    });
  }

  processStripePayment(reservationId: number): void {
    this.router.navigate(['/payment/checkout', reservationId]);
  }

  annulerReservationForm(): void {
    this.showReservationForm = false;
    this.dateDebut = '';
    this.dateFin = '';
    this.selectedOptions = [];
    this.error = '';
    this.successMsg = '';
    this.currentStep = ReservationStep.SELECTION_DATES;
    this.paymentProcessing = false;
  }

  goBack(): void {
    this.router.navigate(['/vehicules']);
  }

  checkPromotion(vehiculeId: number): void {
    this.promotionService.getVehiculeWithPromotion(vehiculeId).subscribe({
      next: (vehiculePromo) => {
        this.vehiculeWithPromotion = vehiculePromo;
        this.hasPromotion = vehiculePromo.hasPromotion;
        this.promotionPourcentage = vehiculePromo.pourcentageReduction || 0;
        this.prixOriginal = vehiculePromo.prixOriginal || 0;
        this.prixAvecPromotion = vehiculePromo.prixPromo || 0;
      },
      error: (err) => {
        console.error('Error loading promotion information:', err);
      }
    });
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

  // Calcul du nombre de jours entre deux dates
  calculerNombreJours(dateDebut: string, dateFin: string): number {
    if (!dateDebut || !dateFin) {
      return 0;
    }
    
    const debut = new Date(dateDebut);
    const fin = new Date(dateFin);
    
    // Difference en milliseconds
    const diffTime = Math.abs(fin.getTime() - debut.getTime());
    
    // Conversion en jours et arrondi au jour supérieur
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Assurer un minimum d'un jour
    return Math.max(1, diffDays);
  }
  
  // Calcul du prix des options sélectionnées
  calculerPrixOptions(): number {
    let prixTotal = 0;
    
    // Pour chaque option sélectionnée
    this.selectedOptions.forEach(optionId => {
      const option = this.options.find(opt => opt.id === optionId);
      if (option) {
        // Convertir le prix de l'option en nombre
        const prixOption = parseFloat(option.tarif);
        if (!isNaN(prixOption)) {
          // Ajouter le prix de l'option au total
          prixTotal += prixOption;
        }
      }
    });
    
    return prixTotal;
  }
  
  // Calcul du prix total de la réservation
  calculerPrixTotal(): number {
    if (!this.vehicule || !this.dateDebut || !this.dateFin) {
      return 0;
    }
    
    const nombreJours = this.calculerNombreJours(this.dateDebut, this.dateFin);
    const prixOptions = this.calculerPrixOptions();
    
    let prixJournalier = this.vehicule.tarifJournalier;
    
    // Appliquer la promotion si disponible
    if (this.hasPromotion && this.prixAvecPromotion > 0) {
      prixJournalier = this.prixAvecPromotion;
    }
    
    // Prix de base (tarif journalier * nombre de jours)
    const prixBase = prixJournalier * nombreJours;
    
    // Prix des options (par jour)
    const prixOptionsTotal = prixOptions * nombreJours;
    
    // Frais de service (10% du prix de base)
    const fraisService = prixBase * 0.1;
    
    // Taxes (18% du prix de base + prix des options)
    const taxes = (prixBase + prixOptionsTotal) * 0.18;
    
    // Prix total
    const prixTotal = prixBase + prixOptionsTotal + fraisService + taxes;
    
    // Mise à jour du récapitulatif
    this.recapitulatif = {
      prixBase: prixBase,
      prixOptions: prixOptionsTotal,
      taxes: taxes,
      fraisService: fraisService,
      total: prixTotal,
      duree: nombreJours
    };
    
    return prixTotal;
  }
  
  // Finaliser la réservation
  finaliserReservation(): void {
    if (!this.authService.isLoggedIn()) {
      this.error = 'Vous devez être connecté pour réserver';
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    
    // Forcer l'utilisation du processus de paiement Stripe 
    // en redirigeant vers l'étape de paiement
    this.currentStep = ReservationStep.PAIEMENT;
    this.processPayment();
  }

  contactAgency(): void {
    if (this.vehicule?.agence?.id) {
      this.router.navigate(['/messages'], { 
        queryParams: { 
          agenceId: this.vehicule.agence.id,
          agenceName: this.vehicule.agence.nom
        }
      });
    }
  }
} 