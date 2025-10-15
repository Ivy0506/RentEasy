import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgenceService } from '../../../services/agenceService/agence.service';
import { AuthService } from '../../../services/authService/auth.service';
import { Agence } from '../../../models/agence';

@Component({
    selector: 'app-agence-form',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './agence-form.component.html',
    styleUrl: './agence-form.component.scss'
})
export class AgenceFormComponent implements OnInit {
    @Input() agence: any = null;
    @Output() close = new EventEmitter<{ saved: boolean, agence?: any }>();

    agenceForm!: FormGroup;
    loading = false;
    error = '';
    availableAdmins: any[] = [];
    imagePreview: string | ArrayBuffer | null = null;
    selectedImage: File | null = null;

    constructor(
        private fb: FormBuilder,
        private agenceService: AgenceService,
        private authService: AuthService
    ) { }

    ngOnInit(): void {
        this.initForm();
        this.fetchAvailableAdmins();
    }

    initForm(): void {
        this.agenceForm = this.fb.group({
            id: [this.agence?.id || null],
            nom: [this.agence?.nom || '', [Validators.required, Validators.minLength(2)]],
            email: [this.agence?.email || '', [Validators.required, Validators.email]],
            telephone: [this.agence?.telephone || '', [Validators.required]],
            matriculeFiscal: [this.agence?.matriculeFiscal || ''],
            adresse: [this.agence?.adresse || '', [Validators.required]],
            ville: [this.agence?.ville || ''],
            pays: [this.agence?.pays || 'Tunisie'],
            codePostal: [this.agence?.codePostal || '', [Validators.required]],
            horairesOuverture: [this.agence?.horairesOuverture || '09:00', [Validators.required]],
            horairesFermeture: [this.agence?.horairesFermeture || '18:00', [Validators.required]],
            adminAgenceId: [this.agence?.adminAgence?.id || '']
        });

        if (this.agence) {
            this.agenceForm.patchValue(this.agence);
        }
    }

    fetchAvailableAdmins(): void {
        this.authService.getAllAdminAgences().subscribe({
            next: (admins) => {
                // Filter admin_agence users without assigned agency, or assigned to this agence if editing
                this.availableAdmins = Array.isArray(admins)
                    ? admins.filter(a => !a.agences || a.agences.length === 0 || (this.agence && a.agences.some(agence => agence.id === this.agence.id)))
                    : [];

                // If editing, ensure the current admin is included
                if (this.agence && this.agence.adminAgence) {
                    const currentAdmin = this.agence.adminAgence;
                    if (!this.availableAdmins.some(a => a.id === currentAdmin.id)) {
                        this.availableAdmins.push(currentAdmin);
                    }
                }

                console.log('Available admin_agence users:', this.availableAdmins);
            },
            error: (err) => {
                console.error('Error fetching admin_agence users:', err);
                this.availableAdmins = [];
            }
        });
    }

    onFileSelected(event: any): void {
        const file = event.target.files && event.target.files.length > 0 ? event.target.files[0] : null;
        this.selectedImage = file;
        if (file) {
            const reader = new FileReader();
            reader.onload = e => this.imagePreview = reader.result;
            reader.readAsDataURL(file);
        } else {
            this.imagePreview = null;
        }
    }

