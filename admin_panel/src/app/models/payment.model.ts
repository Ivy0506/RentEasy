export interface Payment {
    id: string;
    montant: number;
    date: string;
    clientId: string;
    reservationId: string;
    statut: string;
} 