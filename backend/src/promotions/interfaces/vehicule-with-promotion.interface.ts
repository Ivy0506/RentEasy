import { Vehicule } from "src/vehicule/entities/vehicule.entity";

export interface VehiculeWithPromotion extends Vehicule {
    hasPromotion: boolean;
    prixOriginal: number;
    prixPromo: number | null;
    pourcentageReduction: number | null;
    promotionId: number | null;
} 