export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: 'CLIENT' | 'ADMIN_AGENCE' | 'SUPER_ADMIN';
  // ... other user properties you might need
}