import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/authService/auth.service';
import { AgenceService } from '../../services/agenceService/agence.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ListResponseModel } from '../../models/list-response-model';
import { Agence } from '../../models/agence';
import { UserService } from '../../services/userService/user.service';
import { User } from '../../models/user';
import { Admin } from '../../models/admin';

@Component({
    selector: 'app-admin-agences',
    standalone: true,
    imports: [RouterModule, CommonModule, FormsModule, ReactiveFormsModule],
    templateUrl: './admin-agences.component.html',
    styleUrls: ['./admin-agences.component.scss']
})
export class AdminAgencesComponent implements OnInit {
    adminForm: FormGroup;
    agences: Agence[] = [];
    adminAgences: Admin[] = [];
    loading = false;
    successMessage: string | null = null;
    errorMessage: string | null = null;
    showModal = false;
    isEditing = false;
    selectedAdmin: Admin | null = null;
    selectedAgence: Agence | null = null;
    isLoading = false;
    totalAgencies = 0;
    users: User[] = [];

    constructor(
        private formBuilder: FormBuilder,
        private authService: AuthService,
        private agenceService: AgenceService,
        private userService: UserService
    ) {
        this.adminForm = this.formBuilder.group({
            prenom: ['', [Validators.required, Validators.minLength(2)]],
            nom: ['', [Validators.required, Validators.minLength(2)]],
            email: ['', [Validators.required, Validators.email]],
            telephone: ['', [Validators.required]],
            adresse: ['', Validators.required],
            agenceId: [''],
            motDePasse: ['', [Validators.minLength(6)]],
            motDePasseConfirmation: ['']
        }, { validator: this.passwordMatchValidator });
    }

    ngOnInit(): void {
        this.loadAdminAgences();
        this.loadAgences();
        this.loadUsers();
    }

    loadAgences(): void {
        this.isLoading = true;
        this.agenceService.getAllAgences().subscribe({
            next: (agencies: Agence[]) => {
                console.log('Agencies loaded:', agencies);
                this.agences = agencies;
                this.totalAgencies = agencies.length;
                this.isLoading = false;
            },
            error: (error) => {
                console.error('Error loading agencies:', error);
                this.errorMessage = 'Erreur lors du chargement des agences';
                this.isLoading = false;
            }
        });
    }

    loadUsers(): void {
        this.userService.getAllUsers().subscribe({
            next: (users) => {
                this.users = users;
            },
            error: (error) => {
                console.error('Error loading users:', error);
                this.errorMessage = 'Erreur lors du chargement des utilisateurs';
            }
        });
    }

    loadAdminAgences(): void {
        console.log('Loading admin agences...');

        this.authService.getAllAdminAgences().subscribe({
            next: (data: any) => {
                console.log('Raw admin agences data:', data);
                const adminsData: Admin[] = Array.isArray(data) ? data : (data.data || []);

                // Process each admin and get their agency information
                this.adminAgences = adminsData.map(admin => {
                    if (admin.agenceId) {
                        const agence = this.agences.find(a => a.id === admin.agenceId);
                        return {
                            ...admin,
                            agence: agence ? { id: agence.id, nom: agence.nom } : undefined
                        };
                    }
                    return admin;
                });

                console.log('Final processed admin agences:', this.adminAgences);
                this.loading = false;
            },
            error: (err: HttpErrorResponse) => {
                console.error('Error loading admin agences:', err);
                this.errorMessage = 'Erreur lors du chargement des administrateurs d\'agence';
                this.loading = false;
            }
        });
    }

    assignAdmin(agenceId: string, adminId: string): void {
        this.agenceService.assignAdmin(agenceId, adminId).subscribe({
            next: () => {
                this.loadAgences();
                this.closeModal();
                this.successMessage = 'Administrateur assigné avec succès';
                this.hideMessageAfterDelay();
            },
            error: (error) => {
                console.error('Error assigning admin:', error);
                this.errorMessage = 'Erreur lors de l\'attribution de l\'administrateur';
            }
        });
    }

