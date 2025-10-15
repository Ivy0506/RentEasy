import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../services/review.service';
import { Review } from '../../models/review';
import { AuthService } from '../../services/authService/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { AvisService } from '../../services/avis.service';
import { Avis } from '../../models/avis';
import { ListResponseModel } from '../../models/listResponseModel';
import { ClientService } from '../../services/clientService/client.service';
import { VehiculeService } from '../../services/vehiculeService/vehicule.service';
import { Client } from '../../models/client';
import { Vehicule } from '../../models/vehicule';

@Component({
  selector: 'app-avis',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './avis.component.html',
  styleUrl: './avis.component.scss'
})
export class AvisComponent implements OnInit {
  reviews: Review[] = [];
  loading = false;
  error: string | null = null;
  currentUser: any;
  isSuperAdmin: boolean = false;
  isAdminAgence: boolean = false;
  avis: Avis[] = [];
  clients: Client[] = [];
  vehicules: Vehicule[] = [];
  selectedAgence: string = '';
  selectedNote: string = '';
  selectedDate: string = '';
  paginatedAvis: Avis[] = [];
  currentPage: number = 1;
  pageSize: number = 5;
  totalPages: number = 1;

  constructor(
    private reviewService: ReviewService,
    private authService: AuthService,
    private avisService: AvisService,
    private clientService: ClientService,
    private vehiculeService: VehiculeService
  ) { }

  ngOnInit(): void {
    this.loadCurrentUser();
    if (this.authService.isSuperAdmin && this.authService.isSuperAdmin()) {
      this.loadClients();
    }
    this.loadVehicules();
    this.loadReviews();
    this.applyFilters();
  }

  private loadCurrentUser(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        this.isSuperAdmin = this.authService.isSuperAdmin();
        this.isAdminAgence = this.authService.isAdminAgence();
      },
      error: (error) => {
        console.error('Error loading current user:', error);
        this.error = 'Erreur lors du chargement des informations utilisateur';
      }
    });
  }

  loadReviews(): void {
    this.loading = true;
    this.error = null;

    if (this.authService.isAdminAgence()) {
      this.avisService.getAgencyReviews().subscribe(
        (response: any) => {
          console.log('Agency reviews response:', response);
          if (response.success) {
            this.avis = response.data.avis || [];
          } else {
            this.avis = [];
            this.error = response.message || 'Erreur lors du chargement des avis';
          }
          this.loading = false;
          this.applyFilters();
        },
        error => {
          this.error = 'Erreur lors du chargement des avis';
          this.loading = false;
        }
      );
    } else {
      // Super admin or other roles
      this.avisService.getAllReviews().subscribe({
        next: (response: any) => {
          console.log('Reviews response:', response);
          if (Array.isArray(response)) {
            this.avis = response;
          } else if (response?.data && Array.isArray(response.data)) {
            this.avis = response.data;
          } else if (response?.reviews && Array.isArray(response.reviews)) {
            this.avis = response.reviews;
          } else {
            this.avis = [];
          }
          this.loading = false;
          this.applyFilters();
        },
        error: (error) => {
          this.error = 'Erreur lors du chargement des avis';
          this.loading = false;
        }
      });
    }
  }

  deleteReview(id: string): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet avis ?')) {
      console.log('Attempting to delete review with ID:', id);
      console.log('isSuperAdmin:', this.isSuperAdmin);
      console.log('isAdminAgence:', this.isAdminAgence);
      const deleteCall = (this.isSuperAdmin || this.isAdminAgence)
        ? this.reviewService.deleteReviewAsAdmin(id)
        : this.reviewService.deleteReview(id);

      deleteCall.subscribe({
        next: () => {
          this.avis = this.avis.filter(review => String(review.id) !== id);
        },
        error: (error) => {
          console.error('Error deleting review:', error);
          this.error = 'Erreur lors de la suppression de l\'avis';
        }
      });
    }
  }

  getRatingStars(rating: number): string {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  loadClients(): void {
    this.clientService.getAllClients().subscribe({
      next: (response) => {
        this.clients = response.data || [];
      },
      error: (error) => {
        console.error('Error loading clients:', error);
      }
    });
  }

  loadVehicules(): void {
    this.vehiculeService.getAllVehicules().subscribe({
      next: (response) => {
        this.vehicules = response || [];
      },
      error: (error) => {
        console.error('Error loading vehicules:', error);
      }
    });
  }

  getClientName(clientId: string | number): string {
    const client = this.clients.find(c => c.id === clientId);
    return client ? `${client.nom} ${client.prenom}` : '-';
  }

  getVehiculeMatricule(vehiculeId: string | number): string {
    const vehicule = this.vehicules.find(v => v.id === vehiculeId);
    return vehicule ? vehicule.matricule : '-';
  }

  applyFilters(): void {
    let filtered = this.avis;
    if (this.selectedAgence) {
      filtered = filtered.filter(a => a.vehicule?.agence?.nom === this.selectedAgence);
    }
    if (this.selectedNote) {
      filtered = filtered.filter(a => a.note === +this.selectedNote);
    }
    if (this.selectedDate) {
      filtered = filtered.filter(a => a.dateAvis && (new Date(a.dateAvis).toISOString().slice(0,10) === this.selectedDate));
    }
    this.totalPages = Math.ceil(filtered.length / this.pageSize) || 1;
    this.currentPage = 1;
    this.paginatedAvis = filtered.slice(0, this.pageSize);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    let filtered = this.avis;
    if (this.selectedAgence) {
      filtered = filtered.filter(a => a.vehicule?.agence?.nom === this.selectedAgence);
    }
    if (this.selectedNote) {
      filtered = filtered.filter(a => a.note === +this.selectedNote);
    }
    if (this.selectedDate) {
      filtered = filtered.filter(a => a.dateAvis && (new Date(a.dateAvis).toISOString().slice(0,10) === this.selectedDate));
    }
    const start = (this.currentPage - 1) * this.pageSize;
    this.paginatedAvis = filtered.slice(start, start + this.pageSize);
  }

  get uniqueAgences(): string[] {
    const noms = this.vehicules
      .map(v => v.agence?.nom)
      .filter((nom): nom is string => typeof nom === 'string');
    return Array.from(new Set(noms));
  }
}
