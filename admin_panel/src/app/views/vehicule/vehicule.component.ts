import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { VehiculeService } from '../../services/vehiculeService/vehicule.service';
import { MarqueService, Marque } from '../../services/marqueService/marque.service';
import { ModeleService } from '../../services/modeleService/modele.service';
import type { Vehicule } from '../../models/vehicule';
import { HttpErrorResponse } from '@angular/common/http';
import { VehiculeFormComponent } from "./vehicule-form/vehicule-form.component";
import type { Modele } from "../../models/modele";
import { AgenceService } from "../../services/agenceService/agence.service";
import type { Agence } from "../../models/agence";
import { AuthService } from "../../services/authService/auth.service";
import { CategorieService } from "../../services/categorieService/categorie.service";
import { PromotionService, type Promotion } from "../../services/promotionService/promotion.service";
import { ListResponseModel } from '../../models/listResponseModel';
import { ActivityService } from '../../services/activity.service';

interface ApiResponse<T> {
  data?: T;
  success?: boolean;
  message?: string;
}

interface Category {
  id: string | number;
  nom: string;
}

@Component({
  selector: "app-vehicule",
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule, VehiculeFormComponent],
  templateUrl: "./vehicule.component.html"
})
export class VehiculeComponent implements OnInit {
  vehicules: Vehicule[] = [];
  marques: Marque[] = [];
  modeles: Modele[] = [];
  categories: Category[] = [];
  agencies: Agence[] = [];
  couleurs: string[] = [
    'Blanc', 'Noir', 'Gris', 'Rouge', 'Bleu', 'Vert', 'Jaune', 'Orange', 'Marron', 'Beige'
  ];
  isLoading = true;
  showManageModal = false;
  selectedVehicule: Vehicule | null = null;
  successMessage: string | null = null;
  errorMessage: string | null = null;

  currentUser: any = null;
  userRole: string | null = null;
  userAgencyId: string | null = null;
  isSuperAdmin: boolean = false;
  isAdminAgence: boolean = false;

  promotionModalVehicule: any = null;
  promotionList: any[] = [];
  isPromotionLoading: boolean = false;
  showAddPromotionForm: boolean = false;
  newPromotion: any = { pourcentage: null, disponibilite: true, status: 'actif', startDate: '', endDate: '' };
  editingPromotion: any = null;

  detailsModalVehicule: Vehicule | null = null;

  searchText: string = '';
  selectedAgenceId: string = '';

  filteredVehiculesList: Vehicule[] = [];

  selectedMarque: string = '';
  selectedModele: string = '';
  searchMatricule: string = '';
  filteredModeles: Modele[] = [];

  currentAgenceId: string = '';

  constructor(
    private vehiculeService: VehiculeService,
    private marqueService: MarqueService,
    private modeleService: ModeleService,
    private agenceService: AgenceService,
    private authService: AuthService,
    private categorieService: CategorieService,
    private promotionService: PromotionService,
    private cdr: ChangeDetectorRef,
    private activityService: ActivityService
  ) { }

  ngOnInit(): void {
    this.getCurrentUser();
  }

  // Promotion methods
  hasActivePromotion(vehicule: any): boolean {
    return vehicule.hasPromotion === true && !!vehicule.pourcentageReduction && vehicule.pourcentageReduction > 0;
  }

  getPromotionPrice(vehicule: any): number | null {
    return vehicule.prixPromo ?? null;
  }

  getPromotionPercentage(vehicule: any): number {
    return vehicule.pourcentageReduction ?? 0;
  }

  // Modal methods
  openAddVehiculeModal(): void {
    this.selectedVehicule = null;
    this.showManageModal = true;
  }

  openEditVehiculeModal(vehicule: Vehicule): void {
    this.selectedVehicule = { ...vehicule, id: vehicule.id };
    this.showManageModal = true;
  }

  openDetailsModal(vehicule: Vehicule): void {
    this.detailsModalVehicule = vehicule;
  }

  closeDetailsModal(): void {
    this.detailsModalVehicule = null;
  }

