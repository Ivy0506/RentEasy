import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Payment } from '../models/payment.model';

@Injectable({
    providedIn: 'root'
})
export class PaymentService {
    private apiUrl = `${environment.apiUrl}/reglement`;

    constructor(private http: HttpClient) { }

    private getHeaders(): HttpHeaders {
        const token = localStorage.getItem('token');
        return new HttpHeaders({
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        });
    }

    createPayment(payment: Payment): Observable<Payment> {
        return this.http.post<Payment>(this.apiUrl, payment, { headers: this.getHeaders() });
    }

    getAllPayments(): Observable<Payment[]> {
        return this.http.get<Payment[]>(this.apiUrl, { headers: this.getHeaders() });
    }

    getPaymentById(id: string): Observable<Payment> {
        return this.http.get<Payment>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
    }
} 