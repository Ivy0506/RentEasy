import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { NgIf, DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-client-details-dialog',
  standalone: true,
  imports: [
    MatButtonModule, 
    NgIf, 
    MatCardModule, 
    MatDividerModule, 
    MatIconModule, 
    DatePipe,
    MatDialogModule
  ],
  template: `
    <h2 mat-dialog-title style="background-color: #3f51b5; color: white; padding: 16px; margin: -24px -24px 16px -24px; border-radius: 4px 4px 0 0;">
      <mat-icon style="vertical-align: middle; margin-right: 8px;">person</mat-icon>
      Détails du Client
    </h2>
    
    <mat-dialog-content>
      <div *ngIf="data.client; else noClient">
        <mat-card>
          <mat-card-content>
            <h3 style="font-size: 16px; font-weight: bold; color: #3f51b5; margin-bottom: 12px;">
              Informations Personnelles
            </h3>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
              <div>
                <p><strong>Nom:</strong> {{ data.client.nom || 'Non spécifié' }}</p>
                <p><strong>Prénom:</strong> {{ data.client.prenom || 'Non spécifié' }}</p>
                <p><strong>Email:</strong> {{ data.client.email || 'Non spécifié' }}</p>
              </div>
              <div>
                <p><strong>Téléphone:</strong> {{ data.client.telephone || 'Non spécifié' }}</p>
                <p><strong>Date de naissance:</strong> 
                  {{ data.client.dateNaissance ? (data.client.dateNaissance | date) : 'Non spécifiée' }}
                </p>
              </div>
            </div>
            
            <mat-divider style="margin: 16px 0;"></mat-divider>
            
            <div *ngIf="data.client.adresse">
              <h3 style="font-size: 16px; font-weight: bold; color: #3f51b5; margin-bottom: 12px;">Adresse</h3>
              <p>{{ data.client.adresse }}</p>
              <p>{{ data.client.codePostal }} {{ data.client.ville }}, {{ data.client.pays || 'Tunisie' }}</p>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
      
      <ng-template #noClient>
        <div style="padding: 16px; background-color: #fff3cd; border-radius: 4px; color: #856404; margin-bottom: 16px;">
          <mat-icon style="vertical-align: middle; margin-right: 8px;">warning</mat-icon>
          Aucune information client disponible
        </div>
      </ng-template>
    </mat-dialog-content>
    
    <mat-dialog-actions align="end">
      <button mat-button color="primary" (click)="close()">Fermer</button>
    </mat-dialog-actions>
  `,
  styles: [`
    :host {
      display: block;
      max-width: 600px;
      width: 100%;
    }
    
    mat-dialog-content {
      max-height: 70vh;
      overflow-y: auto;
    }
    
    p {
      margin-bottom: 8px;
    }
  `]
})
export class ClientDetailsDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ClientDetailsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { client: any }
  ) {}

  close(): void {
    this.dialogRef.close();
  }
} 