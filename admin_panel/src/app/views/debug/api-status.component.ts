import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AgenceService } from '../../services/agenceService/agence.service';
import { MarqueService } from '../../services/marqueService/marque.service';
import { ModeleService } from '../../services/modeleService/modele.service';
import { UserService } from '../../services/userService/user.service';
import { VehiculeService } from '../../services/vehiculeService/vehicule.service';
import { Vehicule } from '../../models/vehicule';

interface EndpointStatus {
    name: string;
    status: 'success' | 'error' | 'loading';
    message: string;
    data?: any;
}

@Component({
    selector: 'app-api-status',
    standalone: true,
    imports: [CommonModule, HttpClientModule],
    template: `
    <div class="container mt-4">
      <h2>API Status Dashboard</h2>
      
      <div class="alert alert-info">
        <strong>Current API URL:</strong> {{apiUrl}}
      </div>
      
      <div class="row mb-3">
        <div class="col-md-12">
          <button class="btn btn-primary" (click)="testAllEndpoints()">Test All Endpoints</button>
        </div>
      </div>
      
      <div class="row">
        <div class="col-md-4 mb-3" *ngFor="let status of endpointStatuses">
          <div class="card" [ngClass]="{'border-success': status.status === 'success', 'border-danger': status.status === 'error'}">
            <div class="card-header" [ngClass]="{'bg-success text-white': status.status === 'success', 'bg-danger text-white': status.status === 'error'}">
              {{status.name}}
              <span *ngIf="status.status === 'loading'" class="spinner-border spinner-border-sm ms-2" role="status"></span>
            </div>
            <div class="card-body">
              <p [ngClass]="{'text-success': status.status === 'success', 'text-danger': status.status === 'error'}">
                {{status.message}}
              </p>
              <div *ngIf="status.data && status.status === 'success'" class="mt-3">
                <small class="text-muted">Items found: {{Array.isArray(status.data) ? status.data.length : 1}}</small>
                <button class="btn btn-sm btn-outline-secondary ms-2" (click)="status.showDetails = !status.showDetails">
                  {{status.showDetails ? 'Hide' : 'Show'}} Details
                </button>
                <pre *ngIf="status.showDetails" class="bg-light p-2 mt-2 small" style="max-height: 200px; overflow-y: auto">{{status.data | json}}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ApiStatusComponent implements OnInit {
    apiUrl = environment.apiUrl;
    Array = Array; // To use Array.isArray in the template

    endpointStatuses: (EndpointStatus & { showDetails?: boolean })[] = [
        { name: 'Agences', status: 'loading', message: 'Not tested' },
        { name: 'Marques', status: 'loading', message: 'Not tested' },
        { name: 'Modèles', status: 'loading', message: 'Not tested' },
        { name: 'Utilisateurs', status: 'loading', message: 'Not tested' },
        { name: 'Véhicules', status: 'loading', message: 'Not tested' }
    ];

    constructor(
        private agenceService: AgenceService,
        private marqueService: MarqueService,
        private modeleService: ModeleService,
        private userService: UserService,
        private vehiculeService: VehiculeService
    ) { }

    ngOnInit(): void {
        // Optionally auto-test on load
    }

    testAllEndpoints(): void {
        this.testAgences();
        this.testMarques();
        this.testModeles();
        this.testUsers();
        this.testVehicules();
    }

    testAgences(): void {
        const status = this.getStatusByName('Agences');
        if (!status) return;

        status.status = 'loading';
        status.message = 'Testing...';
        status.data = undefined;

        this.agenceService.getAllAgences().subscribe({
            next: (data) => {
                status.status = 'success';
                status.message = `Successfully retrieved ${data.length} agencies`;
                status.data = data;
            },
            error: (error) => {
                status.status = 'error';
                status.message = `Error: ${error.message || 'Unknown error'}`;
            }
        });
    }

    testMarques(): void {
        const status = this.getStatusByName('Marques');
        if (!status) return;

        status.status = 'loading';
        status.message = 'Testing...';
        status.data = undefined;

        this.marqueService.getMarques().subscribe({
            next: (data) => {
                status.status = 'success';
                status.message = `Successfully retrieved ${data.length} marques`;
                status.data = data;
            },
            error: (error) => {
                status.status = 'error';
                status.message = `Error: ${error.message || 'Unknown error'}`;
            }
        });
    }

    testModeles(): void {
        const status = this.getStatusByName('Modèles');
        if (!status) return;

        status.status = 'loading';
        status.message = 'Testing...';
        status.data = undefined;

        this.modeleService.getAllModeles().subscribe({
            next: (data) => {
                status.status = 'success';
                status.message = `Successfully retrieved ${data.length} modèles`;
                status.data = data;
            },
            error: (error) => {
                status.status = 'error';
                status.message = `Error: ${error.message || 'Unknown error'}`;
            }
        });
    }

    testUsers(): void {
        const status = this.getStatusByName('Utilisateurs');
        if (!status) return;

        status.status = 'loading';
        status.message = 'Testing...';
        status.data = undefined;

        this.userService.getAllUsers().subscribe({
            next: (data) => {
                status.status = 'success';
                status.message = `Successfully retrieved ${data.length} users`;
                status.data = data;
            },
            error: (error) => {
                status.status = 'error';
                status.message = `Error: ${error.message || 'Unknown error'}`;
            }
        });
    }

    testVehicules(): void {
        const status = this.getStatusByName('Véhicules');
        if (!status) return;

        status.status = 'loading';
        status.message = 'Testing...';
        status.data = undefined;

        this.vehiculeService.getAllVehicules().subscribe({
            next: (data) => {
                // Fix: Handle response correctly whether it's an array or has data property
                const vehicules = (data ? data : []);

                status.status = 'success';
                status.message = `Successfully retrieved ${vehicules.length} véhicules`;
                status.data = vehicules;
            },
            error: (error) => {
                status.status = 'error';
                status.message = `Error: ${error.message || 'Unknown error'}`;
            }
        });
    }

    private getStatusByName(name: string): (EndpointStatus & { showDetails?: boolean }) | undefined {
        return this.endpointStatuses.find(status => status.name === name);
    }
} 