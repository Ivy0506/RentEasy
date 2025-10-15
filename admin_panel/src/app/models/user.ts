import { Agence } from './agence';

export interface User {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  telephone: string;
  actif: boolean;
  agenceId?: string;
  agences?: Agence[];
  role: string;
  imageUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
  image?: string;
}

