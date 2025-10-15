import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgenceService } from '../../services/agenceService/agence.service';
import { AgenceFormComponent } from './agence-form/agence-form.component';
import { Observable } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ListResponseModel } from '../../models/list-response-model';
import { Agence } from '../../models/agence';

@Component({
  selector: 'app-agence',
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule, AgenceFormComponent],
  templateUrl: './agence.component.html',
  styleUrl: './agence.component.scss'
})
export class AgenceComponent implements OnInit {
  agences: Agence[] = [];
  loading = false;
  error: string | null = null;

  // For modal
  showModal = false;
  selectedAgence: Agence | null = null;
  modalTitle = 'Nouvelle Agence';
  title = 'Liste des Agences';

  // For search and filter
  searchTerm = '';

  // For delete confirmation
  showConfirmModal = false;
  agenceToDelete: Agence | null = null;

  // Image view
  showImageModal = false;
  selectedImage: string | null = null;
  selectedImageTitle: string = '';

  constructor(private agenceService: AgenceService, private httpClient: HttpClient) { }

  ngOnInit(): void {
    this.loadAgences();
  }

  loadAgences(): void {
    this.loading = true;
    this.agenceService.getAllAgences().subscribe({
      next: (agences: Agence[]) => {
        this.agences = agences;
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading agencies:', error);
        this.error = 'Erreur lors du chargement des agences';
        this.loading = false;
      }
    });
  }

  openAddAgenceModal(): void {
    this.selectedAgence = null;
    this.modalTitle = 'Nouvelle Agence';
    this.showModal = true;
  }

  openEditAgenceModal(agence: Agence): void {
    this.selectedAgence = { ...agence };
    this.modalTitle = 'Modifier l\'agence';
    this.showModal = true;
  }

  closeModal(result: { saved: boolean, agence?: any }): void {
    this.showModal = false;

    if (result.saved) {
      this.loadAgences(); // Reload agencies after save
    }
  }

  openDeleteConfirmation(agence: Agence): void {
    this.agenceToDelete = agence;
    this.showConfirmModal = true;
  }

  cancelDelete(): void {
    this.showConfirmModal = false;
    this.agenceToDelete = null;
  }

  confirmDelete(): void {
    if (!this.agenceToDelete) return;

    this.loading = true;
    this.agenceService.deleteAgence(this.agenceToDelete.id).subscribe({
      next: () => {
        this.loadAgences();
        this.showConfirmModal = false;
        this.agenceToDelete = null;
      },
      error: (err) => {
        console.error('Error deleting agency:', err);
        this.error = 'Erreur lors de la suppression de l\'agence. Veuillez réessayer plus tard.';
        this.loading = false;
        this.showConfirmModal = false;
      }
    });
  }

  // Alias for confirmDelete to match template
  deleteAgence(): void {
    this.confirmDelete();
  }

  // Handle image related methods
  getImageUrl(agence: Agence): string {
    if (agence.image && agence.image.trim() !== '') {
      // If the image path starts with /uploads, prepend the backend URL
      if (agence.image.startsWith('/uploads')) {
        return 'http://localhost:3000' + agence.image;
      }
      return agence.image;
    }
    return 'https://via.placeholder.com/150x100?text=Agence';
  }

  viewFullImage(agence: Agence): void {
    this.selectedImage = this.getImageUrl(agence);
    this.selectedImageTitle = agence.nom;
    this.showImageModal = true;
  }

  closeImageModal(): void {
    this.showImageModal = false;
    this.selectedImage = null;
  }

  get filteredAgences(): Agence[] {
    if (!this.searchTerm) return this.agences;

    const term = this.searchTerm.toLowerCase();
    return this.agences.filter(agence =>
      agence.nom.toLowerCase().includes(term) ||
      agence.email.toLowerCase().includes(term) ||
      agence.ville?.toLowerCase().includes(term) ||
      agence.adresse.toLowerCase().includes(term)
    );
  }

  getCategoriesForAgence(agence: Agence): string {
    // TODO: Replace with real aggregation from vehicles data
    // For now, return a placeholder
    return 'Aucune';
  }
}





