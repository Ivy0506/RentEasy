import { HttpClient, HttpHeaders, type HttpErrorResponse } from "@angular/common/http"
import { Injectable } from "@angular/core"
import { Observable, throwError, map, of, forkJoin, switchMap, retry, timer } from "rxjs"
import { catchError, tap, retryWhen, delayWhen, scan, mergeMap } from "rxjs/operators"
import type { Vehicule } from "../../models/vehicule"
import type { ListResponseModel } from "../../models/list-response-model"
import type { ResponseModel } from "../../responseModels/responseModel"
import { environment } from "../../../environments/environment"
import { AuthService } from "../authService/auth.service"

@Injectable({
    providedIn: "root",
})
export class VehiculeService {
    private apiUrl = environment.apiUrl + "/vehicules"
    private apiEndpoints = {
        all: `${environment.apiUrl}/vehicules`,
        marques: `${environment.apiUrl}/marques`,
        modeles: `${environment.apiUrl}/modeles`,
        modelesByMarque: (marqueId: string) => `${environment.apiUrl}/modeles/marque/${marqueId}`,
        modelesByMarqueName: (marqueName: string) => `${environment.apiUrl}/modeles/marque/${encodeURIComponent(marqueName)}`,
        modeleMarques: `${environment.apiUrl}/modeles-marques`,
        categories: `${environment.apiUrl}/categorie`,
        byCategory: (categoryId: string) => `${environment.apiUrl}/vehicules/categorie/${categoryId}`,
        byAgence: (agenceId: string) => `${environment.apiUrl}/vehicules/agence/${agenceId}`,
        myVehicles: `${environment.apiUrl}/vehicules/my/vehicles`,
        upload: `${environment.apiUrl}/upload`
    }

    constructor(private httpClient: HttpClient, private authService: AuthService) { }

    // Get all vehicles (super admin)
    getAllVehicules(): Observable<Vehicule[]> {
        return this.httpClient.get<any>(`${environment.apiUrl}/vehicules`).pipe(
            map(response => Array.isArray(response) ? response : [])
        );
    }

    // Get vehicles for the current agency (admin agence)
    getAgencyVehicules(): Observable<ListResponseModel<Vehicule>> {
        return this.httpClient.get<any>(this.apiUrl + '/my/vehicles').pipe(
            map(response => {
                // Si la réponse est déjà au format ListResponseModel
                if (response && response.data && Array.isArray(response.data)) {
                    return response;
                }
                // Si la réponse est un tableau direct
                if (Array.isArray(response)) {
                    return {
                        success: true,
                        message: "Véhicules récupérés avec succès",
                        data: response
                    };
                }
                // Si la réponse est vide ou invalide
                return {
                    success: true,
                    message: "Aucun véhicule trouvé",
                    data: []
                };
            }),
            catchError(this.handleError)
        );
    }

    // Get vehicle by ID
    getVehiculeById(id: string): Observable<Vehicule> {
        return this.httpClient.get<Vehicule>(`${this.apiUrl}/${id}`);
    }

    // Create new vehicle
    createVehicule(vehicule: Vehicule): Observable<Vehicule> {
        return this.httpClient.post<Vehicule>(this.apiUrl, vehicule);
    }

    // Update vehicle
    updateVehicule(id: string, vehicule: Vehicule): Observable<Vehicule> {
        return this.httpClient.put<Vehicule>(`${this.apiUrl}/${id}`, vehicule);
    }

    // Delete vehicle
    deleteVehicule(id: string): Observable<void> {
        return this.httpClient.delete<void>(`${this.apiUrl}/${id}`);
    }

    // Get vehicules by agency
    getVoituresByAgence(agenceId: string): Observable<ListResponseModel<Vehicule>> {
        return this.httpClient.get<any>(this.apiEndpoints.byAgence(agenceId)).pipe(
            tap(response => console.log("Agency Voitures Raw:", response)),
            map((response) => {
                let data: Vehicule[] = [];
                if (Array.isArray(response)) {
                    data = response.map((item: any) => this.mapVehiculeData(item));
                } else if (response && response.data && Array.isArray(response.data)) {
                    data = response.data.map((item: any) => this.mapVehiculeData(item));
                }

                return {
                    success: true,
                    message: "Voitures retrieved successfully",
                    data: data
                };
            }),
            catchError(this.handleError)
        )
    }

