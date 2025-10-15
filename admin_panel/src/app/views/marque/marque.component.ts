import { Component, OnInit } from "@angular/core"
import { CommonModule } from "@angular/common"
import { RouterModule } from "@angular/router"
import { FormsModule } from "@angular/forms"
import { MarqueService, Marque } from "../../services/marqueService/marque.service"
import { HttpErrorResponse } from '@angular/common/http'
import { MarqueFormComponent } from "./marque-form/marque-form.component"
import { ListResponseModel } from "../../models/list-response-model"
import { ResponseModel } from "../../models/response-model"

@Component({
    selector: "app-marque",
    standalone: true,
    imports: [RouterModule, CommonModule, FormsModule, MarqueFormComponent],
    templateUrl: "./marque.component.html"
})
export class MarqueComponent implements OnInit {
    marques: Marque[] = []
    isLoading = false
    showManageModal = false
    selectedMarque: Marque | null = null
    successMessage: string | null = null
    errorMessage: string | null = null

    constructor(
        private marqueService: MarqueService
    ) { }

    ngOnInit(): void {
        this.loadMarques()
    }

    loadMarques(): void {
        this.isLoading = true
        this.errorMessage = null
        this.marqueService.getMarques().subscribe({
            next: (data) => {
                this.marques = data
                this.isLoading = false
            },
            error: (error) => {
                console.error("Error loading marques:", error)
                this.errorMessage = error.message
                this.isLoading = false
            }
        })
    }

    openAddMarqueModal(): void {
        this.selectedMarque = null
        this.showManageModal = true
    }

    openEditMarqueModal(marque: Marque): void {
        this.selectedMarque = marque
        this.showManageModal = true
    }

    deleteMarque(marque: Marque): void {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette marque ?')) {
            this.isLoading = true
            this.marqueService.deleteMarque(marque.id.toString()).subscribe({
                next: () => {
                    this.successMessage = "Marque supprimée avec succès"
                    this.loadMarques()
                },
                error: (error) => {
                    console.error("Error deleting marque:", error)
                    this.errorMessage = error.message
                }
            })
        }
    }

    handleModalClose(event: { saved: boolean; marque?: string }): void {
        this.showManageModal = false
        if (event.saved && event.marque) {
            if (this.selectedMarque) {
                this.marqueService.updateMarque(this.selectedMarque.id.toString(), event.marque).subscribe({
                    next: () => {
                        this.successMessage = "Marque mise à jour avec succès"
                        this.loadMarques()
                    },
                    error: (error) => {
                        console.error("Error updating marque:", error)
                        this.errorMessage = error.message
                    }
                })
            } else {
                this.marqueService.createMarque(event.marque).subscribe({
                    next: () => {
                        this.successMessage = "Marque créée avec succès"
                        this.loadMarques()
                    },
                    error: (error) => {
                        console.error("Error creating marque:", error)
                        this.errorMessage = error.message
                    }
                })
            }
        }
    }
} 