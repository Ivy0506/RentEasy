import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  role: 'CLIENT' | 'ADMIN_AGENCE' | 'SUPER_ADMIN';
  token?: string;
}

export interface RegisterRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  telephone: string;
  adresse: string;
  role?: string;
  // Champs spécifiques pour les clients
  numeroPermis: string;
  dateDelivrancePermis: string;
  dateExpirationPermis: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  private currentUserSubject = new BehaviorSubject<User | null>(this.getUserFromStorage());
  currentUser$ = this.currentUserSubject.asObservable();
  isLoggedIn$ = this.currentUserSubject.pipe(map(user => !!user));

  constructor(private http: HttpClient) {}

  register(userData: RegisterRequest): Observable<any> {
    // Assurez-vous que le rôle par défaut est 'client' si non spécifié
    const data = {
      ...userData,
      role: userData.role || 'client'
    };
    return this.http.post(`${this.apiUrl}/register`, data);
  }

  login(email: string, motDePasse: string): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/login`, { email, motDePasse }).pipe(
      tap(user => {
        if (user && user.token) {
          localStorage.setItem('user', JSON.stringify(user));
          this.currentUserSubject.next(user);
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem('user');
    this.currentUserSubject.next(null);
  }

  private getUserFromStorage(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return !!this.currentUser;
  }

  updateUserProfile(userData: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/profile`, userData).pipe(
      tap(updatedUser => {
        const currentUser = this.currentUser;
        if (currentUser && updatedUser) {
          const newUser = { ...currentUser, ...updatedUser };
          localStorage.setItem('user', JSON.stringify(newUser));
          this.currentUserSubject.next(newUser);
        }
      })
    );
  }
} 