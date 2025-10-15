import { HttpClient, HttpHeaders, type HttpErrorResponse } from "@angular/common/http"
import { Injectable } from "@angular/core"
import { Observable, throwError, of } from "rxjs"
import { catchError, map, tap, retry } from "rxjs/operators"
import { environment } from "../../../environments/environment"
import { ListResponseModel } from "../../responseModels/ListResponseModule"
import { ResponseModel } from "../../responseModels/responseModel"

// Define Category interface (merged from Category model)
export interface Category {
    id: string | number;
    nom: string;
    description?: string;
}

@Injectable({
    providedIn: "root",
})
export class CategorieService {
    private apiUrl = environment.apiUrl;

    // Single source of truth for endpoints
    private endpoints = {
        base: `${this.apiUrl}/categorie`,
        getAll: `${this.apiUrl}/categorie/getall`,
        getById: (id: string) => `${this.apiUrl}/categorie/${id}`,
        create: `${this.apiUrl}/categorie/add`,
        update: (id: string) => `${this.apiUrl}/categorie/${id}`,
        delete: (id: string) => `${this.apiUrl}/categorie/${id}`,
        getVehiclesByCategory: (id: string) => `${this.apiUrl}/vehicules/categorie/${id}`
    };

    constructor(private httpClient: HttpClient) { }

    // Get all categories
    getAllCategories(): Observable<Category[]> {
        return this.httpClient.get<Category[]>(this.endpoints.getAll).pipe(
            tap(response => console.log('Categories response:', response)),
            catchError(this.handleError)
        );
    }

    // Get category by ID
    getCategoryById(id: string): Observable<Category> {
        return this.httpClient.get<Category>(this.endpoints.getById(id)).pipe(
            tap(response => console.log(`Category ${id} response:`, response)),
            catchError(this.handleError)
        );
    }

    // Get vehicles by category
    getVehiclesByCategory(categoryId: string): Observable<any> {
        return this.httpClient.get(this.endpoints.getVehiclesByCategory(categoryId)).pipe(
            tap(response => console.log(`Vehicles for category ${categoryId}:`, response)),
            catchError(this.handleError)
        );
    }

    // Add new category
    addCategory(category: Category): Observable<any> {
        const headers = this.createAuthorizationHeader();
        // Only send nom and description, not id
        const payload: any = {
            nom: category.nom,
            description: category.description
        };
        return this.httpClient.post(this.endpoints.create, payload, { headers }).pipe(
            tap(response => console.log('Add category response:', response)),
            catchError(this.handleError)
        );
    }

    // Update category
    updateCategory(category: Category): Observable<any> {
        const headers = this.createAuthorizationHeader();
        const id = typeof category.id === 'number' ? category.id.toString() : category.id;
        // Only send nom and description, not id
        const payload: any = {
            nom: category.nom,
            description: category.description
        };
        return this.httpClient.put(this.endpoints.update(id), payload, { headers }).pipe(
            tap(response => console.log('Update category response:', response)),
            catchError(this.handleError)
        );
    }

    // Delete category
    deleteCategory(id: string | number): Observable<any> {
        const headers = this.createAuthorizationHeader();
        const stringId = typeof id === 'number' ? id.toString() : id;
        return this.httpClient.delete(this.endpoints.delete(stringId), { headers }).pipe(
            tap(response => console.log('Delete category response:', response)),
            catchError(this.handleError)
        );
    }

    // For backwards compatibility
    getCategories(): Observable<any> {
        return this.getAllCategories();
    }

    private createAuthorizationHeader(): HttpHeaders {
        const token = localStorage.getItem("token");
        return new HttpHeaders({
            "Authorization": `Bearer ${token || ""}`,
            "Content-Type": "application/json",
        });
    }

    private handleError(error: HttpErrorResponse) {
        console.error("API Error:", error);
        let errorMessage = "An unknown error occurred";

        if (error.error instanceof ErrorEvent) {
            errorMessage = `Error: ${error.error.message}`;
        } else {
            errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
        }

        return throwError(() => new Error(errorMessage));
    }
}