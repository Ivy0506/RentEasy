import { Component, OnInit } from "@angular/core"
import { ClientService } from "../../services/clientService/client.service"
import { CommonModule } from "@angular/common"
import { RouterModule } from "@angular/router"
import { FormsModule } from "@angular/forms"
import type { Client } from "../../models/client"
import { ManageClientComponent } from "./manage-client/manage-client.component"
import { ListResponseModel } from "../../responseModels/ListResponseModule"
import { AuthService } from '../../services/authService/auth.service'

@Component({
  selector: "app-client",
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule, ManageClientComponent],
  templateUrl: "./client.component.html",
  styleUrls: ["./client.component.scss"],
})
export class ClientComponent implements OnInit {
  clients: Client[] = []
  filteredClients: Client[] = []
  selectedClient: Client | null = null
  successMessage: string | null = null
  errorMessage: string | null = null
  searchTerm: string = ''
  showManageModal = false
  showImageModal = false
  selectedImage: string | null = null
  selectedImageTitle: string = ''
  isLoading: boolean = false

  constructor(private clientService: ClientService, private authService: AuthService) { }

  ngOnInit(): void {
    if (this.authService.isAdminAgence && this.authService.isAdminAgence()) {
      this.loadAgencyClients();
    } else {
      this.loadClients();
    }
  }

  loadClients(): void {
    this.isLoading = true // Set loading to true when starting to load
    this.clientService.getAllClients().subscribe({
      next: (response: ListResponseModel<Client>) => {
        console.log("Processed response:", response)
        this.clients = response.data
        this.applyFilters()
        this.isLoading = false // Set loading to false when done
      },
      error: (error) => {
        this.errorMessage = "Failed to load clients"
        console.error("Error loading clients:", error)
        this.isLoading = false // Set loading to false on error too
      },
    })
  }

  loadAgencyClients(): void {
    this.isLoading = true;
    this.clientService.getAgencyClients().subscribe({
      next: (response: ListResponseModel<Client>) => {
        this.clients = response.data;
        this.applyFilters();
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = "Failed to load agency clients";
        this.isLoading = false;
      }
    });
  }

  openAddClientModal() {
    this.selectedClient = null
    this.showManageModal = true
  }

  openEditClientModal(client: Client) {
    this.selectedClient = { ...client }
    this.showManageModal = true
  }

  deleteClient(id: string) {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce client ?")) {
      this.isLoading = true
      this.clientService.deleteClient({ id } as unknown as Client).subscribe({
        next: () => {
          this.loadClients()
          this.successMessage = "Client supprimé avec succès !"
          this.hideMessageAfterDelay()
        },
        error: (err) => {
          console.error("Erreur lors de la suppression du client :", err)
          this.errorMessage = "Erreur lors de la suppression du client"
          this.hideMessageAfterDelay()
          this.isLoading = false
        },
      })
    }
  }

  handleModalClose(event: { saved: boolean; client?: Client }) {
    this.showManageModal = false
    if (event.saved && event.client) {
      this.isLoading = true
      const operation = event.client.id
        ? this.clientService.updateClient(event.client)
        : this.clientService.addClient(event.client)

      operation.subscribe({
        next: () => {
          this.loadClients()
          this.successMessage = event.client?.id ? "Client modifié avec succès !" : "Client ajouté avec succès !"
          this.hideMessageAfterDelay()
        },
        error: (err) => {
          console.error("Operation failed:", err)
          this.errorMessage = event.client?.id
            ? "Erreur lors de la modification du client"
            : "Erreur lors de l'ajout du client"
          this.hideMessageAfterDelay()
          this.isLoading = false
        },
      })
    }
  }

  // Image handling methods
  getProfileImageUrl(client: Client): string {
    // Return a default placeholder image for client using initials
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(client.prenom + '+' + client.nom)}&background=random&color=fff&size=100`;
  }

  viewFullImage(client: Client): void {
    this.selectedImage = this.getProfileImageUrl(client);
    this.selectedImageTitle = `${client.prenom} ${client.nom}`;
    this.showImageModal = true;
  }

  closeImageModal(): void {
    this.showImageModal = false;
    this.selectedImage = null;
    this.selectedImageTitle = '';
  }

  hideMessageAfterDelay() {
    setTimeout(() => {
      this.successMessage = null
      this.errorMessage = null
    }, 3000)
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return "N/A" // or return a default value
    return new Date(dateString).toLocaleDateString("fr-FR")
  }

  // Filter methods
  applyFilters(): void {
    this.filteredClients = this.clients.filter(client => {
      if (!this.searchTerm) return true;
      
      const searchLower = this.searchTerm.toLowerCase();
      return (
        client.nom?.toLowerCase().includes(searchLower) ||
        client.email?.toLowerCase().includes(searchLower) ||
        client.telephone?.toLowerCase().includes(searchLower)
      );
    });
  }

  resetSearch(): void {
    this.searchTerm = '';
    this.applyFilters();
  }

  // Client management methods
  viewClientDetails(client: Client): void {
    this.selectedClient = client;
  }

  closeClientDetails(): void {
    this.selectedClient = null;
  }
}
