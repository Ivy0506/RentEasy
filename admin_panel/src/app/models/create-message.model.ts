export interface CreateMessageDto {
  contenu: string;
  sujet?: string;
  destinataireId?: string;
  agenceId?: string;
  parentMessageId?: string;
} 