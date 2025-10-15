import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { CategorieService, Category } from '../../services/categorieService/categorie.service';
import { FilterPipePipe } from '../../pipes/filter-pipe.pipe';
import { Observable } from 'rxjs';



@Component({
  selector: 'app-category',
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule],
  templateUrl: './category.component.html',
  styleUrls: ['./category.component.scss'],
  providers: [FilterPipePipe]
})
export class CategoryComponent implements OnInit {
  categories: Category[] = [];
  showModal: boolean = false;
  isLoading: boolean = false;

  category: Category = {
    id: 0,
    nom: '',
    description: ''
  };

  constructor(private categoryService: CategorieService) { }

  ngOnInit(): void {
    this.getCategories();
  }

  openAddAgenceModal(): void {
    this.resetCategory();
    this.showModal = true;
  }

  getCategories() {
    this.isLoading = true;
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data.data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des catégories:', err);
        this.isLoading = false;
      }
    });
  }
  resetCategory(): void {
    this.category = {
      id: 0,
      nom: '',
      description: ''
    };
  }

  onSubmit() {
    this.isLoading = true;
    if (this.category.id === 0) {
      // Si id=0, alors c'est un nouvel élément
      this.categoryService.addCategory(this.category).subscribe({
        next: (data) => {
          this.resetCategory();
          this.getCategories();
          this.showModal = false;
        },
        error: (err) => {
          console.error('Erreur lors de l\'ajout de la catégorie:', err);
          this.isLoading = false;
        }
      });
    } else {
      // Sinon, c'est une mise à jour
      this.categoryService.updateCategory(this.category).subscribe({
        next: (data) => {
          this.resetCategory();
          this.getCategories();
          this.showModal = false;
        },
        error: (err) => {
          console.error('Erreur lors de la mise à jour de la catégorie:', err);
          this.isLoading = false;
        }
      });
    }
  }


  confirmDelete(category: Category) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette catégorie?')) {
      this.isLoading = true;
      this.categoryService.deleteCategory(category.id).subscribe({
        next: () => this.getCategories(),
        error: (err) => {
          console.error('Erreur lors de la suppression:', err);
          this.isLoading = false;
        }
      });
    }
  }


  editCategory(category: Category) {
    this.category = { ...category }; // Remplir le formulaire avec les infos existantes
    this.showModal = true; // Ouvrir le formulaire
  }

}
