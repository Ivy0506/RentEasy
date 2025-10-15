import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Vehicule } from '../models/vehicule.model';

export interface Promotion {
  id: number;
  pourcentage: number;
  disponibilite: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  prixOriginal: number;
  prixReduit: number;
  vehicule: {
    id: number;
    couleur: string;
    matricule: string;
    tarifJournalier: number;
    disponible: boolean;
    imageUrl: string;
    annee: number;
    carburant: string;
    transmission: string;
    boite: string;
    kilometrage: number;
    modele?: {
      id: number;
      nom: string;
      imageUrl: string;
      description: string;
      active: boolean;
    };
    marque?: {
      id: number;
      nom: string;
      logoUrl: string;
      description: string;
      active: boolean;
    };
    categorie?: {
      id: number;
      nom: string;
      description: string;
    };
    agence: {
      id: string;
      nom: string;
      email: string;
      ville: string;
      pays: string;
      image: string;
    };
  };
  adminAgence: {
    id: string;
    nom: string;
    prenom: string;
    email: string;
    role: string;
  };
}

export interface VehiculeWithPromotion extends Vehicule {
  marque: string | { id: number; nom: string };
  modele: string | { id: number; nom: string };
  hasPromotion: boolean;
  prixOriginal?: number;
  prixPromo?: number;
  pourcentageReduction?: number;
  promotion?: {
    id: number;
    pourcentageReduction: number;
    dateDebut: string;
    dateFin: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class PromotionService {
  private apiUrl = `${environment.apiUrl}/promotions`;

  constructor(private http: HttpClient) {
    console.log('PromotionService initialized with URL:', this.apiUrl);
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  private handleError(error: HttpErrorResponse) {
    console.error('Erreur détaillée de promotion:', {
      status: error.status,
      statusText: error.statusText,
      url: error.url,
      error: error.error,
      message: error.message
    });
    return throwError(() => error);
  }

  // Récupérer toutes les promotions
  getPromotions(): Observable<Promotion[]> {
    console.log('Récupération des promotions depuis:', this.apiUrl);
    return this.http.get<Promotion[]>(this.apiUrl, {
      headers: this.getHeaders()
    }).pipe(
      tap(promotions => console.log('Promotions récupérées:', promotions)),
      catchError(this.handleError)
    );
  }

  // Récupérer une promotion spécifique
  getPromotion(id: number): Observable<Promotion> {
    const url = `${this.apiUrl}/${id}`;
    console.log('Récupération de la promotion:', url);
    return this.http.get<Promotion>(url, {
      headers: this.getHeaders()
    }).pipe(
      tap(promotion => console.log('Promotion récupérée:', promotion)),
      catchError(this.handleError)
    );
  }

  // Alias pour getPromotionById (pour compatibilité)
  getPromotionById(id: number): Observable<Promotion> {
    return this.getPromotion(id);
  }

  // Récupérer les informations d'un véhicule avec sa promotion
  getVehiculeWithPromotion(vehiculeId: number): Observable<VehiculeWithPromotion> {
    const url = `${environment.apiUrl}/vehicules/${vehiculeId}/promotion`;
    console.log('Récupération des promotions pour le véhicule:', url);
    return this.http.get<VehiculeWithPromotion>(url, {
      headers: this.getHeaders()
    }).pipe(
      tap(result => console.log('Résultat promotion véhicule:', result)),
      catchError(this.handleError)
    );
  }

  // Récupérer tous les véhicules avec leurs infos de promotion
  getVehiculesWithPromotions(): Observable<VehiculeWithPromotion[]> {
    return this.http.get<VehiculeWithPromotion[]>(`${this.apiUrl}/vehicules/with-promotions`, {
      headers: this.getHeaders()
    });
  }

  createPromotion(createPromotionDto: any): Observable<any> {
    return this.http.post(this.apiUrl, createPromotionDto, {
      headers: this.getHeaders()
    }).pipe(
      tap((response: any) => {
        // Créer une notification avec les données du véhicule
        const vehicule = response.vehicule;
        const title = 'Nouvelle Promotion';
        const message = vehicule 
          ? `Une nouvelle promotion est disponible sur le véhicule ${vehicule.marque?.nom ?? ''} ${vehicule.modele?.nom ?? ''}`.trim() 
          : 'Nouvelle promotion disponible !';

        const notificationData = {
          vehiculeId: vehicule?.id,
          promotionId: response.id,
          pourcentage: createPromotionDto.pourcentage,
          vehicule: {
            marque: vehicule?.marque?.nom,
            modele: vehicule?.modele?.nom
          }
        };

        // La notification sera créée côté backend
        console.log('Notification data prepared:', notificationData);
      }),
      catchError(this.handleError)
    );
  }
} 