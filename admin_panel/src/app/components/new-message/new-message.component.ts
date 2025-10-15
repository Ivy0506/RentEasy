import { Component, OnInit, Inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MessageService } from '../../services/message.service';
import { AuthService } from '../../services/authService/auth.service';
import { CreateMessageDto } from '../../models/create-message.model';
import { User } from '../../models/user.model';
import { Agence } from '../../models/agence';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-new-message',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDialogModule
  ],
  template: `
    <div class="dialog-container">
      <h2 mat-dialog-title>
        <span>Nouveau message</span>
        <button mat-icon-button (click)="onCancel()">
          <mat-icon>close</mat-icon>
        </button>
      </h2>
      
      <div class="mat-dialog-content">
        <form [formGroup]="messageForm" (ngSubmit)="onSubmit()">
          <div *ngIf="currentUserRole !== 'ADMIN_AGENCE'">
            <!-- Show recipient selection for Super Admin -->
            <mat-form-field *ngIf="currentUserRole === 'SUPER_ADMIN'" appearance="outline">
              <mat-label>Destinataire</mat-label>
              <mat-select formControlName="destinataireId" required>
                <mat-option *ngFor="let recipient of recipients" [value]="recipient.id">
                  {{recipient.prenom}} {{recipient.nom}}
                </mat-option>
              </mat-select>
              <mat-error *ngIf="messageForm.get('destinataireId')?.hasError('required')">
                Veuillez sélectionner un destinataire
              </mat-error>
            </mat-form-field>

            <!-- Show agency selection for Client -->
            <mat-form-field *ngIf="currentUserRole === 'CLIENT'" appearance="outline">
              <mat-label>Agence destinataire</mat-label>
              <mat-select formControlName="agenceId" required>
                <mat-option *ngFor="let agency of agencies" [value]="agency.id">
                  {{agency.nom}}
                </mat-option>
              </mat-select>
              <mat-error *ngIf="messageForm.get('agenceId')?.hasError('required')">
                Veuillez sélectionner une agence
              </mat-error>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Sujet</mat-label>
            <input matInput formControlName="sujet" placeholder="Entrez le sujet du message">
            <mat-error *ngIf="messageForm.get('sujet')?.hasError('required')">
              Le sujet est requis
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Message</mat-label>
            <textarea matInput formControlName="contenu" 
                      placeholder="Écrivez votre message ici..."
                      rows="4"></textarea>
            <mat-error *ngIf="messageForm.get('contenu')?.hasError('required')">
              Le message ne peut pas être vide
            </mat-error>
          </mat-form-field>
        </form>
      </div>

      <div class="mat-dialog-actions">
        <button mat-button (click)="onCancel()" [disabled]="isSubmitting">
          Annuler
        </button>
        <button mat-raised-button color="primary" 
                (click)="onSubmit()"
                [disabled]="!messageForm.valid || isSubmitting">
          <span *ngIf="!isSubmitting">Envoyer</span>
          <mat-progress-spinner
            *ngIf="isSubmitting"
            mode="indeterminate"
            diameter="20">
          </mat-progress-spinner>
        </button>
      </div>
    </div>
  `,
  styleUrls: ['./new-message.component.scss']
})
export class NewMessageComponent implements OnInit {
  messageForm!: FormGroup;
  recipients: User[] = [];
  agencies: Agence[] = [];
  currentUserRole: string | null;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private messageService: MessageService,
    private authService: AuthService,
    public dialogRef: MatDialogRef<NewMessageComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { recipients: User[], agencies: Agence[], currentUserRole: string | null }
  ) {
    this.currentUserRole = this.data.currentUserRole;
    this.recipients = this.data.recipients;
    this.agencies = this.data.agencies;
  }

  ngOnInit() {
    this.messageForm = this.fb.group({
      sujet: ['', [Validators.required]],
      contenu: ['', [Validators.required]],
      destinataireId: [null],
      agenceId: [null]
    });

    // Add conditional validators based on user role
    if (this.currentUserRole === 'SUPER_ADMIN') {
      this.messageForm.get('destinataireId')?.setValidators([Validators.required]);
    } else if (this.currentUserRole === 'CLIENT') {
      this.messageForm.get('agenceId')?.setValidators([Validators.required]);
    }
  }

  onSubmit() {
    if (this.messageForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      const messageData: CreateMessageDto = {
        sujet: this.messageForm.value.sujet,
        contenu: this.messageForm.value.contenu
      };

      if (this.currentUserRole === 'CLIENT') {
        messageData.agenceId = this.messageForm.value.agenceId;
      } else if (this.currentUserRole === 'SUPER_ADMIN') {
        messageData.destinataireId = this.messageForm.value.destinataireId;
      }
      
      this.messageService.sendMessage(messageData)
        .subscribe({
          next: (response) => {
            console.log('Message sent successfully:', response);
            this.dialogRef.close('sent');
          },
          error: (error) => {
            console.error('Error sending message:', error);
            this.isSubmitting = false;
          },
          complete: () => {
            this.isSubmitting = false;
          }
        });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
} 