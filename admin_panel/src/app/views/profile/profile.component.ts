import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/authService/auth.service';
import { AgenceService } from '../../services/agenceService/agence.service';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { User } from '../../models/user';
import { UserService } from '../../services/userService/user.service';
import { environment } from '../../../environments/environment';
import { Agence } from '../../models/agence';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  providers: [],
  template: `
    <div class="container mt-4">
      <div class="row">
        <div class="col-md-4">
          <div class="card">
            <div class="card-body text-center">
              <div class="profile-image mb-3">
                <img [src]="userImage || 'assets/images/default-avatar.png'" 
                     alt="Profile" 
                     class="rounded-circle"
                     style="width: 150px; height: 150px; object-fit: cover;">
                <div class="mt-3">
                  <button class="btn btn-outline-primary btn-sm" (click)="onImageClick()">
                    <i class="bi bi-camera"></i> Changer la photo
                  </button>
                  <input type="file" 
                         #fileInput 
                         style="display: none" 
                         accept="image/*"
                         (change)="onFileSelected($event)">
                </div>
              </div>
              <h4>{{ currentUser?.nom }} {{ currentUser?.prenom }}</h4>
              <p class="text-muted">{{ currentUser?.role === 'ADMIN_AGENCE' ? 'Administrateur Agence' : 
                currentUser?.role === 'SUPER_ADMIN' ? 'Super Administrateur' : 
                currentUser?.role }}</p>
              <div><i class="bi bi-envelope"></i> {{ currentUser?.email }}</div>
              <div><i class="bi bi-telephone"></i> {{ currentUser?.telephone }}</div>
            </div>
          </div>

          <!-- Tabs for more info -->
          <ul class="nav nav-tabs mt-4" id="profileTabs" role="tablist" *ngIf="currentUser?.role !== 'SUPER_ADMIN'">
            <li class="nav-item" role="presentation">
              <button class="nav-link active" id="agency-tab" data-bs-toggle="tab" data-bs-target="#agency" type="button" role="tab">
                Agence
              </button>
            </li>
          </ul>
          <div class="tab-content" id="profileTabsContent" *ngIf="currentUser?.role !== 'SUPER_ADMIN'">
            <div class="tab-pane fade show active p-3" id="agency" role="tabpanel">
              <h5>{{ mainAgence?.nom }}</h5>
              <div><i class="bi bi-geo-alt"></i> {{ mainAgence?.adresse }}</div>
              <div><i class="bi bi-building"></i> {{ mainAgence?.ville }}, {{ mainAgence?.pays }}</div>
              <div><i class="bi bi-telephone"></i> {{ mainAgence?.telephone }}</div>
              <div><i class="bi bi-envelope"></i> {{ mainAgence?.email }}</div>
              <div *ngIf="mainAgence?.image">
                <img [src]="mainAgence?.image" alt="Agence" class="img-fluid mt-2" style="max-height: 120px;">
              </div>
            </div>
          </div>
        </div>
        
        <div class="col-md-8">
          <div class="card">
            <div class="card-header">
              <h5 class="mb-0">Informations Personnelles</h5>
            </div>
            <div class="card-body">
              <form [formGroup]="profileForm" (ngSubmit)="updateProfile()">
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Nom</label>
                    <input type="text" class="form-control" formControlName="nom">
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Prénom</label>
                    <input type="text" class="form-control" formControlName="prenom">
                  </div>
                </div>
                
                <div class="mb-3">
                  <label class="form-label">Email</label>
                  <input type="email" class="form-control" formControlName="email">
                </div>
                
                <div class="mb-3">
                  <label class="form-label">Téléphone</label>
                  <input type="tel" class="form-control" formControlName="telephone">
                </div>

                <div *ngIf="currentUser?.role === 'ADMIN_AGENCE'">
                  <ng-container *ngIf="agences.length > 0; else loadingAgence">
                    <div class="mt-4" *ngFor="let agence of agences">
                      <h5>Informations Agence</h5>
                      <div class="card bg-light">
                        <div class="card-body">
                          <h6>{{ agence.nom }}</h6>
                          <p class="mb-1"><i class="bi bi-geo-alt"></i> {{ agence.adresse }}</p>
                          <p class="mb-1"><i class="bi bi-telephone"></i> {{ agence.telephone }}</p>
                          <p class="mb-1"><i class="bi bi-envelope"></i> {{ agence.email }}</p>
                          <img *ngIf="agence.image" [src]="agence.image" alt="Agence" class="img-fluid mb-2" style="max-height: 100px;">
                        </div>
                      </div>
                    </div>
                  </ng-container>
                  <ng-template #loadingAgence>
                    <div class="mt-4">
                      <div class="alert alert-info">Chargement des informations de l'agence...</div>
                    </div>
                  </ng-template>
                </div>

                <div class="mt-4">
                  <button type="submit" class="btn btn-primary" [disabled]="!profileForm.valid || !profileForm.dirty">
                    <i class="bi bi-save"></i> Enregistrer les modifications
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-image {
      position: relative;
      display: inline-block;
    }
    .profile-image img {
      border: 3px solid #fff;
      box-shadow: 0 0 10px rgba(0,0,0,0.1);
    }
  `]
})
export class ProfileComponent implements OnInit {
  profileForm!: FormGroup;
  currentUser: User | null = null;
  userImage: string | null = null;
  agences: Agence[] = [];
  mainAgence: Agence | null = null;
  loading = false;
  error: string | null = null;
  success: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private agenceService: AgenceService,
    private userService: UserService,
    private cdRef: ChangeDetectorRef
  ) {
    this.initForm();
  }

  private initForm(): void {
    this.profileForm = this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      telephone: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    console.log('ProfileComponent ngOnInit');
    this.loadUserProfile();
  }

  private mapToUser(user: any): User {
    return {
      id: user.id,
      email: user.email,
      nom: user.nom,
      prenom: user.prenom,
      telephone: user.telephone,
      role: user.role,
      actif: true,
      agenceId: user.agenceId,
      agences: user.agences || [],
      image: user.image,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  loadUserProfile(): void {
    console.log('loadUserProfile called');
    this.loading = true;
    this.authService.getCurrentUser().subscribe(
      (user) => {
        this.currentUser = this.mapToUser(user);
        this.userImage = this.currentUser.image
          ? environment.apiUrl + this.currentUser.image
          : 'assets/images/default-avatar.png';
        this.profileForm.patchValue({
          nom: this.currentUser.nom,
          prenom: this.currentUser.prenom,
          email: this.currentUser.email,
          telephone: this.currentUser.telephone
        });
        if (this.currentUser.agenceId) {
          this.agenceService.getAgence(this.currentUser.agenceId).subscribe({
            next: (agence: Agence) => {
              this.mainAgence = agence;
              this.agences = [agence];
              this.cdRef.detectChanges();
            },
            error: (error) => {
              this.error = 'Erreur lors du chargement de l\'agence';
            }
          });
        }
        this.loading = false;
      },
      (error) => {
        this.error = 'Erreur lors du chargement du profil';
        this.loading = false;
      }
    );
  }

  loadAgencyForAdmin(): void {
    // No longer needed, logic moved to loadUserProfile
  }

  onImageClick(): void {
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fileInput?.click();
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const formData = new FormData();
      formData.append('file', file);
      this.userService.uploadProfileImage(formData).subscribe({
        next: (response: any) => {
          let newImageUrl = '';
          if (response && response.imageUrl) {
            newImageUrl = response.imageUrl;
          } else if (response && response.data && response.data.image) {
            newImageUrl = response.data.image;
          }
          if (newImageUrl) {
            this.userImage = environment.apiUrl + newImageUrl + '?t=' + Date.now();
            if (this.currentUser) {
              this.currentUser.image = newImageUrl;
            }
            this.success = 'Photo de profil mise à jour !';
            setTimeout(() => this.success = null, 3000);
          }
        },
        error: (err) => {
          console.error('Error uploading image:', err);
        }
      });
    }
  }

  updateProfile(): void {
    if (this.profileForm.valid && this.currentUser) {
      const formData = this.profileForm.value;
      console.log('Updating profile with data:', formData);
      this.userService.updateProfile(this.currentUser.id, formData).subscribe({
        next: (response: User) => {
          this.currentUser = response;
          this.profileForm.markAsPristine();
          this.success = 'Profil mis à jour avec succès!';
          setTimeout(() => this.success = null, 3000);
        },
        error: (error: any) => {
          console.error('Error updating profile:', error);
          this.error = 'Erreur lors de la mise à jour du profil';
        }
      });
    }
  }
}
