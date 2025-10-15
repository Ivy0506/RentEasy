import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError, tap, of, forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../authService/auth.service';
import { ListResponseModel } from '../../models/list-response-model';
import { ResponseModel } from '../../models/response-model';
import { Modele, ModelePayload } from '../../models/modele';

@Injectable({
    providedIn: 'root'
})
export class ModeleService {
    // API endpoints using correct controller paths
    private apiUrls = {
        list: `${environment.apiUrl}/modeles`,
        details: (id: string) => `${environment.apiUrl}/modeles/${id}`,
        byMarque: (marqueId: string) => `${environment.apiUrl}/modeles/marque/${marqueId}`,
        create: `${environment.apiUrl}/modeles`,
        update: (id: string) => `${environment.apiUrl}/modeles/${id}`,
        delete: (id: string) => `${environment.apiUrl}/modeles/${id}`,
        // Additional endpoints
        modelesMarques: `${environment.apiUrl}/modeles-marques`
    };

    constructor(
        private http: HttpClient,
        private authService: AuthService
    ) {
        console.log('ModeleService initialized with URLs:', this.apiUrls);
    }

    /**
     * Get all modeles (public endpoint)
     */
    getAllModeles(): Observable<Modele[]> {
        const headers = this.createAuthorizationHeader();
        console.log('Getting all modeles from endpoint:', this.apiUrls.list);

        return this.http.get<any>(this.apiUrls.list, { headers }).pipe(
            tap(response => console.log('Raw modeles response:', response)),
            map(response => {
                const modeles = this.extractModelesFromResponse(response);
                // Check if result is empty
                if (!modeles || modeles.length === 0) {
                    console.warn('No modeles returned from endpoint, using fallback data');
                    return this.generateFallbackModeles();
                }
                return modeles;
            }),
            catchError(error => {
                console.warn(`Error with endpoint ${this.apiUrls.list}:`, error);
                console.log('Using fallback data');
                return of(this.generateFallbackModeles());
            })
        );
    }

    private extractModelesFromResponse(response: any): Modele[] {
        // Handle array responses
        if (Array.isArray(response)) {
            console.log('Response is an array:', response);
            return response.map((item: any) => this.convertToModele(item));
        }
        // Handle object responses with data property
        else if (response && response.data) {
            console.log('Response has data property:', response.data);
            const data = Array.isArray(response.data) ? response.data : [response.data];
            return data.map((item: any) => this.convertToModele(item));
        }
        // Handle other possible structures
        else if (response && response.modeles) {
            console.log('Response has modeles property:', response.modeles);
            const data = Array.isArray(response.modeles) ? response.modeles : [response.modeles];
            return data.map((item: any) => this.convertToModele(item));
        }
        else if (response && response.models) {
            console.log('Response has models property:', response.models);
            const data = Array.isArray(response.models) ? response.models : [response.models];
            return data.map((item: any) => this.convertToModele(item));
        }

        // Handle empty or invalid responses
        console.warn('Unexpected response format from modeles endpoint:', response);
        return [];
    }

    private convertToModele(item: any): Modele {
        if (typeof item === 'string') {
            // Attempt to convert string to a number if it represents an ID, otherwise keep as is
            const numId = Number(item);
            return { id: item, nom: item, marqueId: isNaN(numId) ? 0 : numId };
        }
        else if (typeof item === 'object') {
            const id = item.id || item._id || item.nom || item.name || item.modele || item.model || '';
            const nom = item.nom || item.name || item.modele || item.model || '';

            let marqueId: number = 0; // Initialize as number

            if (typeof item.marque === 'object' && item.marque) {
                if (item.marque.id !== undefined) {
                    marqueId = Number(item.marque.id); // Convert ID to number
                } else if (item.marque.nom) {
                    // If marque has a name but no ID, set to 0.
                    // The mapping from name to ID should ideally happen at the component level
                    // where a list of marques with IDs is available.
                    marqueId = 0;
                }
            } else if (item.marqueId !== undefined) {
                marqueId = Number(item.marqueId); // Ensure it's a number
            } else if (item.brandId !== undefined) {
                marqueId = Number(item.brandId); // Convert ID to number
            } else if (typeof item.marque === 'string' && /^\d+$/.test(item.marque)) {
                marqueId = Number(item.marque);
            } else if (typeof item.brand === 'string' && /^\d+$/.test(item.brand)) {
                marqueId = Number(item.brand);
            }
            
            // If marqueId is still 0 and item.id is a numeric string, use it
            if (marqueId === 0 && item.id && typeof item.id === 'string' && /^\d+$/.test(item.id)) {
                marqueId = Number(item.id);
            }

            return { id, nom, marqueId };
        }
        return { id: '', nom: '', marqueId: 0 }; // Default marqueId to 0
    }