    removeAdmin(agenceId: string, adminId: string): void {
        if (confirm('Êtes-vous sûr de vouloir retirer cet administrateur de l\'agence ?')) {
            this.loading = true;
            this.agenceService.removeAdmin(agenceId, adminId).subscribe({
                next: () => {
                    this.successMessage = 'Administrateur retiré de l\'agence avec succès';
                    this.hideMessageAfterDelay();
                    this.loadAdminAgences();
                },
                error: (error) => {
                    console.error('Error removing admin from agency:', error);
                    this.errorMessage = 'Erreur lors du retrait de l\'administrateur de l\'agence';
                    this.loading = false;
                }
            });
        }
    }

    getAgenceName(admin: Admin): string {
        console.log('Getting agency name for admin:', admin);

        if (admin?.agence?.nom) {
            console.log('Found agency name from admin.agence:', admin.agence.nom);
            return admin.agence.nom;
        }

        if (admin?.agenceId) {
            console.log('Looking for agency by ID:', admin.agenceId);
            const agence = this.agences.find(a => a.id === admin.agenceId);
            if (agence) {
                console.log('Found agency:', agence);
                return agence.nom;
            }
        }

        return 'Non assigné';
    }

    openAddAdminModal(): void {
        this.isEditing = false;
        this.selectedAdmin = null;
        this.adminForm.reset();
        this.showModal = true;
    }

    openEditAdminModal(admin: Admin): void {
        this.isEditing = true;
        this.selectedAdmin = { ...admin };

        // Fill the form with admin data
        const formData = {
            nom: admin.nom || '',
            prenom: admin.prenom || '',
            email: admin.email || '',
            telephone: admin.telephone || '',
            adresse: admin.adresse || '',
            agenceId: admin.agenceId || ''
        };

        this.adminForm.patchValue(formData);

        // Make password fields optional when editing
        const motDePasseControl = this.adminForm.get('motDePasse');
        const motDePasseConfirmationControl = this.adminForm.get('motDePasseConfirmation');

        if (motDePasseControl && motDePasseConfirmationControl) {
            motDePasseControl.clearValidators();
            motDePasseControl.updateValueAndValidity();
            motDePasseConfirmationControl.clearValidators();
            motDePasseConfirmationControl.updateValueAndValidity();
        }

        this.showModal = true;
    }

    closeModal(): void {
        this.showModal = false;
        this.adminForm.reset();
        this.selectedAdmin = null;
    }

    onSubmit(): void {
        if (this.adminForm.invalid) {
            this.adminForm.markAllAsTouched();
            return;
        }

        this.loading = true;
        const formData = this.adminForm.value;

        // Prepare the admin data - exclude codePostal, ville, and pays fields
        const adminData = {
            nom: formData.nom?.trim(),
            prenom: formData.prenom?.trim(),
            email: formData.email?.trim().toLowerCase(),
            motDePasse: formData.motDePasse,
            telephone: formData.telephone?.trim(),
            adresse: formData.adresse?.trim(),
            role: 'admin_agence' as const
        };

        console.log('Submitting admin data:', adminData);

        if (this.isEditing && this.selectedAdmin) {
            // Update existing admin
            this.authService.updateAdminAgence(this.selectedAdmin.id, adminData).subscribe({
                next: () => {
                    this.successMessage = 'Administrateur d\'agence modifié avec succès';
                    this.hideMessageAfterDelay();
                    this.closeModal();
                    this.loadAdminAgences();
                },
                error: (error: HttpErrorResponse) => {
                    console.error('Error updating admin agence:', error);
                    this.errorMessage = 'Erreur lors de la modification de l\'administrateur';
                    this.loading = false;
                }
            });
        } else {
            // Create new admin
            this.authService.registerAdminAgence(adminData).subscribe({
                next: (response: any) => {
                    this.successMessage = 'Administrateur d\'agence créé avec succès';
                    this.hideMessageAfterDelay();
                    this.closeModal();

                    // If an agency was selected, assign the admin to it
                    if (formData.agenceId && response.id) {
                        this.assignAdmin(formData.agenceId, response.id);
                    } else {
                        this.loadAdminAgences();
                    }

                    this.loading = false;
                },
                error: (err: HttpErrorResponse) => {
                    console.error('Error creating admin agence:', err);
                    this.errorMessage = err.error?.message || 'Erreur lors de la création de l\'administrateur';
                    this.loading = false;
                }
            });
        }
    }

