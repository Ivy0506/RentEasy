import type { Promotion } from '../services/promotionService/promotion.service';
import type { Marque } from '../services/marqueService/marque.service';
import type { Modele } from './modele';

export interface Vehicule {
  id: string;
  matricule: string;
  marqueId: number;
  modeleId: number;
  categorieId: number;
  agenceId: string;
  couleur: string;
  annee: number;
  tarifJournalier: number;
  carburant: 'essence' | 'diesel' | 'hybride' | 'electrique';
  transmission: 'manuelle' | 'automatique';
  kilometrage: number;
  disponible: boolean;
  imageUrl?: string;
  image?: string; // For backward compatibility
  climatisation?: boolean;
  gps?: boolean;
  bluetooth?: boolean;
  nombrePlaces?: number;
  nombrePortes?: number;
  description?: string;
  promotion?: Promotion;
  hasPromotion?: boolean;
  pourcentageReduction?: number;
  prixPromo?: number | null;
  prixOriginal?: number;
  marque?: Marque | string;
  modele?: Modele | string;
  prix?: number;
  agence?: {
    id: string;
    nom: string;
  };
  categorie?: {
    id: number;
    nom: string;
  };
  // Promotion form properties
  _promoPourcentage?: number;
  _promoDateDebut?: string;
  _promoDateFin?: string;
  _promoDisponibilite?: boolean;
  _promoStatus?: 'actif' | 'inactif';
}