  openPromotionModal(vehicule: any): void {
    this.promotionModalVehicule = vehicule;
    this.isPromotionLoading = true;
    this.showAddPromotionForm = false;
    this.promotionList = [];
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
    this.showAddPromotionForm = false;
    this.editingPromotion = null;
    this.newPromotion = { pourcentage: null, disponibilite: true, status: 'actif', startDate: '', endDate: '' };
  }

  handleModalClose(event: { saved: boolean; vehicule?: Vehicule }): void {
    if (event.saved && event.vehicule) {
      // Handle successful save
      this.loadVehicules();
    }
    this.showManageModal = false;
    this.selectedVehicule = null;
  }

  // Data loading methods
  loadMarques(): void {
    this.marqueService.getMarques().subscribe({
      next: (data: Marque[]) => {
        this.marques = data || [];
        console.log('Loaded Marques:', this.marques);
      },
      error: (error: HttpErrorResponse) => {
        console.error("Error loading marques:", error);
        this.errorMessage = "Erreur lors du chargement des marques";
      }
    });
  }

  loadModels(): void {
    this.modeleService.getAllModeles().subscribe({
      next: (modeles: Modele[]) => {
        this.modeles = modeles || [];
        this.filteredModeles = this.modeles;
        console.log('Loaded Models:', this.modeles);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading modeles:', error);
        this.errorMessage = "Erreur lors du chargement des modèles";
      }
    });
  }

  loadAgencies(): void {
    this.agenceService.getAllAgences().subscribe({
      next: (response: any) => {
        this.agencies = Array.isArray(response) ? response : (response?.data || []);
      },
      error: (error: any) => {
        this.agencies = [];
      }
    });
  }

  loadCategories(): void {
    this.categorieService.getAllCategories().subscribe({
      next: (response: ApiResponse<Category[]> | Category[]) => {
        this.categories = Array.isArray(response) ? response : (response?.data || []);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading categories:', error);
        this.errorMessage = 'Erreur lors du chargement des catégories';
      }
    });
  }

