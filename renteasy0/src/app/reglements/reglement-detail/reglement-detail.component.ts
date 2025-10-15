import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { ReglementService, ReglementStatus, Reglement } from '../../services/reglement.service';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Component({
  selector: 'app-reglement-detail',
  standalone: false,
  templateUrl: './reglement-detail.component.html',
  styleUrls: ['./reglement-detail.component.css']
})
export class ReglementDetailComponent implements OnInit {
  reglement: Reglement | null = null;
  loading = false;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private reglementService: ReglementService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadReglement(id);
    }
  }

  loadReglement(id: number): void {
    this.loading = true;
    this.error = null;

    this.reglementService.getReglements().pipe(
      map(reglements => reglements.find(r => r.id === id)),
      catchError((error: Error) => {
        console.error('Erreur:', error);
        return of(null);
      })
    ).subscribe(
      (data: Reglement | undefined | null) => {
        if (data) {
          this.reglement = data;
        } else {
          this.error = 'Règlement non trouvé';
        }
        this.loading = false;
      },
      (error: Error) => {
        this.error = 'Erreur lors du chargement du règlement';
        this.loading = false;
        console.error('Erreur:', error);
      }
    );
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