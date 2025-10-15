import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { NavbarComponent } from './shared/navbar/navbar.component';
import { CommonModule } from '@angular/common';
import { ChatbotComponent } from './shared/chatbot/chatbot.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterModule, NavbarComponent, CommonModule, ChatbotComponent],
  template: `
    <app-navbar></app-navbar>
    <router-outlet></router-outlet>
    
    <!-- Bouton flottant pour la liste de souhaits -->
    <a routerLink="/wishlist" class="floating-wishlist-btn">
      <i class="bi bi-heart-fill"></i>
      <span class="tooltip">Ma Liste de Souhaits</span>
    </a>

    <!-- Composant chatbot global -->
    <app-chatbot></app-chatbot>
  `,
  styles: [`
    .floating-wishlist-btn {
      position: fixed;
      bottom: 30px;
      right: 30px;
      width: 60px;
      height: 60px;
      background-color: #dc3545;
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
      transition: all 0.3s ease;
      z-index: 1000;
    }

    .floating-wishlist-btn:hover {
      transform: scale(1.1);
      background-color: #c82333;
      color: white;
    }

    .floating-wishlist-btn i {
      font-size: 24px;
    }

    .floating-wishlist-btn .tooltip {
      position: absolute;
      right: 70px;
      background-color: #333;
      color: white;
      padding: 5px 10px;
      border-radius: 4px;
      font-size: 14px;
      opacity: 0;
      visibility: hidden;
      transition: all 0.3s ease;
      white-space: nowrap;
    }

    .floating-wishlist-btn:hover .tooltip {
      opacity: 1;
      visibility: visible;
    }

    .floating-wishlist-btn .tooltip::after {
      content: '';
      position: absolute;
      top: 50%;
      right: -5px;
      transform: translateY(-50%);
      border-width: 5px;
      border-style: solid;
      border-color: transparent transparent transparent #333;
    }
  `]
})
export class AppComponent {
  title = 'RentEasy';
}