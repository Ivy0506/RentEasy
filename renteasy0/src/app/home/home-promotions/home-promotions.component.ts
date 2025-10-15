import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PromotionService, Promotion } from '../../services/promotion.service';

@Component({
  selector: 'app-home-promotions',
  templateUrl: './home-promotions.component.html',
  styles: [`
    .promo-section {
      padding: 30px 0;
    }
    
    .section-title {
      margin-bottom: 20px;
      position: relative;
    }
    
    .section-title:after {
      content: '';
      display: block;
      width: 50px;
      height: 3px;
      background: #dc3545;
      margin-top: 10px;
    }
    
    .view-all {
      text-decoration: none;
    }
    
    .promo-card {
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 3px 10px rgba(0,0,0,0.1);
      transition: transform 0.3s ease;
    }
    
    .promo-card:hover {
      transform: translateY(-5px);
    }
    
    .promo-image {
      height: 150px;
      overflow: hidden;
      position: relative;
    }
    
    .promo-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .discount-badge {
      position: absolute;
      top: 10px;
      right: 10px;
      background: #dc3545;
      color: white;
      padding: 5px 10px;
      border-radius: 20px;
      font-weight: bold;
    }
    
    .promo-details {
      padding: 15px;
    }
    
    .promo-price {
      display: flex;
      align-items: center;
      margin: 10px 0;
    }
    
    .original {
      text-decoration: line-through;
      color: #6c757d;
      margin-right: 10px;
    }
    
    .discounted {
      font-size: 1.2em;
      font-weight: bold;
      color: #dc3545;
    }
  `],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class HomePromotionsComponent implements OnInit {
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
        // Limiter à 3 promotions pour la page d'accueil
        this.promotions = data.slice(0, 3);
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