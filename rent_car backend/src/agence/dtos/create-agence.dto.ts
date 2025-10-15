import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  IsEmail,
  IsOptional,
  IsUUID,
  IsNumberString,
  Matches,
} from 'class-validator';

export class CreateAgenceDto {
  @IsString()
  @ApiProperty({
    example: 'Agence Mahdia',
    description: 'Nom de l\'agence'
  })
  nom: string;

  @IsEmail()
  @ApiProperty({
    example: 'mahdia@example.com',
    description: 'Email de l\'agence'
  })
  email: string;

  @IsString()
  @ApiProperty({
    example: '123456789',
    description: 'Matricule fiscal de l\'agence'
  })
  matriculeFiscal: string;

  @IsNumberString()
  @Matches(/^[0-9]{8}$/, {
    message: 'Le numéro de téléphone doit contenir exactement 8 chiffres'
  })
  @ApiProperty({
    example: '12345678',
    description: 'Numéro de téléphone de l\'agence (8 chiffres)'
  })
  telephone: string;

  @IsString()
  @ApiProperty({
    example: '123 Rue de la République',
    description: 'Adresse de l\'agence'
  })
  adresse: string;

  @IsString()
  @ApiProperty({
    example: 'Mahdia',
    description: 'Ville de l\'agence'
  })
  ville: string;

  @IsString()
  @ApiProperty({
    example: 'Tunisie',
    description: 'Pays de l\'agence'
  })
  pays: string;

  @IsInt()
  @ApiProperty({
    example: 5100,
    description: 'Code postal de l\'agence'
  })
  codePostal: number;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, {
    message: 'Format d\'heure invalide. Utilisez le format HH:MM:SS'
  })
  @ApiProperty({
    example: '08:00:00',
    description: 'Heure d\'ouverture de l\'agence (format HH:MM:SS)'
  })
  horairesOuverture: string;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, {
    message: 'Format d\'heure invalide. Utilisez le format HH:MM:SS'
  })
  @ApiProperty({
    example: '17:00:00',
    description: 'Heure de fermeture de l\'agence (format HH:MM:SS)'
  })
  horairesFermeture: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    example: 'https://example.com/agence-image.jpg',
    description: 'URL de l\'image de l\'agence'
  })
  image?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID de l\'administrateur d\'agence (doit avoir le rôle admin_agence)'
  })
  adminAgenceId?: string;
}
