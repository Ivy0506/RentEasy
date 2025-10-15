import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReglementService, ReglementStatus, Reglement } from '../../services/reglement.service';

@Component({
  selector: 'app-reglement-list',
  standalone: false,
  templateUrl: './reglement-list.component.html',
  styleUrls: ['./reglement-list.component.css']
})
export class ReglementListComponent implements OnInit {
  reglements: Reglement[] = [];
  loading = false;
  error: string | null = null;

  constructor(private reglementService: ReglementService) {}

  ngOnInit(): void {
    this.loadReglements();
  }

  loadReglements(): void {
    this.loading = true;
    this.error = null;

    this.reglementService.getReglements().subscribe({
      next: (data: Reglement[]) => {
        this.reglements = data;
        this.loading = false;
      },
      error: (error: Error) => {
        this.error = 'Erreur lors du chargement des règlements';
        this.loading = false;
        console.error('Erreur:', error);
      }
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('fr-FR').format(date);
  }

  getStatusBadgeClass(status: string): string {
    switch (status.toLowerCase()) {
      case ReglementStatus.APPROUVE:
        return 'badge bg-success';
      case ReglementStatus.EN_ATTENTE:
        return 'badge bg-warning text-dark';
      case ReglementStatus.REFUSE:
        return 'badge bg-danger';
      case ReglementStatus.ANNULE:
        return 'badge bg-secondary';
      default:
        return 'badge bg-info';
    }
  }

  getStatusLabel(status: string): string {
    switch (status.toLowerCase()) {
      case ReglementStatus.APPROUVE:
        return 'Approuvé';
      case ReglementStatus.EN_ATTENTE:
        return 'En attente';
      case ReglementStatus.REFUSE:
        return 'Refusé';
      case ReglementStatus.ANNULE:
        return 'Annulé';
      default:
        return status;
    }
  }
} 