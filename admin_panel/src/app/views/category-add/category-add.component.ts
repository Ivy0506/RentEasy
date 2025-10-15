import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CategorieService, Category } from '../../services/categorieService/categorie.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-category-add',
  standalone: true,
  templateUrl: './category-add.component.html',
  styleUrls: ['./category-add.component.scss'],
  imports: [FormsModule, RouterModule],
})
export class CategoryAddComponent {
  category: Category = {
    id: 0,
    nom: '',
    description: ''
  };

  constructor(private categoryService: CategorieService, private router: Router) { }

  onSubmit(): void {
    console.log('Submitting category:', this.category); // ✅ Debug
    this.categoryService.addCategory(this.category).subscribe({
      next: () => {
        console.log('Category added successfully');
        this.router.navigate(['/categories']);
      },
      error: (err) => {
        console.error('Error adding category:', err); // ⛔ see if there's a backend/API problem
      }
    });
  }

}

