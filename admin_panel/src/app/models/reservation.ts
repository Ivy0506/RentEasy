import { Reglement } from './reglement';
import { Option } from './option';

export interface Reservation {
    id: string;
    dateDebut: Date;
    dateFin: Date;
    statut: 'en_attente' | 'confirmee' | 'annulee' | 'terminee' | 'en_cours';
    client: any; // Can be string (ID) or Client object
    vehicule: any; // Can be string (ID) or Vehicle object
    agence?: any; // Can be string (ID) or Agence object
    montantTotal: number;
    prixTotal: number;
    notes?: string;
    // Formatted properties for display
    _dateDebutFormatted?: string;
    _dateFinFormatted?: string;
    _statutFormatted?: string;
    _clientName?: string;
    _clientEmail?: string;
    _vehiculeInfo?: string;
    _agenceName?: string;
    reglements?: Reglement[];
    options?: Option[];
} 