import { Reservation } from './reservation';

export interface Reglement {
    id: number;
    montant: number;
    methode: string;
    status: string;
    date: string; // ISO string
    reservation: Reservation;
} 