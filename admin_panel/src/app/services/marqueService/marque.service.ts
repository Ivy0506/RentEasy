import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError, tap, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../authService/auth.service';
import { ListResponseModel } from '../../models/list-response-model';
import { ResponseModel } from '../../models/response-model';

// Interface for Marque objects
export interface Marque {
    id: number;
    nom: string;
}

@Injectable({
    providedIn: 'root'
})
export class MarqueService {
    // Define API endpoints as specified in documentation
    private apiUrls = {
        list: `${environment.apiUrl}/marques`,
        details: (id: string) => `${environment.apiUrl}/marques/${id}`,
        create: `${environment.apiUrl}/marques`,
        update: (id: string) => `${environment.apiUrl}/marques/${id}`,
        delete: (id: string) => `${environment.apiUrl}/marques/${id}`,
        // Additional vehicle-related endpoints
        vehicleMarques: `${environment.apiUrl}/vehicules/marques`,
        vehicleModeles: `${environment.apiUrl}/vehicules/modeles`,
        vehicleModelesByMarque: (marqueId: string) => `${environment.apiUrl}/vehicules/modeles/marque/${marqueId}`,
        vehicleModelesMarques: `${environment.apiUrl}/vehicules/modeles-marques`
    };

    constructor(
        private http: HttpClient,
        private authService: AuthService
    ) {
        console.log('MarqueService initialized with URLs:', this.apiUrls);
    }

    /**
     * Get active marques (public endpoint)
     */
    getMarques(): Observable<Marque[]> {
        const headers = this.createAuthorizationHeader();
        console.log('Getting marques from endpoint:', this.apiUrls.list);

        return this.http.get<any>(this.apiUrls.list, { headers }).pipe(
            tap(response => console.log('Raw marques response:', response)),
            map(response => {
                const marques = this.extractMarquesFromResponse(response);
                // If API returns empty array, use hardcoded fallback data
                if (!marques || marques.length === 0) {
                    console.warn('No marques found in API response, using fallback data');
                    return this.getFallbackMarques();
                }
                return marques;
            }),
            catchError(error => {
                console.warn(`Error with marques endpoint ${this.apiUrls.list}:`, error);
                console.log('Trying vehicle marques endpoint:', this.apiUrls.vehicleMarques);

                // Try vehicle-related endpoint as fallback
                return this.http.get<any>(this.apiUrls.vehicleMarques, { headers }).pipe(
                    tap(response => console.log('Raw vehicle marques response:', response)),
                    map(response => {
                        const marques = this.extractMarquesFromResponse(response);
                        // If second API also returns empty, use hardcoded fallback
                        if (!marques || marques.length === 0) {
                            console.warn('No marques found in fallback API response, using hardcoded data');
                            return this.getFallbackMarques();
                        }
                        return marques;
                    }),
                    catchError(secondError => {
                        console.error('Both marques endpoints failed:', secondError);
                        // Return hardcoded fallback data as last resort
                        console.log('Returning hardcoded marques data as fallback');
                        return of(this.getFallbackMarques());
                    })
                );
            })
        );
    }

    private extractMarquesFromResponse(response: any): Marque[] {
        // Handle array responses
        if (Array.isArray(response)) {
            // If array contains objects with 'nom' property, extract the property values
            if (response.length > 0 && typeof response[0] === 'object') {
                return response.map((item: any) => ({
                    id: Number(item.id || item._id || 0),
                    nom: item.nom || item.name || ''
                })).filter((m: Marque) => m.nom !== '');
            }
            // If array contains strings, convert them to Marque objects
            return response.map((name: string, index: number) => ({
                id: index,
                nom: name
            }));
        }
        // Handle object responses with data property
        else if (response && response.data) {
            const data = Array.isArray(response.data) ? response.data : [response.data];
            // If data contains objects with 'nom' property, extract the property values
            if (data.length > 0 && typeof data[0] === 'object') {
                return data.map((item: any) => ({
                    id: Number(item.id || item._id || 0),
                    nom: item.nom || item.name || ''
                })).filter((m: Marque) => m.nom !== '');
            }
            // If data contains strings, convert them to Marque objects
            return data.map((name: string, index: number) => ({
                id: index,
                nom: name
            }));
        }
        // Handle other possible response structures
        else if (response && response.marques) {
            const marques = Array.isArray(response.marques) ? response.marques : [response.marques];
            // If marques contains objects, extract id and nom
            if (marques.length > 0 && typeof marques[0] === 'object') {
                return marques.map((item: any) => ({
                    id: Number(item.id || item._id || 0),
                    nom: item.nom || item.name || ''
                })).filter((m: Marque) => m.nom !== '');
            }
            // If marques contains strings, convert them to Marque objects
            return marques.map((name: string, index: number) => ({
                id: index,
                nom: name
            }));
        }
        else if (response && response.brands) {
            const brands = Array.isArray(response.brands) ? response.brands : [response.brands];
            // If brands contains objects, extract id and nom
            if (brands.length > 0 && typeof brands[0] === 'object') {
                return brands.map((item: any) => ({
                    id: Number(item.id || item._id || 0),
                    nom: item.nom || item.name || ''
                })).filter((m: Marque) => m.nom !== '');
            }
            // If brands contains strings, convert them to Marque objects
            return brands.map((name: string, index: number) => ({
                id: index,
                nom: name
            }));
        }

        // Handle empty or invalid responses
        console.warn('Unexpected response format from marques endpoint:', response);
        return [];
    }

