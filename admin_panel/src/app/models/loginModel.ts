export interface LoginModel {
  email: string;
  password: string; // Frontend uses 'password', but backend needs 'motDePasse'
  // The auth service will handle mapping between frontend and backend naming
}
