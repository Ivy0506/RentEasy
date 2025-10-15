export interface RegisterModel {
  // Frontend fields
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
  role?: string;

  // Backend expected field names:
  nom?: string;          // Maps to lastName
  prenom?: string;       // Maps to firstName
  telephone?: string;    // Maps to phone
  adresse?: string;      // Maps to address
  motDePasse?: string;   // Maps to password

  // Additional required fields
  codePostal?: number;

  // Optional fields
  numeroPermis?: string;
  dateDelivrancePermis?: string;
  dateExpirationPermis?: string;
  matriculeFiscal?: string;
  ville?: string;
  pays?: string;
  horairesOuverture?: string;
  horairesFermeture?: string;
  image?: string;
}