    // Get categories
    getCategories(): Observable<any> {
        return this.httpClient.get<any>(this.apiEndpoints.categories).pipe(
            tap(response => console.log("Raw categories response:", response)),
            map(response => {
                if (Array.isArray(response)) {
                    return response;
                } else if (response && response.data) {
                    return response.data;
                } else {
                    return [];
                }
            }),
            catchError(error => {
                console.error('Error fetching categories:', error);
                return of([]);
            })
        );
    }

    // Get marques
    getMarques(): Observable<any> {
        return this.httpClient.get<any>(this.apiEndpoints.marques).pipe(
            tap(response => console.log("Raw marques response:", response)),
            map(response => {
                if (Array.isArray(response)) {
                    return response;
                } else if (response && response.data) {
                    return response.data;
                } else {
                    return [];
                }
            }),
            catchError(error => {
                console.error('Error fetching marques:', error);
                return of([]);
            })
        );
    }

    // Get modeles
    getModeles(): Observable<any> {
        return this.httpClient.get<any>(this.apiEndpoints.modeles).pipe(
            tap(response => console.log("Raw modeles response:", response)),
            map(response => {
                if (Array.isArray(response)) {
                    return response;
                } else if (response && response.data) {
                    return response.data;
                } else {
                    return [];
                }
            }),
            catchError(error => {
                console.error('Error fetching modeles:', error);
                return of([]);
            })
        );
    }

    // Get modeles by marque ID
    getModelesByMarque(marqueId: number): Observable<any> {
        return this.httpClient.get<any>(this.apiEndpoints.modelesByMarque(marqueId.toString())).pipe(
            tap(response => console.log("Raw modeles by marque response:", response)),
            map(response => {
                if (Array.isArray(response)) {
                    return response;
                } else if (response && response.data) {
                    return response.data;
                } else {
                    return [];
                }
            }),
            catchError(error => {
                console.error('Error fetching modeles by marque:', error);
                return of([]);
            })
        );
    }

    // Get marque-modele pairs
    getMarqueModelesPairs(): Observable<any> {
        return this.httpClient.get<any>(this.apiEndpoints.modeleMarques).pipe(
            tap(response => console.log("Raw marque-modele pairs response:", response)),
            map(response => {
                if (Array.isArray(response)) {
                    return response;
                } else if (response && response.data) {
                    return response.data;
                } else {
                    return [];
                }
            }),
            catchError(error => {
                console.error('Error fetching marque-modele pairs:', error);
                return of([]);
            })
        );
    }

    // Map backend data to our Vehicule interface
    private mapVehiculeData(item: any): Vehicule {
        return {
            id: item.id || item._id || '',
            matricule: item.matricule || '',
            marqueId: Number(item.marqueId) || 0,
            modeleId: Number(item.modeleId) || 0,
            categorieId: Number(item.categorieId) || 0,
            agenceId: item.agenceId || '',
            couleur: item.couleur || '',
            annee: Number(item.annee) || new Date().getFullYear(),
            tarifJournalier: Number(item.tarifJournalier) || 0,
            carburant: item.carburant || 'essence',
            transmission: item.transmission || 'manuelle',
            kilometrage: Number(item.kilometrage) || 0,
            disponible: Boolean(item.disponible),
            imageUrl: item.imageUrl || item.image || '',
            climatisation: Boolean(item.climatisation),
            gps: Boolean(item.gps),
            bluetooth: Boolean(item.bluetooth),
            nombrePlaces: Number(item.nombrePlaces) || 5,
            nombrePortes: Number(item.nombrePortes) || 4,
            description: item.description || '',
            marque: item.marque?.nom || item.marque || '',
            modele: item.modele?.nom || item.modele || '',
            prix: Number(item.prix) || Number(item.tarifJournalier) || 0,
            agence: item.agence ? {
                id: item.agence.id || item.agence._id || '',
                nom: item.agence.nom || ''
            } : undefined,
            categorie: item.categorie ? {
                id: Number(item.categorie.id) || Number(item.categorieId) || 0,
                nom: item.categorie.nom || ''
            } : undefined
        };
    }

