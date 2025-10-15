import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, throwError, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: string;
  telephone?: string;
  adresse?: string;
  numeroPermis?: string;
  dateDelivrancePermis?: string;
  dateExpirationPermis?: string;
  actif?: boolean;
  dateInscription?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  
  // Utilisateur fictif pour tester
  private mockUser: User = {
    id: 'ed11b92d-d2e9-419e-ba50-de00a7e15c0f',
    nom: 'Ifaoui',
    prenom: 'Islem',
    email: environment.supportEmail,
    role: 'client',
    telephone: '+216 xx xxx xxx',
    adresse: '123 Rue de Tunis, Tunis',
    numeroPermis: '123456789',
    dateDelivrancePermis: '2020-01-01',
    dateExpirationPermis: '2030-01-01',
    actif: true,
    dateInscription: new Date().toISOString()
  };

  constructor(private http: HttpClient, private router: Router) {
    console.log('AuthService initialized');
    console.log('API URL:', this.apiUrl);
    console.log('Environment:', environment);
    this.checkCurrentAuth();
    // Initialiser l'utilisateur fictif pour le développement
    if (!this.isLoggedIn() && environment.production === false) {
      // Commenter cette ligne pour désactiver l'auto-connexion en développement
      // this.setMockUserForDevelopment();
    }
  }
  
  private checkCurrentAuth() {
    console.log('Checking current authentication state...');
    const token = localStorage.getItem('access_token');
    const user = localStorage.getItem('user');
    console.log('Current token exists:', !!token);
    if (token) {
      console.log('Token starts with:', token.substring(0, 20));
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          console.log('Token payload:', payload);
          console.log('Token expiration:', new Date(payload.exp * 1000));
        }
      } catch (e) {
        console.error('Error parsing token:', e);
      }
    }
    console.log('Current user exists:', !!user);
    if (user) {
      try {
        const userData = JSON.parse(user);
        console.log('User data:', { ...userData, token: userData.token ? 'REDACTED' : 'NO_TOKEN' });
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }
  }

  // Méthode pour simuler une connexion en développement
  private setMockUserForDevelopment() {
    localStorage.setItem('access_token', 'mock_token_for_development');
    localStorage.setItem('user', JSON.stringify(this.mockUser));
    localStorage.setItem('userId', this.mockUser.id.toString());
    console.log('Utilisateur de test connecté automatiquement en environnement de développement');
  }

  login(email: string, motDePasse: string): Observable<any> {
    console.log(`Attempting login for ${email}`);
    console.log('Login endpoint:', `${this.apiUrl}/login`);
    
    return this.http.post(`${this.apiUrl}/login`, { email, motDePasse }).pipe(
      tap((res: any) => {
        console.log('Login response received:', { ...res, access_token: res.access_token ? 'REDACTED' : 'NO_TOKEN' });
        
        // Handle token
        if (res && res.access_token) {
          // Ensure token has Bearer prefix
          const token = res.access_token.startsWith('Bearer ') ? res.access_token : `Bearer ${res.access_token}`;
          localStorage.setItem('access_token', token);
          console.log('Token stored successfully');
          
          try {
            const parts = token.replace('Bearer ', '').split('.');
            if (parts.length === 3) {
              const payload = JSON.parse(atob(parts[1]));
              console.log('Token payload:', payload);
              console.log('Token expiration:', new Date(payload.exp * 1000));
            }
          } catch (e) {
            console.error('Error parsing token:', e);
          }
        } else {
          console.warn('No token in response or incorrect format:', res);
          throw new Error('No token received from server');
        }
        
        // Handle user data
        if (res && res.user) {
          const userWithToken = { 
            ...res.user, 
            token: res.access_token.startsWith('Bearer ') ? res.access_token : `Bearer ${res.access_token}`
          };
          localStorage.setItem('user', JSON.stringify(userWithToken));
          localStorage.setItem('userId', res.user.id.toString());
          console.log('User data stored successfully');
        } else {
          console.warn('No user data in response');
          throw new Error('No user data received from server');
        }
      }),
      catchError((err) => {
        console.error('Login error:', err);
        if (err.error) {
          console.error('Error details:', err.error);
        }
        // Clear any partial auth data
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        localStorage.removeItem('userId');
        return throwError(() => err);
      })
    );
  }

  register(data: any): Observable<any> {
    console.log('Tentative d\'inscription avec les données:', data);
    
    // Version simulée pour le développement
    if (environment.production === false && !environment.useRealBackend) {
      console.log('Mode développement: inscription simulée');
      const newUser = {
        ...this.mockUser,
        id: 'ed11b92d-d2e9-419e-ba50-de00a7e15c0f',
        nom: data.nom || 'Nouveau',
        prenom: data.prenom || 'Utilisateur',
        email: data.email
      };
      return of({ user: newUser });
    }
    
    // Version réelle
    console.log(`Envoi de la requête d'inscription à ${this.apiUrl}/register`);
    
    return this.http.post(`${this.apiUrl}/register`, data).pipe(
      tap((response: any) => {
        console.log('Réponse d\'inscription reçue:', response);
      }),
      catchError((err) => {
        console.error('Erreur lors de l\'inscription:', err);
        // Log détaillé pour aider au débogage
        if (err.error) {
          console.error('Détails de l\'erreur:', err.error);
        }
        if (err.status) {
          console.error(`Statut HTTP: ${err.status} ${err.statusText}`);
        }
        return throwError(() => err);
      })
    );
  }

  logout() {
    console.log('Logging out user');
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    const token = localStorage.getItem('access_token');
    console.log('Checking login status. Token exists:', !!token);
    
    if (!token) {
      return false;
    }
    
    try {
      const tokenParts = token.split('.');
      if (tokenParts.length !== 3) {
        console.warn('Invalid token format');
        return false;
      }
      
      const payload = JSON.parse(atob(tokenParts[1]));
      console.log('Token payload:', payload);
      
      if (!payload.exp) {
        console.log('No expiration in token');
        return true;
      }
      
      const expirationDate = new Date(payload.exp * 1000);
      const isExpired = expirationDate <= new Date();
      
      console.log('Token expiration:', expirationDate);
      console.log('Is token expired:', isExpired);
      
      if (isExpired) {
        console.warn('Token has expired');
        this.logout();
        return false;
      }
      
      return true;
    } catch (e) {
      console.error('Error checking token:', e);
      return false;
    }
  }

  getUser(): User | null {
    const userStr = localStorage.getItem('user');
    console.log('Getting user. User data exists:', !!userStr);
    
    if (!userStr) return null;
    
    try {
      const user = JSON.parse(userStr) as User;
      console.log('User data retrieved:', { ...user, token: 'REDACTED' });
      return user;
    } catch (e) {
      console.error('Error parsing user data:', e);
      return null;
    }
  }

  updateUser(id: string, data: any): Observable<any> {
    console.log(`Mise à jour des informations de l'utilisateur #${id}:`, data);
    
    // Version simulée pour le développement
    if (environment.production === false) {
      console.log('Mode développement: mise à jour simulée');
      const updatedUser = { ...this.getUser(), ...data };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      localStorage.setItem('userId', updatedUser.id.toString());
      return of(updatedUser);
    }
    
    // Version réelle
    return this.http.put(`${environment.apiUrl}/users/${id}`, data).pipe(
      tap((res: any) => {
        localStorage.setItem('user', JSON.stringify(res));
        localStorage.setItem('userId', res.id.toString());
      }),
      catchError((err) => throwError(() => err))
    );
  }

  deleteUser(id: string): Observable<any> {
    console.log(`Suppression de l'utilisateur #${id}`);
    
    // Version simulée pour le développement
    if (environment.production === false) {
      console.log('Mode développement: suppression simulée');
      this.logout();
      return of({ success: true });
    }
    
    // Version réelle
    return this.http.delete(`${environment.apiUrl}/users/${id}`).pipe(
      catchError((err) => throwError(() => err))
    );
  }

  getUserProfile(): Observable<any> {
    const userId = localStorage.getItem('userId');
    console.log(`Récupération du profil de l'utilisateur #${userId}`);
    
    // Version simulée pour le développement
    if (environment.production === false) {
      console.log('Mode développement: récupération de profil simulée');
      return of(this.getUser());
    }
    
    // Version réelle
    return this.http.get(`${environment.apiUrl}/users/${userId}`).pipe(
      catchError((err) => throwError(() => err))
    );
  }

  // Getter pour récupérer l'ID de l'utilisateur actuel
  get currentUserId(): string | null {
    const userId = localStorage.getItem('userId');
    return userId;
  }

  // Getter pour récupérer l'utilisateur actuel
  get currentUser(): User | null {
    return this.getUser();
  }
  
  // Validation de l'ID utilisateur
  validateUserId(): boolean {
    const userId = this.currentUserId;
    if (!userId) {
      console.error('ID utilisateur non trouvé');
      return false;
    }
    
    // Vérifier que l'ID est non vide et a une longueur raisonnable
    if (userId.trim() === '' || userId.length < 5) {
      console.error('ID utilisateur invalide:', userId);
      return false;
    }
    
    return true;
  }

  // Méthode pour demander la réinitialisation du mot de passe
  requestPasswordReset(email: string): Observable<any> {
    console.log(`Demande de réinitialisation de mot de passe pour ${email}`);
    
    // Version simulée pour le développement
    if (environment.production === false && !environment.useRealBackend) {
      console.log('Mode développement: demande de réinitialisation simulée');
      return of({ message: "Si cet email existe, un lien de réinitialisation a été envoyé." });
    }
    
    // Version réelle
    return this.http.post(`${this.apiUrl}/request-password-reset`, { email }).pipe(
      tap(response => {
        console.log('Réponse du serveur pour la demande de réinitialisation:', response);
      }),
      catchError((err) => {
        console.error('Erreur lors de la demande de réinitialisation:', err);
        return throwError(() => err);
      })
    );
  }

  // Méthode pour réinitialiser le mot de passe avec le token
  resetPassword(token: string, newPassword: string): Observable<any> {
    console.log('Réinitialisation du mot de passe avec token');
    console.log('Token:', token);
    
    // Version simulée pour le développement
    if (environment.production === false && !environment.useRealBackend) {
      console.log('Mode développement: réinitialisation de mot de passe simulée');
      return of({ message: "Mot de passe réinitialisé avec succès" });
    }
    
    // Version réelle - avec le format attendu par l'API
    const payload = { token, newPassword };
    console.log('Payload envoyé au serveur:', payload);
    
    return this.http.post(`${this.apiUrl}/reset-password`, payload).pipe(
      tap(response => {
        console.log('Réponse du serveur pour la réinitialisation:', response);
      }),
      catchError((err) => {
        console.error('Erreur lors de la réinitialisation du mot de passe:', err);
        if (err.error) {
          console.error('Détails de l\'erreur:', err.error);
        }
        return throwError(() => err);
      })
    );
  }

  // Méthode pour rafraîchir les données utilisateur depuis l'API
  refreshUserData(): Observable<User> {
    const userId = this.currentUserId;
    if (!userId) {
      return throwError(() => new Error('ID utilisateur non trouvé'));
    }
    
    // En mode développement, simuler la récupération des données
    if (environment.production === false) {
      return of(this.mockUser);
    }
    
    // Version réelle - récupérer les données depuis l'API
    return this.http.get<User>(`${environment.apiUrl}/users/${userId}`).pipe(
      tap((userData: User) => {
        // Mettre à jour le stockage local avec les données fraîches
        localStorage.setItem('user', JSON.stringify(userData));
      }),
      catchError((err) => {
        console.error('Erreur lors du rafraîchissement des données utilisateur:', err);
        return throwError(() => err);
      })
    );
  }

  deleteProfile(): Observable<any> {
    const userId = localStorage.getItem('userId');
    if (!userId) return throwError(() => new Error('Utilisateur non connecté'));
    // Version simulée pour le développement
    if (environment.production === false) {
      this.logout();
      return of({ success: true, message: 'Profil supprimé (simulation).' });
    }
    return this.http.delete(`${environment.apiUrl}/users/profile/delete`).pipe(
      catchError((err) => throwError(() => err))
    );
  }
  
  // Méthode pour changer le mot de passe de l'utilisateur
  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    console.log('Changement de mot de passe demandé');
    
    // Version simulée pour le développement
    if (environment.production === false && !environment.useRealBackend) {
      console.log('Mode développement: changement de mot de passe simulé');
      return of({ message: "Mot de passe changé avec succès (simulation)" });
    }
    
    // Version réelle
    const data = {
      currentPassword: currentPassword,
      newPassword: newPassword
    };
    
    return this.http.post(`${environment.apiUrl}/users/profile/change-password`, data).pipe(
      tap(response => {
        console.log('Réponse du serveur pour le changement de mot de passe:', response);
      }),
      catchError((err) => {
        console.error('Erreur lors du changement de mot de passe:', err);
        return throwError(() => err);
      })
    );
  }
}