  getCurrentUser(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user: any) => {
        this.currentUser = user;
        this.userRole = user.role;
        this.userAgencyId = user.agenceId || null;
        this.isSuperAdmin = user.role === 'SUPER_ADMIN' || user.role === 'super_admin';
        this.isAdminAgence = user.role === 'ADMIN_AGENCE' || user.role === 'admin_agence';
        console.log('User loaded:', user);
        console.log('isSuperAdmin:', this.isSuperAdmin, 'isAdminAgence:', this.isAdminAgence);
        this.loadMarques();
        this.loadModels();
        this.loadAgencies();
        this.loadCategories();
        this.loadVehicules();
      },
      error: (error: any) => {
        console.error('Error loading current user:', error);
        this.errorMessage = 'Erreur lors du chargement des informations utilisateur';
        this.isSuperAdmin = this.authService.isSuperAdmin();
        this.isAdminAgence = this.authService.isAdminAgence();
        this.userRole = this.authService.getRole() || 'CLIENT';
        this.userAgencyId = this.authService.getAgenceId();
        this.loadMarques();
        this.loadModels();
        this.loadAgencies();
        this.loadCategories();
        this.loadVehicules();
      }
    });
  }

  loadVehicules(): void {
    console.log('Calling loadVehicules');
    this.isLoading = true;
    this.errorMessage = null;
    
    if (this.selectedAgenceId) {
        // If an agency is selected, load vehicles for that agency
        this.vehiculeService.getVehiculesByAgence(this.selectedAgenceId).subscribe({
            next: (vehicules: Vehicule[]) => {
                console.log('Fetched vehicles for agency:', this.selectedAgenceId, vehicules);
                this.vehicules = vehicules;
                this.filteredVehiculesList = vehicules;
                this.isLoading = false;
            },
            error: (error: HttpErrorResponse) => {
                this.errorMessage = error.error?.message || 'Erreur lors du chargement des véhicules';
                this.isLoading = false;
                this.vehicules = [];
                this.filteredVehiculesList = [];
            }
        });
    } else if (this.isSuperAdmin) {
        // For super admin without agency filter, load all vehicles
        this.vehiculeService.getAllVehicules().subscribe({
            next: (vehicules: Vehicule[]) => {
                console.log('Fetched all vehicles (super admin):', vehicules);
                this.vehicules = vehicules;
                this.filteredVehiculesList = vehicules;
                this.isLoading = false;
            },
            error: (error: HttpErrorResponse) => {
                this.errorMessage = error.error?.message || 'Erreur lors du chargement des véhicules';
                this.isLoading = false;
                this.vehicules = [];
                this.filteredVehiculesList = [];
            }
        });
    } else if (this.isAdminAgence && this.userAgencyId) {
        // For agency admin, load only their vehicles
        this.vehiculeService.getVehiculesByAgence(this.userAgencyId).subscribe({
            next: (vehicules: Vehicule[]) => {
                console.log('Fetched vehicles for admin agency:', vehicules);
                this.vehicules = vehicules;
                this.filteredVehiculesList = vehicules;
                this.isLoading = false;
            },
            error: (error: HttpErrorResponse) => {
                this.errorMessage = error.error?.message || 'Erreur lors du chargement des véhicules';
                this.isLoading = false;
                this.vehicules = [];
                this.filteredVehiculesList = [];
            }
        });
    }
  }

  savePromotion(vehicule: Vehicule): void {
    if (!vehicule?.id) {
      this.errorMessage = 'Véhicule non trouvé';
      return;
    }

    const pourcentage = vehicule._promoPourcentage || 0;
    if (!pourcentage) {
      this.errorMessage = 'Veuillez saisir un pourcentage de promotion.';
      return;
    }

    const promotion: Partial<Promotion> = {
      pourcentage,
      disponibilite: true,
      status: 'actif',
      vehiculeId: Number(vehicule.id),
      adminAgenceId: (this.currentUser?.adminAgence?.id && String(this.currentUser.adminAgence.id)) ||
        (this.currentUser?.adminAgenceId && String(this.currentUser.adminAgenceId)) ||
        (this.currentUser?.id && String(this.currentUser.id)) || '',
      startDate: vehicule._promoDateDebut,
      endDate: vehicule._promoDateFin
    };

    if (!promotion.adminAgenceId) {
      this.errorMessage = 'Impossible de trouver l\'adminAgenceId pour la promotion.';
      return;
    }

    this.promotionService.savePromotion(String(vehicule.id), promotion).subscribe({
      next: (response) => {
        // Map backend response to expected structure
        const mappedPromotion = {
          ...response,
          vehiculeId: (response as any).vehicule && (response as any).vehicule.id ? (response as any).vehicule.id : response.vehiculeId,
        };
        this.successMessage = 'Promotion enregistrée avec succès!';
        this.errorMessage = null;

        // Update the vehicule with the new promotion data
        this.promotionService.attachPromotionToVehicule(vehicule, mappedPromotion);
        // Also update the vehicle in the list (if needed)
        const idx = this.vehicules.findIndex(v => v.id === vehicule.id);
        if (idx !== -1) {
          this.vehicules[idx] = { ...vehicule };
        }
        this.cdr.detectChanges();
        this.closePromotionModal();
      },
      error: (error) => {
        console.error('Error saving promotion:', error);
        this.errorMessage = error.status === 404
          ? "La promotion n'est pas disponible pour ce véhicule."
          : 'Erreur lors de l\'enregistrement de la promotion';
        this.successMessage = null;
      }
    });
  }

  deleteVehicule(id: string): void {
    if (!id) return;

    if (confirm('Êtes-vous sûr de vouloir supprimer ce véhicule ?')) {
      this.vehiculeService.deleteVehicule(id).subscribe({
        next: () => {
          this.successMessage = 'Véhicule supprimé avec succès';
          this.loadVehicules();
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error deleting vehicle:', error);
          this.errorMessage = 'Erreur lors de la suppression du véhicule';
        }
      });
    }
  }

  toString(value: any): string {
    return String(value);
  }

  getNom(obj: any): string {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    if (typeof obj === 'object' && obj.nom) return obj.nom;
    return '';
  }

  applyFilters(): void {
    console.log('Applying filters:', {
        agence: this.selectedAgenceId,
        marque: this.selectedMarque,
        modele: this.selectedModele,
        matricule: this.searchMatricule
    });

    if (this.selectedAgenceId && this.selectedAgenceId !== this.currentAgenceId) {
        // If agency filter changed, reload vehicles from server
        this.currentAgenceId = this.selectedAgenceId;
        this.loadVehicules();
        return;
    }

    // Apply other filters locally
    let filtered = this.vehicules;
    
    if (this.selectedMarque) {
        filtered = filtered.filter(v => this.getNom(v.marque) === this.selectedMarque);
    }
    
    if (this.selectedModele) {
        filtered = filtered.filter(v => this.getNom(v.modele) === this.selectedModele);
    }
    
    if (this.searchMatricule) {
        const search = this.searchMatricule.toLowerCase();
        filtered = filtered.filter(v => v.matricule && v.matricule.toLowerCase().includes(search));
    }
    
    this.filteredVehiculesList = filtered;
    console.log('Filtered vehicles:', this.filteredVehiculesList);
  }

  get filteredVehicules(): Vehicule[] {
    return this.filteredVehiculesList.length > 0 || this.searchText || this.selectedAgenceId ? this.filteredVehiculesList : this.vehicules;
  }

  // Helper to clean the promotion payload
  private cleanPromotionPayload(payload: any) {
    const allowed = [
      'pourcentage',
      'disponibilite',
      'status',
      'vehiculeId',
      'adminAgenceId',
      'startDate',
      'endDate'
    ];
    const cleaned: any = {};
    for (const key of allowed) {
      if (payload[key] !== undefined) cleaned[key] = payload[key];
    }
    return cleaned;
  }

  addPromotion(): void {
    if (!this.promotionModalVehicule) return;
    let payload = {
      ...this.newPromotion,
      vehiculeId: this.promotionModalVehicule.id,
      adminAgenceId: this.currentUser?.id || ''
    };
    // Convert to ISO string if present and not empty
    if (payload.startDate) payload.startDate = new Date(payload.startDate).toISOString();
    if (payload.endDate) payload.endDate = new Date(payload.endDate).toISOString();
    // Clean the payload
    payload = this.cleanPromotionPayload(payload);
    this.promotionService.savePromotion(this.promotionModalVehicule.id, payload).subscribe({
      next: (promo) => {
        this.promotionList.push(promo);
        this.showAddPromotionForm = false;
        this.newPromotion = { pourcentage: null, disponibilite: true, status: 'actif', startDate: '', endDate: '' };
        this.successMessage = 'Promotion ajoutée avec succès';
      },
      error: () => {
        this.successMessage = 'Erreur lors de l\'ajout de la promotion';
      }
    });
  }

  editPromotion(promo: any): void {
    this.editingPromotion = { ...promo };
    this.showAddPromotionForm = true;
    this.newPromotion = { ...promo };
  }

  saveEditPromotion(): void {
    if (!this.promotionModalVehicule || !this.editingPromotion) return;
    let payload = {
      ...this.newPromotion,
      vehiculeId: this.promotionModalVehicule.id,
      adminAgenceId: this.currentUser?.id || ''
    };
    // Remove empty string dates
    if (!payload.startDate) delete payload.startDate;
    if (!payload.endDate) delete payload.endDate;
    // Convert to ISO string if present
    if (payload.startDate) payload.startDate = new Date(payload.startDate).toISOString();
    if (payload.endDate) payload.endDate = new Date(payload.endDate).toISOString();
    // Clean the payload
    payload = this.cleanPromotionPayload(payload);
    this.promotionService.updatePromotion(this.editingPromotion.id, payload).subscribe({
      next: (updatedPromo) => {
        const idx = this.promotionList.findIndex(p => p.id === updatedPromo.id);
        if (idx !== -1) this.promotionList[idx] = updatedPromo;
        this.showAddPromotionForm = false;
        this.editingPromotion = null;
        this.newPromotion = { pourcentage: null, disponibilite: true, status: 'actif', startDate: '', endDate: '' };
        this.successMessage = 'Promotion modifiée avec succès';
      },
      error: () => {
        this.successMessage = 'Erreur lors de la modification de la promotion';
      }
    });
  }

  deletePromotion(promo: any): void {
    if (!this.promotionModalVehicule) return;
    this.promotionService.deletePromotion(promo.id).subscribe({
      next: () => {
        this.promotionList = this.promotionList.filter(p => p.id !== promo.id);
        this.successMessage = 'Promotion supprimée avec succès';
      },
      error: () => {
        this.successMessage = 'Erreur lors de la suppression de la promotion';
      }
    });
  }

  getDisplayName(value: any): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value.nom) return value.nom;
    return '';
  }

  onMarqueChange(): void {
    console.log('onMarqueChange triggered. selectedMarque:', this.selectedMarque);
    this.selectedModele = ''; // Reset selected modele when marque changes
    if (this.selectedMarque) {
      const selectedMarqueObj = this.marques.find(m => this.getNom(m) === this.selectedMarque);
      console.log('Selected Marque Object:', selectedMarqueObj);
      if (selectedMarqueObj) {
        // Directly use selectedMarqueObj.id as a number for comparison
        const selectedMarqueIdNum = Number(selectedMarqueObj.id);
        console.log('Marque ID for filtering (as number):', selectedMarqueIdNum);
        this.filteredModeles = this.modeles.filter(modele => {
          // Ensure both values are compared as numbers to avoid NaN issues
          const modeleMarqueIdNum = Number(modele.marqueId);
          console.log(`Comparing Model ID: ${modeleMarqueIdNum} (Type: ${typeof modeleMarqueIdNum}) with Selected Marque ID: ${selectedMarqueIdNum} (Type: ${typeof selectedMarqueIdNum})`);
          return modeleMarqueIdNum === selectedMarqueIdNum;
        });
      } else {
        this.filteredModeles = [];
      }
    } else {
      this.filteredModeles = this.modeles; // Show all models if no marque is selected
    }
    console.log('Filtered Models:', this.filteredModeles);
  }

  resetFilters(): void {
    this.selectedAgenceId = '';
    this.selectedMarque = '';
    this.selectedModele = '';
    this.searchMatricule = '';
    this.filteredModeles = this.modeles;
    this.applyFilters();
  }

  onVehicleAdded(vehicle: Vehicule): void {
    // Log the activity
    const title = 'Nouveau véhicule ajouté';
    const description = `${vehicle.marque} ${vehicle.modele} (${vehicle.matricule}) a été ajouté à l'agence.`;
    
    this.activityService.logVehicle(
      title,
      description,
      this.authService.getAgenceId() || '',
      vehicle.id,
      'added'
    ).subscribe({
      next: () => console.log('Vehicle activity logged successfully'),
      error: (err) => console.error('Error logging vehicle activity:', err)
    });

    this.loadVehicules();
  }

  onVehicleUpdated(vehicle: Vehicule): void {
    // Log the activity
    const title = 'Véhicule mis à jour';
    const description = `Les informations du véhicule ${vehicle.marque} ${vehicle.modele} (${vehicle.matricule}) ont été mises à jour.`;
    
    this.activityService.logVehicle(
      title,
      description,
      this.authService.getAgenceId() || '',
      vehicle.id,
      'updated'
    ).subscribe({
      next: () => console.log('Vehicle update activity logged successfully'),
      error: (err) => console.error('Error logging vehicle update activity:', err)
    });

    this.loadVehicules();
  }

  onVehicleDeleted(vehicle: Vehicule): void {
    // Log the activity
    const title = 'Véhicule supprimé';
    const description = `Le véhicule ${vehicle.marque} ${vehicle.modele} (${vehicle.matricule}) a été supprimé de l'agence.`;
    
    this.activityService.logVehicle(
      title,
      description,
      this.authService.getAgenceId() || '',
      vehicle.id,
      'deleted'
    ).subscribe({
      next: () => console.log('Vehicle deletion activity logged successfully'),
      error: (err) => console.error('Error logging vehicle deletion activity:', err)
    });

    this.loadVehicules();
  }
}