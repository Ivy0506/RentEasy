import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DebugService } from '../../services/debug.service';
import { HttpClientModule, HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-debug',
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  template: `
    <div class="container mt-4">
      <h2>API Endpoint Debug</h2>
      
      <div class="alert alert-info">
        <strong>Current API URL:</strong> {{apiUrl}}
      </div>
      
      <div class="row">
        <div class="col-md-4 mb-3">
          <div class="card">
            <div class="card-header">Agences</div>
            <div class="card-body">
              <button class="btn btn-primary mb-2" (click)="testAgences()">Test /agences Endpoint</button>
              <button class="btn btn-primary mb-2" (click)="testAgence()">Test /agence Endpoint</button>
              <button class="btn btn-primary mb-2" (click)="testAgencyPath()">Test /agency Endpoint</button>
              <button class="btn btn-primary mb-2" (click)="testAgenciesPath()">Test /agencies Endpoint</button>
              <div *ngIf="agencesResult" class="mt-3">
                <pre class="bg-light p-2">{{agencesResult | json}}</pre>
              </div>
              <div *ngIf="agencesError" class="mt-3 text-danger">
                {{agencesError}}
              </div>
            </div>
          </div>
        </div>
        
        <div class="col-md-4 mb-3">
          <div class="card">
            <div class="card-header">Marques</div>
            <div class="card-body">
              <button class="btn btn-primary mb-2" (click)="testMarques()">Test Marques Endpoint</button>
              <button class="btn btn-primary" (click)="testVehiculeMarques()">Test Vehicule Marques Endpoint</button>
              <div *ngIf="marquesResult" class="mt-3">
                <pre class="bg-light p-2">{{marquesResult | json}}</pre>
              </div>
              <div *ngIf="marquesError" class="mt-3 text-danger">
                {{marquesError}}
              </div>
            </div>
          </div>
        </div>
        
        <div class="col-md-4 mb-3">
          <div class="card">
            <div class="card-header">Modeles</div>
            <div class="card-body">
              <button class="btn btn-primary mb-2" (click)="testModeles()">Test Modeles Endpoint</button>
              <button class="btn btn-primary mb-2" (click)="testVehiculeModeles()">Test Vehicule Modeles Endpoint</button>
              <button class="btn btn-primary" (click)="testVehiculeModelesMarques()">Test Modeles-Marques Endpoint</button>
              <div *ngIf="modelesResult" class="mt-3">
                <pre class="bg-light p-2">{{modelesResult | json}}</pre>
              </div>
              <div *ngIf="modelesError" class="mt-3 text-danger">
                {{modelesError}}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="row mt-3">
        <div class="col-md-4 mb-3">
          <div class="card">
            <div class="card-header">Users</div>
            <div class="card-body">
              <button class="btn btn-primary mb-2" (click)="testUsersEndpoint()">Test /users Endpoint</button>
              <button class="btn btn-primary mb-2" (click)="testAdminAgenceUsers()">Test Admin Agence Users</button>
              <div *ngIf="usersResult" class="mt-3">
                <pre class="bg-light p-2">{{usersResult | json}}</pre>
              </div>
              <div *ngIf="usersError" class="mt-3 text-danger">
                {{usersError}}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DebugComponent {
  apiUrl = environment.apiUrl;

  agencesResult: any;
  agencesError: string | null = null;

  marquesResult: any;
  marquesError: string | null = null;

  modelesResult: any;
  modelesError: string | null = null;

  usersResult: any;
  usersError: string | null = null;

  constructor(
    private debugService: DebugService,
    private http: HttpClient
  ) { }

  testAgences() {
    this.agencesResult = null;
    this.agencesError = null;

    this.http.get(`${this.apiUrl}/agences`).subscribe({
      next: (data) => {
        this.agencesResult = data;
        console.log('Test /agences success:', data);
      },
      error: (error) => {
        console.error('Error testing /agences endpoint:', error);
        this.agencesError = `${error.status} ${error.statusText}: ${error.message}`;
      }
    });
  }

  testAgence() {
    this.agencesResult = null;
    this.agencesError = null;

    this.http.get(`${this.apiUrl}/agence`).subscribe({
      next: (data) => {
        console.log('Test /agence success:', data);
      },
      error: (error) => {
        console.error('Error testing /agence endpoint:', error);
      }
    });
  }

  testAgencyPath() {
    this.agencesResult = null;
    this.agencesError = null;

    this.http.get(`${this.apiUrl}/agency`).subscribe({
      next: (data) => {
        this.agencesResult = data;
        console.log('Test /agency success:', data);
      },
      error: (error) => {
        console.error('Error testing /agency endpoint:', error);
        this.agencesError = `${error.status} ${error.statusText}: ${error.message}`;
      }
    });
  }

  testAgenciesPath() {
    this.agencesResult = null;
    this.agencesError = null;

    this.http.get(`${this.apiUrl}/agencies`).subscribe({
      next: (data) => {
        this.agencesResult = data;
        console.log('Test /agencies success:', data);
      },
      error: (error) => {
        console.error('Error testing /agencies endpoint:', error);
        this.agencesError = `${error.status} ${error.statusText}: ${error.message}`;
      }
    });
  }

  testMarques() {
    this.marquesResult = null;
    this.marquesError = null;

    this.debugService.testMarquesEndpoint().subscribe({
      next: (data) => {
        this.marquesResult = data;
      },
      error: (error) => {
        console.error('Error testing marques endpoint:', error);
        this.marquesError = error.message || 'An error occurred testing the marques endpoint';
      }
    });
  }

  testVehiculeMarques() {
    this.marquesResult = null;
    this.marquesError = null;

    this.debugService.testVehiculeMarquesEndpoint().subscribe({
      next: (data) => {
        this.marquesResult = data;
      },
      error: (error) => {
        console.error('Error testing vehicule marques endpoint:', error);
        this.marquesError = error.message || 'An error occurred testing the vehicule marques endpoint';
      }
    });
  }

  testModeles() {
    this.modelesResult = null;
    this.modelesError = null;

    this.debugService.testModelesEndpoint().subscribe({
      next: (data) => {
        this.modelesResult = data;
      },
      error: (error) => {
        console.error('Error testing modeles endpoint:', error);
        this.modelesError = error.message || 'An error occurred testing the modeles endpoint';
      }
    });
  }

  testVehiculeModeles() {
    this.modelesResult = null;
    this.modelesError = null;

    this.debugService.testVehiculeModelesEndpoint().subscribe({
      next: (data) => {
        this.modelesResult = data;
      },
      error: (error) => {
        console.error('Error testing vehicule modeles endpoint:', error);
        this.modelesError = error.message || 'An error occurred testing the vehicule modeles endpoint';
      }
    });
  }

  testVehiculeModelesMarques() {
    this.modelesResult = null;
    this.modelesError = null;

    this.debugService.testVehiculeModelesMarquesEndpoint().subscribe({
      next: (data) => {
        this.modelesResult = data;
      },
      error: (error) => {
        console.error('Error testing vehicule modeles-marques endpoint:', error);
        this.modelesError = error.message || 'An error occurred testing the vehicule modeles-marques endpoint';
      }
    });
  }

  testUsersEndpoint() {
    this.usersResult = null;
    this.usersError = null;

    const headers = this.createAuthHeaders();
    this.http.get(`${this.apiUrl}/users`, { headers }).subscribe({
      next: (data) => {
        this.usersResult = data;
        console.log('Test /users success:', data);
      },
      error: (error) => {
        console.error('Error testing /users endpoint:', error);
        this.usersError = `${error.status} ${error.statusText}: ${error.message}`;
      }
    });
  }

  testAdminAgenceUsers() {
    this.usersResult = null;
    this.usersError = null;

    const headers = this.createAuthHeaders();
    this.http.get(`${this.apiUrl}/users?role=admin_agence`, { headers }).subscribe({
      next: (data) => {
        this.usersResult = data;
        console.log('Test admin_agence users success:', data);
      },
      error: (error) => {
        console.error('Error testing admin_agence users endpoint:', error);
        this.usersError = `${error.status} ${error.statusText}: ${error.message}`;
      }
    });
  }

  private createAuthHeaders() {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }
} 