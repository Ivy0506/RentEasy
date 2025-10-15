import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { VehiculeService } from '../../../services/vehiculeService/vehicule.service';
import { Vehicule } from '../../../models/vehicule';
import { CategorieService } from '../../../services/categorieService/categorie.service';
import { AgenceService } from '../../../services/agenceService/agence.service';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../services/authService/auth.service';
import { Agence } from '../../../models/agence';
import { Option } from '../../../models/option';
import { Payment } from '../../../models/payment.model';
import { Reservation } from '../../../models/reservation';
import { Review } from '../../../models/review';
import { HttpErrorResponse } from '@angular/common/http';
import type { Modele } from '../../../models/modele';
import { MarqueService, Marque } from '../../../services/marqueService/marque.service';
import { ModeleService } from '../../../services/modeleService/modele.service';
import { User } from '../../../models/user';
import { PromotionService, type Promotion } from '../../../services/promotionService/promotion.service';

interface Category {
  id: string | number;
  nom: string;
}

interface Couleur {
  id: string;
  nom: string;
}

// Custom validator for vehicle doors
function vehicleDoorsValidator(categories: { id: string | number, nom: string }[]) {
  return (control: AbstractControl): ValidationErrors | null => {
    const form = control.parent;
    if (!form) return null;
    const categoryId = form.get('categorieId')?.value;
    const doors = control.value;

    if (categoryId === null || categoryId === undefined || doors === null || doors === undefined) {
      return null; // Don't validate if values are missing
    }

    // Find the category name based on the ID
    const selectedCategory = categories.find(cat => String(cat.id) === String(categoryId));
    const categoryName = selectedCategory?.nom || '';

    if (categoryName.toLowerCase().includes('moto')) {
      if (doors > 1) {
        return { tooManyDoors: { message: 'Une moto ne peut pas avoir plus d\'une porte' } };
      }
      if (doors < 0) {
         // Although min(0) validator exists, keep this for robustness
        return { invalidDoors: { message: 'Le nombre de portes ne peut pas être négatif' } };
      }
    } else { // Assume other categories are cars or similar
      if (doors < 2) {
        return { notEnoughDoors: { message: 'Ce type de véhicule doit avoir au moins 2 portes' } };
      }
    }
    return null;
  };
}

