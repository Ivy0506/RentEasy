import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../../models/user';
import { ResponseModel } from '../../models/response-model';
import { ListResponseModel } from '../../models/list-response-model';
import { AuthService } from '../authService/auth.service';

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private apiUrl = `${environment.apiUrl}/users`;

    constructor(
        private http: HttpClient,
        private authService: AuthService
    ) { }

    getAllUsers(): Observable<User[]> {
        const headers = this.createAuthorizationHeader();
        return this.http.get<ListResponseModel<User>>(this.apiUrl, { headers }).pipe(
            map(response => {
                if (!response.data) {
                    return [];
                }
                return response.data;
            }),
            catchError(this.handleError)
        );
    }

    getUser(id: string): Observable<User> {
        const headers = this.createAuthorizationHeader();
        return this.http.get<ResponseModel<User>>(`${this.apiUrl}/${id}`, { headers }).pipe(
            map(response => {
                if (!response.data) {
                    throw new Error('No user data received');
                }
                return response.data;
            }),
            catchError(this.handleError)
        );
    }

    createUser(user: Partial<User>): Observable<User> {
        const headers = this.createAuthorizationHeader();
        return this.http.post<ResponseModel<User>>(this.apiUrl, user, { headers }).pipe(
            map(response => {
                if (!response.data) {
                    throw new Error('No user data received');
                }
                return response.data;
            }),
            catchError(this.handleError)
        );
    }

    updateUser(id: string, user: Partial<User>): Observable<User> {
        const headers = this.createAuthorizationHeader();
        return this.http.put<ResponseModel<User>>(`${this.apiUrl}/${id}`, user, { headers }).pipe(
            map(response => {
                if (!response.data) {
                    throw new Error('No user data received');
                }
                return response.data;
            }),
            catchError(this.handleError)
        );
    }

    deleteUser(id: string): Observable<void> {
        const headers = this.createAuthorizationHeader();
        return this.http.delete<ResponseModel<void>>(`${this.apiUrl}/${id}`, { headers }).pipe(
            map(() => { }),
            catchError(this.handleError)
        );
    }

    updateProfile(userId: string, data: Partial<User>): Observable<User> {
        const updateData = {
            nom: data.nom,
            prenom: data.prenom,
            telephone: data.telephone,
            email: data.email
        };
        return this.http.put<User>(`${this.apiUrl}/${userId}`, updateData);
    }

    uploadProfileImage(formData: FormData) {
        return this.http.post(environment.apiUrl + '/users/profile/image', formData);    }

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
        console.error('User Service Error:', error);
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
                errorMessage = `Code d'erreur: ${error.status}, message: ${error.message}`;
            }
        }
        return throwError(() => new Error(errorMessage));
    }
} 