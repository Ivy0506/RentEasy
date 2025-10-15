import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AgenceService } from '../../../services/agenceService/agence.service';
import { AuthService } from '../../../services/authService/auth.service';

@Component({
    selector: 'app-agence-list',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './agence-list.component.html',
    styleUrls: ['./agence-list.component.scss']
})
export class AgenceListComponent implements OnInit {
    agencies: any[] = [];
    loading = false;
    error: string | null = null;
    currentUser: any;
    isSuperAdmin = false;

    constructor(
        private agenceService: AgenceService,
        private authService: AuthService,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.loadCurrentUser();
    }

    private loadCurrentUser(): void {
        this.authService.getCurrentUser().subscribe({
            next: (user) => {
                this.currentUser = user;
                this.isSuperAdmin = user?.role === 'SUPER_ADMIN';
                this.loadAgencies();
            },
            error: (err) => {
                console.error('Error loading current user:', err);
                this.error = 'Erreur lors du chargement des informations utilisateur';
            }
        });
    }

    loadAgencies(): void {
        this.loading = true;
        this.error = null;

        if (this.isSuperAdmin) {
            this.agenceService.getAllAgences().subscribe({
                next: (agencies) => {
                    this.agencies = agencies;
                    this.loading = false;
                },
                error: (err) => {
                    console.error('Error loading agencies:', err);
                    this.error = 'Erreur lors du chargement des agences.';
                    this.loading = false;
                }
            });
        } else {
            this.agenceService.getMyAgency().subscribe({
                next: (agency) => {
                    this.agencies = [agency];
                    this.loading = false;
                },
                error: (err) => {
                    console.error('Error loading agency:', err);
                    this.error = 'Erreur lors du chargement de l\'agence.';
                    this.loading = false;
                }
            });
        }
    }

    addNewAgency(): void {
        this.router.navigate(['/agence/new']);
    }

    editAgency(id: string): void {
        this.router.navigate(['/agence', id, 'edit']);
    }

    deleteAgency(id: string): void {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette agence ?')) {
            this.agenceService.deleteAgence(id).subscribe({
                next: () => {
                    this.loadAgencies();
                },
                error: (err) => {
                    console.error('Error deleting agency:', err);
                    this.error = 'Erreur lors de la suppression de l\'agence.';
                }
            });
        }
    }

    viewAgency(id: string): void {
        this.router.navigate(['/agence', id]);
    }
} 