import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength, IsInt, IsUUID, IsDateString } from 'class-validator';
import { Role } from 'src/roles/roles.enum';
import { Column } from 'typeorm';
import { IsTunisianPhone } from 'src/common/validators/tunisian-phone.validator';
import { IsTunisianLicense } from 'src/common/validators/tunisian-license.validator';

export class CreateUserDto {
  @ApiProperty({ example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsNotEmpty()
  @IsString()
  prenom: string;  // ✅ Ajout du prénom

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @MinLength(6)
  motDePasse: string;

  @IsOptional()
  @IsEnum(Role)
  @Column({ type: 'enum', enum: Role })
  role: Role;  // ✅ Par défaut, ce sera 'client'

  @IsOptional()
  @IsString()
  @IsTunisianPhone()
  @ApiPropertyOptional({
    description: 'Numéro de téléphone tunisien (8 chiffres, commence par 2, 5, 9, 4 ou 7)',
    example: '25123456'
  })
  telephone?: string;

  @IsOptional()
  @IsString()
  adresse?: string;  // ✅ Nouveau champ

  @IsOptional()
  @IsInt()
  codePostal?: number;  // ✅ Nouveau champ

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({
    description: 'ID de l\'agence associée, requis pour les administrateurs d\'agence',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  agenceId?: string;

  // Champs spécifiques aux clients
  @IsOptional()
  @IsString()
  @IsTunisianLicense()
  @ApiPropertyOptional({
    description: 'Numéro de permis de conduire tunisien (8 chiffres, ne commence pas par 0)',
    example: '12345678'
  })
  numeroPermis?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({
    description: 'Date de délivrance du permis (pour clients)',
    example: '2020-01-01'
  })
  dateDelivrancePermis?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({
    description: 'Date d\'expiration du permis (pour clients)',
    example: '2030-01-01'
  })
  dateExpirationPermis?: string;

  // Champ pour l'image de profil
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: 'URL de l\'image de profil',
    example: 'https://example.com/image.jpg'
  })
  image?: string;
}
