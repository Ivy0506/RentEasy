import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({
    description: 'Mot de passe actuel de l\'utilisateur',
    example: 'MonMotDePasse123!'
  })
  @IsNotEmpty({ message: 'Le mot de passe actuel est requis' })
  @IsString({ message: 'Le mot de passe actuel doit être une chaîne de caractères' })
  currentPassword: string;

  @ApiProperty({
    description: 'Nouveau mot de passe de l\'utilisateur',
    example: 'NouveauMotDePasse123!'
  })
  @IsNotEmpty({ message: 'Le nouveau mot de passe est requis' })
  @IsString({ message: 'Le nouveau mot de passe doit être une chaîne de caractères' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @MaxLength(100, { message: 'Le mot de passe ne peut pas dépasser 100 caractères' })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message: 'Le mot de passe doit contenir au moins 1 majuscule, 1 minuscule et 1 chiffre ou caractère spécial'
  })
  newPassword: string;
} 