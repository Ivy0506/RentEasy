import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FavorisService } from '../../services/favoris.service';
import { Vehicule } from '../../services/vehicule.service';

@Component({
  selector: 'app-favoris-list',
  templateUrl: './favoris-list.component.html',
  styles: [`
    .card {
      transition: transform 0.2s ease-in-out;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .card:hover {
      transform: translateY(-5px);
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    }

    .card-img-top {
      height: 200px;
      object-fit: cover;
    }

    .card-title {
      font-size: 1.25rem;
      margin-bottom: 0.5rem;
    }

    .list-unstyled li {
      margin-bottom: 0.5rem;
    }

    .list-unstyled i {
      margin-right: 0.5rem;
      color: #6c757d;
    }

    .btn-link {
      text-decoration: none;
    }

    .btn-link:hover {
      opacity: 0.8;
    }

    .spinner-border {
      width: 3rem;
      height: 3rem;
    }
  `],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class FavorisListComponent implements OnInit {
  favoris: Vehicule[] = [];
  loading = false;
  error = '';

  constructor(private favorisService: FavorisService) { }

  ngOnInit(): void {
    this.loadFavoris();
  }

  loadFavoris(): void {
    this.loading = true;
    this.error = '';
    
    this.favorisService.getFavorisVehicules().subscribe({
      next: (vehicules) => {
        this.favoris = vehicules;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des favoris:', err);
        this.error = 'Erreur lors du chargement des favoris';
        this.loading = false;
      }
    });
  }

  removeFavori(vehiculeId: number): void {
    this.favorisService.toggleFavori(vehiculeId);
    this.favoris = this.favoris.filter(v => v.id !== vehiculeId);
  }
} 