    // Helper method to extract the error message
    private getErrorMessage(error: any): string {
        let detailedError = "Unknown error occurred";

        // For 404 errors, add a special message about checking API configuration
        if (error.status === 404) {
            // Try to diagnose API endpoints
            this.checkAvailableEndpoints().subscribe(info => {
                console.log("API Endpoint Diagnostic:", info);
            });

            return `Server endpoint not found (404). Please check API configuration. Path: ${error.url}`;
        }

        if (error.error) {
            if (typeof error.error === 'string') {
                detailedError = error.error;
            } else if (error.error.message) {
                detailedError = error.error.message;
            } else if (error.error.error) {
                detailedError = error.error.error;
            } else {
                detailedError = JSON.stringify(error.error);
            }
        }
        return detailedError;
    }

    // Helper method to log detailed error info
    private logDetailedError(error: any, payload: any): void {
        console.error('Detailed error:', this.getErrorMessage(error));
        console.groupCollapsed('Full error analysis');

        // Check HTTP error status
        if (error.status) {
            console.error(`HTTP Status: ${error.status} ${error.statusText}`);

            switch (error.status) {
                case 400:
                    console.error('Bad Request: The server could not understand the request due to invalid syntax or missing parameters');
                    break;
                case 401:
                    console.error('Unauthorized: Authentication is required and has failed or has not been provided');
                    break;
                case 403:
                    console.error('Forbidden: The server understood the request but refuses to authorize it');
                    break;
                case 404:
                    console.error('Not Found: The requested resource could not be found');
                    break;
                case 409:
                    console.error('Conflict: The request conflicts with the current state of the server');
                    break;
                case 500:
                    console.error('Internal Server Error: The server encountered an unexpected condition');
                    break;
            }
        }

        // Log information about the payload that might be causing issues
        if (payload) {
            // Check for missing required fields
            const requiredFields = ['matricule', 'marqueId', 'modeleId', 'categorieId', 'agenceId', 'couleur', 'carburant', 'transmission'];
            const missingFields = requiredFields.filter(field => !payload[field]);

            if (missingFields.length > 0) {
                console.error('❌ Missing required fields:', missingFields);
            }

            // Check for field format issues
            if (payload.categorieId === '0' || payload.categorieId === 0) {
                console.error('❌ Category ID is 0, which is likely invalid');
            }
            if (typeof payload.marqueId !== 'number') {
                console.error(`❌ Invalid marqueId type: ${typeof payload.marqueId}, value: ${payload.marqueId}`);
            }
            if (typeof payload.modeleId !== 'number') {
                console.error(`❌ Invalid modeleId type: ${typeof payload.modeleId}, value: ${payload.modeleId}`);
            }
            if (!payload.agenceId) {
                console.error('❌ Missing agenceId which is required');
            } else if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.agenceId)) {
                console.error(`❌ agenceId may not be in valid UUID format: ${payload.agenceId}`);
            }

