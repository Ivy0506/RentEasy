import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({ description: 'Contenu du message', example: 'Bonjour, je souhaite plus d\'informations sur la location.' })
  @IsString()
  @IsNotEmpty()
  contenu: string;

  @ApiProperty({ description: 'Sujet du message (optionnel)', example: 'Demande de renseignement', nullable: true, required: false })
  @IsString()
  @IsOptional()
  sujet?: string;

  @ApiProperty({ description: 'ID de l\'utilisateur destinataire (pour messages super admin)', example: 'a1b2c3d4-e5f6-7890-1234-567890abcdef', nullable: true, required: false })
  @IsString()
  @IsOptional()
  destinataireId?: string;

  @ApiProperty({ description: 'ID de l\'agence destinataire (pour messages clients à agence)', example: 'a1b2c3d4-e5f6-7890-1234-567890abcdef', nullable: true, required: false })
  @IsString()
  @IsOptional()
  agenceId?: string;

  @ApiProperty({ description: 'ID du message parent si c\'est une réponse', example: 'a1b2c3d4-e5f6-7890-1234-567890abcdef', nullable: true, required: false })
  @IsString()
  @IsOptional()
  parentMessageId?: string;
} 