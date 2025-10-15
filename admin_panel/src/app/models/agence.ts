import { Vehicule } from './vehicule';
import { Client } from './client';
import { Reservation } from './reservation';

export interface Agence {
    id: string;
    nom: string;
    email: string;
    telephone: string;
    adresse: string;
    ville?: string;
    pays?: string;
    codePostal: string;
    matriculeFiscal?: string;
    horairesOuverture: string;
    horairesFermeture: string;
    image?: string;
    adminAgenceId?: string;
    actif: boolean;
    // Count properties
    vehiculesCount?: number;
    clientsCount?: number;
    reservationsCount?: number;
    // Related entities
    vehicules?: Vehicule[];
    clients?: Client[];
    reservations?: Reservation[];
    // Admin info
    adminAgence?: {
        id: string;
        nom: string;
        prenom: string;
        email: string;
        telephone: string;
    };
    // Timestamps
    createdAt?: string;
    updatedAt?: string;
} 