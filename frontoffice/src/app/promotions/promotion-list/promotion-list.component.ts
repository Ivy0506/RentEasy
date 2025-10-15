import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PromotionService, Promotion } from '../../services/promotion.service';

@Component({
  selector: 'app-promotion-list',
  templateUrl: './promotion-list.component.html',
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

    .promo-badge {
      position: absolute;
      top: 10px;
      right: 10px;
      font-size: 1.2rem;
      padding: 8px 12px;
      z-index: 1;
    }

    .price-block {
      display: flex;
      align-items: center;
      margin-bottom: 1rem;
    }

    .original-price {
      text-decoration: line-through;
      color: #6c757d;
      margin-right: 10px;
    }

    .promo-price {
      font-size: 1.2rem;
      font-weight: bold;
      color: #dc3545;
    }
  `],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class PromotionListComponent implements OnInit {
  promotions: Promotion[] = [];
  loading = false;
  error = '';

  constructor(private promotionService: PromotionService) { }

  ngOnInit(): void {
    this.loadPromotions();
  }

  loadPromotions(): void {
    this.loading = true;
    
    this.promotionService.getPromotions().subscribe({
      next: (data) => {
        this.promotions = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des promotions:', err);
        this.error = 'Erreur lors du chargement des promotions';
        this.loading = false;
      }
    });
  }
} 