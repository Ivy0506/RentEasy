import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap, of, catchError, map } from 'rxjs';
import { LoginModel } from '../../models/loginModel';
import { RegisterModel } from '../../models/registerModel';
import { environment } from '../../../environments/environment';
import { User } from '../../models/user.model';  // Import the User model instead of defining interface here

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl + '/auth';
  private usersApiUrl = environment.apiUrl + '/users';

  constructor(private httpClient: HttpClient) { }

  login(loginModel: LoginModel): Observable<any> {
    // Map frontend model to backend expected format
    const backendLoginData = {
      email: loginModel.email,
      motDePasse: loginModel.password // Backend expects 'motDePasse' not 'password'
    };

    console.log('Sending login request with data:', backendLoginData);

    return this.httpClient.post<any>(`${this.apiUrl}/login`, backendLoginData)
      .pipe(
        tap(response => {
          console.log('Login response:', response);

          // Backend returns access_token, not token
          if (response.access_token) {
            console.log('Storing access token');
            localStorage.setItem('token', response.access_token);

            // Store user info if available
            if (response.user) {
              console.log('Storing user info (raw):', response.user);

              // Store complete user data
              localStorage.setItem('userData', JSON.stringify(response.user));

              // Store user ID and email
              localStorage.setItem('userId', response.user.id);
              localStorage.setItem('userEmail', response.user.email);

              // Store agence ID if user is admin_agence and has an agency
              if (response.user.role === 'ADMIN_AGENCE' && response.user.agences && response.user.agences.length > 0) {
                localStorage.setItem('agenceId', response.user.agences[0].id);
              }

              // Normaliser et stocker le rôle (toujours en majuscules)
              let role = response.user.role;
              if (role) {
                // Convertir en majuscules pour uniformité
                role = role.toUpperCase();
                console.log('Storing normalized role:', role);
                localStorage.setItem('role', role);
              } else {
                console.warn('No role found in user data');
              }
            }
          }
        }),
        catchError(error => {
          console.error('Login error:', error);
          throw error;
        })
      );
  }

  register(registerModel: RegisterModel): Observable<any> {
    // Map frontend model to backend expected format
    const backendRegisterData = {
      // Required fields
      nom: registerModel.nom || registerModel.lastName,
      prenom: registerModel.prenom || registerModel.firstName,
      email: registerModel.email,
      motDePasse: registerModel.motDePasse || registerModel.password,
      telephone: registerModel.telephone || registerModel.phone,
      adresse: registerModel.adresse || registerModel.address,
      role: registerModel.role || 'CLIENT',
      codePostal: registerModel.codePostal,

      // Optional fields depending on role
      // Client specific
      numeroPermis: registerModel.numeroPermis,
      dateDelivrancePermis: registerModel.dateDelivrancePermis,
      dateExpirationPermis: registerModel.dateExpirationPermis,

      // Agency specific
      matriculeFiscal: registerModel.matriculeFiscal,
      horairesOuverture: registerModel.horairesOuverture,
      horairesFermeture: registerModel.horairesFermeture,

      // Other optional fields
      ville: registerModel.ville,
      pays: registerModel.pays,
      image: registerModel.image,
    };

    console.log('Sending register request with data:', backendRegisterData);

    return this.httpClient.post<any>(`${this.apiUrl}/register`, backendRegisterData)
      .pipe(
        tap(response => {
          console.log('Register response:', response);

          // Handle successful registration
          if (response.access_token) {
            localStorage.setItem('token', response.access_token);

            if (response.user) {
              localStorage.setItem('userId', response.user.id);
              localStorage.setItem('role', response.user.role);
              localStorage.setItem('userEmail', response.user.email);
            }
          }
        }),
        catchError(error => {
          console.error('Register error:', error);
          throw error;
        })
      );
  }

  // Register a new admin for an agency (Super Admin only)
  registerAdminAgence(adminData: any): Observable<any> {
    // Ensure the role is set correctly
    const registrationData = {
      ...adminData,
      role: 'admin_agence'
    };

    console.log('Sending admin registration data:', registrationData);

    return this.httpClient.post<any>(`${this.apiUrl}/register`, registrationData)
      .pipe(
        tap(response => {
          console.log('Admin registration response:', response);
        }),
        catchError(error => {
          console.error('Admin registration error:', error);
          // Log the detailed error message if available
          if (error.error?.message) {
            console.error('Server validation errors:', error.error.message);
          }
          throw error;
        })
      );
  }

  // Get all admin users for agencies (Super Admin only)
  getAllAdminAgences(): Observable<User[]> {
    const headers = this.getAuthHeaders();
    return this.httpClient.get<any>(`${this.usersApiUrl}?role=admin_agence`, { headers })
      .pipe(
        map(response => {
          // Handle different response formats and map to User model
          const users = Array.isArray(response) ? response : 
                       (response?.data && Array.isArray(response.data) ? response.data : []);
          
          return users.map((user: any) => ({
            id: user.id,
            email: user.email,
            nom: user.nom || '',
            prenom: user.prenom || '',
            role: user.role,
            agences: user.agences || []
          }));
        }),
        tap(users => {
          console.log('Admin users retrieved:', users);
        }),
        catchError(error => {
          console.error('Error retrieving admin users:', error);
          throw error;
        })
      );
  }

  // Update an admin user (Super Admin only)
  updateAdminAgence(id: string, adminData: any): Observable<any> {
    const headers = this.getAuthHeaders();
    return this.httpClient.put<any>(`${this.usersApiUrl}/${id}`, adminData, { headers })
      .pipe(
        tap(response => {
          console.log('Admin user updated:', response);
        }),
        catchError(error => {
          console.error('Error updating admin user:', error);
          throw error;
        })
      );
  }

  // Delete an admin user (Super Admin only)
  deleteAdminAgence(id: string): Observable<any> {
    const headers = this.getAuthHeaders();
    return this.httpClient.delete<any>(`${this.usersApiUrl}/${id}`, { headers })
      .pipe(
        tap(response => {
          console.log('Admin user deleted:', response);
        }),
        catchError(error => {
          console.error('Error deleting admin user:', error);
          throw error;
        })
      );
  }

  // Helper method to get authentication headers
  private getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
      Authorization: `Bearer ${token}`
    };
  }

  isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    return !!token;
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');
    localStorage.removeItem('userEmail');
    window.location.href = '/login';
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getUserId(): string | null {
    return localStorage.getItem('userId');
  }

  getRole(): string | null {
    return localStorage.getItem('role');
  }

  getAgenceId(): string | null {
    // First try to get from local storage
    const agenceId = localStorage.getItem('agenceId');
    if (agenceId) return agenceId;

    // If not in local storage but user is admin_agence, try to get from user data
    const userData = localStorage.getItem('userData');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        if (user.agences && user.agences.length > 0) {
          // Store for future use
          localStorage.setItem('agenceId', user.agences[0].id);
          return user.agences[0].id;
        }
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }

    // For testing purposes, return a default agence ID
    // TODO: Remove this in production
    return 'e85f1e1a-99ad-4040-89e0-1d0e6d3c5678';
  }

  getUserEmail(): string | null {
    return localStorage.getItem('userEmail');
  }

  // Check if user is Super Admin
  isSuperAdmin(): boolean {
    const role = this.getRole();
    console.log('Checking if user is Super Admin. Current role:', role);
    if (!role) return false;

    const lowerRole = role.toLowerCase();
    return lowerRole === 'super_admin' || lowerRole === 'superadmin';
  }

  // Check if user is Admin Agence
  isAdminAgence(): boolean {
    const role = this.getRole();
    console.log('Checking if user is Admin Agence. Current role:', role);
    if (!role) return false;

    const lowerRole = role.toLowerCase();
    return lowerRole === 'admin_agence' || lowerRole === 'adminagence' || lowerRole === 'admin';
  }

  // Helper method for development to get a test token
  getTestToken(): Observable<any> {
    console.log('Getting test token for development');

    // Use this only in development environment
    if (!environment.production) {
      const testCredentials = {
        email: 'user0@example.com',
        motDePasse: 'password123' // Match backend field name
      };

      console.log('Attempting to login with test credentials:', {
        email: testCredentials.email,
        passwordLength: testCredentials.motDePasse?.length
      });

      return this.httpClient.post<any>(`${this.apiUrl}/login`, testCredentials)
        .pipe(
          tap(response => {
            console.log('Test login response received');

            if (response && response.access_token) {
              console.log('Test token obtained successfully');
              localStorage.setItem('token', response.access_token);

              if (response.user) {
                console.log('User info from token:', {
                  id: response.user.id,
                  role: response.user.role,
                  email: response.user.email
                });

                localStorage.setItem('userId', response.user.id);
                localStorage.setItem('role', response.user.role);
                localStorage.setItem('userEmail', response.user.email);
              }
            } else {
              console.warn('Response received but no access_token found:', response);
            }
          }),
          catchError(error => {
            console.error('Error getting test token:', error);
            if (error.error && error.error.message) {
              console.error('Server error message:', error.error.message);
            }
            return of({
              success: false,
              message: 'Failed to get test token',
              error,
              status: error.status,
              statusText: error.statusText
            });
          })
        );
    }

    return of({
      success: false,
      message: 'Test token is only available in development environment'
    });
  }

  getCurrentUser(): Observable<User> {
    const headers = this.getAuthHeaders();
    const endpoints = [
      `${this.apiUrl}/profile`,
      `${this.apiUrl}/me`,
      `${this.apiUrl}/user`
    ];

    console.log('Attempting to get current user from endpoints:', endpoints);

    // Try the first endpoint
    return this.httpClient.get<any>(endpoints[0], { headers }).pipe(
      tap(response => {
        console.log('Current user retrieved from endpoint:', endpoints[0]);
        // Map the response to our User model
        const user: User = {
          id: response.id,
          email: response.email,
          nom: response.nom || '',
          prenom: response.prenom || '',
          role: response.role,
          agences: response.agences || (response as any)._agences || []
        };
        if ((response as any).agenceId) {
          localStorage.setItem('agenceId', (response as any).agenceId);
        } else {
          const agencesArray = response.agences || (response as any)._agences;
          if (agencesArray && agencesArray.length > 0) {
            localStorage.setItem('agenceId', agencesArray[0].id);
          }
        }
        return user;
      }),
      catchError(error => {
        console.warn(`Error with endpoint ${endpoints[0]}:`, error);

        // Try the second endpoint
        return this.httpClient.get<any>(endpoints[1], { headers }).pipe(
          tap(response => {
            console.log('Current user retrieved from endpoint:', endpoints[1]);
            // Map the response to our User model
            const user: User = {
              id: response.id,
              email: response.email,
              nom: response.nom || '',
              prenom: response.prenom || '',
              role: response.role,
              agences: response.agences || (response as any)._agences || []
            };
            if ((response as any).agenceId) {
              localStorage.setItem('agenceId', (response as any).agenceId);
            } else {
              const agencesArray = response.agences || (response as any)._agences;
              if (agencesArray && agencesArray.length > 0) {
                localStorage.setItem('agenceId', agencesArray[0].id);
              }
            }
            return user;
          }),
          catchError(secondError => {
            console.warn(`Error with endpoint ${endpoints[1]}:`, secondError);

            // Try the third endpoint
            return this.httpClient.get<any>(endpoints[2], { headers }).pipe(
              tap(response => {
                console.log('Current user retrieved from endpoint:', endpoints[2]);
                // Map the response to our User model
                const user: User = {
                  id: response.id,
                  email: response.email,
                  nom: response.nom || '',
                  prenom: response.prenom || '',
                  role: response.role,
                  agences: response.agences || (response as any)._agences || []
                };
                if ((response as any).agenceId) {
                  localStorage.setItem('agenceId', (response as any).agenceId);
                } else {
                  const agencesArray = response.agences || (response as any)._agences;
                  if (agencesArray && agencesArray.length > 0) {
                    localStorage.setItem('agenceId', agencesArray[0].id);
                  }
                }
                return user;
              }),
              catchError(thirdError => {
                console.error('All endpoints failed:', thirdError);

                // Return default user data from localStorage if all endpoints fail
                const userId = this.getUserId();
                const userRole = this.getRole();
                const userEmail = this.getUserEmail();
                const userAgenceId = this.getAgenceId();

                if (userId && userRole) {
                  console.log('Using stored user data from localStorage');
                  return of({
                    id: userId,
                    email: userEmail || 'user@example.com',
                    nom: '',
                    prenom: '',
                    role: userRole,
                    agences: userAgenceId ? [{ id: userAgenceId, nom: '' }] : []
                  });
                }

                // If no stored data, return a minimal default user
                return of({
                  id: 'anonymous',
                  email: 'anonymous@example.com',
                  nom: '',
                  prenom: '',
                  role: 'CLIENT',
                  agences: []
                });
              })
            );
          })
        );
      })
    );
  }

  // Assign an agency to an admin user
  assignAgencyToAdmin(adminId: string, agencyId: string): Observable<any> {
    const headers = this.getAuthHeaders();
    const payload = { agenceId: agencyId };

    console.log(`Assigning agency ${agencyId} to admin ${adminId}`);

    // Updated to match the PUT /users/:id API endpoint
    return this.httpClient.put<any>(`${this.usersApiUrl}/${adminId}`, payload, { headers })
      .pipe(
        tap(response => {
          console.log('Admin assigned to agency successfully:', response);
        }),
        catchError(error => {
          console.error('Error assigning admin to agency:', error);
          throw error;
        })
      );
  }

  updateUser(user: User): Observable<User> {
    const headers = this.getAuthHeaders();
    return this.httpClient.put<User>(`${this.usersApiUrl}/${user.id}`, user, { headers });
  }

  // Request password reset for Admin Agence
  requestAdminAgencePasswordReset(email: string): Observable<any> {
    return this.httpClient.post<any>(`${this.apiUrl}/admin-agence/request-password-reset`, { email });
  }

  // Reset password for Admin Agence
  resetAdminAgencePassword(token: string, newPassword: string): Observable<any> {
    return this.httpClient.post<any>(`${this.apiUrl}/admin-agence/reset-password`, { token, newPassword });
  }

  // Request password reset (existing client route)
  requestPasswordReset(email: string): Observable<any> {
    return this.httpClient.post<any>(`${this.apiUrl}/request-password-reset`, { email });
  }

  // Reset password (existing client route)
  resetPassword(token: string, newPassword: string): Observable<any> {
    return this.httpClient.post<any>(`${this.apiUrl}/reset-password`, { token, newPassword });
  }

  // Get super admin user (for agency admins)
  getSuperAdmin(): Observable<User> {
    const headers = this.getAuthHeaders();
    return this.httpClient.get<any>(`${this.usersApiUrl}/super-admin`, { headers })
      .pipe(
        map(response => ({
          id: response.id,
          email: response.email,
          nom: response.nom || '',
          prenom: response.prenom || '',
          role: response.role,
          agences: response.agences || []
        })),
        tap(user => {
          console.log('Super admin retrieved:', user);
        }),
        catchError(error => {
          console.error('Error retrieving super admin:', error);
          throw error;
        })
      );
  }
}
