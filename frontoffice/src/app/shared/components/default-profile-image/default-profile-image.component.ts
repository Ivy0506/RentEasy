import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-default-profile-image',
  template: `
    <div class="profile-image" [style.backgroundColor]="backgroundColor">
      {{ initials }}
    </div>
  `,
  styles: [`
    .profile-image {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 1.2rem;
      text-transform: uppercase;
    }
  `]
})
export class DefaultProfileImageComponent {
  @Input() name: string = '';
  @Input() size: number = 60;

  private colors = [
    '#1abc9c', '#2ecc71', '#3498db', '#9b59b6', '#34495e',
    '#16a085', '#27ae60', '#2980b9', '#8e44ad', '#2c3e50',
    '#f1c40f', '#e67e22', '#e74c3c', '#95a5a6', '#f39c12',
    '#d35400', '#c0392b', '#bdc3c7', '#7f8c8d'
  ];

  get initials(): string {
    if (!this.name) return '?';
    return this.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .slice(0, 2);
  }

  get backgroundColor(): string {
    if (!this.name) return this.colors[0];
    let hash = 0;
    for (let i = 0; i < this.name.length; i++) {
      hash = this.name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return this.colors[Math.abs(hash) % this.colors.length];
  }
} 