@Component({
  selector: 'app-vehicule-form',
  templateUrl: './vehicule-form.component.html',
  styleUrls: ['./vehicule-form.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
})
export class VehiculeFormComponent implements OnInit, OnChanges {
  @Input() vehicule: Vehicule | null = null;
  @Input() marques: Marque[] = [];
  @Input() modeles: Modele[] = [];
  @Input() categories: Category[] = [];
  @Input() couleurs: string[] = [
    'Noir', 'Blanc', 'Gris', 'Rouge', 'Bleu', 'Vert',
    'Jaune', 'Orange', 'Marron', 'Beige', 'Argent', 'Or'
  ];
  @Input() vehicules: Vehicule[] = [];
  @Output() close = new EventEmitter<{ saved: boolean; vehicule?: Vehicule }>();
  @Output() saved = new EventEmitter<Vehicule>();
  @Output() error = new EventEmitter<any>();

  vehiculeForm!: FormGroup;
  promotionForm!: FormGroup;
  isEditMode: boolean = false;
  loading: boolean = false;
  success: string | null = null;
  currentYear: number = new Date().getFullYear();
  filteredModels: Modele[] = [];
  agencies: Agence[] = [];
  currentUser: User | null = null;
  isSuperAdmin: boolean = false;
  isAdminAgence: boolean = false;
  showPromotionForm: boolean = false;
  currentPromotion: any = null;

  // Image handling
  selectedImage: File | null = null;
  selectedImagePreview: string | null = null;
  maxFileSize = 5 * 1024 * 1024; // 5MB

  canSelectAgence = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private vehiculeService: VehiculeService,
    private categorieService: CategorieService,
    private agenceService: AgenceService,
    private authService: AuthService,
    private marqueService: MarqueService,
    private modeleService: ModeleService,
    private promotionService: PromotionService
  ) {
    this.initForm();
    this.initPromotionForm();
  }

  private initForm(): void {
    console.log('Initializing vehicle form');
    this.vehiculeForm = this.fb.group({
      matricule: ['', [Validators.required]],
      marqueId: [null, [Validators.required]],
      modeleId: [null, [Validators.required]],
      categorieId: [null, [Validators.required]],
      agenceId: ['', [Validators.required]],
      couleur: ['', [Validators.required]],
      annee: [new Date().getFullYear(), [Validators.required, Validators.min(1900), Validators.max(new Date().getFullYear())]],
      tarifJournalier: [0, [Validators.required, Validators.min(0)]],
      carburant: ['', [Validators.required]],
      transmission: ['', [Validators.required]],
      nombrePlaces: [5, [Validators.required, Validators.min(1)]],
      nombrePortes: [4, [Validators.required, Validators.min(0), vehicleDoorsValidator(this.categories)]],
      description: [''],
      disponible: [true],
      kilometrage: [0],
      climatisation: [false],
      gps: [false],
      bluetooth: [false]
    });

    // For admin_agence users, set their agency ID
    if (this.isAdminAgence && this.currentUser?.agenceId) {
      this.vehiculeForm.patchValue({
        agenceId: this.currentUser.agenceId
      });
    }

    this.vehiculeForm.markAsPristine();
    this.vehiculeForm.markAsUntouched();
  }

  private initPromotionForm(): void {
    this.promotionForm = this.fb.group({
      reduction: ['', [Validators.required, Validators.min(0), Validators.max(100)]],
      dateDebut: [''],
      dateFin: ['']
    });
  }

  ngOnInit(): void {
    console.log('VehiculeFormComponent initialized');

    // Always fetch the current user from the backend
    this.authService.getCurrentUser().subscribe({
      next: (user: any) => {
        console.log('Fetched user from backend:', user);
        if (user && user.role) {
          console.log('User role from backend:', user.role, '| Type:', typeof user.role);
        } else {
          console.warn('User object missing role property:', user);
        }
        this.currentUser = user;
        this.isSuperAdmin = user.role && user.role.toUpperCase() === 'SUPER_ADMIN';
        this.isAdminAgence = user.role && user.role.toUpperCase() === 'ADMIN_AGENCE';
        this.canSelectAgence = this.isSuperAdmin;
        // Now load agencies based on role
        this.loadAgencies();
        // For admin_agence, set agenceId in the form as soon as user is loaded
        if (this.isAdminAgence && user.agenceId) {
          this.vehiculeForm.patchValue({ agenceId: user.agenceId });
          console.log('Patched agenceId on user load:', user.agenceId);
        }
      },
      error: (err) => {
        console.error('Error fetching current user:', err);
        this.error.emit(err);
        this.loadAgencies();
      }
    });

    // Always load dependencies that don't depend on user role
    this.loadMarques();
    this.loadModeles();
    this.loadCategories();

    // Re-validate nombrePortes when categorieId changes
    this.vehiculeForm.get('categorieId')?.valueChanges.subscribe(() => {
      this.vehiculeForm.get('nombrePortes')?.updateValueAndValidity();
    });

    // Listen for marqueId changes to filter models
    this.vehiculeForm.get('marqueId')?.valueChanges.subscribe(marqueId => {
      this.filterModelsByMarque(marqueId);
    });

    // Debug: log agenceId changes
    this.vehiculeForm.get('agenceId')?.valueChanges.subscribe(val => {
      console.log('agenceId changed:', val);
    });

    // Debug: log form status and errors after init
    setTimeout(() => {
      console.log('Form status after init:', this.vehiculeForm.status);
      console.log('Form errors after init:', this.getFormValidationErrors());
      console.log('Form value after init:', this.vehiculeForm.value);
    }, 0);

    // Apply existing vehicle data if in edit mode
    if (this.vehicule) {
      this.isEditMode = true;
      this.updateFormWithVehicule();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['vehicule'] && this.vehicule) {
      this.isEditMode = true;
      this.updateFormWithVehicule();
    }
    if (changes['categories'] && this.categories.length > 0) {
      // Re-initialize form to apply validator with updated categories
      this.initForm();
      if (this.vehicule) {
        this.updateFormWithVehicule();
      }
    }
  }

  private loadAgencies(): void {
    console.log('Loading agencies. isSuperAdmin:', this.isSuperAdmin, 'isAdminAgence:', this.isAdminAgence);

    if (this.isAdminAgence && this.currentUser?.agenceId) {
      // For admin_agence, only load their specific agency
      this.agenceService.getAgence(this.currentUser.agenceId).subscribe({
        next: (response: any) => {
          this.agencies = [response?.data || response]; // API might return data directly or nested
          console.log('Loaded specific agency:', this.agencies);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error loading specific agency:', error);
          this.agencies = this.createFallbackAgency();
        }
      });
    } else if (this.isSuperAdmin) {
      // For super_admin, load all agencies
      this.agenceService.getAllAgences().subscribe({
        next: (response: any) => {
          this.agencies = Array.isArray(response) ? response : (response?.data || []);
          console.log('Loaded all agencies:', this.agencies);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error loading all agencies:', error);
          this.agencies = this.createFallbackAgency();
        }
      });
    } else {
      // Client or other roles, no agencies to load or select
      this.agencies = [];
      console.log('No agencies loaded for this role.');
    }
  }

  private createFallbackAgency(): Agence[] {
    console.warn('Creating fallback agencies.');
    return [
      {
        id: '1',
        nom: 'Agence Centrale',
        email: 'centrale@example.com',
        telephone: '12345678',
        adresse: '123 Rue Principale',
        ville: 'Tunis',
        pays: 'Tunisie',
        codePostal: '1000',
        horairesOuverture: '09:00',
        horairesFermeture: '18:00',
        vehiculesCount: 0,
        clientsCount: 0,
        reservationsCount: 0,
        actif: true
      },
      {
        id: '2',
        nom: 'Agence Sousse',
        email: 'sousse@example.com',
        telephone: '73123456',
        adresse: '456 Avenue de la Révolution',
        ville: 'Sousse',
        pays: 'Tunisie',
        codePostal: '4000',
        horairesOuverture: '08:00',
        horairesFermeture: '17:00',
        vehiculesCount: 0,
        clientsCount: 0,
        reservationsCount: 0,
        actif: true
      },
    ];
  }

  onMarqueChange(): void {
    const selectedMarqueId = this.vehiculeForm.get('marqueId')?.value;
    console.log('onMarqueChange triggered. selectedMarqueId:', selectedMarqueId);
    this.vehiculeForm.get('modeleId')?.patchValue(null); // Reset selected modele
    this.filterModelsByMarque(selectedMarqueId);
  }

  private filterModelsByMarque(marqueId: number | string): void {
    console.log('Filtering models by marqueId:', marqueId);
    if (marqueId) {
      // Ensure both are treated as numbers for comparison
      const filterMarqueIdNum = Number(marqueId);
      this.filteredModels = this.modeles.filter(
        (model) => Number(model.marqueId) === filterMarqueIdNum
      );
      console.log('Filtered Models:', this.filteredModels);
    } else {
      this.filteredModels = [];
      console.log('No marqueId selected, filteredModels reset.');
    }
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      if (file.size > this.maxFileSize) {
        alert('La taille de l\'image dépasse la limite de 5MB.');
        input.value = ''; // Clear the input
        this.selectedImage = null;
        this.selectedImagePreview = null;
        return;
      }

      this.selectedImage = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.selectedImagePreview = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  clearSelectedImage(): void {
    this.selectedImage = null;
    this.selectedImagePreview = null;
    const fileInput = document.getElementById('imageUpload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  onSubmit(): void {
    this.loading = true;
    this.success = null;
    this.error.emit(null);

    if (this.vehiculeForm.invalid) {
      console.error('Form is invalid', this.vehiculeForm.value);
      this.error.emit('Veuillez remplir tous les champs requis et corriger les erreurs.');
      this.markFormGroupTouched(this.vehiculeForm);
      this.loading = false;
      return;
    }

    const formData = this.vehiculeForm.value;
    const vehiculeData = this.prepareVehicleData(formData);

    // Explicitly set the agenceId for ADMIN_AGENCE role if it's not already set in the form
    if (this.isAdminAgence && this.currentUser?.agenceId && !vehiculeData.agenceId) {
      vehiculeData.agenceId = this.currentUser.agenceId;
    }

    // Handle image upload separately if a new image is selected
    if (this.selectedImage) {
      this.vehiculeService.uploadImage(this.selectedImage).subscribe({
        next: (uploadResponse) => {
          vehiculeData.imagePath = uploadResponse; // Assuming backend returns filePath directly
          this.saveOrUpdateVehicule(vehiculeData);
        },
        error: (uploadError) => {
          console.error('Error uploading image:', uploadError);
          this.error.emit('Erreur lors du téléchargement de l\'image.');
          this.loading = false;
        }
      });
    } else {
      this.saveOrUpdateVehicule(vehiculeData);
    }
  }

  private saveOrUpdateVehicule(vehiculeData: any): void {
    const saveObservable = this.isEditMode
      ? this.vehiculeService.updateVehicule(this.vehicule!.id, vehiculeData)
      : this.vehiculeService.createVehicule(vehiculeData);

    saveObservable.subscribe({
      next: (response) => {
        this.success = `Véhicule ${this.isEditMode ? 'modifié' : 'ajouté'} avec succès!`;
        this.loading = false;
        this.close.emit({ saved: true, vehicule: response });
        // Optionally reload vehicles in the parent component if necessary
        this.router.navigate(['/vehicules']);
      },
      error: (error: HttpErrorResponse) => {
        console.error(`Error ${this.isEditMode ? 'updating' : 'adding'} vehicule:`, error);
        let errorMessage = `Erreur lors ${this.isEditMode ? 'de la modification' : 'de l\'ajout'} du véhicule.`;
        if (error.status === 400 && error.error?.errors) {
          errorMessage += '\n' + Object.values(error.error.errors).join('\n');
        } else if (error.error?.message) {
          errorMessage += '\n' + error.error.message;
        }
        this.error.emit(errorMessage);
        this.loading = false;
      }
    });
  }

  onCancel(): void {
    this.close.emit({ saved: false });
  }

  loadMarques(): void {
    this.marqueService.getMarques().subscribe({
      next: (data: Marque[]) => {
        this.marques = data || [];
        console.log('Loaded marques:', this.marques);
        // Set initial filtered models if a marque is already selected (e.g., in edit mode)
        if (this.vehiculeForm.get('marqueId')?.value) {
          this.filterModelsByMarque(this.vehiculeForm.get('marqueId')?.value);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error("Error loading marques:", error);
        this.error.emit("Erreur lors du chargement des marques");
        // Fallback Marques
        this.marques = [
          { id: 1, nom: 'Renault' },
          { id: 2, nom: 'Peugeot' },
          { id: 3, nom: 'Citroën' },
          { id: 4, nom: 'Toyota' },
          { id: 5, nom: 'BMW' },
          { id: 6, nom: 'Mercedes-Benz' },
          { id: 7, nom: 'Volkswagen' },
          { id: 8, nom: 'Audi' },
          { id: 9, nom: 'Hyundai' },
          { id: 10, nom: 'Ford' }
        ];
        if (this.vehiculeForm.get('marqueId')?.value) {
          this.filterModelsByMarque(this.vehiculeForm.get('marqueId')?.value);
        }
      }
    });
  }

  loadModeles(): void {
    this.modeleService.getAllModeles().subscribe({
      next: (modeles: Modele[]) => {
        this.modeles = modeles || [];
        console.log('Loaded modeles:', this.modeles);
        // Set initial filtered models if a marque is already selected (e.g., in edit mode)
        if (this.vehiculeForm.get('marqueId')?.value) {
          this.filterModelsByMarque(this.vehiculeForm.get('marqueId')?.value);
        } else {
          this.filteredModels = this.modeles; // Show all models if no marque selected initially
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading modeles:', error);
        this.error.emit("Erreur lors du chargement des modèles");
        // Fallback Models - Ensure marqueId is number
        this.modeles = [
          { id: 'clio', nom: 'Clio', marqueId: 1 },
          { id: 'megane', nom: 'Megane', marqueId: 1 },
          { id: 'captur', nom: 'Captur', marqueId: 1 },
          { id: '208', nom: '208', marqueId: 2 },
          { id: '308', nom: '308', marqueId: 2 },
          { id: '3008', nom: '3008', marqueId: 2 },
          { id: 'c3', nom: 'C3', marqueId: 3 },
          { id: 'c4', nom: 'C4', marqueId: 3 },
          { id: 'berlingo', nom: 'Berlingo', marqueId: 3 },
          { id: 'yaris', nom: 'Yaris', marqueId: 4 },
          { id: 'corolla', nom: 'Corolla', marqueId: 4 },
          { id: 'rav4', nom: 'RAV4', marqueId: 4 },
          { id: 'serie1', nom: 'Série 1', marqueId: 5 },
          { id: 'serie3', nom: 'Série 3', marqueId: 5 },
          { id: 'x5', nom: 'X5', marqueId: 5 },
          { id: 'classeA', nom: 'Classe A', marqueId: 6 },
          { id: 'classeC', nom: 'Classe C', marqueId: 6 },
          { id: 'gla', nom: 'GLA', marqueId: 6 },
          { id: 'golf', nom: 'Golf', marqueId: 7 },
          { id: 'polo', nom: 'Polo', marqueId: 7 },
          { id: 'tiguan', nom: 'Tiguan', marqueId: 7 },
          { id: 'a3', nom: 'A3', marqueId: 8 },
          { id: 'a4', nom: 'A4', marqueId: 8 },
          { id: 'q5', nom: 'Q5', marqueId: 8 },
        ];
        // Ensure filteredModels is updated with fallback data
        if (this.vehiculeForm.get('marqueId')?.value) {
          this.filterModelsByMarque(this.vehiculeForm.get('marqueId')?.value);
        } else {
          this.filteredModels = this.modeles; // Show all models if no marque selected initially
        }
      }
    });
  }

  loadCategories(): void {
    this.categorieService.getAllCategories().subscribe({
      next: (response: any) => {
        this.categories = Array.isArray(response) ? response : (response?.data || []);
        console.log('Loaded categories:', this.categories);
        // Re-initialize form to apply validator with updated categories after they are loaded
        this.initForm();
        if (this.vehicule) {
          this.updateFormWithVehicule();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading categories:', error);
        this.error.emit('Erreur lors du chargement des catégories');
        this.categories = this.createFallbackCategories();
        // Re-initialize form to apply validator with fallback categories
        this.initForm();
        if (this.vehicule) {
          this.updateFormWithVehicule();
        }
      }
    });
  }

  private createFallbackCategories(): Category[] {
    console.warn('Creating fallback categories.');
    return [
      { id: '1', nom: 'Citadine' },
      { id: '2', nom: 'Compacte' },
      { id: '3', nom: 'Berline' },
      { id: '4', nom: 'SUV' },
      { id: '5', nom: 'Utilitaire' },
      { id: '6', nom: 'Luxe' },
      { id: '7', nom: 'Sportive' },
      { id: '8', nom: 'Moto' }
    ];
  }

  private updateFormWithVehicule(): void {
    if (this.vehicule) {
      console.log('Updating form with vehicle data:', this.vehicule);
      this.isEditMode = true;
      // Ensure image path is correctly set for preview
      if (this.vehicule.imageUrl) {
        this.selectedImagePreview = this.vehicule.imageUrl;
      }
      // Patch values, ensuring IDs are numbers if needed for form controls
      this.vehiculeForm.patchValue({
        matricule: this.vehicule.matricule,
        marqueId: this.vehicule.marqueId,
        modeleId: this.vehicule.modeleId,
        categorieId: this.vehicule.categorieId,
        agenceId: this.vehicule.agenceId,
        couleur: this.vehicule.couleur,
        annee: this.vehicule.annee,
        tarifJournalier: this.vehicule.tarifJournalier,
        carburant: this.vehicule.carburant,
        transmission: this.vehicule.transmission,
        nombrePlaces: this.vehicule.nombrePlaces,
        nombrePortes: this.vehicule.nombrePortes,
        description: this.vehicule.description,
        disponible: this.vehicule.disponible,
        kilometrage: this.vehicule.kilometrage,
        climatisation: this.vehicule.climatisation,
        gps: this.vehicule.gps,
        bluetooth: this.vehicule.bluetooth
      });

      // Manually trigger model filtering after marqueId is patched
      this.filterModelsByMarque(this.vehiculeForm.get('marqueId')?.value);

      console.log('Form patched with vehicle data.');
      console.log('Form value after patch:', this.vehiculeForm.value);
      console.log('Form status after patch:', this.vehiculeForm.status);
    }
  }

  // Helper to get nested object display name
  getDisplayName(obj: any): string {
    if (obj && typeof obj === 'object' && obj.nom) {
      return obj.nom;
    } else if (typeof obj === 'string') {
      return obj;
    }
    return '';
  }

  private makeDiagnosticRequest(vehicule: any): void {
    // This method can be used for any diagnostic calls if needed
    console.log('Diagnostic Request for vehicle:', vehicule);
  }

  // Helper to check for valid UUID (if needed for IDs coming from backend)
  private isValidUUID = (uuid: string) => {
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[4][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;
    return uuidRegex.test(uuid);
  };

  togglePromotionForm(): void {
    this.showPromotionForm = !this.showPromotionForm;
    if (this.showPromotionForm) {
      this.loadCurrentPromotion();
    }
  }

  loadCurrentPromotion(): void {
    if (this.vehicule?.id) {
      this.promotionService.getAllPromotionsForVehicule(this.vehicule.id).subscribe({
        next: (promotions) => {
          // Assuming only one active promotion for a vehicle at a time, or take the first one.
          this.currentPromotion = promotions.find(p => p.status === 'actif') || null;
          if (this.currentPromotion) {
            // Patch promotion form with existing data
            this.promotionForm.patchValue({
              reduction: this.currentPromotion.pourcentage,
              dateDebut: this.currentPromotion.startDate ? new Date(this.currentPromotion.startDate).toISOString().substring(0, 10) : '',
              dateFin: this.currentPromotion.endDate ? new Date(this.currentPromotion.endDate).toISOString().substring(0, 10) : '',
            });
          }
        },
        error: (err) => {
          console.error('Error loading promotion:', err);
          this.currentPromotion = null;
        }
      });
    }
  }

  onSubmitPromotion(): void {
    if (this.promotionForm.invalid || !this.vehicule?.id) {
      this.error.emit('Veuillez remplir tous les champs de promotion requis.');
      this.markFormGroupTouched(this.promotionForm);
      return;
    }

    const promoData = this.promotionForm.value;
    const promotionPayload: Partial<Promotion> = {
      pourcentage: promoData.reduction,
      disponibilite: true,
      status: 'actif',
      vehiculeId: Number(this.vehicule.id), // Ensure vehiculeId is number
      adminAgenceId: this.currentUser?.id, // Assuming current user ID is adminAgenceId
      startDate: promoData.dateDebut ? new Date(promoData.dateDebut).toISOString() : undefined,
      endDate: promoData.dateFin ? new Date(promoData.dateFin).toISOString() : undefined,
    };

    if (this.currentPromotion) {
      // Update existing promotion
      this.promotionService.updatePromotion(this.currentPromotion.id, promotionPayload).subscribe({
        next: (response) => {
          this.success = 'Promotion mise à jour avec succès!';
          this.currentPromotion = response;
          this.loadCurrentPromotion(); // Refresh to ensure UI consistency
        },
        error: (err) => {
          console.error('Error updating promotion:', err);
          this.error.emit('Erreur lors de la mise à jour de la promotion.');
        }
      });
    } else {
      // Add new promotion
      this.promotionService.savePromotion(this.vehicule.id, promotionPayload).subscribe({
        next: (response) => {
          this.success = 'Promotion ajoutée avec succès!';
          this.currentPromotion = response;
          this.loadCurrentPromotion(); // Refresh to ensure UI consistency
        },
        error: (err) => {
          console.error('Error adding promotion:', err);
          this.error.emit('Erreur lors de l\'ajout de la promotion.');
        }
      });
    }
  }

  removePromotion(): void {
    if (!this.currentPromotion?.id || !this.vehicule?.id) {
      this.error.emit('Aucune promotion à supprimer.');
      return;
    }

    if (confirm('Êtes-vous sûr de vouloir supprimer cette promotion ?')) {
      this.promotionService.deletePromotion(this.currentPromotion.id).subscribe({
        next: () => {
          this.success = 'Promotion supprimée avec succès!';
          this.currentPromotion = null;
          this.promotionForm.reset();
          this.promotionForm.patchValue({ reduction: '', dateDebut: '', dateFin: '' });
        },
        error: (err) => {
          console.error('Error deleting promotion:', err);
          this.error.emit('Erreur lors de la suppression de la promotion.');
        }
      });
    }
  }

  public getFormValidationErrors(): string[] {
    const errors: string[] = [];
    Object.keys(this.vehiculeForm.controls).forEach(key => {
      const controlErrors: ValidationErrors | null | undefined = this.vehiculeForm.get(key)?.errors;
      if (controlErrors) {
        Object.keys(controlErrors).forEach(keyError => {
          let errorMessage = `Champ ${key}: `;
          switch (keyError) {
            case 'required':
              errorMessage += 'est requis.';
              break;
            case 'min':
              errorMessage += `doit être au minimum ${controlErrors[keyError].min}.`;
              break;
            case 'max':
              errorMessage += `doit être au maximum ${controlErrors[keyError].max}.`;
              break;
            case 'tooManyDoors':
            case 'notEnoughDoors':
            case 'invalidDoors':
              errorMessage += controlErrors[keyError].message;
              break;
            default:
              errorMessage += `erreur de validation ${keyError}.`;
              break;
          }
          errors.push(errorMessage);
        });
      }
    });
    return errors;
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(field => {
      const control = formGroup.get(field);
      control?.markAsTouched({ onlySelf: true });
    });
  }

  private prepareVehicleData(formData: any): any {
    const dataToSend = { ...formData };

    // Ensure IDs are numbers where expected by backend for consistency
    dataToSend.marqueId = Number(formData.marqueId);
    dataToSend.modeleId = String(formData.modeleId); // Modele ID can be string (e.g. "clio")
    dataToSend.categorieId = String(formData.categorieId); // Ensure categories are strings for backend
    dataToSend.agenceId = String(formData.agenceId); // Assuming agency IDs are strings

    // Remove properties that are not part of the backend model or need transformation
    delete dataToSend.imagePath; // Will be added separately after upload

    return dataToSend;
  }
}
