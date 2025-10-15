/* tslint:disable */
/* eslint-disable */
export interface AvisRequest {
  archive?: boolean;
  comment?: string;
  createdDate?: string;
  id?: number;
  image?: string;
  nom?: string;
  prenom?: string;
  rating?: number;
  type?: 'VEHICULE' | 'PLATFORME';
  userId?: number;
  vehiculeId?: number;
  vehiculeImg?: string;
  vehiculeNom?: string;
}
