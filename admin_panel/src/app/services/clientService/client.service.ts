import { HttpClient, HttpHeaders, type HttpErrorResponse } from "@angular/common/http"
import { Injectable } from "@angular/core"
import { type Observable, throwError, map } from "rxjs"
import { catchError, tap } from "rxjs/operators"
import type { Client } from "../../models/client"
import type { ListResponseModel } from "../../responseModels/ListResponseModule"
import type { ResponseModel } from "../../responseModels/responseModel"
import { environment } from "../../../environments/environment"

@Injectable({
  providedIn: "root",
})
export class ClientService {
  private apiUrl = environment.apiUrl + "/users"

  constructor(private httpClient: HttpClient) { }

  // Get all clients
  getAllClients(): Observable<ListResponseModel<Client>> {
    return this.httpClient.get<any>(this.apiUrl + "?role=client").pipe(
      tap((response) => console.log("API Response", response)),
      map((response) => {
        // Check if the response has a data property
        const clientsData = response.data || [];
        return {
          success: true,
          message: "Clients retrieved successfully",
          data: clientsData
        };
      }),
      catchError(this.handleError)
    );
  }

  // Get all clients for the current agency (admin agence)
  getAgencyClients(): Observable<ListResponseModel<Client>> {
    return this.httpClient.get<any>(this.apiUrl + '/agence/clients').pipe(
      tap((response) => console.log("API Response", response)),
      map((response) => {
        const clientsData = response.data || [];
        return {
          success: true,
          message: "Clients retrieved successfully",
          data: clientsData
        };
      }),
      catchError(this.handleError)
    );
  }

  // Add new client
  addClient(client: Client): Observable<ResponseModel> {
    const headers = this.createAuthorizationHeader()
    const newPath = this.apiUrl + "/add"

    const createClientDto: any = {
      nom: client.nom,
      prenom: client.prenom,
      email: client.email,
      telephone: client.telephone,
      adresse: client.adresse,
      actif: client.actif || true,
      role: "CLIENT",
    }

    if (client.motDePasse) {
      createClientDto.motDePasse = client.motDePasse
    }

    return this.httpClient.post<ResponseModel>(newPath, createClientDto, { headers }).pipe(catchError(this.handleError))
  }

  // Update existing client
  updateClient(client: Client): Observable<ResponseModel> {
    const headers = this.createAuthorizationHeader()
    const url = `${this.apiUrl}/${client.id}`

    const updateClientDto: any = {
      nom: client.nom,
      prenom: client.prenom,
      email: client.email,
      telephone: client.telephone,
      adresse: client.adresse,
      actif: client.actif,
    }

    if (client.motDePasse) {
      updateClientDto.motDePasse = client.motDePasse
    }

    return this.httpClient.put<ResponseModel>(url, updateClientDto, { headers }).pipe(catchError(this.handleError))
  }

  // Delete client
  deleteClient(client: Client): Observable<ResponseModel> {
    const headers = this.createAuthorizationHeader()
    const url = `${this.apiUrl}/${client.id}`
    return this.httpClient.delete<ResponseModel>(url, { headers }).pipe(catchError(this.handleError))
  }

  // Create authorization header
  private createAuthorizationHeader(): HttpHeaders {
    const token = localStorage.getItem("token")
    return new HttpHeaders({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    })
  }

  // Error handling
  private handleError(error: HttpErrorResponse) {
    console.error("API Error:", error)
    let errorMessage = "An unknown error occurred"

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`
    } else {
      // Server-side error
      errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`
    }

    return throwError(() => new Error(errorMessage))
  }
}
