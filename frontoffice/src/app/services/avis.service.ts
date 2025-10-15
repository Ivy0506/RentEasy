import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { map } from 'rxjs/operators';

export interface Avis {
  id: number;
  note: number;
  commentaire: string;
  client: {
    id: string;
    nom: string;
    prenom: string;
    email: string;
  } | null;
  vehicule: {
    id: number;
    marque?: any;
    modele?: any;
  } | null;
  createdAt?: string;
}

export interface AvisCreateDto {
  note: number;
  commentaire: string;
  vehiculeId: number;
}

@Injectable({
  providedIn: 'root'
})
export class AvisService {
  private apiUrl = `${environment.apiUrl}/avis`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // Récupérer tous les avis
  getAllAvis(): Observable<Avis[]> {
    return this.http.get<Avis[]>(this.apiUrl);
  }
  
  // Récupérer les avis d'un véhicule particulier
  getAvisByVehicule(vehiculeId: number): Observable<Avis[]> {
    console.log(`Service AvisService: Récupération des avis pour le véhicule #${vehiculeId}`);
    // Récupérer tous les avis et filtrer côté client pour le véhicule spécifique
    return this.http.get<Avis[]>(`${this.apiUrl}`).pipe(
      map((avis: Avis[]) => {
        const filteredAvis = avis.filter(a => a.vehicule && a.vehicule.id === vehiculeId);
        console.log(`${filteredAvis.length} avis trouvés pour le véhicule #${vehiculeId}`);
        return filteredAvis;
      })
    );
  }
  
  // Récupérer les avis du client connecté
  getMesAvis(): Observable<Avis[]> {
    return this.http.get<Avis[]>(`${this.apiUrl}/me`);
  }
  
  // Ajouter un avis
  createAvis(avisDto: AvisCreateDto): Observable<Avis> {
    console.log('Création d\'un nouvel avis:', avisDto);
    return this.http.post<Avis>(this.apiUrl, avisDto);
  }
  
  // Supprimer un avis
  deleteAvis(avisId: number): Observable<void> {
    console.log(`Suppression de l'avis #${avisId}`);
    return this.http.delete<void>(`${this.apiUrl}/${avisId}`);
  }

  // Formater la note en étoiles (pour l'affichage)
  formatRating(note: number): string {
    let stars = '';
    for (let i = 0; i < 5; i++) {
      if (i < note) {
        stars += '★'; // Étoile pleine
      } else {
        stars += '☆'; // Étoile vide
      }
    }
    return stars;
  }
} 