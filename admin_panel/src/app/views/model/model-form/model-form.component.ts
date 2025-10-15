import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { Modele, ModelePayload } from '../../../models/modele';
import { Marque, MarqueService } from '../../../services/marqueService/marque.service';
import { ModeleService } from '../../../services/modeleService/modele.service';

@Component({
  selector: 'app-model-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './model-form.component.html'
})
export class ModelFormComponent implements OnInit {
  @Input() selectedModel: Modele | null = null;
  @Input() marques: Marque[] = [];
  @Output() saved = new EventEmitter<{ saved: boolean; model?: ModelePayload }>();
  @Output() modalClose = new EventEmitter<{ saved: boolean; modele?: Modele }>();

  model: ModelePayload = {
    nom: '',
    marqueId: 0 // Initialize as number
  };
  isEditMode: boolean = false;
  errors: Record<string, string> = {};

  constructor(private modeleService: ModeleService, private marqueService: MarqueService) { }

  ngOnInit(): void {
    if (!this.marques || this.marques.length === 0) {
      this.loadMarques();
    } else {
      this.initializeMarqueForEdit();
    }

    if (this.selectedModel) {
      this.isEditMode = true;
      this.model.id = this.selectedModel.id; // Preserve existing ID
      this.model.nom = this.selectedModel.nom;
      
      // Find the numeric ID from the marques list
      const foundMarque = this.marques.find(m => 
        Number(m.id) === Number(this.selectedModel?.marqueId)
      );
      this.model.marqueId = foundMarque ? Number(foundMarque.id) : 0;
    }
  }

  loadMarques(): void {
    this.marqueService.getMarques().subscribe({
      next: (data) => {
        this.marques = data;
        this.initializeMarqueForEdit();
      },
      error: (err) => {
        console.error('Error loading marques', err);
      }
    });
  }

  private initializeMarqueForEdit(): void {
    if (this.isEditMode && this.selectedModel && this.marques.length > 0) {
      const selectedMarque = this.marques.find(
        (m) =>
          Number(m.id) === Number(this.selectedModel?.marqueId)
      );
      if (selectedMarque) {
        this.model = { ...this.model, marqueId: Number(selectedMarque.id) };
      }
    }
  }

  validateForm(): boolean {
    this.errors = {};

    if (!this.model.nom?.trim()) {
      this.errors['nom'] = 'Le nom du modèle est requis';
    } else if (this.model.nom.trim().length < 2) {
      this.errors['nom'] = 'Le nom du modèle doit comporter au moins 2 caractères';
    }

    // Validate marqueId (brand) - expecting a number
    if (!this.model.marqueId || this.model.marqueId === 0) {
      this.errors['marqueId'] = 'La marque est requise';
    }

    return Object.keys(this.errors).length === 0;
  }

  onSubmit(): void {
    if (this.validateForm()) {
      const modelPayload: ModelePayload = {
        id: this.model.id, // ID is optional for creation
        nom: this.model.nom.trim(),
        marqueId: Number(this.model.marqueId) // Ensure marqueId is a number for the payload
      };

      console.log('Submitting model with payload:', modelPayload);
      this.saved.emit({ saved: true, model: modelPayload });
    }
  }

  onCancel(): void {
    this.modalClose.emit({ saved: false });
  }
} 