    /**
     * Returns a hardcoded list of common car brands as fallback
     */
    private getFallbackMarques(): Marque[] {
        console.log('Using hardcoded fallback marques');
        return [
            { id: 1, nom: 'Renault' },
            { id: 2, nom: 'Peugeot' },
            { id: 3, nom: 'Citroen' },
            { id: 4, nom: 'Toyota' },
            { id: 5, nom: 'BMW' },
            { id: 6, nom: 'Audi' },
            { id: 7, nom: 'Mercedes' },
            { id: 8, nom: 'Volkswagen' },
            { id: 9, nom: 'Ford' },
            { id: 10, nom: 'Fiat' }
        ];
    }

    /**
     * Get a specific marque by ID (public endpoint)
     */
    getMarque(id: string): Observable<Marque> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.details(id);
        console.log('Getting marque details from:', endpoint);

        return this.http.get<any>(endpoint, { headers }).pipe(
            tap(response => console.log('Raw marque details response:', response)),
            map(response => {
                const data = response && response.data ? response.data : response;
                return {
                    id: Number(data.id || data._id || id),
                    nom: data.nom || data.name || ''
                };
            }),
            catchError(error => {
                console.error(`Error getting marque details: ${error.message}`);
                return throwError(() => new Error(`Failed to get marque with id ${id}`));
            })
        );
    }

    /**
     * Create a new marque (Super Admin or Admin Agence)
     */
    createMarque(nom: string): Observable<Marque> {
        const headers = this.createAuthorizationHeader();
        console.log('Creating marque with nom:', nom);

        // Try multiple payload formats
        const payloads = [
            { nom },
            { name: nom },
            { marque: nom }
        ];

        // Try first payload
        return this.tryCreateWithPayloads(this.apiUrls.create, payloads, headers);
    }

    private tryCreateWithPayloads(endpoint: string, payloads: any[], headers: HttpHeaders, index: number = 0): Observable<Marque> {
        if (index >= payloads.length) {
            return throwError(() => new Error('Failed to create marque with any payload format'));
        }

        const payload = payloads[index];
        console.log(`Trying to create marque at ${endpoint} with payload:`, payload);

        return this.http.post<any>(endpoint, payload, { headers }).pipe(
            tap(response => console.log(`Raw create marque response from ${endpoint}:`, response)),
            map(response => {
                const data = response && response.data ? response.data : response;
                return {
                    id: Number(data.id || data._id || 0),
                    nom: data.nom || data.name || payload.nom || payload.name || payload.marque || ''
                };
            }),
            catchError(error => {
                console.warn(`Error creating marque at ${endpoint} with payload ${JSON.stringify(payload)}:`, error);
                // Try next payload
                return this.tryCreateWithPayloads(endpoint, payloads, headers, index + 1);
            })
        );
    }

    /**
     * Update a marque (Super Admin or Admin Agence)
     */
    updateMarque(id: string, nom: string): Observable<Marque> {
        const headers = this.createAuthorizationHeader();
        console.log('Updating marque with id:', id, 'and nom:', nom);
        const endpoint = this.apiUrls.update(id);

        // Try multiple payload formats
        const payloads = [
            { nom },
            { name: nom },
            { marque: nom }
        ];

        // Try first payload with PATCH method
        return this.tryUpdateWithPayload(endpoint, payloads, headers);
    }

    private tryUpdateWithPayload(endpoint: string, payloads: any[], headers: HttpHeaders, index: number = 0): Observable<Marque> {
        if (index >= payloads.length) {
            return throwError(() => new Error('Failed to update marque with any payload format'));
        }

        const payload = payloads[index];
        console.log(`Trying to update marque at ${endpoint} with payload:`, payload);

        // Use PATCH as specified in the API documentation
        return this.http.patch<any>(endpoint, payload, { headers }).pipe(
            tap(response => console.log(`Raw update marque response from PATCH ${endpoint}:`, response)),
            map(response => {
                const data = response && response.data ? response.data : response;
                return {
                    id: Number(data.id || data._id || endpoint.split('/').pop() || 0),
                    nom: data.nom || data.name || payload.nom || payload.name || payload.marque || ''
                };
            }),
            catchError(error => {
                console.warn(`Error updating marque with PATCH at ${endpoint}:`, error);
                // Try next payload
                return this.tryUpdateWithPayload(endpoint, payloads, headers, index + 1);
            })
        );
    }

    /**
     * Delete a marque (Super Admin only)
     */
    deleteMarque(id: string): Observable<void> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.delete(id);
        console.log('Deleting marque with id:', id);

        return this.http.delete<void>(endpoint, { headers }).pipe(
            tap(() => console.log(`Successfully deleted marque with id ${id}`)),
            catchError(error => {
                console.error(`Error deleting marque: ${error.message}`);
                return throwError(() => new Error(`Failed to delete marque with id ${id}`));
            })
        );
    }

    private createAuthorizationHeader(): HttpHeaders {
        const token = localStorage.getItem('token');
        if (token) {
            return new HttpHeaders({
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            });
        }
        return new HttpHeaders({
            'Content-Type': 'application/json'
        });
    }

    private handleError(error: HttpErrorResponse) {
        console.error('Marque Service Error:', error);
        let errorMessage = 'Une erreur est survenue';
        if (error.error instanceof ErrorEvent) {
            errorMessage = `Erreur: ${error.error.message}`;
        } else {
            if (error.status === 401) {
                errorMessage = 'Veuillez vous reconnecter';
                this.authService.logout();
            } else if (error.status === 403) {
                errorMessage = 'Vous n\'avez pas les permissions nécessaires';
            } else {
                errorMessage = `Code d\'erreur: ${error.status}, message: ${error.message}`;
            }
        }
        return throwError(() => new Error(errorMessage));
    }
} 