            // Check data types of all fields
            console.log('Field data types:');
            Object.entries(payload).forEach(([key, value]) => {
                console.log(`${key}: ${typeof value} = ${value}`);
            });
        }

        // Print the error object
        if (error.error) {
            console.error('Server error response:', error.error);
        }

        console.groupEnd();
    }

    // Upload image
    uploadImage(file: File): Observable<string> {
        const formData = new FormData();
        formData.append('image', file, file.name);

        const headers = this.createAuthorizationHeader();
        // Remove Content-Type as it will be set automatically with the correct boundary for FormData
        headers.delete('Content-Type');

        return this.httpClient.post<any>(this.apiEndpoints.upload, formData, { headers }).pipe(
            tap(response => console.log("Image upload response:", response)),
            map(response => {
                // Return image URL from various possible response formats
                if (response && response.imageUrl) return response.imageUrl;
                if (response && response.url) return response.url;
                if (response && response.data && response.data.url) return response.data.url;
                if (response && response.data && response.data.imageUrl) return response.data.imageUrl;
                if (typeof response === 'string') return response;

                throw new Error('Invalid image upload response format');
            }),
            catchError(error => {
                console.error('Error uploading image:', error);
                return throwError(() => new Error('Failed to upload image: ' + error.message));
            })
        );
    }

    private createAuthorizationHeader(): HttpHeaders {
        const token = localStorage.getItem("token");
        console.log('Creating authorization header. Token exists:', !!token);

        if (token) {
            console.log('Token length:', token.length);
            console.log('Token starts with:', token.substring(0, 15) + '...');
        }

        let headers = new HttpHeaders();

        if (token) {
            // Make sure token doesn't have unexpected prefixes
            const cleanToken = token.replace(/^(Bearer\s+|bearer\s+)/i, '');

            // Make sure to format the Bearer token correctly with space after "Bearer"
            headers = headers.set("Authorization", `Bearer ${cleanToken}`);
            console.log('Authorization header set with Bearer prefix');
        } else {
            console.warn('No authentication token found in localStorage');
        }

        // Ensure Content-Type is set for JSON
        headers = headers.set("Content-Type", "application/json");

        // Log headers for debugging
        const headerKeys = headers.keys();
        console.log('Request headers:', headerKeys.map(key => `${key}: ${headers.get(key)}`));

        return headers;
    }

    private handleError(error: HttpErrorResponse) {
        console.error("API Error:", error)
        let errorMessage = "An unknown error occurred"

        if (error.error instanceof ErrorEvent) {
            errorMessage = `Error: ${error.error.message}`
        } else {
            errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`
        }

        return throwError(() => new Error(errorMessage))
    }

    // Check if a model is compatible with a marque
    isModeleCompatibleWithMarque(modele: string, marque: string): boolean {
        // This is a simple check, in a real app we would fetch the data from the backend
        if (!modele || !marque) return false;

        // In a real implementation, we would have a mapping of marques to modeles
        return true;
    }

    // Helper method to check for available endpoints
    private checkAvailableEndpoints(): Observable<string> {
        console.log('Checking available API endpoints...');
        const headers = this.createAuthorizationHeader();

        // Try to get the API endpoints to see what is available
        return this.httpClient.get<any>(`${environment.apiUrl}`, { headers }).pipe(
            tap(response => {
                console.log('API endpoint response:', response);
            }),
            map(response => {
                return 'API endpoint accessible';
            }),
            catchError(error => {
                console.error('Error checking API endpoint:', error);
                return of(`Error checking API: ${error.status} ${error.statusText}`);
            })
        );
    }

    // Public diagnostic method to help debug API issues
    diagnosticCheck(): Observable<any> {
        console.log('Running full diagnostic on API configuration...');
        console.log('Current environment.apiUrl:', environment.apiUrl);

        const headers = this.createAuthorizationHeader();

        // Test a series of possible URL formats to find which ones work
        const testUrls = [
            'http://localhost:3000/vehicules',
            'http://localhost:3000/vehicule',
            environment.apiUrl + '/vehicules',
            environment.apiUrl + '/vehicule'
        ];

        const diagnosticTests = testUrls.map(url => {
            return this.httpClient.get(url, { headers }).pipe(
                map(() => ({ url, status: 'SUCCESS', statusCode: 200 })),
                catchError(error => of({
                    url,
                    status: 'FAILED',
                    statusCode: error.status,
                    message: error.statusText || error.message
                }))
            );
        });

        return forkJoin(diagnosticTests).pipe(
            map(results => {
                console.log('Diagnostic Results:', results);

                // Find working endpoints
                const workingEndpoints = results
                    .filter(result => result.status === 'SUCCESS')
                    .map(result => result.url);

                console.log('Working endpoints:', workingEndpoints);

                return {
                    allResults: results,
                    workingEndpoints,
                    recommendedEndpoint: workingEndpoints[0] || null
                };
            })
        );
    }

    // Public method to test API endpoints
    testApiEndpoints(): Observable<any> {
        console.log('Testing various API endpoints to find which ones work...');
        const headers = this.createAuthorizationHeader();

        // Base URL from environment already includes /api
        const apiBase = environment.apiUrl;

        // List of endpoints to test - updated with correct paths
        const testEndpoints = [
            `${apiBase}/vehicules`,
            `${apiBase}/vehicule`,
            `${apiBase.replace('/vehicule', '')}/vehicules`,
            `${apiBase.replace('/vehicule', '')}/vehicule`,
            `${apiBase}/marques`,
            `${apiBase}/modeles`,
            `${apiBase}/categorie`
        ];

        const results: { [key: string]: string } = {};

        // Create observables for testing each endpoint
        const testObservables = testEndpoints.map(endpoint => {
            return this.httpClient.get(endpoint, { headers }).pipe(
                map(() => ({ endpoint, status: 'accessible' })),
                catchError(error => of({ endpoint, status: `${error.status} ${error.statusText}` }))
            );
        });

        // Combine all test results
        return forkJoin(testObservables).pipe(
            map(testsResults => {
                const endpointStatus: { [endpoint: string]: string } = {};

                testsResults.forEach(result => {
                    endpointStatus[result.endpoint] = result.status;
                });

                console.log('API Endpoints Test Results:', endpointStatus);
                return endpointStatus;
            })
        );
    }

    // Generic request method with retry and error handling
    private request<T>(method: string, url: string, body?: any): Observable<T> {
        const headers = this.createAuthorizationHeader();
        let request: Observable<T>;

        console.log(`Making ${method} request to: ${url}`);

        switch (method.toUpperCase()) {
            case 'GET':
                request = this.httpClient.get<T>(url, { headers });
                break;
            case 'POST':
                request = this.httpClient.post<T>(url, body, { headers });
                break;
            case 'PUT':
                request = this.httpClient.put<T>(url, body, { headers });
                break;
            case 'DELETE':
                request = this.httpClient.delete<T>(url, { headers });
                break;
            default:
                return throwError(() => new Error(`Unsupported method: ${method}`));
        }

        return request.pipe(
            // Retry with exponential backoff
            retryWhen(errors =>
                errors.pipe(
                    // Log the error
                    tap(error => console.warn(`Request error (will retry): ${error.status} ${error.message}`)),
                    // Count attempts
                    scan((attempts, error) => {
                        // Don't retry certain HTTP status codes (404, 401, etc.)
                        if (error.status === 404 || error.status === 401 || error.status === 403 || attempts >= 2) {
                            throw error;
                        }
                        return attempts + 1;
                    }, 0),
                    // Delay between attempts (500ms, 1000ms)
                    delayWhen(attempts => timer(attempts * 500)),
                    // Try up to 2 times
                    mergeMap(attempts => {
                        if (attempts >= 2) {
                            return throwError(() => new Error('Maximum retry attempts reached'));
                        }
                        return of(attempts);
                    })
                )
            ),
            tap(response => console.log(`${method} response from ${url}:`, response)),
            catchError(error => {
                console.error(`Request ${method} ${url} failed:`, error);
                return throwError(() => error);
            })
        );
    }

    getVehicules(): Observable<Vehicule[]> {
        const headers = this.createAuthorizationHeader();
        const role = localStorage.getItem('role')?.toLowerCase();
        const agenceId = localStorage.getItem('agenceId');

        if (role === 'admin_agence' && agenceId) {
            // For admin_agence, only get vehicles from their agency
            return this.httpClient.get<Vehicule[]>(`${this.apiUrl}/agences/${agenceId}/vehicules`, { headers });
        } else {
            // For super admin, get all vehicles
            return this.httpClient.get<Vehicule[]>(`${this.apiUrl}/vehicules`, { headers });
        }
    }

    // Get vehicles with promotions
    getVehiculesWithPromotions(): Observable<Vehicule[]> {
        return this.httpClient.get<Vehicule[]>(`${environment.apiUrl}/promotions/vehicules/with-promotions`);
    }

    // Get vehicles with promotions for a specific agency
    getVehiculesWithPromotionsByAgence(agenceId: string): Observable<Vehicule[]> {
        return this.httpClient.get<Vehicule[]>(`${environment.apiUrl}/promotions/vehicules/with-promotions/agence/${agenceId}`);
    }

    // Get vehicles by agency (super admin filter)
    getVehiculesByAgence(agenceId: string): Observable<Vehicule[]> {
        const headers = this.createAuthorizationHeader();
        return this.httpClient.get<Vehicule[]>(`${this.apiUrl}/agence/${agenceId}`, { headers }).pipe(
            map(response => Array.isArray(response) ? response : [])
        );
    }

    // Get my vehicles (admin agence)
    getMyVehicules(): Observable<Vehicule[]> {
        return this.httpClient.get<any>(`${environment.apiUrl}/vehicules/my/vehicles`).pipe(
            map(response => Array.isArray(response) ? response : [])
        );
    }
}