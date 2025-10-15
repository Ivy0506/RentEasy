import { User } from './user.model';
import { Agence } from './agence.model';

export interface Message {
  id: string;
  contenu: string;
  sujet?: string;
  expediteur: User; // Full User object
  destinataire: User; // Full User object
  agence?: Agence; // Full Agence object, if applicable
  dateEnvoi: string | Date; // Can be either a string from API or Date object
  parentMessage?: Message; // Parent message object for replies
  children?: Message[]; // Child messages for replies (optional, might not be needed on frontend for conversation view)
  status?: 'read' | 'unread'; // Message read status
}

export interface CreateMessageDto {
  contenu: string;
  sujet?: string;
  destinataireId?: string; // ID of the recipient user
  agenceId?: string; // ID of the agency (for client messages to agency admin)
  parentMessageId?: string; // ID of the message being replied to
} 