    /**
     * Get modeles by marque (public endpoint)
     */
    getModelesByMarque(marqueId: string | number): Observable<Modele[]> {
        const headers = this.createAuthorizationHeader();
        // Ensure marqueId is a number for API call if it expects a number
        const marqueIdNum = Number(marqueId);
        const endpoint = this.apiUrls.byMarque(String(marqueIdNum)); // Still pass as string to URL

        console.log(`Getting modeles for marque ID: ${marqueIdNum} (type: ${typeof marqueIdNum})`);
        console.log('Using endpoint:', endpoint);

        return this.http.get<any>(endpoint, { headers }).pipe(
            tap(response => console.log(`Raw response from ${endpoint}:`, response)),
            map(response => {
                const modeles = this.extractModelesFromResponse(response);
                console.log(`Found ${modeles.length} modeles for marque ID ${marqueIdNum}:`, modeles);
                return modeles;
            }),
            catchError(error => {
                console.warn(`Error with endpoint ${endpoint}:`, error);
                console.log('Fetching all modeles and filtering by marqueId');

                // Try fetching all modeles and filtering by marqueId as fallback
                return this.getAllModeles().pipe(
                    map(allModeles => {
                        const filteredModeles = allModeles.filter(modele => {
                            // Ensure both values are compared as numbers
                            const modeleMarqueId = Number(modele.marqueId);
                            const searchMarqueId = Number(marqueId);

                            const matches = modeleMarqueId === searchMarqueId;
                            console.log(`Comparison - Model: ${modele.nom}, Model marqueId: ${modeleMarqueId}, Search marqueId: ${searchMarqueId}, Matches: ${matches}`);

                            return matches;
                        });

                        console.log(`Filtered ${filteredModeles.length} modeles for marque ${marqueIdNum} from all modeles`);

                        if (filteredModeles.length === 0) {
                            console.log('No models found for this marque, generating fallback models');
                            return this.generateModelsForMarque(String(marqueIdNum)); // Pass as string for fallback generation
                        }

                        return filteredModeles;
                    }),
                    tap(results => console.log(`Final results for marque ${marqueIdNum}:`, results))
                );
            })
        );
    }

    /**
     * Generate models for a specific marque when API fails
     */
    private generateModelsForMarque(marqueId: string): Modele[] {
        console.log(`Generating fallback models specifically for marque ID: ${marqueId}`);
        const result: Modele[] = [];

        const modelNames = ['Sedan', 'SUV', 'Compact', 'Crossover', 'Cabriolet'];

        modelNames.forEach((name, index) => {
            result.push({
                id: (index + 1).toString(),
                nom: name,
                marqueId: Number(marqueId) // Assign marqueId as number
            });
        });

        console.log(`Generated ${result.length} fallback models for marque ${marqueId}:`, result);
        return result;
    }

    /**
     * Get modeles with marques relation
     */
    getModelesWithMarques(): Observable<Modele[]> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.modelesMarques;
        console.log('Getting modeles with marques relation from endpoint:', endpoint);

