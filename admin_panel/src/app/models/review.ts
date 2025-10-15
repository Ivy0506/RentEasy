export interface Review {
    id: number | string;
    note: number;
    commentaire: string;
    client: {
        id: string;
        nom: string;
        prenom: string;
        email: string;
        // add other client fields as needed
    };
    vehicule: {
        id: number | string;
        matricule?: string;
        // add other vehicle fields as needed
    };
} 