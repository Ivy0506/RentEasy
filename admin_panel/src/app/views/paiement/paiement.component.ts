import { Component, OnInit } from '@angular/core';
import { PaiementService } from '../../services/paiement.service';
import { AuthService } from '../../services/authService/auth.service';
import { Paiement } from '../../models/paiement';
import { ListResponseModel } from '../../models/listResponseModel';

@Component({
  selector: 'app-paiement',
  templateUrl: './paiement.component.html',
  styleUrls: ['./paiement.component.scss']
})
export class PaiementComponent implements OnInit {
  paiements: Paiement[] = [];
  isLoading = true;
  errorMessage: string | null = null;

  constructor(
    private paiementService: PaiementService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    this.isLoading = true;
    this.errorMessage = null;

    const request = this.authService.isAdminAgence() 
      ? this.paiementService.getAgencyPayments()
      : this.paiementService.getAllPayments();

    request.subscribe({
      next: (response: ListResponseModel<Paiement>) => {
        this.paiements = response.data;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Erreur lors du chargement des paiements';
        this.isLoading = false;
        console.error('Error loading payments:', error);
      }
    });
  }
} 