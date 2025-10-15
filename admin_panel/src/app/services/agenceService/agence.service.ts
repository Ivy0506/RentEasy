import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError, tap, of, concat, mergeMap, retry } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../authService/auth.service';
import { ListResponseModel } from '../../models/list-response-model';
import { ResponseModel } from '../../models/response-model';
import { Agence } from '../../models/agence';

@Injectable({
    providedIn: 'root'
})
export class AgenceService {
    // The API endpoints as specified in the updated documentation
    private apiUrls = {
        list: `${environment.apiUrl}/agence`,
        details: (id: string) => `${environment.apiUrl}/agence/${id}`,
        create: `${environment.apiUrl}/agence`,
        update: (id: string) => `${environment.apiUrl}/agence/${id}`,
        delete: (id: string) => `${environment.apiUrl}/agence/${id}`,
        myAgency: `${environment.apiUrl}/agence/my/agency`,
        dashboard: `${environment.apiUrl}/agence/dashboard/stats`
    };

    constructor(
        private http: HttpClient,
        private authService: AuthService
    ) {
        console.log('AgenceService initialized with URLs:', this.apiUrls);
    }

    /**
     * Get all agencies the current user has access to (public endpoint)
     */
    getAllAgences(): Observable<Agence[]> {
        const headers = this.createAuthorizationHeader();
        const userRole = this.authService.getRole();

        console.log('Getting agencies with role:', userRole);
        console.log('Using endpoint:', this.apiUrls.list);

        // If user is admin_agence, get their own agency
        if (userRole === 'ADMIN_AGENCE') {
            return this.getMyAgency().pipe(
                map(agence => [agence])
            );
        }

        return this.http.get<any>(this.apiUrls.list, { headers }).pipe(
            retry(1),
            tap(response => {
                console.log('Raw agencies response:', response);
            }),
            map(response => this.extractAgencesFromResponse(response)),
            catchError(error => {
                console.error('Failed to fetch agencies:', error);
                // If API fails, create default data
                console.warn('Creating fallback agencies due to API errors');
                return of(this.createFallbackAgencies());
            })
        );
    }

    private extractAgencesFromResponse(response: any): Agence[] {
        // Check the response format and extract agencies array
        if (Array.isArray(response)) {
            return response;
        } else if (response && response.data && Array.isArray(response.data)) {
            return response.data;
        } else if (response && typeof response === 'object') {
            // Try to extract agencies from nested structure
            const possibleData = response.data || response.agences || response.agencies || response.items || [];
            if (Array.isArray(possibleData)) {
                return possibleData;
            }

            // If no array found but object has expected agency properties, wrap it in array
            if (response.id && (response.nom || response.name)) {
                return [response];
            }
        }

        console.warn('Unexpected response format from agencies endpoint:', response);
        return [];
    }

