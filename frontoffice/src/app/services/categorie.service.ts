import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface Categorie {
  id: number;
  nom: string;
  description: string;
  icon?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CategorieService {
  private apiUrl = 'http://localhost:3000/categorie/getall';

  constructor(private http: HttpClient) { }

  getAllCategories(): Observable<Categorie[]> {
    return this.http.get<{ data: Categorie[] }>(this.apiUrl).pipe(
      map(res => res.data)
    );
  }

  // getCategorieById n'est pas utilisé avec ce backend, à adapter si besoin
} 