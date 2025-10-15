import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { VehiculeService } from '../../../services/vehiculeService/vehicule.service';
import { AgenceService } from '../../../services/agenceService/agence.service';
import { AuthService } from '../../../services/authService/auth.service';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CategorieService } from '../../../services/categorieService/categorie.service';
import { Vehicule } from '../../../models/vehicule';
import { Agence } from '../../../models/agence';
import { Category } from '../../../models/category';
import { PromotionService, type Promotion } from '../../../services/promotionService/promotion.service';
import { HttpErrorResponse } from '@angular/common/http';
import { VehiculeFormComponent } from '../vehicule-form/vehicule-form.component';
import { trigger, state, style, transition, animate } from '@angular/animations';

@Component({
  selector: 'app-vehicule-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    VehiculeFormComponent
  ],
  templateUrl: './vehicule-list.component.html',
  styleUrls: ['./vehicule-list.component.scss'],
  animations: [
    trigger('slideInOut', [
      state('in', style({ transform: 'translateX(0)' })),
      state('out', style({ transform: 'translateX(100%)' })),
      transition('out => in', [animate('400ms cubic-bezier(0.4,0,0.2,1)')]),
      transition('in => out', [animate('400ms cubic-bezier(0.4,0,0.2,1)')]),
    ])
  ]
})
export class VehiculeListComponent implements OnInit {
  vehicles: Vehicule[] = [];
  agencies: Agence[] = [];
  categories: Category[] = [];
  loading: boolean = false;
  error: string | null = null;
  currentUser: any;
  isSuperAdmin = false;
  isAdminAgence = false;
  agencyControl = new FormControl({ value: '', disabled: true });
  promotionModalVehicule: Vehicule | null = null;
  promotionList: any[] = [];
  isPromotionLoading: boolean = false;
  successMessage: string | null = null;
  recentlyUpdatedVehicle: Vehicule | null = null;
  detailsModalVehicule: Vehicule | null = null;
  showAddModal = false;
  selectedVehicle: Vehicule | null = null;
  showAddPromotionForm: boolean = false;
  newPromotion: any = { pourcentage: null, disponibilite: true, status: 'actif', startDate: '', endDate: '' };
  editingPromotion: any = null;

