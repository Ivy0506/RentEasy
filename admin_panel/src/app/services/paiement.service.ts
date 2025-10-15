import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ListResponseModel } from '../models/listResponseModel';
import { Paiement } from '../models/paiement';

@Injectable({
  providedIn: 'root'
})
export class PaiementService {
  apiUrl = 'http://localhost:3000/reglements';

  constructor(private httpClient: HttpClient) { }

  // Get all payments (super admin)
  getAllPayments(): Observable<ListResponseModel<Paiement>> {
    return this.httpClient.get<ListResponseModel<Paiement>>(this.apiUrl);
  }

  // Get payments for the current agency (admin agence)
  getAgencyPayments(): Observable<ListResponseModel<Paiement>> {
    return this.httpClient.get<ListResponseModel<Paiement>>(this.apiUrl + '/agence');
  }

  // Get payment by ID
  getPaymentById(id: number): Observable<Paiement> {
    return this.httpClient.get<Paiement>(`${this.apiUrl}/${id}`);
  }

  // Create new payment
  createPayment(payment: Paiement): Observable<Paiement> {
    return this.httpClient.post<Paiement>(this.apiUrl, payment);
  }

  // Update payment
  updatePayment(id: number, payment: Paiement): Observable<Paiement> {
    return this.httpClient.put<Paiement>(`${this.apiUrl}/${id}`, payment);
  }

  // Delete payment
  deletePayment(id: number): Observable<void> {
    return this.httpClient.delete<void>(`${this.apiUrl}/${id}`);
  }
} 