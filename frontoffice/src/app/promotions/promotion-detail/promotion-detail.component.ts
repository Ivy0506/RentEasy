import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { PromotionService, Promotion } from '../../services/promotion.service';

@Component({
  selector: 'app-promotion-detail',
  templateUrl: './promotion-detail.component.html',
  styles: [`
    .promo-banner {
      background-color: #dc3545;
      color: white;
      padding: 10px;
      border-radius: 5px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .vehicle-image {
      max-height: 400px;
      width: 100%;
      object-fit: cover;
      border-radius: 5px;
    }

    .price-container {
      display: flex;
      align-items: flex-end;
      gap: 10px;
      margin: 15px 0;
    }

    .original-price {
      font-size: 1.2rem;
      text-decoration: line-through;
      color: #6c757d;
    }

    .promo-price {
      font-size: 2rem;
      font-weight: bold;
      color: #dc3545;
    }

    .detail-section {
      margin-top: 30px;
    }

    .detail-section h3 {
      border-bottom: 2px solid #f0f0f0;
      padding-bottom: 10px;
      margin-bottom: 15px;
    }

    .feature-list {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
    }

    .feature-item {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .feature-icon {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #f8f9fa;
      border-radius: 50%;
    }

    .agency-info {
      background-color: #f8f9fa;
      padding: 15px;
      border-radius: 5px;
      margin-top: 20px;
    }
  `],
  standalone: true,
  imports: [CommonModule, RouterModule]
})
export class PromotionDetailComponent implements OnInit {
  promotion: Promotion | null = null;
  loading = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private promotionService: PromotionService
  ) { }

  ngOnInit(): void {
    this.loading = true;
    const id = this.route.snapshot.paramMap.get('id');
    
    if (id) {
      this.loadPromotion(+id);
    } else {
      this.error = 'ID de promotion non trouvé';
      this.loading = false;
    }
  }

  loadPromotion(id: number): void {
    this.promotionService.getPromotion(id).subscribe({
      next: (data) => {
        this.promotion = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement de la promotion:', err);
        this.error = 'Erreur lors du chargement de la promotion';
        this.loading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/promotions']);
  }
} 