import { Reservation } from './reservation';

export interface Option {
    id: number;
    nom: string;
    tarif: number;
    reservations?: Reservation[];
} 