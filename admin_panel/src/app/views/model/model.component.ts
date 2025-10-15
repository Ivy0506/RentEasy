import { Component, OnInit } from "@angular/core"
import { CommonModule } from "@angular/common"
import { RouterModule } from "@angular/router"
import { FormsModule } from "@angular/forms"
import { ModeleService } from "../../services/modeleService/modele.service"
import { MarqueService, Marque } from "../../services/marqueService/marque.service"
import { Modele, ModelePayload } from "../../models/modele"
import { HttpErrorResponse } from '@angular/common/http'
import { ModelFormComponent } from "./model-form/model-form.component"
import { ListResponseModel } from "../../models/list-response-model"
import { ResponseModel } from "../../models/response-model"

@Component({
    selector: "app-model",
    standalone: true,
    imports: [RouterModule, CommonModule, FormsModule, ModelFormComponent],
    templateUrl: "./model.component.html"
})
export class ModelComponent implements OnInit {
    modeles: Modele[] = []
    filteredModeles: Modele[] = []
    marques: Marque[] = []
    isLoading = true
    showManageModal = false
    selectedModele: Modele | null = null
    successMessage: string | null = null
    errorMessage: string | null = null

    constructor(
        private modeleService: ModeleService,
        private marqueService: MarqueService
    ) { }

    ngOnInit(): void {
        this.getModeles()
        this.loadMarques()
    }

    getModeles(): void {
        this.isLoading = true
        this.modeleService.getAllModeles().subscribe({
            next: (modeles: Modele[]) => {
                this.modeles = modeles
                console.log("Modeles loaded:", modeles.length)
                this.isLoading = false
            },
            error: (error: any) => {
                console.error("Error loading modeles:", error)
                this.errorMessage = "Erreur lors du chargement des modèles"
                this.isLoading = false
            }
        })
    }

    loadMarques(): void {
        this.marqueService.getMarques().subscribe({
            next: (data) => {
                this.marques = data
                console.log("Marques loaded:", this.marques)
            },
            error: (error: HttpErrorResponse) => {
                console.error("Error loading marques:", error)
                this.errorMessage = "Erreur lors du chargement des marques"
            }
        })
    }

    openAddModelModal(): void {
        this.selectedModele = null
        this.showManageModal = true
    }

    openEditModelModal(modele: Modele): void {
        this.selectedModele = { ...modele }
        this.showManageModal = true
    }

    onDeleteModele(id: string): void {
        if (confirm('Êtes-vous sûr de vouloir supprimer ce modèle ?')) {
            this.isLoading = true
            this.modeleService.deleteModele(id).subscribe({
                next: () => {
                    this.modeles = this.modeles.filter(modele => modele.id !== id)
                    this.successMessage = "Le modèle a été supprimé avec succès"
                    this.hideMessageAfterDelay()
                },
                error: (error) => {
                    console.error("Erreur lors de la suppression du modèle:", error)
                    this.errorMessage = "Erreur lors de la suppression du modèle"
                    this.hideMessageAfterDelay()
                    this.isLoading = false
                }
            })
        }
    }

    saveModele(event: { saved: boolean; model?: ModelePayload }): void {
        if (!event.saved || !event.model) {
            this.showManageModal = false;
            return;
        }

        // Update or create depending on whether id exists
        const operation = event.model.id
            ? this.modeleService.updateModele(event.model.id, event.model)
            : this.modeleService.createModele(event.model);

        operation.subscribe({
            next: (result) => {
                console.log('Modele saved:', result);
                this.successMessage = "Le modèle a été enregistré avec succès";
                this.getModeles(); // Refresh the list
                this.showManageModal = false;
                this.hideMessageAfterDelay();
            },
            error: (error) => {
                console.error('Error saving modele:', error);
                this.errorMessage = "Erreur lors de l'enregistrement du modèle";
                this.hideMessageAfterDelay();
                this.isLoading = false;
            }
        });
    }

    hideMessageAfterDelay(): void {
        setTimeout(() => {
            this.successMessage = null
            this.errorMessage = null
        }, 3000)
    }

    getMarqueName(marqueId: any): string {
        // Check if it's a string
        if (typeof marqueId === 'string') {
            // Try to find a matching marque by id or name
            const foundMarque = this.marques.find(m =>
                m.id.toString() === marqueId ||
                m.nom === marqueId
            );
            return foundMarque ? foundMarque.nom : marqueId || 'N/A';
        }

        // Check if it's an object with a 'nom' property
        if (marqueId && typeof marqueId === 'object' && 'nom' in marqueId) {
            return marqueId.nom || 'N/A';
        }

        // Check if it's an object that can be stringified
        if (marqueId && typeof marqueId === 'object') {
            try {
                // Try to extract useful information from the object
                const obj = marqueId as any;
                if (obj.nom) return obj.nom;
                if (obj.name) return obj.name;
                if (obj.id) {
                    const foundMarque = this.marques.find(m => m.id.toString() === obj.id.toString());
                    return foundMarque ? foundMarque.nom : obj.id;
                }
            } catch (e) {
                console.error('Error handling marque object:', e);
            }
        }

        return 'N/A';
    }
} 