import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AgenceService } from '../../../services/agenceService/agence.service';
import { AuthService } from '../../../services/authService/auth.service';
import { ActivityService } from '../../../services/activity.service';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Agence } from '../../../models/agence';
import { Vehicule } from '../../../models/vehicule';
import { Client } from '../../../models/client';
import { Reservation } from '../../../models/reservation';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Activity } from '../../../models/activity';

@Component({
    selector: 'app-admin-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './admin-dashboard.component.html',
    styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
    agence: Agence | null = null;
    vehicles: Vehicule[] = [];
    clients: Client[] = [];
    reservations: Reservation[] = [];
    loading: boolean = false;
    error: string | null = null;
    recentActivities: string[] = [
        'Nouveau client inscrit : Sarah Martin',
        'Réservation confirmée : Mercedes GLA',
        'Nouvel avis client : 5 étoiles - "Excellent service!"'
    ];
    private destroy$ = new Subject<void>();

    constructor(
        private agenceService: AgenceService,
        private authService: AuthService,
        private activityService: ActivityService
    ) {}

    ngOnInit(): void {
        this.loadAgenceData();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    loadAgenceData(): void {
        const agenceId = this.authService.getAgenceId();
        if (!agenceId) {
            this.error = "Impossible de charger les données de l'agence";
            return;
        }

        console.log('Loading agency data with ID:', agenceId);
        this.loading = true;
        this.error = null;
        
        // Use getMyAgency for admin_agence users
        const agenceObservable = this.authService.isAdminAgence() 
            ? this.agenceService.getMyAgency()
            : this.agenceService.getAgence(agenceId);

        agenceObservable.pipe(
            takeUntil(this.destroy$)
        ).subscribe({
            next: (data: Agence) => {
                console.log('Received agency data:', data);
                if (!data) {
                    this.error = "Aucune donnée d'agence reçue";
                    this.loading = false;
                    return;
                }

                this.agence = data;
                this.vehicles = data.vehicules || [];
                this.clients = data.clients || [];
                this.reservations = data.reservations || [];
                this.loading = false;

                console.log('Agency data loaded successfully:', {
                    agence: this.agence,
                    vehicles: this.vehicles.length,
                    clients: this.clients.length,
                    reservations: this.reservations.length
                });
            },
            error: (err) => {
                console.error('Error loading agency data:', err);
                this.error = "Erreur lors du chargement des données de l'agence";
                this.loading = false;
            }
        });
    }

    calculateTotalRevenue(): number {
        return this.reservations.reduce((total, res) => total + (res.prixTotal || 0), 0);
    }

    exportStats(): void {
        // Implement PDF export functionality here
        console.log('Exporting stats...');
    }
} 