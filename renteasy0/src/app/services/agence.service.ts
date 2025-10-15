import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Agence {
  id: string;
  nom: string;
  email: string;
  matriculeFiscal: string;
  telephone: string;
  adresse: string;
  ville: string;
  pays: string;
  codePostal: number;
  horairesOuverture: string;
  horairesFermeture: string;
  image: string;
  adminAgenceId: string;
  vehicules?: any[]; // On peut créer une interface plus détaillée si nécessaire
}

@Injectable({
  providedIn: 'root'
})
export class AgenceService {
  private apiUrl = `${environment.apiUrl}/agence`;

  constructor(private http: HttpClient) {}

  // Récupérer toutes les agences
  getAllAgences(): Observable<Agence[]> {
    return this.http.get<Agence[]>(this.apiUrl);
  }

  // Récupérer une agence par son ID
  getAgenceById(id: string): Observable<Agence> {
    return this.http.get<Agence>(`${this.apiUrl}/${id}`);
  }

  // Récupérer les véhicules d'une agence
  getVehiculesByAgence(id: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${id}/vehicules`);
  }

  // Formater les heures d'ouverture pour l'affichage
  formatHoraires(horairesOuverture: string, horairesFermeture: string): string {
    try {
      // Convertir le format HH:MM:SS en format plus lisible
      const ouverture = horairesOuverture.split(':').slice(0, 2).join('h');
      const fermeture = horairesFermeture.split(':').slice(0, 2).join('h');
      return `${ouverture} - ${fermeture}`;
    } catch (e) {
      return `${horairesOuverture} - ${horairesFermeture}`;
    }
  }
} 