import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiTestService {
  constructor(private http: HttpClient) {}

  // Méthode pour tester une connexion simple au backend
  testConnection(): Observable<any> {
    return this.http.get(`${environment.apiUrl}/auth/login`);
  }

  // Méthode pour tester la connexion avec authentification
  testAuthenticatedConnection(): Observable<any> {
    return this.http.get(`${environment.apiUrl}/vehicules`);
  }

  // Méthode pour vérifier l'état actuel du token
  checkTokenStatus(): { token: string | null, isValid: boolean, expiryDate: Date | null } {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return { token: null, isValid: false, expiryDate: null };
    }
    
    try {
      // Décodage du JWT (sans validation de signature)
      const tokenParts = token.split('.');
      if (tokenParts.length !== 3) {
        return { token, isValid: false, expiryDate: null };
      }
      
      const payload = JSON.parse(atob(tokenParts[1]));
      const expiryDate = new Date(payload.exp * 1000);
      const isValid = expiryDate > new Date();
      
      return { 
        token, 
        isValid, 
        expiryDate 
      };
    } catch (e) {
      console.error('Erreur lors du décodage du token:', e);
      return { token, isValid: false, expiryDate: null };
    }
  }

  // Méthode pour sauvegarder le token et les informations utilisateur
  saveAuthData(response: any): void {
    if (response && response.access_token && response.user) {
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('user', JSON.stringify(response.user));
      localStorage.setItem('userId', response.user.id.toString());
      console.log('Données d\'authentification sauvegardées avec succès');
    } else {
      console.error('Données d\'authentification incomplètes:', response);
    }
  }

  // Méthode pour effacer toutes les données d'authentification
  clearAuthData(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    console.log('Données d\'authentification effacées');
  }
  
  // Méthode pour tester l'inscription au backend
  testRegister(): Observable<any> {
    const testUser = {
      nom: 'Test',
      prenom: 'Utilisateur',
      email: `test${Date.now()}@example.com`, // Email unique pour éviter les conflits
      motDePasse: 'Test123!',
      telephone: '+21612345678',
      adresse: '123 Avenue de Test, Tunis',
      numeroPermis: `TP${Date.now()}`, // Numéro de permis unique
      dateDelivrancePermis: '2020-01-01',
      dateExpirationPermis: '2030-01-01',
      role: 'client'
    };
    
    console.log('Test d\'inscription avec l\'utilisateur:', testUser);
    return this.http.post(`${environment.apiUrl}/auth/register`, testUser);
  }
  
  // Méthode pour tester la connexion au backend
  testLogin(email: string, motDePasse: string): Observable<any> {
    console.log(`Test de connexion pour ${email}`);
    return this.http.post(`${environment.apiUrl}/auth/login`, { email, motDePasse });
  }
} 