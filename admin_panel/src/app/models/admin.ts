export interface Admin {
    id: string;
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
    adresse: string;
    codePostal: string;
    ville: string;
    pays: string;
    agenceId?: string;
    agence?: {
        id: string;
        nom: string;
    };
    role: string;
    createdAt: Date;
    updatedAt: Date;
} 