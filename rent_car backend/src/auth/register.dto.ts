import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsOptional,
  IsDateString,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { Role } from 'src/roles/roles.enum';
import { IsTunisianPhone } from 'src/common/validators/tunisian-phone.validator';
import { IsTunisianLicense } from 'src/common/validators/tunisian-license.validator';

export class RegisterDto {
  @ApiProperty({
    enum: Role,
    enumName: 'Role',
    description: 'Rôle de l\'utilisateur: "client" ou "admin_agence"',
    example: 'admin_agence'
  })
  @IsNotEmpty()
  @IsEnum(Role, { message: 'Le rôle doit être valide (client, admin_agence)' })
  readonly role: Role;

  @ApiProperty({
    example: 'Doe',
    description: 'Nom de l\'utilisateur'
  })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({
    example: 'John',
    description: 'Prénom de l\'utilisateur'
  })
  @IsString()
  @IsNotEmpty()
  prenom: string;

  @ApiProperty({
    example: 'user@example.com',
    description: 'Email de l\'utilisateur (doit être unique)'
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: 'password123',
    description: 'Mot de passe (minimum 6 caractères)'
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  motDePasse: string;

  @ApiProperty({
    example: '25123456',
    description: 'Numéro de téléphone tunisien (8 chiffres, commence par 2, 5, 9, 4 ou 7)'
  })
  @IsNotEmpty()
  @IsString()
  @IsTunisianPhone()
  telephone: string;

  @ApiProperty({
    example: '123 Rue Principale, Paris',
    description: 'Adresse'
  })
  @IsNotEmpty()
  @IsString()
  adresse: string;

  @ValidateIf(o => o.role === Role.CLIENT)
  @IsNotEmpty({ message: 'Le numéro de permis est obligatoire pour un client' })
  @IsString()
  @IsTunisianLicense()
  @ApiProperty({
    example: '12345678',
    description: 'Numéro de permis tunisien (requis uniquement pour les clients)'
  })
  readonly numeroPermis?: string;

  @ValidateIf(o => o.role === Role.CLIENT)
  @IsNotEmpty({ message: 'La date de délivrance du permis est obligatoire pour un client' })
  @IsDateString()
  @ApiProperty({
    example: '2023-10-01',
    description: 'Date de délivrance du permis (requis uniquement pour les clients)'
  })
  readonly dateDelivrancePermis?: string;

  @ValidateIf(o => o.role === Role.CLIENT)
  @IsNotEmpty({ message: 'La date d\'expiration du permis est obligatoire pour un client' })
  @IsDateString()
  @ApiProperty({
    example: '2030-01-01',
    description: 'Date d\'expiration du permis (requis uniquement pour les clients)'
  })
  readonly dateExpirationPermis?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    example: 'https://example.com/photo.png',
    description: 'URL de l\'image de profil'
  })
  readonly image?: string;
}


