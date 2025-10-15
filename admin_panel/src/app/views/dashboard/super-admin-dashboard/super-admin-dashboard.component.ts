import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AgenceService } from '../../../services/agenceService/agence.service';
import { VehiculeService } from '../../../services/vehiculeService/vehicule.service';
import { ReservationService } from '../../../services/reservation.service';
import { PaymentService } from '../../../services/payment.service';
import { OptionService } from '../../../services/option.service';
import { ReviewService } from '../../../services/review.service';
import { AuthService } from '../../../services/authService/auth.service';
import { Reservation } from '../../../models/reservation';
import { Agence } from '../../../models/agence';
import { ListResponseModel } from '../../../models/list-response-model';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
    selector: 'app-super-admin-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './super-admin-dashboard.component.html',
    styleUrls: ['./super-admin-dashboard.component.scss']
})
export class SuperAdminDashboardComponent implements OnInit {
    agences: Agence[] = [];
    totalVehicles: number = 0;
    totalReservations: number = 0;
    totalPayments: number = 0;
    totalReviews: number = 0;
    totalClients: number = 0;
    loading: boolean = false;
    error: string | null = null;
    recentReservations: Reservation[] = [];

    constructor(
        private agenceService: AgenceService,
        private vehiculeService: VehiculeService,
        private reservationService: ReservationService,
        private paymentService: PaymentService,
        private optionService: OptionService,
        private reviewService: ReviewService,
        private authService: AuthService,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.loadDashboardData();
    }

    loadDashboardData(): void {
        this.loading = true;
        this.error = null;

        // Load agencies
        this.agenceService.getAllAgences().subscribe({
            next: (data: Agence[]) => {
                this.agences = Array.isArray(data) ? data : [];
                this.loading = false;
                console.log('Agencies loaded:', this.agences);
            },
            error: (err: Error) => {
                console.error('Error loading agencies:', err);
                this.error = 'Erreur lors du chargement des agences. Veuillez réessayer plus tard.';
                this.loading = false;
            }
        });

        // Load total vehicles
        this.vehiculeService.getAllVehicules().subscribe({
            next: (vehicles) => {
                this.totalVehicles = Array.isArray(vehicles) ? vehicles.length : 0;
                console.log('Total vehicles:', this.totalVehicles);
            },
            error: (err: Error) => {
                console.error('Error loading vehicles:', err);
            }
        });

        // Load total reservations
        this.reservationService.getAllReservations().subscribe({
            next: (response: ListResponseModel<Reservation>) => {
                this.recentReservations = response.data;
            },
            error: (error: HttpErrorResponse) => {
                console.error('Error loading recent reservations:', error);
            }
        });

        // Load total payments
        this.paymentService.getAllPayments().subscribe({
            next: (payments) => {
                this.totalPayments = Array.isArray(payments) ? payments.length : 0;
                console.log('Total payments:', this.totalPayments);
            },
            error: (err: Error) => {
                console.error('Error loading payments:', err);
            }
        });

        // Load total reviews
        this.reviewService.getAllReviews().subscribe({
            next: (reviews) => {
                this.totalReviews = Array.isArray(reviews) ? reviews.length : 0;
                console.log('Total reviews:', this.totalReviews);
            },
            error: (err: Error) => {
                console.error('Error loading reviews:', err);
            }
        });
    }

    getTotalVehicles(): number {
        return this.totalVehicles;
    }

    getTotalClients(): number {
        return this.agences.reduce((total, agence) => total + (agence.clientsCount || 0), 0);
    }

    navigateToAdminAgences(): void {
        this.router.navigate(['/admin-agences']);
    }

    navigateToVehicles(): void {
        this.router.navigate(['/vehicules']);
    }

    navigateToReservations(): void {
        this.router.navigate(['/reservations']);
    }

    navigateToPayments(): void {
        this.router.navigate(['/payments']);
    }

    navigateToReviews(): void {
        this.router.navigate(['/reviews']);
    }

    viewAsAgence(agenceId: string): void {
        // Implement agency view functionality
        console.log('View as agency:', agenceId);
    }

    deleteAgence(agenceId: string): void {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette agence ?')) {
            this.agenceService.deleteAgence(agenceId).subscribe({
                next: () => {
                    this.loadDashboardData();
                },
                error: (err) => {
                    console.error('Error deleting agency:', err);
                    this.error = 'Erreur lors de la suppression de l\'agence';
                }
            });
        }
    }

    addNewAgence(): void {
        this.router.navigate(['/agence/new']);
    }
} 