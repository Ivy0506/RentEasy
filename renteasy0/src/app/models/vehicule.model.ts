export interface Vehicule {
  id: number;
  marque: string | { id: number; nom: string };
  modele: string | { id: number; nom: string };
  annee: number;
  carburant: string;
  transmission: string;
  boite: string;
  kilometrage: number;
  couleur: string;
  matricule: string;
  imageUrl: string;
  tarifJournalier: number;
  disponible: boolean;
  categorieId: number;
  agenceId: string;
  isAvailable?: boolean;
  unavailabilityMessage?: string;
  popular?: boolean;
  categorie?: {
    id: number;
    nom: string;
    description?: string;
  };
  agence?: {
    id: number;
    nom: string;
    adresse: string;
    telephone?: string;
    horairesOuverture?: string;
    horairesFermeture?: string;
  };
  promotion?: {
    id: number;
    pourcentageReduction: number;
    dateDebut: string;
    dateFin: string;
  };
  hasPromotion?: boolean;
  prixOriginal?: number;
  prixPromo?: number;
  pourcentageReduction?: number;
} 