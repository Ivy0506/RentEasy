export interface Paiement {
  id: number;
  montant: number;
  datePaiement: Date;
  methodePaiement: string;
  statut: string;
  reservationId: number;
  clientId: number;
  agenceId: number;
  createdAt: Date;
  updatedAt: Date;
} 