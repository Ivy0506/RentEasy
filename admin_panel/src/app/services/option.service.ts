import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Option } from '../models/option';

@Injectable({
    providedIn: 'root'
})
export class OptionService {
    private apiUrl = `${environment.apiUrl}/options`;

    constructor(private http: HttpClient) { }

    private getHeaders(): HttpHeaders {
        const token = localStorage.getItem('token');
        return new HttpHeaders({
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        });
    }

    createOption(option: Option): Observable<Option> {
        return this.http.post<Option>(this.apiUrl, option, { headers: this.getHeaders() });
    }

    getAllOptions(): Observable<Option[]> {
        return this.http.get<Option[]>(this.apiUrl, { headers: this.getHeaders() });
    }

    getOptionById(id: string): Observable<Option> {
        return this.http.get<Option>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
    }

    updateOption(id: string, option: Option): Observable<Option> {
        return this.http.put<Option>(`${this.apiUrl}/${id}`, option, { headers: this.getHeaders() });
    }

    deleteOption(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
    }
} 