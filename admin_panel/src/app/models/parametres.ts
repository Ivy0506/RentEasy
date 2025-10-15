import { Agence } from './agence';

export interface Parametres {
    id: string;
    delaiDisponibilite: number;
    modeAppResv: string;
    dureeMaxLoc: number;
    annulationPossible: boolean;
    delaiAnnulation: number;
    agence: Agence;
} 