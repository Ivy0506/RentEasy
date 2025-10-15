export interface Category {
  id: string | number;
  nom: string;
  name?: string;
  description?: string;
  image?: string;
  promotion?: {
    id: string | number;
    reduction: number;
    dateDebut: string;
    dateFin: string;
  };
}
