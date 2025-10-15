import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { tap } from 'rxjs/operators';

@Injectable({
    providedIn: 'root'
})
export class DebugService {
    constructor(private http: HttpClient) { }

    testAgencesEndpoint(): Observable<any> {
        const headers = this.createHeaders();
        console.log('Testing agence endpoint with URL:', `${environment.apiUrl}/agence`);
        console.log('Headers:', headers);

        return this.http.get(`${environment.apiUrl}/agence`, { headers })
            .pipe(
                tap(
                    data => console.log('Agences API Response:', data),
                    error => console.error('Agences API Error:', error)
                )
            );
    }

    testMarquesEndpoint(): Observable<any> {
        const headers = this.createHeaders();
        console.log('Testing marques endpoint with URL:', `${environment.apiUrl}/marques`);
        return this.http.get(`${environment.apiUrl}/marques`, { headers })
            .pipe(
                tap(
                    data => console.log('Marques API Response:', data),
                    error => console.error('Marques API Error:', error)
                )
            );
    }

    testVehiculeMarquesEndpoint(): Observable<any> {
        const headers = this.createHeaders();
        console.log('Testing vehicule marques endpoint with URL:', `${environment.apiUrl}/vehicules/marques`);
        return this.http.get(`${environment.apiUrl}/vehicules/marques`, { headers })
            .pipe(
                tap(
                    data => console.log('Vehicule Marques API Response:', data),
                    error => console.error('Vehicule Marques API Error:', error)
                )
            );
    }

    testModelesEndpoint(): Observable<any> {
        const headers = this.createHeaders();
        console.log('Testing modeles endpoint with URL:', `${environment.apiUrl}/modeles`);
        return this.http.get(`${environment.apiUrl}/modeles`, { headers })
            .pipe(
                tap(
                    data => console.log('Modeles API Response:', data),
                    error => console.error('Modeles API Error:', error)
                )
            );
    }

    testVehiculeModelesEndpoint(): Observable<any> {
        const headers = this.createHeaders();
        console.log('Testing vehicule modeles endpoint with URL:', `${environment.apiUrl}/vehicules/modeles`);
        return this.http.get(`${environment.apiUrl}/vehicules/modeles`, { headers })
            .pipe(
                tap(
                    data => console.log('Vehicule Modeles API Response:', data),
                    error => console.error('Vehicule Modeles API Error:', error)
                )
            );
    }

    testVehiculeModelesMarquesEndpoint(): Observable<any> {
        const headers = this.createHeaders();
        console.log('Testing vehicule modeles-marques endpoint with URL:', `${environment.apiUrl}/vehicules/modeles-marques`);
        return this.http.get(`${environment.apiUrl}/vehicules/modeles-marques`, { headers })
            .pipe(
                tap(
                    data => console.log('Vehicule Modeles-Marques API Response:', data),
                    error => console.error('Vehicule Modeles-Marques API Error:', error)
                )
            );
    }

    private createHeaders(): HttpHeaders {
        const token = localStorage.getItem('token');
        let headers = new HttpHeaders({ 'Content-Type': 'application/json' });

        if (token) {
            headers = headers.set('Authorization', `Bearer ${token}`);
        }

        return headers;
    }
} 