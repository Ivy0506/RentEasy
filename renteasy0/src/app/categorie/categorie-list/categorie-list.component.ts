import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CategorieService, Categorie } from '../../services/categorie.service';

@Component({
  selector: 'app-categorie-list',
  templateUrl: './categorie-list.component.html',
  styleUrls: ['./categorie-list.component.css'],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class CategorieListComponent implements OnInit {
  categories: Categorie[] = [];
  loading = false;
  error = '';

  constructor(private categorieService: CategorieService) { }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading = true;
    this.error = '';
    
    this.categorieService.getAllCategories().subscribe({
      next: (categories) => {
        this.categories = categories.map(cat => ({
          ...cat,
          icon: this.getIconForCategory(cat.nom)
        }));
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Erreur lors du chargement des catégories';
        this.loading = false;
        console.error('Erreur:', err);
      }
    });
  }

  getIconForCategory(nom: string): string {
    const lower = nom.toLowerCase();
    if (lower.includes('voiture') || lower.includes('car')) return 'fa-car';
    if (lower.includes('moto')) return 'fa-motorcycle';
    if (lower.includes('camion')) return 'fa-truck';
    if (lower.includes('vélo') || lower.includes('velo') || lower.includes('bicycle')) return 'fa-bicycle';
    if (lower.includes('bus')) return 'fa-bus';
    if (lower.includes('utilitaire')) return 'fa-shuttle-van';
    // Icône par défaut
    return 'fa-car';
  }
}