  constructor(
    private vehiculeService: VehiculeService,
    private agenceService: AgenceService,
    private authService: AuthService,
    private router: Router,
    private categorieService: CategorieService,
    private cdr: ChangeDetectorRef,
    private promotionService: PromotionService
  ) { }

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe(user => {
      console.log('Current user object:', user);
      this.isSuperAdmin = typeof user.role === 'string' && user.role.toUpperCase() === 'SUPER_ADMIN';
      this.isAdminAgence = typeof user.role === 'string' && user.role.toUpperCase() === 'ADMIN_AGENCE';
      this.currentUser = user;
      this.loadAgencies();
      this.loadCategories();
      this.loadData();
      if (this.currentUser && this.currentUser.agenceId) {
        this.agencyControl.setValue(this.currentUser.agenceId);
      }
    });
    this.loadVehicles();
  }

  loadAgencies(): void {
    this.agenceService.getAllAgences().subscribe({
      next: (agencies) => {
        this.agencies = agencies;
      },
      error: (err) => {
        console.error('Error loading agencies:', err);
        this.error = 'Erreur lors du chargement des agences.';
      }
    });
  }

  loadCategories(): void {
    this.categorieService.getAllCategories().subscribe({
      next: (categories) => {
        this.categories = categories.map(cat => ({
          id: cat.id,
          nom: cat.nom,
          name: cat.nom,
          description: cat.description || ''
        })) as Category[];
      },
      error: (err) => {
        console.error('Error loading categories:', err);
        this.error = 'Erreur lors du chargement des catégories.';
      }
    });
  }

  loadData(): void {
    this.loading = true;
    this.error = null;

    this.agenceService.getAllAgences().subscribe({
      next: (agencies) => {
        this.agencies = agencies;
        this.loadVehicles();
      },
      error: (err) => {
        console.error('Error loading agencies:', err);
        this.error = 'Erreur lors du chargement des agences.';
        this.loading = false;
      }
    });
  }

  loadVehicles(): void {
    console.log('Calling getVehiculesWithPromotions...');
    this.loading = true;
    this.error = null;
  
    this.vehiculeService.getVehiculesWithPromotions().subscribe({
      next: (promotions: any[]) => {
        // Transform: each vehicle gets its promotion attached as .promotion
        this.vehicles = promotions.map(promo => {
          const vehicule = { ...promo.vehicule };
          vehicule.promotion = promo;
          vehicule.pourcentageReduction = promo.pourcentage;
          vehicule.prixOriginal = promo.prixOriginal;
          vehicule.prixPromo = promo.prixReduit;
          vehicule.hasPromotion = true;
          return vehicule;
        });
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        this.error = 'Erreur lors du chargement des véhicules avec promotions';
        this.loading = false;
      }
    });
  }

  getAgencyName(agencyId: string | number | null | undefined): string {
    if (!agencyId) {
      return 'Non assigné';
    }

    const agency = this.agencies.find(a => String(a.id) === String(agencyId));
    if (agency) {
      return agency.nom;
    }

    const vehicle = this.vehicles.find(v => v.agenceId === agencyId);
    if (vehicle?.agence?.nom) {
      return vehicle.agence.nom;
    }

    return `Agence ${agencyId}`;
  }

  refreshVehicleList(): void {
    console.log('Refreshing vehicle list...');
    this.loadData();
  }

  addNewVehicle(): void {
    console.log('Navigating to add new vehicle form');
    this.router.navigate(['/vehicules/new']);
  }

  viewVehicle(id: string): void {
    console.log(`Viewing vehicle with ID: ${id}`);
    this.router.navigate(['/vehicules', id]);
  }

  editVehicle(id: string): void {
    console.log(`Editing vehicle with ID: ${id}`);
    this.router.navigate(['/vehicules/edit', id]);
  }

  deleteVehicle(id: string): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce véhicule ?')) {
      console.log(`Deleting vehicle with ID: ${id}`);
      this.vehiculeService.deleteVehicule(id).subscribe({
        next: () => {
          console.log('Vehicle deleted successfully');
          this.successMessage = 'Véhicule supprimé avec succès';
          this.vehicles = this.vehicles.filter(v => v.id !== id);
          setTimeout(() => {
            this.successMessage = null;
          }, 5000);
        },
        error: (err) => {
          console.error('Error deleting vehicle:', err);
          this.error = 'Erreur lors de la suppression du véhicule';
        }
      });
    }
  }

  getCategoryName(id: number): string {
    const cat = this.categories.find(c => c.id === id);
    return cat ? cat.nom : 'Non assigné';
  }

  hasActivePromotion(vehicule: any): boolean {
    if (vehicule.promotion) {
      return vehicule.promotion.status === 'actif' && vehicule.promotion.disponibilite;
    }
    return vehicule.hasPromotion === true && vehicule.pourcentageReduction > 0;
  }

  getPromotionPrice(vehicule: any): number | null {
    if (vehicule.promotion) {
      const percentage = vehicule.promotion.pourcentage || 0;
      const originalPrice = vehicule.tarifJournalier || vehicule.prix;
      if (percentage > 0 && originalPrice) {
        return +(originalPrice * (1 - percentage / 100)).toFixed(2);
      }
      return null;
    }
    return vehicule.prixPromo || null;
  }

  getPromotionPercentage(vehicule: any): number {
    if (vehicule.promotion) {
      return vehicule.promotion.pourcentage || 0;
    }
    return vehicule.pourcentageReduction || 0;
  }

  savePromotion(vehicule: Vehicule): void {
    if (!vehicule?.id) {
      this.error = 'Véhicule non trouvé';
      return;
    }

    const pourcentage = vehicule._promoPourcentage || 0;
    if (!pourcentage) {
      this.error = 'Veuillez saisir un pourcentage de promotion.';
      return;
    }

    const promotion: Partial<Promotion> = {
      pourcentage,
      disponibilite: true,
      status: 'actif',
      vehiculeId: Number(vehicule.id),
      adminAgenceId: this.currentUser?.id || '',
      startDate: vehicule._promoDateDebut,
      endDate: vehicule._promoDateFin
    };

    if (!promotion.adminAgenceId) {
      this.error = 'Impossible de trouver l\'adminAgenceId pour la promotion.';
      return;
    }

    this.promotionService.savePromotion(String(vehicule.id), promotion).subscribe({
      next: (response) => {
        // Update the vehicule in memory
        this.promotionService.attachPromotionToVehicule(vehicule, response);

        // Update the vehicles array
        const index = this.vehicles.findIndex(v => v.id === vehicule.id);
        if (index !== -1) {
          this.vehicles[index] = { ...vehicule };
        }

        this.successMessage = 'Promotion enregistrée avec succès!';
        this.error = null;
        this.closePromotionModal();
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error saving promotion:', error);
        this.error = error.status === 404
          ? 'La fonctionnalité de promotion n\'est pas disponible. Veuillez contacter l\'administrateur.'
          : 'Erreur lors de l\'enregistrement de la promotion';
        this.successMessage = null;
      }
    });
  }

  openPromotionModal(vehicule: Vehicule): void {
    this.promotionModalVehicule = vehicule;
    this.isPromotionLoading = true;
    this.promotionService.getAllPromotionsForVehicule(vehicule.id).subscribe({
      next: (promotions: any[]) => {
        this.promotionList = promotions;
        this.isPromotionLoading = false;
      },
      error: () => {
        this.promotionList = [];
        this.isPromotionLoading = false;
      }
    });
  }

  closePromotionModal(): void {
    this.promotionModalVehicule = null;
    this.promotionList = [];
  }

  openAddVehiculeModal(): void {
    this.selectedVehicle = null;
    this.showAddModal = true;
  }

  closeModal(): void {
    this.showAddModal = false;
    this.selectedVehicle = null;
  }

  onVehicleSaved(savedVehicle: Vehicule): void {
    this.successMessage = 'Véhicule ajouté avec succès';
    this.closeModal();
    this.loadVehicles();
    setTimeout(() => {
      this.successMessage = null;
    }, 3000);
  }

  onVehicleSaveError(error: any): void {
    this.error = 'Erreur lors de l\'ajout du véhicule';
    console.error('Error saving vehicle:', error);
  }

  addPromotion(): void {
    if (!this.promotionModalVehicule) return;

    console.log('newPromotion before payload:', this.newPromotion); // DEBUG

    // Convert date string (YYYY-MM-DD) to ISO string (YYYY-MM-DDT00:00:00.000Z)
    function toISO(dateStr: string): string | null {
      if (!dateStr) return null;
      // This will always produce a valid ISO string at midnight UTC
      return new Date(dateStr).toISOString();
    }

    const startDate = toISO(this.newPromotion.startDate);
    const endDate = toISO(this.newPromotion.endDate);

    const payload = {
      ...this.newPromotion,
      startDate,
      endDate,
      vehiculeId: this.promotionModalVehicule.id,
      adminAgenceId: this.currentUser?.id || ''
    };

    console.log('Payload being sent:', payload);

    this.promotionService.savePromotion(this.promotionModalVehicule.id, payload).subscribe({
      next: (promo) => {
        this.successMessage = 'Promotion ajoutée avec succès!';
        this.showAddPromotionForm = false;
        this.newPromotion = { pourcentage: null, disponibilite: true, status: 'actif', startDate: '', endDate: '' };
        if (this.promotionModalVehicule) this.openPromotionModal(this.promotionModalVehicule); // Refresh list
      },
      error: () => {
        this.successMessage = 'Erreur lors de l\'ajout de la promotion';
      }
    });
  }

  editPromotion(promo: any): void {
    this.editingPromotion = { ...promo };
    this.showAddPromotionForm = false;
  }

  saveEditPromotion(): void {
    if (!this.editingPromotion || !this.promotionModalVehicule) return;
    this.promotionService.savePromotion(this.promotionModalVehicule.id, this.editingPromotion).subscribe({
      next: () => {
        this.successMessage = 'Promotion modifiée avec succès!';
        this.editingPromotion = null;
        if (this.promotionModalVehicule) this.openPromotionModal(this.promotionModalVehicule); // Refresh list
      },
      error: () => {
        this.successMessage = 'Erreur lors de la modification de la promotion';
      }
    });
  }

  cancelEditPromotion(): void {
    this.editingPromotion = null;
  }

  deletePromotion(promo: any): void {
    if (!confirm('Supprimer cette promotion ?') || !this.promotionModalVehicule) return;
    this.promotionService.deletePromotion(promo.id).subscribe({
      next: () => {
        this.successMessage = 'Promotion supprimée avec succès!';
        if (this.promotionModalVehicule) this.openPromotionModal(this.promotionModalVehicule); // Refresh list
      },
      error: () => {
        this.successMessage = 'Erreur lors de la suppression de la promotion';
      }
    });
  }
}