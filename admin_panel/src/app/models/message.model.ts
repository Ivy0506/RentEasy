import { User } from './user.model';
import { Agence } from './agence';

export interface Message {
  id: string;
  contenu: string;
  sujet?: string;
  dateEnvoi: Date;
  expediteur?: User;
  destinataire?: User;
  agence?: Agence;
  parentMessage?: Message;
  parentMessageId?: string;
  children?: Message[];
} 