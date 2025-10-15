export interface Client {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  adresse?: string;
  motDePasse?: string;
  actif?: boolean;
  role?: string;
}