    /**
     * Create fallback agencies for when API fails
     */
    createFallbackAgencies(): Agence[] {
        console.log('Creating fallback agencies...');

        const agencies = [
            {
                id: '1',
                nom: 'Agence Centrale',
                email: 'centrale@example.com',
                telephone: '12345678',
                adresse: '123 Rue Principale',
                ville: 'Tunis',
                pays: 'Tunisie',
                codePostal: '1000',
                matriculeFiscal: 'MF123456',
                horairesOuverture: '09:00',
                horairesFermeture: '18:00',
                actif: true,
                vehiculesCount: 0,
                clientsCount: 0,
                reservationsCount: 0,
                vehicules: [],
                clients: [],
                reservations: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: '2',
                nom: 'Agence Sud',
                email: 'sud@example.com',
                telephone: '87654321',
                adresse: '456 Avenue de la Plage',
                ville: 'Sfax',
                pays: 'Tunisie',
                codePostal: '3000',
                matriculeFiscal: 'MF789012',
                horairesOuverture: '08:30',
                horairesFermeture: '17:30',
                actif: true,
                vehiculesCount: 0,
                clientsCount: 0,
                reservationsCount: 0,
                vehicules: [],
                clients: [],
                reservations: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: '3',
                nom: 'Agence Nord',
                email: 'nord@example.com',
                telephone: '13572468',
                adresse: '789 Boulevard du Port',
                ville: 'Bizerte',
                pays: 'Tunisie',
                codePostal: '7000',
                matriculeFiscal: 'MF345678',
                horairesOuverture: '09:00',
                horairesFermeture: '18:00',
                actif: true,
                vehiculesCount: 0,
                clientsCount: 0,
                reservationsCount: 0,
                vehicules: [],
                clients: [],
                reservations: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];

        console.log('Created fallback agencies:', agencies);
        return agencies as Agence[];
    }

    /**
     * Get user's own agency (for admin_agence role)
     */
    getMyAgency(): Observable<Agence> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.myAgency;

        console.log(`Fetching my agency from: ${endpoint}`);

        return this.http.get<any>(endpoint, { headers }).pipe(
            tap(response => console.log(`Raw response from ${endpoint}:`, response)),
            map(response => {
                // Try to extract agency data from various response formats
                let agencyData = response;
                if (response && response.data) {
                    agencyData = response.data;
                }

                console.log('Extracted agency data:', agencyData);

                // If the response is empty or invalid, return a fallback agency
                if (!agencyData || !agencyData.id) {
                    console.warn('Invalid agency data, using fallback');
                    return this.createFallbackAgencies()[0];
                }

                return agencyData;
            }),
            catchError(error => {
                console.error(`Error fetching agency: ${error.message}`);
                console.warn('Using fallback agency due to error');
                return of(this.createFallbackAgencies()[0]);
            })
        );
    }

    /**
     * Get a specific agency by ID (public endpoint)
     */
    getAgence(id: string): Observable<Agence> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.details(id);

        console.log(`Fetching agency details from: ${endpoint}`);

