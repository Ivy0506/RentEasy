/**
 * Frontend interface for vehicle models
 * marqueId is always a string in the UI
 */
export interface Modele {
  id: string;
  nom: string;
  marqueId: number;
  description?: string;
  anneeDebut?: number;
  anneeFin?: number;
}

/**
 * Interface for API communication
 * The server expects marqueId to be a number
 */
export interface ModelePayload {
  id?: string;
  nom: string;
  marqueId: number;
} 