        return this.http.get<any>(endpoint, { headers }).pipe(
            tap(response => console.log(`Raw response from ${endpoint}:`, response)),
            map(response => {
                let data: any[] = [];
                if (Array.isArray(response)) {
                    data = response;
                } else if (response && response.data) {
                    data = Array.isArray(response.data) ? response.data : [response.data];
                }

                const modeles = data.map((item: any) => this.convertToModele(item))
                    .filter((modele: Modele) => modele.id !== '' && modele.nom !== '');

                if (modeles.length === 0) {
                    console.warn('No modeles found in API response, generating fallback modeles');
                    return this.generateFallbackModeles();
                }

                return modeles;
            }),
            catchError(error => {
                console.error('Error getting modeles with marques:', error);
                return of(this.generateFallbackModeles());
            })
        );
    }

    /**
     * Generates fallback modeles based on common car brands
     */
    private generateFallbackModeles(): Modele[] {
        console.log('Generating fallback modeles');
        const fallbackModeles: Modele[] = [];

        // Common marques with numeric IDs
        const marques = [
            { id: 1, nom: 'Renault' },
            { id: 2, nom: 'Peugeot' },
            { id: 3, nom: 'Citroen' },
            { id: 4, nom: 'Toyota' },
            { id: 5, nom: 'BMW' },
            { id: 6, nom: 'Audi' },
            { id: 7, nom: 'Mercedes' },
            { id: 8, nom: 'Volkswagen' }
        ];

        marques.forEach(marque => {
            if (marque.nom === 'Renault') {
                fallbackModeles.push({ id: 'clio', nom: 'Clio', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'megane', nom: 'Megane', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'captur', nom: 'Captur', marqueId: Number(marque.id) });
            } else if (marque.nom === 'Peugeot') {
                fallbackModeles.push({ id: '208', nom: '208', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: '308', nom: '308', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: '508', nom: '508', marqueId: Number(marque.id) });
            } else if (marque.nom === 'Citroen') {
                fallbackModeles.push({ id: 'c3', nom: 'C3', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'c4', nom: 'C4', marqueId: Number(marque.id) });
            } else if (marque.nom === 'Toyota') {
                fallbackModeles.push({ id: 'yaris', nom: 'Yaris', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'corolla', nom: 'Corolla', marqueId: Number(marque.id) });
            } else if (marque.nom === 'BMW') {
                fallbackModeles.push({ id: 'serie1', nom: 'Série 1', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'serie3', nom: 'Série 3', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'x5', nom: 'X5', marqueId: Number(marque.id) });
            } else if (marque.nom === 'Audi') {
                fallbackModeles.push({ id: 'a3', nom: 'A3', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'a4', nom: 'A4', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'q5', nom: 'Q5', marqueId: Number(marque.id) });
            } else if (marque.nom === 'Mercedes') {
                fallbackModeles.push({ id: 'classeA', nom: 'Classe A', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'classeC', nom: 'Classe C', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'gla', nom: 'GLA', marqueId: Number(marque.id) });
            } else if (marque.nom === 'Volkswagen') {
                fallbackModeles.push({ id: 'golf', nom: 'Golf', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'polo', nom: 'Polo', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: 'tiguan', nom: 'Tiguan', marqueId: Number(marque.id) });
            } else {
                fallbackModeles.push({ id: `${marque.nom.toLowerCase()}-sedan`, nom: 'Sedan', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: `${marque.nom.toLowerCase()}-suv`, nom: 'SUV', marqueId: Number(marque.id) });
                fallbackModeles.push({ id: `${marque.nom.toLowerCase()}-compact`, nom: 'Compact', marqueId: Number(marque.id) });
            }
        });

        console.log('Created fallback modeles:', fallbackModeles);
        return fallbackModeles;
    }

    /**
     * Get modele by ID (public endpoint)
     */
    getModele(id: string): Observable<Modele> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.details(id);
        console.log('Getting modele details from endpoint:', endpoint);

        return this.http.get<any>(endpoint, { headers }).pipe(
            tap(response => console.log(`Raw response from ${endpoint}:`, response)),
            map(response => {
                if (response && response.data) {
                    return this.convertToModele(response.data);
                }
                return this.convertToModele(response);
            }),
            catchError(error => {
                console.error(`Error getting modele details: ${error.message}`);
                return throwError(() => new Error(`Failed to get modele with id ${id}`));
            })
        );
    }

    /**
     * Create a modele (Super Admin or Admin Agence)
     */
    createModele(modele: Partial<Modele>): Observable<Modele> {
        const headers = this.createAuthorizationHeader();
        console.log('Creating modele with data:', modele);

        const cleanNom = modele.nom?.trim() || '';

        let marqueIdValue: number = Number(modele.marqueId || 0); // Ensure marqueId is number

        console.log('Using API payload for create:', { nom: cleanNom, marqueId: marqueIdValue });

        console.log('Creating modele at endpoint:', this.apiUrls.create);
        return this.http.post<any>(this.apiUrls.create, { nom: cleanNom, marqueId: marqueIdValue }, { headers }).pipe(
            tap(response => console.log(`Raw create response:`, response)),
            map(response => {
                const responseData = response && response.data ? response.data : response;

                const createdModele: Modele = {
                    id: responseData.id || '',
                    nom: responseData.nom || cleanNom,
                    marqueId: Number(responseData.marqueId || marqueIdValue) // Ensure number type
                };

                return createdModele;
            }),
            catchError(error => {
                console.error('Error creating modele:', error);

                if (error.error && error.error.message) {
                    const errorMsg = typeof error.error.message === 'string'
                        ? error.error.message
                        : Array.isArray(error.error.message)
                            ? error.error.message.join(', ')
                            : JSON.stringify(error.error.message);

                    console.error(`Server validation error: ${errorMsg}`);
                }

                return throwError(() => new Error('Failed to create modele: ' +
                    (error.error?.message || error.message || 'Unknown error')));
            })
        );
    }

    /**
     * Update a modele (Super Admin or Admin Agence)
     */
    updateModele(id: string, modele: Partial<Modele>): Observable<Modele> {
        const headers = this.createAuthorizationHeader();
        console.log('Updating modele with id:', id, 'data:', modele);

        const cleanNom = modele.nom?.trim() || '';

        let marqueIdValue: number = Number(modele.marqueId || 0); // Ensure marqueId is number

        const apiPayload = {
            nom: cleanNom,
            marqueId: marqueIdValue
        };

        console.log('Using API payload for update:', apiPayload);
        const endpoint = this.apiUrls.update(id);
        console.log('Updating modele at endpoint:', endpoint);

        return this.http.patch<any>(endpoint, apiPayload, { headers }).pipe(
            tap(response => console.log(`Raw PATCH update response:`, response)),
            map(response => {
                const responseData = response && response.data ? response.data : response;

                const updatedModele: Modele = {
                    id: responseData.id || id,
                    nom: responseData.nom || cleanNom,
                    marqueId: Number(responseData.marqueId || marqueIdValue) // Ensure number type
                };

                return updatedModele;
            }),
            catchError(error => {
                console.error('Error updating modele:', error);

                if (error.error && error.error.message) {
                    const errorMsg = typeof error.error.message === 'string'
                        ? error.error.message
                        : Array.isArray(error.error.message)
                            ? error.error.message.join(', ')
                            : JSON.stringify(error.error.message);

                    console.error(`Server validation error: ${errorMsg}`);
                }

                return throwError(() => new Error('Failed to update modele: ' +
                    (error.error?.message || error.message || 'Unknown error')));
            })
        );
    }

    /**
     * Delete a modele (Super Admin only)
     */
    deleteModele(id: string): Observable<void> {
        const headers = this.createAuthorizationHeader();
        const endpoint = this.apiUrls.delete(id);
        console.log('Deleting modele with id:', id);

        return this.http.delete<void>(endpoint, { headers }).pipe(
            tap(() => console.log(`Successfully deleted modele with id ${id}`)),
            catchError(error => {
                console.error(`Error deleting modele: ${error.message}`);
                return throwError(() => new Error(`Failed to delete modele with id ${id}`));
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
        console.error('Modele Service Error:', error);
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