        return this.http.get<any>(endpoint, { headers }).pipe(
            tap(response => console.log('Raw agency response:', response)),
            map(response => {
                // Try to extract agency data from various response formats
                let agencyData = response;
                if (response && response.data) {
                    agencyData = response.data;
                }

                console.log('Extracted agency data:', agencyData);

                // If the response is empty or invalid, return a fallback agency
                if (!agencyData || !agencyData.id) {
                    console.warn('Invalid agency data, using fallback');
                    return this.createFallbackAgencies()[0];
                }

                return agencyData;
            }),
            catchError(error => {
                console.error(`Error fetching agency: ${error.message}`);
                console.warn('Using fallback agency due to error');
                return of(this.createFallbackAgencies()[0]);
            })
        );
    }

    /**
     * Create a new agency (Super Admin only)
     */
    createAgence(agence: Partial<Agence> | FormData): Observable<Agence> {
        const endpoint = this.apiUrls.create;
        let options: any = {};
        let body: any = agence;
        if (!(agence instanceof FormData)) {
            const headers = this.createAuthorizationHeader();
            options.headers = headers;
            // (old payload cleaning logic can be kept if needed for non-FormData)
        }
        return this.http.post<any>(endpoint, body, options).pipe(
            tap(response => console.log('Create agency response:', response)),
            map(response => {
                if (response && typeof response === 'object' && 'data' in response) {
                    return (response as any).data;
                }
                return response as unknown as Agence;
            }),
            catchError(error => this.handleError(error))
        );
    }

    /**
     * Update an existing agency (Super Admin or Agency Admin)
     */
    updateAgence(id: string, agence: Partial<Agence> | FormData): Observable<Agence> {
        const endpoint = this.apiUrls.update(id);
        let options: any = {};
        let body: any = agence;
        if (!(agence instanceof FormData)) {
            const headers = this.createAuthorizationHeader();
            options.headers = headers;
        }
        return this.http.put<any>(endpoint, body, options).pipe(
            tap(response => console.log('Update agency response:', response)),
            map(response => {
                if (response && typeof response === 'object' && 'data' in response) {
                    return (response as any).data;
                }
                return response as unknown as Agence;
            }),
            catchError(error => this.handleError(error))
        );
    }

    /**
     * Delete an agency (Super Admin only)
     */
    deleteAgence(id: string): Observable<void> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.delete(id);

        console.log('Deleting agency with id:', id);
        console.log(`Using endpoint: ${endpoint}`);

        return this.http.delete<void>(endpoint, { headers }).pipe(
            tap(() => console.log('Agency deleted successfully')),
            map(() => undefined),
            catchError(error => {
                console.error('Error deleting agency:', error);
                return this.handleError(error);
            })
        );
    }

    /**
     * Get dashboard stats for agencies (authenticated)
     */
    getDashboardStats(): Observable<any> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.dashboard;

        console.log(`Fetching dashboard stats from: ${endpoint}`);

        return this.http.get<any>(endpoint, { headers }).pipe(
            tap(response => console.log('Dashboard stats response:', response)),
            map(response => {
                if (response && response.data) {
                    return response.data;
                }
                return response;
            }),
            catchError(error => {
                console.error('Error fetching dashboard stats:', error);
                return this.handleError(error);
            })
        );
    }

    /**
     * Assign an admin to an agency
     */
    assignAdmin(agenceId: string, adminId: string): Observable<void> {
        const headers = this.createAuthorizationHeader();
        const endpoint = `${this.apiUrls.list}/${agenceId}/admin/${adminId}`;

        console.log(`Assigning admin ${adminId} to agency ${agenceId}`);
        console.log(`Using endpoint: ${endpoint}`);

        return this.http.post<void>(endpoint, {}, { headers }).pipe(
            tap(() => console.log('Admin assigned to agency successfully')),
            catchError(error => {
                console.error('Error assigning admin to agency:', error);
                return this.handleError(error);
            })
        );
    }

    /**
     * Remove an admin from an agency
     */
    removeAdmin(agenceId: string, adminId: string): Observable<void> {
        const headers = this.createAuthorizationHeader();
        const endpoint = `${this.apiUrls.list}/${agenceId}/admin/${adminId}`;

        console.log(`Removing admin ${adminId} from agency ${agenceId}`);
        console.log(`Using endpoint: ${endpoint}`);

        return this.http.delete<void>(endpoint, { headers }).pipe(
            tap(() => console.log('Admin removed from agency successfully')),
            catchError(error => {
                console.error('Error removing admin from agency:', error);
                return this.handleError(error);
            })
        );
    }

    getMyAgencyInfo(): Observable<Agence> {
        const headers = this.createAuthorizationHeader();
        return this.http.get<Agence>(`${this.apiUrls.list}/my/agency/info`, { headers });
    }

    /**
     * Upload an image for an agency after creation
     */
    uploadAgencyImage(agenceId: string, formData: FormData): Observable<any> {
        const endpoint = `${this.apiUrls.details(agenceId)}/upload-image`;
        const headers = this.createAuthorizationHeader(true);
        return this.http.post<any>(endpoint, formData, { headers }).pipe(
            tap(response => console.log('Agency image upload response:', response)),
            catchError(error => this.handleError(error))
        );
    }

    private createAuthorizationHeader(skipContentType = false): HttpHeaders {
        const token = localStorage.getItem('token');
        let headers = new HttpHeaders();
        if (token) {
            headers = headers.set('Authorization', `Bearer ${token}`);
        }
        if (!skipContentType) {
            headers = headers.set('Content-Type', 'application/json');
        }
        return headers;
    }

    private handleError(error: HttpErrorResponse) {
        console.error('Agence Service Error:', error);
        let errorMessage = 'Une erreur est survenue';

        if (error.error instanceof ErrorEvent) {
            // Client-side error
            errorMessage = `Erreur: ${error.error.message}`;
        } else {
            // Server-side error
            if (error.status === 401) {
                errorMessage = 'Veuillez vous reconnecter';
                this.authService.logout();
            } else if (error.status === 403) {
                errorMessage = 'Vous n\'avez pas les permissions nécessaires';
            } else if (error.status === 400) {
                // Try to extract validation errors
                if (error.error && error.error.message) {
                    const messages = Array.isArray(error.error.message)
                        ? error.error.message.join(', ')
                        : error.error.message;
                    errorMessage = `Erreur de validation: ${messages}`;
                    console.error('Validation errors:', messages);
                } else {
                    errorMessage = 'Données invalides';
                }
            } else {
                errorMessage = `Code d'erreur: ${error.status}, message: ${error.message}`;
            }
        }

        return throwError(() => new Error(errorMessage));
    }
} 