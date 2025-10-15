/* tslint:disable */
/* eslint-disable */
import { Vehicule } from '../models/vehicule';
import { AvisRequest } from './avis-request';
import { User } from './user';
import { Client } from './client';
export interface Avis {
  id: number;
  note: number;
  commentaire: string;
  dateAvis: Date;
  clientId: number;
  vehiculeId: number;
  agenceId: number;
  createdAt: Date;
  updatedAt: Date;
  client?: Client;
  vehicule?: Vehicule;
}
