import { Agence } from './agence';

export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN_AGENCE' | 'CLIENT';
  agences?: Agence[];
} 