    deleteAdminAgence(admin: Admin): void {
        if (confirm(`Êtes-vous sûr de vouloir supprimer l'administrateur ${admin.prenom} ${admin.nom} ?`)) {
            this.loading = true;

            // If admin is assigned to an agency, remove them first
            if (admin.agenceId) {
                this.agenceService.removeAdmin(admin.agenceId, admin.id).subscribe({
                    next: () => {
                        this.authService.deleteAdminAgence(admin.id).subscribe({
                            next: () => {
                                this.successMessage = 'Administrateur d\'agence supprimé avec succès';
                                this.hideMessageAfterDelay();
                                this.loadAdminAgences();
                            },
                            error: (err: HttpErrorResponse) => {
                                console.error('Error deleting admin agence:', err);
                                this.errorMessage = 'Erreur lors de la suppression de l\'administrateur';
                                this.loading = false;
                            }
                        });
                    },
                    error: (error) => {
                        console.error('Error removing admin from agency:', error);
                        this.errorMessage = 'Erreur lors de la suppression de l\'administrateur de l\'agence';
                        this.loading = false;
                    }
                });
            } else {
                this.authService.deleteAdminAgence(admin.id).subscribe({
                    next: () => {
                        this.successMessage = 'Administrateur d\'agence supprimé avec succès';
                        this.hideMessageAfterDelay();
                        this.loadAdminAgences();
                    },
                    error: (err: HttpErrorResponse) => {
                        console.error('Error deleting admin agence:', err);
                        this.errorMessage = 'Erreur lors de la suppression de l\'administrateur';
                        this.loading = false;
                    }
                });
            }
        }
    }

    onDeleteAgence(agence: Agence): void {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette agence ?')) {
            this.agenceService.deleteAgence(agence.id!).subscribe({
                next: () => {
                    this.loadAgences();
                    this.closeModal();
                    this.successMessage = 'Agence supprimée avec succès';
                    this.hideMessageAfterDelay();
                },
                error: (error) => {
                    console.error('Error deleting agency:', error);
                    this.errorMessage = 'Erreur lors de la suppression de l\'agence';
                }
            });
        }
    }

    onEditAgence(agence: Agence): void {
        this.selectedAgence = { ...agence };
    }

    onSaveAgence(): void {
        if (!this.selectedAgence) return;

        const operation = this.selectedAgence.id
            ? this.agenceService.updateAgence(this.selectedAgence.id, this.selectedAgence)
            : this.agenceService.createAgence(this.selectedAgence);

        operation.subscribe({
            next: () => {
                this.loadAgences();
                this.selectedAgence = null;
                this.successMessage = 'Agence enregistrée avec succès';
                this.hideMessageAfterDelay();
            },
            error: (error) => {
                console.error('Error saving agency:', error);
                this.errorMessage = 'Erreur lors de l\'enregistrement de l\'agence';
            }
        });
    }

    onCancel(): void {
        this.selectedAgence = null;
    }

    private hideMessageAfterDelay(): void {
        setTimeout(() => {
            this.errorMessage = null;
            this.successMessage = null;
        }, 5000);
    }

    private passwordMatchValidator(g: FormGroup) {
        return g.get('motDePasse')?.value === g.get('motDePasseConfirmation')?.value
            ? null : { passwordMismatch: true };
    }
} 