    onSubmit(): void {
        if (this.agenceForm.invalid) {
            Object.keys(this.agenceForm.controls).forEach(key => {
                const control = this.agenceForm.get(key);
                control?.markAsTouched();
            });
            this.error = 'Veuillez corriger les erreurs dans le formulaire';
            return;
        }

        const formValue = this.agenceForm.value;
        if (!formValue.adminAgenceId) {
            this.error = 'Veuillez sélectionner un administrateur d\'agence';
            return;
        }

        // Extra validation for telephone and email
        const telephonePattern = /^\d{8}$/;
        const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
        if (!telephonePattern.test(String(formValue.telephone).trim())) {
            this.error = 'Le numéro de téléphone doit contenir exactement 8 chiffres.';
            return;
        }
        if (!emailPattern.test(String(formValue.email).trim())) {
            this.error = 'Veuillez entrer une adresse email valide.';
            return;
        }

        // Prepare agency payload as JSON (no image)
        const agencyPayload: any = {
            nom: String(formValue.nom ?? '').trim(),
            email: String(formValue.email ?? '').trim(),
            matriculeFiscal: String(formValue.matriculeFiscal ?? '').trim(),
            telephone: String(formValue.telephone ?? '').trim(),
            adresse: String(formValue.adresse ?? '').trim(),
            ville: String(formValue.ville ?? '').trim(),
            pays: String(formValue.pays ?? '').trim(),
            codePostal: Number(formValue.codePostal),
            horairesOuverture: this.formatTime(String(formValue.horairesOuverture ?? '').trim()),
            horairesFermeture: this.formatTime(String(formValue.horairesFermeture ?? '').trim()),
            adminAgenceId: String(formValue.adminAgenceId ?? '').trim()
        };

        this.loading = true;
        if (this.agence && this.agence.id) {
            // EDIT MODE: Use PUT
            this.agenceService.updateAgence(this.agence.id, agencyPayload).subscribe({
                next: (response) => {
                    // Step 2: If image selected, upload it
                    if (this.selectedImage && response && response.id) {
                        const imageFormData = new FormData();
                        imageFormData.append('file', this.selectedImage);
                        this.agenceService.uploadAgencyImage(response.id, imageFormData).subscribe({
                            next: (imgResp) => {
                                this.loading = false;
                                this.close.emit({ saved: true, agence: response });
                            },
                            error: (imgErr) => {
                                this.loading = false;
                                this.error = 'Agence modifiée, mais erreur lors de l\'upload de l\'image.';
                                this.close.emit({ saved: true, agence: response });
                            }
                        });
                    } else {
                        this.loading = false;
                        this.close.emit({ saved: true, agence: response });
                    }
                },
                error: (error) => {
                    this.loading = false;
                    if (typeof error === 'object' && error.message) {
                        this.error = error.message;
                    } else {
                        this.error = 'Erreur lors de la modification de l\'agence';
                    }
                }
            });
        } else {
            // CREATE MODE: Use POST
            this.agenceService.createAgence(agencyPayload).subscribe({
                next: (response) => {
                    // Step 2: If image selected, upload it
                    if (this.selectedImage && response && response.id) {
                        const imageFormData = new FormData();
                        imageFormData.append('file', this.selectedImage);
                        this.agenceService.uploadAgencyImage(response.id, imageFormData).subscribe({
                            next: (imgResp) => {
                                this.loading = false;
                                this.close.emit({ saved: true, agence: response });
                            },
                            error: (imgErr) => {
                                this.loading = false;
                                this.error = 'Agence créée, mais erreur lors de l\'upload de l\'image.';
                                this.close.emit({ saved: true, agence: response });
                            }
                        });
                    } else {
                        this.loading = false;
                        this.close.emit({ saved: true, agence: response });
                    }
                },
                error: (error) => {
                    this.loading = false;
                    if (typeof error === 'object' && error.message) {
                        this.error = error.message;
                    } else {
                        this.error = 'Erreur lors de l\'enregistrement de l\'agence';
                    }
                }
            });
        }
    }

    assignAdminToAgency(agencyId: string, adminId: string): void {
        this.authService.assignAgencyToAdmin(adminId, agencyId).subscribe({
            next: (response) => {
                console.log('Admin assigned to agency successfully:', response);
                this.close.emit({ saved: true, agence: response });
            },
            error: (error) => {
                console.error('Error assigning admin to agency:', error);
                this.error = 'L\'agence a été enregistrée mais l\'attribution de l\'administrateur a échoué';
                // Still close the dialog as the agency was created
                this.close.emit({ saved: true });
            }
        });
    }

    formatTime(time: string): string {
        // If time is already in HH:MM:SS format
        if (/^\d{2}:\d{2}:\d{2}$/.test(time)) {
            return time;
        }

        // If time is in HH:MM format
        if (/^\d{2}:\d{2}$/.test(time)) {
            return time + ':00';
        }

        // Default fallback
        return '09:00:00';
    }

    onCancel(): void {
        this.close.emit({ saved: false });
    }
} 