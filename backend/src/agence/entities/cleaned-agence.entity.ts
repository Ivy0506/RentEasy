import { Agence } from './agence.entity';

// Type for cleaned admin agency data
export type CleanedAdminAgence = {
    id: string;
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
};

// Type for cleaned agency response
export type CleanedAgence = Omit<Agence, 'adminAgence'> & {
    adminAgence: CleanedAdminAgence | null;
}; 